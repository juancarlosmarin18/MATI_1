import { useCallback, useEffect, useState } from 'react';
import { AccessibilityProvider } from './components/AccessibilityProvider';
import { AccessibilityToggle } from './components/AccessibilityToggle';
import { ActiveTranslation } from './components/ActiveTranslation';
import { CameraFeed } from './components/CameraFeed';
import { LoginScreen } from './components/LoginScreen';
import { ManualCorrectionModal } from './components/ManualCorrectionModal';
import { SessionGate } from './components/SessionGate';
import { SessionHistory } from './components/SessionHistory';
import { SessionLayout } from './components/SessionLayout';
import { SystemStatusBar } from './components/SystemStatusBar';
import { wsConnector } from './modules/ws/connector';
import { ttsEngine } from './modules/tts/engine';
import { useAuthStore } from './stores/authStore';
import { useSessionStore } from './stores/sessionStore';
import { useConnectionStore } from './stores/connectionStore';
import type { CameraError, HandLandmarks } from './types/index';

export default function App() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const username = useAuthStore((s) => s.username);
  const logout = useAuthStore((s) => s.logout);

  const sessionId = useSessionStore((s) => s.sessionId);
  const activeTranslation = useSessionStore((s) => s.activeTranslation);
  const history = useSessionStore((s) => s.history);
  const addTranslation = useSessionStore((s) => s.addTranslation);
  const applyCorrection = useSessionStore((s) => s.applyCorrection);

  const wsStatus = useConnectionStore((s) => s.wsStatus);
  const cameraStatus = useConnectionStore((s) => s.cameraStatus);
  const handStatus = useConnectionStore((s) => s.handStatus);
  const setWsStatus = useConnectionStore((s) => s.setWsStatus);

  // Manual correction modal state
  const [correctionTarget, setCorrectionTarget] = useState<{
    id: string;
    originalText: string;
  } | null>(null);

  // Register WS handlers once on mount
  useEffect(() => {
    wsConnector.onTranslation((result) => addTranslation(result));
    wsConnector.onStatusChange((status) => setWsStatus(status));
  }, [addTranslation, setWsStatus]);

  const handleSessionStart = useCallback(async () => {
    if (sessionId) {
      try {
        await wsConnector.connect(sessionId);
      } catch {
        // Connection failure is handled via onStatusChange
      }
    }
  }, [sessionId]);

  const handleSessionEnd = useCallback(() => {
    wsConnector.disconnect();
  }, []);

  const handleLandmarks = useCallback(
    (landmarks: HandLandmarks[]) => {
      if (!sessionId) return;
      wsConnector.sendLandmarks({
        sessionId,
        timestamp: Date.now(),
        hands: landmarks,
      });
    },
    [sessionId]
  );

  const handleCameraError = useCallback((_error: CameraError) => {
    // cameraStatus is updated inside CameraFeed via connectionStore
  }, []);

  const handleVoicePlay = useCallback((text: string) => {
    ttsEngine.speak(text);
  }, []);

  const handleCorrect = useCallback(
    (id: string) => {
      const entry = history.find((e) => e.id === id);
      if (entry) {
        setCorrectionTarget({ id: entry.id, originalText: entry.displayText });
      } else if (activeTranslation && activeTranslation.id === id) {
        setCorrectionTarget({ id: activeTranslation.id, originalText: activeTranslation.text });
      }
    },
    [history, activeTranslation]
  );

  const handleCorrectionConfirm = useCallback(
    (id: string, correctedText: string) => {
      applyCorrection(id, correctedText);
      setCorrectionTarget(null);
    },
    [applyCorrection]
  );

  const handleCorrectionCancel = useCallback(() => {
    setCorrectionTarget(null);
  }, []);

  const translationSlot = (
    <div className="flex flex-col h-full p-4 gap-4">
      {wsStatus !== 'connected' && (
        <div
          role="alert"
          className="px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium"
        >
          Conexión perdida
        </div>
      )}
      <ActiveTranslation
        translation={activeTranslation}
        onVoicePlay={handleVoicePlay}
        onCorrect={handleCorrect}
      />
      <SessionHistory
        history={history}
        onVoicePlay={handleVoicePlay}
        onCorrect={handleCorrect}
      />
    </div>
  );

  const cameraSlot = (
    <CameraFeed
      onLandmarksDetected={handleLandmarks}
      onCameraError={handleCameraError}
    />
  );

  return (
    <AccessibilityProvider>
      {!isLoggedIn ? (
        <LoginScreen />
      ) : (
      <div className="relative min-h-screen flex flex-col">
        {/* Header: usuario + logout + accesibilidad */}
        <div className="absolute top-2 right-2 z-50 flex items-center gap-2">
          <span className="text-xs text-gray-500 hidden sm:inline">
            {username}
          </span>
          <button
            aria-label="Cerrar sesión"
            onClick={logout}
            className="min-w-[44px] min-h-[44px] px-3 py-1 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400"
          >
            Salir
          </button>
          <AccessibilityToggle />
        </div>

        <SessionGate onSessionStart={handleSessionStart}>
          <div className="flex flex-col flex-1">
            <SessionLayout
              onSessionEnd={handleSessionEnd}
              cameraSlot={cameraSlot}
              translationSlot={translationSlot}
            />
            <SystemStatusBar
              cameraStatus={cameraStatus}
              wsStatus={wsStatus}
              handStatus={handStatus}
            />
          </div>
        </SessionGate>

        {correctionTarget && (
          <ManualCorrectionModal
            entryId={correctionTarget.id}
            originalText={correctionTarget.originalText}
            onConfirm={handleCorrectionConfirm}
            onCancel={handleCorrectionCancel}
          />
        )}
      </div>
      )}
    </AccessibilityProvider>
  );
}
