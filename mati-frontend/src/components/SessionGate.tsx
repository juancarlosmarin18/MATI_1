import React from 'react';
import { useSessionStore } from '../stores/sessionStore';

interface SessionGateProps {
  onSessionStart: () => void;
  children: React.ReactNode;
}

function StartSessionScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <button
        aria-label="Iniciar atención"
        onClick={onStart}
        className="min-w-[44px] min-h-[44px] px-8 py-4 bg-blue-600 text-white text-xl font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        Iniciar atención
      </button>
    </div>
  );
}

export function SessionGate({ onSessionStart, children }: SessionGateProps) {
  const isActive = useSessionStore((s) => s.isActive);
  const startSession = useSessionStore((s) => s.startSession);

  const handleStart = () => {
    startSession();
    onSessionStart();
  };

  if (!isActive) {
    return <StartSessionScreen onStart={handleStart} />;
  }

  return <>{children}</>;
}
