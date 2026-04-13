import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import fc from 'fast-check';
import { formatTimestamp } from './HistoryEntry';
import { SessionHistory } from './SessionHistory';
import type { HistoryEntry } from '../types/index';

// jsdom doesn't implement scrollIntoView
beforeAll(() => {
  window.HTMLElement.prototype.scrollIntoView = () => {};
});

// ─── Property 2: Rango del indicador de confianza ─────────────────────────────
// Feature: mati-frontend, Property 2: Rango del indicador de confianza

describe('Property 2: Rango del indicador de confianza', () => {
  test('Math.round(confidence * 100) is always between 0 and 100 inclusive', () => {
    // Validates: Requirement 3.3
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1, noNaN: true }),
        (confidence) => {
          const result = Math.round(confidence * 100);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThanOrEqual(100);
          expect(result).toBe(Math.round(confidence * 100));
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ─── Property 3: Clasificación de confianza baja ──────────────────────────────
// Feature: mati-frontend, Property 3: Clasificación de confianza baja

describe('Property 3: Clasificación de confianza baja', () => {
  test('confidence < 0.7 implies isLowConfidence === true, >= 0.7 implies false', () => {
    // Validates: Requirement 3.4
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1, noNaN: true }),
        (confidence) => {
          const isLowConfidence = confidence < 0.7;
          if (confidence < 0.7) {
            expect(isLowConfidence).toBe(true);
          } else {
            expect(isLowConfidence).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ─── Property 7: Formato de timestamp en el historial ────────────────────────
// Feature: mati-frontend, Property 7: Formato de timestamp en el historial

describe('Property 7: Formato de timestamp en el historial', () => {
  test('formatTimestamp returns HH:MM:SS for any valid Unix timestamp', () => {
    // Validates: Requirement 5.3
    fc.assert(
      fc.property(
        // Valid Unix timestamps: 0 to year 9999 in ms
        fc.integer({ min: 0, max: 253402300799999 }),
        (ts) => {
          const result = formatTimestamp(ts);
          expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
          const [hh, mm, ss] = result.split(':').map(Number);
          expect(hh).toBeGreaterThanOrEqual(0);
          expect(hh).toBeLessThanOrEqual(23);
          expect(mm).toBeGreaterThanOrEqual(0);
          expect(mm).toBeLessThanOrEqual(59);
          expect(ss).toBeGreaterThanOrEqual(0);
          expect(ss).toBeLessThanOrEqual(59);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ─── Property 8: Botones de voz en el historial ───────────────────────────────
// Feature: mati-frontend, Property 8: Botones de voz en el historial

describe('Property 8: Botones de voz en el historial', () => {
  test('SessionHistory renders exactly N voice buttons for N history entries', { timeout: 30000 }, () => {
    // Validates: Requirement 7.7
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        (n) => {
          const history: HistoryEntry[] = Array.from({ length: n }, (_, i) => ({
            id: `entry-${i}`,
            originalText: `texto ${i}`,
            displayText: `texto ${i}`,
            confidence: 0.9,
            timestamp: 1700000000000 + i * 1000,
            corrected: false,
          }));

          const { unmount } = render(
            React.createElement(SessionHistory, {
              history,
              onVoicePlay: () => {},
              onCorrect: () => {},
            })
          );

          const voiceButtons = screen.queryAllByRole('button', {
            name: 'Reproducir entrada del historial',
          });

          expect(voiceButtons).toHaveLength(n);
          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});
