// M.A.T.I Frontend — React hook for MediaPipe Web Worker lifecycle management
import { useEffect, useRef, useState } from 'react';
import type { HandLandmarks, WorkerOutMessage } from '../types/index';
import { useConnectionStore } from '../stores/connectionStore';

interface UseMediaPipeWorkerOptions {
  onLandmarks?: (hands: HandLandmarks[]) => void;
}

interface UseMediaPipeWorkerResult {
  processFrame: (imageData: ImageData) => void;
  workerReady: boolean;
}

export function useMediaPipeWorker(
  options?: UseMediaPipeWorkerOptions
): UseMediaPipeWorkerResult {
  const [workerReady, setWorkerReady] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const onLandmarksRef = useRef(options?.onLandmarks);

  // Keep callback ref up to date without re-running the effect
  useEffect(() => {
    onLandmarksRef.current = options?.onLandmarks;
  }, [options?.onLandmarks]);

  useEffect(() => {
    const worker = new Worker(
      new URL('./mediapipe.worker.ts', import.meta.url),
      { type: 'module' }
    );

    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;

      switch (msg.type) {
        case 'READY':
          setWorkerReady(true);
          break;

        case 'LANDMARKS':
          useConnectionStore.getState().setHandStatus('detected');
          onLandmarksRef.current?.(msg.hands);
          break;

        case 'NO_HANDS':
          useConnectionStore.getState().setHandStatus('no-signal');
          break;

        case 'ERROR':
          console.error('[useMediaPipeWorker] Worker error:', msg.message);
          break;
      }
    };

    // Send INIT to start MediaPipe initialization inside the worker
    worker.postMessage({ type: 'INIT' });

    return () => {
      worker.terminate();
      workerRef.current = null;
      setWorkerReady(false);
    };
  }, []);

  function processFrame(imageData: ImageData): void {
    workerRef.current?.postMessage({ type: 'PROCESS_FRAME', imageData });
  }

  return { processFrame, workerReady };
}
