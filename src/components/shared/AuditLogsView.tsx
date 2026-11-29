import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Info,
  RotateCcw,
  ScrollText,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  SecondaryButton,
  StatusBadge,
  type StatusBadgeValue,
} from '../common';
import { DataTable, StatCard, type DataTableColumn } from '../dashboard';
import { DateTimeInput, Input, Select } from '../forms';
import { Modal } from '../modals';
import { useBackendSync } from '../../hooks';
import { getAuditLogEntries } from '../../services';
import type { AuditLogEntry, BreadcrumbItem, SelectOption } from '../../types';
import { cn, formatDateTime } from '../../utils';

export interface AuditLogsViewProps {
  eyebrow: string;
  title: string;
  description: string;
  breadcrumbs: readonly BreadcrumbItem[];
  backLabel: string;
  backPath: string;
}

type CategoryFilter =
  | 'all'
  | 'auth'
  | 'request'
  | 'decision'
  | 'grant'
  | 'admin';
type RoleFilter = 'all' | AuditLogEntry['actorRole'];
type OutcomeFilter = 'all' | 'success' | 'refused' | 'attempted';
type DateRangeFilter = 'all' | '24h' | '7d' | 'custom';
type SortOrder = 'newest' | 'oldest';

const CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Categories' },
  { value: 'auth', label: 'Auth & Session' },
  { value: 'request', label: 'Vendor Requests' },
  { value: 'decision', label: 'Supervisor Decisions' },
  { value: 'grant', label: 'Grant Lifecycle' },
  { value: 'admin', label: 'Admin Actions' },
];

const ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Roles' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'admin', label: 'Admin' },
  { value: 'system', label: 'System' },
];

const OUTCOME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Outcomes' },
  { value: 'success', label: 'Success' },
  { value: 'refused', label: 'Refused' },
  { value: 'attempted', label: 'Attempted' },
];

const DATE_RANGE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Dates' },
  { value: '24h', label: 'Last 24 Hours' },
  { value: '7d', label: 'Last 7 Days' },
  { value: 'custom', label: 'Custom Range' },
];

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
];

function getEventCategory(entry: AuditLogEntry): Exclude<CategoryFilter, 'all'> {
  if (entry.action.startsWith('auth_') || entry.targetType === 'session') return 'auth';
  if (entry.action.startsWith('admin_') || entry.targetType === 'user' || entry.targetType === 'asset') {
    return 'admin';
  }
  if (
    entry.action.includes('approval') ||
    entry.action.includes('rejection') ||
    entry.action === 'request_approved' ||
    entry.action === 'request_rejected' ||
    entry.action === 'self_approval_refused' ||
    entry.action === 'ineligible_supervisor_refusal'
  ) {
    return 'decision';
  }
  if (
    entry.targetType === 'grant' ||
    entry.action.startsWith('grant_') ||
    entry.action.includes('revocation')
  ) {
    return 'grant';
  }
  return 'request';
}

function mapOutcomeToBadge(outcome: AuditLogEntry['outcome']): {
  status: StatusBadgeValue;
  label: string;
} {
  if (outcome === 'refused') return { status: 'revoked', label: 'Refused' };
  if (outcome === 'attempted') return { status: 'pending', label: 'Attempted' };
  return { status: 'approved', label: 'Success' };
}

function isHighRiskAuditEvent(entry: AuditLogEntry): boolean {
  return entry.assetId === 'asset-plc-07' || entry.assetId === 'asset-hmi-02';
}

export function AuditLogsView({
  eyebrow,
  title,
  description,
  breadcrumbs,
  backLabel,
  backPath,
}: AuditLogsViewProps) {
  const navigate = useNavigate();
  const syncVersion = useBackendSync();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [selectedEvent, setSelectedEvent] = useState<AuditLogEntry | null>(null);

  const allEvents = useMemo(() => {
    void syncVersion;
    return getAuditLogEntries();
  }, [syncVersion]);

  const summary = useMemo(() => {
    const nowMs = Date.now();
    const dayAgoMs = nowMs - 24 * 60 * 60 * 1000;
    const successfulActions = allEvents.filter(
      (e) => (e.outcome ?? 'success') === 'success',
    ).length;
    const refusedActions = allEvents.filter((e) => e.outcome === 'refused').length;
    const recentActivity = allEvents.filter((e) => {
      const ts = Date.parse(e.timestamp);
      return !Number.isNaN(ts) && ts >= dayAgoMs;
    }).length;

    return {
      totalEvents: allEvents.length,
      successfulActions,
      refusedActions,
      recentActivity,
    };
  }, [allEvents]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== 'all' ||
    roleFilter !== 'all' ||
    outcomeFilter !== 'all' ||
    dateRange !== 'all' ||
    sortOrder !== 'newest';

  const handleClearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setRoleFilter('all');
    setOutcomeFilter('all');
    setDateRange('all');
    setCustomFrom('');
    setCustomTo('');
    setSortOrder('newest');
  };

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();

    const filtered = allEvents.filter((entry) => {
      if (categoryFilter !== 'all' && getEventCategory(entry) !== categoryFilter) {
        return false;
      }
      if (roleFilter !== 'all' && entry.actorRole !== roleFilter) {
        return false;
      }
      const entryOutcome = entry.outcome ?? 'success';
      if (outcomeFilter !== 'all' && entryOutcome !== outcomeFilter) {
        return false;
      }

      const eventMs = Date.parse(entry.timestamp);
      if (dateRange === '24h' && !Number.isNaN(eventMs)) {
        if (nowMs - eventMs > 24 * 60 * 60 * 1000) return false;
      } else if (dateRange === '7d' && !Number.isNaN(eventMs)) {
        if (nowMs - eventMs > 7 * 24 * 60 * 60 * 1000) return false;
      } else if (dateRange === 'custom' && !Number.isNaN(eventMs)) {
        if (customFrom) {
          const fromMs = Date.parse(`${customFrom}T00:00:00`);
          if (!Number.isNaN(fromMs) && eventMs < fromMs) return false;
        }
        if (customTo) {
          const toMs = Date.parse(`${customTo}T23:59:59.999`);
          if (!Number.isNaN(toMs) && eventMs > toMs) return false;
        }
      }

      if (query) {
        const matches =
          entry.id.toLowerCase().includes(query) ||
          entry.actorName.toLowerCase().includes(query) ||
          (entry.actorId?.toLowerCase().includes(query) ?? false) ||
          entry.targetId.toLowerCase().includes(query) ||
          (entry.assetId?.toLowerCase().includes(query) ?? false) ||
          entry.action.toLowerCase().includes(query) ||
          entry.summary.toLowerCase().includes(query) ||
          (entry.reason?.toLowerCase().includes(query) ?? false);
        if (!matches) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) =>
      sortOrder === 'oldest'
        ? Date.parse(a.timestamp) - Date.parse(b.timestamp)
        : Date.parse(b.timestamp) - Date.parse(a.timestamp),
    );
  }, [
    allEvents,
    categoryFilter,
    customFrom,
    customTo,
    dateRange,
    outcomeFilter,
    roleFilter,
    searchQuery,
    sortOrder,
  ]);

  const columns = useMemo<DataTableColumn<AuditLogEntry>[]>(
    () => [
      {
        key: 'id',
        header: 'Event ID',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'timestamp',
        header: 'Timestamp',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">{formatDateTime(row.timestamp)}</span>
        ),
      },
      {
        key: 'actor',
        header: 'Actor',
        render: (row) => (
          <div>
            <p className="text-xs font-semibold text-slate-900">{row.actorName}</p>
            {row.actorId && (
              <p className="font-mono text-[11px] text-slate-400">{row.actorId}</p>
            )}
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        render: (row) => (
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold capitalize text-slate-700">
            {row.actorRole}
          </span>
        ),
      },
      {
        key: 'action',
        header: 'Action',
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
              {row.action}
            </span>
            {isHighRiskAuditEvent(row) && (
              <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                High-risk
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'target',
        header: 'Target',
        render: (row) => (
          <div className="space-y-0.5 font-mono text-[11px]">
            <p className="font-semibold text-slate-800">
              {row.targetType}: {row.targetId}
            </p>
            {row.assetId && <p className="text-slate-500">asset: {row.assetId}</p>}
          </div>
        ),
      },
      {
        key: 'outcome',
        header: 'Outcome',
        render: (row) => {
          const badge = mapOutcomeToBadge(row.outcome);
          return <StatusBadge status={badge.status} label={badge.label} />;
        },
      },
      {
        key: 'details',
        header: 'Details',
        align: 'right',
        render: (row) => (
          <SecondaryButton
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setSelectedEvent(row)}
          >
            Inspect
          </SecondaryButton>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <SecondaryButton
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(backPath)}
          >
            {backLabel}
          </SecondaryButton>
        }
      />

      {/* Summary Cards */}
      <section
        aria-label="Audit summary metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total Events"
          value={summary.totalEvents}
          sublabel="All recorded security & access logs"
          tone="cyan"
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Successful Actions"
          value={summary.successfulActions}
          sublabel="Completed requests, approvals & grants"
          tone="green"
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Refused Actions"
          value={summary.refusedActions}
          sublabel="Policy blocks & unauthorized attempts"
          tone="red"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Recent Activity"
          value={summary.recentActivity}
          sublabel="Events recorded in last 24 hours"
          tone="amber"
          icon={<Activity className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Subtle Audit Storage Notice */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-card"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-800">Audit Storage Notice:</span> Events shown
          below are demo records stored in browser{' '}
          <span className="font-mono">localStorage</span> via{' '}
          <span className="font-mono">mockAuditService</span>, not tamper-proof production
          storage.
        </p>
      </div>

      {/* Filters Toolbar */}
      <section aria-label="Filter audit logs" className="gk-card p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <Input
              label="Search audit events"
              placeholder="Event ID, actor, request/grant ID, asset ID..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Category"
              options={CATEGORY_OPTIONS}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Actor Role"
              options={ROLE_OPTIONS}
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Outcome"
              options={OUTCOME_OPTIONS}
              value={outcomeFilter}
              onChange={(event) => setOutcomeFilter(event.target.value as OutcomeFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Date Range"
              options={DATE_RANGE_OPTIONS}
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as DateRangeFilter)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {dateRange === 'custom' && (
            <>
              <div className="md:col-span-3">
                <DateTimeInput
                  label="From Date"
                  mode="date"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </div>
              <div className="md:col-span-3">
                <DateTimeInput
                  label="To Date"
                  mode="date"
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </div>
            </>
          )}
          <div className="md:col-span-3">
            <Select
              label="Sort Order"
              options={SORT_OPTIONS}
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <p className="font-medium text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filteredEvents.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{allEvents.length}</span> recorded events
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

      {/* Events List */}
      {allEvents.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="No audit events recorded yet"
          description="Actions such as demo logins, request submissions, approvals, rejections, revocations, and admin changes will appear here as they occur."
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="No audit events match your filters"
          description="Adjust or clear your search query, category, role, outcome, or date range."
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
          <div className="hidden xl:block">
            <DataTable
              columns={columns}
              data={filteredEvents}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 xl:hidden">
            {filteredEvents.map((entry) => {
              const badge = mapOutcomeToBadge(entry.outcome);
              const highRisk = isHighRiskAuditEvent(entry);
              return (
                <article
                  key={entry.id}
                  className={cn(
                    'gk-card p-4 space-y-2.5',
                    highRisk && 'border-amber-200/90',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-mono text-xs font-bold text-slate-900">{entry.id}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {formatDateTime(entry.timestamp)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {highRisk && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                          High-risk
                        </span>
                      )}
                      <StatusBadge status={badge.status} label={badge.label} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                      {entry.action}
                    </span>
                    <span className="text-slate-700">
                      by <strong>{entry.actorName}</strong> ({entry.actorRole})
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {entry.reason ?? entry.summary}
                  </p>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                    <span className="font-mono text-slate-500">
                      {entry.targetType}: {entry.targetId}
                      {entry.assetId ? ` · ${entry.assetId}` : ''}
                    </span>
                    <SecondaryButton
                      size="sm"
                      variant="ghost"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedEvent(entry)}
                    >
                      Inspect
                    </SecondaryButton>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Event Detail Modal */}
      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent ? `Audit Event ${selectedEvent.id}` : 'Audit Event'}
        description={selectedEvent ? formatDateTime(selectedEvent.timestamp) : undefined}
        size="md"
        footer={<SecondaryButton onClick={() => setSelectedEvent(null)}>Close</SecondaryButton>}
      >
        {selectedEvent && (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Event ID</dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-900">{selectedEvent.id}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Outcome</dt>
                <dd className="mt-1">
                  <StatusBadge
                    status={mapOutcomeToBadge(selectedEvent.outcome).status}
                    label={mapOutcomeToBadge(selectedEvent.outcome).label}
                  />
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Actor</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {selectedEvent.actorName} ({selectedEvent.actorRole})
                </dd>
                {selectedEvent.actorId && (
                  <dd className="font-mono text-[11px] text-slate-500">{selectedEvent.actorId}</dd>
                )}
              </div>
              <div>
                <dt className="font-medium text-slate-500">Action</dt>
                <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                  {selectedEvent.action}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Target</dt>
                <dd className="mt-0.5 font-mono text-slate-800">
                  {selectedEvent.targetType} · {selectedEvent.targetId}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Asset ID</dt>
                <dd className="mt-0.5 font-mono text-slate-800">
                  {selectedEvent.assetId ?? 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Severity</dt>
                <dd className="mt-0.5 font-mono capitalize text-slate-800">
                  {selectedEvent.severity}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Timestamp</dt>
                <dd className="mt-0.5 font-mono text-slate-800">
                  {formatDateTime(selectedEvent.timestamp)}
                </dd>
              </div>
            </dl>

            <div className="space-y-1">
              <p className="font-semibold uppercase tracking-wider text-slate-500">Summary</p>
              <p className="rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                {selectedEvent.summary}
              </p>
            </div>

            {selectedEvent.reason && (
              <div className="space-y-1">
                <p className="font-semibold uppercase tracking-wider text-slate-500">
                  Recorded Reason / Details
                </p>
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                  {selectedEvent.reason}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
