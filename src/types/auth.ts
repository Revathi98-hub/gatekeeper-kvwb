export type UserRole = 'vendor' | 'supervisor' | 'admin';

export type Permission =
  | 'dashboard:vendor'
  | 'dashboard:supervisor'
  | 'dashboard:admin'
  | 'request:create'
  | 'request:view_own'
  | 'request:view_all'
  | 'request:approve'
  | 'request:deny'
  | 'grant:view_own'
  | 'grant:view_all'
  | 'grant:revoke'
  | 'audit:view'
  | 'security:view'
  | 'security:investigate'
  | 'users:manage'
  | 'assets:manage';

export type ShiftName = 'Day shift' | 'Night shift';

export type AuthMode = 'demo' | 'standard';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  shift?: ShiftName;
  jobTitle: string;
  status: 'active' | 'inactive';
}

export interface RoleDefinition {
  role: UserRole;
  label: string;
  description: string;
  defaultRoute: string;
  permissions: readonly Permission[];
}

export interface AuthSession {
  user: User;
  isDemo: boolean;
  authMode: AuthMode;
  issuedAt: string;
  expiresAt: string;
}

export interface PersistedAuthSession {
  userId: string;
  isDemo: boolean;
  authMode: AuthMode;
  issuedAt: string;
  expiresAt: string;
}

export interface CredentialsLoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResult {
  success: boolean;
  session?: AuthSession;
  error?: string;
}

export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemo: boolean;
  authMode: AuthMode | null;
}
