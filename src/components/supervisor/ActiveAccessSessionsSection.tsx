import { Clock, Eye, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { EnrichedAccessGrant } from '../../types';
import {
  cn,
  formatDateTime,
  isGrantApproachingExpiry,
  isHighRiskAsset,
} from '../../utils';
import { EmptyState, RiskBadge, SecondaryButton, StatusBadge } from '../common';

export interface ActiveAccessSessionsSectionProps {
  activeGrants: readonly EnrichedAccessGrant[];
  nowMs: number;
  canRevoke: boolean;
  onInspectGrant: (grantId: string) => void;
}

export function ActiveAccessSessionsSection({
  activeGrants,
  nowMs,
  canRevoke,
  onInspectGrant,
}: ActiveAccessSessionsSectionProps) {
  return (
    <section aria-labelledby="active-sessions-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="active-sessions-heading" className="text-base font-semibold text-slate-900">
            Currently Active Access Sessions
          </h2>
          <p className="text-xs text-slate-500">
            Independent live access windows currently active across KVWB controllers. Each session
            maintains its own countdown and must be individually revoked if termination is needed.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
          {activeGrants.length} active session{activeGrants.length === 1 ? '' : 's'}
        </span>
      </div>

      {activeGrants.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          title="No currently active access sessions"
          description="Approved grants appear here automatically once their scheduled start window begins."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {activeGrants.map((grant) => {
            const highRisk = isHighRiskAsset(grant.riskLevel);
            const approachingExpiry = isGrantApproachingExpiry(grant, nowMs);
            const requiredApprovals = highRisk ? 2 : 1;

            return (
              <article
                key={grant.id}
                className={cn(
                  'gk-card p-5 space-y-4 border-l-4',
                  approachingExpiry ? 'border-l-amber-500' : 'border-l-emerald-600',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{grant.id}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        Request {grant.requestId}
                      </span>
                      {approachingExpiry && (
                        <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-800">
                          Expiring Soon
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 font-mono text-xs font-semibold',
                          highRisk
                            ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                            : 'bg-navy-900 text-cyan-300',
                        )}
                      >
                        {grant.assetCode}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {grant.assetName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        ({grant.assetId})
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-900">{grant.vendorName}</strong> ·{' '}
                      {grant.vendorOrganization}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <RiskBadge level={grant.riskLevel} />
                    <StatusBadge status={grant.computedStatus} />
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Access Start Time</dt>
                    <dd className="mt-0.5 font-mono font-medium text-slate-800">
                      {formatDateTime(grant.startsAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Expiry Time</dt>
                    <dd className="mt-0.5 font-mono font-medium text-slate-800">
                      {formatDateTime(grant.expiresAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Approval Information</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {grant.approvedBy.join(' & ')} ({grant.approvedBy.length}/{requiredApprovals})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Remaining Duration</dt>
                    <dd className="mt-0.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                          approachingExpiry
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800',
                        )}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{grant.remainingLabel}</span>
                      </span>
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <SecondaryButton
                    size="sm"
                    variant="ghost"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => onInspectGrant(grant.id)}
                  >
                    View Details
                  </SecondaryButton>
                  {canRevoke && (
                    <SecondaryButton
                      size="sm"
                      variant="danger"
                      leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                      onClick={() => onInspectGrant(grant.id)}
                    >
                      Revoke Access
                    </SecondaryButton>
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
