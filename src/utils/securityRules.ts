import type {
  ScoreContribution,
  SecurityRiskCategory,
  SecurityRuleId,
} from '../types';

/**
 * Configurable normal plant operating hours (local plant time).
 * Requests submitted or scheduled outside [startHour, endHour) are flagged
 * by Rule 4 as informational after-hours activity (not automatically malicious).
 */
export const PLANT_OPERATING_HOURS = {
  startHour: 6,
  endHour: 20,
} as const;

export const RULE_LABELS: Record<SecurityRuleId, string> = {
  RULE_1_BURST_REQUESTS: 'Multiple Requests in Short Period',
  RULE_2_REPEATED_HIGH_RISK: 'Repeated High-Risk Asset Requests',
  RULE_3_REPEATED_REJECTIONS: 'Repeatedly Rejected Requests',
  RULE_4_OFF_HOURS_REQUEST: 'Unusual Access Request Timing',
  RULE_5_CROSS_ASSET_PATTERN: 'Suspicious Multi-Asset Pattern',
};

export function getRuleDisplayName(ruleId: SecurityRuleId): string {
  return RULE_LABELS[ruleId];
}

export function isOutsideOperatingHours(isoTimestamp: string): boolean {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return false;
  const hour = date.getHours();
  return hour < PLANT_OPERATING_HOURS.startHour || hour >= PLANT_OPERATING_HOURS.endHour;
}

export function getSecurityRiskCategory(score: number): SecurityRiskCategory {
  if (score >= 70) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
}

export function calculateRiskScore(
  contributions: readonly ScoreContribution[],
): {
  score: number;
  category: SecurityRiskCategory;
  contributions: ScoreContribution[];
} {
  const seen = new Set<string>();
  const uniqueContributions: ScoreContribution[] = [];

  for (const item of contributions) {
    const dedupeKey = `${item.ruleId}::${item.rationale}`;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      uniqueContributions.push(item);
    }
  }

  const rawScore = uniqueContributions.reduce((sum, item) => sum + item.points, 0);
  const clampedScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  return {
    score: clampedScore,
    category: getSecurityRiskCategory(clampedScore),
    contributions: uniqueContributions,
  };
}
