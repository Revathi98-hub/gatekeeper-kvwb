import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Info,
  Radar,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  SecondaryButton,
} from '../common';
import { DataTable, StatCard, type DataTableColumn } from '../dashboard';
import { Input, Select } from '../forms';
import {
  AlertInvestigationModal,
  AlertStatusBadge,
  SecurityInsightsSection,
  SecurityRiskBadge,
} from '../security';
import { useBackendSync } from '../../hooks';
import {
  computeSecurityInsights,
  evaluateSecurityAlerts,
  getMockAssetById,
} from '../../services';
import type {
  BreadcrumbItem,
  SecurityAlert,
  SecurityAlertStatus,
  SecurityRiskCategory,
  SelectOption,
} from '../../types';
import { cn, formatDateTime } from '../../utils';

export interface SecurityIntelligenceViewProps {
  eyebrow: string;
  breadcrumbs: readonly BreadcrumbItem[];
  backLabel: string;
  backPath: string;
}

type CategoryFilter = 'all' | SecurityRiskCategory;
type StatusFilter = 'all' | SecurityAlertStatus;
type SortOption = 'highest_risk' | 'newest' | 'lowest_risk';

const RISK_CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Risk Categories' },
  { value: 'high', label: 'High (70–100)' },
  { value: 'medium', label: 'Medium (30–69)' },
  { value: 'low', label: 'Low (0–29)' },
];

const ALERT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'highest_risk', label: 'Highest Risk Score' },
  { value: 'newest', label: 'Newest Detected' },
  { value: 'lowest_risk', label: 'Lowest Risk Score' },
];

export function SecurityIntelligenceView({
  eyebrow,
  breadcrumbs,
  backLabel,
  backPath,
}: SecurityIntelligenceViewProps) {
  const navigate = useNavigate();
  const syncVersion = useBackendSync();

  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('highest_risk');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

  const allAlerts = useMemo(() => {
    void refreshKey;
    void syncVersion;
    return evaluateSecurityAlerts();
  }, [refreshKey, syncVersion]);

  const insights = useMemo(() => computeSecurityInsights(allAlerts), [allAlerts]);

  const summary = useMemo(
    () => ({
      total: allAlerts.length,
      high: allAlerts.filter((a) => a.riskCategory === 'high').length,
      medium: allAlerts.filter((a) => a.riskCategory === 'medium').length,
      investigating: allAlerts.filter((a) => a.status === 'investigating').length,
      resolved: allAlerts.filter((a) => a.status === 'resolved').length,
    }),
    [allAlerts],
  );

  const selectedAlert = useMemo(
    () => allAlerts.find((a) => a.id === selectedAlertId) ?? null,
    [allAlerts, selectedAlertId],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    riskFilter !== 'all' ||
    statusFilter !== 'all' ||
    sortBy !== 'highest_risk';

  const handleClearFilters = () => {
    setSearchQuery('');
    setRiskFilter('all');
    setStatusFilter('all');
    setSortBy('highest_risk');
  };

  const filteredAlerts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = allAlerts.filter((alert) => {
      if (riskFilter !== 'all' && alert.riskCategory !== riskFilter) return false;
      if (statusFilter !== 'all' && alert.status !== statusFilter) return false;

      if (query) {
        const assetCodes = alert.relatedAssetIds
          .map((id) => getMockAssetById(id)?.code ?? id)
          .join(' ')
          .toLowerCase();
        const matches =
          alert.id.toLowerCase().includes(query) ||
          alert.vendorName.toLowerCase().includes(query) ||
          alert.vendorOrganization.toLowerCase().includes(query) ||
          alert.alertType.toLowerCase().includes(query) ||
          alert.summary.toLowerCase().includes(query) ||
          assetCodes.includes(query);
        if (!matches) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') {
        return Date.parse(b.detectedAt) - Date.parse(a.detectedAt);
      }
      if (sortBy === 'lowest_risk') {
        return a.riskScore - b.riskScore;
      }
      if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
      return Date.parse(b.detectedAt) - Date.parse(a.detectedAt);
    });
  }, [allAlerts, riskFilter, searchQuery, sortBy, statusFilter]);

  const columns = useMemo<DataTableColumn<SecurityAlert>[]>(
    () => [
      {
        key: 'id',
        header: 'Alert ID',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'vendor',
        header: 'Vendor',
        render: (row) => (
          <div>
            <p className="text-xs font-semibold text-slate-900">{row.vendorName}</p>
            <p className="text-[11px] text-slate-500">{row.vendorOrganization}</p>
          </div>
        ),
      },
      {
        key: 'asset',
        header: 'Related Asset',
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            {row.relatedAssetIds.map((assetId) => {
              const asset = getMockAssetById(assetId);
              return (
                <span
                  key={assetId}
                  className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-300"
                >
                  {asset?.code ?? assetId}
                </span>
              );
            })}
          </div>
        ),
      },
      {
        key: 'type',
        header: 'Alert Type',
        render: (row) => (
          <span className="text-xs font-medium text-slate-800">{row.alertType}</span>
        ),
      },
      {
        key: 'score',
        header: 'Risk Score',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-slate-900">
            {row.riskScore} / 100
          </span>
        ),
      },
      {
        key: 'category',
        header: 'Risk Category',
        render: (row) => <SecurityRiskBadge category={row.riskCategory} />,
      },
      {
        key: 'detectedAt',
        header: 'Detection Time',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">
            {formatDateTime(row.detectedAt)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Investigation Status',
        render: (row) => <AlertStatusBadge status={row.status} />,
      },
      {
        key: 'action',
        header: 'Action',
        align: 'right',
        render: (row) => (
          <SecondaryButton
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setSelectedAlertId(row.id)}
          >
            View Details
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
        title="Security Intelligence"
        description="Rule-based anomaly detection and risk scoring across vendor access requests, grants, and audit events."
        breadcrumbs={breadcrumbs}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700">
              <Radar className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              Rule-Based Detection (0–100)
            </span>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(backPath)}
            >
              {backLabel}
            </SecondaryButton>
          </>
        }
      />

      {/* Five Overview Cards */}
      <section
        aria-label="Security intelligence summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Total Security Alerts"
          value={summary.total}
          sublabel="Detected by rule engine"
          tone="cyan"
          icon={<Radar className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="High-Risk Alerts"
          value={summary.high}
          sublabel="Risk score 70–100"
          tone="red"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Medium-Risk Alerts"
          value={summary.medium}
          sublabel="Risk score 30–69"
          tone="amber"
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Under Investigation"
          value={summary.investigating}
          sublabel="Active supervisor reviews"
          tone="cyan"
          icon={<Eye className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Resolved Alerts"
          value={summary.resolved}
          sublabel="Closed with explanation"
          tone="green"
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Transparent Rule-Based Detection Notice */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-card"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-800">Transparent Rule Engine:</span> Alerts are
          computed deterministically from actual mock requests, grants, and audit records (no ML/AI
          black box). Off-hours timing (outside 06:00–20:00) is informational and not classified as
          malicious by default.
        </p>
      </div>

      {/* Filters Toolbar */}
      <section aria-label="Filter security alerts" className="gk-card p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              label="Search alerts"
              placeholder="Alert ID, vendor, asset code, alert type..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Risk Category"
              options={RISK_CATEGORY_OPTIONS}
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as CategoryFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Status"
              options={ALERT_STATUS_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Sort By"
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <p className="font-medium text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filteredAlerts.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{allAlerts.length}</span> alerts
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

      {/* Security Alerts Table / Mobile Cards */}
      {allAlerts.length === 0 ? (
        <EmptyState
          icon={<Radar className="h-5 w-5" aria-hidden="true" />}
          title="No suspicious patterns detected"
          description="Insufficient anomalous activity in current requests, grants, and audit logs to trigger any security rules."
        />
      ) : filteredAlerts.length === 0 ? (
        <EmptyState
          icon={<Radar className="h-5 w-5" aria-hidden="true" />}
          title="No alerts match your filters"
          description="Adjust or clear your search query, risk category, or investigation status."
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
              data={filteredAlerts}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 xl:hidden">
            {filteredAlerts.map((alert) => (
              <article
                key={alert.id}
                className={cn(
                  'gk-card p-4 space-y-3',
                  alert.riskCategory === 'high'
                    ? 'border-red-200'
                    : alert.riskCategory === 'medium'
                      ? 'border-amber-200'
                      : undefined,
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-slate-900">{alert.id}</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">{alert.alertType}</p>
                    <p className="text-xs text-slate-600">
                      {alert.vendorName} · {alert.vendorOrganization}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SecurityRiskBadge category={alert.riskCategory} score={alert.riskScore} />
                    <AlertStatusBadge status={alert.status} />
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{alert.summary}</p>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatDateTime(alert.detectedAt)}
                  </span>
                  <SecondaryButton
                    size="sm"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedAlertId(alert.id)}
                  >
                    View Details
                  </SecondaryButton>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Risk Insights */}
      <SecurityInsightsSection
        insights={insights}
        onSelectAlert={(alert) => setSelectedAlertId(alert.id)}
      />

      {/* Investigation Modal */}
      <AlertInvestigationModal
        alert={selectedAlert}
        onClose={() => setSelectedAlertId(null)}
        onActionComplete={() => setRefreshKey((prev) => prev + 1)}
      />
    </div>
  );
}
