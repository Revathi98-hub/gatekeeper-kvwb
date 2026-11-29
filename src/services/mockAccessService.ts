import { supabase } from '../lib/supabase';
import type {
  AccessGrant,
  AccessRequest,
  CreateAccessRequestInput,
  EnrichedAccessGrant,
  User,
} from '../types';
import {
  enrichGrantWithAsset,
  isHighRiskAsset,
  isRequestPending,
  isSameLocalCalendarDay,
  validateAccessRequestInput,
  type RequestFieldErrors,
} from '../utils';
import {
  getBackendSnapshot,
  hydrateAuthenticatedData,
  mapAccessGrantRow,
  mapAccessRequestRow,
} from './backendStore';
import { getMockAssetById, listMockAssets } from './mockRegistryService';

export interface VendorDashboardStats {
  totalRequests: number;
  pendingRequests: number;
  waitingSecondApproval: number;
  activeGrants: number;
  scheduledGrants: number;
  expiredGrants: number;
}

export interface VendorRequestsSummary {
  total: number;
  pending: number;
  waitingSecondApproval: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface VendorGrantSummary {
  total: number;
  active: number;
  scheduled: number;
  expired: number;
  revoked: number;
}

export interface VendorRequestLookupResult {
  found: boolean;
  authorized: boolean;
  request?: AccessRequest;
}

export interface VendorGrantLookupResult {
  found: boolean;
  authorized: boolean;
  grant?: EnrichedAccessGrant;
  linkedRequest?: AccessRequest;
}

export interface SubmitAccessRequestResult {
  success: boolean;
  request?: AccessRequest;
  fieldErrors?: RequestFieldErrors;
  duplicateGrant?: EnrichedAccessGrant;
  error?: string;
}

export interface DecisionActionResult {
  success: boolean;
  request?: AccessRequest;
  grant?: EnrichedAccessGrant;
  grantCreated?: boolean;
  error?: string;
}

export interface RevokeGrantResult {
  success: boolean;
  grant?: EnrichedAccessGrant;
  error?: string;
}

function getAllCombinedRequests(): AccessRequest[] {
  return [...getBackendSnapshot().requests];
}

function getAllCombinedGrants(): AccessGrant[] {
  return [...getBackendSnapshot().grants];
}

function hasValidApprovalsForGrant(
  grant: AccessGrant,
  allRequests: readonly AccessRequest[],
): boolean {
  const linkedRequest = allRequests.find((req) => req.id === grant.requestId);
  if (!linkedRequest) return false;
  if (linkedRequest.status !== 'approved') return false;

  const uniqueSupervisors = new Set(linkedRequest.approvals.map((a) => a.supervisorId));
  return uniqueSupervisors.size >= linkedRequest.requiredApprovals;
}

export function getVendorAccessRequests(vendorId: string): AccessRequest[] {
  return getAllCombinedRequests()
    .filter((request) => request.vendorId === vendorId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getAllSupervisorRequests(): AccessRequest[] {
  return getAllCombinedRequests().sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

export function getSupervisorRequestById(requestId: string): AccessRequest | undefined {
  if (!requestId) return undefined;
  return getAllCombinedRequests().find(
    (req) => req.id.toLowerCase() === requestId.trim().toLowerCase(),
  );
}

export function getVendorRequestById(
  requestId: string,
  vendorId: string,
): VendorRequestLookupResult {
  if (!requestId || !vendorId) {
    return { found: false, authorized: false };
  }

  const matched = getAllCombinedRequests().find(
    (request) => request.id.toLowerCase() === requestId.trim().toLowerCase(),
  );

  if (!matched) {
    return { found: false, authorized: false };
  }

  if (matched.vendorId !== vendorId) {
    return { found: true, authorized: false };
  }

  return { found: true, authorized: true, request: matched };
}

export function getVendorRequestsSummary(
  requests: readonly AccessRequest[],
): VendorRequestsSummary {
  return {
    total: requests.length,
    pending: requests.filter((req) => req.status === 'pending').length,
    waitingSecondApproval: requests.filter(
      (req) => req.status === 'waiting_second_approval',
    ).length,
    approved: requests.filter((req) => req.status === 'approved').length,
    rejected: requests.filter((req) => req.status === 'rejected').length,
    cancelled: requests.filter((req) => req.status === 'cancelled').length,
  };
}

export function getVendorGrants(
  vendorId: string,
  nowMs: number = Date.now(),
): EnrichedAccessGrant[] {
  const allRequests = getAllCombinedRequests();
  const assets = listMockAssets();
  return getAllCombinedGrants()
    .filter(
      (grant) => grant.vendorId === vendorId && hasValidApprovalsForGrant(grant, allRequests),
    )
    .map((grant) => enrichGrantWithAsset(grant, nowMs, assets))
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));
}

export function getAllPlantGrants(nowMs: number = Date.now()): EnrichedAccessGrant[] {
  const allRequests = getAllCombinedRequests();
  const assets = listMockAssets();
  return getAllCombinedGrants()
    .filter((grant) => hasValidApprovalsForGrant(grant, allRequests))
    .map((grant) => enrichGrantWithAsset(grant, nowMs, assets))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getSupervisorGrantById(
  grantId: string,
  nowMs: number = Date.now(),
): { grant?: EnrichedAccessGrant; linkedRequest?: AccessRequest } {
  const allRequests = getAllCombinedRequests();
  const assets = listMockAssets();
  const matched = getAllCombinedGrants().find(
    (grant) =>
      grant.id.toLowerCase() === grantId.trim().toLowerCase() &&
      hasValidApprovalsForGrant(grant, allRequests),
  );
  if (!matched) return {};
  const linkedRequest = allRequests.find((req) => req.id === matched.requestId);
  return {
    grant: enrichGrantWithAsset(matched, nowMs, assets),
    linkedRequest,
  };
}

export function getVendorGrantById(
  grantId: string,
  vendorId: string,
  nowMs: number = Date.now(),
): VendorGrantLookupResult {
  if (!grantId || !vendorId) {
    return { found: false, authorized: false };
  }

  const matched = getAllCombinedGrants().find(
    (grant) => grant.id.toLowerCase() === grantId.trim().toLowerCase(),
  );

  if (!matched) {
    return { found: false, authorized: false };
  }

  if (matched.vendorId !== vendorId) {
    return { found: true, authorized: false };
  }

  const allRequests = getAllCombinedRequests();
  if (!hasValidApprovalsForGrant(matched, allRequests)) {
    return { found: false, authorized: false };
  }

  const linkedRequest = allRequests.find(
    (req) => req.id === matched.requestId && req.vendorId === vendorId,
  );

  return {
    found: true,
    authorized: true,
    grant: enrichGrantWithAsset(matched, nowMs, listMockAssets()),
    linkedRequest,
  };
}

export function getVendorGrantSummary(
  grantsOrVendorId: readonly EnrichedAccessGrant[] | string,
  nowMs: number = Date.now(),
): VendorGrantSummary {
  const grants =
    typeof grantsOrVendorId === 'string'
      ? getVendorGrants(grantsOrVendorId, nowMs)
      : grantsOrVendorId;

  return {
    total: grants.length,
    active: grants.filter((grant) => grant.computedStatus === 'active').length,
    scheduled: grants.filter((grant) => grant.computedStatus === 'scheduled').length,
    expired: grants.filter((grant) => grant.computedStatus === 'expired').length,
    revoked: grants.filter((grant) => grant.computedStatus === 'revoked').length,
  };
}

export function getVendorActiveGrantForAsset(
  vendorId: string,
  assetId: string,
  nowMs: number = Date.now(),
): EnrichedAccessGrant | undefined {
  if (!vendorId || !assetId) return undefined;
  return getVendorGrants(vendorId, nowMs).find(
    (grant) => grant.assetId === assetId && grant.computedStatus === 'active',
  );
}

export function getVendorDashboardStats(
  requests: readonly AccessRequest[],
  grants: readonly EnrichedAccessGrant[],
): VendorDashboardStats {
  const pendingRequests = requests.filter((req) => isRequestPending(req.status)).length;
  const waitingSecondApproval = requests.filter(
    (req) => req.status === 'waiting_second_approval',
  ).length;
  const activeGrants = grants.filter((grant) => grant.computedStatus === 'active').length;
  const scheduledGrants = grants.filter((grant) => grant.computedStatus === 'scheduled').length;
  const expiredGrants = grants.filter((grant) => grant.computedStatus === 'expired').length;

  return {
    totalRequests: requests.length,
    pendingRequests,
    waitingSecondApproval,
    activeGrants,
    scheduledGrants,
    expiredGrants,
  };
}

export interface SupervisorDashboardStats {
  pendingRequests: number;
  awaitingMyReview: number;
  waitingSecondApproval: number;
  approvedToday: number;
  activeGrants: number;
}

export type SupervisorActivityAction =
  | 'Request approved'
  | 'Second approval completed'
  | 'Request rejected';

export interface SupervisorActivityEvent {
  id: string;
  requestId: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  vendorName: string;
  vendorOrganization: string;
  supervisorName: string;
  action: SupervisorActivityAction;
  tone: 'approved' | 'second_approval' | 'rejected';
  timestamp: string;
}

export function isSupervisorEligibleForRequest(
  request: AccessRequest,
  supervisorId: string,
): boolean {
  if (!supervisorId) return false;
  if (request.vendorId === supervisorId) return false;
  if (!isRequestPending(request.status)) return false;
  if (request.approvals.length >= request.requiredApprovals) return false;
  return !request.approvals.some((approval) => approval.supervisorId === supervisorId);
}

export function getSupervisorEligibleRequests(supervisorId: string): AccessRequest[] {
  return getAllCombinedRequests()
    .filter((request) => isSupervisorEligibleForRequest(request, supervisorId))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getHighRiskRequests(): AccessRequest[] {
  return getAllCombinedRequests()
    .filter((request) => {
      const asset = getMockAssetById(request.assetId);
      return asset ? isHighRiskAsset(asset.riskLevel) : request.requiredApprovals === 2;
    })
    .sort((a, b) => {
      const aPending = isRequestPending(a.status) ? 0 : 1;
      const bPending = isRequestPending(b.status) ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
}

export function getAllActivePlantGrants(
  nowMs: number = Date.now(),
): EnrichedAccessGrant[] {
  return getAllPlantGrants(nowMs)
    .filter((grant) => grant.computedStatus === 'active')
    .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));
}

export function getSupervisorDashboardStats(
  supervisorId: string,
  nowMs: number = Date.now(),
): SupervisorDashboardStats {
  const allRequests = getAllCombinedRequests();
  const activeGrants = getAllActivePlantGrants(nowMs);

  const pendingRequests = allRequests.filter((req) => isRequestPending(req.status)).length;
  const awaitingMyReview = allRequests.filter((req) =>
    isSupervisorEligibleForRequest(req, supervisorId),
  ).length;
  const waitingSecondApproval = allRequests.filter(
    (req) =>
      req.requiredApprovals === 2 &&
      req.status === 'waiting_second_approval' &&
      req.approvals.length === 1,
  ).length;

  const approvedToday = allRequests.filter((req) => {
    if (req.status !== 'approved' || req.approvals.length < req.requiredApprovals) {
      return false;
    }
    const finalApproval = req.approvals[req.approvals.length - 1];
    return finalApproval ? isSameLocalCalendarDay(finalApproval.approvedAt, nowMs) : false;
  }).length;

  return {
    pendingRequests,
    awaitingMyReview,
    waitingSecondApproval,
    approvedToday,
    activeGrants: activeGrants.length,
  };
}

export function getRecentApprovalActivity(limit: number = 8): SupervisorActivityEvent[] {
  const allRequests = getAllCombinedRequests();
  const events: SupervisorActivityEvent[] = [];

  for (const req of allRequests) {
    const asset = getMockAssetById(req.assetId);
    const assetCode = asset?.code ?? req.assetId;
    const assetName = asset?.name ?? 'Unknown Asset';

    req.approvals.forEach((approval, index) => {
      const isSecond = req.requiredApprovals === 2 && index === 1;
      events.push({
        id: `${req.id}-approval-${approval.supervisorId}-${index}`,
        requestId: req.id,
        assetId: req.assetId,
        assetCode,
        assetName,
        vendorName: req.vendorName,
        vendorOrganization: req.vendorOrganization,
        supervisorName: approval.supervisorName,
        action: isSecond ? 'Second approval completed' : 'Request approved',
        tone: isSecond ? 'second_approval' : 'approved',
        timestamp: approval.approvedAt,
      });
    });

    if (req.status === 'rejected' && req.rejectedBy && req.rejectedAt) {
      events.push({
        id: `${req.id}-rejected`,
        requestId: req.id,
        assetId: req.assetId,
        assetCode,
        assetName,
        vendorName: req.vendorName,
        vendorOrganization: req.vendorOrganization,
        supervisorName: req.rejectedBy,
        action: 'Request rejected',
        tone: 'rejected',
        timestamp: req.rejectedAt,
      });
    }
  }

  return events
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, limit);
}

export async function submitAccessRequest(
  input: CreateAccessRequestInput,
  actor: User | null,
): Promise<SubmitAccessRequestResult> {
  if (!actor || actor.role !== 'vendor' || actor.status !== 'active') {
    return {
      success: false,
      error: 'Only authenticated active vendors may submit access requests (Rule R1).',
    };
  }

  const validation = validateAccessRequestInput(input, Date.now(), listMockAssets());
  if (!validation.valid || !validation.asset || !validation.startIso || !validation.endIso) {
    const firstError =
      Object.values(validation.errors).find(Boolean) ?? 'Access request failed R1 validation.';
    return {
      success: false,
      fieldErrors: validation.errors,
      error: firstError,
    };
  }

  const activeGrant = getVendorActiveGrantForAsset(actor.id, validation.asset.id, Date.now());
  if (activeGrant) {
    return {
      success: false,
      duplicateGrant: activeGrant,
      error: `An active grant (${activeGrant.id}) already exists for ${validation.asset.code} (${validation.asset.name}). You can hold at most one active grant per asset (Rule R6).`,
    };
  }

  const { data, error } = await supabase.rpc('submit_access_request', {
    p_asset_id: validation.asset.id,
    p_purpose: validation.trimmedPurpose,
    p_requested_start: validation.startIso,
    p_duration_minutes: input.durationMinutes,
  });

  await hydrateAuthenticatedData(actor.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    duplicateGrantId?: string;
    request?: Parameters<typeof mapAccessRequestRow>[0];
  } | null;

  if (!payload?.success) {
    const duplicateGrant = payload?.duplicateGrantId
      ? getVendorGrants(actor.id).find((g) => g.id === payload.duplicateGrantId)
      : undefined;
    return {
      success: false,
      duplicateGrant,
      error: payload?.error ?? 'Access request submission failed.',
    };
  }

  return {
    success: true,
    request: payload.request ? mapAccessRequestRow(payload.request) : undefined,
  };
}

export async function approveAccessRequest(
  requestId: string,
  actor: User | null,
  note?: string,
): Promise<DecisionActionResult> {
  const { data, error } = await supabase.rpc('approve_access_request', {
    p_request_id: requestId,
    p_note: note ?? null,
  });

  await hydrateAuthenticatedData(actor?.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    grantCreated?: boolean;
    request?: Parameters<typeof mapAccessRequestRow>[0];
    grant?: Parameters<typeof mapAccessGrantRow>[0];
  } | null;

  if (!payload?.success) {
    return {
      success: false,
      error: payload?.error ?? 'Failed to approve access request.',
    };
  }

  const mappedGrant = payload.grant ? mapAccessGrantRow(payload.grant) : undefined;
  return {
    success: true,
    request: payload.request ? mapAccessRequestRow(payload.request) : undefined,
    grant: mappedGrant ? enrichGrantWithAsset(mappedGrant, Date.now(), listMockAssets()) : undefined,
    grantCreated: Boolean(payload.grantCreated),
  };
}

export async function rejectAccessRequest(
  requestId: string,
  actor: User | null,
  reason: string,
): Promise<DecisionActionResult> {
  const { data, error } = await supabase.rpc('reject_access_request', {
    p_request_id: requestId,
    p_reason: reason,
  });

  await hydrateAuthenticatedData(actor?.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    request?: Parameters<typeof mapAccessRequestRow>[0];
  } | null;

  if (!payload?.success) {
    return {
      success: false,
      error: payload?.error ?? 'Failed to reject access request.',
    };
  }

  return {
    success: true,
    request: payload.request ? mapAccessRequestRow(payload.request) : undefined,
    grantCreated: false,
  };
}

export async function revokeAccessGrant(
  grantId: string,
  actor: User | null,
  reason: string,
): Promise<RevokeGrantResult> {
  const { data, error } = await supabase.rpc('revoke_access_grant', {
    p_grant_id: grantId,
    p_reason: reason,
  });

  await hydrateAuthenticatedData(actor?.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    grant?: Parameters<typeof mapAccessGrantRow>[0];
  } | null;

  if (!payload?.success) {
    return {
      success: false,
      error: payload?.error ?? 'Failed to revoke access grant.',
    };
  }

  const mappedGrant = payload.grant ? mapAccessGrantRow(payload.grant) : undefined;
  return {
    success: true,
    grant: mappedGrant ? enrichGrantWithAsset(mappedGrant, Date.now(), listMockAssets()) : undefined,
  };
}
