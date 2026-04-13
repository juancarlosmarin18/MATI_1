// M.A.T.I Frontend — MediaPipe Hands Web Worker
import type { HandLandmarks, WorkerInMessage, WorkerOutMessage } from '../types/index';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let handsInstance: any = null;
let isInitialized = false;

function postOut(msg: WorkerOutMessage): void {
  self.postMessage(msg);
}

async function initMediaPipe(): Promise<void> {
  try {
    // Dynamic import so the worker is importable even if @mediapipe/hands is absent
    const { Hands } = await import('@mediapipe/hands');

    handsInstance = new Hands({
      locateFile: (file: string) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    handsInstance.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    handsInstance.onResults((results: any) => {
      if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        postOut({ type: 'NO_HANDS' });
        return;
      }

      const hands: HandLandmarks[] = results.multiHandLandmarks.map(
        (landmarkList: any[], index: number) => {
          const handednessEntry =
            results.multiHandedness?.[index]?.label ?? 'Left';
          const handedness: 'Left' | 'Right' =
            handednessEntry === 'Right' ? 'Right' : 'Left';

          return {
            handedness,
            landmarks: landmarkList.map((lm: any) => ({
              x: lm.x,
              y: lm.y,
              z: lm.z,
            })),
          };
        }
      );

      postOut({ type: 'LANDMARKS', hands });
    });

    await handsInstance.initialize();
    isInitialized = true;
    postOut({ type: 'READY' });
  } catch (err: unknown) {
    const reason = err instanceof Error ? err.message : String(err);
    postOut({
      type: 'ERROR',
      message: `MediaPipe Hands initialization failed: ${reason}`,
    });
  }
}

async function processFrame(imageData: ImageData): Promise<void> {
  if (!isInitialized || !handsInstance) {
    postOut({ type: 'ERROR', message: 'Worker not initialized. Send INIT first.' });
    return;
  }

  try {
    // Create an ImageBitmap from the ImageData to pass to MediaPipe
    const bitmap = await createImageBitmap(imageData);
    await handsInstance.send({ image: bitmap });
    bitmap.close();
  } catch (err: unknown) {
    const reason = err instanceof Error ? err.message : String(err);
    postOut({ type: 'ERROR', message: `Frame processing error: ${reason}` });
  }
}

self.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;

  switch (msg.type) {
    case 'INIT':
      initMediaPipe();
      break;
    case 'PROCESS_FRAME':
      processFrame(msg.imageData);
      break;
    default:
      postOut({ type: 'ERROR', message: `Unknown message type: ${(msg as any).type}` });
  }
};
