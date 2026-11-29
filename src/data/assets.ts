import type { IndustrialAsset } from '../types';

export const MOCK_ASSETS: readonly IndustrialAsset[] = [
  {
    id: 'asset-plc-03',
    code: 'PLC-03',
    name: 'Filter backwash',
    subsystem: 'Filtration & Clarification',
    zone: 'OT Zone B · Rapid Sand Filters',
    riskLevel: 'medium',
    protocol: 'Modbus TCP / Encrypted VPN Jump',
    requiresSupervisorNote: false,
    maxGrantHours: 4,
    status: 'online',
    description:
      'Controls automated filter backwash sequencing, differential pressure valves, and scour blowers.',
  },
  {
    id: 'asset-plc-05',
    code: 'PLC-05',
    name: 'Intake pumps',
    subsystem: 'Raw Water Intake',
    zone: 'OT Zone A · River Pump Station',
    riskLevel: 'medium',
    protocol: 'EtherNet/IP / Bastion Session',
    requiresSupervisorNote: false,
    maxGrantHours: 4,
    status: 'online',
    description:
      'Governs variable frequency drives (VFDs) and intake screen controls for raw water feed.',
  },
  {
    id: 'asset-plc-07',
    code: 'PLC-07',
    name: 'Chlorine dosing',
    subsystem: 'Chemical Disinfection',
    zone: 'OT Zone C · Chemical Feed Building',
    riskLevel: 'high',
    protocol: 'OPC-UA / Supervised Jump Host',
    requiresSupervisorNote: true,
    maxGrantHours: 2,
    status: 'restricted',
    description:
      'Safety-critical controller regulating chlorine residual dosing pumps and leak interlocks.',
  },
  {
    id: 'asset-hmi-02',
    code: 'HMI-02',
    name: 'Operator screen',
    subsystem: 'SCADA Supervisory Control',
    zone: 'Central Control Room · Console 02',
    riskLevel: 'high',
    protocol: 'RDP over MFA Bastion',
    requiresSupervisorNote: true,
    maxGrantHours: 2,
    status: 'restricted',
    description:
      'Primary plant operator SCADA terminal with supervisory override and alarm acknowledgment privileges.',
  },
];
