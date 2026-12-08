import { AlertTriangle, CheckCircle2, OctagonAlert } from 'lucide-react';
import type { RiskLevel } from '../types';

interface RiskBadgeProps {
  level: RiskLevel;
}

const CONFIG: Record<RiskLevel, { textClass: string; Icon: typeof CheckCircle2 }> = {
  Safe: {
    textClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  'At Risk': {
    textClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  Critical: {
    textClass: 'text-rose-700',
    Icon: OctagonAlert,
  },
};

export function RiskBadge({ level }: RiskBadgeProps) {
  const { textClass, Icon } = CONFIG[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${textClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}
