import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks';
import { getMockAssetById } from '../../services';
import type { AccessRequest, EnrichedAccessGrant, GrantStatus } from '../../types';
import {
  ROUTES,
  cn,
  formatDateTime,
  formatDurationWindow,
  isHighRiskAsset,
} from '../../utils';
import { RiskBadge, StatusBadge } from '../common';
import { GrantTimeline } from './GrantTimeline';

export interface GrantDetailsContentProps {
  grant: EnrichedAccessGrant;
  linkedRequest?: AccessRequest;
  onNavigateToRequest?: () => void;
  onInspectAssociatedRequest?: () => void;
}

const REMAINING_PILL_CLASSES: Record<GrantStatus, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  scheduled: 'border-sky-200 bg-sky-50 text-sky-800',
  expired: 'border-slate-200 bg-slate-100 text-slate-700',
  revoked: 'border-red-200 bg-red-50 text-red-800',
};

export function GrantDetailsContent({
  grant,
  linkedRequest,
  onNavigateToRequest,
  onInspectAssociatedRequest,
}: GrantDetailsContentProps) {
  const { currentUser } = useAuth();
  const asset = getMockAssetById(grant.assetId);
  const riskLevel = asset?.riskLevel ?? grant.riskLevel;
  const highRisk = isHighRiskAsset(riskLevel);
  const requiredApprovals = linkedRequest?.requiredApprovals ?? (highRisk ? 2 : 1);
  const approvalRecords = linkedRequest?.approvals ?? [];
  const actualApprovalCount =
    approvalRecords.length > 0 ? approvalRecords.length : grant.approvedBy.length;

  return (
    <div className="space-y-6">
      {/* A. Grant Information */}
      <section aria-labelledby="grant-info-heading" className="space-y-2.5">
        <h3
          id="grant-info-heading"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          A. Grant Information
        </h3>
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-medium text-slate-500">Grant ID</dt>
            <dd className="mt-0.5 font-mono font-bold text-slate-900">{grant.id}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Grant Status</dt>
            <dd className="mt-1">
              <StatusBadge status={grant.computedStatus} />
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Created Date</dt>
            <dd className="mt-0.5 font-mono text-slate-800">{formatDateTime(grant.createdAt)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Related Request ID</dt>
            <dd className="mt-0.5 font-mono font-semibold">
              {linkedRequest ? (
                onInspectAssociatedRequest ? (
                  <button
                    type="button"
                    onClick={onInspectAssociatedRequest}
                    className="text-sky-700 underline hover:text-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
                  >
                    {grant.requestId}
                  </button>
                ) : currentUser?.role === 'vendor' ? (
                  <Link
                    to={`${ROUTES.VENDOR.REQUESTS}/${grant.requestId}`}
                    onClick={onNavigateToRequest}
                    className="text-sky-700 underline hover:text-sky-800"
                  >
                    {grant.requestId}
                  </Link>
                ) : (
                  <span className="text-slate-800">{grant.requestId}</span>
                )
              ) : (
                <span className="text-slate-800">{grant.requestId}</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* B. Vendor Information & C. Asset Information */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="grant-vendor-heading" className="space-y-2.5">
          <h3
            id="grant-vendor-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            B. Vendor Information
          </h3>
          <dl className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Vendor Name</dt>
              <dd className="font-semibold text-slate-900">{grant.vendorName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Company</dt>
              <dd className="font-semibold text-slate-900">{grant.vendorOrganization}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Vendor ID</dt>
              <dd className="font-mono font-medium text-slate-700">{grant.vendorId}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="grant-asset-heading" className="space-y-2.5">
          <h3
            id="grant-asset-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            C. Asset Information
          </h3>
          <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-navy-900 px-2 py-0.5 font-mono font-semibold text-cyan-300">
                  {asset?.code ?? grant.assetCode}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {asset?.name ?? grant.assetName}
                </span>
              </div>
              <RiskBadge level={riskLevel} />
            </div>
            <p className="leading-relaxed text-slate-600">
              {asset?.description ?? 'Asset description unavailable.'}
            </p>
          </div>
        </section>
      </div>

      {/* D. Access Window */}
      <section aria-labelledby="grant-window-heading" className="space-y-2.5">
        <h3
          id="grant-window-heading"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          D. Access Window
        </h3>
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-medium text-slate-500">Approved Start Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(grant.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Approved End Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(grant.expiresAt)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Approved Duration</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDurationWindow(grant.startsAt, grant.expiresAt)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Remaining / Expiry State</dt>
            <dd className="mt-1">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                  REMAINING_PILL_CLASSES[grant.computedStatus],
                )}
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>{grant.remainingLabel}</span>
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* E. Approval Information */}
      <section aria-labelledby="grant-approval-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="grant-approval-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            E. Approval Information
          </h3>
          <span className="font-mono text-xs font-semibold text-slate-700">
            {actualApprovalCount} of {requiredApprovals} required approvals completed
          </span>
        </div>

        {approvalRecords.length > 0 ? (
          <ul className="space-y-2">
            {approvalRecords.map((approval, index) => (
              <li
                key={`${approval.supervisorId}-${index}`}
                className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2.5 text-xs"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      Approval {index + 1}: {approval.supervisorName}
                      {approval.shift ? ` (${approval.shift})` : ''}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatDateTime(approval.approvedAt)}
                    </span>
                  </div>
                  {approval.note && <p className="mt-1 text-slate-600">{approval.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
            Approved by: <span className="font-semibold">{grant.approvedBy.join(' & ')}</span>
          </div>
        )}

        {grant.computedStatus === 'revoked' && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Revoked{grant.revokedBy ? ` by ${grant.revokedBy}` : ''}
                {grant.revokedAt ? ` · ${formatDateTime(grant.revokedAt)}` : ''}
              </p>
              {grant.revocationReason && <p className="text-red-800">{grant.revocationReason}</p>}
            </div>
          </div>
        )}
      </section>

      {/* F. Grant Lifecycle */}
      <section aria-labelledby="grant-lifecycle-heading" className="space-y-3">
        <h3
          id="grant-lifecycle-heading"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          F. Grant Lifecycle
        </h3>
        <GrantTimeline grant={grant} linkedRequest={linkedRequest} />
      </section>
    </div>
  );
}
