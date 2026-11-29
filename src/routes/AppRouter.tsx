import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks';
import { AppShell, AuthLayout } from '../layouts';
import { AdminAssetsPage } from '../pages/admin/AdminAssetsPage';
import { AdminAuditPage } from '../pages/admin/AdminAuditPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminGrantsPage } from '../pages/admin/AdminGrantsPage';
import { AdminSecurityPage } from '../pages/admin/AdminSecurityPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { NotFoundPage } from '../pages/shared/NotFoundPage';
import { UnauthorizedPage } from '../pages/shared/UnauthorizedPage';
import { SupervisorApprovalsPage } from '../pages/supervisor/SupervisorApprovalsPage';
import { SupervisorAuditPage } from '../pages/supervisor/SupervisorAuditPage';
import { SupervisorDashboardPage } from '../pages/supervisor/SupervisorDashboardPage';
import { SupervisorGrantsPage } from '../pages/supervisor/SupervisorGrantsPage';
import { SupervisorSecurityPage } from '../pages/supervisor/SupervisorSecurityPage';
import { VendorDashboardPage } from '../pages/vendor/VendorDashboardPage';
import { VendorGrantDetailPage } from '../pages/vendor/VendorGrantDetailPage';
import { VendorGrantsPage } from '../pages/vendor/VendorGrantsPage';
import { VendorNewRequestPage } from '../pages/vendor/VendorNewRequestPage';
import { VendorRequestDetailPage } from '../pages/vendor/VendorRequestDetailPage';
import { VendorRequestsPage } from '../pages/vendor/VendorRequestsPage';
import { ROUTES, getDefaultRouteForRole } from '../utils';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';

function RootRedirect() {
  const { currentUser, isAuthenticated } = useAuth();
  if (isAuthenticated && currentUser) {
    return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
  }
  return <Navigate to={ROUTES.LOGIN} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path={ROUTES.ROOT} element={<RootRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['vendor']} />}>
        <Route element={<AppShell />}>
          <Route path={ROUTES.VENDOR.DASHBOARD} element={<VendorDashboardPage />} />
          <Route path={ROUTES.VENDOR.NEW_REQUEST} element={<VendorNewRequestPage />} />
          <Route path={ROUTES.VENDOR.REQUESTS} element={<VendorRequestsPage />} />
          <Route path={ROUTES.VENDOR.REQUEST_DETAIL} element={<VendorRequestDetailPage />} />
          <Route path={ROUTES.VENDOR.GRANTS} element={<VendorGrantsPage />} />
          <Route path={ROUTES.VENDOR.GRANT_DETAIL} element={<VendorGrantDetailPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['supervisor']} />}>
        <Route element={<AppShell />}>
          <Route path={ROUTES.SUPERVISOR.DASHBOARD} element={<SupervisorDashboardPage />} />
          <Route path={ROUTES.SUPERVISOR.APPROVALS} element={<SupervisorApprovalsPage />} />
          <Route path={ROUTES.SUPERVISOR.GRANTS} element={<SupervisorGrantsPage />} />
          <Route path={ROUTES.SUPERVISOR.SECURITY} element={<SupervisorSecurityPage />} />
          <Route path={ROUTES.SUPERVISOR.AUDIT} element={<SupervisorAuditPage />} />
          <Route
            path={ROUTES.SUPERVISOR.AUDIT_LEGACY}
            element={<Navigate to={ROUTES.SUPERVISOR.AUDIT} replace />}
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AppShell />}>
          <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
          <Route path={ROUTES.ADMIN.USERS} element={<AdminUsersPage />} />
          <Route path={ROUTES.ADMIN.ASSETS} element={<AdminAssetsPage />} />
          <Route path={ROUTES.ADMIN.GRANTS} element={<AdminGrantsPage />} />
          <Route path={ROUTES.ADMIN.SECURITY} element={<AdminSecurityPage />} />
          <Route path={ROUTES.ADMIN.AUDIT} element={<AdminAuditPage />} />
          <Route
            path={ROUTES.ADMIN.AUDIT_LEGACY}
            element={<Navigate to={ROUTES.ADMIN.AUDIT} replace />}
          />
        </Route>
      </Route>

      <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
