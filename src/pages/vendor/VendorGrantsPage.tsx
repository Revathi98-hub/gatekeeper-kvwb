import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  Eye,
  History,
  KeyRound,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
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
  ActiveUpcomingGrantsSection,
  GrantDetailsModal,
  MobileGrantCard,
  VendorCompactTable,
  VendorFilterToolbar,
  type VendorCompactColumn,
} from '../../components/vendor';
import { useAuth, useBackendSync, useNow } from '../../hooks';
import {
  getVendorGrantSummary,
  getVendorGrants,
  recordGrantLifecycleEvent,
} from '../../services';
import type {
  AssetRiskLevel,
  EnrichedAccessGrant,
  GrantStatus,
  SelectOption,
} from '../../types';
import { ROUTES, cn, formatDateTime } from '../../utils';

type GrantStatusFilter = 'all' | GrantStatus;
type RiskFilterValue = 'all' | Extract<AssetRiskLevel, 'medium' | 'high'>;
type GrantSortOption = 'newest' | 'oldest' | 'expiring_soon' | 'start_time';

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

const RISK_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risks' },
  { value: 'high', label: 'High Risk' },
  { value: 'medium', label: 'Medium Risk' },
];

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'expiring_soon', label: 'Expiring Soon' },
  { value: 'start_time', label: 'Start Time' },
];

const REMAINING_BADGE_CLASSES: Record<GrantStatus, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  scheduled: 'border-sky-200 bg-sky-50 text-sky-800',
  expired: 'border-slate-200 bg-slate-100 text-slate-700',
  revoked: 'border-red-200 bg-red-50 text-red-800',
};

export function VendorGrantsPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const nowMs = useNow(1000);
  const syncVersion = useBackendSync();
  const vendorId = currentUser?.id ?? '';

  const allGrants = useMemo(() => {
    void syncVersion;
    return getVendorGrants(vendorId, nowMs);
  }, [vendorId, nowMs, syncVersion]);

  const summary = useMemo(() => getVendorGrantSummary(allGrants), [allGrants]);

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
          summary: `Access grant ${grant.id} for ${grant.assetCode} transitioned to Expired at window end.`,
        });
      }
      prevMap.set(grant.id, grant.computedStatus);
    }
  }, [allGrants, currentUser]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<GrantStatusFilter>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilterValue>('all');
  const [sortBy, setSortBy] = useState<GrantSortOption>('newest');
  const [selectedGrantId, setSelectedGrantId] = useState<string | null>(null);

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

  const filteredGrants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = allGrants.filter((grant) => {
      if (statusFilter !== 'all' && grant.computedStatus !== statusFilter) {
        return false;
      }
      if (riskFilter !== 'all' && grant.riskLevel !== riskFilter) {
        return false;
      }
      if (query) {
        const matchesQuery =
          grant.id.toLowerCase().includes(query) ||
          grant.assetId.toLowerCase().includes(query) ||
          grant.assetCode.toLowerCase().includes(query) ||
          grant.assetName.toLowerCase().includes(query) ||
          grant.requestId.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      }
      if (sortBy === 'start_time') {
        return Date.parse(b.startsAt) - Date.parse(a.startsAt);
      }
      if (sortBy === 'expiring_soon') {
        const aIsUpcomingOrActive =
          a.computedStatus === 'active' || a.computedStatus === 'scheduled';
        const bIsUpcomingOrActive =
          b.computedStatus === 'active' || b.computedStatus === 'scheduled';
        if (aIsUpcomingOrActive !== bIsUpcomingOrActive) {
          return aIsUpcomingOrActive ? -1 : 1;
        }
        return Date.parse(a.expiresAt) - Date.parse(b.expiresAt);
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [allGrants, searchQuery, statusFilter, riskFilter, sortBy]);

  const columns = useMemo<VendorCompactColumn<EnrichedAccessGrant>[]>(
    () => [
      {
        key: 'id',
        header: 'Grant ID',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'requestId',
        header: 'Request ID',
        render: (row) => (
          <span className="font-mono text-xs text-slate-500">{row.requestId}</span>
        ),
      },
      {
        key: 'assetCode',
        header: 'Asset ID',
        render: (row) => (
          <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
            {row.assetCode}
          </span>
        ),
      },
      {
        key: 'assetName',
        header: 'Asset Name',
        render: (row) => <span className="font-medium text-slate-900">{row.assetName}</span>,
      },
      {
        key: 'risk',
        header: 'Risk Level',
        render: (row) => <RiskBadge level={row.riskLevel} />,
      },
      {
        key: 'start',
        header: 'Access Start',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">
            {formatDateTime(row.startsAt)}
          </span>
        ),
      },
      {
        key: 'end',
        header: 'Access End',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">
            {formatDateTime(row.expiresAt)}
          </span>
        ),
      },
      {
        key: 'remaining',
        header: 'Remaining Time',
        render: (row) => (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
              REMAINING_BADGE_CLASSES[row.computedStatus],
            )}
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{row.remainingLabel}</span>
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <StatusBadge status={row.computedStatus} />,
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
            onClick={() => setSelectedGrantId(row.id)}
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
        title="My Access Grants"
        description="Monitor your approved temporary access to plant assets, track active sessions, and review access expiry."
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

      {/* Four Compact Grant Statistics Cards (revoked excluded from active counts) */}
      <section
        aria-label="Grant summary metrics"
        className="grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total Grants"
          value={summary.total}
          sublabel="All approved grants issued to your account"
          tone="cyan"
          className="h-full p-4"
          icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Active Grants"
          value={summary.active}
          sublabel="Currently open maintenance windows"
          tone="green"
          className="h-full p-4"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Scheduled Grants"
          value={summary.scheduled}
          sublabel="Approved future maintenance windows"
          tone="cyan"
          className="h-full p-4"
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Expired Grants"
          value={summary.expired}
          sublabel="Completed windows past expiry time"
          tone="default"
          className="h-full p-4"
          icon={<History className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      {/* Compact Revoked Grants Notification Strip */}
      {summary.revoked > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span className="font-semibold">
              {summary.revoked} {summary.revoked === 1 ? 'grant' : 'grants'} revoked by plant
              operations.
            </span>
          </div>
          {statusFilter === 'revoked' ? (
            <SecondaryButton
              size="sm"
              variant="outline"
              onClick={() => setStatusFilter('all')}
            >
              Show All Grants
            </SecondaryButton>
          ) : (
            <SecondaryButton
              size="sm"
              variant="danger"
              onClick={() => setStatusFilter('revoked')}
            >
              View Revoked
            </SecondaryButton>
          )}
        </div>
      )}

      {/* Active & Upcoming Access Highlight */}
      <ActiveUpcomingGrantsSection
        grants={allGrants}
        nowMs={nowMs}
        onInspectGrant={setSelectedGrantId}
      />

      {/* Shared Search & Filter Toolbar */}
      <VendorFilterToolbar
        ariaLabel="Search and filter grants"
        searchLabel="Search grants"
        searchPlaceholder="Grant ID, Request ID, Asset ID, or asset name..."
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: STATUS_FILTER_OPTIONS,
            value: statusFilter,
            onChange: (value) => setStatusFilter(value as GrantStatusFilter),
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
            onChange: (value) => setSortBy(value as GrantSortOption),
            colSpanClassName: 'md:col-span-2',
          },
        ]}
        shownCount={filteredGrants.length}
        totalCount={allGrants.length}
        itemNoun="grant"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      {/* Grant List / Empty States */}
      {allGrants.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
          title="No access grants available."
          description="Approved access grants appear here only after all required supervisor approvals are completed."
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
      ) : filteredGrants.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
          title="No records match your selected filters."
          description="Adjust or clear your search query, status filter, or risk filter to inspect your grants."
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
              data={filteredGrants}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 md:hidden">
            {filteredGrants.map((grant) => (
              <MobileGrantCard
                key={grant.id}
                grant={grant}
                onViewDetails={setSelectedGrantId}
              />
            ))}
          </div>
        </>
      )}

      <GrantDetailsModal
        grantId={selectedGrantId}
        nowMs={nowMs}
        onClose={() => setSelectedGrantId(null)}
      />
    </div>
  );
}
