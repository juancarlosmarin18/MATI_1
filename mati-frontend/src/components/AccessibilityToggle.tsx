import { useAccessibilityStore } from '../stores/accessibilityStore';

export function AccessibilityToggle() {
  const highContrast = useAccessibilityStore((s) => s.highContrast);
  const toggleHighContrast = useAccessibilityStore((s) => s.toggleHighContrast);

  return (
    <button
      onClick={toggleHighContrast}
      aria-label={
        highContrast
          ? 'Desactivar modo alto contraste'
          : 'Activar modo alto contraste'
      }
      className="min-w-[44px] min-h-[44px] px-3 py-2 rounded border border-current"
    >
      {highContrast ? 'Alto contraste: ON' : 'Alto contraste: OFF'}
    </button>
  );
}
