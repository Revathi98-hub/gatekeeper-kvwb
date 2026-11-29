export type AssetRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type AssetOperationalStatus = 'online' | 'maintenance' | 'restricted';

export interface IndustrialAsset {
  id: string;
  code: string;
  name: string;
  subsystem: string;
  zone: string;
  riskLevel: AssetRiskLevel;
  protocol: string;
  requiresSupervisorNote: boolean;
  maxGrantHours: number;
  status: AssetOperationalStatus;
  description: string;
}
