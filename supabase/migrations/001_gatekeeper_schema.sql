-- GateKeeper (KVWB) Initial Schema, Indexes, and RLS Policies
create schema if not exists private;

-- Sequences for human-readable OT IDs
create sequence if not exists public.request_id_seq start with 1052;
create sequence if not exists public.grant_id_seq start with 2046;
create sequence if not exists public.audit_id_seq start with 3001;

-- 1. Profiles table linked to auth.users
create table if not exists public.profiles (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null check (role in ('vendor', 'supervisor', 'admin')),
  organization text not null,
  shift text check (shift in ('Day shift', 'Night shift')),
  job_title text not null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_status_idx on public.profiles (status);

-- 2. Industrial OT Assets
create table if not exists public.industrial_assets (
  id text primary key,
  code text not null unique,
  name text not null,
  subsystem text not null,
  zone text not null,
  risk_level text not null check (risk_level in ('low', 'medium', 'high', 'critical')),
  protocol text not null,
  requires_supervisor_note boolean not null default false,
  max_grant_hours integer not null check (max_grant_hours > 0),
  status text not null check (status in ('online', 'maintenance', 'restricted')),
  description text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Access Requests
create table if not exists public.access_requests (
  id text primary key,
  vendor_id text not null references public.profiles(id) on delete restrict,
  vendor_name text not null,
  vendor_organization text not null,
  asset_id text not null references public.industrial_assets(id) on delete restrict,
  purpose text not null,
  requested_start timestamptz not null,
  requested_end timestamptz not null,
  duration_minutes integer,
  required_approvals smallint not null check (required_approvals in (1, 2)),
  approvals jsonb not null default '[]'::jsonb,
  status text not null check (status in ('pending', 'waiting_second_approval', 'approved', 'rejected', 'cancelled')),
  rejected_by text,
  rejected_at timestamptz,
  rejection_reason text,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint access_requests_window_chk check (requested_end > requested_start)
);

create index if not exists access_requests_vendor_id_idx on public.access_requests (vendor_id);
create index if not exists access_requests_asset_id_idx on public.access_requests (asset_id);
create index if not exists access_requests_status_idx on public.access_requests (status);
create index if not exists access_requests_created_at_idx on public.access_requests (created_at desc);

-- 4. Time-Limited Access Grants
create table if not exists public.access_grants (
  id text primary key,
  request_id text not null unique references public.access_requests(id) on delete restrict,
  vendor_id text not null references public.profiles(id) on delete restrict,
  vendor_name text not null,
  vendor_organization text not null,
  asset_id text not null references public.industrial_assets(id) on delete restrict,
  approved_by text[] not null default '{}',
  created_at timestamptz not null default now(),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  is_revoked boolean not null default false,
  revoked_by text,
  revoked_at timestamptz,
  revocation_reason text,
  constraint access_grants_window_chk check (expires_at > starts_at)
);

create index if not exists access_grants_vendor_id_idx on public.access_grants (vendor_id);
create index if not exists access_grants_asset_id_idx on public.access_grants (asset_id);
create index if not exists access_grants_starts_at_idx on public.access_grants (starts_at);
create index if not exists access_grants_expires_at_idx on public.access_grants (expires_at);

-- 5. Append-Only Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  timestamp timestamptz not null default now(),
  actor_id text,
  actor_name text not null,
  actor_role text not null check (actor_role in ('vendor', 'supervisor', 'admin', 'system')),
  action text not null,
  outcome text check (outcome in ('attempted', 'success', 'refused')),
  target_type text not null check (target_type in ('request', 'grant', 'asset', 'user', 'session')),
  target_id text not null,
  asset_id text,
  severity text not null check (severity in ('info', 'warning', 'critical')),
  summary text not null,
  reason text
);

create index if not exists audit_logs_timestamp_idx on public.audit_logs (timestamp desc);
create index if not exists audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index if not exists audit_logs_asset_id_idx on public.audit_logs (asset_id);

-- 6. Security Alert Investigation States
create table if not exists public.security_alert_states (
  alert_id text primary key,
  status text not null check (status in ('open', 'investigating', 'resolved', 'dismissed')),
  investigated_by text,
  investigated_at timestamptz,
  resolved_by text,
  resolved_at timestamptz,
  resolution_note text,
  dismissed_by text,
  dismissed_at timestamptz,
  dismissal_note text,
  updated_at timestamptz not null default now()
);

-- Private helper functions for RLS (non-exposed schema, auth.uid() checked)
create or replace function private.current_profile_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.profiles
  where auth_user_id = (select auth.uid())
  limit 1;
$$;

create or replace function private.current_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where auth_user_id = (select auth.uid())
    and status = 'active'
  limit 1;
$$;

grant usage on schema private to authenticated;
revoke all on function private.current_profile_id() from public, anon;
revoke all on function private.current_profile_role() from public, anon;
grant execute on function private.current_profile_id() to authenticated;
grant execute on function private.current_profile_role() to authenticated;

-- Enable Row-Level Security on all public tables
alter table public.profiles enable row level security;
alter table public.industrial_assets enable row level security;
alter table public.access_requests enable row level security;
alter table public.access_grants enable row level security;
alter table public.audit_logs enable row level security;
alter table public.security_alert_states enable row level security;

-- RLS: profiles
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (true);

-- RLS: industrial_assets
create policy "assets_select_authenticated"
  on public.industrial_assets
  for select
  to authenticated
  using (true);

-- RLS: access_requests
create policy "requests_select_by_role"
  on public.access_requests
  for select
  to authenticated
  using (
    (select private.current_profile_role()) in ('supervisor', 'admin')
    or vendor_id = (select private.current_profile_id())
  );

-- RLS: access_grants
create policy "grants_select_by_role"
  on public.access_grants
  for select
  to authenticated
  using (
    (select private.current_profile_role()) in ('supervisor', 'admin')
    or vendor_id = (select private.current_profile_id())
  );

-- RLS: audit_logs (append-only, read by role/owner)
create policy "audit_logs_select_by_role"
  on public.audit_logs
  for select
  to authenticated
  using (
    (select private.current_profile_role()) in ('supervisor', 'admin')
    or actor_id = (select private.current_profile_id())
  );

-- RLS: security_alert_states (supervisors & admins only)
create policy "security_alerts_select_staff"
  on public.security_alert_states
  for select
  to authenticated
  using (
    (select private.current_profile_role()) in ('supervisor', 'admin')
  );

-- Enable Realtime on core operational tables
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.industrial_assets;
alter publication supabase_realtime add table public.access_requests;
alter publication supabase_realtime add table public.access_grants;
alter publication supabase_realtime add table public.audit_logs;
alter publication supabase_realtime add table public.security_alert_states;
