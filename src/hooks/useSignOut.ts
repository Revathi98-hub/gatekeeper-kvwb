import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../utils';
import { useAuth } from './useAuth';
import { useLayout } from './useLayout';
import { useToast } from './useToast';

export function useSignOut() {
  const navigate = useNavigate();
  const { isDemo, logout } = useAuth();
  const { closeMobileNav } = useLayout();
  const { showToast } = useToast();

  return useCallback(() => {
    closeMobileNav();
    logout();
    showToast({
      title: isDemo ? 'Demo session ended' : 'Session ended',
      description: 'Returned to the GateKeeper authentication gate.',
      tone: 'info',
    });
    navigate(ROUTES.LOGIN, { replace: true });
  }, [closeMobileNav, isDemo, logout, navigate, showToast]);
}
