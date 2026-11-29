import { supabase } from '../lib/supabase';
import type {
  AuthMode,
  AuthResult,
  AuthSession,
  CredentialsLoginInput,
  User,
  UserRole,
} from '../types';
import {
  clearAuthenticatedData,
  getBackendSnapshot,
  hydrateAuthenticatedData,
  mapProfileRow,
  startRealtimeSync,
} from './backendStore';
import { recordAuthAuditEvent } from './mockAuditService';
import { getMockUserById, listMockUsers, listMockUsersByRole } from './mockRegistryService';

const AUTH_MODE_STORAGE_KEY = 'gatekeeper_kvwb_auth_mode';
const REMEMBERED_EMAIL_KEY = 'gatekeeper_kvwb_remembered_email';
const DEMO_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const STANDARD_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const DEMO_ACCOUNT_PASSWORD =
  (import.meta.env.VITE_DEMO_ACCOUNT_PASSWORD as string | undefined) || 'GateKeeper!2026';

export function findMockUserById(userId: string): User | undefined {
  return (
    getMockUserById(userId) ??
    getBackendSnapshot().demoIdentities.find((user) => user.id === userId)
  );
}

export function findMockUserByEmail(email: string): User | undefined {
  const normalized = email.trim().toLowerCase();
  return listMockUsers().find((user) => user.email.toLowerCase() === normalized);
}

export function getMockUsersByRole(role: UserRole): User[] {
  const hydrated = listMockUsersByRole(role);
  if (hydrated.length > 0) return hydrated;
  return getBackendSnapshot().demoIdentities.filter((user) => user.role === role);
}

export function getDemoUsersByRole(role: UserRole): User[] {
  return getBackendSnapshot().demoIdentities.filter((user) => user.role === role);
}

function readStoredAuthMode(): AuthMode {
  try {
    const val = window.localStorage.getItem(AUTH_MODE_STORAGE_KEY);
    return val === 'demo' ? 'demo' : 'standard';
  } catch {
    return 'standard';
  }
}

function writeStoredAuthMode(mode: AuthMode | null): void {
  try {
    if (!mode) {
      window.localStorage.removeItem(AUTH_MODE_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(AUTH_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors in restricted browser environments.
  }
}

export function clearStoredAuthSession(): void {
  writeStoredAuthMode(null);
  clearAuthenticatedData();
}

export function persistAuthSession(session: AuthSession | null): void {
  if (!session) {
    clearStoredAuthSession();
    return;
  }
  writeStoredAuthMode(session.authMode);
}

export function getStoredAuthSession(): AuthSession | null {
  return null;
}

function buildSession(user: User, authMode: AuthMode): AuthSession {
  const now = Date.now();
  const ttl = authMode === 'demo' ? DEMO_SESSION_TTL_MS : STANDARD_SESSION_TTL_MS;
  return {
    user,
    isDemo: authMode === 'demo',
    authMode,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttl).toISOString(),
  };
}

async function fetchProfileForAuthUser(authUserId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_user_id', authUserId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  return mapProfileRow(data as Parameters<typeof mapProfileRow>[0]);
}

export async function restoreSupabaseSession(): Promise<AuthSession | null> {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.user) {
      return null;
    }

    const profile = await fetchProfileForAuthUser(session.user.id);
    if (!profile || profile.status !== 'active') {
      await supabase.auth.signOut();
      clearStoredAuthSession();
      return null;
    }

    const authMode = readStoredAuthMode();
    await hydrateAuthenticatedData(profile.role);
    startRealtimeSync(profile.role);

    return buildSession(profile, authMode);
  } catch {
    return null;
  }
}

export async function createDemoSession(userId: string): Promise<AuthResult> {
  const candidate = findMockUserById(userId);
  if (!candidate) {
    return {
      success: false,
      error: 'Selected demo identity is unavailable.',
    };
  }

  if (candidate.status !== 'active') {
    return {
      success: false,
      error: `Demo account ${candidate.name} (${candidate.id}) is currently disabled.`,
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: candidate.email,
    password: DEMO_ACCOUNT_PASSWORD,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: error?.message ?? 'Unable to establish authenticated Supabase demo session.',
    };
  }

  const profile = await fetchProfileForAuthUser(data.user.id);
  if (!profile || profile.status !== 'active') {
    await supabase.auth.signOut();
    return {
      success: false,
      error: `Demo account ${candidate.name} (${candidate.id}) is currently disabled.`,
    };
  }

  const session = buildSession(profile, 'demo');
  persistAuthSession(session);
  await hydrateAuthenticatedData(profile.role);
  startRealtimeSync(profile.role);

  recordAuthAuditEvent({
    action: 'auth_demo_login',
    actorId: profile.id,
    actorName: profile.name,
    actorRole: profile.role,
    summary: `${profile.name} (${profile.role}) started a Quick Demo Access session via Supabase Auth.`,
  });

  return {
    success: true,
    session,
  };
}

export async function authenticateWithCredentials({
  email,
  password,
  rememberMe = false,
}: CredentialsLoginInput): Promise<AuthResult> {
  const trimmedEmail = email.trim();

  if (rememberMe && trimmedEmail) {
    setRememberedEmail(trimmedEmail);
  } else {
    setRememberedEmail(null);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error:
        error?.message === 'Invalid login credentials'
          ? 'Invalid email or password. For seeded demo accounts, use password GateKeeper!2026 or Quick Demo Access below.'
          : error?.message ?? 'Unable to verify credentials with Supabase Auth.',
    };
  }

  const profile = await fetchProfileForAuthUser(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'No GateKeeper operational profile is linked to this Supabase Auth account.',
    };
  }

  if (profile.status !== 'active') {
    await supabase.auth.signOut();
    return {
      success: false,
      error: `Account ${profile.name} is currently disabled. Contact the Plant Administrator.`,
    };
  }

  const session = buildSession(profile, 'standard');
  persistAuthSession(session);
  await hydrateAuthenticatedData(profile.role);
  startRealtimeSync(profile.role);

  recordAuthAuditEvent({
    action: 'auth_login',
    actorId: profile.id,
    actorName: profile.name,
    actorRole: profile.role,
    summary: `${profile.name} (${profile.role}) signed in via Supabase Auth.`,
  });

  return {
    success: true,
    session,
  };
}

export async function signOutFromSupabase(user: User | null): Promise<void> {
  if (user) {
    try {
      await supabase.rpc('record_client_audit_event', {
        p_action: 'auth_logout',
        p_outcome: 'success',
        p_target_type: 'session',
        p_target_id: user.id,
        p_asset_id: null,
        p_severity: 'info',
        p_summary: `${user.name} (${user.role}) logged out of GateKeeper.`,
        p_reason: null,
      });
    } catch {
      // Ignore audit failures on sign-out.
    }
  }
  await supabase.auth.signOut();
  clearStoredAuthSession();
}

export function getRememberedEmail(): string {
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setRememberedEmail(email: string | null): void {
  try {
    if (!email) {
      window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      return;
    }
    window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
  } catch {
    // Ignore storage errors in restricted browser environments.
  }
}
