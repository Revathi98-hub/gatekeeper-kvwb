import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileClock, Plus } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import { ROUTES, formatDateTime } from '../../utils';
import { PrimaryButton, RiskBadge, SecondaryButton, StatusBadge } from '../common';

export interface RequestSubmittedPanelProps {
  request: AccessRequest;
  onCreateAnother: () => void;
}

export function RequestSubmittedPanel({
  request,
  onCreateAnother,
}: RequestSubmittedPanelProps) {
  const navigate = useNavigate();
  const asset = getMockAssetById(request.assetId);

  return (
    <section className="gk-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Request Submitted · {request.id}
            </p>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Access Request Recorded for Supervisor Review
            </h2>
            <p className="text-sm text-slate-600">
              Your request is saved in the GateKeeper review queue. No access grant is issued until
              the required supervisor approval(s) are completed.
            </p>
          </div>
        </div>

        <StatusBadge status={request.status} />
      </div>

      <dl className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="font-medium text-slate-500">Request ID</dt>
          <dd className="mt-1 font-mono text-sm font-bold text-slate-900">{request.id}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Plant Asset</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-slate-900">
              {asset?.code ?? request.assetId}
            </span>
            <span className="text-slate-700">{asset?.name}</span>
            {asset && <RiskBadge level={asset.riskLevel} />}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Requested Window</dt>
          <dd className="mt-1 font-mono text-slate-800">
            {formatDateTime(request.requestedStart)} → {formatDateTime(request.requestedEnd)}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Approval Requirement</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {request.requiredApprovals === 2
              ? 'Requires 2 distinct supervisor approvals'
              : 'Requires 1 supervisor approval'}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
        >
          Back to Dashboard
        </PrimaryButton>
        <SecondaryButton
          leftIcon={<FileClock className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.VENDOR.REQUESTS)}
        >
          View My Requests
        </SecondaryButton>
        <SecondaryButton
          variant="ghost"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={onCreateAnother}
        >
          Submit Another Request
        </SecondaryButton>
      </div>
    </section>
  );
}
