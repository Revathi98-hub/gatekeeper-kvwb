import type { ReactNode } from 'react';
import { cn } from '../../utils';

export type StatCardTone = 'default' | 'cyan' | 'green' | 'amber' | 'red';

export interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: ReactNode;
  tone?: StatCardTone;
  className?: string;
}

const TONE_ICON_CLASSES: Record<StatCardTone, string> = {
  default: 'bg-slate-100 text-slate-700',
  cyan: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  green: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
};

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
  className,
}: StatCardProps) {
  return (
    <div className={cn('gk-card p-5 transition-shadow hover:shadow-md', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {sublabel && <p className="text-xs text-slate-500">{sublabel}</p>}
        </div>
        {icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              TONE_ICON_CLASSES[tone],
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
