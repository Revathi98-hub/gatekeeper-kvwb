import { useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, ShieldAlert } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import {
  ROUTES,
  cn,
  formatDateTime,
  formatDurationWindow,
  getApprovalProgressText,
  isHighRiskAsset,
} from '../../utils';
import { EmptyState, PrimaryButton, RiskBadge, StatusBadge } from '../common';

export interface RequiresAttentionSectionProps {
  requests: readonly AccessRequest[];
  supervisorName: string;
}

export function RequiresAttentionSection({
  requests,
  supervisorName,
}: RequiresAttentionSectionProps) {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="requires-attention-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="requires-attention-heading" className="text-base font-semibold text-slate-900">
            Requires Your Attention
          </h2>
          <p className="text-xs text-slate-500">
            Requests eligible for {supervisorName}&apos;s review. Requests you have already
            approved are excluded.
          </p>
        </div>

        <PrimaryButton
          size="sm"
          rightIcon={<ArrowRight className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.SUPERVISOR.APPROVALS)}
        >
          Open Approval Queue
        </PrimaryButton>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
          title="No requests awaiting your review"
          description="All currently pending requests either have your approval recorded or have been resolved."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {requests.map((req) => {
            const asset = getMockAssetById(req.assetId);
            const riskLevel = asset?.riskLevel ?? 'medium';
            const highRisk = isHighRiskAsset(riskLevel) || req.requiredApprovals === 2;

            return (
              <article
                key={req.id}
                className={cn(
                  'gk-card p-5 space-y-4 transition-shadow hover:shadow-md',
                  highRisk && 'border-amber-200/90',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                      <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                        {asset?.code ?? req.assetId}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {asset?.name ?? 'Unknown Asset'}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{req.vendorName}</span> ·{' '}
                      {req.vendorOrganization}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <RiskBadge level={riskLevel} />
                    <StatusBadge status={req.status} />
                  </div>
                </div>

                <p className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                  {req.purpose}
                </p>

                <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="font-medium text-slate-500">Requested Start</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(req.requestedStart)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Duration</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-800">
                      {formatDurationWindow(req.requestedStart, req.requestedEnd)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Submitted</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {formatDateTime(req.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                  <span className="font-mono font-semibold text-slate-700">
                    {getApprovalProgressText(req)}
                  </span>

                  {highRisk && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                      Requires 2 distinct supervisors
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
