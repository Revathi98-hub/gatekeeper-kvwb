import type { AssetRiskLevel } from './asset';

export type SecurityRuleId =
  | 'RULE_1_BURST_REQUESTS'
  | 'RULE_2_REPEATED_HIGH_RISK'
  | 'RULE_3_REPEATED_REJECTIONS'
  | 'RULE_4_OFF_HOURS_REQUEST'
  | 'RULE_5_CROSS_ASSET_PATTERN';

export type SecurityRiskCategory = 'low' | 'medium' | 'high';

export type SecurityAlertStatus =
  | 'open'
  | 'investigating'
  | 'resolved'
  | 'dismissed';

export interface ScoreContribution {
  ruleId: SecurityRuleId;
  ruleName: string;
  points: number;
  rationale: string;
}

export interface SecurityTimelineItem {
  id: string;
  timestamp: string;
  eventType: 'request' | 'approval' | 'rejection' | 'grant' | 'revocation' | 'audit';
  title: string;
  actor: string;
  detail: string;
  statusLabel?: string;
}

export interface SecurityAlert {
  id: string;
  ruleId: SecurityRuleId;
  alertType: string;
  vendorId: string;
  vendorName: string;
  vendorOrganization: string;
  assetId?: string;
  assetCode?: string;
  assetName?: string;
  relatedAssetIds: readonly string[];
  relatedRequestIds: readonly string[];
  relatedGrantIds: readonly string[];
  relatedAuditIds: readonly string[];
  riskScore: number;
  riskCategory: SecurityRiskCategory;
  scoreBreakdown: readonly ScoreContribution[];
  summary: string;
  detectedAt: string;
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

export interface SecurityInsights {
  mostFlaggedAssets: readonly {
    assetId: string;
    assetCode: string;
    assetName: string;
    riskLevel: AssetRiskLevel;
    alertCount: number;
  }[];
  vendorsWithRepeatedActivity: readonly {
    vendorId: string;
    vendorName: string;
    vendorOrganization: string;
    alertCount: number;
    maxRiskScore: number;
  }[];
  mostCommonCategories: readonly {
    ruleId: SecurityRuleId;
    label: string;
    count: number;
  }[];
  recentHighRiskEvents: readonly SecurityAlert[];
}
