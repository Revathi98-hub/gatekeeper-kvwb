import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Clock3,
  FileText,
  History,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { PrimaryButton } from '../../components/common';
import { StatCard } from '../../components/dashboard';
import {
  CurrentAccessSection,
  PlantAssetsSection,
  QuickActionsSection,
  RecentRequestsSection,
} from '../../components/vendor';
import { useAuth, useBackendSync, useNow } from '../../hooks';
import {
  getVendorAccessRequests,
  getVendorDashboardStats,
  getVendorGrants,
} from '../../services';
import { ROUTES, getTimeBasedGreeting } from '../../utils';

export function VendorDashboardPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const nowMs = useNow(15000);
  const syncVersion = useBackendSync();

  const vendorId = currentUser?.id ?? '';

  const requests = useMemo(() => {
    void syncVersion;
    return getVendorAccessRequests(vendorId);
  }, [vendorId, syncVersion]);
  const grants = useMemo(() => {
    void syncVersion;
    return getVendorGrants(vendorId, nowMs);
  }, [vendorId, nowMs, syncVersion]);
  const stats = useMemo(
    () => getVendorDashboardStats(requests, grants),
    [requests, grants],
  );

  const greeting = getTimeBasedGreeting(new Date(nowMs));

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section className="gk-card border-l-4 border-l-sky-600 px-6 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
              <span className="truncate">{currentUser?.organization ?? 'Vendor Organization'}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {greeting}, {currentUser?.name ?? 'Vendor'}
            </h1>
            <p className="max-w-2xl text-sm text-slate-600">
              Manage your temporary access requests and monitor your plant access.
            </p>
          </div>

          <div className="shrink-0">
            <PrimaryButton
              size="lg"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            >
              Request New Access
            </PrimaryButton>
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <section aria-label="Vendor access statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Requests"
          value={stats.totalRequests}
          sublabel="All requests submitted by your account"
          tone="cyan"
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          sublabel={
            stats.waitingSecondApproval > 0
              ? `${stats.waitingSecondApproval} awaiting 2nd supervisor`
              : 'Awaiting shift supervisor review'
          }
          tone="amber"
          icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Active Grants"
          value={stats.activeGrants}
          sublabel={
            stats.scheduledGrants > 0
              ? `${stats.scheduledGrants} scheduled upcoming`
              : 'Authorized live access windows'
          }
          tone="green"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label="Expired Grants"
          value={stats.expiredGrants}
          sublabel="Completed or elapsed access windows"
          tone="default"
          icon={<History className="h-5 w-5" aria-hidden="true" />}
        />
      </section>

      {/* Current Access Overview */}
      <CurrentAccessSection grants={grants} />

      {/* Recent Access Requests */}
      <RecentRequestsSection requests={requests} />

      {/* Plant Assets & Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <PlantAssetsSection />
        </div>
        <div className="lg:col-span-4">
          <QuickActionsSection />
        </div>
      </div>
    </div>
  );
}
