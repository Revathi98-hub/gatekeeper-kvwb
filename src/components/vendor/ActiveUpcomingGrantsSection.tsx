import { useMemo } from 'react';
import { CalendarClock, Clock, Eye, ShieldCheck } from 'lucide-react';
import type { EnrichedAccessGrant } from '../../types';
import {
  cn,
  formatDurationWindow,
  formatShortDate,
  isGrantApproachingExpiry,
  isHighRiskAsset,
} from '../../utils';
import { RiskBadge, SecondaryButton, StatusBadge } from '../common';

export interface ActiveUpcomingGrantsSectionProps {
  grants: readonly EnrichedAccessGrant[];
  nowMs: number;
  onInspectGrant: (grantId: string) => void;
}

function computeRemainingPercent(startsAt: string, expiresAt: string, nowMs: number): number {
  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(expiresAt);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return 0;
  return Math.max(0, Math.min(100, Math.round(((endMs - nowMs) / (endMs - startMs)) * 100)));
}

export function ActiveUpcomingGrantsSection({
  grants,
  nowMs,
  onInspectGrant,
}: ActiveUpcomingGrantsSectionProps) {
  const activeGrants = useMemo(
    () =>
      grants
        .filter((g) => g.computedStatus === 'active')
        .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt)),
    [grants],
  );

  const scheduledGrants = useMemo(
    () =>
      grants
        .filter((g) => g.computedStatus === 'scheduled')
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    [grants],
  );

  if (activeGrants.length === 0 && scheduledGrants.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="active-upcoming-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="active-upcoming-heading" className="text-base font-semibold text-slate-900">
            Active &amp; Upcoming Access
          </h2>
          <p className="text-xs text-slate-500">
            Live authorized sessions and upcoming scheduled windows evaluated automatically.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-600">
          {activeGrants.length} active · {scheduledGrants.length} scheduled
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {activeGrants.map((grant) => {
          const approaching = isGrantApproachingExpiry(grant, nowMs);
          const highRisk = isHighRiskAsset(grant.riskLevel);
          const remainingPct = computeRemainingPercent(grant.startsAt, grant.expiresAt, nowMs);

          return (
            <article
              key={grant.id}
              className={cn(
                'gk-card p-4 space-y-3 border-l-4',
                approaching
                  ? 'border-l-amber-500'
                  : highRisk
                    ? 'border-l-emerald-600 border-amber-200/80'
                    : 'border-l-emerald-600',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                      {grant.assetCode}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{grant.assetName}</h3>
                  </div>
                  <p className="font-mono text-[11px] text-slate-500">
                    {grant.id} · Request {grant.requestId}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <RiskBadge level={grant.riskLevel} />
                  <StatusBadge status={grant.computedStatus} />
                </div>
              </div>

              <div
                className={cn(
                  'rounded-lg border px-3 py-2.5 space-y-2',
                  approaching
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-emerald-200 bg-emerald-50/60',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <Clock
                      className={cn(
                        'h-3.5 w-3.5',
                        approaching ? 'text-amber-600' : 'text-emerald-600',
                      )}
                      aria-hidden="true"
                    />
                    <span className="font-mono font-bold text-slate-900">
                      {grant.remainingLabel}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-600">
                    {remainingPct}% ({formatDurationWindow(grant.startsAt, grant.expiresAt)})
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={remainingPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Remaining access time for ${grant.id}`}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200"
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      approaching ? 'bg-amber-500' : 'bg-emerald-600',
                    )}
                    style={{ width: `${remainingPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] text-slate-700">
                    {formatShortDate(grant.startsAt)} → {formatShortDate(grant.expiresAt)}
                  </p>
                  {grant.approvedBy.length > 0 && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <ShieldCheck className="h-3 w-3 text-sky-600" aria-hidden="true" />
                      Approved by <strong className="text-slate-700">{grant.approvedBy.join(' & ')}</strong>
                    </p>
                  )}
                </div>
                <SecondaryButton
                  size="sm"
                  variant="ghost"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                  onClick={() => onInspectGrant(grant.id)}
                >
                  View Details
                </SecondaryButton>
              </div>
            </article>
          );
        })}

        {scheduledGrants.map((grant) => (
          <article
            key={grant.id}
            className="gk-card p-4 space-y-3 border-l-4 border-l-sky-500 bg-sky-50/20"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                    {grant.assetCode}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{grant.assetName}</h3>
                </div>
                <p className="font-mono text-[11px] text-slate-500">
                  {grant.id} · Request {grant.requestId}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <RiskBadge level={grant.riskLevel} />
                <StatusBadge status={grant.computedStatus} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-sky-900">
                <CalendarClock className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                {grant.remainingLabel}
              </span>
              <span className="font-mono text-[11px] text-sky-800">
                Window: {formatDurationWindow(grant.startsAt, grant.expiresAt)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="space-y-0.5">
                <p className="font-mono text-[11px] text-slate-700">
                  {formatShortDate(grant.startsAt)} → {formatShortDate(grant.expiresAt)}
                </p>
                {grant.approvedBy.length > 0 && (
                  <p className="text-[11px] text-slate-500">
                    Approved by <strong className="text-slate-700">{grant.approvedBy.join(' & ')}</strong>
                  </p>
                )}
              </div>
              <SecondaryButton
                size="sm"
                variant="ghost"
                leftIcon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => onInspectGrant(grant.id)}
              >
                View Details
              </SecondaryButton>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
