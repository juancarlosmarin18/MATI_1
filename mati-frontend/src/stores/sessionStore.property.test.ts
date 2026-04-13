import { describe, it } from 'vitest';
import fc from 'fast-check';
import { useSessionStore } from './sessionStore';

// Feature: mati-frontend, Property 13: Unicidad de identificadores de sesión

function resetStore() {
  useSessionStore.setState({
    sessionId: null,
    isActive: false,
    startedAt: null,
    activeTranslation: null,
    history: [],
  });
}

describe('Property 13: Unicidad de identificadores de sesión', () => {
  /**
   * Validates: Requirement 9.6
   *
   * For any N sessions closed (N ≥ 2), all generated session identifiers
   * must be unique (no collisions).
   */
  it('all sessionIds generated across N sessions are unique', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 50 }),
        (n) => {
          resetStore();

          const ids: string[] = [];

          for (let i = 0; i < n; i++) {
            useSessionStore.getState().startSession();
            const id = useSessionStore.getState().sessionId;
            if (id !== null) {
              ids.push(id);
            }
            useSessionStore.getState().endSession();
          }

          const uniqueIds = new Set(ids);
          return uniqueIds.size === ids.length;
        }
      ),
      { numRuns: 100 }
    );
  });
});
