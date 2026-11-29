import { Clock, Eye } from 'lucide-react';
import type { EnrichedAccessGrant, GrantStatus } from '../../types';
import { cn, formatShortDate } from '../../utils';
import { RiskBadge, SecondaryButton, StatusBadge } from '../common';

export interface MobileGrantCardProps {
  grant: EnrichedAccessGrant;
  onViewDetails: (grantId: string) => void;
}

const REMAINING_BADGE_CLASSES: Record<GrantStatus, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  scheduled: 'border-sky-200 bg-sky-50 text-sky-800',
  expired: 'border-slate-200 bg-slate-100 text-slate-700',
  revoked: 'border-red-200 bg-red-50 text-red-800',
};

export function MobileGrantCard({ grant, onViewDetails }: MobileGrantCardProps) {
  return (
    <article className="gk-card p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-900">{grant.id}</span>
            <span className="font-mono text-[11px] text-slate-400">{grant.requestId}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
              {grant.assetCode}
            </span>
            <span className="text-sm font-semibold text-slate-900">{grant.assetName}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <RiskBadge level={grant.riskLevel} />
          <StatusBadge status={grant.computedStatus} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-2.5 text-xs">
        <div>
          <dt className="text-slate-500">Access Start</dt>
          <dd className="font-mono text-slate-800">{formatShortDate(grant.startsAt)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Access End</dt>
          <dd className="font-mono text-slate-800">{formatShortDate(grant.expiresAt)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-slate-500">Remaining Time</dt>
          <dd className="mt-1">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                REMAINING_BADGE_CLASSES[grant.computedStatus],
              )}
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{grant.remainingLabel}</span>
            </span>
          </dd>
        </div>
      </dl>

      <SecondaryButton
        size="sm"
        fullWidth
        leftIcon={<Eye className="h-3.5 w-3.5" />}
        onClick={() => onViewDetails(grant.id)}
      >
        View Details
      </SecondaryButton>
    </article>
  );
}
