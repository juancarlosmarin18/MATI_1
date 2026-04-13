import { useEffect, useRef } from 'react';
import type { HandLandmarks } from '../types/index';

interface LandmarkOverlayProps {
  hands: HandLandmarks[];
  width: number;
  height: number;
}

// Standard MediaPipe hand connections
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm
  [5, 9], [9, 13], [13, 17],
];

export function LandmarkOverlay({ hands, width, height }: LandmarkOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (hands.length === 0) return;

    for (const hand of hands) {
      const { landmarks } = hand;

      // Draw connections
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
      ctx.lineWidth = 2;
      for (const [a, b] of HAND_CONNECTIONS) {
        const lmA = landmarks[a];
        const lmB = landmarks[b];
        if (!lmA || !lmB) continue;
        ctx.beginPath();
        ctx.moveTo(lmA.x * canvas.width, lmA.y * canvas.height);
        ctx.lineTo(lmB.x * canvas.width, lmB.y * canvas.height);
        ctx.stroke();
      }

      // Draw landmark dots
      ctx.fillStyle = 'rgba(255, 0, 0, 0.9)';
      for (const lm of landmarks) {
        ctx.beginPath();
        ctx.arc(lm.x * canvas.width, lm.y * canvas.height, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [hands, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
