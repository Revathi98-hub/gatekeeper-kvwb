import { supabase } from '../lib/supabase';
import type {
  AccessRequest,
  AuditLogEntry,
  EnrichedAccessGrant,
  ScoreContribution,
  SecurityAlert,
  SecurityInsights,
  SecurityRuleId,
  SecurityTimelineItem,
  User,
} from '../types';
import {
  PLANT_OPERATING_HOURS,
  calculateRiskScore,
  getRuleDisplayName,
  hasPermission,
  isHighRiskAsset,
  isOutsideOperatingHours,
} from '../utils';
import {
  getBackendSnapshot,
  hydrateAuthenticatedData,
  type StoredAlertState,
} from './backendStore';
import { getAllPlantGrants, getAllSupervisorRequests } from './mockAccessService';
import { getAuditLogEntries, recordSecurityAuditEvent } from './mockAuditService';
import { getMockAssetById, listMockAssets } from './mockRegistryService';

const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

type StoredAlertInvestigationState = StoredAlertState;

export interface SecurityAlertActionResult {
  success: boolean;
  alert?: SecurityAlert;
  error?: string;
}

const sessionAuditedAlertIds = new Set<string>();

function readAlertStates(): Record<string, StoredAlertInvestigationState> {
  return getBackendSnapshot().alertStates;
}

function groupByVendor(requests: readonly AccessRequest[]): Map<string, AccessRequest[]> {
  const map = new Map<string, AccessRequest[]>();
  for (const req of requests) {
    const list = map.get(req.vendorId) ?? [];
    list.push(req);
    map.set(req.vendorId, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }
  return map;
}

function findRelatedGrantIds(
  requestIds: readonly string[],
  grants: readonly EnrichedAccessGrant[],
): string[] {
  const reqSet = new Set(requestIds);
  return grants.filter((g) => reqSet.has(g.requestId)).map((g) => g.id);
}

function findRelatedAuditIds(
  vendorId: string,
  requestIds: readonly string[],
  assetIds: readonly string[],
  auditLogs: readonly AuditLogEntry[],
): string[] {
  const reqSet = new Set(requestIds);
  const assetSet = new Set(assetIds);
  return auditLogs
    .filter(
      (entry) =>
        entry.actorId === vendorId ||
        reqSet.has(entry.targetId) ||
        (entry.assetId ? assetSet.has(entry.assetId) : false),
    )
    .map((entry) => entry.id);
}

function buildAlertFromRule(params: {
  id: string;
  ruleId: SecurityRuleId;
  vendorId: string;
  vendorName: string;
  vendorOrganization: string;
  primaryAssetId?: string;
  relatedAssetIds: readonly string[];
  relatedRequestIds: readonly string[];
  grants: readonly EnrichedAccessGrant[];
  auditLogs: readonly AuditLogEntry[];
  contributions: readonly ScoreContribution[];
  summary: string;
  detectedAt: string;
  storedStates: Record<string, StoredAlertInvestigationState>;
}): SecurityAlert {
  const primaryAsset = params.primaryAssetId
    ? getMockAssetById(params.primaryAssetId)
    : undefined;
  const scored = calculateRiskScore(params.contributions);
  const persisted = params.storedStates[params.id];

  return {
    id: params.id,
    ruleId: params.ruleId,
    alertType: getRuleDisplayName(params.ruleId),
    vendorId: params.vendorId,
    vendorName: params.vendorName,
    vendorOrganization: params.vendorOrganization,
    assetId: primaryAsset?.id,
    assetCode: primaryAsset?.code,
    assetName: primaryAsset?.name,
    relatedAssetIds: [...new Set(params.relatedAssetIds)],
    relatedRequestIds: [...new Set(params.relatedRequestIds)],
    relatedGrantIds: findRelatedGrantIds(params.relatedRequestIds, params.grants),
    relatedAuditIds: findRelatedAuditIds(
      params.vendorId,
      params.relatedRequestIds,
      params.relatedAssetIds,
      params.auditLogs,
    ),
    riskScore: scored.score,
    riskCategory: scored.category,
    scoreBreakdown: scored.contributions,
    summary: params.summary,
    detectedAt: params.detectedAt,
    status: persisted?.status ?? 'open',
    investigatedBy: persisted?.investigatedBy,
    investigatedAt: persisted?.investigatedAt,
    resolvedBy: persisted?.resolvedBy,
    resolvedAt: persisted?.resolvedAt,
    resolutionNote: persisted?.resolutionNote,
    dismissedBy: persisted?.dismissedBy,
    dismissedAt: persisted?.dismissedAt,
    dismissalNote: persisted?.dismissalNote,
  };
}

/**
 * Evaluates all 5 transparent rule-based detection rules against live GateKeeper
 * requests, grants, and audit logs. Never fabricates events or activity.
 */
export function evaluateSecurityAlerts(nowMs: number = Date.now()): SecurityAlert[] {
  const requests = getAllSupervisorRequests();
  const grants = getAllPlantGrants(nowMs);
  const auditLogs = getAuditLogEntries();
  const storedStates = readAlertStates();

  const byVendor = groupByVendor(requests);
  const alerts: SecurityAlert[] = [];

  for (const [vendorId, vendorRequests] of byVendor.entries()) {
    if (vendorRequests.length === 0) continue;
    const sample = vendorRequests[0];

    // Rule 1: Multiple Requests in a Short Period (>= 3 requests within 30 minutes)
    const burstIds = new Set<string>();
    for (let i = 0; i < vendorRequests.length; i++) {
      const windowStartMs = Date.parse(vendorRequests[i].createdAt);
      const cluster = vendorRequests.filter((r) => {
        const ts = Date.parse(r.createdAt);
        return ts >= windowStartMs && ts <= windowStartMs + THIRTY_MINUTES_MS;
      });
      if (cluster.length >= 3) {
        cluster.forEach((r) => burstIds.add(r.id));
      }
    }
    if (burstIds.size >= 3) {
      const clusterReqs = vendorRequests.filter((r) => burstIds.has(r.id));
      const extraCount = Math.max(0, clusterReqs.length - 3);
      const latestReq = clusterReqs[clusterReqs.length - 1];
      const hasHighRisk = clusterReqs.some((r) => {
        const asset = getMockAssetById(r.assetId);
        return asset ? isHighRiskAsset(asset.riskLevel) : false;
      });

      const contributions: ScoreContribution[] = [
        {
          ruleId: 'RULE_1_BURST_REQUESTS',
          ruleName: getRuleDisplayName('RULE_1_BURST_REQUESTS'),
          points: 45,
          rationale: `${clusterReqs.length} requests submitted within a 30-minute window.`,
        },
      ];
      if (extraCount > 0) {
        contributions.push({
          ruleId: 'RULE_1_BURST_REQUESTS',
          ruleName: 'Burst Volume Escalation',
          points: Math.min(25, extraCount * 10),
          rationale: `${extraCount} additional request(s) above the 3-request threshold.`,
        });
      }
      if (hasHighRisk) {
        contributions.push({
          ruleId: 'RULE_2_REPEATED_HIGH_RISK',
          ruleName: 'High-Risk Asset Involved',
          points: 15,
          rationale: 'Burst includes one or more high-risk controllers (PLC-07 / HMI-02).',
        });
      }

      alerts.push(
        buildAlertFromRule({
          id: `ALT-R1-${vendorId}`,
          ruleId: 'RULE_1_BURST_REQUESTS',
          vendorId,
          vendorName: sample.vendorName,
          vendorOrganization: sample.vendorOrganization,
          primaryAssetId: latestReq.assetId,
          relatedAssetIds: clusterReqs.map((r) => r.assetId),
          relatedRequestIds: clusterReqs.map((r) => r.id),
          grants,
          auditLogs,
          contributions,
          summary: `${sample.vendorName} submitted ${clusterReqs.length} access requests within a 30-minute period.`,
          detectedAt: latestReq.createdAt,
          storedStates,
        }),
      );
    }

    // Rule 2: Repeated High-Risk Asset Requests (>= 2 requests for same high-risk asset within 24h)
    const highRiskByAsset = new Map<string, AccessRequest[]>();
    for (const req of vendorRequests) {
      const asset = getMockAssetById(req.assetId);
      if (asset && isHighRiskAsset(asset.riskLevel)) {
        const list = highRiskByAsset.get(asset.id) ?? [];
        list.push(req);
        highRiskByAsset.set(asset.id, list);
      }
    }
    for (const [assetId, assetReqs] of highRiskByAsset.entries()) {
      const repeatedIds = new Set<string>();
      for (let i = 0; i < assetReqs.length; i++) {
        const startMs = Date.parse(assetReqs[i].createdAt);
        const cluster = assetReqs.filter((r) => {
          const ts = Date.parse(r.createdAt);
          return ts >= startMs && ts <= startMs + TWENTY_FOUR_HOURS_MS;
        });
        if (cluster.length >= 2) {
          cluster.forEach((r) => repeatedIds.add(r.id));
        }
      }
      if (repeatedIds.size >= 2) {
        const matchedReqs = assetReqs.filter((r) => repeatedIds.has(r.id));
        const latestReq = matchedReqs[matchedReqs.length - 1];
        const asset = getMockAssetById(assetId);
        const hasRejectedOrRevoked =
          matchedReqs.some((r) => r.status === 'rejected') ||
          grants.some(
            (g) =>
              matchedReqs.some((r) => r.id === g.requestId) && g.computedStatus === 'revoked',
          );

        const contributions: ScoreContribution[] = [
          {
            ruleId: 'RULE_2_REPEATED_HIGH_RISK',
            ruleName: getRuleDisplayName('RULE_2_REPEATED_HIGH_RISK'),
            points: 50,
            rationale: `${matchedReqs.length} requests targeting high-risk asset ${asset?.code ?? assetId} within 24 hours.`,
          },
        ];
        if (matchedReqs.length >= 3) {
          contributions.push({
            ruleId: 'RULE_2_REPEATED_HIGH_RISK',
            ruleName: 'Repeated High-Risk Volume',
            points: 15,
            rationale: '3 or more high-risk requests recorded in the same 24-hour period.',
          });
        }
        if (hasRejectedOrRevoked) {
          contributions.push({
            ruleId: 'RULE_3_REPEATED_REJECTIONS',
            ruleName: 'Prior Rejection / Revocation',
            points: 15,
            rationale: 'At least one related high-risk request or grant was rejected or revoked.',
          });
        }

        alerts.push(
          buildAlertFromRule({
            id: `ALT-R2-${vendorId}-${assetId}`,
            ruleId: 'RULE_2_REPEATED_HIGH_RISK',
            vendorId,
            vendorName: sample.vendorName,
            vendorOrganization: sample.vendorOrganization,
            primaryAssetId: assetId,
            relatedAssetIds: [assetId],
            relatedRequestIds: matchedReqs.map((r) => r.id),
            grants,
            auditLogs,
            contributions,
            summary: `${sample.vendorName} submitted ${matchedReqs.length} requests for high-risk asset ${asset?.code ?? assetId} (${asset?.name ?? ''}) within 24 hours.`,
            detectedAt: latestReq.createdAt,
            storedStates,
          }),
        );
      }
    }

    // Rule 3: Repeatedly Rejected Requests (>= 3 rejections within 7 days)
    const rejectedReqs = vendorRequests.filter((r) => {
      if (r.status !== 'rejected') return false;
      const ts = Date.parse(r.rejectedAt ?? r.createdAt);
      return !Number.isNaN(ts) && nowMs - ts <= SEVEN_DAYS_MS;
    });
    if (rejectedReqs.length >= 3) {
      const latestRejected = rejectedReqs[rejectedReqs.length - 1];
      const contributions: ScoreContribution[] = [
        {
          ruleId: 'RULE_3_REPEATED_REJECTIONS',
          ruleName: getRuleDisplayName('RULE_3_REPEATED_REJECTIONS'),
          points: 55,
          rationale: `${rejectedReqs.length} supervisor rejections within the last 7 days.`,
        },
      ];
      if (rejectedReqs.length > 3) {
        contributions.push({
          ruleId: 'RULE_3_REPEATED_REJECTIONS',
          ruleName: 'Excess Rejection Count',
          points: Math.min(25, (rejectedReqs.length - 3) * 10),
          rationale: `${rejectedReqs.length - 3} additional rejection(s) beyond threshold.`,
        });
      }

      alerts.push(
        buildAlertFromRule({
          id: `ALT-R3-${vendorId}`,
          ruleId: 'RULE_3_REPEATED_REJECTIONS',
          vendorId,
          vendorName: sample.vendorName,
          vendorOrganization: sample.vendorOrganization,
          primaryAssetId: latestRejected.assetId,
          relatedAssetIds: rejectedReqs.map((r) => r.assetId),
          relatedRequestIds: rejectedReqs.map((r) => r.id),
          grants,
          auditLogs,
          contributions,
          summary: `${sample.vendorName} received ${rejectedReqs.length} rejected access requests within 7 days.`,
          detectedAt: latestRejected.rejectedAt ?? latestRejected.createdAt,
          storedStates,
        }),
      );
    }

    // Rule 4: Unusual Access Request Timing (outside 06:00-20:00 local plant hours)
    const offHoursReqs = vendorRequests.filter(
      (r) =>
        isOutsideOperatingHours(r.createdAt) || isOutsideOperatingHours(r.requestedStart),
    );
    if (offHoursReqs.length > 0) {
      const latestOffHours = offHoursReqs[offHoursReqs.length - 1];
      const includesHighRisk = offHoursReqs.some((r) => {
        const asset = getMockAssetById(r.assetId);
        return asset ? isHighRiskAsset(asset.riskLevel) : false;
      });
      const contributions: ScoreContribution[] = [
        {
          ruleId: 'RULE_4_OFF_HOURS_REQUEST',
          ruleName: getRuleDisplayName('RULE_4_OFF_HOURS_REQUEST'),
          points: 20,
          rationale: `${offHoursReqs.length} request(s) submitted or scheduled outside standard plant hours (${String(PLANT_OPERATING_HOURS.startHour).padStart(2, '0')}:00–${String(PLANT_OPERATING_HOURS.endHour).padStart(2, '0')}:00). Informational only; not classified as malicious by default.`,
        },
      ];
      if (includesHighRisk) {
        contributions.push({
          ruleId: 'RULE_4_OFF_HOURS_REQUEST',
          ruleName: 'Off-Hours High-Risk Asset',
          points: 15,
          rationale: 'After-hours request involves a high-risk asset (PLC-07 or HMI-02).',
        });
      }

      alerts.push(
        buildAlertFromRule({
          id: `ALT-R4-${vendorId}`,
          ruleId: 'RULE_4_OFF_HOURS_REQUEST',
          vendorId,
          vendorName: sample.vendorName,
          vendorOrganization: sample.vendorOrganization,
          primaryAssetId: latestOffHours.assetId,
          relatedAssetIds: offHoursReqs.map((r) => r.assetId),
          relatedRequestIds: offHoursReqs.map((r) => r.id),
          grants,
          auditLogs,
          contributions,
          summary: `${sample.vendorName} has ${offHoursReqs.length} request(s) outside normal operating hours (${String(PLANT_OPERATING_HOURS.startHour).padStart(2, '0')}:00–${String(PLANT_OPERATING_HOURS.endHour).padStart(2, '0')}:00). Requires operational context.`,
          detectedAt: latestOffHours.createdAt,
          storedStates,
        }),
      );
    }

    // Rule 5: Suspicious Request Pattern (>= 2 different sensitive assets within 2 hours)
    const crossAssetIds = new Set<string>();
    const crossAssetsTouched = new Set<string>();
    for (let i = 0; i < vendorRequests.length; i++) {
      const startMs = Date.parse(vendorRequests[i].createdAt);
      const cluster = vendorRequests.filter((r) => {
        const ts = Date.parse(r.createdAt);
        return ts >= startMs && ts <= startMs + TWO_HOURS_MS;
      });
      const distinctAssets = new Set(cluster.map((r) => r.assetId));
      if (distinctAssets.size >= 2) {
        cluster.forEach((r) => {
          crossAssetIds.add(r.id);
          crossAssetsTouched.add(r.assetId);
        });
      }
    }
    if (crossAssetIds.size >= 2 && crossAssetsTouched.size >= 2) {
      const patternReqs = vendorRequests.filter((r) => crossAssetIds.has(r.id));
      const latestReq = patternReqs[patternReqs.length - 1];
      const touchesHighRisk = [...crossAssetsTouched].some((assetId) => {
        const asset = getMockAssetById(assetId);
        return asset ? isHighRiskAsset(asset.riskLevel) : false;
      });
      const vendorRefusals = auditLogs.filter(
        (entry) => entry.actorId === vendorId && entry.outcome === 'refused',
      );

      const contributions: ScoreContribution[] = [
        {
          ruleId: 'RULE_5_CROSS_ASSET_PATTERN',
          ruleName: getRuleDisplayName('RULE_5_CROSS_ASSET_PATTERN'),
          points: 40,
          rationale: `Requests across ${crossAssetsTouched.size} distinct assets within a 2-hour window.`,
        },
      ];
      if (touchesHighRisk) {
        contributions.push({
          ruleId: 'RULE_2_REPEATED_HIGH_RISK',
          ruleName: 'High-Risk Asset in Sequence',
          points: 20,
          rationale: 'Multi-asset sequence includes a high-risk controller (PLC-07 / HMI-02).',
        });
      }
      if (vendorRefusals.length > 0) {
        contributions.push({
          ruleId: 'RULE_5_CROSS_ASSET_PATTERN',
          ruleName: 'Associated Policy Refusals',
          points: 15,
          rationale: `${vendorRefusals.length} refused audit event(s) linked to this vendor.`,
        });
      }

      alerts.push(
        buildAlertFromRule({
          id: `ALT-R5-${vendorId}`,
          ruleId: 'RULE_5_CROSS_ASSET_PATTERN',
          vendorId,
          vendorName: sample.vendorName,
          vendorOrganization: sample.vendorOrganization,
          primaryAssetId: latestReq.assetId,
          relatedAssetIds: [...crossAssetsTouched],
          relatedRequestIds: patternReqs.map((r) => r.id),
          grants,
          auditLogs,
          contributions,
          summary: `${sample.vendorName} requested access across ${crossAssetsTouched.size} distinct assets within a 2-hour window.`,
          detectedAt: latestReq.createdAt,
          storedStates,
        }),
      );
    }
  }

  // Record audit event once per newly generated alert ID (deferred via microtask to avoid state mutation during render).
  const persistedAlertAuditIds = new Set(
    auditLogs
      .filter((entry) => entry.action === 'security_alert_generated')
      .map((entry) => entry.targetId),
  );
  const alertsToAudit = alerts.filter(
    (alert) => !persistedAlertAuditIds.has(alert.id) && !sessionAuditedAlertIds.has(alert.id),
  );
  if (alertsToAudit.length > 0) {
    for (const alert of alertsToAudit) {
      sessionAuditedAlertIds.add(alert.id);
    }
    queueMicrotask(() => {
      for (const alert of alertsToAudit) {
        recordSecurityAuditEvent({
          action: 'security_alert_generated',
          actorId: 'system-security-intel',
          actorName: 'Security Intelligence Engine',
          actorRole: 'system',
          alertId: alert.id,
          assetId: alert.assetId,
          severity: alert.riskCategory === 'high' ? 'critical' : 'warning',
          summary: `Generated ${alert.riskCategory.toUpperCase()} risk alert ${alert.id} (${alert.alertType}, score ${alert.riskScore}/100) for ${alert.vendorName}.`,
        });
      }
    });
  }

  return alerts.sort((a, b) => {
    if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
    return Date.parse(b.detectedAt) - Date.parse(a.detectedAt);
  });
}

export function buildAlertTimeline(
  alert: SecurityAlert,
  nowMs: number = Date.now(),
): SecurityTimelineItem[] {
  const requests = getAllSupervisorRequests().filter((r) =>
    alert.relatedRequestIds.includes(r.id),
  );
  const grants = getAllPlantGrants(nowMs).filter(
    (g) =>
      alert.relatedGrantIds.includes(g.id) ||
      alert.relatedRequestIds.includes(g.requestId),
  );
  const auditLogs = getAuditLogEntries().filter((a) =>
    alert.relatedAuditIds.includes(a.id),
  );

  const items: SecurityTimelineItem[] = [];

  for (const req of requests) {
    const asset = getMockAssetById(req.assetId);
    items.push({
      id: `tl-req-${req.id}`,
      timestamp: req.createdAt,
      eventType: 'request',
      title: `Access Request ${req.id} Submitted`,
      actor: `${req.vendorName} (${req.vendorOrganization})`,
      detail: `${asset?.code ?? req.assetId} (${asset?.name ?? ''}) — ${req.purpose}`,
      statusLabel: req.status,
    });

    req.approvals.forEach((approval, idx) => {
      items.push({
        id: `tl-app-${req.id}-${idx}`,
        timestamp: approval.approvedAt,
        eventType: 'approval',
        title: `Supervisor Approval ${idx + 1}/${req.requiredApprovals} on ${req.id}`,
        actor: `${approval.supervisorName}${approval.shift ? ` (${approval.shift})` : ''}`,
        detail: approval.note ?? 'Approval recorded.',
      });
    });

    if (req.status === 'rejected' && req.rejectedAt) {
      items.push({
        id: `tl-rej-${req.id}`,
        timestamp: req.rejectedAt,
        eventType: 'rejection',
        title: `Request ${req.id} Rejected`,
        actor: req.rejectedBy ?? 'Supervisor',
        detail: req.rejectionReason ?? 'Rejected during supervisor review.',
      });
    }
  }

  for (const grant of grants) {
    items.push({
      id: `tl-grn-${grant.id}`,
      timestamp: grant.createdAt,
      eventType: 'grant',
      title: `Access Grant ${grant.id} Issued`,
      actor: grant.approvedBy.join(' & '),
      detail: `${grant.assetCode} (${grant.assetName}) · Status: ${grant.computedStatus}`,
      statusLabel: grant.computedStatus,
    });

    if (grant.isRevoked && grant.revokedAt) {
      items.push({
        id: `tl-rev-${grant.id}`,
        timestamp: grant.revokedAt,
        eventType: 'revocation',
        title: `Access Grant ${grant.id} Revoked`,
        actor: grant.revokedBy ?? 'Supervisor',
        detail: grant.revocationReason ?? 'Grant revoked.',
      });
    }
  }

  for (const entry of auditLogs) {
    if (entry.action === 'security_alert_generated') continue;
    items.push({
      id: `tl-aud-${entry.id}`,
      timestamp: entry.timestamp,
      eventType: 'audit',
      title: `Audit: ${entry.action}`,
      actor: `${entry.actorName} (${entry.actorRole})`,
      detail: entry.reason ?? entry.summary,
      statusLabel: entry.outcome,
    });
  }

  return items.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

export function computeSecurityInsights(
  alerts: readonly SecurityAlert[],
): SecurityInsights {
  const assetCounts = new Map<string, number>();
  const vendorStats = new Map<
    string,
    { vendorId: string; vendorName: string; vendorOrganization: string; alertCount: number; maxRiskScore: number }
  >();
  const categoryCounts = new Map<SecurityRuleId, number>();

  for (const alert of alerts) {
    for (const assetId of alert.relatedAssetIds) {
      assetCounts.set(assetId, (assetCounts.get(assetId) ?? 0) + 1);
    }

    const existingVendor = vendorStats.get(alert.vendorId);
    if (existingVendor) {
      existingVendor.alertCount += 1;
      existingVendor.maxRiskScore = Math.max(existingVendor.maxRiskScore, alert.riskScore);
    } else {
      vendorStats.set(alert.vendorId, {
        vendorId: alert.vendorId,
        vendorName: alert.vendorName,
        vendorOrganization: alert.vendorOrganization,
        alertCount: 1,
        maxRiskScore: alert.riskScore,
      });
    }

    categoryCounts.set(alert.ruleId, (categoryCounts.get(alert.ruleId) ?? 0) + 1);
  }

  const allAssets = listMockAssets();
  const mostFlaggedAssets = [...assetCounts.entries()]
    .map(([assetId, alertCount]) => {
      const asset = allAssets.find((a) => a.id === assetId);
      return {
        assetId,
        assetCode: asset?.code ?? assetId,
        assetName: asset?.name ?? 'Unknown Asset',
        riskLevel: asset?.riskLevel ?? ('medium' as const),
        alertCount,
      };
    })
    .sort((a, b) => b.alertCount - a.alertCount);

  const vendorsWithRepeatedActivity = [...vendorStats.values()].sort(
    (a, b) => b.alertCount - a.alertCount || b.maxRiskScore - a.maxRiskScore,
  );

  const mostCommonCategories = [...categoryCounts.entries()]
    .map(([ruleId, count]) => ({
      ruleId,
      label: getRuleDisplayName(ruleId),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const recentHighRiskEvents = alerts
    .filter((a) => a.riskCategory === 'high')
    .sort((a, b) => Date.parse(b.detectedAt) - Date.parse(a.detectedAt))
    .slice(0, 5);

  return {
    mostFlaggedAssets,
    vendorsWithRepeatedActivity,
    mostCommonCategories,
    recentHighRiskEvents,
  };
}

function verifyInvestigator(
  actor: User | null,
  alertId: string,
): { authorized: boolean; error?: string } {
  if (
    !actor ||
    actor.status !== 'active' ||
    !hasPermission(actor.role, 'security:investigate')
  ) {
    const err =
      'Only active supervisors or plant administrators can investigate or resolve security alerts.';
    recordSecurityAuditEvent({
      action: 'security_unauthorized_access',
      actorId: actor?.id,
      actorName: actor?.name ?? 'Unknown Actor',
      actorRole: actor?.role ?? 'system',
      alertId,
      summary: `Refused unauthorized security alert action on ${alertId} by ${actor?.name ?? 'unknown actor'}.`,
      reason: err,
    });
    return { authorized: false, error: err };
  }
  return { authorized: true };
}

export async function startAlertInvestigation(
  alertId: string,
  actor: User | null,
): Promise<SecurityAlertActionResult> {
  const auth = verifyInvestigator(actor, alertId);
  if (!auth.authorized || !actor) {
    return { success: false, error: auth.error };
  }

  const alerts = evaluateSecurityAlerts();
  const target = alerts.find((a) => a.id === alertId);
  if (!target) {
    return { success: false, error: `Security alert ${alertId} was not found.` };
  }

  const { data, error } = await supabase.rpc('update_security_alert_state', {
    p_alert_id: target.id,
    p_action: 'investigating',
    p_note: null,
    p_asset_id: target.assetId ?? null,
    p_alert_type: target.alertType,
  });

  await hydrateAuthenticatedData(actor.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as { success?: boolean; error?: string } | null;
  if (!payload?.success) {
    return { success: false, error: payload?.error ?? 'Failed to start investigation.' };
  }

  const updated = evaluateSecurityAlerts().find((a) => a.id === alertId);
  return { success: true, alert: updated };
}

export async function resolveSecurityAlert(
  alertId: string,
  actor: User | null,
  explanation: string,
): Promise<SecurityAlertActionResult> {
  const auth = verifyInvestigator(actor, alertId);
  if (!auth.authorized || !actor) {
    return { success: false, error: auth.error };
  }

  const trimmed = explanation.trim();
  if (trimmed.length < 10) {
    return {
      success: false,
      error: 'A resolution explanation (at least 10 characters) is required.',
    };
  }

  const alerts = evaluateSecurityAlerts();
  const target = alerts.find((a) => a.id === alertId);
  if (!target) {
    return { success: false, error: `Security alert ${alertId} was not found.` };
  }

  const { data, error } = await supabase.rpc('update_security_alert_state', {
    p_alert_id: target.id,
    p_action: 'resolved',
    p_note: trimmed,
    p_asset_id: target.assetId ?? null,
    p_alert_type: target.alertType,
  });

  await hydrateAuthenticatedData(actor.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as { success?: boolean; error?: string } | null;
  if (!payload?.success) {
    return { success: false, error: payload?.error ?? 'Failed to resolve security alert.' };
  }

  const updated = evaluateSecurityAlerts().find((a) => a.id === alertId);
  return { success: true, alert: updated };
}

export async function dismissSecurityAlert(
  alertId: string,
  actor: User | null,
  explanation: string,
): Promise<SecurityAlertActionResult> {
  const auth = verifyInvestigator(actor, alertId);
  if (!auth.authorized || !actor) {
    return { success: false, error: auth.error };
  }

  const trimmed = explanation.trim();
  if (trimmed.length < 10) {
    return {
      success: false,
      error: 'A dismissal explanation (at least 10 characters) is required.',
    };
  }

  const alerts = evaluateSecurityAlerts();
  const target = alerts.find((a) => a.id === alertId);
  if (!target) {
    return { success: false, error: `Security alert ${alertId} was not found.` };
  }

  const { data, error } = await supabase.rpc('update_security_alert_state', {
    p_alert_id: target.id,
    p_action: 'dismissed',
    p_note: trimmed,
    p_asset_id: target.assetId ?? null,
    p_alert_type: target.alertType,
  });

  await hydrateAuthenticatedData(actor.role);

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as { success?: boolean; error?: string } | null;
  if (!payload?.success) {
    return { success: false, error: payload?.error ?? 'Failed to dismiss security alert.' };
  }

  const updated = evaluateSecurityAlerts().find((a) => a.id === alertId);
  return { success: true, alert: updated };
}
