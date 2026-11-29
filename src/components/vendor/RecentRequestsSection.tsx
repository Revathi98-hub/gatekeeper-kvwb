import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, FileSearch } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest } from '../../types';
import {
  ROUTES,
  formatDateTime,
  formatDurationWindow,
  getApprovalProgressText,
  isHighRiskAsset,
} from '../../utils';
import { EmptyState, RiskBadge, SecondaryButton, StatusBadge } from '../common';
import { RequestDetailsModal } from './RequestDetailsModal';
import { VendorCompactTable, type VendorCompactColumn } from './VendorCompactTable';

export interface RecentRequestsSectionProps {
  requests: readonly AccessRequest[];
}

export function RecentRequestsSection({ requests }: RecentRequestsSectionProps) {
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const latestFive = useMemo(() => requests.slice(0, 5), [requests]);

  const columns = useMemo<VendorCompactColumn<AccessRequest>[]>(
    () => [
      {
        key: 'id',
        header: 'Request ID',
        headerClassName: 'min-w-[115px]',
        cellClassName: 'min-w-[115px]',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'asset',
        header: 'Asset & Risk',
        headerClassName: 'min-w-[300px]',
        cellClassName: 'min-w-[300px]',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const riskLevel = asset?.riskLevel ?? 'medium';
          return (
            <div className="flex items-center gap-2.5">
              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {asset?.code ?? row.assetId}
              </span>
              <span className="font-medium text-slate-800">
                {asset?.name ?? 'Unknown Asset'}
              </span>
              <RiskBadge level={riskLevel} />
            </div>
          );
        },
      },
      {
        key: 'requestedWindow',
        header: 'Requested Window',
        headerClassName: 'min-w-[240px]',
        cellClassName: 'min-w-[240px]',
        render: (row) => (
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-slate-600">{formatDateTime(row.requestedStart)}</span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-slate-800">
              {formatDurationWindow(row.requestedStart, row.requestedEnd)}
            </span>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        headerClassName: 'min-w-[230px]',
        cellClassName: 'min-w-[230px]',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const highRisk =
            isHighRiskAsset(asset?.riskLevel ?? 'medium') || row.requiredApprovals === 2;
          return (
            <div className="flex items-center gap-2">
              <StatusBadge status={row.status} />
              {highRisk && (
                <span className="font-mono text-[11px] font-medium text-amber-800">
                  ({getApprovalProgressText(row)})
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'details',
        header: 'Details',
        align: 'right',
        headerClassName: 'min-w-[135px]',
        cellClassName: 'min-w-[135px]',
        render: (row) => (
          <SecondaryButton
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setSelectedRequestId(row.id)}
          >
            View Details
          </SecondaryButton>
        ),
      },
    ],
    [],
  );

  return (
    <section aria-labelledby="recent-requests-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="recent-requests-heading" className="text-base font-semibold text-slate-900">
            Recent Requests
          </h2>
          <p className="text-xs text-slate-500">
            Latest five access submissions for your account and dual-supervisor progress on
            high-risk assets.
          </p>
        </div>

        <Link
          to={ROUTES.VENDOR.REQUESTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 transition-colors hover:text-sky-800"
        >
          <span>View All Requests</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {latestFive.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title="No access requests submitted"
          description="Submit a request to obtain time-limited maintenance access to KVWB plant controllers."
        />
      ) : (
        <VendorCompactTable
          columns={columns}
          data={latestFive}
          keyExtractor={(row) => row.id}
        />
      )}

      <RequestDetailsModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
      />
    </section>
  );
}
