import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AssetRiskLevel } from '../../types';
import { cn } from '../../utils';

export interface RiskBadgeProps {
  level: AssetRiskLevel;
  className?: string;
}

const RISK_STYLES: Record<
  AssetRiskLevel,
  { label: string; container: string; Icon: typeof ShieldCheck }
> = {
  low: {
    label: 'Low risk',
    container: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    Icon: ShieldCheck,
  },
  medium: {
    label: 'Medium risk',
    container: 'bg-sky-50 text-sky-800 ring-sky-200',
    Icon: ShieldCheck,
  },
  high: {
    label: 'High risk',
    container: 'bg-amber-50 text-amber-800 ring-amber-200',
    Icon: AlertTriangle,
  },
  critical: {
    label: 'Critical risk',
    container: 'bg-red-50 text-red-800 ring-red-200',
    Icon: ShieldAlert,
  },
};

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const { label, container, Icon } = RISK_STYLES[level];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
        container,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
