import React, { useEffect, useRef, useCallback } from 'react';
import type { HandLandmarks, CameraError } from '../types/index';
import { useConnectionStore } from '../stores/connectionStore';
import { useMediaPipeWorker } from '../workers/useMediaPipeWorker';
import { LandmarkOverlay } from './LandmarkOverlay';
import { HandStatusBadge } from './HandStatusBadge';

interface CameraFeedProps {
  onLandmarksDetected: (landmarks: HandLandmarks[]) => void;
  onCameraError: (error: CameraError) => void;
}

export function CameraFeed({ onLandmarksDetected, onCameraError }: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const handsRef = useRef<HandLandmarks[]>([]);

  const setCameraStatus = useConnectionStore((s) => s.setCameraStatus);

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [videoDimensions, setVideoDimensions] = React.useState({ width: 640, height: 480 });

  const handleLandmarks = useCallback((hands: HandLandmarks[]) => {
    handsRef.current = hands;
    onLandmarksDetected(hands);
  }, [onLandmarksDetected]);

  const { processFrame, workerReady } = useMediaPipeWorker({ onLandmarks: handleLandmarks });

  const captureFrame = useCallback((timestamp: number) => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(captureFrame);
      return;
    }

    // Throttle to ≥15 fps (max ~66ms between frames)
    const elapsed = timestamp - lastFrameTimeRef.current;
    if (elapsed >= 66 && workerReady) {
      lastFrameTimeRef.current = timestamp;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        processFrame(imageData);
      }
    }

    rafRef.current = requestAnimationFrame(captureFrame);
  }, [processFrame, workerReady]);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current) {
              setVideoDimensions({
                width: videoRef.current.videoWidth || 640,
                height: videoRef.current.videoHeight || 480,
              });
            }
          };
        }
        setCameraStatus('active');
        rafRef.current = requestAnimationFrame(captureFrame);
      } catch (err) {
        if (cancelled) return;
        const error = err as Error;
        if (error.name === 'NotAllowedError') {
          setCameraStatus('no-permission');
          setErrorMessage('Permiso de cámara denegado. Por favor, permita el acceso a la cámara.');
          onCameraError({ type: 'PERMISSION_DENIED' });
        } else if (error.name === 'NotFoundError') {
          setCameraStatus('disconnected');
          setErrorMessage('No se encontró ninguna cámara. Verifique la conexión del dispositivo.');
          onCameraError({ type: 'DEVICE_NOT_FOUND' });
        } else {
          setCameraStatus('disconnected');
          setErrorMessage('Error al acceder a la cámara. Verifique la conexión del dispositivo.');
          onCameraError({ type: 'DEVICE_DISCONNECTED' });
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [captureFrame, setCameraStatus, onCameraError]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
        aria-label="Vista de cámara"
      />
      <LandmarkOverlay
        hands={handsRef.current}
        width={videoDimensions.width}
        height={videoDimensions.height}
      />
      <HandStatusBadge />
      {errorMessage && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70"
        >
          <p className="text-white text-center px-6 text-lg">{errorMessage}</p>
        </div>
      )}
    </div>
  );
}
