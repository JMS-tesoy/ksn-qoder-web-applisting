-- Viewing visit formats (in-person vs live video walk) with an optional
-- authorized local representative for OFW buyers, plus aligned visit slots
-- (09:00, 10:30, 13:30, 15:00, 16:30) shared with the Flutter and web clients.
-- Legacy time slots remain allowed by the table constraint so historical rows
-- stay valid, but validate_slot/available_slots only offer the aligned set.
-- Existing 7-argument request/reschedule RPC calls keep working through
-- defaults on the new arguments.
--
-- Rollback: drop function public.request_viewing(text, date, text, text, text,
-- text, text, text, text), private.request_viewing(text, date, text, text,
-- text, text, text, text, text), public.reschedule_viewing(text, date, text,
-- text, text, text, text, text, text), private.reschedule_viewing(text, date,
-- text, text, text, text, text, text, text); recreate the 7-argument
-- private/public request_viewing and reschedule_viewing from
-- 20261228000000_fix_workflow_race_conditions.sql and
-- 20261220090000_agent_onboarding_workflow.sql; recreate private.validate_slot
-- and private.available_slots from 20261219041956_buyer_core_schema.sql;
-- alter table public.viewings drop constraint viewings_visit_format_check,
-- drop constraint viewings_time_slot_check, add constraint
-- viewings_time_slot_check check (time_slot in ('09:00','10:30','13:00',
-- '14:30','16:00')), drop column visit_format, drop column local_representative.

alter table public.viewings
  add column if not exists visit_format text not null default 'in_person',
  add column if not exists local_representative text not null default '';

alter table public.viewings
  drop constraint if exists viewings_visit_format_check;
alter table public.viewings
  add constraint viewings_visit_format_check
  check (visit_format in ('in_person', 'live_video'));

alter table public.viewings
  drop constraint if exists viewings_time_slot_check;
alter table public.viewings
  add constraint viewings_time_slot_check
  check (time_slot in ('09:00', '10:30', '13:30', '15:00', '16:30', '13:00', '14:30', '16:00'));

-- ---------------------------------------------------------------------------
-- Scheduling: aligned slots
-- ---------------------------------------------------------------------------
create or replace function private.validate_slot(p_date date, p_time text)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_today date := private.manila_today();
begin
  if p_time is null or p_time not in ('09:00', '10:30', '13:30', '15:00', '16:30') then
    raise exception 'INVALID_SLOT' using errcode = '22023';
  end if;
  if p_date is null or p_date < v_today + 1 or p_date > v_today + 75 then
    raise exception 'DATE_OUT_OF_WINDOW' using errcode = '22023';
  end if;
  if extract(dow from p_date) = 0 then
    raise exception 'DATE_CLOSED' using errcode = '22023';
  end if;
end;
$$;

create or replace function private.available_slots(p_listing_id text, p_from date, p_to date)
returns table (date_key date, time_slot text)
language sql
stable
security definer
set search_path = ''
as $$
  with listing as (
    select l.agent_id
    from public.listings l
    where l.id = p_listing_id and l.status = 'active'
  ),
  bounds as (
    select
      greatest(coalesce(p_from, private.manila_today() + 1), private.manila_today() + 1) as d_from,
      least(coalesce(p_to, private.manila_today() + 75), private.manila_today() + 75) as d_to
  ),
  days as (
    select g::date as d
    from bounds
    cross join lateral pg_catalog.generate_series(
      bounds.d_from::timestamp, bounds.d_to::timestamp, interval '1 day'
    ) as g
    where extract(dow from g) <> 0
  ),
  slots(time_slot) as (
    values ('09:00'), ('10:30'), ('13:30'), ('15:00'), ('16:30')
  )
  select d.d, s.time_slot
  from days d
  cross join slots s
  cross join listing
  where not exists (
    select 1
    from public.viewings v
    where v.agent_id = listing.agent_id
      and v.date_key = d.d
      and v.time_slot = s.time_slot
      and v.status in ('requested', 'confirmed')
  )
  order by d.d, s.time_slot;
$$;

-- ---------------------------------------------------------------------------
-- Viewings: request (adds visit format and local representative)
-- ---------------------------------------------------------------------------
drop function if exists public.request_viewing(text, date, text, text, text, text, text);
drop function if exists private.request_viewing(text, date, text, text, text, text, text);

create function private.request_viewing(
  p_listing_id text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text,
  p_visit_format text default 'in_person',
  p_local_representative text default ''
)
returns public.viewings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_agent uuid;
  v_format text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_visit_format, 'in_person')));
  v_representative text := pg_catalog.btrim(coalesce(p_local_representative, ''));
  v_row public.viewings%rowtype;
  v_existing public.viewings%rowtype;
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
  if v_format not in ('in_person', 'live_video') then
    raise exception 'INVALID_VISIT_FORMAT' using errcode = '22023';
  end if;
  if v_format = 'live_video' then
    v_representative := '';
  end if;

  perform private.validate_slot(p_date, p_time);

  begin
    insert into public.viewings (
      listing_id, buyer_id, agent_id, date_key, time_slot,
      contact_name, contact_email, contact_phone, note,
      visit_format, local_representative
    )
    values (
      p_listing_id, v_uid, v_agent, p_date, p_time,
      pg_catalog.btrim(p_name), pg_catalog.btrim(p_email),
      pg_catalog.btrim(coalesce(p_phone, '')), pg_catalog.btrim(coalesce(p_note, '')),
      v_format, v_representative
    )
    returning * into v_row;
  exception when unique_violation then
    select * into v_existing
    from public.viewings v
    where v.agent_id = v_agent
      and v.date_key = p_date
      and v.time_slot = p_time
      and v.status in ('requested', 'confirmed')
      and v.buyer_id = v_uid
      and v.listing_id = p_listing_id;
    if found then
      return v_existing;
    end if;
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Viewings: reschedule (optionally updates visit format/representative)
-- ---------------------------------------------------------------------------
drop function if exists public.reschedule_viewing(text, date, text, text, text, text, text);
drop function if exists private.reschedule_viewing(text, date, text, text, text, text, text);

create function private.reschedule_viewing(
  p_reference text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text,
  p_visit_format text default null,
  p_local_representative text default null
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
  v_format text;
  v_representative text;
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

  if p_visit_format is null then
    v_format := v_row.visit_format;
  else
    v_format := pg_catalog.lower(pg_catalog.btrim(p_visit_format));
    if v_format not in ('in_person', 'live_video') then
      raise exception 'INVALID_VISIT_FORMAT' using errcode = '22023';
    end if;
  end if;

  if v_format = 'live_video' then
    v_representative := '';
  elsif p_local_representative is not null then
    v_representative := pg_catalog.btrim(p_local_representative);
  else
    v_representative := v_row.local_representative;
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
        visit_format = v_format,
        local_representative = v_representative,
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

-- ---------------------------------------------------------------------------
-- Public RPC wrappers (security invoker; logic lives in private schema)
-- ---------------------------------------------------------------------------
create function public.request_viewing(
  p_listing_id text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text,
  p_visit_format text default 'in_person',
  p_local_representative text default ''
)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.request_viewing(
    p_listing_id, p_date, p_time, p_name, p_email, p_phone, p_note,
    p_visit_format, p_local_representative
  );
$$;

create function public.reschedule_viewing(
  p_reference text,
  p_date date,
  p_time text,
  p_name text,
  p_email text,
  p_phone text,
  p_note text,
  p_visit_format text default null,
  p_local_representative text default null
)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.reschedule_viewing(
    p_reference, p_date, p_time, p_name, p_email, p_phone, p_note,
    p_visit_format, p_local_representative
  );
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function private.request_viewing(text, date, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function private.request_viewing(text, date, text, text, text, text, text, text, text) to authenticated, service_role;
revoke all on function private.reschedule_viewing(text, date, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function private.reschedule_viewing(text, date, text, text, text, text, text, text, text) to authenticated, service_role;
revoke all on function public.request_viewing(text, date, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.request_viewing(text, date, text, text, text, text, text, text, text) to authenticated, service_role;
revoke all on function public.reschedule_viewing(text, date, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.reschedule_viewing(text, date, text, text, text, text, text, text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
