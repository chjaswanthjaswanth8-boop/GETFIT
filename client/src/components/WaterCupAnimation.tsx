import React from 'react';
import { Droplet } from 'lucide-react';

interface WaterCupAnimationProps {
  currentMl: number;
  targetMl: number;
  percentage: number;
  onQuickAdd: (ml: number) => void;
}

export const WaterCupAnimation: React.FC<WaterCupAnimationProps> = ({
  currentMl,
  targetMl,
  percentage,
  onQuickAdd
}) => {
  const clampedPct = Math.min(100, Math.max(0, percentage));

  return (
    <div className="flex flex-col items-center">
      {/* Stylized Glass Bottle Container */}
      <div className="relative w-36 h-56 rounded-b-[40px] rounded-t-2xl border-2 border-cyan-500/30 bg-zinc-950/70 overflow-hidden shadow-[0_0_30px_rgba(6,182,212,0.15)] flex flex-col justify-end">
        {/* Measurement Ticks on side */}
        <div className="absolute right-2 top-4 bottom-4 flex flex-col justify-between text-[9px] font-mono text-cyan-400/50 pointer-events-none select-none z-20">
          <span>{targetMl}ml</span>
          <span>{Math.round(targetMl * 0.75)}ml</span>
          <span>{Math.round(targetMl * 0.5)}ml</span>
          <span>{Math.round(targetMl * 0.25)}ml</span>
          <span>0ml</span>
        </div>

        {/* Liquid Layer with Height Transition */}
        <div
          className="relative w-full bg-gradient-to-t from-cyan-600 to-blue-500 transition-all duration-700 ease-out flex items-center justify-center overflow-hidden"
          style={{ height: `${clampedPct}%` }}
        >
          {/* Animated Wave Top */}
          <div className="absolute top-0 left-0 right-0 h-4 bg-cyan-400/30 blur-[1px] animate-pulse" />

          {/* Bubbles */}
          <div className="absolute bottom-2 left-6 w-2 h-2 rounded-full bg-white/40 animate-bounce" />
          <div className="absolute bottom-6 right-8 w-1.5 h-1.5 rounded-full bg-white/50 animate-ping" />
        </div>

        {/* Center Float Percentage Info */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none z-30">
          <Droplet className="w-6 h-6 text-cyan-400 mb-1 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
          <span className="text-2xl font-black text-white drop-shadow-md">
            {currentMl} <span className="text-xs font-semibold text-cyan-300">ml</span>
          </span>
          <span className="text-xs font-bold text-cyan-200 bg-cyan-950/70 px-2 py-0.5 rounded-full border border-cyan-500/40 mt-1">
            {clampedPct}% Goal
          </span>
        </div>
      </div>

      {/* Quick Add Pills */}
      <div className="flex items-center gap-2 mt-4 flex-wrap justify-center">
        {[100, 250, 500, 750].map((ml) => (
          <button
            key={ml}
            onClick={() => onQuickAdd(ml)}
            className="px-3 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-600/40 text-cyan-300 hover:text-cyan-100 text-xs font-semibold transition-all shadow-sm active:scale-95 flex items-center gap-1"
          >
            <span>+{ml}ml</span>
          </button>
        ))}
      </div>
    </div>
  );
};

