import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, X, Bell } from 'lucide-react';

interface RestTimerModalProps {
  initialSeconds?: number;
  isOpen: boolean;
  onClose: () => void;
  exerciseName?: string;
}

export const RestTimerModal: React.FC<RestTimerModalProps> = ({
  initialSeconds = 60,
  isOpen,
  onClose,
  exerciseName = 'Set Rest'
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(initialSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(true);

  useEffect(() => {
    setTimeLeft(initialSeconds);
    setIsRunning(true);
  }, [initialSeconds, isOpen]);

  useEffect(() => {
    let timer: any;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      // Trigger Web Audio API Beep
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.6);
      } catch (e) {
        console.log('Audio not supported or permitted');
      }

      // Trigger navigator vibrate if mobile
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    }
    return () => clearInterval(timer);
  }, [isRunning, timeLeft]);

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  const progressPct = ((initialSeconds - timeLeft) / initialSeconds) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-sm glass-panel border border-emerald-500/40 rounded-3xl p-6 text-center shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-full bg-white/5 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center gap-2 text-emerald-400 mb-2">
          <Bell className="w-5 h-5 animate-bounce" />
          <span className="text-xs font-bold uppercase tracking-wider">Rest Timer</span>
        </div>

        <h3 className="text-lg font-bold text-white mb-4 line-clamp-1">{exerciseName}</h3>

        {/* Big Countdown Display */}
        <div className="relative w-40 h-40 mx-auto mb-6 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="#22c55e"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 70}
              strokeDashoffset={2 * Math.PI * 70 * (1 - progressPct / 100)}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-black text-white font-mono tracking-tighter">
              {formatted}
            </span>
            <span className="text-xs font-medium text-emerald-400 mt-1">
              {timeLeft === 0 ? 'REST DONE! 🔥' : 'RECOVERING'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="p-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold shadow-lg shadow-emerald-500/30 transition-transform active:scale-95"
          >
            {isRunning ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
          </button>
          <button
            onClick={() => {
              setTimeLeft(initialSeconds);
              setIsRunning(true);
            }}
            className="p-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white transition-colors"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
        </div>

        {/* Preset Adjustment Pills */}
        <div className="flex justify-center gap-2">
          {[30, 60, 90, 120].map((s) => (
            <button
              key={s}
              onClick={() => {
                setTimeLeft(s);
                setIsRunning(true);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                timeLeft === s
                  ? 'bg-emerald-500/20 border border-emerald-500 text-emerald-300'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-400'
              }`}
            >
              {s}s
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

