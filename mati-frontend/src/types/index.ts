// M.A.T.I Frontend — TypeScript types and interfaces

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandLandmarks {
  handedness: 'Left' | 'Right';
  landmarks: HandLandmark[];
}

export interface LandmarkPayload {
  sessionId: string;
  timestamp: number;
  hands: HandLandmarks[];
}

export interface TranslationResult {
  sessionId: string;
  text: string;
  confidence: number;
  timestamp: number;
}

export interface Translation {
  id: string;
  text: string;
  confidence: number;
  timestamp: number;
}

export interface HistoryEntry {
  id: string;
  originalText: string;
  displayText: string;
  confidence: number;
  timestamp: number;
  corrected: boolean;
  correctedAt?: number;
}

export interface SessionState {
  sessionId: string | null;
  isActive: boolean;
  startedAt: number | null;
  activeTranslation: Translation | null;
  history: HistoryEntry[];
}

export interface ConnectionState {
  wsStatus: 'connected' | 'reconnecting' | 'disconnected';
  reconnectAttempts: number;
  cameraStatus: 'active' | 'no-permission' | 'disconnected';
  handStatus: 'detected' | 'no-signal';
}

export interface AccessibilityState {
  highContrast: boolean;
}

export type CameraError =
  | { type: 'PERMISSION_DENIED' }
  | { type: 'DEVICE_NOT_FOUND' }
  | { type: 'DEVICE_DISCONNECTED' };

export type WSStatus = 'connected' | 'reconnecting' | 'disconnected';

export interface WSConnector {
  connect(sessionId: string): Promise<void>;
  disconnect(): void;
  sendLandmarks(payload: LandmarkPayload): void;
  onTranslation(handler: (result: TranslationResult) => void): void;
  onStatusChange(handler: (status: WSStatus) => void): void;
}

export type WorkerInMessage =
  | { type: 'INIT' }
  | { type: 'PROCESS_FRAME'; imageData: ImageData };

export type WorkerOutMessage =
  | { type: 'READY' }
  | { type: 'LANDMARKS'; hands: HandLandmarks[] }
  | { type: 'NO_HANDS' }
  | { type: 'ERROR'; message: string };

export interface TTSEngine {
  speak(text: string, lang?: string): void;
  stop(): void;
  isAvailable(): boolean;
  onStart(handler: () => void): void;
  onEnd(handler: () => void): void;
}
