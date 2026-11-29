import type { LucideIcon } from 'lucide-react';
import type { Permission, UserRole } from './auth';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  allowedRoles: readonly UserRole[];
  requiredPermission?: Permission;
  badgeText?: string;
}

export interface NavSection {
  id: string;
  title: string;
  items: readonly NavItem[];
}
