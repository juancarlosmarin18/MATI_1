// Feature: mati-frontend, Property 1: Serialización de payload con integridad de sesión

import { describe, test } from 'vitest';
import fc from 'fast-check';
import { serializeLandmarkPayload } from './connector';
import type { LandmarkPayload } from '../../types/index';

/**
 * JSON cannot distinguish -0 from 0 (JSON.stringify(-0) === "0").
 * We filter out -0 from generated floats since it's not a valid MediaPipe
 * landmark value and cannot survive a JSON round-trip.
 */
const safeFloat = fc
  .double({ min: -1e37, max: 1e37, noNaN: true })
  .filter((v) => !Object.is(v, -0));

describe('Property 1: Serialización de payload con integridad de sesión', () => {
  /**
   * Validates: Requirements 4.5, 4.6
   *
   * For any valid LandmarkPayload generated during an active session,
   * serializing the payload to JSON and deserializing it must produce an
   * object equivalent to the original, and the sessionId field must match
   * the active session identifier.
   */
  test('LandmarkPayload serialization round-trip preserves all fields and sessionId', () => {
    const landmarkArb = fc.record({
      x: safeFloat,
      y: safeFloat,
      z: safeFloat,
    });

    const handArb = fc.record({
      handedness: fc.constantFrom('Left' as const, 'Right' as const),
      landmarks: fc.array(landmarkArb, { minLength: 21, maxLength: 21 }),
    });

    const payloadArb: fc.Arbitrary<LandmarkPayload> = fc.record({
      sessionId: fc.uuid(),
      timestamp: fc.integer({ min: 0 }),
      hands: fc.array(handArb, { maxLength: 2 }),
    });

    fc.assert(
      fc.property(payloadArb, (payload) => {
        const serialized = serializeLandmarkPayload(payload);
        const deserialized: LandmarkPayload = JSON.parse(serialized);

        expect(deserialized).toEqual(payload);
        expect(deserialized.sessionId).toBe(payload.sessionId);
      }),
      { numRuns: 100 }
    );
  });
});
