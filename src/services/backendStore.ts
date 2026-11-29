import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AccessGrant,
  AccessRequest,
  AuditLogEntry,
  IndustrialAsset,
  RequestApprovalRecord,
  SecurityAlertStatus,
  User,
} from '../types';

export interface StoredAlertState {
  status: SecurityAlertStatus;
  investigatedBy?: string;
  investigatedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;
  dismissedBy?: string;
  dismissedAt?: string;
  dismissalNote?: string;
}

export interface BackendSnapshot {
  version: number;
  demoIdentities: User[];
  users: User[];
  assets: IndustrialAsset[];
  requests: AccessRequest[];
  grants: AccessGrant[];
  auditLogs: AuditLogEntry[];
  alertStates: Record<string, StoredAlertState>;
  isHydrated: boolean;
  isHydrating: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
}

interface ProfileRow {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  organization: string;
  shift: User['shift'] | null;
  job_title: string;
  status: User['status'];
}

interface AssetRow {
  id: string;
  code: string;
  name: string;
  subsystem: string;
  zone: string;
  risk_level: IndustrialAsset['riskLevel'];
  protocol: string;
  requires_supervisor_note: boolean;
  max_grant_hours: number;
  status: IndustrialAsset['status'];
  description: string;
}

interface AccessRequestRow {
  id: string;
  vendor_id: string;
  vendor_name: string;
  vendor_organization: string;
  asset_id: string;
  purpose: string;
  requested_start: string;
  requested_end: string;
  duration_minutes: number | null;
  required_approvals: 1 | 2;
  approvals: RequestApprovalRecord[] | null;
  status: AccessRequest['status'];
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  cancelled_at: string | null;
  created_at: string;
}

interface AccessGrantRow {
  id: string;
  request_id: string;
  vendor_id: string;
  vendor_name: string;
  vendor_organization: string;
  asset_id: string;
  approved_by: string[] | null;
  created_at: string;
  starts_at: string;
  expires_at: string;
  is_revoked: boolean;
  revoked_by: string | null;
  revoked_at: string | null;
  revocation_reason: string | null;
}

interface AuditLogRow {
  id: string;
  timestamp: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: AuditLogEntry['actorRole'];
  action: string;
  outcome: AuditLogEntry['outcome'] | null;
  target_type: AuditLogEntry['targetType'];
  target_id: string;
  asset_id: string | null;
  severity: AuditLogEntry['severity'];
  summary: string;
  reason: string | null;
}

interface SecurityAlertStateRow {
  alert_id: string;
  status: SecurityAlertStatus;
  investigated_by: string | null;
  investigated_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_note: string | null;
  dismissed_by: string | null;
  dismissed_at: string | null;
  dismissal_note: string | null;
}

export function mapProfileRow(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    organization: row.organization,
    ...(row.shift ? { shift: row.shift } : {}),
    jobTitle: row.job_title,
    status: row.status,
  };
}

export function mapAssetRow(row: AssetRow): IndustrialAsset {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    subsystem: row.subsystem,
    zone: row.zone,
    riskLevel: row.risk_level,
    protocol: row.protocol,
    requiresSupervisorNote: row.requires_supervisor_note,
    maxGrantHours: row.max_grant_hours,
    status: row.status,
    description: row.description,
  };
}

export function mapAccessRequestRow(row: AccessRequestRow): AccessRequest {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name,
    vendorOrganization: row.vendor_organization,
    assetId: row.asset_id,
    purpose: row.purpose,
    requestedStart: row.requested_start,
    requestedEnd: row.requested_end,
    ...(row.duration_minutes !== null ? { durationMinutes: row.duration_minutes } : {}),
    requiredApprovals: row.required_approvals,
    approvals: Array.isArray(row.approvals) ? row.approvals : [],
    status: row.status,
    ...(row.rejected_by ? { rejectedBy: row.rejected_by } : {}),
    ...(row.rejected_at ? { rejectedAt: row.rejected_at } : {}),
    ...(row.rejection_reason ? { rejectionReason: row.rejection_reason } : {}),
    ...(row.cancelled_at ? { cancelledAt: row.cancelled_at } : {}),
    createdAt: row.created_at,
  };
}

export function mapAccessGrantRow(row: AccessGrantRow): AccessGrant {
  return {
    id: row.id,
    requestId: row.request_id,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name,
    vendorOrganization: row.vendor_organization,
    assetId: row.asset_id,
    approvedBy: Array.isArray(row.approved_by) ? row.approved_by : [],
    createdAt: row.created_at,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    ...(row.is_revoked ? { isRevoked: true } : {}),
    ...(row.revoked_by ? { revokedBy: row.revoked_by } : {}),
    ...(row.revoked_at ? { revokedAt: row.revoked_at } : {}),
    ...(row.revocation_reason ? { revocationReason: row.revocation_reason } : {}),
  };
}

export function mapAuditLogRow(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    ...(row.actor_id ? { actorId: row.actor_id } : {}),
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    ...(row.outcome ? { outcome: row.outcome } : {}),
    targetType: row.target_type,
    targetId: row.target_id,
    ...(row.asset_id ? { assetId: row.asset_id } : {}),
    severity: row.severity,
    summary: row.summary,
    ...(row.reason ? { reason: row.reason } : {}),
  };
}

let snapshot: BackendSnapshot = {
  version: 0,
  demoIdentities: [],
  users: [],
  assets: [],
  requests: [],
  grants: [],
  auditLogs: [],
  alertStates: {},
  isHydrated: false,
  isHydrating: false,
  lastSyncedAt: null,
  syncError: null,
};

const listeners = new Set<() => void>();
let realtimeChannel: RealtimeChannel | null = null;
let realtimeRefreshTimer: number | null = null;
let inflightHydration: Promise<void> | null = null;

function emitChange(): void {
  snapshot = { ...snapshot, version: snapshot.version + 1 };
  listeners.forEach((listener) => listener());
}

export function subscribeBackendStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBackendSnapshot(): BackendSnapshot {
  return snapshot;
}

export async function hydrateDemoDirectory(): Promise<User[]> {
  try {
    const { data, error } = await supabase.rpc('list_demo_identities');
    if (error || !Array.isArray(data)) {
      return snapshot.demoIdentities;
    }
    const mapped = (data as ProfileRow[]).map(mapProfileRow);
    snapshot = {
      ...snapshot,
      demoIdentities: mapped,
    };
    emitChange();
    return mapped;
  } catch {
    return snapshot.demoIdentities;
  }
}

export async function hydrateAuthenticatedData(
  roleHint?: User['role'],
): Promise<void> {
  if (inflightHydration) {
    return inflightHydration;
  }

  inflightHydration = (async () => {
    snapshot = { ...snapshot, isHydrating: true, syncError: null };
    emitChange();

    try {
      const [profilesRes, assetsRes, requestsRes, grantsRes, auditRes] =
        await Promise.all([
          supabase.from('profiles').select('*').order('id'),
          supabase.from('industrial_assets').select('*').order('code'),
          supabase
            .from('access_requests')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('access_grants')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('audit_logs')
            .select('*')
            .order('timestamp', { ascending: false })
            .limit(500),
        ]);

      const firstError =
        profilesRes.error ||
        assetsRes.error ||
        requestsRes.error ||
        grantsRes.error ||
        auditRes.error;

      if (firstError) {
        snapshot = {
          ...snapshot,
          isHydrating: false,
          syncError: firstError.message,
        };
        emitChange();
        return;
      }

      const users = ((profilesRes.data ?? []) as ProfileRow[]).map(mapProfileRow);
      const assets = ((assetsRes.data ?? []) as AssetRow[]).map(mapAssetRow);
      const requests = ((requestsRes.data ?? []) as AccessRequestRow[]).map(
        mapAccessRequestRow,
      );
      const grants = ((grantsRes.data ?? []) as AccessGrantRow[]).map(
        mapAccessGrantRow,
      );
      const auditLogs = ((auditRes.data ?? []) as AuditLogRow[]).map(mapAuditLogRow);

      let alertStates: Record<string, StoredAlertState> = {};
      if (roleHint === 'supervisor' || roleHint === 'admin') {
        const alertRes = await supabase.from('security_alert_states').select('*');
        if (!alertRes.error && Array.isArray(alertRes.data)) {
          alertStates = {};
          for (const row of alertRes.data as SecurityAlertStateRow[]) {
            alertStates[row.alert_id] = {
              status: row.status,
              ...(row.investigated_by ? { investigatedBy: row.investigated_by } : {}),
              ...(row.investigated_at ? { investigatedAt: row.investigated_at } : {}),
              ...(row.resolved_by ? { resolvedBy: row.resolved_by } : {}),
              ...(row.resolved_at ? { resolvedAt: row.resolved_at } : {}),
              ...(row.resolution_note ? { resolutionNote: row.resolution_note } : {}),
              ...(row.dismissed_by ? { dismissedBy: row.dismissed_by } : {}),
              ...(row.dismissed_at ? { dismissedAt: row.dismissed_at } : {}),
              ...(row.dismissal_note ? { dismissalNote: row.dismissal_note } : {}),
            };
          }
        }
      }

      snapshot = {
        ...snapshot,
        users,
        assets,
        requests,
        grants,
        auditLogs,
        alertStates,
        isHydrated: true,
        isHydrating: false,
        lastSyncedAt: new Date().toISOString(),
        syncError: null,
      };
      emitChange();
    } catch (err) {
      snapshot = {
        ...snapshot,
        isHydrating: false,
        syncError: err instanceof Error ? err.message : 'Failed to sync with Supabase.',
      };
      emitChange();
    } finally {
      inflightHydration = null;
    }
  })();

  return inflightHydration;
}

export function startRealtimeSync(roleHint?: User['role']): void {
  stopRealtimeSync();

  const scheduleRefresh = () => {
    if (realtimeRefreshTimer !== null) {
      window.clearTimeout(realtimeRefreshTimer);
    }
    realtimeRefreshTimer = window.setTimeout(() => {
      realtimeRefreshTimer = null;
      void hydrateAuthenticatedData(roleHint);
    }, 180);
  };

  realtimeChannel = supabase
    .channel('gatekeeper-realtime-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'access_requests' },
      scheduleRefresh,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'access_grants' },
      scheduleRefresh,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'industrial_assets' },
      scheduleRefresh,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'profiles' },
      scheduleRefresh,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'audit_logs' },
      scheduleRefresh,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'security_alert_states' },
      scheduleRefresh,
    )
    .subscribe();
}

export function stopRealtimeSync(): void {
  if (realtimeRefreshTimer !== null) {
    window.clearTimeout(realtimeRefreshTimer);
    realtimeRefreshTimer = null;
  }
  if (realtimeChannel) {
    void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

export function clearAuthenticatedData(): void {
  stopRealtimeSync();
  snapshot = {
    ...snapshot,
    requests: [],
    grants: [],
    auditLogs: [],
    alertStates: {},
    isHydrated: false,
    isHydrating: false,
    syncError: null,
  };
  emitChange();
}

export function appendLocalAuditEntry(entry: AuditLogEntry): void {
  if (snapshot.auditLogs.some((item) => item.id === entry.id)) return;
  snapshot = {
    ...snapshot,
    auditLogs: [entry, ...snapshot.auditLogs],
  };
  emitChange();
}

export function replaceLocalAuditEntry(tempId: string, persisted: AuditLogEntry): void {
  const withoutTemp = snapshot.auditLogs.filter((item) => item.id !== tempId);
  const nextAuditLogs = withoutTemp.some((item) => item.id === persisted.id)
    ? withoutTemp
    : [persisted, ...withoutTemp];
  snapshot = {
    ...snapshot,
    auditLogs: nextAuditLogs,
  };
  emitChange();
}
