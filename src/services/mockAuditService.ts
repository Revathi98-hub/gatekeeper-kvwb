import { supabase } from '../lib/supabase';
import type { AuditLogEntry } from '../types';
import {
  appendLocalAuditEntry,
  getBackendSnapshot,
  mapAuditLogRow,
  replaceLocalAuditEntry,
} from './backendStore';

export type RecordAuditEventInput = Omit<AuditLogEntry, 'id' | 'timestamp'> & {
  timestamp?: string;
};

export type GrantAuditAction =
  | 'grant_viewed'
  | 'unauthorized_grant_access_blocked'
  | 'grant_created'
  | 'grant_expired'
  | 'revocation_attempted'
  | 'grant_revoked'
  | 'unauthorized_revocation_attempt'
  | 'duplicate_revocation_attempt'
  | 'revocation_refused';

export type DecisionAuditAction =
  | 'approval_attempted'
  | 'first_approval_completed'
  | 'second_approval_completed'
  | 'request_approved'
  | 'rejection_attempted'
  | 'request_rejected'
  | 'unauthorized_approval_attempt'
  | 'unauthorized_rejection_attempt'
  | 'self_approval_refused'
  | 'duplicate_approval_attempt'
  | 'ineligible_supervisor_refusal';

export type AdminAuditAction =
  | 'admin_user_status_changed'
  | 'admin_asset_status_updated'
  | 'admin_action_refused';

export type AuthAuditAction =
  | 'auth_demo_login'
  | 'auth_login'
  | 'auth_credentials_failed'
  | 'auth_logout';

export type SecurityAuditAction =
  | 'security_alert_generated'
  | 'security_alert_investigating'
  | 'security_alert_resolved'
  | 'security_alert_dismissed'
  | 'security_unauthorized_access';

export function getAuditLogEntries(): AuditLogEntry[] {
  return [...getBackendSnapshot().auditLogs].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp),
  );
}

export function recordAuditEvent(input: RecordAuditEventInput): AuditLogEntry {
  const optimisticEntry: AuditLogEntry = {
    ...input,
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: input.timestamp ?? new Date().toISOString(),
  };

  appendLocalAuditEntry(optimisticEntry);

  // Persist to Supabase asynchronously when an authenticated session is active.
  void (async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data, error } = await supabase.rpc('record_client_audit_event', {
        p_action: input.action,
        p_outcome: input.outcome ?? 'success',
        p_target_type: input.targetType,
        p_target_id: input.targetId,
        p_asset_id: input.assetId ?? null,
        p_severity: input.severity,
        p_summary: input.summary,
        p_reason: input.reason ?? null,
      });

      if (!error && data && typeof data === 'object' && 'entry' in data && data.entry) {
        const persisted = mapAuditLogRow(data.entry as Parameters<typeof mapAuditLogRow>[0]);
        replaceLocalAuditEntry(optimisticEntry.id, persisted);
      }
    } catch {
      // Non-fatal client telemetry fallback.
    }
  })();

  return optimisticEntry;
}

export function recordGrantLifecycleEvent(params: {
  action: GrantAuditAction;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  grantId: string;
  assetId?: string;
  summary: string;
  reason?: string;
}): AuditLogEntry {
  const isRefused =
    params.action === 'unauthorized_grant_access_blocked' ||
    params.action === 'unauthorized_revocation_attempt' ||
    params.action === 'duplicate_revocation_attempt' ||
    params.action === 'revocation_refused';

  const outcome =
    params.action === 'revocation_attempted'
      ? 'attempted'
      : isRefused
        ? 'refused'
        : 'success';

  return recordAuditEvent({
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    outcome,
    targetType: 'grant',
    targetId: params.grantId,
    assetId: params.assetId,
    severity:
      isRefused || params.action === 'grant_revoked' ? 'warning' : 'info',
    summary: params.summary,
    reason: params.reason,
  });
}

export function recordDecisionAuditEvent(params: {
  action: DecisionAuditAction;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  requestId: string;
  assetId?: string;
  summary: string;
  reason?: string;
}): AuditLogEntry {
  const isRefused =
    params.action === 'unauthorized_approval_attempt' ||
    params.action === 'unauthorized_rejection_attempt' ||
    params.action === 'self_approval_refused' ||
    params.action === 'duplicate_approval_attempt' ||
    params.action === 'ineligible_supervisor_refusal';

  const isAttempt =
    params.action === 'approval_attempted' || params.action === 'rejection_attempted';

  return recordAuditEvent({
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    outcome: isAttempt ? 'attempted' : isRefused ? 'refused' : 'success',
    targetType: 'request',
    targetId: params.requestId,
    assetId: params.assetId,
    severity: isRefused || params.action === 'request_rejected' ? 'warning' : 'info',
    summary: params.summary,
    reason: params.reason,
  });
}

export function recordAdminAuditEvent(params: {
  action: AdminAuditAction;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  targetType: 'user' | 'asset';
  targetId: string;
  assetId?: string;
  summary: string;
  reason?: string;
}): AuditLogEntry {
  const isRefused = params.action === 'admin_action_refused';
  return recordAuditEvent({
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    outcome: isRefused ? 'refused' : 'success',
    targetType: params.targetType,
    targetId: params.targetId,
    assetId: params.assetId,
    severity: isRefused ? 'warning' : 'info',
    summary: params.summary,
    reason: params.reason,
  });
}

export function recordAuthAuditEvent(params: {
  action: AuthAuditAction;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  summary: string;
  reason?: string;
}): AuditLogEntry {
  const isRefused = params.action === 'auth_credentials_failed';
  return recordAuditEvent({
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    outcome: isRefused ? 'refused' : 'success',
    targetType: 'session',
    targetId: params.actorId ?? 'session',
    severity: isRefused ? 'warning' : 'info',
    summary: params.summary,
    reason: params.reason,
  });
}

export function recordSecurityAuditEvent(params: {
  action: SecurityAuditAction;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  alertId: string;
  assetId?: string;
  summary: string;
  reason?: string;
  severity?: 'info' | 'warning' | 'critical';
}): AuditLogEntry {
  const isRefused = params.action === 'security_unauthorized_access';
  return recordAuditEvent({
    actorId: params.actorId,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    outcome: isRefused ? 'refused' : 'success',
    targetType: 'asset',
    targetId: params.alertId,
    assetId: params.assetId,
    severity: params.severity ?? (isRefused ? 'warning' : 'info'),
    summary: params.summary,
    reason: params.reason,
  });
}
