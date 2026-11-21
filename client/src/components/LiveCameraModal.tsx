import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  RefreshCw,
  X,
  Check,
  AlertTriangle,
  RotateCw,
  Sparkles,
  Maximize2
} from 'lucide-react';

export type CameraGuideType = 'none' | 'food_plate' | 'body_progress' | 'workout_posture';

interface LiveCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File, previewUrl: string) => void;
  title?: string;
  guideType?: CameraGuideType;
  defaultFacingMode?: 'environment' | 'user';
}

export const LiveCameraModal: React.FC<LiveCameraModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  title = 'Live Camera Capture',
  guideType = 'none',
  defaultFacingMode = 'environment'
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(defaultFacingMode);
  const [cameraState, setCameraState] = useState<'loading' | 'streaming' | 'captured' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string>('');
  const [hasMultipleCameras, setHasMultipleCameras] = useState<boolean>(false);

  // Stop camera tracks cleanly
  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.error('Error stopping track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Check for multi-camera support
  useEffect(() => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices()
        .then((devices) => {
          const videoInputs = devices.filter(d => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        })
        .catch(() => setHasMultipleCameras(false));
    }
  }, []);

  // Start live stream
  const startCamera = useCallback(async (mode: 'environment' | 'user') => {
    stopTracks();
    setCameraState('loading');
    setErrorMessage('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('error');
      setErrorMessage('Camera access is not supported by this browser or context. Note: Camera requires HTTPS or localhost.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => console.warn('Video play warning:', e));
          setCameraState('streaming');
        };
      }
    } catch (err: any) {
      console.error('getUserMedia error:', err);
      // Fallback: try basic video constraint without facingMode restriction
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = fallbackStream;
        if (videoRef.current) {
          videoRef.current.srcObject = fallbackStream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.warn('Video play warning:', e));
            setCameraState('streaming');
          };
        }
      } catch (fallbackErr: any) {
        setCameraState('error');
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setErrorMessage('Camera permission was denied. Please allow camera permissions in your browser address bar settings to use live capture.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setErrorMessage('No camera device was detected on your hardware.');
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setErrorMessage('Camera is currently in use by another application or tab.');
        } else {
          setErrorMessage(err.message || 'Unable to access camera.');
        }
      }
    }
  }, [stopTracks]);

  // Handle open/close lifecycle
  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopTracks();
      setCapturedBlob(null);
      setCapturedPreview('');
    }

    return () => {
      stopTracks();
    };
  }, [isOpen, facingMode, startCamera, stopTracks]);

  // Switch between front/rear camera
  const handleToggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  // Capture frame
  const handleCapture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // If using user/front camera, mirror the canvas to match selfie preview
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      setCapturedBlob(blob);
      const url = URL.createObjectURL(blob);
      setCapturedPreview(url);
      setCameraState('captured');
      stopTracks();
    }, 'image/jpeg', 0.92);
  };

  // Retake photo
  const handleRetake = () => {
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    setCapturedBlob(null);
    setCapturedPreview('');
    startCamera(facingMode);
  };

  // Confirm and use captured photo
  const handleConfirm = () => {
    if (!capturedBlob || !capturedPreview) return;
    const timestamp = Date.now();
    const file = new File([capturedBlob], `live-capture-${timestamp}.jpg`, { type: 'image/jpeg' });
    onCapture(file, capturedPreview);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-sm sm:text-base font-black text-white tracking-wide flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-400" />
              <span>{title}</span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {hasMultipleCameras && cameraState === 'streaming' && (
              <button
                type="button"
                onClick={handleToggleFacingMode}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all text-xs flex items-center gap-1.5"
                title={`Switch to ${facingMode === 'environment' ? 'Front' : 'Rear'} Camera`}
              >
                <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline font-bold">
                  {facingMode === 'environment' ? 'Rear' : 'Front'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
              title="Close Camera"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewport Area */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[360px] sm:min-h-[460px]">
          {/* 1. Live Video Stream */}
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${
              cameraState === 'streaming' ? 'block' : 'hidden'
            } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />

          {/* 2. Captured Photo Preview */}
          {cameraState === 'captured' && capturedPreview && (
            <img
              src={capturedPreview}
              alt="Captured frame"
              className="w-full h-full object-contain bg-black animate-in zoom-in-95 duration-200"
            />
          )}

          {/* 3. Positioning Guide Overlays */}
          {cameraState === 'streaming' && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {/* Food Plate Guide */}
              {guideType === 'food_plate' && (
                <div className="relative flex flex-col items-center justify-center">
                  <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 border-dashed border-emerald-400/60 shadow-[0_0_20px_rgba(34,197,94,0.25)] flex items-center justify-center">
                    <div className="w-16 h-16 border-t-2 border-b-2 border-emerald-400/40 rounded-full" />
                    {/* Corner Crosshairs */}
                    <div className="absolute -top-3 w-6 h-0.5 bg-emerald-400" />
                    <div className="absolute -bottom-3 w-6 h-0.5 bg-emerald-400" />
                    <div className="absolute -left-3 h-6 w-0.5 bg-emerald-400" />
                    <div className="absolute -right-3 h-6 w-0.5 bg-emerald-400" />
                  </div>
                  <span className="mt-4 px-3 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    Center meal plate inside ring
                  </span>
                </div>
              )}

              {/* Body Progress Guide (Silhouette + Center Line) */}
              {guideType === 'body_progress' && (
                <div className="relative w-full h-full flex flex-col items-center justify-between py-6">
                  {/* Head Level Guide */}
                  <div className="w-48 border-b-2 border-dashed border-emerald-400/60 text-center pb-1">
                    <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest bg-black/60 px-2 py-0.5 rounded">
                      Head Level
                    </span>
                  </div>

                  {/* Body Posture Silhouette Blueprint */}
                  <div className="relative flex flex-col items-center opacity-75">
                    {/* Head */}
                    <div className="w-16 h-20 rounded-full border-2 border-emerald-400/50 mb-2" />
                    {/* Shoulders */}
                    <div className="w-64 sm:w-72 h-1 border-t-2 border-emerald-400/50 mb-3" />
                    {/* Torso Outline */}
                    <div className="w-44 h-48 border-2 border-dashed border-emerald-400/40 rounded-2xl flex items-center justify-center">
                      <div className="h-full w-0.5 border-r-2 border-dotted border-emerald-400/60" />
                    </div>
                  </div>

                  {/* Feet Alignment Guide */}
                  <div className="w-56 border-t-2 border-dashed border-emerald-400/60 text-center pt-1">
                    <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest bg-black/60 px-2 py-0.5 rounded">
                      Feet Base Line
                    </span>
                  </div>
                </div>
              )}

              {/* Workout Posture Guide (Biomechanics Grid) */}
              {guideType === 'workout_posture' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center p-6">
                  <div className="w-full max-w-md h-72 border-2 border-dashed border-emerald-400/50 rounded-3xl relative flex items-center justify-center">
                    <div className="absolute inset-x-0 h-0.5 bg-emerald-400/30" />
                    <div className="absolute inset-y-0 w-0.5 bg-emerald-400/30" />
                    {/* 45-degree corner lines */}
                    <div className="absolute top-4 left-4 text-[10px] font-mono text-emerald-400/80 bg-black/70 px-2 py-0.5 rounded">
                      Sagittal Plane (Side View Recommended)
                    </div>
                  </div>
                  <span className="mt-3 px-3 py-1 rounded-full bg-black/80 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    Frame full body & barbell in exercise range
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 4. Loading State */}
          {cameraState === 'loading' && (
            <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
              <RefreshCw className="w-10 h-10 text-emerald-400 animate-spin mb-3" />
              <p className="text-sm font-bold text-white mb-1">Accessing Camera Hardware...</p>
              <p className="text-xs text-zinc-400 max-w-xs">
                Requesting permission to access device camera. Please allow when prompted.
              </p>
            </div>
          )}

          {/* 5. Error State */}
          {cameraState === 'error' && (
            <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-3">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <p className="text-base font-bold text-white mb-2">Camera Access Unavailable</p>
              <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
                {errorMessage}
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white transition-colors"
                >
                  Retry Camera
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-bold hover:bg-emerald-400 transition-colors"
                >
                  Switch to Upload Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-800/80 flex items-center justify-between gap-4">
          {cameraState === 'streaming' && (
            <>
              <p className="text-[11px] text-zinc-400 hidden sm:block">
                Hold steady & ensure bright illumination
              </p>

              {/* Shutter Button */}
              <button
                type="button"
                onClick={handleCapture}
                className="mx-auto flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/30 transition-transform active:scale-95 group"
                title="Capture Photograph"
              >
                <div className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Camera className="w-6 h-6 text-black" />
                </div>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="text-xs font-bold text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
            </>
          )}

          {cameraState === 'captured' && (
            <div className="w-full flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                <span>Retake</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold text-zinc-400 hover:text-white transition-colors"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Use Photograph</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
