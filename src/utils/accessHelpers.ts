import type {
  AccessGrant,
  AccessRequest,
  AccessRequestStatus,
  AssetRiskLevel,
  EnrichedAccessGrant,
  GrantStatus,
  IndustrialAsset,
} from '../types';
import { formatCountdownMs } from './formatters';

export function isHighRiskAsset(riskLevel: AssetRiskLevel): boolean {
  return riskLevel === 'high' || riskLevel === 'critical';
}

export function isRequestPending(status: AccessRequestStatus): boolean {
  return status === 'pending' || status === 'waiting_second_approval';
}

export function getApprovalProgressText(request: AccessRequest): string {
  const completed = request.approvals.length;
  return `${completed} of ${request.requiredApprovals} approvals completed`;
}

export function getRequestLastUpdatedAt(request: AccessRequest): string {
  const candidates: string[] = [request.createdAt];
  if (request.rejectedAt) candidates.push(request.rejectedAt);
  if (request.cancelledAt) candidates.push(request.cancelledAt);
  for (const approval of request.approvals) {
    if (approval.approvedAt) {
      candidates.push(approval.approvedAt);
    }
  }

  let latestIso = request.createdAt;
  let latestMs = Date.parse(request.createdAt);

  for (const candidate of candidates) {
    const ms = Date.parse(candidate);
    if (!Number.isNaN(ms) && (Number.isNaN(latestMs) || ms > latestMs)) {
      latestMs = ms;
      latestIso = candidate;
    }
  }

  return latestIso;
}

export function computeGrantStatus(
  grant: Pick<AccessGrant, 'startsAt' | 'expiresAt' | 'isRevoked'>,
  nowMs: number = Date.now(),
): GrantStatus {
  if (grant.isRevoked) {
    return 'revoked';
  }

  const startMs = Date.parse(grant.startsAt);
  const endMs = Date.parse(grant.expiresAt);

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return 'expired';
  }

  if (nowMs < startMs) {
    return 'scheduled';
  }

  if (nowMs >= endMs) {
    return 'expired';
  }

  return 'active';
}

export function computeRemainingGrantTime(
  startsAt: string,
  expiresAt: string,
  status: GrantStatus,
  nowMs: number = Date.now(),
): string {
  if (status === 'revoked') return 'Revoked';
  if (status === 'expired') return 'Expired';

  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(expiresAt);

  if (status === 'scheduled') {
    const untilStart = Math.max(0, startMs - nowMs);
    return `Starts in ${formatCountdownMs(untilStart)}`;
  }

  const remainingMs = Math.max(0, endMs - nowMs);
  return `${formatCountdownMs(remainingMs)} remaining`;
}

export const APPROACHING_EXPIRY_WINDOW_MS = 30 * 60 * 1000;

export function isGrantApproachingExpiry(
  grant: Pick<EnrichedAccessGrant, 'computedStatus' | 'expiresAt'>,
  nowMs: number = Date.now(),
  thresholdMs: number = APPROACHING_EXPIRY_WINDOW_MS,
): boolean {
  if (grant.computedStatus !== 'active') return false;
  const endMs = Date.parse(grant.expiresAt);
  if (Number.isNaN(endMs)) return false;
  const remainingMs = endMs - nowMs;
  return remainingMs > 0 && remainingMs <= thresholdMs;
}

export interface ConcurrentVendorSummary {
  vendorId: string;
  vendorName: string;
  vendorOrganization: string;
  activeCount: number;
}

export interface ConcurrentAssetSummary {
  assetId: string;
  assetCode: string;
  assetName: string;
  riskLevel: AssetRiskLevel;
  activeCount: number;
}

export interface ConcurrentAccessOverviewData {
  activeGrants: EnrichedAccessGrant[];
  activeGrantCount: number;
  activeVendorCount: number;
  activeVendors: ConcurrentVendorSummary[];
  activeAssets: ConcurrentAssetSummary[];
  approachingExpiryGrants: EnrichedAccessGrant[];
  highRiskActiveGrants: EnrichedAccessGrant[];
  hasMultipleHighRiskActive: boolean;
}

export function computeConcurrentAccessOverview(
  grants: readonly EnrichedAccessGrant[],
  nowMs: number = Date.now(),
): ConcurrentAccessOverviewData {
  const activeGrants = grants
    .filter((grant) => grant.computedStatus === 'active')
    .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));

  const vendorMap = new Map<string, ConcurrentVendorSummary>();
  const assetMap = new Map<string, ConcurrentAssetSummary>();
  const approachingExpiryGrants: EnrichedAccessGrant[] = [];
  const highRiskActiveGrants: EnrichedAccessGrant[] = [];

  for (const grant of activeGrants) {
    const existingVendor = vendorMap.get(grant.vendorId);
    if (existingVendor) {
      existingVendor.activeCount += 1;
    } else {
      vendorMap.set(grant.vendorId, {
        vendorId: grant.vendorId,
        vendorName: grant.vendorName,
        vendorOrganization: grant.vendorOrganization,
        activeCount: 1,
      });
    }

    const existingAsset = assetMap.get(grant.assetId);
    if (existingAsset) {
      existingAsset.activeCount += 1;
    } else {
      assetMap.set(grant.assetId, {
        assetId: grant.assetId,
        assetCode: grant.assetCode,
        assetName: grant.assetName,
        riskLevel: grant.riskLevel,
        activeCount: 1,
      });
    }

    if (isGrantApproachingExpiry(grant, nowMs)) {
      approachingExpiryGrants.push(grant);
    }

    if (isHighRiskAsset(grant.riskLevel)) {
      highRiskActiveGrants.push(grant);
    }
  }

  const activeVendors = [...vendorMap.values()].sort(
    (a, b) => b.activeCount - a.activeCount || a.vendorName.localeCompare(b.vendorName),
  );
  const activeAssets = [...assetMap.values()].sort(
    (a, b) =>
      Number(isHighRiskAsset(b.riskLevel)) - Number(isHighRiskAsset(a.riskLevel)) ||
      a.assetCode.localeCompare(b.assetCode),
  );

  return {
    activeGrants,
    activeGrantCount: activeGrants.length,
    activeVendorCount: activeVendors.length,
    activeVendors,
    activeAssets,
    approachingExpiryGrants,
    highRiskActiveGrants,
    hasMultipleHighRiskActive: highRiskActiveGrants.length >= 2,
  };
}

export function enrichGrantWithAsset(
  grant: AccessGrant,
  nowMs: number = Date.now(),
  assets: readonly IndustrialAsset[] = [],
): EnrichedAccessGrant {
  const asset = assets.find((item) => item.id === grant.assetId);
  const computedStatus = computeGrantStatus(grant, nowMs);

  return {
    ...grant,
    assetCode: asset?.code ?? grant.assetId,
    assetName: asset?.name ?? 'Unknown Asset',
    riskLevel: asset?.riskLevel ?? 'medium',
    computedStatus,
    remainingLabel: computeRemainingGrantTime(
      grant.startsAt,
      grant.expiresAt,
      computedStatus,
      nowMs,
    ),
  };
}
