import { Clock3, FileText, History, ShieldCheck } from 'lucide-react';
import type { VendorDashboardStats } from '../../services';
import { StatCard } from '../dashboard';

export interface VendorStatisticsProps {
  stats: VendorDashboardStats;
}

export function VendorStatistics({ stats }: VendorStatisticsProps) {
  return (
    <section
      aria-label="Vendor access statistics"
      className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4"
    >
      <StatCard
        label="Total Requests"
        value={stats.totalRequests}
        sublabel="All requests submitted by your account"
        tone="cyan"
        className="h-full"
        icon={<FileText className="h-5 w-5" aria-hidden="true" />}
      />
      <StatCard
        label="Pending Approvals"
        value={stats.pendingRequests}
        sublabel={
          stats.waitingSecondApproval > 0
            ? `${stats.waitingSecondApproval} awaiting 2nd supervisor`
            : 'Awaiting shift supervisor review'
        }
        tone="amber"
        className="h-full"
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
        className="h-full"
        icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
      />
      <StatCard
        label="Expired Grants"
        value={stats.expiredGrants}
        sublabel="Completed or elapsed access windows"
        tone="default"
        className="h-full"
        icon={<History className="h-5 w-5" aria-hidden="true" />}
      />
    </section>
  );
}
