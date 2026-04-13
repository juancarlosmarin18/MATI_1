import { create } from 'zustand';
import type { SessionState, Translation, TranslationResult, HistoryEntry } from '../types/index';

interface SessionActions {
  startSession: () => void;
  endSession: () => void;
  addTranslation: (result: TranslationResult) => void;
  applyCorrection: (id: string, correctedText: string) => void;
}

type SessionStore = SessionState & SessionActions;

export const useSessionStore = create<SessionStore>((set) => ({
  // Initial state
  sessionId: null,
  isActive: false,
  startedAt: null,
  activeTranslation: null,
  history: [],

  startSession: () => {
    set({
      sessionId: crypto.randomUUID(),
      isActive: true,
      startedAt: Date.now(),
      activeTranslation: null,
      history: [],
    });
  },

  endSession: () => {
    set({
      sessionId: null,
      isActive: false,
      startedAt: null,
      activeTranslation: null,
      history: [],
    });
  },

  addTranslation: (result: TranslationResult) => {
    set((state) => {
      const newTranslation: Translation = {
        id: crypto.randomUUID(),
        text: result.text,
        confidence: result.confidence,
        timestamp: result.timestamp,
      };

      const updatedHistory: HistoryEntry[] = state.activeTranslation
        ? [
            ...state.history,
            {
              id: state.activeTranslation.id,
              originalText: state.activeTranslation.text,
              displayText: state.activeTranslation.text,
              confidence: state.activeTranslation.confidence,
              timestamp: state.activeTranslation.timestamp,
              corrected: false,
            },
          ]
        : state.history;

      return {
        activeTranslation: newTranslation,
        history: updatedHistory,
      };
    });
  },

  applyCorrection: (id: string, correctedText: string) => {
    set((state) => ({
      history: state.history.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              displayText: correctedText,
              corrected: true,
              correctedAt: Date.now(),
            }
          : entry
      ),
    }));
  },
}));
