import { create } from 'zustand';
import type { AccessibilityState } from '../types/index';

interface AccessibilityActions {
  toggleHighContrast: () => void;
  setHighContrast: (value: boolean) => void;
}

type AccessibilityStore = AccessibilityState & AccessibilityActions;

export const useAccessibilityStore = create<AccessibilityStore>((set) => ({
  // Initial state
  highContrast: false,

  toggleHighContrast: () =>
    set((state) => ({ highContrast: !state.highContrast })),

  setHighContrast: (value: boolean) => set({ highContrast: value }),
}));
