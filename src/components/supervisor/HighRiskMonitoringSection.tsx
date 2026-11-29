import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import { EmptyState, RiskBadge, StatusBadge } from '../common';

export interface HighRiskMonitoringSectionProps {
  requests: readonly AccessRequest[];
}

function getHighRiskStageLabel(request: AccessRequest): string {
  if (request.status === 'rejected') return 'Rejected';
  if (request.status === 'cancelled') return 'Cancelled';
  if (request.status === 'approved' && request.approvals.length >= request.requiredApprovals) {
    return '2 of 2 approvals completed';
  }
  if (request.approvals.length === 1) {
    return 'Awaiting 2nd approval';
  }
  return 'Awaiting 1st approval';
}

export function HighRiskMonitoringSection({ requests }: HighRiskMonitoringSectionProps) {
  return (
    <section
      aria-labelledby="high-risk-monitoring-heading"
      className="gk-card border-amber-200/90 p-5 space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 id="high-risk-monitoring-heading" className="text-base font-semibold text-slate-900">
            High-Risk Access Monitoring
          </h2>
          <p className="text-xs text-slate-500">
            Requests targeting safety-critical PLC-07 (Chlorine dosing) and HMI-02 (Operator
            screen).
          </p>
        </div>
      </div>

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="font-medium">
          High-risk assets require approval from two different supervisors. Access must not be
          granted until both approvals are completed.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No high-risk requests recorded"
          description="Requests for PLC-07 and HMI-02 will appear here for dual-supervisor tracking."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {requests.map((req) => {
            const asset = getMockAssetById(req.assetId);
            return (
              <article
                key={req.id}
                className="rounded-xl border border-amber-200 bg-amber-50/35 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-300">
                        {asset?.code ?? req.assetId}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {asset?.name ?? 'Unknown Asset'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {req.vendorName} · {req.vendorOrganization}
                    </p>
                  </div>

                  <RiskBadge level={asset?.riskLevel ?? 'high'} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-2.5 text-xs">
                  <StatusBadge status={req.status} />
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="font-semibold text-slate-800">
                      {req.approvals.length}/{req.requiredApprovals} approvals
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-amber-900">
                      {getHighRiskStageLabel(req)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
