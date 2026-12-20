-- Buyer-to-agent onboarding: applications, admin review, role activation,
-- and active-agent enforcement on agent-side data and RPCs.

-- ---------------------------------------------------------------------------
-- Agent lifecycle state
-- ---------------------------------------------------------------------------
create type public.agent_status as enum (
  'none',
  'pending',
  'active',
  'rejected',
  'suspended',
  'revoked'
);

alter table public.profiles
  add column agent_status public.agent_status not null default 'none';

update public.profiles
set agent_status = 'active'
where role = 'agent';

create or replace function private.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     or new.agent_status is distinct from old.agent_status
     or new.verified is distinct from old.verified then
    if coalesce(auth.role(), '') <> 'service_role'
       and coalesce(pg_catalog.current_setting('app.agent_workflow', true), '') <> 'on' then
      raise exception 'profile access fields cannot be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'ksn_role', '') = 'admin';
$$;

create function private.is_active_agent(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = coalesce(p_user_id, auth.uid())
      and p.role = 'agent'
      and p.agent_status = 'active'
  );
$$;

-- ---------------------------------------------------------------------------
-- Application tables
-- ---------------------------------------------------------------------------
create type public.agent_application_status as enum (
  'pending',
  'active',
  'rejected',
  'suspended',
  'revoked'
);

create table public.agent_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  full_name text not null
    check (char_length(btrim(full_name)) between 2 and 120),
  email text not null
    check (char_length(btrim(email)) between 3 and 254),
  phone text not null
    check (char_length(btrim(phone)) between 6 and 40),
  service_area text not null
    check (char_length(btrim(service_area)) between 2 and 160),
  agency_name text not null default ''
    check (char_length(agency_name) <= 160),
  license_number text not null default ''
    check (char_length(license_number) <= 80),
  experience_years integer not null default 0
    check (experience_years between 0 and 80),
  specialties text[] not null default '{}'
    check (cardinality(specialties) between 1 and 8),
  motivation text not null
    check (char_length(btrim(motivation)) between 20 and 2000),
  status public.agent_application_status not null default 'pending',
  decision_note text not null default ''
    check (char_length(decision_note) <= 2000),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index agent_applications_status_submitted_idx
  on public.agent_applications (status, submitted_at desc);

create table public.agent_application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.agent_applications (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null
    check (action in (
      'submitted', 'resubmitted', 'approved', 'rejected',
      'suspended', 'reinstated', 'revoked'
    )),
  note text not null default ''
    check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);

create index agent_application_events_application_idx
  on public.agent_application_events (application_id, created_at);

create trigger agent_applications_set_updated_at
  before update on public.agent_applications
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Applicant submission RPC
-- ---------------------------------------------------------------------------
create function private.submit_agent_application(
  p_full_name text,
  p_phone text,
  p_service_area text,
  p_agency_name text,
  p_license_number text,
  p_experience_years integer,
  p_specialties text[],
  p_motivation text
)
returns public.agent_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_full_name text := pg_catalog.btrim(coalesce(p_full_name, ''));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_service_area text := pg_catalog.btrim(coalesce(p_service_area, ''));
  v_agency_name text := pg_catalog.btrim(coalesce(p_agency_name, ''));
  v_license_number text := pg_catalog.btrim(coalesce(p_license_number, ''));
  v_experience integer := coalesce(p_experience_years, 0);
  v_motivation text := pg_catalog.btrim(coalesce(p_motivation, ''));
  v_specialties text[];
  v_role public.user_role;
  v_agent_status public.agent_status;
  v_app public.agent_applications%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select pg_catalog.lower(coalesce(u.email, '')) into v_email
  from auth.users u
  where u.id = v_uid;
  if pg_catalog.char_length(v_email) < 3 then
    raise exception 'EMAIL_REQUIRED' using errcode = '22023';
  end if;

  if pg_catalog.char_length(v_full_name) not between 2 and 120 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_phone) not between 6 and 40 then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_service_area) not between 2 and 160 then
    raise exception 'INVALID_SERVICE_AREA' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_agency_name) > 160 then
    raise exception 'INVALID_AGENCY' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_license_number) > 80 then
    raise exception 'INVALID_LICENSE' using errcode = '22023';
  end if;
  if v_experience not between 0 and 80 then
    raise exception 'INVALID_EXPERIENCE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_motivation) not between 20 and 2000 then
    raise exception 'INVALID_MOTIVATION' using errcode = '22023';
  end if;
  if coalesce(pg_catalog.cardinality(p_specialties), 0) = 0
     or exists (
       select 1
       from unnest(p_specialties) s
       where s not in (
         'Residential Lot', 'Farm Lot', 'Beachfront', 'Commercial Lot',
         'Hillside Lot', 'Agricultural Land', 'Vacant Land', 'Coastal Land'
       )
     ) then
    raise exception 'INVALID_SPECIALTIES' using errcode = '22023';
  end if;

  v_specialties := array(
    select distinct s from unnest(p_specialties) s order by s
  );

  select * into v_app
  from public.agent_applications a
  where a.user_id = v_uid
  for update;

  if found then
    if v_app.status = 'pending' then
      raise exception 'APPLICATION_PENDING' using errcode = 'P0001';
    elsif v_app.status = 'active' then
      raise exception 'ALREADY_AGENT' using errcode = 'P0001';
    elsif v_app.status in ('suspended', 'revoked') then
      raise exception 'APPLICATION_LOCKED' using errcode = '42501';
    end if;
  end if;

  select p.role, p.agent_status into v_role, v_agent_status
  from public.profiles p
  where p.id = v_uid
  for update;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_role = 'agent' or v_agent_status = 'active' then
    raise exception 'ALREADY_AGENT' using errcode = 'P0001';
  end if;
  if v_agent_status = 'pending' then
    raise exception 'APPLICATION_PENDING' using errcode = 'P0001';
  end if;
  if v_agent_status in ('suspended', 'revoked') then
    raise exception 'APPLICATION_LOCKED' using errcode = '42501';
  end if;

  if v_app.id is null then
    insert into public.agent_applications (
      user_id, full_name, email, phone, service_area, agency_name,
      license_number, experience_years, specialties, motivation
    )
    values (
      v_uid, v_full_name, v_email, v_phone, v_service_area, v_agency_name,
      v_license_number, v_experience, v_specialties, v_motivation
    )
    returning * into v_app;

    insert into public.agent_application_events (application_id, actor_id, action)
    values (v_app.id, v_uid, 'submitted');
  else
    update public.agent_applications
    set full_name = v_full_name,
        email = v_email,
        phone = v_phone,
        service_area = v_service_area,
        agency_name = v_agency_name,
        license_number = v_license_number,
        experience_years = v_experience,
        specialties = v_specialties,
        motivation = v_motivation,
        status = 'pending',
        decision_note = '',
        submitted_at = pg_catalog.now(),
        reviewed_at = null,
        reviewed_by = null
    where id = v_app.id
    returning * into v_app;

    insert into public.agent_application_events (application_id, actor_id, action)
    values (v_app.id, v_uid, 'resubmitted');
  end if;

  perform pg_catalog.set_config('app.agent_workflow', 'on', true);
  update public.profiles
  set agent_status = 'pending'
  where id = v_uid;
  perform pg_catalog.set_config('app.agent_workflow', '', true);

  return v_app;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin review RPC
-- ---------------------------------------------------------------------------
create function private.review_agent_application(
  p_application_id uuid,
  p_action text,
  p_note text
)
returns public.agent_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := auth.uid();
  v_action text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_action, '')));
  v_note text := pg_catalog.btrim(coalesce(p_note, ''));
  v_app public.agent_applications%rowtype;
  v_new_status public.agent_application_status;
  v_new_role public.user_role;
  v_new_agent_status public.agent_status;
  v_event_action text;
  v_notify_title text;
  v_notify_body text;
  v_notify_href text;
begin
  if v_admin is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if v_action not in ('approve', 'reject', 'suspend', 'reinstate', 'revoke') then
    raise exception 'INVALID_ACTION' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_note) > 2000 then
    raise exception 'NOTE_TOO_LONG' using errcode = '22023';
  end if;
  if v_action in ('reject', 'suspend', 'revoke')
     and pg_catalog.char_length(v_note) < 5 then
    raise exception 'NOTE_REQUIRED' using errcode = '22023';
  end if;

  select * into v_app
  from public.agent_applications a
  where a.id = p_application_id
  for update;
  if not found then
    raise exception 'APPLICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_app.user_id = v_admin then
    raise exception 'SELF_REVIEW_FORBIDDEN' using errcode = '42501';
  end if;

  if v_action = 'approve' then
    if v_app.status <> 'pending' then
      raise exception 'INVALID_STATE' using errcode = 'P0001';
    end if;
    v_new_status := 'active';
    v_new_role := 'agent';
    v_new_agent_status := 'active';
    v_event_action := 'approved';
    v_notify_title := 'Agent application approved';
    v_notify_body := 'Your KSN advisor application was approved. Your agent workspace is now active.';
    v_notify_href := '/agent';
  elsif v_action = 'reject' then
    if v_app.status <> 'pending' then
      raise exception 'INVALID_STATE' using errcode = 'P0001';
    end if;
    v_new_status := 'rejected';
    v_new_role := 'buyer';
    v_new_agent_status := 'rejected';
    v_event_action := 'rejected';
    v_notify_title := 'Agent application needs changes';
    v_notify_body := 'Your application was not approved. Review the reviewer note and reapply when ready.';
    v_notify_href := '/become-agent';
  elsif v_action = 'suspend' then
    if v_app.status <> 'active' then
      raise exception 'INVALID_STATE' using errcode = 'P0001';
    end if;
    v_new_status := 'suspended';
    v_new_role := 'buyer';
    v_new_agent_status := 'suspended';
    v_event_action := 'suspended';
    v_notify_title := 'Agent access suspended';
    v_notify_body := 'Your agent workspace access has been suspended. Review the reviewer note in your application.';
    v_notify_href := '/become-agent';
  elsif v_action = 'reinstate' then
    if v_app.status <> 'suspended' then
      raise exception 'INVALID_STATE' using errcode = 'P0001';
    end if;
    v_new_status := 'active';
    v_new_role := 'agent';
    v_new_agent_status := 'active';
    v_event_action := 'reinstated';
    v_notify_title := 'Agent access reinstated';
    v_notify_body := 'Your agent workspace access has been restored.';
    v_notify_href := '/agent';
  else
    if v_app.status not in ('active', 'suspended') then
      raise exception 'INVALID_STATE' using errcode = 'P0001';
    end if;
    v_new_status := 'revoked';
    v_new_role := 'buyer';
    v_new_agent_status := 'revoked';
    v_event_action := 'revoked';
    v_notify_title := 'Agent access revoked';
    v_notify_body := 'Your KSN agent access has been revoked. Review the reviewer note for details.';
    v_notify_href := '/become-agent';
  end if;

  update public.agent_applications
  set status = v_new_status,
      decision_note = v_note,
      reviewed_at = pg_catalog.now(),
      reviewed_by = v_admin
  where id = v_app.id
  returning * into v_app;

  perform pg_catalog.set_config('app.agent_workflow', 'on', true);
  update public.profiles
  set role = v_new_role,
      agent_status = v_new_agent_status
  where id = v_app.user_id;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;
  perform pg_catalog.set_config('app.agent_workflow', '', true);

  insert into public.agent_application_events (application_id, actor_id, action, note)
  values (v_app.id, v_admin, v_event_action, v_note);

  insert into public.notifications (user_id, type, title, body, href)
  values (v_app.user_id, 'system', v_notify_title, v_notify_body, v_notify_href);

  return v_app;
end;
$$;

create function public.submit_agent_application(
  p_full_name text,
  p_phone text,
  p_service_area text,
  p_agency_name text,
  p_license_number text,
  p_experience_years integer,
  p_specialties text[],
  p_motivation text
)
returns public.agent_applications
language sql
security invoker
set search_path = ''
as $$
  select * from private.submit_agent_application(
    p_full_name, p_phone, p_service_area, p_agency_name,
    p_license_number, p_experience_years, p_specialties, p_motivation
  );
$$;

create function public.review_agent_application(
  p_application_id uuid,
  p_action text,
  p_note text
)
returns public.agent_applications
language sql
security invoker
set search_path = ''
as $$
  select * from private.review_agent_application(p_application_id, p_action, p_note);
$$;

-- ---------------------------------------------------------------------------
-- Gate existing agent-side RPCs on active agent access
-- ---------------------------------------------------------------------------
create or replace function private.request_viewing(
  p_listing_id text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text
)
returns public.viewings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_agent uuid;
  v_row public.viewings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select l.agent_id into v_agent
  from public.listings l
  where l.id = p_listing_id
    and l.status = 'active'
    and private.is_active_agent(l.agent_id);
  if v_agent is null then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'NAME_REQUIRED' using errcode = '22023';
  end if;
  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_email, ''))) = 0 then
    raise exception 'EMAIL_REQUIRED' using errcode = '22023';
  end if;

  perform private.validate_slot(p_date, p_time);

  begin
    insert into public.viewings (
      listing_id, buyer_id, agent_id, date_key, time_slot,
      contact_name, contact_email, contact_phone, note
    )
    values (
      p_listing_id, v_uid, v_agent, p_date, p_time,
      pg_catalog.btrim(p_name), pg_catalog.btrim(p_email),
      pg_catalog.btrim(coalesce(p_phone, '')), pg_catalog.btrim(coalesce(p_note, ''))
    )
    returning * into v_row;
  exception when unique_violation then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

create or replace function private.send_inquiry(p_listing_id text, p_body text)
returns public.inquiry_threads
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_agent uuid;
  v_buyer_name text;
  v_body text := pg_catalog.btrim(coalesce(p_body, ''));
  v_thread public.inquiry_threads%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if pg_catalog.char_length(v_body) < 1 or pg_catalog.char_length(v_body) > 4000 then
    raise exception 'INVALID_BODY' using errcode = '22023';
  end if;

  select l.agent_id into v_agent
  from public.listings l
  where l.id = p_listing_id
    and l.status = 'active'
    and private.is_active_agent(l.agent_id);
  if v_agent is null then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  select p.name into v_buyer_name from public.profiles p where p.id = v_uid;
  v_buyer_name := coalesce(nullif(pg_catalog.btrim(v_buyer_name), ''), 'Buyer');

  insert into public.inquiry_threads (listing_id, buyer_id, agent_id, buyer_name, last_message_at)
  values (p_listing_id, v_uid, v_agent, v_buyer_name, pg_catalog.now())
  on conflict (listing_id, buyer_id)
  do update set last_message_at = excluded.last_message_at,
                buyer_name = excluded.buyer_name
  returning * into v_thread;

  insert into public.inquiry_messages (thread_id, sender_id, body)
  values (v_thread.id, v_uid, v_body);

  update public.inquiry_threads
  set last_message_at = pg_catalog.now(),
      buyer_last_read_at = pg_catalog.now()
  where id = v_thread.id
  returning * into v_thread;

  return v_thread;
end;
$$;

create or replace function private.send_message(p_thread_id uuid, p_body text)
returns public.inquiry_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := pg_catalog.btrim(coalesce(p_body, ''));
  v_thread public.inquiry_threads%rowtype;
  v_msg public.inquiry_messages%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if pg_catalog.char_length(v_body) < 1 or pg_catalog.char_length(v_body) > 4000 then
    raise exception 'INVALID_BODY' using errcode = '22023';
  end if;

  select * into v_thread
  from public.inquiry_threads t
  where t.id = p_thread_id
  for update;
  if not found or (v_thread.buyer_id <> v_uid and v_thread.agent_id <> v_uid) then
    raise exception 'THREAD_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_thread.agent_id = v_uid
     and v_thread.buyer_id <> v_uid
     and not private.is_active_agent(v_uid) then
    raise exception 'THREAD_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into public.inquiry_messages (thread_id, sender_id, body)
  values (v_thread.id, v_uid, v_body)
  returning * into v_msg;

  update public.inquiry_threads
  set last_message_at = pg_catalog.now(),
      buyer_last_read_at = case when buyer_id = v_uid then pg_catalog.now() else buyer_last_read_at end,
      agent_last_read_at = case when agent_id = v_uid then pg_catalog.now() else agent_last_read_at end
  where id = v_thread.id;

  return v_msg;
end;
$$;

create or replace function private.mark_thread_read(p_thread_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  update public.inquiry_threads
  set buyer_last_read_at = case when buyer_id = v_uid then pg_catalog.now() else buyer_last_read_at end,
      agent_last_read_at = case when agent_id = v_uid then pg_catalog.now() else agent_last_read_at end
  where id = p_thread_id
    and (
      buyer_id = v_uid
      or (agent_id = v_uid and private.is_active_agent(v_uid))
    );

  if not found then
    raise exception 'THREAD_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function private.reschedule_viewing(
  p_reference text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text
)
returns public.viewings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.viewings%rowtype;
  v_is_agent boolean;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.viewings v
  where v.reference = p_reference and (v.buyer_id = v_uid or v.agent_id = v_uid)
  for update;
  if not found then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status not in ('requested', 'confirmed') then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  v_is_agent := v_row.agent_id = v_uid;

  if v_is_agent and v_row.buyer_id <> v_uid and not private.is_active_agent(v_uid) then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not v_is_agent then
    if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_name, ''))) = 0 then
      raise exception 'NAME_REQUIRED' using errcode = '22023';
    end if;
    if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_email, ''))) = 0 then
      raise exception 'EMAIL_REQUIRED' using errcode = '22023';
    end if;
  end if;

  perform private.validate_slot(p_date, p_time);

  begin
    update public.viewings
    set date_key = p_date,
        time_slot = p_time,
        contact_name = case when v_is_agent then coalesce(nullif(pg_catalog.btrim(coalesce(p_name, '')), ''), contact_name) else pg_catalog.btrim(p_name) end,
        contact_email = case when v_is_agent then coalesce(nullif(pg_catalog.btrim(coalesce(p_email, '')), ''), contact_email) else pg_catalog.btrim(p_email) end,
        contact_phone = case when v_is_agent then coalesce(nullif(pg_catalog.btrim(coalesce(p_phone, '')), ''), contact_phone) else pg_catalog.btrim(coalesce(p_phone, '')) end,
        note = case when v_is_agent then note else pg_catalog.btrim(coalesce(p_note, '')) end,
        status = case when v_is_agent then status else 'requested' end,
        rescheduled_by = case when v_is_agent then 'advisor' else 'buyer' end
    where id = v_row.id
    returning * into v_row;
  exception when unique_violation then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

create or replace function private.cancel_viewing(p_reference text)
returns public.viewings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.viewings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.viewings v
  where v.reference = p_reference and (v.buyer_id = v_uid or v.agent_id = v_uid)
  for update;
  if not found then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.buyer_id <> v_uid and not private.is_active_agent(v_uid) then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status in ('completed', 'cancelled') then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  update public.viewings
  set status = 'cancelled'
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function private.update_viewing_status(p_reference text, p_status text)
returns public.viewings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.viewings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_row
  from public.viewings v
  where v.reference = p_reference and v.agent_id = v_uid
  for update;
  if not found then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not (
    (p_status = 'confirmed' and v_row.status = 'requested')
    or (p_status = 'completed' and v_row.status = 'confirmed')
    or (p_status = 'cancelled' and v_row.status in ('requested', 'confirmed'))
  ) then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  update public.viewings
  set status = p_status::public.viewing_status
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.agent_applications enable row level security;
alter table public.agent_application_events enable row level security;

create policy agent_applications_select_own_or_admin on public.agent_applications
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy agent_application_events_select_own_or_admin on public.agent_application_events
  for select to authenticated
  using (
    private.is_admin()
    or exists (
      select 1
      from public.agent_applications a
      where a.id = agent_application_events.application_id
        and a.user_id = (select auth.uid())
    )
  );

create policy profiles_select_admin on public.profiles
  for select to authenticated
  using (private.is_admin());

drop policy listings_select_public_or_own on public.listings;

create policy listings_select_public on public.listings
  for select to anon, authenticated
  using (status = 'active');

create policy listings_select_active_agent on public.listings
  for select to authenticated
  using (agent_id = (select auth.uid()) and private.is_active_agent());

drop policy viewings_select_participant on public.viewings;

create policy viewings_select_participant on public.viewings
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or (agent_id = (select auth.uid()) and private.is_active_agent())
  );

drop policy inquiry_threads_select_participant on public.inquiry_threads;

create policy inquiry_threads_select_participant on public.inquiry_threads
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or (agent_id = (select auth.uid()) and private.is_active_agent())
  );

drop policy inquiry_messages_select_participant on public.inquiry_messages;

create policy inquiry_messages_select_participant on public.inquiry_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.inquiry_threads t
      where t.id = inquiry_messages.thread_id
        and (
          t.buyer_id = (select auth.uid())
          or (t.agent_id = (select auth.uid()) and private.is_active_agent())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke all on public.agent_applications, public.agent_application_events
  from public, anon, authenticated;

grant select on public.agent_applications, public.agent_application_events
  to authenticated;
grant all on public.agent_applications, public.agent_application_events
  to service_role;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

revoke all on function private.is_active_agent(uuid) from public, anon, authenticated;
grant execute on function private.is_active_agent(uuid) to authenticated;

revoke all on function private.submit_agent_application(
  text, text, text, text, text, integer, text[], text
) from public, anon, authenticated;
grant execute on function private.submit_agent_application(
  text, text, text, text, text, integer, text[], text
) to authenticated;

revoke all on function private.review_agent_application(uuid, text, text)
  from public, anon, authenticated;
grant execute on function private.review_agent_application(uuid, text, text)
  to authenticated;

revoke all on function public.submit_agent_application(
  text, text, text, text, text, integer, text[], text
) from public, anon;
grant execute on function public.submit_agent_application(
  text, text, text, text, text, integer, text[], text
) to authenticated, service_role;

revoke all on function public.review_agent_application(uuid, text, text)
  from public, anon;
grant execute on function public.review_agent_application(uuid, text, text)
  to authenticated, service_role;

notify pgrst, 'reload schema';
