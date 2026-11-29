import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, FileSearch, RotateCcw, Search } from 'lucide-react';
import { getMockAssetById } from '../../services';
import type { AccessRequest, AccessRequestStatus, SelectOption } from '../../types';
import {
  ROUTES,
  formatDateTime,
  formatDurationWindow,
  getApprovalProgressText,
  isHighRiskAsset,
} from '../../utils';
import { EmptyState, RiskBadge, SecondaryButton, StatusBadge } from '../common';
import { DataTable, type DataTableColumn } from '../dashboard';
import { Input, Select } from '../forms';
import { RequestDetailsModal } from './RequestDetailsModal';

export interface RecentRequestsSectionProps {
  requests: readonly AccessRequest[];
}

type RecentStatusFilter =
  | 'all'
  | Extract<
      AccessRequestStatus,
      'pending' | 'waiting_second_approval' | 'approved' | 'rejected'
    >;

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'waiting_second_approval', label: 'Waiting for Second Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export function RecentRequestsSection({ requests }: RecentRequestsSectionProps) {
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecentStatusFilter>('all');

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests
      .filter((req) => {
        if (statusFilter !== 'all' && req.status !== statusFilter) {
          return false;
        }
        if (query) {
          const asset = getMockAssetById(req.assetId);
          const matches =
            req.id.toLowerCase().includes(query) ||
            req.assetId.toLowerCase().includes(query) ||
            (asset?.code.toLowerCase().includes(query) ?? false) ||
            (asset?.name.toLowerCase().includes(query) ?? false);
          if (!matches) return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [requests, searchQuery, statusFilter]);

  const hasFilters = searchQuery.trim().length > 0 || statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  const columns = useMemo<DataTableColumn<AccessRequest>[]>(
    () => [
      {
        key: 'id',
        header: 'Request ID',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'asset',
        header: 'Asset & Risk',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const riskLevel = asset?.riskLevel ?? 'medium';
          return (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {asset?.code ?? row.assetId}
              </span>
              <span className="text-xs font-medium text-slate-800">
                {asset?.name ?? 'Unknown Asset'}
              </span>
              <RiskBadge level={riskLevel} />
            </div>
          );
        },
      },
      {
        key: 'requestedStart',
        header: 'Requested Window',
        render: (row) => (
          <div className="space-y-0.5">
            <p className="font-mono text-xs text-slate-700">
              {formatDateTime(row.requestedStart)}
            </p>
            <p className="font-mono text-[11px] text-slate-500">
              Duration: {formatDurationWindow(row.requestedStart, row.requestedEnd)}
            </p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const highRisk =
            isHighRiskAsset(asset?.riskLevel ?? 'medium') || row.requiredApprovals === 2;
          return (
            <div className="space-y-1">
              <StatusBadge status={row.status} />
              {highRisk && (
                <p className="font-mono text-[11px] font-medium text-amber-800">
                  {getApprovalProgressText(row)}
                </p>
              )}
            </div>
          );
        },
      },
      {
        key: 'action',
        header: 'Details',
        align: 'right',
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
            Search and monitor your submitted OT access requests and dual-supervisor progress.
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

      {/* Compact Filter Toolbar */}
      <div className="gk-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <Input
              label="Search requests"
              placeholder="Search by Request ID or asset (e.g. REQ-1048, PLC-07)..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div className="sm:col-span-5">
            <Select
              label="Filter by status"
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as RecentStatusFilter)}
            />
          </div>
        </div>

        {hasFilters && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
            <span className="text-slate-600">
              Showing <strong className="text-slate-900">{filteredRequests.length}</strong> matching
              request{filteredRequests.length === 1 ? '' : 's'}
            </span>
            <SecondaryButton
              size="sm"
              variant="ghost"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleClearFilters}
            >
              Reset
            </SecondaryButton>
          </div>
        )}
      </div>

      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title={hasFilters ? 'No matching requests' : 'No access requests submitted'}
          description={
            hasFilters
              ? 'Try clearing your search or status filter.'
              : 'Submit a request to obtain time-limited maintenance access to KVWB plant controllers.'
          }
          action={
            hasFilters ? (
              <SecondaryButton
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleClearFilters}
              >
                Reset Filters
              </SecondaryButton>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet Compact Table */}
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={filteredRequests}
              keyExtractor={(row) => row.id}
            />
          </div>

          {/* Mobile Responsive Cards */}
          <div className="space-y-3 md:hidden">
            {filteredRequests.map((req) => {
              const asset = getMockAssetById(req.assetId);
              const riskLevel = asset?.riskLevel ?? 'medium';
              const highRisk = isHighRiskAsset(riskLevel) || req.requiredApprovals === 2;

              return (
                <article key={req.id} className="gk-card p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                          {asset?.code ?? req.assetId}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {asset?.name ?? 'Unknown Asset'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <RiskBadge level={riskLevel} />
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <dt className="text-slate-500">Requested Start</dt>
                      <dd className="font-mono text-slate-800">
                        {formatDateTime(req.requestedStart)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Duration</dt>
                      <dd className="font-mono text-slate-800">
                        {formatDurationWindow(req.requestedStart, req.requestedEnd)}
                      </dd>
                    </div>
                  </dl>

                  {highRisk && (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-mono text-[11px] font-medium text-amber-900">
                      {getApprovalProgressText(req)} (2 distinct supervisors required)
                    </p>
                  )}

                  <SecondaryButton
                    size="sm"
                    fullWidth
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedRequestId(req.id)}
                  >
                    View Details
                  </SecondaryButton>
                </article>
              );
            })}
          </div>
        </>
      )}

      <RequestDetailsModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
      />
    </section>
  );
}
