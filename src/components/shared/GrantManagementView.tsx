import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  Eye,
  History,
  KeyRound,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../common';
import { DataTable, StatCard, type DataTableColumn } from '../dashboard';
import { Input, Select } from '../forms';
import {
  ActiveAccessSessionsSection,
  ConcurrentAccessOverview,
  SupervisorGrantReviewModal,
} from '../supervisor';
import { useAuth, useBackendSync, useNow } from '../../hooks';
import {
  getAllPlantGrants,
  getVendorGrantSummary,
  listMockAssets,
  listMockUsersByRole,
  recordGrantLifecycleEvent,
} from '../../services';
import type {
  AssetRiskLevel,
  BreadcrumbItem,
  EnrichedAccessGrant,
  GrantStatus,
  SelectOption,
} from '../../types';
import {
  cn,
  computeConcurrentAccessOverview,
  formatDateTime,
  hasPermission,
  isHighRiskAsset,
} from '../../utils';

export interface GrantManagementViewProps {
  eyebrow: string;
  title: string;
  description: string;
  breadcrumbs: readonly BreadcrumbItem[];
  backLabel: string;
  backPath: string;
  secondaryActionLabel?: string;
  secondaryActionPath?: string;
}

type GrantStatusFilter = 'all' | GrantStatus;
type RiskFilter = 'all' | Extract<AssetRiskLevel, 'medium' | 'high'>;

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

const RISK_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risks' },
  { value: 'medium', label: 'Medium Risk' },
  { value: 'high', label: 'High Risk' },
];

const REMAINING_BADGE_CLASSES: Record<GrantStatus, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  scheduled: 'border-sky-200 bg-sky-50 text-sky-800',
  expired: 'border-slate-200 bg-slate-100 text-slate-700',
  revoked: 'border-red-200 bg-red-50 text-red-800',
};

export function GrantManagementView({
  eyebrow,
  title,
  description,
  breadcrumbs,
  backLabel,
  backPath,
  secondaryActionLabel,
  secondaryActionPath,
}: GrantManagementViewProps) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const nowMs = useNow(1000);
  const syncVersion = useBackendSync();

  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<GrantStatusFilter>('all');
  const [vendorFilter, setVendorFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [assetFilter, setAssetFilter] = useState<string>('all');
  const [selectedGrantId, setSelectedGrantId] = useState<string | null>(null);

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

  const allGrants = useMemo(() => {
    void refreshKey;
    void syncVersion;
    return getAllPlantGrants(nowMs);
  }, [nowMs, refreshKey, syncVersion]);

  const vendorOptions = useMemo<SelectOption[]>(() => {
    void syncVersion;
    const vendorMap = new Map<string, string>();
    for (const vendor of listMockUsersByRole('vendor')) {
      vendorMap.set(vendor.id, `${vendor.name} · ${vendor.organization}`);
    }
    for (const grant of allGrants) {
      if (!vendorMap.has(grant.vendorId)) {
        vendorMap.set(grant.vendorId, `${grant.vendorName} · ${grant.vendorOrganization}`);
      }
    }
    return [
      { value: 'all', label: 'All Vendors' },
      ...[...vendorMap.entries()]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([value, label]) => ({ value, label })),
    ];
  }, [allGrants, syncVersion]);

  const previousStatusesRef = useRef<Map<string, GrantStatus>>(new Map());
  useEffect(() => {
    if (!currentUser) return;
    const prevMap = previousStatusesRef.current;
    for (const grant of allGrants) {
      const prevStatus = prevMap.get(grant.id);
      if (prevStatus === 'active' && grant.computedStatus === 'expired') {
        recordGrantLifecycleEvent({
          action: 'grant_expired',
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: 'system',
          grantId: grant.id,
          assetId: grant.assetId,
          summary: `Access grant ${grant.id} for ${grant.assetCode} (${grant.vendorName}) transitioned to Expired at window end.`,
        });
      }
      prevMap.set(grant.id, grant.computedStatus);
    }
  }, [allGrants, currentUser]);

  const summary = useMemo(() => getVendorGrantSummary(allGrants), [allGrants]);
  const concurrentOverview = useMemo(
    () => computeConcurrentAccessOverview(allGrants, nowMs),
    [allGrants, nowMs],
  );
  const canRevokeRole = hasPermission(currentUser?.role, 'grant:revoke');

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    vendorFilter !== 'all' ||
    riskFilter !== 'all' ||
    assetFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setVendorFilter('all');
    setRiskFilter('all');
    setAssetFilter('all');
  };

  const filteredGrants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allGrants.filter((grant) => {
      if (statusFilter !== 'all' && grant.computedStatus !== statusFilter) return false;
      if (vendorFilter !== 'all' && grant.vendorId !== vendorFilter) return false;
      if (riskFilter !== 'all' && grant.riskLevel !== riskFilter) return false;
      if (assetFilter !== 'all' && grant.assetId !== assetFilter) return false;

      if (query) {
        const matches =
          grant.id.toLowerCase().includes(query) ||
          grant.requestId.toLowerCase().includes(query) ||
          grant.vendorName.toLowerCase().includes(query) ||
          grant.vendorOrganization.toLowerCase().includes(query) ||
          grant.assetId.toLowerCase().includes(query) ||
          grant.assetCode.toLowerCase().includes(query) ||
          grant.assetName.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [allGrants, assetFilter, riskFilter, searchQuery, statusFilter, vendorFilter]);

  const columns = useMemo<DataTableColumn<EnrichedAccessGrant>[]>(
    () => [
      {
        key: 'id',
        header: 'Grant ID',
        render: (row) => (
          <div className="space-y-0.5">
            <span className="font-mono text-xs font-bold text-slate-900">{row.id}</span>
            <p className="font-mono text-[11px] text-slate-500">{row.requestId}</p>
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
        header: 'Asset Details',
        render: (row) => {
          const highRisk = isHighRiskAsset(row.riskLevel);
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
                {row.assetCode}
              </span>
              <span className="text-xs font-medium text-slate-800">{row.assetName}</span>
            </div>
          );
        },
      },
      {
        key: 'risk',
        header: 'Risk Level',
        render: (row) => <RiskBadge level={row.riskLevel} />,
      },
      {
        key: 'start',
        header: 'Start Time',
        render: (row) => (
          <span className="font-mono text-xs text-slate-700">{formatDateTime(row.startsAt)}</span>
        ),
      },
      {
        key: 'expiry',
        header: 'Expiry Time',
        render: (row) => (
          <span className="font-mono text-xs text-slate-700">{formatDateTime(row.expiresAt)}</span>
        ),
      },
      {
        key: 'remaining',
        header: 'Remaining Duration',
        render: (row) => (
          <div className="space-y-1">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                REMAINING_BADGE_CLASSES[row.computedStatus],
              )}
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{row.remainingLabel}</span>
            </span>
            {row.computedStatus === 'revoked' && row.revokedBy && (
              <p className="text-[11px] text-red-700">By {row.revokedBy}</p>
            )}
          </div>
        ),
      },
      {
        key: 'approvals',
        header: 'Approvals',
        render: (row) => (
          <span className="text-xs font-medium text-slate-700">
            {row.approvedBy.length > 0 ? row.approvedBy.join(' & ') : '—'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Grant Status',
        render: (row) => <StatusBadge status={row.computedStatus} />,
      },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (row) => {
          const revocable =
            canRevokeRole &&
            (row.computedStatus === 'active' || row.computedStatus === 'scheduled');
          return revocable ? (
            <SecondaryButton
              size="sm"
              variant="danger"
              leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
              onClick={() => setSelectedGrantId(row.id)}
            >
              Revoke Access
            </SecondaryButton>
          ) : (
            <SecondaryButton
              size="sm"
              variant="ghost"
              leftIcon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => setSelectedGrantId(row.id)}
            >
              View Details
            </SecondaryButton>
          );
        },
      },
    ],
    [canRevokeRole],
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs font-semibold',
                summary.active > 0
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  summary.active > 0 ? 'bg-emerald-600' : 'bg-slate-400',
                )}
                aria-hidden="true"
              />
              {summary.active} active now
            </span>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(backPath)}
            >
              {backLabel}
            </SecondaryButton>
            {secondaryActionLabel && secondaryActionPath && (
              <SecondaryButton size="sm" onClick={() => navigate(secondaryActionPath)}>
                {secondaryActionLabel}
              </SecondaryButton>
            )}
          </>
        }
      />

      {/* Summary Cards */}
      <section
        aria-label="Grant management summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Total Grants"
          value={summary.total}
          sublabel="All issued plant grants"
          tone="cyan"
          icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Currently Active"
          value={summary.active}
          sublabel="Currently open sessions"
          tone="green"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Scheduled"
          value={summary.scheduled}
          sublabel="Upcoming approved windows"
          tone="cyan"
          icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Expired"
          value={summary.expired}
          sublabel="Completed windows"
          tone="default"
          icon={<History className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Revoked"
          value={summary.revoked}
          sublabel="Terminated early"
          tone="red"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Concurrent Access Overview */}
      <ConcurrentAccessOverview
        overview={concurrentOverview}
        onInspectGrant={setSelectedGrantId}
      />

      {/* Currently Active Access Sessions */}
      <ActiveAccessSessionsSection
        activeGrants={concurrentOverview.activeGrants}
        nowMs={nowMs}
        canRevoke={canRevokeRole}
        onInspectGrant={setSelectedGrantId}
      />

      {/* All Grants Search & Filter Ledger */}
      <section aria-labelledby="all-grants-ledger-heading" className="space-y-4">
        <div>
          <h2 id="all-grants-ledger-heading" className="text-base font-semibold text-slate-900">
            All Access Grants Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Filter and inspect all active, scheduled, expired, and revoked plant grants in one
            place. Each grant must be individually confirmed before revocation.
          </p>
        </div>

        <section aria-label="Search and filter grants" className="gk-card p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <Input
                label="Search grants"
                placeholder="Grant ID, Request ID, vendor, asset..."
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
                onChange={(event) => setStatusFilter(event.target.value as GrantStatusFilter)}
              />
            </div>
            <div className="md:col-span-2">
              <Select
                label="Vendor"
                options={vendorOptions}
                value={vendorFilter}
                onChange={(event) => setVendorFilter(event.target.value)}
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
                label="Risk Level"
                options={RISK_OPTIONS}
                value={riskFilter}
                onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            <p className="font-medium text-slate-600">
              Showing <span className="font-semibold text-slate-900">{filteredGrants.length}</span>{' '}
              of <span className="font-semibold text-slate-900">{allGrants.length}</span> grants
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

        {filteredGrants.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
            title="No grants match your filters"
            description="Adjust or clear your search query, status, vendor, risk level, or asset filter."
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
                data={filteredGrants}
                keyExtractor={(row) => row.id}
              />
            </div>

            <div className="space-y-3 xl:hidden">
              {filteredGrants.map((grant) => {
                const revocable =
                  canRevokeRole &&
                  (grant.computedStatus === 'active' || grant.computedStatus === 'scheduled');
                const highRisk = isHighRiskAsset(grant.riskLevel);
                return (
                  <article
                    key={grant.id}
                    className={cn(
                      'gk-card p-4 space-y-3',
                      grant.computedStatus === 'active' && 'border-emerald-200/90',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {grant.id}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {grant.requestId}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                              highRisk
                                ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                                : 'bg-navy-900 text-cyan-300',
                            )}
                          >
                            {grant.assetCode}
                          </span>
                          <span className="text-sm font-semibold text-slate-900">
                            {grant.assetName}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          <strong className="text-slate-800">{grant.vendorName}</strong> ·{' '}
                          {grant.vendorOrganization}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <RiskBadge level={grant.riskLevel} />
                        <StatusBadge status={grant.computedStatus} />
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <dt className="text-slate-500">Start Time</dt>
                        <dd className="font-mono text-slate-800">
                          {formatDateTime(grant.startsAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Expiry Time</dt>
                        <dd className="font-mono text-slate-800">
                          {formatDateTime(grant.expiresAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Approved By</dt>
                        <dd className="font-medium text-slate-800">
                          {grant.approvedBy.join(' & ')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Remaining Duration</dt>
                        <dd className="mt-0.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                              REMAINING_BADGE_CLASSES[grant.computedStatus],
                            )}
                          >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{grant.remainingLabel}</span>
                          </span>
                        </dd>
                      </div>
                    </dl>

                    {revocable ? (
                      <SecondaryButton
                        size="sm"
                        variant="danger"
                        fullWidth
                        leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                        onClick={() => setSelectedGrantId(grant.id)}
                      >
                        Revoke Access
                      </SecondaryButton>
                    ) : (
                      <SecondaryButton
                        size="sm"
                        fullWidth
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                        onClick={() => setSelectedGrantId(grant.id)}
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
      </section>

      <SupervisorGrantReviewModal
        grantId={selectedGrantId}
        nowMs={nowMs}
        onClose={() => setSelectedGrantId(null)}
        onRevokeComplete={() => setRefreshKey((prev) => prev + 1)}
      />
    </div>
  );
}
