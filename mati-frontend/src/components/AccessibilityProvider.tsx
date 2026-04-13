import { useEffect } from 'react';
import { useAccessibilityStore } from '../stores/accessibilityStore';

interface AccessibilityProviderProps {
  children: React.ReactNode;
}

export function AccessibilityProvider({ children }: AccessibilityProviderProps) {
  const highContrast = useAccessibilityStore((s) => s.highContrast);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  }, [highContrast]);

  return <>{children}</>;
}
