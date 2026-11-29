import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Clock,
  Eye,
  KeyRound,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { EnrichedAccessGrant } from '../../types';
import {
  ROUTES,
  cn,
  formatDateTime,
  formatDurationWindow,
  isGrantApproachingExpiry,
  isHighRiskAsset,
} from '../../utils';
import {
  EmptyState,
  PrimaryButton,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../common';
import { GrantDetailsModal } from './GrantDetailsModal';

export interface CurrentAccessSectionProps {
  grants: readonly EnrichedAccessGrant[];
  nowMs: number;
}

function computeRemainingPercent(startsAt: string, expiresAt: string, nowMs: number): number {
  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(expiresAt);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return 0;
  }
  const ratio = (endMs - nowMs) / (endMs - startMs);
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

export function CurrentAccessSection({ grants, nowMs }: CurrentAccessSectionProps) {
  const navigate = useNavigate();
  const [selectedGrantId, setSelectedGrantId] = useState<string | null>(null);

  const activeGrants = useMemo(
    () =>
      grants
        .filter((grant) => grant.computedStatus === 'active')
        .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt)),
    [grants],
  );

  const scheduledGrants = useMemo(
    () =>
      grants
        .filter((grant) => grant.computedStatus === 'scheduled')
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    [grants],
  );

  return (
    <section aria-labelledby="your-active-access-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="your-active-access-heading" className="text-base font-semibold text-slate-900">
              Your Active Access
            </h2>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold',
                activeGrants.length > 0
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  activeGrants.length > 0 ? 'bg-emerald-600' : 'bg-slate-400',
                )}
                aria-hidden="true"
              />
              {activeGrants.length} active
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Live time-bounded OT sessions authorized within your current access window.
          </p>
        </div>

        <Link
          to={ROUTES.VENDOR.GRANTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 transition-colors hover:text-sky-800"
        >
          <span>View All Grants</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {activeGrants.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
          title="No active OT access grants"
          description="You do not currently hold an active plant access window. Submit an access request for shift supervisor approval."
          action={
            <PrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            >
              Request Access
            </PrimaryButton>
          }
        />
      ) : (
        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            activeGrants.length > 1 && 'xl:grid-cols-2',
          )}
        >
          {activeGrants.map((grant) => {
            const highRisk = isHighRiskAsset(grant.riskLevel);
            const approaching = isGrantApproachingExpiry(grant, nowMs);
            const remainingPct = computeRemainingPercent(grant.startsAt, grant.expiresAt, nowMs);

            return (
              <article
                key={grant.id}
                className={cn(
                  'gk-card p-5 space-y-4 border-l-4 transition-shadow hover:shadow-md',
                  approaching
                    ? 'border-l-amber-500 border-amber-200/90'
                    : highRisk
                      ? 'border-l-emerald-600 border-amber-200/80'
                      : 'border-l-emerald-600',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                        {grant.assetCode}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        |
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">{grant.assetName}</h3>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">
                      Grant <strong className="text-slate-700">{grant.id}</strong> · Request{' '}
                      <Link
                        to={`${ROUTES.VENDOR.REQUESTS}/${grant.requestId}`}
                        className="font-semibold text-sky-700 hover:underline"
                      >
                        {grant.requestId}
                      </Link>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <RiskBadge level={grant.riskLevel} />
                    <StatusBadge status={grant.computedStatus} />
                  </div>
                </div>

                {/* Visual Countdown & Progress Indicator */}
                <div
                  className={cn(
                    'rounded-xl border p-3.5 space-y-2.5',
                    approaching
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-emerald-200 bg-emerald-50/60',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Clock
                        className={cn(
                          'h-4 w-4',
                          approaching ? 'text-amber-600' : 'text-emerald-600',
                        )}
                        aria-hidden="true"
                      />
                      <span>Remaining Access:</span>
                      <span
                        className={cn(
                          'font-mono text-sm font-bold',
                          approaching ? 'text-amber-900' : 'text-emerald-900',
                        )}
                      >
                        {grant.remainingLabel.replace(/ remaining$/i, '')}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-600">
                      {remainingPct}% window left · {formatDurationWindow(grant.startsAt, grant.expiresAt)} total
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuenow={remainingPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Remaining access window for ${grant.assetCode}`}
                    className="h-2 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-inset ring-slate-200"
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

                <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="font-medium text-slate-500">Access Start</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(grant.startsAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Expiration Time</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(grant.expiresAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Approving Supervisor</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-800">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
                      <span>{grant.approvedBy.join(' & ')}</span>
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-end border-t border-slate-100 pt-3">
                  <SecondaryButton
                    size="sm"
                    variant="ghost"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedGrantId(grant.id)}
                  >
                    View Grant Details
                  </SecondaryButton>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upcoming Scheduled Grants */}
      {scheduledGrants.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Upcoming Scheduled Access ({scheduledGrants.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {scheduledGrants.map((grant) => (
              <article
                key={grant.id}
                className="gk-card flex flex-col justify-between gap-3 border-l-4 border-l-sky-500 bg-sky-50/25 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                        {grant.assetCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">
                        {grant.assetName}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {grant.id} · Request {grant.requestId}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RiskBadge level={grant.riskLevel} />
                    <StatusBadge status={grant.computedStatus} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-100 pt-2.5 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-mono text-[11px] text-slate-700">
                      Starts: {formatDateTime(grant.startsAt)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Approved by {grant.approvedBy.join(' & ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-800">
                      {grant.remainingLabel}
                    </span>
                    <SecondaryButton
                      size="sm"
                      variant="ghost"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedGrantId(grant.id)}
                    >
                      Details
                    </SecondaryButton>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <GrantDetailsModal
        grantId={selectedGrantId}
        nowMs={nowMs}
        onClose={() => setSelectedGrantId(null)}
      />
    </section>
  );
}
