export const BRAND = {
  appName: 'GATEKEEPER',
  tagline: 'Secure Access. Controlled Operations.',
  description: 'Industrial Access Governance Platform.',
  organization: 'Kestrel Valley Water Board (KVWB)',
  organizationShort: 'KVWB',
  facilityName: 'Kestrel Valley Water Treatment Facility',
  phaseLabel: 'Phase 1 · Architecture & Design System',
} as const;

export const ROUTES = {
  ROOT: '/',
  LOGIN: '/login',
  UNAUTHORIZED: '/unauthorized',
  VENDOR: {
    DASHBOARD: '/vendor/dashboard',
    REQUESTS: '/vendor/requests',
    REQUEST_DETAIL: '/vendor/requests/:requestId',
    NEW_REQUEST: '/vendor/requests/new',
    GRANTS: '/vendor/grants',
    GRANT_DETAIL: '/vendor/grants/:grantId',
  },
  SUPERVISOR: {
    DASHBOARD: '/supervisor/dashboard',
    APPROVALS: '/supervisor/approvals',
    GRANTS: '/supervisor/grants',
    SECURITY: '/supervisor/security-intelligence',
    AUDIT: '/supervisor/audit-logs',
    AUDIT_LEGACY: '/supervisor/audit',
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    USERS: '/admin/users',
    ASSETS: '/admin/assets',
    GRANTS: '/admin/grants',
    SECURITY: '/admin/security-intelligence',
    AUDIT: '/admin/audit-logs',
    AUDIT_LEGACY: '/admin/audit',
  },
} as const;
