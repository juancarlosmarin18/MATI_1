import { describe, it, expect, beforeEach } from 'vitest';
import { useAccessibilityStore } from './accessibilityStore';

describe('AccessibilityStore', () => {
  beforeEach(() => {
    useAccessibilityStore.setState({ highContrast: false });
  });

  it('should initialize with highContrast false', () => {
    const { highContrast } = useAccessibilityStore.getState();
    expect(highContrast).toBe(false);
  });

  it('toggleHighContrast should switch false to true', () => {
    const { toggleHighContrast } = useAccessibilityStore.getState();
    toggleHighContrast();
    expect(useAccessibilityStore.getState().highContrast).toBe(true);
  });

  it('toggleHighContrast should switch true back to false', () => {
    useAccessibilityStore.setState({ highContrast: true });
    const { toggleHighContrast } = useAccessibilityStore.getState();
    toggleHighContrast();
    expect(useAccessibilityStore.getState().highContrast).toBe(false);
  });

  it('setHighContrast(true) should set highContrast to true', () => {
    const { setHighContrast } = useAccessibilityStore.getState();
    setHighContrast(true);
    expect(useAccessibilityStore.getState().highContrast).toBe(true);
  });

  it('setHighContrast(false) should set highContrast to false', () => {
    useAccessibilityStore.setState({ highContrast: true });
    const { setHighContrast } = useAccessibilityStore.getState();
    setHighContrast(false);
    expect(useAccessibilityStore.getState().highContrast).toBe(false);
  });

  it('preference persists in-memory across multiple toggles', () => {
    const { toggleHighContrast } = useAccessibilityStore.getState();
    toggleHighContrast(); // true
    toggleHighContrast(); // false
    toggleHighContrast(); // true
    expect(useAccessibilityStore.getState().highContrast).toBe(true);
  });
});
