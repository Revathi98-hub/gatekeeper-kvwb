import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, KeyRound, Plus, ShieldCheck } from 'lucide-react';
import type { EnrichedAccessGrant, GrantStatus } from '../../types';
import { ROUTES, cn, formatDateTime, isHighRiskAsset } from '../../utils';
import { EmptyState, PrimaryButton, RiskBadge, StatusBadge } from '../common';

export interface CurrentAccessSectionProps {
  grants: readonly EnrichedAccessGrant[];
}

type GrantFilter = 'active' | 'scheduled' | 'all';

const FILTER_OPTIONS: readonly { id: GrantFilter; label: string }[] = [
  { id: 'active', label: 'Active' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'all', label: 'All Grants' },
];

const REMAINING_TONE_CLASSES: Record<GrantStatus, string> = {
  active: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  scheduled: 'text-sky-700 bg-sky-50 border-sky-200',
  expired: 'text-slate-600 bg-slate-100 border-slate-200',
  revoked: 'text-red-700 bg-red-50 border-red-200',
};

export function CurrentAccessSection({ grants }: CurrentAccessSectionProps) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<GrantFilter>('active');

  const counts = useMemo(
    () => ({
      active: grants.filter((g) => g.computedStatus === 'active').length,
      scheduled: grants.filter((g) => g.computedStatus === 'scheduled').length,
      all: grants.length,
    }),
    [grants],
  );

  const visibleGrants = useMemo(() => {
    if (filter === 'all') return grants;
    return grants.filter((grant) => grant.computedStatus === filter);
  }, [filter, grants]);

  return (
    <section aria-labelledby="current-access-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="current-access-heading" className="text-base font-semibold text-slate-900">
            Current Access
          </h2>
          <p className="text-xs text-slate-500">
            Time-bounded OT access grants evaluated continuously against your authorized window.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter grants"
          className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFilter(option.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  isSelected
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <span>{option.label}</span>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 font-mono text-[10px]',
                    isSelected ? 'bg-navy-700 text-cyan-300' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {counts[option.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleGrants.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
          title={
            filter === 'active'
              ? 'No active OT access grants'
              : filter === 'scheduled'
                ? 'No scheduled access grants'
                : 'No access grants recorded'
          }
          description={
            filter === 'active'
              ? 'You do not currently have an active plant maintenance window. Submit an access request for supervisor approval.'
              : 'No grants match this filter view right now.'
          }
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleGrants.map((grant) => {
            const highRisk = isHighRiskAsset(grant.riskLevel);
            return (
              <article
                key={grant.id}
                className={cn(
                  'gk-card p-5 transition-shadow hover:shadow-md',
                  highRisk && grant.computedStatus === 'active' && 'border-amber-200/90',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                        {grant.assetCode}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">{grant.assetName}</h3>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">
                      Grant {grant.id} · Request {grant.requestId}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={grant.riskLevel} />
                    <StatusBadge status={grant.computedStatus} />
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="font-medium text-slate-500">Start Time</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(grant.startsAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">End Time</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(grant.expiresAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Remaining Time</dt>
                    <dd className="mt-1">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                          REMAINING_TONE_CLASSES[grant.computedStatus],
                        )}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{grant.remainingLabel}</span>
                      </span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    Approved by: <strong className="text-slate-700">{grant.approvedBy.join(' & ')}</strong>
                  </span>
                  {grant.computedStatus === 'revoked' && grant.revokedBy && (
                    <span className="font-medium text-red-700">
                      Revoked by {grant.revokedBy}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
