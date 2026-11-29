import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  Cpu,
  History,
  KeyRound,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  StatusBadge,
} from '../../components/common';
import { StatCard } from '../../components/dashboard';
import { HighRiskMonitoringSection } from '../../components/supervisor';
import { useBackendSync, useNow } from '../../hooks';
import {
  getAllPlantGrants,
  getAllSupervisorRequests,
  getAuditLogEntries,
  getHighRiskRequests,
  getVendorGrantSummary,
  getVendorRequestsSummary,
  listMockAssets,
  listMockUsers,
} from '../../services';
import { ROUTES, formatDateTime, isRequestPending } from '../../utils';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const nowMs = useNow(1000);
  const syncVersion = useBackendSync();

  const users = useMemo(() => {
    void syncVersion;
    return listMockUsers();
  }, [syncVersion]);
  const assets = useMemo(() => {
    void syncVersion;
    return listMockAssets();
  }, [syncVersion]);
  const requests = useMemo(() => {
    void syncVersion;
    return getAllSupervisorRequests();
  }, [syncVersion]);
  const grants = useMemo(() => {
    void syncVersion;
    return getAllPlantGrants(nowMs);
  }, [nowMs, syncVersion]);
  const highRiskRequests = useMemo(() => {
    void syncVersion;
    return getHighRiskRequests();
  }, [syncVersion]);
  const recentAuditEvents = useMemo(() => {
    void syncVersion;
    return getAuditLogEntries().slice(0, 6);
  }, [syncVersion]);

  const requestSummary = useMemo(() => getVendorRequestsSummary(requests), [requests]);
  const grantSummary = useMemo(() => getVendorGrantSummary(grants), [grants]);

  const totalVendors = useMemo(
    () => users.filter((u) => u.role === 'vendor').length,
    [users],
  );
  const totalSupervisors = useMemo(
    () => users.filter((u) => u.role === 'supervisor').length,
    [users],
  );
  const pendingTotal = useMemo(
    () => requests.filter((r) => isRequestPending(r.status)).length,
    [requests],
  );

  const quickActions = [
    {
      title: 'User Management',
      description: 'Inspect vendor, supervisor, and admin accounts.',
      icon: Users,
      path: ROUTES.ADMIN.USERS,
    },
    {
      title: 'Asset Management',
      description: 'Review PLC/HMI risk policies and operational states.',
      icon: Cpu,
      path: ROUTES.ADMIN.ASSETS,
    },
    {
      title: 'Access Grants',
      description: 'Monitor plant-wide grants and revoke active sessions.',
      icon: KeyRound,
      path: ROUTES.ADMIN.GRANTS,
    },
    {
      title: 'Audit Logs',
      description: 'Inspect authentication, decision, grant, and admin events.',
      icon: ScrollText,
      path: ROUTES.ADMIN.AUDIT,
    },
  ] as const;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Governance Overview"
        description="Plant-wide OT access governance across KVWB users, controllers, time-limited grants, and security audit logs."
      />

      {/* Nine Dynamic Summary Cards */}
      <section
        aria-label="Plant-wide governance statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <StatCard
          label="Total Users"
          value={users.length}
          sublabel="Registered demo identities"
          tone="cyan"
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Total Vendors"
          value={totalVendors}
          sublabel="External contractor accounts"
          tone="cyan"
          icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Total Supervisors"
          value={totalSupervisors}
          sublabel="Day & Night shift supervisors"
          tone="green"
          icon={<UserCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Total Assets"
          value={assets.length}
          sublabel="Governed PLCs and HMI terminals"
          tone="default"
          icon={<Cpu className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Pending Access Requests"
          value={pendingTotal}
          sublabel="Requests awaiting supervisor action"
          tone="amber"
          icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Waiting for 2nd Approval"
          value={requestSummary.waitingSecondApproval}
          sublabel="High-risk requests at 1 of 2"
          tone="amber"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Active Grants"
          value={grantSummary.active}
          sublabel="Currently open maintenance windows"
          tone="green"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Expired Grants"
          value={grantSummary.expired}
          sublabel="Elapsed access windows"
          tone="default"
          icon={<History className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Revoked Grants"
          value={grantSummary.revoked}
          sublabel="Terminated early by operations"
          tone="red"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Plant Access Overview & Request Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="plant-access-overview" className="gk-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="plant-access-overview" className="text-base font-semibold text-slate-900">
                Plant Access Overview
              </h2>
              <p className="text-xs text-slate-500">
                Distribution of issued vendor grants across lifecycle states.
              </p>
            </div>
            <Link
              to={ROUTES.ADMIN.GRANTS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Manage Grants</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
              <dt className="font-medium text-emerald-800">Active</dt>
              <dd className="mt-1 text-xl font-bold text-emerald-900">{grantSummary.active}</dd>
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3">
              <dt className="font-medium text-sky-800">Scheduled</dt>
              <dd className="mt-1 text-xl font-bold text-sky-900">{grantSummary.scheduled}</dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <dt className="font-medium text-slate-600">Expired</dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">{grantSummary.expired}</dd>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/60 p-3">
              <dt className="font-medium text-red-800">Revoked</dt>
              <dd className="mt-1 text-xl font-bold text-red-900">{grantSummary.revoked}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="request-overview" className="gk-card p-5 space-y-4">
          <div>
            <h2 id="request-overview" className="text-base font-semibold text-slate-900">
              Request Overview
            </h2>
            <p className="text-xs text-slate-500">
              Plant-wide access request counts across all submission statuses.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
              <dt className="font-medium text-amber-800">Pending</dt>
              <dd className="mt-1 text-xl font-bold text-amber-900">{requestSummary.pending}</dd>
            </div>
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
              <dt className="font-medium text-amber-900">2nd Approval</dt>
              <dd className="mt-1 text-xl font-bold text-amber-950">
                {requestSummary.waitingSecondApproval}
              </dd>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
              <dt className="font-medium text-emerald-800">Approved</dt>
              <dd className="mt-1 text-xl font-bold text-emerald-900">{requestSummary.approved}</dd>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/60 p-3">
              <dt className="font-medium text-red-800">Rejected</dt>
              <dd className="mt-1 text-xl font-bold text-red-900">{requestSummary.rejected}</dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <dt className="font-medium text-slate-600">Cancelled</dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">
                {requestSummary.cancelled}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* High-Risk Asset Monitoring */}
      <HighRiskMonitoringSection requests={highRiskRequests} />

      {/* Recent Security Activity & Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="recent-security-activity"
          className="gk-card p-5 space-y-4 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="recent-security-activity"
                className="text-base font-semibold text-slate-900"
              >
                Recent Security Activity
              </h2>
              <p className="text-xs text-slate-500">
                Latest recorded events from the centralized GateKeeper audit service.
              </p>
            </div>
            <Link
              to={ROUTES.ADMIN.AUDIT}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>View Audit Logs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentAuditEvents.length === 0 ? (
            <EmptyState
              icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
              title="No security events recorded yet"
              description="Authentication, request, decision, grant, and admin actions will appear here as they occur."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentAuditEvents.map((event) => (
                <li key={event.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{event.action}</span>
                      <span className="text-slate-600">
                        by <strong className="text-slate-800">{event.actorName}</strong>
                      </span>
                    </div>
                    <StatusBadge
                      status={
                        event.outcome === 'refused'
                          ? 'revoked'
                          : event.outcome === 'attempted'
                            ? 'scheduled'
                            : 'approved'
                      }
                      label={
                        event.outcome === 'refused'
                          ? 'Refused'
                          : event.outcome === 'attempted'
                            ? 'Attempted'
                            : 'Success'
                      }
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      Target: <span className="font-mono">{event.targetType}:{event.targetId}</span>
                      {event.assetId ? ` · Asset: ${event.assetId}` : ''}
                    </span>
                    <span className="font-mono">{formatDateTime(event.timestamp)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="admin-quick-actions"
          className="gk-card p-5 space-y-4 lg:col-span-4"
        >
          <div>
            <h2 id="admin-quick-actions" className="text-base font-semibold text-slate-900">
              Quick Actions
            </h2>
            <p className="text-xs text-slate-500">Direct administration shortcuts.</p>
          </div>

          <div className="space-y-2.5">
            {quickActions.map(({ title, description, icon: Icon, path }) => (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-cyan-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{description}</p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
