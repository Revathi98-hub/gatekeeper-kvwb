import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from '../../components/common';
import { useAuth } from '../../hooks';
import { ROUTES, getDefaultRouteForRole, getRoleLabel } from '../../utils';

export function UnauthorizedPage() {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();

  const fallbackPath = currentUser
    ? getDefaultRouteForRole(currentUser.role)
    : ROUTES.LOGIN;

  return (
    <div className="flex min-h-screen items-center justify-center bg-workspace px-4">
      <div className="gk-card w-full max-w-md p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-inset ring-red-200">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          {currentUser
            ? `Your active role (${getRoleLabel(currentUser.role)}) does not have permission to open this operational route.`
            : 'Authentication is required to access GateKeeper operational routes.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <PrimaryButton onClick={() => navigate(fallbackPath)}>
            {currentUser ? 'Return to Dashboard' : 'Go to Login'}
          </PrimaryButton>
          {currentUser && (
            <SecondaryButton
              onClick={() => {
                logout();
                navigate(ROUTES.LOGIN);
              }}
            >
              Sign out
            </SecondaryButton>
          )}
        </div>
      </div>
    </div>
  );
}
