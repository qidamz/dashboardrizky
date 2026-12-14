import { AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { PerformanceStatus } from '../types/app';

interface StatusBadgeProps {
  status: PerformanceStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  if (status === 'EXCELLENT') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-lg bg-[#2A9D8F]/12 text-[#1E756B] border border-[#2A9D8F]/30 whitespace-nowrap ${pad}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>EXCELLENT</span>
      </span>
    );
  }

  if (status === 'GOOD') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-lg bg-[#264653]/10 text-[#264653] border border-[#264653]/25 whitespace-nowrap ${pad}`}
      >
        <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>GOOD</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-lg bg-[#E76F51]/12 text-[#B84A2F] border border-[#E76F51]/35 whitespace-nowrap ${pad}`}
    >
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>POOR</span>
    </span>
  );
}
