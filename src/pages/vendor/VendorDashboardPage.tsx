import { useEffect, useMemo, useRef } from 'react';
import {
  CurrentAccessSection,
  PlantAssetsSection,
  QuickActionsSection,
  RecentRequestsSection,
  VendorActivityTimeline,
  VendorStatistics,
  VendorWelcomeBanner,
} from '../../components/vendor';
import { useAuth, useBackendSync, useNow } from '../../hooks';
import {
  getAuditLogEntries,
  getVendorAccessRequests,
  getVendorDashboardStats,
  getVendorGrants,
  recordGrantLifecycleEvent,
} from '../../services';
import type { GrantStatus } from '../../types';

export function VendorDashboardPage() {
  const { currentUser } = useAuth();
  const nowMs = useNow(1000);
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

  const auditLogs = useMemo(() => {
    void syncVersion;
    return getAuditLogEntries();
  }, [syncVersion]);

  const stats = useMemo(
    () => getVendorDashboardStats(requests, grants),
    [requests, grants],
  );

  // Automatically record grant_expired audit events when an active grant elapses in real time.
  const previousStatusesRef = useRef<Map<string, GrantStatus>>(new Map());
  useEffect(() => {
    if (!currentUser) return;
    const prevMap = previousStatusesRef.current;
    for (const grant of grants) {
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
  }, [grants, currentUser]);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <VendorWelcomeBanner vendor={currentUser} nowMs={nowMs} />

      {/* Four Responsive Statistics Cards */}
      <VendorStatistics stats={stats} />

      {/* Primary Highlight: Your Active Access Command Center */}
      <CurrentAccessSection grants={grants} nowMs={nowMs} />

      {/* Recent Access Requests */}
      <RecentRequestsSection requests={requests} />

      {/* Governed Plant Assets + Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <PlantAssetsSection />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <QuickActionsSection />
          <VendorActivityTimeline
            vendorId={vendorId}
            requests={requests}
            grants={grants}
            auditLogs={auditLogs}
            nowMs={nowMs}
          />
        </div>
      </div>
    </div>
  );
}
