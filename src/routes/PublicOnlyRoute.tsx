import { Navigate, Outlet } from 'react-router-dom';
import { LoadingState } from '../components/common';
import { useAuth } from '../hooks';
import { getDefaultRouteForRole } from '../utils';

export function PublicOnlyRoute() {
  const { currentUser, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingState variant="fullscreen" label="Checking session..." />;
  }

  if (isAuthenticated && currentUser) {
    return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
  }

  return <Outlet />;
}
