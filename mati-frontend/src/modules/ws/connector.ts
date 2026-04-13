import type {
  LandmarkPayload,
  TranslationResult,
  WSConnector,
  WSStatus,
} from '../../types/index';

const HEARTBEAT_INTERVAL_MS = 30_000;
const RECONNECT_DELAY_MS = 3_000;
const MAX_RECONNECT_ATTEMPTS = 5;

export function serializeLandmarkPayload(payload: LandmarkPayload): string {
  return JSON.stringify(payload);
}

function createWSConnectorInstance(url: string): WSConnector {
  let ws: WebSocket | null = null;
  let sessionId: string | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let reconnectAttempts = 0;
  let intentionalClose = false;

  let translationHandler: ((result: TranslationResult) => void) | null = null;
  let statusHandler: ((status: WSStatus) => void) | null = null;

  function emitStatus(status: WSStatus): void {
    statusHandler?.(status);
  }

  function clearHeartbeat(): void {
    if (heartbeatTimer !== null) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function startHeartbeat(): void {
    clearHeartbeat();
    heartbeatTimer = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN && sessionId) {
        ws.send(JSON.stringify({ type: 'heartbeat', sessionId }));
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  function openConnection(sid: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(`${url}/${sid}`);
      ws = socket;

      socket.onopen = () => {
        reconnectAttempts = 0;
        emitStatus('connected');
        startHeartbeat();
        resolve();
      };

      socket.onerror = () => {
        reject(new Error('WebSocket connection failed'));
      };

      socket.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data as string) as TranslationResult;
          translationHandler?.(data);
        } catch {
          // ignore malformed messages
        }
      };

      socket.onclose = (_event: CloseEvent) => {
        clearHeartbeat();

        if (intentionalClose) {
          emitStatus('disconnected');
          return;
        }

        // Unexpected close — attempt reconnect
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++;
          emitStatus('reconnecting');
          setTimeout(() => {
            if (!intentionalClose && sessionId) {
              openConnection(sessionId).catch(() => {
                // onclose will handle further retries
              });
            }
          }, RECONNECT_DELAY_MS);
        } else {
          emitStatus('disconnected');
        }
      };
    });
  }

  return {
    connect(sid: string): Promise<void> {
      sessionId = sid;
      intentionalClose = false;
      reconnectAttempts = 0;
      return openConnection(sid);
    },

    disconnect(): void {
      intentionalClose = true;
      clearHeartbeat();
      reconnectAttempts = 0;
      if (ws) {
        ws.close();
        ws = null;
      }
    },

    sendLandmarks(payload: LandmarkPayload): void {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(serializeLandmarkPayload(payload));
      }
    },

    onTranslation(handler: (result: TranslationResult) => void): void {
      translationHandler = handler;
    },

    onStatusChange(handler: (status: WSStatus) => void): void {
      statusHandler = handler;
    },
  };
}

export function createWSConnector(url: string): WSConnector {
  return createWSConnectorInstance(url);
}

const WS_URL: string =
  (import.meta as unknown as { env: Record<string, string> }).env?.VITE_WS_URL ??
  'ws://localhost:8000/ws';

export const wsConnector: WSConnector = createWSConnector(WS_URL);
