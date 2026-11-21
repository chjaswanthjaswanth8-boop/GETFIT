import React from 'react';

interface StatRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  glowColor?: string;
  icon?: React.ReactNode;
  label?: string;
  value?: string | number;
  subValue?: string;
}

export const StatRing: React.FC<StatRingProps> = ({
  percentage,
  size = 140,
  strokeWidth = 10,
  color = '#22c55e',
  glowColor = 'rgba(34, 197, 94, 0.4)',
  icon,
  label,
  value,
  subValue
}) => {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center relative">
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          className="transform -rotate-90 origin-center overflow-visible"
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Animated Progress Ring with Glow */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
              filter: `drop-shadow(0 0 6px ${glowColor})`
            }}
          />
        </svg>

        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 pointer-events-none">
          {icon && <div className="mb-0.5 text-zinc-300">{icon}</div>}
          {value !== undefined && (
            <span className="text-xl font-extrabold text-white tracking-tight leading-tight">
              {value}
            </span>
          )}
          {subValue && (
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
              {subValue}
            </span>
          )}
        </div>
      </div>

      {label && (
        <span className="mt-2 text-xs font-semibold text-zinc-300 uppercase tracking-wider">
          {label}
        </span>
      )}
    </div>
  );
};

