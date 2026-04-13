import { useEffect, useState } from 'react';
import { useConnectionStore } from '../stores/connectionStore';

export function HandStatusBadge() {
  const handStatus = useConnectionStore((s) => s.handStatus);
  const [showNoSignal, setShowNoSignal] = useState(false);

  useEffect(() => {
    if (handStatus === 'no-signal') {
      const timer = setTimeout(() => setShowNoSignal(true), 1000);
      return () => clearTimeout(timer);
    } else {
      setShowNoSignal(false);
    }
  }, [handStatus]);

  if (handStatus === 'detected') {
    return (
      <div
        role="status"
        aria-label="Estado de detección de manos: Manos detectadas"
        className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-green-500 text-white text-sm font-medium"
      >
        Manos detectadas
      </div>
    );
  }

  if (showNoSignal) {
    return (
      <div
        role="status"
        aria-label="Estado de detección de manos: Sin señal"
        className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-amber-400 text-white text-sm font-medium"
      >
        Sin señal
      </div>
    );
  }

  return null;
}
