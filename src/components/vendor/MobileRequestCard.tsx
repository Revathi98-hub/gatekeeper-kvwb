import { Eye } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import {
  formatDurationWindow,
  formatShortDate,
  getApprovalProgressText,
  isHighRiskAsset,
} from '../../utils';
import { RiskBadge, SecondaryButton, StatusBadge } from '../common';

export interface MobileRequestCardProps {
  request: AccessRequest;
  onViewDetails: (requestId: string) => void;
}

export function MobileRequestCard({ request, onViewDetails }: MobileRequestCardProps) {
  const asset = getMockAssetById(request.assetId);
  const riskLevel = asset?.riskLevel ?? 'medium';
  const highRisk = isHighRiskAsset(riskLevel) || request.requiredApprovals === 2;

  return (
    <article className="gk-card p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <span className="font-mono text-xs font-bold text-slate-900">{request.id}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
              {asset?.code ?? request.assetId}
            </span>
            <span className="text-sm font-semibold text-slate-900">
              {asset?.name ?? 'Unknown Asset'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <RiskBadge level={riskLevel} />
          <StatusBadge status={request.status} />
        </div>
      </div>

      <p className="line-clamp-2 text-xs text-slate-600">{request.purpose}</p>

      <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-2.5 text-xs">
        <div>
          <dt className="text-slate-500">Submitted</dt>
          <dd className="font-mono text-slate-800">{formatShortDate(request.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Requested Start</dt>
          <dd className="font-mono text-slate-800">{formatShortDate(request.requestedStart)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Duration</dt>
          <dd className="font-mono font-medium text-slate-800">
            {formatDurationWindow(request.requestedStart, request.requestedEnd)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Approval Progress</dt>
          <dd
            className={
              highRisk
                ? 'font-mono font-semibold text-amber-800'
                : 'font-mono font-medium text-slate-700'
            }
          >
            {getApprovalProgressText(request)}
          </dd>
        </div>
      </dl>

      <SecondaryButton
        size="sm"
        fullWidth
        leftIcon={<Eye className="h-3.5 w-3.5" />}
        onClick={() => onViewDetails(request.id)}
      >
        View Details
      </SecondaryButton>
    </article>
  );
}
