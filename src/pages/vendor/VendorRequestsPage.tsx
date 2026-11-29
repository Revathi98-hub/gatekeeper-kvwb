import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Eye,
  FileClock,
  FileSearch,
  FileText,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  PrimaryButton,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../../components/common';
import { StatCard } from '../../components/dashboard';
import {
  MobileRequestCard,
  RequestDetailsModal,
  VendorCompactTable,
  VendorFilterToolbar,
  type VendorCompactColumn,
} from '../../components/vendor';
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
  isHighRiskAsset,
} from '../../utils';

type StatusFilterValue = 'all' | AccessRequestStatus;
type RiskFilterValue = 'all' | Extract<AssetRiskLevel, 'medium' | 'high'>;
type SortOptionValue = 'newest' | 'oldest' | 'start_time' | 'duration';

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'waiting_second_approval', label: 'Waiting for Second Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const RISK_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risks' },
  { value: 'high', label: 'High Risk' },
  { value: 'medium', label: 'Medium Risk' },
];

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'start_time', label: 'Start Time' },
  { value: 'duration', label: 'Duration' },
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
          req.assetId.toLowerCase().includes(query) ||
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
      if (sortBy === 'duration') {
        const aDur = Date.parse(a.requestedEnd) - Date.parse(a.requestedStart);
        const bDur = Date.parse(b.requestedEnd) - Date.parse(b.requestedStart);
        return bDur - aDur;
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [allRequests, searchQuery, statusFilter, riskFilter, sortBy]);

  const columns = useMemo<VendorCompactColumn<AccessRequest>[]>(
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
              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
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
          <span className="font-mono text-xs text-slate-600">
            {formatDateTime(row.createdAt)}
          </span>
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
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const highRisk =
            isHighRiskAsset(asset?.riskLevel ?? 'medium') || row.requiredApprovals === 2;
          return (
            <span
              className={cn(
                'font-mono text-xs font-medium',
                highRisk ? 'text-amber-800' : 'text-slate-600',
              )}
            >
              {getApprovalProgressText(row)}
            </span>
          );
        },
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

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Vendor Portal"
        title="My Access Requests"
        description="Track your temporary plant access requests, monitor approval progress, and review request details."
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

      {/* Five Compact Statistics Cards */}
      <section
        aria-label="Request summary metrics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Total Requests"
          value={summary.total}
          tone="cyan"
          className="h-full p-4"
          icon={<FileText className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Pending"
          value={summary.pending}
          tone="amber"
          className="h-full p-4"
          icon={<Clock3 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Waiting for 2nd Approval"
          value={summary.waitingSecondApproval}
          tone="amber"
          className="h-full p-4"
          icon={<FileClock className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Approved"
          value={summary.approved}
          tone="green"
          className="h-full p-4"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Rejected"
          value={summary.rejected}
          tone="red"
          className="col-span-2 h-full p-4 sm:col-span-1"
          icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      {/* Shared Search & Filter Toolbar */}
      <VendorFilterToolbar
        ariaLabel="Search and filter requests"
        searchLabel="Search requests"
        searchPlaceholder="Request ID, Asset ID, asset name, or reason..."
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: STATUS_FILTER_OPTIONS,
            value: statusFilter,
            onChange: (value) => setStatusFilter(value as StatusFilterValue),
            colSpanClassName: 'md:col-span-3',
          },
          {
            key: 'risk',
            label: 'Risk Level',
            options: RISK_FILTER_OPTIONS,
            value: riskFilter,
            onChange: (value) => setRiskFilter(value as RiskFilterValue),
            colSpanClassName: 'md:col-span-2',
          },
          {
            key: 'sort',
            label: 'Sort By',
            options: SORT_OPTIONS,
            value: sortBy,
            onChange: (value) => setSortBy(value as SortOptionValue),
            colSpanClassName: 'md:col-span-2',
          },
        ]}
        shownCount={filteredRequests.length}
        totalCount={allRequests.length}
        itemNoun="request"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      {/* Requests List / Empty States */}
      {allRequests.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title="No access requests found."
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
          title="No records match your selected filters."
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
          <div className="hidden md:block">
            <VendorCompactTable
              columns={columns}
              data={filteredRequests}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 md:hidden">
            {filteredRequests.map((req) => (
              <MobileRequestCard
                key={req.id}
                request={req}
                onViewDetails={setSelectedRequestId}
              />
            ))}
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
