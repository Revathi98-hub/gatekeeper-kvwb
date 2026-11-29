import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/common';
import { useAuth } from '../hooks';
import type { Permission, UserRole } from '../types';
import { ROUTES, canAccessRoute, hasPermission } from '../utils';

export interface ProtectedRouteProps {
  allowedRoles: readonly UserRole[];
  requiredPermission?: Permission;
}

export function ProtectedRoute({
  allowedRoles,
  requiredPermission,
}: ProtectedRouteProps) {
  const { currentUser, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState variant="fullscreen" label="Verifying access policy..." />;
  }

  if (!isAuthenticated || !currentUser || currentUser.status !== 'active') {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  const roleAllowed = canAccessRoute(currentUser.role, allowedRoles);
  const permissionAllowed = requiredPermission
    ? hasPermission(currentUser.role, requiredPermission)
    : true;

  if (!roleAllowed || !permissionAllowed) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return <Outlet />;
}
