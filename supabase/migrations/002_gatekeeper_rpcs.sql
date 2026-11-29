-- GateKeeper (KVWB) Server-Side RPCs enforcing R1-R6 & Audit Integrity

-- Helper in private schema to get the full active profile record for auth.uid()
create or replace function private.get_authenticated_profile()
returns public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select p.*
  from public.profiles p
  where p.auth_user_id = (select auth.uid())
  limit 1;
$$;

revoke all on function private.get_authenticated_profile() from public, anon;
grant execute on function private.get_authenticated_profile() to authenticated;

-- Helper in private schema to append an audit log row
create or replace function private.insert_audit_log(
  p_actor_id text,
  p_actor_name text,
  p_actor_role text,
  p_action text,
  p_outcome text,
  p_target_type text,
  p_target_id text,
  p_asset_id text,
  p_severity text,
  p_summary text,
  p_reason text default null
)
returns public.audit_logs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text;
  v_row public.audit_logs;
begin
  v_id := 'AUD-' || nextval('public.audit_id_seq')::text;
  insert into public.audit_logs (
    id, timestamp, actor_id, actor_name, actor_role, action, outcome,
    target_type, target_id, asset_id, severity, summary, reason
  )
  values (
    v_id, now(), p_actor_id, p_actor_name, p_actor_role, p_action, p_outcome,
    p_target_type, p_target_id, p_asset_id, p_severity, p_summary, p_reason
  )
  returning * into v_row;
  return v_row;
end;
$$;

revoke all on function private.insert_audit_log(text, text, text, text, text, text, text, text, text, text, text) from public, anon, authenticated;

-- 0. Safe Demo Identity Directory for /login (returns only demo accounts)
create or replace function public.list_demo_identities()
returns table (
  id text,
  name text,
  email text,
  role text,
  organization text,
  shift text,
  job_title text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.name,
    p.email,
    p.role,
    p.organization,
    p.shift,
    p.job_title,
    p.status
  from public.profiles p
  where p.is_demo = true
  order by p.id;
$$;

revoke all on function public.list_demo_identities() from public;
grant execute on function public.list_demo_identities() to anon, authenticated;

-- 1. Submit Access Request (Rules R1 & R6)
create or replace function public.submit_access_request(
  p_asset_id text,
  p_purpose text,
  p_requested_start timestamptz,
  p_duration_minutes integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_asset public.industrial_assets;
  v_trimmed_purpose text;
  v_requested_end timestamptz;
  v_active_grant public.access_grants;
  v_required_approvals smallint;
  v_request_id text;
  v_new_request public.access_requests;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.role <> 'vendor' or v_actor.status <> 'active' then
    v_err := 'Only authenticated active vendors may submit access requests (Rule R1).';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'request_rejected_validation', 'refused', 'request', 'refused', p_asset_id,
      'warning', 'Refused access request submission due to unauthorized actor role.', v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  v_trimmed_purpose := btrim(coalesce(p_purpose, ''));
  select * into v_asset from public.industrial_assets where id = p_asset_id;

  if v_asset.id is null then
    v_err := 'Select exactly one plant asset for this access request.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'vendor',
      'request_rejected_validation', 'refused', 'request', 'refused', p_asset_id,
      'warning', format('Refused request submission from %s due to validation rule R1.', v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if char_length(v_trimmed_purpose) < 20 or char_length(v_trimmed_purpose) > 500 then
    v_err := 'Reason must be between 20 and 500 characters.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'vendor',
      'request_rejected_validation', 'refused', 'request', 'refused', v_asset.id,
      'warning', format('Refused request submission from %s due to validation rule R1.', v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if p_requested_start is null or p_requested_start < (now() - interval '1 minute') then
    v_err := 'Start date and time cannot be in the past.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'vendor',
      'request_rejected_validation', 'refused', 'request', 'refused', v_asset.id,
      'warning', format('Refused request submission from %s due to validation rule R1.', v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if p_duration_minutes is null or p_duration_minutes < 15 or p_duration_minutes > 240 or (p_duration_minutes % 15) <> 0 then
    v_err := 'Duration must be between 15 and 240 minutes in 15-minute increments.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'vendor',
      'request_rejected_validation', 'refused', 'request', 'refused', v_asset.id,
      'warning', format('Refused request submission from %s due to validation rule R1.', v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  -- Rule R6: One Active Grant per Vendor per Asset
  select g.* into v_active_grant
  from public.access_grants g
  where g.vendor_id = v_actor.id
    and g.asset_id = v_asset.id
    and g.is_revoked = false
    and g.starts_at <= now()
    and g.expires_at > now()
  limit 1;

  if v_active_grant.id is not null then
    v_err := format(
      'An active grant (%s) already exists for %s (%s). You can hold at most one active grant per asset (Rule R6).',
      v_active_grant.id, v_asset.code, v_asset.name
    );
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'vendor',
      'request_rejected_duplicate_grant', 'refused', 'request', v_active_grant.id, v_asset.id,
      'warning', format('Blocked duplicate access request from %s for %s (active grant %s).', v_actor.name, v_asset.code, v_active_grant.id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err, 'duplicateGrantId', v_active_grant.id);
  end if;

  v_requested_end := p_requested_start + make_interval(mins => p_duration_minutes);
  v_required_approvals := case when v_asset.risk_level in ('high', 'critical') then 2 else 1 end;
  v_request_id := 'REQ-' || nextval('public.request_id_seq')::text;

  insert into public.access_requests (
    id, vendor_id, vendor_name, vendor_organization, asset_id, purpose,
    requested_start, requested_end, duration_minutes, required_approvals,
    approvals, status, created_at
  )
  values (
    v_request_id, v_actor.id, v_actor.name, v_actor.organization, v_asset.id, v_trimmed_purpose,
    p_requested_start, v_requested_end, p_duration_minutes, v_required_approvals,
    '[]'::jsonb, 'pending', now()
  )
  returning * into v_new_request;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, 'vendor',
    'request_created', 'success', 'request', v_new_request.id, v_asset.id,
    case when v_asset.risk_level in ('high', 'critical') then 'warning' else 'info' end,
    format('%s (%s) created pending request %s for %s (%s).', v_actor.name, v_actor.organization, v_new_request.id, v_asset.code, v_asset.name)
  );

  return jsonb_build_object('success', true, 'request', to_jsonb(v_new_request));
end;
$$;

revoke all on function public.submit_access_request(text, text, timestamptz, integer) from public, anon;
grant execute on function public.submit_access_request(text, text, timestamptz, integer) to authenticated;

-- 2. Approve Access Request (Rule R2 & R3)
create or replace function public.approve_access_request(
  p_request_id text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_req public.access_requests;
  v_trimmed_note text;
  v_new_approval jsonb;
  v_next_approvals jsonb;
  v_distinct_count integer;
  v_is_complete boolean;
  v_next_status text;
  v_grant_id text;
  v_approved_by text[];
  v_new_grant public.access_grants;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role <> 'supervisor' then
    v_err := 'Only authenticated active supervisors are authorized to approve access requests.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'unauthorized_approval_attempt', 'refused', 'request', p_request_id, null,
      'warning', format('Refused unauthorized approval attempt on %s by %s.', p_request_id, coalesce(v_actor.name, 'unknown actor')), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  select * into v_req from public.access_requests where id = p_request_id for update;
  if v_req.id is null then
    v_err := format('Access request %s could not be found.', p_request_id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'ineligible_supervisor_refusal', 'refused', 'request', p_request_id, null,
      'warning', format('Refused approval on missing request %s.', p_request_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_req.vendor_id = v_actor.id then
    v_err := 'Supervisors cannot approve their own access requests.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'self_approval_refused', 'refused', 'request', v_req.id, v_req.asset_id,
      'warning', format('Blocked self-approval attempt by %s on %s.', v_actor.name, v_req.id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_req.status not in ('pending', 'waiting_second_approval') or jsonb_array_length(v_req.approvals) >= v_req.required_approvals then
    v_err := format('Request %s is already in terminal status (%s) and cannot receive another decision.', v_req.id, v_req.status);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'duplicate_approval_attempt', 'refused', 'request', v_req.id, v_req.asset_id,
      'warning', format('Blocked approval attempt on resolved request %s by %s.', v_req.id, v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_req.approvals) elem
    where elem ->> 'supervisorId' = v_actor.id
  ) then
    v_err := format('%s has already approved %s. A different supervisor must complete the second approval.', v_actor.name, v_req.id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'duplicate_approval_attempt', 'refused', 'request', v_req.id, v_req.asset_id,
      'warning', format('Blocked duplicate approval by %s on %s.', v_actor.name, v_req.id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  v_trimmed_note := nullif(btrim(coalesce(p_note, '')), '');
  v_new_approval := jsonb_strip_nulls(jsonb_build_object(
    'supervisorId', v_actor.id,
    'supervisorName', v_actor.name,
    'shift', v_actor.shift,
    'approvedAt', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'note', v_trimmed_note
  ));

  v_next_approvals := v_req.approvals || jsonb_build_array(v_new_approval);

  select count(distinct elem ->> 'supervisorId')
  into v_distinct_count
  from jsonb_array_elements(v_next_approvals) elem;

  v_is_complete := v_distinct_count >= v_req.required_approvals;
  v_next_status := case when v_is_complete then 'approved' else 'waiting_second_approval' end;

  update public.access_requests
  set approvals = v_next_approvals,
      status = v_next_status
  where id = v_req.id
  returning * into v_req;

  if not v_is_complete then
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'first_approval_completed', 'success', 'request', v_req.id, v_req.asset_id,
      'info', format('%s completed 1st supervisor approval on high-risk request %s. Status set to waiting_second_approval.', v_actor.name, v_req.id), v_trimmed_note
    );
    return jsonb_build_object('success', true, 'request', to_jsonb(v_req), 'grantCreated', false);
  end if;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, v_actor.role,
    case when v_req.required_approvals = 2 then 'second_approval_completed' else 'request_approved' end,
    'success', 'request', v_req.id, v_req.asset_id,
    'info',
    case when v_req.required_approvals = 2
      then format('%s completed 2nd distinct supervisor approval on %s.', v_actor.name, v_req.id)
      else format('%s approved request %s.', v_actor.name, v_req.id)
    end,
    v_trimmed_note
  );

  select * into v_new_grant from public.access_grants where request_id = v_req.id;
  if v_new_grant.id is not null then
    return jsonb_build_object('success', true, 'request', to_jsonb(v_req), 'grant', to_jsonb(v_new_grant), 'grantCreated', false);
  end if;

  select array_agg(elem ->> 'supervisorName')
  into v_approved_by
  from jsonb_array_elements(v_next_approvals) elem;

  v_grant_id := 'GRN-' || nextval('public.grant_id_seq')::text;
  insert into public.access_grants (
    id, request_id, vendor_id, vendor_name, vendor_organization,
    asset_id, approved_by, created_at, starts_at, expires_at
  )
  values (
    v_grant_id, v_req.id, v_req.vendor_id, v_req.vendor_name, v_req.vendor_organization,
    v_req.asset_id, coalesce(v_approved_by, array[v_actor.name]), now(), v_req.requested_start, v_req.requested_end
  )
  returning * into v_new_grant;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, v_actor.role,
    'grant_created', 'success', 'grant', v_new_grant.id, v_new_grant.asset_id,
    'info', format('Issued grant %s for %s upon completion of all required approvals on %s.', v_new_grant.id, v_req.vendor_name, v_req.id)
  );

  return jsonb_build_object('success', true, 'request', to_jsonb(v_req), 'grant', to_jsonb(v_new_grant), 'grantCreated', true);
end;
$$;

revoke all on function public.approve_access_request(text, text) from public, anon;
grant execute on function public.approve_access_request(text, text) to authenticated;

-- 3. Reject Access Request
create or replace function public.reject_access_request(
  p_request_id text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_req public.access_requests;
  v_trimmed_reason text;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role <> 'supervisor' then
    v_err := 'Only authenticated active supervisors are authorized to reject access requests.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'unauthorized_rejection_attempt', 'refused', 'request', p_request_id, null,
      'warning', format('Refused unauthorized rejection attempt on %s.', p_request_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  v_trimmed_reason := btrim(coalesce(p_reason, ''));
  if char_length(v_trimmed_reason) < 10 then
    v_err := 'A meaningful rejection reason (at least 10 characters) is required.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'ineligible_supervisor_refusal', 'refused', 'request', p_request_id, null,
      'warning', format('Refused rejection on %s due to missing rejection reason.', p_request_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  select * into v_req from public.access_requests where id = p_request_id for update;
  if v_req.id is null then
    return jsonb_build_object('success', false, 'error', format('Access request %s could not be found.', p_request_id));
  end if;

  if v_req.vendor_id = v_actor.id then
    v_err := 'Supervisors cannot reject their own requests.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'self_approval_refused', 'refused', 'request', v_req.id, v_req.asset_id,
      'warning', format('Blocked self-decision on %s by %s.', v_req.id, v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_req.status not in ('pending', 'waiting_second_approval') then
    v_err := format('Request %s is already in terminal status (%s) and cannot be rejected.', v_req.id, v_req.status);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'ineligible_supervisor_refusal', 'refused', 'request', v_req.id, v_req.asset_id,
      'warning', format('Blocked rejection on resolved request %s by %s.', v_req.id, v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  update public.access_requests
  set status = 'rejected',
      rejected_by = v_actor.name,
      rejected_at = now(),
      rejection_reason = v_trimmed_reason
  where id = v_req.id
  returning * into v_req;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, v_actor.role,
    'request_rejected', 'success', 'request', v_req.id, v_req.asset_id,
    'warning', format('%s rejected request %s.', v_actor.name, v_req.id), v_trimmed_reason
  );

  return jsonb_build_object('success', true, 'request', to_jsonb(v_req), 'grantCreated', false);
end;
$$;

revoke all on function public.reject_access_request(text, text) from public, anon;
grant execute on function public.reject_access_request(text, text) to authenticated;

-- 4. Revoke Access Grant (Rule R4)
create or replace function public.revoke_access_grant(
  p_grant_id text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_grant public.access_grants;
  v_trimmed_reason text;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role not in ('supervisor', 'admin') then
    v_err := 'Only authorized supervisors or plant administrators can revoke access grants.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'unauthorized_revocation_attempt', 'refused', 'grant', p_grant_id, null,
      'warning', format('Blocked unauthorized revocation attempt on %s by %s.', p_grant_id, coalesce(v_actor.name, 'unknown actor')), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  v_trimmed_reason := btrim(coalesce(p_reason, ''));
  if char_length(v_trimmed_reason) < 10 then
    v_err := 'A meaningful revocation reason (at least 10 characters) is required.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'revocation_refused', 'refused', 'grant', p_grant_id, null,
      'warning', format('Refused revocation on %s due to missing revocation reason.', p_grant_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  select * into v_grant from public.access_grants where lower(id) = lower(btrim(p_grant_id)) for update;
  if v_grant.id is null then
    v_err := format('Access grant %s could not be found.', p_grant_id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'revocation_refused', 'refused', 'grant', p_grant_id, null,
      'warning', format('Refused revocation on missing grant %s.', p_grant_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_grant.is_revoked then
    v_err := format('Grant %s has already been revoked.', v_grant.id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'duplicate_revocation_attempt', 'refused', 'grant', v_grant.id, v_grant.asset_id,
      'warning', format('Blocked duplicate revocation attempt on %s by %s.', v_grant.id, v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_grant.expires_at <= now() then
    v_err := format('Grant %s has already expired and cannot be revoked.', v_grant.id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, v_actor.role,
      'revocation_refused', 'refused', 'grant', v_grant.id, v_grant.asset_id,
      'warning', format('Refused revocation on expired grant %s.', v_grant.id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  update public.access_grants
  set is_revoked = true,
      revoked_by = v_actor.name,
      revoked_at = now(),
      revocation_reason = v_trimmed_reason
  where id = v_grant.id
  returning * into v_grant;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, v_actor.role,
    'grant_revoked', 'success', 'grant', v_grant.id, v_grant.asset_id,
    'warning', format('%s revoked grant %s for %s.', v_actor.name, v_grant.id, v_grant.vendor_name), v_trimmed_reason
  );

  return jsonb_build_object('success', true, 'grant', to_jsonb(v_grant));
end;
$$;

revoke all on function public.revoke_access_grant(text, text) from public, anon;
grant execute on function public.revoke_access_grant(text, text) to authenticated;

-- 5. Admin: Toggle User Status
create or replace function public.toggle_user_status(
  p_target_user_id text,
  p_next_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_target public.profiles;
  v_active_admin_count integer;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role <> 'admin' then
    v_err := 'Only active plant administrators are authorized to manage user accounts.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'admin_action_refused', 'refused', 'user', p_target_user_id, null,
      'warning', format('Refused unauthorized user status change on %s.', p_target_user_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if p_next_status not in ('active', 'inactive') then
    return jsonb_build_object('success', false, 'error', 'Invalid user status.');
  end if;

  select * into v_target from public.profiles where id = p_target_user_id for update;
  if v_target.id is null then
    v_err := format('User %s could not be found.', p_target_user_id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'admin',
      'admin_action_refused', 'refused', 'user', p_target_user_id, null,
      'warning', format('Refused user status change on missing user %s.', p_target_user_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_target.id = v_actor.id and p_next_status = 'inactive' then
    v_err := 'Administrators cannot disable their own currently active account.';
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'admin',
      'admin_action_refused', 'refused', 'user', v_target.id, null,
      'warning', format('Blocked self-disable attempt by %s.', v_actor.name), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if v_target.role = 'admin' and p_next_status = 'inactive' then
    select count(*) into v_active_admin_count from public.profiles where role = 'admin' and status = 'active';
    if v_active_admin_count <= 1 then
      v_err := 'Cannot disable the last active plant administrator account.';
      perform private.insert_audit_log(
        v_actor.id, v_actor.name, 'admin',
        'admin_action_refused', 'refused', 'user', v_target.id, null,
        'warning', format('Blocked disabling the last active admin (%s).', v_target.name), v_err
      );
      return jsonb_build_object('success', false, 'error', v_err);
    end if;
  end if;

  update public.profiles
  set status = p_next_status,
      updated_at = now()
  where id = v_target.id
  returning * into v_target;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, 'admin',
    'admin_user_status_changed', 'success', 'user', v_target.id, null,
    'info', format('%s set user %s (%s) status to %s.', v_actor.name, v_target.name, v_target.id, p_next_status)
  );

  return jsonb_build_object('success', true, 'user', to_jsonb(v_target));
end;
$$;

revoke all on function public.toggle_user_status(text, text) from public, anon;
grant execute on function public.toggle_user_status(text, text) to authenticated;

-- 6. Admin: Update Asset Operational Status
create or replace function public.update_asset_status(
  p_asset_id text,
  p_next_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_asset public.industrial_assets;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role <> 'admin' then
    v_err := 'Only active plant administrators are authorized to manage asset states.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'admin_action_refused', 'refused', 'asset', p_asset_id, p_asset_id,
      'warning', format('Refused unauthorized asset status update on %s.', p_asset_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if p_next_status not in ('online', 'maintenance', 'restricted') then
    return jsonb_build_object('success', false, 'error', 'Invalid asset status.');
  end if;

  select * into v_asset from public.industrial_assets where id = p_asset_id for update;
  if v_asset.id is null then
    v_err := format('Asset %s could not be found.', p_asset_id);
    perform private.insert_audit_log(
      v_actor.id, v_actor.name, 'admin',
      'admin_action_refused', 'refused', 'asset', p_asset_id, p_asset_id,
      'warning', format('Refused asset status update on missing asset %s.', p_asset_id), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  update public.industrial_assets
  set status = p_next_status,
      updated_at = now()
  where id = v_asset.id
  returning * into v_asset;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, 'admin',
    'admin_asset_status_updated', 'success', 'asset', v_asset.id, v_asset.id,
    'info', format('%s updated %s (%s) operational status to %s.', v_actor.name, v_asset.code, v_asset.name, p_next_status)
  );

  return jsonb_build_object('success', true, 'asset', to_jsonb(v_asset));
end;
$$;

revoke all on function public.update_asset_status(text, text) from public, anon;
grant execute on function public.update_asset_status(text, text) to authenticated;

-- 7. Security Intelligence: Update Alert Investigation State
create or replace function public.update_security_alert_state(
  p_alert_id text,
  p_action text,
  p_note text default null,
  p_asset_id text default null,
  p_alert_type text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_trimmed_note text;
  v_row public.security_alert_states;
  v_err text;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();

  if v_actor.id is null or v_actor.status <> 'active' or v_actor.role not in ('supervisor', 'admin') then
    v_err := 'Only active supervisors and administrators are authorized to investigate security alerts.';
    perform private.insert_audit_log(
      v_actor.id, coalesce(v_actor.name, 'Unknown Actor'), coalesce(v_actor.role, 'system'),
      'security_unauthorized_access', 'refused', 'asset', p_alert_id, p_asset_id,
      'warning', format('Refused unauthorized security alert action on %s by %s.', p_alert_id, coalesce(v_actor.name, 'unknown actor')), v_err
    );
    return jsonb_build_object('success', false, 'error', v_err);
  end if;

  if p_action not in ('investigating', 'resolved', 'dismissed') then
    return jsonb_build_object('success', false, 'error', 'Unsupported security alert action.');
  end if;

  v_trimmed_note := nullif(btrim(coalesce(p_note, '')), '');
  if p_action in ('resolved', 'dismissed') and (v_trimmed_note is null or char_length(v_trimmed_note) < 10) then
    return jsonb_build_object('success', false, 'error', 'An explanation (at least 10 characters) is required.');
  end if;

  insert into public.security_alert_states (
    alert_id, status, investigated_by, investigated_at,
    resolved_by, resolved_at, resolution_note,
    dismissed_by, dismissed_at, dismissal_note, updated_at
  )
  values (
    p_alert_id,
    p_action,
    case when p_action = 'investigating' then v_actor.name else null end,
    case when p_action = 'investigating' then now() else null end,
    case when p_action = 'resolved' then v_actor.name else null end,
    case when p_action = 'resolved' then now() else null end,
    case when p_action = 'resolved' then v_trimmed_note else null end,
    case when p_action = 'dismissed' then v_actor.name else null end,
    case when p_action = 'dismissed' then now() else null end,
    case when p_action = 'dismissed' then v_trimmed_note else null end,
    now()
  )
  on conflict (alert_id) do update
  set status = excluded.status,
      investigated_by = coalesce(excluded.investigated_by, public.security_alert_states.investigated_by),
      investigated_at = coalesce(excluded.investigated_at, public.security_alert_states.investigated_at),
      resolved_by = coalesce(excluded.resolved_by, public.security_alert_states.resolved_by),
      resolved_at = coalesce(excluded.resolved_at, public.security_alert_states.resolved_at),
      resolution_note = coalesce(excluded.resolution_note, public.security_alert_states.resolution_note),
      dismissed_by = coalesce(excluded.dismissed_by, public.security_alert_states.dismissed_by),
      dismissed_at = coalesce(excluded.dismissed_at, public.security_alert_states.dismissed_at),
      dismissal_note = coalesce(excluded.dismissal_note, public.security_alert_states.dismissal_note),
      updated_at = now()
  returning * into v_row;

  perform private.insert_audit_log(
    v_actor.id, v_actor.name, v_actor.role,
    case
      when p_action = 'investigating' then 'security_alert_investigating'
      when p_action = 'resolved' then 'security_alert_resolved'
      else 'security_alert_dismissed'
    end,
    'success', 'asset', p_alert_id, p_asset_id, 'info',
    format('%s marked alert %s (%s) as %s.', v_actor.name, p_alert_id, coalesce(p_alert_type, 'Security Alert'), p_action),
    v_trimmed_note
  );

  return jsonb_build_object('success', true, 'state', to_jsonb(v_row));
end;
$$;

revoke all on function public.update_security_alert_state(text, text, text, text, text) from public, anon;
grant execute on function public.update_security_alert_state(text, text, text, text, text) to authenticated;

-- 8. Client-Initiated Audit Events (session/view/expiry telemetry)
create or replace function public.record_client_audit_event(
  p_action text,
  p_outcome text,
  p_target_type text,
  p_target_id text,
  p_asset_id text,
  p_severity text,
  p_summary text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_row public.audit_logs;
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required.');
  end if;

  select * into v_actor from private.get_authenticated_profile();
  if v_actor.id is null then
    return jsonb_build_object('success', false, 'error', 'Profile not found.');
  end if;

  v_row := private.insert_audit_log(
    v_actor.id,
    v_actor.name,
    v_actor.role,
    p_action,
    coalesce(p_outcome, 'success'),
    p_target_type,
    p_target_id,
    p_asset_id,
    coalesce(p_severity, 'info'),
    p_summary,
    p_reason
  );

  return jsonb_build_object('success', true, 'entry', to_jsonb(v_row));
end;
$$;

revoke all on function public.record_client_audit_event(text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.record_client_audit_event(text, text, text, text, text, text, text, text) to authenticated;
