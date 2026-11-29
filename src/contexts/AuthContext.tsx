import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  authenticateWithCredentials,
  clearStoredAuthSession,
  createDemoSession,
  getBackendSnapshot,
  hydrateDemoDirectory,
  restoreSupabaseSession,
  signOutFromSupabase,
  subscribeBackendStore,
} from '../services';
import type {
  AuthResult,
  AuthSession,
  AuthState,
  CredentialsLoginInput,
  Permission,
} from '../types';
import { hasPermission as checkRolePermission } from '../utils/permissions';

export interface AuthContextValue extends AuthState {
  loginWithCredentials: (input: CredentialsLoginInput) => Promise<AuthResult>;
  loginAsDemoUser: (userId: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Subscribe to backendStore so Realtime & RPC hydrations re-render active views.
  const storeSnapshot = useSyncExternalStore(subscribeBackendStore, getBackendSnapshot);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        await hydrateDemoDirectory();
        const restored = await restoreSupabaseSession();
        if (active) {
          setSession(restored);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  // Keep current user's profile status/details synchronized with live Postgres updates.
  const currentUser = useMemo(() => {
    if (!session?.user) return null;
    const liveProfile = storeSnapshot.users.find((u) => u.id === session.user.id);
    return liveProfile ?? session.user;
  }, [session?.user, storeSnapshot.users]);

  const loginWithCredentials = useCallback(
    async (input: CredentialsLoginInput): Promise<AuthResult> => {
      const result = await authenticateWithCredentials(input);
      if (result.success && result.session) {
        setSession(result.session);
      }
      return result;
    },
    [],
  );

  const loginAsDemoUser = useCallback(async (userId: string): Promise<AuthResult> => {
    const result = await createDemoSession(userId);
    if (result.success && result.session) {
      setSession(result.session);
    }
    return result;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const activeUser = currentUser;
    setSession(null);
    clearStoredAuthSession();
    await signOutFromSupabase(activeUser);
  }, [currentUser]);

  const hasPermission = useCallback(
    (permission: Permission) => checkRolePermission(currentUser?.role, permission),
    [currentUser?.role],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isAuthenticated: session !== null && currentUser !== null,
      isLoading,
      isDemo: session?.isDemo ?? false,
      authMode: session?.authMode ?? null,
      loginWithCredentials,
      loginAsDemoUser,
      logout,
      hasPermission,
    }),
    [
      currentUser,
      session,
      isLoading,
      loginWithCredentials,
      loginAsDemoUser,
      logout,
      hasPermission,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
