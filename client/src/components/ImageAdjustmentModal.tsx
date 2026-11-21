import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Crop,
  Check,
  X,
  RefreshCw
} from 'lucide-react';

interface ImageAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onApply: (file: File, newPreviewUrl: string) => void;
  title?: string;
}

export const ImageAdjustmentModal: React.FC<ImageAdjustmentModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  onApply,
  title = 'Adjust & Crop Image'
}) => {
  const [rotation, setRotation] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRotation(0);
      setZoom(1);
    }
  }, [isOpen]);

  const handleRotate = (degrees: number) => {
    setRotation(prev => (prev + degrees) % 360);
  };

  const handleApply = () => {
    if (!imageUrl) return;
    setIsProcessing(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsProcessing(false);
        return;
      }

      // Calculate rotated bounds
      const is90or270 = Math.abs(rotation) === 90 || Math.abs(rotation) === 270;
      const targetW = is90or270 ? img.naturalHeight : img.naturalWidth;
      const targetH = is90or270 ? img.naturalWidth : img.naturalHeight;

      canvas.width = targetW;
      canvas.height = targetH;

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      ctx.restore();

      canvas.toBlob((blob) => {
        setIsProcessing(false);
        if (!blob) return;
        const newUrl = URL.createObjectURL(blob);
        const file = new File([blob], `adjusted-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onApply(file, newUrl);
        onClose();
      }, 'image/jpeg', 0.92);
    };

    img.onerror = () => {
      setIsProcessing(false);
      alert('Could not process image transformation.');
    };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm sm:text-base font-black text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Viewport */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[320px] sm:min-h-[400px] p-4">
          <div
            className="relative transition-transform duration-200 flex items-center justify-center max-w-full max-h-full"
            style={{
              transform: `rotate(${rotation}deg) scale(${zoom})`,
              transformOrigin: 'center center'
            }}
          >
            <img
              src={imageUrl}
              alt="Adjustment preview"
              className="max-h-[340px] max-w-full rounded-2xl object-contain shadow-2xl border border-zinc-800"
            />
          </div>

          {/* Framing Target Box */}
          <div className="absolute inset-8 pointer-events-none border-2 border-dashed border-emerald-500/40 rounded-3xl" />
        </div>

        {/* Toolbar Controls */}
        <div className="px-5 py-4 bg-zinc-950 border-t border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRotate(-90)}
                className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1.5"
                title="Rotate 90° Left"
              >
                <RotateCcw className="w-4 h-4 text-emerald-400" />
                <span>-90°</span>
              </button>
              <button
                type="button"
                onClick={() => handleRotate(90)}
                className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1.5"
                title="Rotate 90° Right"
              >
                <RotateCw className="w-4 h-4 text-emerald-400" />
                <span>+90°</span>
              </button>
            </div>

            {/* Zoom Slider */}
            <div className="flex items-center gap-2">
              <ZoomOut className="w-4 h-4 text-zinc-500" />
              <input
                type="range"
                min="0.8"
                max="2.5"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-28 sm:w-36 accent-emerald-500"
              />
              <ZoomIn className="w-4 h-4 text-zinc-500" />
              <span className="text-[11px] font-mono text-zinc-400 w-10 text-right">{Math.round(zoom * 100)}%</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isProcessing}
              className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50"
            >
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{isProcessing ? 'Processing...' : 'Apply & Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
