import { describe, it, expect, beforeEach } from 'vitest';
import { useSessionStore } from './sessionStore';
import type { TranslationResult } from '../types/index';

function getStore() {
  return useSessionStore.getState();
}

function resetStore() {
  useSessionStore.setState({
    sessionId: null,
    isActive: false,
    startedAt: null,
    activeTranslation: null,
    history: [],
  });
}

const makeResult = (overrides: Partial<TranslationResult> = {}): TranslationResult => ({
  sessionId: 'test-session',
  text: 'hola',
  confidence: 0.9,
  timestamp: Date.now(),
  ...overrides,
});

describe('SessionStore', () => {
  beforeEach(resetStore);

  describe('startSession', () => {
    it('sets isActive to true', () => {
      getStore().startSession();
      expect(getStore().isActive).toBe(true);
    });

    it('generates a non-null sessionId', () => {
      getStore().startSession();
      expect(getStore().sessionId).not.toBeNull();
    });

    it('sets startedAt to a recent timestamp', () => {
      const before = Date.now();
      getStore().startSession();
      const after = Date.now();
      expect(getStore().startedAt).toBeGreaterThanOrEqual(before);
      expect(getStore().startedAt).toBeLessThanOrEqual(after);
    });

    it('clears history and activeTranslation', () => {
      // Pre-populate state
      useSessionStore.setState({
        history: [
          {
            id: '1',
            originalText: 'prev',
            displayText: 'prev',
            confidence: 0.8,
            timestamp: 0,
            corrected: false,
          },
        ],
        activeTranslation: { id: '2', text: 'active', confidence: 0.9, timestamp: 0 },
      });
      getStore().startSession();
      expect(getStore().history).toHaveLength(0);
      expect(getStore().activeTranslation).toBeNull();
    });

    it('generates unique sessionIds on successive calls', () => {
      getStore().startSession();
      const id1 = getStore().sessionId;
      getStore().startSession();
      const id2 = getStore().sessionId;
      expect(id1).not.toBe(id2);
    });
  });

  describe('endSession', () => {
    it('resets all state to initial values', () => {
      getStore().startSession();
      getStore().endSession();
      const state = getStore();
      expect(state.isActive).toBe(false);
      expect(state.sessionId).toBeNull();
      expect(state.startedAt).toBeNull();
      expect(state.activeTranslation).toBeNull();
      expect(state.history).toHaveLength(0);
    });
  });

  describe('addTranslation', () => {
    it('sets activeTranslation from the result', () => {
      getStore().startSession();
      const result = makeResult({ text: 'gracias' });
      getStore().addTranslation(result);
      expect(getStore().activeTranslation?.text).toBe('gracias');
    });

    it('does not add to history when there is no previous activeTranslation', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'primera' }));
      expect(getStore().history).toHaveLength(0);
    });

    it('moves previous activeTranslation to history on second call', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'primera' }));
      getStore().addTranslation(makeResult({ text: 'segunda' }));
      expect(getStore().history).toHaveLength(1);
      expect(getStore().history[0].originalText).toBe('primera');
      expect(getStore().history[0].displayText).toBe('primera');
      expect(getStore().history[0].corrected).toBe(false);
    });

    it('history grows by 1 with each subsequent translation', () => {
      getStore().startSession();
      for (let i = 0; i < 5; i++) {
        getStore().addTranslation(makeResult({ text: `word-${i}` }));
      }
      // 5 translations → 4 in history, 1 active
      expect(getStore().history).toHaveLength(4);
    });
  });

  describe('applyCorrection', () => {
    it('updates displayText and marks corrected', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'original' }));
      getStore().addTranslation(makeResult({ text: 'second' }));
      const entry = getStore().history[0];
      getStore().applyCorrection(entry.id, 'corregido');
      const updated = getStore().history.find((e) => e.id === entry.id)!;
      expect(updated.displayText).toBe('corregido');
      expect(updated.corrected).toBe(true);
      expect(updated.correctedAt).toBeDefined();
    });

    it('preserves originalText after correction', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'original' }));
      getStore().addTranslation(makeResult({ text: 'second' }));
      const entry = getStore().history[0];
      getStore().applyCorrection(entry.id, 'corregido');
      const updated = getStore().history.find((e) => e.id === entry.id)!;
      expect(updated.originalText).toBe('original');
    });

    it('does not affect other history entries', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'uno' }));
      getStore().addTranslation(makeResult({ text: 'dos' }));
      getStore().addTranslation(makeResult({ text: 'tres' }));
      const [first] = getStore().history;
      getStore().applyCorrection(first.id, 'UNO corregido');
      const second = getStore().history[1];
      expect(second.corrected).toBe(false);
      expect(second.displayText).toBe('dos');
    });

    it('does nothing when id does not match any entry', () => {
      getStore().startSession();
      getStore().addTranslation(makeResult({ text: 'uno' }));
      getStore().addTranslation(makeResult({ text: 'dos' }));
      const historyBefore = getStore().history.map((e) => ({ ...e }));
      getStore().applyCorrection('non-existent-id', 'x');
      const historyAfter = getStore().history;
      expect(historyAfter).toEqual(historyBefore);
    });
  });
});
