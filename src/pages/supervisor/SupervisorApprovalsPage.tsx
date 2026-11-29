import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Eye,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  PrimaryButton,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../../components/common';
import { DataTable, StatCard, type DataTableColumn } from '../../components/dashboard';
import { Input, Select } from '../../components/forms';
import { SupervisorRequestReviewModal } from '../../components/supervisor';
import { useAuth, useBackendSync } from '../../hooks';
import {
  getAllSupervisorRequests,
  getMockAssetById,
  isSupervisorEligibleForRequest,
  listMockAssets,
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
  isHighRiskAsset,
  isRequestPending,
} from '../../utils';

type StatusFilter = 'all' | AccessRequestStatus;
type RiskFilter = 'all' | Extract<AssetRiskLevel, 'medium' | 'high'>;
type StageFilter =
  | 'all'
  | 'eligible_for_me'
  | 'first_approval'
  | 'second_approval'
  | 'resolved';

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'waiting_second_approval', label: 'Waiting for 2nd Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const RISK_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risks' },
  { value: 'medium', label: 'Medium Risk' },
  { value: 'high', label: 'High Risk' },
];

const STAGE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Stages' },
  { value: 'eligible_for_me', label: 'Awaiting My Review' },
  { value: 'first_approval', label: '1st Approval Needed' },
  { value: 'second_approval', label: '2nd Approval Needed' },
  { value: 'resolved', label: 'Reviewed Requests' },
];

function getApprovalProgressMeta(request: AccessRequest): {
  label: string;
  completed: number;
  required: 1 | 2;
  toneClass: string;
  barClass: string;
} {
  const completed = request.approvals.length;
  const required = request.requiredApprovals;

  if (request.status === 'rejected') {
    return {
      label: `${completed}/${required} – Rejected`,
      completed,
      required,
      toneClass: 'text-red-700',
      barClass: 'bg-red-500',
    };
  }

  if (request.status === 'cancelled') {
    return {
      label: `${completed}/${required} – Cancelled`,
      completed,
      required,
      toneClass: 'text-slate-500',
      barClass: 'bg-slate-400',
    };
  }

  if (completed >= required && request.status === 'approved') {
    return {
      label: `${completed}/${required} – Fully approved`,
      completed,
      required,
      toneClass: 'text-emerald-700',
      barClass: 'bg-emerald-600',
    };
  }

  if (required === 2 && completed === 1) {
    return {
      label: '1/2 – Waiting for second approval',
      completed,
      required,
      toneClass: 'text-amber-800',
      barClass: 'bg-amber-500',
    };
  }

  if (required === 2) {
    return {
      label: '0/2 – Awaiting first approval',
      completed,
      required,
      toneClass: 'text-amber-800',
      barClass: 'bg-amber-400',
    };
  }

  return {
    label: '0/1 – Awaiting approval',
    completed,
    required,
    toneClass: 'text-slate-700',
    barClass: 'bg-sky-500',
  };
}

export function SupervisorApprovalsPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const syncVersion = useBackendSync();
  const supervisorId = currentUser?.id ?? '';

  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [assetFilter, setAssetFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const assets = useMemo(() => {
    void syncVersion;
    return listMockAssets();
  }, [syncVersion]);
  const assetOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: 'All Assets' },
      ...assets.map((asset) => ({
        value: asset.id,
        label: `${asset.code} · ${asset.name}`,
      })),
    ],
    [assets],
  );

  const allRequests = useMemo(() => {
    void refreshKey;
    void syncVersion;
    return getAllSupervisorRequests();
  }, [refreshKey, syncVersion]);

  const summary = useMemo(() => {
    const pendingRequests = allRequests.filter((r) => isRequestPending(r.status)).length;
    const awaitingMyReview = allRequests.filter((r) =>
      isSupervisorEligibleForRequest(r, supervisorId),
    ).length;
    const waitingSecondApproval = allRequests.filter(
      (r) => r.status === 'waiting_second_approval' && r.approvals.length === 1,
    ).length;
    const reviewedRequests = allRequests.filter(
      (r) => r.status === 'approved' || r.status === 'rejected',
    ).length;

    return {
      pendingRequests,
      awaitingMyReview,
      waitingSecondApproval,
      reviewedRequests,
    };
  }, [allRequests, supervisorId]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    riskFilter !== 'all' ||
    assetFilter !== 'all' ||
    stageFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setRiskFilter('all');
    setAssetFilter('all');
    setStageFilter('all');
  };

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allRequests.filter((req) => {
      const asset = getMockAssetById(req.assetId);
      const assetCode = asset?.code ?? req.assetId;
      const assetName = asset?.name ?? '';
      const assetRisk = asset?.riskLevel ?? 'medium';

      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (riskFilter !== 'all' && assetRisk !== riskFilter) return false;
      if (assetFilter !== 'all' && req.assetId !== assetFilter) return false;

      if (stageFilter === 'eligible_for_me' && !isSupervisorEligibleForRequest(req, supervisorId)) {
        return false;
      }
      if (
        stageFilter === 'first_approval' &&
        (!isRequestPending(req.status) || req.approvals.length !== 0)
      ) {
        return false;
      }
      if (
        stageFilter === 'second_approval' &&
        (req.status !== 'waiting_second_approval' || req.approvals.length !== 1)
      ) {
        return false;
      }
      if (
        stageFilter === 'resolved' &&
        req.status !== 'approved' &&
        req.status !== 'rejected'
      ) {
        return false;
      }

      if (query) {
        const matches =
          req.id.toLowerCase().includes(query) ||
          req.vendorName.toLowerCase().includes(query) ||
          req.vendorOrganization.toLowerCase().includes(query) ||
          assetCode.toLowerCase().includes(query) ||
          assetName.toLowerCase().includes(query) ||
          req.purpose.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [allRequests, assetFilter, riskFilter, searchQuery, stageFilter, statusFilter, supervisorId]);

  const columns = useMemo<DataTableColumn<AccessRequest>[]>(
    () => [
      {
        key: 'id',
        header: 'Request ID',
        render: (row) => (
          <div className="space-y-0.5">
            <span className="font-mono text-xs font-bold text-slate-900">{row.id}</span>
            <p className="font-mono text-[11px] text-slate-400">
              {formatDateTime(row.createdAt)}
            </p>
          </div>
        ),
      },
      {
        key: 'vendor',
        header: 'Vendor & Company',
        render: (row) => (
          <div>
            <p className="text-xs font-semibold text-slate-900">{row.vendorName}</p>
            <p className="text-[11px] text-slate-500">{row.vendorOrganization}</p>
          </div>
        ),
      },
      {
        key: 'asset',
        header: 'Asset',
        render: (row) => {
          const asset = getMockAssetById(row.assetId);
          const highRisk = isHighRiskAsset(asset?.riskLevel ?? 'medium');
          return (
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                  highRisk
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                    : 'bg-navy-900 text-cyan-300',
                )}
              >
                {asset?.code ?? row.assetId}
              </span>
              <span className="text-xs font-medium text-slate-800">
                {asset?.name ?? 'Unknown Asset'}
              </span>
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
        key: 'duration',
        header: 'Duration',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-800">
            {formatDurationWindow(row.requestedStart, row.requestedEnd)}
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
        key: 'progress',
        header: 'Approval Progress',
        render: (row) => {
          const meta = getApprovalProgressMeta(row);
          return (
            <div className="min-w-[175px] space-y-1.5">
              <div className="flex gap-1" aria-hidden="true">
                {Array.from({ length: meta.required }).map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      'h-1.5 flex-1 rounded-full',
                      idx < meta.completed ? meta.barClass : 'bg-slate-200',
                    )}
                  />
                ))}
              </div>
              <p className={cn('font-mono text-[11px] font-semibold', meta.toneClass)}>
                {meta.label}
              </p>
            </div>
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
        header: 'Action',
        align: 'right',
        render: (row) => {
          const eligible = isSupervisorEligibleForRequest(row, supervisorId);
          return eligible ? (
            <PrimaryButton size="sm" onClick={() => setSelectedRequestId(row.id)}>
              Review &amp; Decide
            </PrimaryButton>
          ) : (
            <SecondaryButton
              size="sm"
              variant="ghost"
              leftIcon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => setSelectedRequestId(row.id)}
            >
              View Details
            </SecondaryButton>
          );
        },
      },
    ],
    [supervisorId],
  );

  const emptyStateTitle =
    allRequests.length === 0
      ? 'No pending requests'
      : stageFilter === 'eligible_for_me'
        ? 'No requests awaiting your review'
        : 'No matching requests';

  const emptyStateDescription =
    allRequests.length === 0
      ? 'Vendor access requests will appear here as soon as they are submitted.'
      : stageFilter === 'eligible_for_me'
        ? 'All currently pending requests either have your approval recorded or are already resolved.'
        : 'Try clearing or adjusting your search query, status, risk level, or approval stage filter.';

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Supervisor Portal"
        title="Approval Queue"
        description="Review and manage vendor access requests for plant assets."
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.SUPERVISOR.DASHBOARD },
          { label: 'Approval Queue' },
        ]}
        actions={
          <>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs font-semibold',
                summary.awaitingMyReview > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  summary.awaitingMyReview > 0 ? 'bg-amber-500' : 'bg-emerald-600',
                )}
                aria-hidden="true"
              />
              {summary.awaitingMyReview > 0
                ? `${summary.awaitingMyReview} awaiting your review`
                : 'No pending reviews for you'}
            </span>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.SUPERVISOR.DASHBOARD)}
            >
              Back to Overview
            </SecondaryButton>
          </>
        }
      />

      {/* Summary Cards */}
      <section
        aria-label="Approval queue summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Pending Requests"
          value={summary.pendingRequests}
          sublabel="Total unresolved submissions"
          tone="amber"
          icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting My Review"
          value={summary.awaitingMyReview}
          sublabel={`Eligible for ${currentUser?.name ?? 'you'} to decide`}
          tone="cyan"
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Waiting for 2nd Approval"
          value={summary.waitingSecondApproval}
          sublabel="High-risk requests at 1 of 2"
          tone="amber"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Reviewed Requests"
          value={summary.reviewedRequests}
          sublabel="Approved or rejected requests"
          tone="green"
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Search & Filters */}
      <section aria-label="Filter approval queue" className="gk-card p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <Input
              label="Search queue"
              placeholder="Request ID, vendor, company, asset, reason..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Risk Level"
              options={RISK_OPTIONS}
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Asset"
              options={assetOptions}
              value={assetFilter}
              onChange={(event) => setAssetFilter(event.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Approval Stage"
              options={STAGE_OPTIONS}
              value={stageFilter}
              onChange={(event) => setStageFilter(event.target.value as StageFilter)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <p className="font-medium text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filteredRequests.length}</span>{' '}
            of <span className="font-semibold text-slate-900">{allRequests.length}</span> requests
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

      {/* Queue List */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
          title={emptyStateTitle}
          description={emptyStateDescription}
          action={
            hasActiveFilters ? (
              <SecondaryButton
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleClearFilters}
              >
                Clear Filters
              </SecondaryButton>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden xl:block">
            <DataTable
              columns={columns}
              data={filteredRequests}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 xl:hidden">
            {filteredRequests.map((req) => {
              const asset = getMockAssetById(req.assetId);
              const highRisk = isHighRiskAsset(asset?.riskLevel ?? 'medium');
              const eligible = isSupervisorEligibleForRequest(req, supervisorId);
              const meta = getApprovalProgressMeta(req);
              return (
                <article
                  key={req.id}
                  className={cn(
                    'gk-card p-4 space-y-3',
                    highRisk && 'border-amber-200/90',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{req.id}</span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                            highRisk
                              ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                              : 'bg-navy-900 text-cyan-300',
                          )}
                        >
                          {asset?.code ?? req.assetId}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {asset?.name ?? 'Unknown Asset'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        <strong className="text-slate-800">{req.vendorName}</strong> ·{' '}
                        {req.vendorOrganization}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <RiskBadge level={asset?.riskLevel ?? 'medium'} />
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <p className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                    {req.purpose}
                  </p>

                  <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Requested Start</dt>
                      <dd className="font-mono text-slate-800">
                        {formatDateTime(req.requestedStart)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Duration</dt>
                      <dd className="font-mono font-semibold text-slate-800">
                        {formatDurationWindow(req.requestedStart, req.requestedEnd)}
                      </dd>
                    </div>
                    <div className="col-span-2 space-y-1">
                      <dt className="text-slate-500">Approval Progress</dt>
                      <dd className={cn('font-mono text-xs font-semibold', meta.toneClass)}>
                        {meta.label}
                      </dd>
                    </div>
                  </dl>

                  {eligible ? (
                    <PrimaryButton
                      size="sm"
                      fullWidth
                      onClick={() => setSelectedRequestId(req.id)}
                    >
                      Review &amp; Decide
                    </PrimaryButton>
                  ) : (
                    <SecondaryButton
                      size="sm"
                      fullWidth
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedRequestId(req.id)}
                    >
                      View Details
                    </SecondaryButton>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      <SupervisorRequestReviewModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
        onDecisionComplete={() => setRefreshKey((prev) => prev + 1)}
      />
    </div>
  );
}
