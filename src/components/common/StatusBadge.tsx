import { cn } from '../../utils';

export type StatusBadgeValue =
  | 'pending'
  | 'waiting_second_approval'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'active'
  | 'scheduled'
  | 'denied'
  | 'revoked'
  | 'expired'
  | 'inactive'
  | 'online'
  | 'maintenance'
  | 'restricted';

export interface StatusBadgeProps {
  status: StatusBadgeValue;
  label?: string;
  className?: string;
}

const STATUS_STYLES: Record<
  StatusBadgeValue,
  { container: string; dot: string; defaultLabel: string }
> = {
  pending: {
    container: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
    defaultLabel: 'Pending',
  },
  waiting_second_approval: {
    container: 'bg-amber-50 text-amber-900 ring-amber-300',
    dot: 'bg-amber-600',
    defaultLabel: 'Waiting for Second Approval',
  },
  approved: {
    container: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Approved',
  },
  rejected: {
    container: 'bg-red-50 text-red-800 ring-red-200',
    dot: 'bg-red-600',
    defaultLabel: 'Rejected',
  },
  cancelled: {
    container: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    defaultLabel: 'Cancelled',
  },
  active: {
    container: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Active',
  },
  scheduled: {
    container: 'bg-sky-50 text-sky-800 ring-sky-200',
    dot: 'bg-sky-600',
    defaultLabel: 'Scheduled',
  },
  denied: {
    container: 'bg-red-50 text-red-800 ring-red-200',
    dot: 'bg-red-600',
    defaultLabel: 'Denied',
  },
  revoked: {
    container: 'bg-red-50 text-red-800 ring-red-200',
    dot: 'bg-red-600',
    defaultLabel: 'Revoked',
  },
  expired: {
    container: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    defaultLabel: 'Expired',
  },
  inactive: {
    container: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    defaultLabel: 'Inactive',
  },
  online: {
    container: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    dot: 'bg-emerald-600',
    defaultLabel: 'Online',
  },
  maintenance: {
    container: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
    defaultLabel: 'Maintenance',
  },
  restricted: {
    container: 'bg-sky-50 text-sky-800 ring-sky-200',
    dot: 'bg-sky-600',
    defaultLabel: 'Restricted',
  },
};

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        style.container,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden="true" />
      <span>{label ?? style.defaultLabel}</span>
    </span>
  );
}
