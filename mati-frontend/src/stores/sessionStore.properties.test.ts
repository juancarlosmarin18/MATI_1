import { describe, it } from 'vitest';
import fc from 'fast-check';
import { useSessionStore } from './sessionStore';
import type { TranslationResult } from '../types/index';

function resetStore() {
  useSessionStore.setState({
    sessionId: null,
    isActive: false,
    startedAt: null,
    activeTranslation: null,
    history: [],
  });
}

const translationResultArb = fc.record<TranslationResult>({
  sessionId: fc.uuid(),
  text: fc.string({ minLength: 1, maxLength: 100 }),
  confidence: fc.float({ min: 0, max: 1, noNaN: true }),
  timestamp: fc.integer({ min: 0 }),
});

// Feature: mati-frontend, Property 4: Crecimiento del historial con cada traducción

describe('Property 4: Crecimiento del historial con cada traducción', () => {
  /**
   * Validates: Requirement 3.5
   *
   * For any sequence of N translations received from the backend during a session,
   * Historial_Sesion must contain exactly N−1 entries and activeTranslation must
   * be the last translation received.
   */
  it('history has N-1 entries and activeTranslation is the last after N translations', () => {
    fc.assert(
      fc.property(
        fc.array(translationResultArb, { minLength: 1, maxLength: 30 }),
        (translations) => {
          resetStore();
          useSessionStore.getState().startSession();

          for (const t of translations) {
            useSessionStore.getState().addTranslation(t);
          }

          const state = useSessionStore.getState();
          const n = translations.length;

          // History must have exactly N-1 entries
          if (state.history.length !== n - 1) return false;

          // activeTranslation must be the last translation received
          if (state.activeTranslation === null) return false;
          if (state.activeTranslation.text !== translations[n - 1].text) return false;

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: mati-frontend, Property 5: Corrección preserva el texto original

describe('Property 5: Corrección preserva el texto original', () => {
  /**
   * Validates: Requirements 6.3, 6.4
   *
   * For any manual correction applied to a history entry, after confirming:
   * - displayText must equal the corrected text
   * - corrected must be true
   * - originalText must be identical to the original automatic translation text (never modified)
   */
  it('after applyCorrection: displayText is corrected, corrected=true, originalText unchanged', () => {
    fc.assert(
      fc.property(
        // At least 2 translations so there is at least 1 history entry
        fc.array(translationResultArb, { minLength: 2, maxLength: 20 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        (translations, correctedText) => {
          resetStore();
          useSessionStore.getState().startSession();

          for (const t of translations) {
            useSessionStore.getState().addTranslation(t);
          }

          const stateBefore = useSessionStore.getState();
          if (stateBefore.history.length === 0) return true; // guard

          // Pick the first history entry to correct
          const entryToCorrect = stateBefore.history[0];
          const originalText = entryToCorrect.originalText;

          useSessionStore.getState().applyCorrection(entryToCorrect.id, correctedText);

          const stateAfter = useSessionStore.getState();
          const correctedEntry = stateAfter.history.find((e) => e.id === entryToCorrect.id);

          if (!correctedEntry) return false;

          return (
            correctedEntry.displayText === correctedText &&
            correctedEntry.corrected === true &&
            correctedEntry.originalText === originalText
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: mati-frontend, Property 6: Historial se vacía al iniciar nueva sesión

describe('Property 6: Historial se vacía al iniciar nueva sesión', () => {
  /**
   * Validates: Requirement 5.6
   *
   * For any history with N entries (N ≥ 0), when starting a new session
   * the Historial_Sesion must contain exactly 0 entries.
   */
  it('history is empty after starting a new session regardless of prior entries', () => {
    fc.assert(
      fc.property(
        fc.array(translationResultArb, { minLength: 0, maxLength: 30 }),
        (translations) => {
          resetStore();
          useSessionStore.getState().startSession();

          // Populate history with N translations
          for (const t of translations) {
            useSessionStore.getState().addTranslation(t);
          }

          // Start a new session (endSession then startSession)
          useSessionStore.getState().endSession();
          useSessionStore.getState().startSession();

          const state = useSessionStore.getState();
          return state.history.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });
});
