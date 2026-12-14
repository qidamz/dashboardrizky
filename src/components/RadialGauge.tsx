import { motion } from 'motion/react';
import { AnimatedNumber } from './AnimatedNumber';

interface RadialGaugeProps {
  percentage: number;
  label: string;
  sublabel?: string;
  size?: number;
}

export function RadialGauge({
  percentage,
  label,
  sublabel,
  size = 112,
}: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(38, 70, 83, 0.12)"
            strokeWidth={stroke}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#velloriaTealGrad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
          <defs>
            <linearGradient id="velloriaTealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2A9D8F" />
              <stop offset="100%" stopColor="#E76F51" />
            </linearGradient>
          </defs>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <AnimatedNumber
            value={percentage}
            formatter={(v) => `${Math.round(v)}%`}
            className="text-xl font-bold text-[#264653] font-mono-num"
          />
          <span className="text-[10px] text-[#4F6D7A]">{label}</span>
        </div>
      </div>

      {sublabel && (
        <p className="text-xs text-[#4F6D7A] leading-relaxed">{sublabel}</p>
      )}
    </div>
  );
}
