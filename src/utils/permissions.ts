import type { Permission, RoleDefinition, UserRole } from '../types';
import { ROUTES } from './constants';

export const ROLE_CONFIG: Record<UserRole, RoleDefinition> = {
  vendor: {
    role: 'vendor',
    label: 'Vendor',
    description: 'External contractor requesting time-bounded OT maintenance access.',
    defaultRoute: ROUTES.VENDOR.DASHBOARD,
    permissions: [
      'dashboard:vendor',
      'request:create',
      'request:view_own',
      'grant:view_own',
    ],
  },
  supervisor: {
    role: 'supervisor',
    label: 'Supervisor',
    description: 'Shift operations supervisor reviewing, approving, and revoking access.',
    defaultRoute: ROUTES.SUPERVISOR.DASHBOARD,
    permissions: [
      'dashboard:supervisor',
      'request:view_all',
      'request:approve',
      'request:deny',
      'grant:view_all',
      'grant:revoke',
      'audit:view',
      'security:view',
      'security:investigate',
    ],
  },
  admin: {
    role: 'admin',
    label: 'Admin',
    description: 'Plant administrator governing users, OT assets, and audit integrity.',
    defaultRoute: ROUTES.ADMIN.DASHBOARD,
    permissions: [
      'dashboard:admin',
      'request:view_all',
      'grant:view_all',
      'grant:revoke',
      'audit:view',
      'security:view',
      'security:investigate',
      'users:manage',
      'assets:manage',
    ],
  },
};

export function getRoleDefinition(role: UserRole): RoleDefinition {
  return ROLE_CONFIG[role];
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_CONFIG[role].label;
}

export function getDefaultRouteForRole(role: UserRole): string {
  return ROLE_CONFIG[role].defaultRoute;
}

export function hasPermission(
  role: UserRole | null | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  return ROLE_CONFIG[role].permissions.includes(permission);
}

export function hasAnyPermission(
  role: UserRole | null | undefined,
  permissions: readonly Permission[],
): boolean {
  if (!role) return false;
  return permissions.some((permission) => hasPermission(role, permission));
}

export function canAccessRoute(
  role: UserRole | null | undefined,
  allowedRoles: readonly UserRole[],
): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}
