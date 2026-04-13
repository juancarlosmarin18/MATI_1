// Feature: mati-frontend, Property 14: Mapeo correcto de estados del sistema

import { describe, expect, test } from 'vitest';
import fc from 'fast-check';
import {
  getCameraStatusText,
  getWsStatusText,
  getHandStatusText,
  isErrorStatus,
  type CameraStatus,
  type WsStatus,
  type HandStatus,
} from './SystemStatusBar';

// Validates: Requirements 10.2, 10.3, 10.4, 10.6

const cameraStatuses: CameraStatus[] = ['active', 'no-permission', 'disconnected'];
const wsStatuses: WsStatus[] = ['connected', 'reconnecting', 'disconnected'];
const handStatuses: HandStatus[] = ['detected', 'no-signal'];

const cameraTextMap: Record<CameraStatus, string> = {
  active: 'Activa',
  'no-permission': 'Sin permiso',
  disconnected: 'Desconectada',
};

const wsTextMap: Record<WsStatus, string> = {
  connected: 'Conectado',
  reconnecting: 'Reconectando',
  disconnected: 'Sin conexión',
};

const handTextMap: Record<HandStatus, string> = {
  detected: 'Manos detectadas',
  'no-signal': 'Sin señal',
};

const cameraErrorStatuses = new Set<CameraStatus>(['no-permission', 'disconnected']);
const wsErrorStatuses = new Set<WsStatus>(['reconnecting', 'disconnected']);
const handErrorStatuses = new Set<HandStatus>(['no-signal']);

describe('Property 14: Mapeo correcto de estados del sistema', () => {
  test('getCameraStatusText returns correct text for all camera statuses', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...cameraStatuses),
        (status) => {
          expect(getCameraStatusText(status)).toBe(cameraTextMap[status]);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('getWsStatusText returns correct text for all WebSocket statuses', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...wsStatuses),
        (status) => {
          expect(getWsStatusText(status)).toBe(wsTextMap[status]);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('getHandStatusText returns correct text for all hand statuses', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...handStatuses),
        (status) => {
          expect(getHandStatusText(status)).toBe(handTextMap[status]);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('isErrorStatus returns true for camera error states and false for normal states', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...cameraStatuses),
        (status) => {
          if (cameraErrorStatuses.has(status)) {
            expect(isErrorStatus(status)).toBe(true);
          } else {
            expect(isErrorStatus(status)).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('isErrorStatus returns true for WebSocket error states and false for normal states', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...wsStatuses),
        (status) => {
          if (wsErrorStatuses.has(status)) {
            expect(isErrorStatus(status)).toBe(true);
          } else {
            expect(isErrorStatus(status)).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('isErrorStatus returns true for hand error states and false for normal states', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...handStatuses),
        (status) => {
          if (handErrorStatuses.has(status)) {
            expect(isErrorStatus(status)).toBe(true);
          } else {
            expect(isErrorStatus(status)).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('all combinations of valid statuses produce correct text mappings', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...cameraStatuses),
        fc.constantFrom(...wsStatuses),
        fc.constantFrom(...handStatuses),
        (cameraStatus, wsStatus, handStatus) => {
          expect(getCameraStatusText(cameraStatus)).toBe(cameraTextMap[cameraStatus]);
          expect(getWsStatusText(wsStatus)).toBe(wsTextMap[wsStatus]);
          expect(getHandStatusText(handStatus)).toBe(handTextMap[handStatus]);

          expect(isErrorStatus(cameraStatus)).toBe(cameraErrorStatuses.has(cameraStatus));
          expect(isErrorStatus(wsStatus)).toBe(wsErrorStatuses.has(wsStatus));
          expect(isErrorStatus(handStatus)).toBe(handErrorStatuses.has(handStatus));
        }
      ),
      { numRuns: 100 }
    );
  });
});
