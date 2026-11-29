-- Seed GateKeeper demo auth users, profiles, OT assets, requests, grants, and initial audit trail
do $$
declare
  v_pw_hash text := extensions.crypt('GateKeeper!2026', extensions.gen_salt('bf'));
  v_now timestamptz := now();
  v_users jsonb := '[
    {"profile_id":"user-asha","auth_id":"11111111-1111-4111-8111-111111111101","name":"Asha","email":"asha.supervisor@kvwb.gov.example","role":"supervisor","organization":"Kestrel Valley Water Board (KVWB)","shift":"Day shift","job_title":"Operations Supervisor · Day Shift"},
    {"profile_id":"user-joel","auth_id":"11111111-1111-4111-8111-111111111102","name":"Joel","email":"joel.supervisor@kvwb.gov.example","role":"supervisor","organization":"Kestrel Valley Water Board (KVWB)","shift":"Night shift","job_title":"Operations Supervisor · Night Shift"},
    {"profile_id":"user-karan","auth_id":"11111111-1111-4111-8111-111111111103","name":"Karan","email":"karan@aquilonpumps.example","role":"vendor","organization":"Aquilon Pumps","shift":null,"job_title":"Field Drive & Pump Specialist"},
    {"profile_id":"user-meera","auth_id":"11111111-1111-4111-8111-111111111104","name":"Meera","email":"meera@brightlinecontrols.example","role":"vendor","organization":"Brightline Controls","shift":null,"job_title":"Senior PLC Integration Engineer"},
    {"profile_id":"user-plant-admin","auth_id":"11111111-1111-4111-8111-111111111105","name":"Plant Administrator","email":"plant.admin@kvwb.gov.example","role":"admin","organization":"Kestrel Valley Water Board (KVWB)","shift":null,"job_title":"OT Security & Plant Administrator"}
  ]'::jsonb;
  v_item jsonb;
  v_uid uuid;
begin
  for v_item in select * from jsonb_array_elements(v_users) loop
    v_uid := (v_item ->> 'auth_id')::uuid;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, confirmation_token, recovery_token,
      email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, is_sso_user, is_anonymous
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated',
      'authenticated',
      v_item ->> 'email',
      v_pw_hash,
      v_now,
      '', '', '', '',
      jsonb_build_object('provider', 'email', 'providers', array['email'], 'role', v_item ->> 'role', 'profile_id', v_item ->> 'profile_id'),
      jsonb_build_object('name', v_item ->> 'name'),
      v_now, v_now, false, false
    )
    on conflict (id) do update
    set encrypted_password = excluded.encrypted_password,
        raw_app_meta_data = excluded.raw_app_meta_data,
        email_confirmed_at = coalesce(auth.users.email_confirmed_at, excluded.email_confirmed_at);

    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    )
    values (
      gen_random_uuid(),
      v_uid,
      jsonb_build_object('sub', v_uid::text, 'email', v_item ->> 'email', 'email_verified', true, 'phone_verified', false),
      'email',
      v_uid::text,
      v_now, v_now, v_now
    )
    on conflict (provider_id, provider) do nothing;

    insert into public.profiles (
      id, auth_user_id, name, email, role, organization, shift, job_title, status, is_demo
    )
    values (
      v_item ->> 'profile_id',
      v_uid,
      v_item ->> 'name',
      v_item ->> 'email',
      v_item ->> 'role',
      v_item ->> 'organization',
      nullif(v_item ->> 'shift', ''),
      v_item ->> 'job_title',
      'active',
      true
    )
    on conflict (id) do update
    set auth_user_id = excluded.auth_user_id,
        name = excluded.name,
        email = excluded.email,
        role = excluded.role,
        organization = excluded.organization,
        shift = excluded.shift,
        job_title = excluded.job_title;
  end loop;
end $$;

insert into public.industrial_assets (
  id, code, name, subsystem, zone, risk_level, protocol,
  requires_supervisor_note, max_grant_hours, status, description
)
values
  ('asset-plc-03', 'PLC-03', 'Filter backwash', 'Filtration & Clarification', 'OT Zone B · Rapid Sand Filters', 'medium', 'Modbus TCP / Encrypted VPN Jump', false, 4, 'online', 'Controls automated filter backwash sequencing, differential pressure valves, and scour blowers.'),
  ('asset-plc-05', 'PLC-05', 'Intake pumps', 'Raw Water Intake', 'OT Zone A · River Pump Station', 'medium', 'EtherNet/IP / Bastion Session', false, 4, 'online', 'Governs variable frequency drives (VFDs) and intake screen controls for raw water feed.'),
  ('asset-plc-07', 'PLC-07', 'Chlorine dosing', 'Chemical Disinfection', 'OT Zone C · Chemical Feed Building', 'high', 'OPC-UA / Supervised Jump Host', true, 2, 'restricted', 'Safety-critical controller regulating chlorine residual dosing pumps and leak interlocks.'),
  ('asset-hmi-02', 'HMI-02', 'Operator screen', 'SCADA Supervisory Control', 'Central Control Room · Console 02', 'high', 'RDP over MFA Bastion', true, 2, 'restricted', 'Primary plant operator SCADA terminal with supervisory override and alarm acknowledgment privileges.')
on conflict (id) do nothing;

insert into public.access_requests (
  id, vendor_id, vendor_name, vendor_organization, asset_id, purpose,
  requested_start, requested_end, duration_minutes, required_approvals,
  approvals, status, rejected_by, rejected_at, rejection_reason, cancelled_at, created_at
)
values
  ('REQ-1048', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-07',
   'Inspect chlorine dosing VFD interlock telemetry and fault buffer.',
   now() + interval '2 hours', now() + interval '4 hours', 120, 2,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '35 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', 'First supervisor clearance granted for read-only fault check.')),
   'waiting_second_approval', null, null, null, null, now() - interval '95 minutes'),
  ('REQ-1046', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-03',
   'Calibrate rapid sand filter backwash differential pressure threshold.',
   now() + interval '6 hours', now() + interval '9 hours', 180, 1,
   '[]'::jsonb, 'pending', null, null, null, null, now() - interval '3 hours'),
  ('REQ-1044', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-05',
   'Verify raw water intake pump #2 VFD ramp curve after bearing service.',
   now() - interval '40 minutes', now() + interval '2 hours 20 minutes', 180, 1,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '70 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', 'Approved for 3-hour diagnostic window during low intake demand.')),
   'approved', null, null, null, null, now() - interval '5 hours'),
  ('REQ-1041', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-03',
   'Scheduled PLC-03 scour blower timing verification.',
   now() + interval '3 hours 30 minutes', now() + interval '6 hours 30 minutes', 180, 1,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '2 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))),
   'approved', null, null, null, null, now() - interval '14 hours'),
  ('REQ-1035', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-hmi-02',
   'Adjust control room HMI alarm acknowledge timeout.',
   now() - interval '20 hours', now() - interval '18 hours', 120, 2,
   '[]'::jsonb, 'rejected', 'Joel', now() - interval '21 hours', 'Control room HMI parameter changes are restricted to KVWB staff.', null, now() - interval '24 hours'),
  ('REQ-1029', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-05',
   'Intake screen differential check (rescheduled to later shift).',
   now() - interval '48 hours', now() - interval '45 hours', 180, 1,
   '[]'::jsonb, 'cancelled', null, null, null, now() - interval '50 hours', now() - interval '52 hours'),
  ('REQ-1024', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-05',
   'Night shift intake pump pressure sensor calibration check.',
   now() - interval '28 hours', now() - interval '25 hours', 180, 1,
   jsonb_build_array(jsonb_build_object('supervisorId','user-joel','supervisorName','Joel','shift','Night shift','approvedAt', to_char((now() - interval '29 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', 'Approved for scheduled night-shift sensor inspection.')),
   'approved', null, null, null, null, now() - interval '32 hours'),
  ('REQ-1015', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-03',
   'Filter backwash actuator stroke verification.',
   now() - interval '74 hours', now() - interval '71 hours', 180, 1,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '75 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))),
   'approved', null, null, null, null, now() - interval '78 hours'),
  ('REQ-1051', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-07',
   'Validate OPC-UA tag mapping for residual chlorine analyzer #2.',
   now() + interval '4 hours', now() + interval '6 hours', 120, 2,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '50 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', 'Cleared first approval; night shift supervisor sign-off still required.')),
   'waiting_second_approval', null, null, null, null, now() - interval '2 hours'),
  ('REQ-1049', 'user-meera', 'Meera', 'Brightline Controls', 'asset-hmi-02',
   'Deploy signed SCADA graphic patch for filter basin trend screen.',
   now() + interval '8 hours', now() + interval '10 hours', 120, 2,
   '[]'::jsonb, 'pending', null, null, null, null, now() - interval '4 hours'),
  ('REQ-1045', 'user-meera', 'Meera', 'Brightline Controls', 'asset-hmi-02',
   'Audit alarm historian sync and operator console failover state.',
   now() - interval '25 minutes', now() + interval '1 hour 35 minutes', 120, 2,
   jsonb_build_array(
     jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '90 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
     jsonb_build_object('supervisorId','user-joel','supervisorName','Joel','shift','Night shift','approvedAt', to_char((now() - interval '65 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', 'Dual approval completed with supervised RDP bastion recording.')
   ),
   'approved', null, null, null, null, now() - interval '6 hours'),
  ('REQ-1038', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-07',
   'Chlorine feed interlock loop calibration test.',
   now() - interval '10 hours', now() - interval '8 hours', 120, 2,
   jsonb_build_array(
     jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '12 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
     jsonb_build_object('supervisorId','user-joel','supervisorName','Joel','shift','Night shift','approvedAt', to_char((now() - interval '11 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
   ),
   'approved', null, null, null, null, now() - interval '15 hours'),
  ('REQ-1031', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-05',
   'Test Modbus polling rate override on intake pump PLC.',
   now() - interval '30 hours', now() - interval '27 hours', 180, 1,
   '[]'::jsonb, 'rejected', 'Asha', now() - interval '31 hours', 'Polling changes deferred until quarterly SCADA maintenance window.', null, now() - interval '34 hours'),
  ('REQ-1027', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-03',
   'Filter backwash PLC telemetry verification after firmware check.',
   now() - interval '42 hours', now() - interval '39 hours', 180, 1,
   jsonb_build_array(jsonb_build_object('supervisorId','user-asha','supervisorName','Asha','shift','Day shift','approvedAt', to_char((now() - interval '43 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))),
   'approved', null, null, null, null, now() - interval '46 hours')
on conflict (id) do nothing;

insert into public.access_grants (
  id, request_id, vendor_id, vendor_name, vendor_organization, asset_id,
  approved_by, created_at, starts_at, expires_at,
  is_revoked, revoked_by, revoked_at, revocation_reason
)
values
  ('GRN-2041', 'REQ-1044', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-05',
   array['Asha'], now() - interval '70 minutes', now() - interval '40 minutes', now() + interval '2 hours 20 minutes',
   false, null, null, null),
  ('GRN-2039', 'REQ-1041', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-03',
   array['Asha'], now() - interval '2 hours', now() + interval '3 hours 30 minutes', now() + interval '6 hours 30 minutes',
   false, null, null, null),
  ('GRN-2018', 'REQ-1024', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-05',
   array['Joel'], now() - interval '29 hours', now() - interval '28 hours', now() - interval '25 hours',
   false, null, null, null),
  ('GRN-2007', 'REQ-1015', 'user-karan', 'Karan', 'Aquilon Pumps', 'asset-plc-03',
   array['Asha'], now() - interval '75 hours', now() - interval '74 hours', now() - interval '71 hours',
   false, null, null, null),
  ('GRN-2045', 'REQ-1045', 'user-meera', 'Meera', 'Brightline Controls', 'asset-hmi-02',
   array['Asha', 'Joel'], now() - interval '65 minutes', now() - interval '25 minutes', now() + interval '1 hour 35 minutes',
   false, null, null, null),
  ('GRN-2033', 'REQ-1038', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-07',
   array['Asha', 'Joel'], now() - interval '11 hours', now() - interval '10 hours', now() - interval '8 hours',
   true, 'Joel', now() - interval '8 hours 45 minutes', 'Shift supervisor terminated session early upon dosing calibration completion.'),
  ('GRN-2021', 'REQ-1027', 'user-meera', 'Meera', 'Brightline Controls', 'asset-plc-03',
   array['Asha'], now() - interval '43 hours', now() - interval '42 hours', now() - interval '39 hours',
   false, null, null, null)
on conflict (id) do nothing;

insert into public.audit_logs (
  id, timestamp, actor_id, actor_name, actor_role, action, outcome,
  target_type, target_id, asset_id, severity, summary, reason
)
values
  ('AUD-2991', now() - interval '8 hours 45 minutes', 'user-joel', 'Joel', 'supervisor', 'grant_revoked', 'success', 'grant', 'GRN-2033', 'asset-plc-07', 'warning', 'Joel revoked grant GRN-2033 for Meera.', 'Shift supervisor terminated session early upon dosing calibration completion.'),
  ('AUD-2992', now() - interval '70 minutes', 'user-asha', 'Asha', 'supervisor', 'grant_created', 'success', 'grant', 'GRN-2041', 'asset-plc-05', 'info', 'Issued grant GRN-2041 for Karan upon completion of all required approvals on REQ-1044.', null),
  ('AUD-2993', now() - interval '65 minutes', 'user-joel', 'Joel', 'supervisor', 'grant_created', 'success', 'grant', 'GRN-2045', 'asset-hmi-02', 'info', 'Issued grant GRN-2045 for Meera upon completion of all required approvals on REQ-1045.', null),
  ('AUD-2994', now() - interval '35 minutes', 'user-asha', 'Asha', 'supervisor', 'first_approval_completed', 'success', 'request', 'REQ-1048', 'asset-plc-07', 'info', 'Asha completed 1st supervisor approval on high-risk request REQ-1048. Status set to waiting_second_approval.', 'First supervisor clearance granted for read-only fault check.')
on conflict (id) do nothing;
