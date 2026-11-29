import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import {
  formatDateTime,
  formatDurationWindow,
  getApprovalProgressText,
  getRequestLastUpdatedAt,
  isHighRiskAsset,
} from '../../utils';
import { RiskBadge, StatusBadge } from '../common';
import { RequestTimeline } from './RequestTimeline';

export interface RequestDetailsContentProps {
  request: AccessRequest;
}

export function RequestDetailsContent({ request }: RequestDetailsContentProps) {
  const asset = getMockAssetById(request.assetId);
  const riskLevel = asset?.riskLevel ?? 'medium';
  const highRisk = isHighRiskAsset(riskLevel) || request.requiredApprovals === 2;
  const lastUpdatedAt = getRequestLastUpdatedAt(request);

  return (
    <div className="space-y-6">
      {/* A. Request Information */}
      <section aria-labelledby="details-req-info" className="space-y-2.5">
        <h3
          id="details-req-info"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          A. Request Information
        </h3>
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-medium text-slate-500">Request ID</dt>
            <dd className="mt-0.5 font-mono font-bold text-slate-900">{request.id}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Submitted</dt>
            <dd className="mt-0.5 font-mono text-slate-800">{formatDateTime(request.createdAt)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Last Updated</dt>
            <dd className="mt-0.5 font-mono text-slate-800">{formatDateTime(lastUpdatedAt)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Current Status</dt>
            <dd className="mt-1">
              <StatusBadge status={request.status} />
            </dd>
          </div>
        </dl>
      </section>

      {/* B. Vendor Information & C. Asset Information */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="details-vendor-info" className="space-y-2.5">
          <h3
            id="details-vendor-info"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            B. Vendor Information
          </h3>
          <dl className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Vendor Name</dt>
              <dd className="font-semibold text-slate-900">{request.vendorName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Company</dt>
              <dd className="font-semibold text-slate-900">{request.vendorOrganization}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-slate-500">Vendor ID</dt>
              <dd className="font-mono font-medium text-slate-700">{request.vendorId}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="details-asset-info" className="space-y-2.5">
          <h3
            id="details-asset-info"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            C. Asset Information
          </h3>
          <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-navy-900 px-2 py-0.5 font-mono font-semibold text-cyan-300">
                  {asset?.code ?? request.assetId}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {asset?.name ?? 'Unknown Asset'}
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

      {/* D. Access Schedule */}
      <section aria-labelledby="details-schedule" className="space-y-2.5">
        <h3
          id="details-schedule"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          D. Access Schedule
        </h3>
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3.5 text-xs sm:grid-cols-3">
          <div>
            <dt className="font-medium text-slate-500">Requested Start Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(request.requestedStart)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Duration</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {request.durationMinutes
                ? `${request.durationMinutes} minutes`
                : formatDurationWindow(request.requestedStart, request.requestedEnd)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Expected End Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(request.requestedEnd)}
            </dd>
          </div>
        </dl>
      </section>

      {/* E. Reason for Access */}
      <section aria-labelledby="details-reason" className="space-y-2">
        <h3
          id="details-reason"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          E. Reason for Access
        </h3>
        <p className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700">
          {request.purpose}
        </p>
      </section>

      {/* F. Approval Progress & Request Timeline */}
      <section aria-labelledby="details-approval-progress" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="details-approval-progress"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            F. Approval Progress &amp; Timeline
          </h3>
          <span className="font-mono text-xs font-semibold text-slate-700">
            {getApprovalProgressText(request)}
          </span>
        </div>

        <p
          className={
            highRisk
              ? 'rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900'
              : 'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700'
          }
        >
          {highRisk
            ? `High-risk asset: Requires ${request.requiredApprovals} independent supervisor approvals (${request.approvals.length} completed).`
            : `Medium-risk asset: Requires ${request.requiredApprovals} supervisor approval (${request.approvals.length} completed).`}
        </p>

        <RequestTimeline request={request} />
      </section>
    </div>
  );
}
