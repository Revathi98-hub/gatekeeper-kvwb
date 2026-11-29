import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { PrimaryButton } from '../../components/common';
import { useAuth } from '../../hooks';
import { ROUTES, getDefaultRouteForRole } from '../../utils';

export function NotFoundPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const homePath = currentUser ? getDefaultRouteForRole(currentUser.role) : ROUTES.LOGIN;

  return (
    <div className="flex min-h-screen items-center justify-center bg-workspace px-4">
      <div className="gk-card w-full max-w-md p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
          404 · Route Not Found
        </p>
        <h1 className="mt-1 text-lg font-semibold text-slate-900">Page Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested GateKeeper route does not exist in this workspace.
        </p>
        <div className="mt-6 flex justify-center">
          <PrimaryButton onClick={() => navigate(homePath)}>
            {currentUser ? 'Return to Workspace' : 'Go to Login'}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
