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
