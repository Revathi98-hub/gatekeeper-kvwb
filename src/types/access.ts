import type { AssetRiskLevel } from './asset';
import type { ShiftName } from './auth';

export type AccessRequestStatus =
  | 'pending'
  | 'waiting_second_approval'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type GrantStatus = 'active' | 'scheduled' | 'expired' | 'revoked';

export type AuditSeverity = 'info' | 'warning' | 'critical';

export interface RequestApprovalRecord {
  supervisorId: string;
  supervisorName: string;
  shift?: ShiftName;
  approvedAt: string;
  note?: string;
}

export interface AccessRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorOrganization: string;
  assetId: string;
  purpose: string;
  requestedStart: string;
  requestedEnd: string;
  durationMinutes?: number;
  requiredApprovals: 1 | 2;
  approvals: readonly RequestApprovalRecord[];
  status: AccessRequestStatus;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  cancelledAt?: string;
  createdAt: string;
}

export interface CreateAccessRequestInput {
  assetId: string;
  purpose: string;
  requestedStart: string;
  durationMinutes: number;
}

export interface AccessGrant {
  id: string;
  requestId: string;
  vendorId: string;
  vendorName: string;
  vendorOrganization: string;
  assetId: string;
  approvedBy: readonly string[];
  createdAt: string;
  startsAt: string;
  expiresAt: string;
  isRevoked?: boolean;
  revokedBy?: string;
  revokedAt?: string;
  revocationReason?: string;
}

export interface EnrichedAccessGrant extends AccessGrant {
  assetCode: string;
  assetName: string;
  riskLevel: AssetRiskLevel;
  computedStatus: GrantStatus;
  remainingLabel: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId?: string;
  actorName: string;
  actorRole: 'vendor' | 'supervisor' | 'admin' | 'system';
  action: string;
  outcome?: 'attempted' | 'success' | 'refused';
  targetType: 'request' | 'grant' | 'asset' | 'user' | 'session';
  targetId: string;
  assetId?: string;
  severity: AuditSeverity;
  summary: string;
  reason?: string;
}
