import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PageHeader, PrimaryButton } from '../../components/common';
import { StatCard } from '../../components/dashboard';
import {
  ActivePlantAccessSection,
  HighRiskMonitoringSection,
  RecentApprovalActivitySection,
  RequiresAttentionSection,
  SupervisorQuickActions,
} from '../../components/supervisor';
import { useAuth, useBackendSync, useNow } from '../../hooks';
import {
  getAllActivePlantGrants,
  getHighRiskRequests,
  getRecentApprovalActivity,
  getSupervisorDashboardStats,
  getSupervisorEligibleRequests,
} from '../../services';
import {
  ROUTES,
  formatLocalDateTimeWithDay,
  getRoleLabel,
  getTimeBasedGreeting,
} from '../../utils';

export function SupervisorDashboardPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const nowMs = useNow(1000);
  const syncVersion = useBackendSync();

  const supervisorId = currentUser?.id ?? '';

  const stats = useMemo(() => {
    void syncVersion;
    return getSupervisorDashboardStats(supervisorId, nowMs);
  }, [supervisorId, nowMs, syncVersion]);
  const eligibleRequests = useMemo(() => {
    void syncVersion;
    return getSupervisorEligibleRequests(supervisorId);
  }, [supervisorId, syncVersion]);
  const highRiskRequests = useMemo(() => {
    void syncVersion;
    return getHighRiskRequests();
  }, [syncVersion]);
  const recentActivity = useMemo(() => {
    void syncVersion;
    return getRecentApprovalActivity(8);
  }, [syncVersion]);
  const activeGrants = useMemo(() => {
    void syncVersion;
    return getAllActivePlantGrants(nowMs);
  }, [nowMs, syncVersion]);

  const greeting = getTimeBasedGreeting(new Date(nowMs));
  const localClockLabel = formatLocalDateTimeWithDay(new Date(nowMs));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Supervisor Portal"
        title="Supervisor Overview"
        description="Monitor plant access requests, review approval activity and maintain controlled access to operational assets."
        actions={
          <PrimaryButton
            size="sm"
            leftIcon={<ClipboardCheck className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.SUPERVISOR.APPROVALS)}
          >
            Open Approval Queue
          </PrimaryButton>
        }
      />

      {/* Personalized Shift Welcome Card */}
      <section className="gk-card border-l-4 border-l-sky-600 px-6 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <UserCheck className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                {currentUser ? getRoleLabel(currentUser.role) : 'Supervisor'}
              </span>
              {currentUser?.shift && (
                <span className="inline-flex items-center rounded-md border border-cyan-200 bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-800">
                  {currentUser.shift}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {greeting}, {currentUser?.name ?? 'Supervisor'}
            </h2>
            <p className="text-xs text-slate-600">
              {currentUser?.jobTitle ?? 'Kestrel Valley Water Board · Operations Supervision'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left sm:text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Current Local Time
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
              {localClockLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Five Dynamic Supervisor Statistic Cards */}
      <section
        aria-label="Supervisor statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          sublabel="Total requests awaiting action"
          tone="amber"
          icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting My Review"
          value={stats.awaitingMyReview}
          sublabel={`Eligible for ${currentUser?.name ?? 'you'} to review`}
          tone="cyan"
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Waiting for 2nd Approval"
          value={stats.waitingSecondApproval}
          sublabel="High-risk requests at 1 of 2"
          tone="amber"
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Approved Today"
          value={stats.approvedToday}
          sublabel="Fully approved on current date"
          tone="green"
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Active Grants"
          value={stats.activeGrants}
          sublabel="Currently open access windows"
          tone="green"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Approval Attention Section */}
      <RequiresAttentionSection
        requests={eligibleRequests}
        supervisorName={currentUser?.name ?? 'Supervisor'}
      />

      {/* High-Risk Asset Monitoring */}
      <HighRiskMonitoringSection requests={highRiskRequests} />

      {/* Recent Approval Activity & Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RecentApprovalActivitySection events={recentActivity} />
        </div>
        <div className="lg:col-span-4">
          <SupervisorQuickActions />
        </div>
      </div>

      {/* Currently Active Plant Access */}
      <ActivePlantAccessSection grants={activeGrants} />
    </div>
  );
}
