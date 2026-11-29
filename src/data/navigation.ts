import {
  ClipboardCheck,
  Cpu,
  FileClock,
  FilePlus2,
  KeyRound,
  LayoutDashboard,
  Radar,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { NavItem, NavSection, UserRole } from '../types';
import { ROUTES } from '../utils/constants';
import { canAccessRoute, hasPermission } from '../utils/permissions';

export const NAVIGATION_SECTIONS: readonly NavSection[] = [
  {
    id: 'vendor-nav',
    title: 'Vendor Portal',
    items: [
      {
        id: 'vendor-dashboard',
        label: 'Overview',
        path: ROUTES.VENDOR.DASHBOARD,
        icon: LayoutDashboard,
        allowedRoles: ['vendor'],
        requiredPermission: 'dashboard:vendor',
      },
      {
        id: 'vendor-new-request',
        label: 'Request Access',
        path: ROUTES.VENDOR.NEW_REQUEST,
        icon: FilePlus2,
        allowedRoles: ['vendor'],
        requiredPermission: 'request:create',
      },
      {
        id: 'vendor-requests',
        label: 'My Requests',
        path: ROUTES.VENDOR.REQUESTS,
        icon: FileClock,
        allowedRoles: ['vendor'],
        requiredPermission: 'request:view_own',
      },
      {
        id: 'vendor-grants',
        label: 'My Grants',
        path: ROUTES.VENDOR.GRANTS,
        icon: KeyRound,
        allowedRoles: ['vendor'],
        requiredPermission: 'grant:view_own',
      },
    ],
  },
  {
    id: 'supervisor-nav',
    title: 'Supervisor Portal',
    items: [
      {
        id: 'supervisor-dashboard',
        label: 'Overview',
        path: ROUTES.SUPERVISOR.DASHBOARD,
        icon: LayoutDashboard,
        allowedRoles: ['supervisor'],
        requiredPermission: 'dashboard:supervisor',
      },
      {
        id: 'supervisor-approvals',
        label: 'Approval Queue',
        path: ROUTES.SUPERVISOR.APPROVALS,
        icon: ClipboardCheck,
        allowedRoles: ['supervisor'],
        requiredPermission: 'request:approve',
      },
      {
        id: 'supervisor-grants',
        label: 'Manage Grants',
        path: ROUTES.SUPERVISOR.GRANTS,
        icon: ShieldAlert,
        allowedRoles: ['supervisor'],
        requiredPermission: 'grant:view_all',
      },
      {
        id: 'supervisor-security',
        label: 'Security Intelligence',
        path: ROUTES.SUPERVISOR.SECURITY,
        icon: Radar,
        allowedRoles: ['supervisor'],
        requiredPermission: 'security:view',
      },
      {
        id: 'supervisor-audit',
        label: 'Audit Logs',
        path: ROUTES.SUPERVISOR.AUDIT,
        icon: ScrollText,
        allowedRoles: ['supervisor'],
        requiredPermission: 'audit:view',
      },
    ],
  },
  {
    id: 'admin-nav',
    title: 'Administration',
    items: [
      {
        id: 'admin-dashboard',
        label: 'Overview',
        path: ROUTES.ADMIN.DASHBOARD,
        icon: LayoutDashboard,
        allowedRoles: ['admin'],
        requiredPermission: 'dashboard:admin',
      },
      {
        id: 'admin-users',
        label: 'Users',
        path: ROUTES.ADMIN.USERS,
        icon: Users,
        allowedRoles: ['admin'],
        requiredPermission: 'users:manage',
      },
      {
        id: 'admin-assets',
        label: 'Assets',
        path: ROUTES.ADMIN.ASSETS,
        icon: Cpu,
        allowedRoles: ['admin'],
        requiredPermission: 'assets:manage',
      },
      {
        id: 'admin-grants',
        label: 'Access Grants',
        path: ROUTES.ADMIN.GRANTS,
        icon: ShieldCheck,
        allowedRoles: ['admin'],
        requiredPermission: 'grant:view_all',
      },
      {
        id: 'admin-security',
        label: 'Security Intelligence',
        path: ROUTES.ADMIN.SECURITY,
        icon: Radar,
        allowedRoles: ['admin'],
        requiredPermission: 'security:view',
      },
      {
        id: 'admin-audit',
        label: 'Audit Logs',
        path: ROUTES.ADMIN.AUDIT,
        icon: ScrollText,
        allowedRoles: ['admin'],
        requiredPermission: 'audit:view',
      },
    ],
  },
];

export function getNavigationForRole(role: UserRole | null | undefined): NavSection[] {
  if (!role) return [];

  return NAVIGATION_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      const roleAllowed = canAccessRoute(role, item.allowedRoles);
      const permissionAllowed = item.requiredPermission
        ? hasPermission(role, item.requiredPermission)
        : true;
      return roleAllowed && permissionAllowed;
    }),
  })).filter((section) => section.items.length > 0);
}

export interface ActiveNavMatch {
  sectionTitle: string;
  item: NavItem;
}

export function findNavMatchByPath(pathname: string): ActiveNavMatch | null {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  for (const section of NAVIGATION_SECTIONS) {
    const matched = section.items.find((item) => item.path === normalizedPath);
    if (matched) {
      return {
        sectionTitle: section.title,
        item: matched,
      };
    }
  }

  if (
    normalizedPath.startsWith(`${ROUTES.VENDOR.REQUESTS}/`) &&
    normalizedPath !== ROUTES.VENDOR.NEW_REQUEST
  ) {
    const requestsItem = NAVIGATION_SECTIONS[0]?.items.find(
      (item) => item.path === ROUTES.VENDOR.REQUESTS,
    );
    if (requestsItem) {
      return {
        sectionTitle: NAVIGATION_SECTIONS[0].title,
        item: requestsItem,
      };
    }
  }

  if (normalizedPath.startsWith(`${ROUTES.VENDOR.GRANTS}/`)) {
    const grantsItem = NAVIGATION_SECTIONS[0]?.items.find(
      (item) => item.path === ROUTES.VENDOR.GRANTS,
    );
    if (grantsItem) {
      return {
        sectionTitle: NAVIGATION_SECTIONS[0].title,
        item: grantsItem,
      };
    }
  }

  return null;
}
