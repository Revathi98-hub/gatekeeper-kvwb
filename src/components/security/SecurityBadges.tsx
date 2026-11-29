import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { SecurityAlertStatus, SecurityRiskCategory } from '../../types';
import { cn } from '../../utils';
import { StatusBadge, type StatusBadgeValue } from '../common';

const CATEGORY_STYLES: Record<
  SecurityRiskCategory,
  { label: string; classes: string; Icon: typeof ShieldAlert }
> = {
  high: {
    label: 'High Risk',
    classes: 'bg-red-50 text-red-800 ring-red-200',
    Icon: ShieldAlert,
  },
  medium: {
    label: 'Medium Risk',
    classes: 'bg-amber-50 text-amber-800 ring-amber-200',
    Icon: AlertTriangle,
  },
  low: {
    label: 'Low Risk',
    classes: 'bg-slate-100 text-slate-700 ring-slate-200',
    Icon: ShieldCheck,
  },
};

export function SecurityRiskBadge({
  category,
  score,
  className,
}: {
  category: SecurityRiskCategory;
  score?: number;
  className?: string;
}) {
  const { label, classes, Icon } = CATEGORY_STYLES[category];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
        classes,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{score !== undefined ? `${label} (${score})` : label}</span>
    </span>
  );
}

const ALERT_STATUS_MAP: Record<
  SecurityAlertStatus,
  { status: StatusBadgeValue; label: string }
> = {
  open: { status: 'pending', label: 'Open' },
  investigating: { status: 'scheduled', label: 'Investigating' },
  resolved: { status: 'approved', label: 'Resolved' },
  dismissed: { status: 'expired', label: 'Dismissed' },
};

export function AlertStatusBadge({ status }: { status: SecurityAlertStatus }) {
  const mapped = ALERT_STATUS_MAP[status];
  return <StatusBadge status={mapped.status} label={mapped.label} />;
}
