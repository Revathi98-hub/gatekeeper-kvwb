import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  FileSearch,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  PrimaryButton,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../../components/common';
import { DataTable, type DataTableColumn } from '../../components/dashboard';
import { Input, Select } from '../../components/forms';
import { RequestDetailsModal } from '../../components/vendor';
import { useAuth, useBackendSync } from '../../hooks';
import {
  getMockAssetById,
  getVendorAccessRequests,
  getVendorRequestsSummary,
} from '../../services';
import type {
  AccessRequest,
  AccessRequestStatus,
  AssetRiskLevel,
  SelectOption,
} from '../../types';
import {
  ROUTES,
  cn,
  formatDateTime,
  formatDurationWindow,
  getApprovalProgressText,
  getRequestLastUpdatedAt,
} from '../../utils';

type StatusFilterValue = 'all' | AccessRequestStatus;
type RiskFilterValue = 'all' | Extract<AssetRiskLevel, 'medium' | 'high'>;
type SortOptionValue = 'newest' | 'oldest' | 'start_time' | 'recently_updated';

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'waiting_second_approval', label: 'Waiting for Second Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const RISK_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risks' },
  { value: 'medium', label: 'Medium Risk' },
  { value: 'high', label: 'High Risk' },
];

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'start_time', label: 'Start Time' },
  { value: 'recently_updated', label: 'Recently Updated' },
];

export function VendorRequestsPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const syncVersion = useBackendSync();
  const vendorId = currentUser?.id ?? '';

  const allRequests = useMemo(() => {
    void syncVersion;
    return getVendorAccessRequests(vendorId);
  }, [vendorId, syncVersion]);
  const summary = useMemo(() => getVendorRequestsSummary(allRequests), [allRequests]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilterValue>('all');
  const [sortBy, setSortBy] = useState<SortOptionValue>('newest');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    riskFilter !== 'all' ||
    sortBy !== 'newest';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setRiskFilter('all');
    setSortBy('newest');
  };

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = allRequests.filter((req) => {
      const asset = getMockAssetById(req.assetId);
      const assetCode = asset?.code ?? req.assetId;
      const assetName = asset?.name ?? '';
      const assetRisk = asset?.riskLevel ?? 'medium';

      if (statusFilter !== 'all' && req.status !== statusFilter) {
        return false;
      }

      if (riskFilter !== 'all' && assetRisk !== riskFilter) {
        return false;
      }

      if (query) {
        const matchesQuery =
          req.id.toLowerCase().includes(query) ||
          assetCode.toLowerCase().includes(query) ||
          assetName.toLowerCase().includes(query) ||
          req.purpose.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      }
      if (sortBy === 'start_time') {
        return Date.parse(b.requestedStart) - Date.parse(a.requestedStart);
      }
      if (sortBy === 'recently_updated') {
        return (
          Date.parse(getRequestLastUpdatedAt(b)) -
          Date.parse(getRequestLastUpdatedAt(a))
        );
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [allRequests, searchQuery, statusFilter, riskFilter, sortBy]);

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
        header: 'Asset',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          return (
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {asset?.code ?? row.assetId}
              </span>
              <span className="font-medium text-slate-800">{asset?.name ?? 'Unknown Asset'}</span>
            </div>
          );
        },
      },
      {
        key: 'risk',
        header: 'Risk Level',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          return <RiskBadge level={asset?.riskLevel ?? 'medium'} />;
        },
      },
      {
        key: 'submitted',
        header: 'Submitted Date',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">{formatDateTime(row.createdAt)}</span>
        ),
      },
      {
        key: 'start',
        header: 'Requested Start',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">
            {formatDateTime(row.requestedStart)}
          </span>
        ),
      },
      {
        key: 'duration',
        header: 'Duration',
        render: (row) => (
          <span className="font-mono text-xs font-medium text-slate-800">
            {formatDurationWindow(row.requestedStart, row.requestedEnd)}
          </span>
        ),
      },
      {
        key: 'progress',
        header: 'Approval Progress',
        render: (row) => (
          <span
            className={cn(
              'font-mono text-xs font-medium',
              row.requiredApprovals === 2 ? 'text-amber-800' : 'text-slate-600',
            )}
          >
            {getApprovalProgressText(row)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: 'actions',
        header: 'Actions',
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

  const summaryItems = [
    { label: 'Total Requests', value: summary.total, tone: 'text-slate-900' },
    { label: 'Pending', value: summary.pending, tone: 'text-amber-700' },
    {
      label: 'Waiting for 2nd Approval',
      value: summary.waitingSecondApproval,
      tone: 'text-amber-800',
    },
    { label: 'Approved', value: summary.approved, tone: 'text-emerald-700' },
    { label: 'Rejected', value: summary.rejected, tone: 'text-red-700' },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Portal"
        title="My Access Requests"
        description="Track your temporary plant access requests, monitor approval progress and review request details."
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.VENDOR.DASHBOARD },
          { label: 'My Requests' },
        ]}
        actions={
          <>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
            >
              Back to Dashboard
            </SecondaryButton>
            <PrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            >
              Request New Access
            </PrimaryButton>
          </>
        }
      />

      {/* Compact Summary Strip */}
      <section
        aria-label="Request summary metrics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {summaryItems.map((item) => (
          <div key={item.label} className="gk-card px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {item.label}
            </p>
            <p className={cn('mt-1 text-2xl font-bold tracking-tight', item.tone)}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Search & Filter Toolbar */}
      <section aria-label="Search and filter requests" className="gk-card p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              label="Search requests"
              placeholder="Search Request ID, Asset ID, asset name, or reason..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              label="Status"
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilterValue)}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Risk Level"
              options={RISK_FILTER_OPTIONS}
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as RiskFilterValue)}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Sort By"
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOptionValue)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <p className="font-medium text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filteredRequests.length}</span>{' '}
            of <span className="font-semibold text-slate-900">{allRequests.length}</span>{' '}
            {allRequests.length === 1 ? 'request' : 'requests'}
          </p>

          {hasActiveFilters && (
            <SecondaryButton
              size="sm"
              variant="ghost"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleClearFilters}
            >
              Clear Filters
            </SecondaryButton>
          )}
        </div>
      </section>

      {/* Requests List / Empty States */}
      {allRequests.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title="No access requests submitted yet"
          description="You have not submitted any plant asset access requests under this vendor account."
          action={
            <PrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            >
              Request New Access
            </PrimaryButton>
          }
        />
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title="No requests match your filters"
          description="Adjust or clear your search query, status filter, or risk filter to see your submissions."
          action={
            <SecondaryButton
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleClearFilters}
            >
              Clear Filters
            </SecondaryButton>
          }
        />
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={filteredRequests}
              keyExtractor={(row) => row.id}
            />
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filteredRequests.map((req) => {
              const asset = getMockAssetById(req.assetId);
              return (
                <article key={req.id} className="gk-card p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                          {asset?.code ?? req.assetId}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {asset?.name ?? 'Unknown Asset'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <RiskBadge level={asset?.riskLevel ?? 'medium'} />
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <p className="line-clamp-2 text-xs text-slate-600">{req.purpose}</p>

                  <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Submitted</dt>
                      <dd className="font-mono text-slate-800">{formatDateTime(req.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Requested Start</dt>
                      <dd className="font-mono text-slate-800">
                        {formatDateTime(req.requestedStart)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Duration</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {formatDurationWindow(req.requestedStart, req.requestedEnd)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Approval Progress</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {getApprovalProgressText(req)}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-1">
                    <SecondaryButton
                      size="sm"
                      fullWidth
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedRequestId(req.id)}
                    >
                      View Details
                    </SecondaryButton>
                  </div>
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
    </div>
  );
}
