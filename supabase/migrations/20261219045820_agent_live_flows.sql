-- Support live agent-side visit management and two-way inquiry threads.

alter table public.inquiry_threads
  add column if not exists buyer_name text not null default '';

alter table public.viewings
  add column if not exists rescheduled_by text
    check (rescheduled_by in ('buyer', 'advisor'));

update public.inquiry_threads t
set buyer_name = p.name
from public.profiles p
where p.id = t.buyer_id and t.buyer_name = '';

-- Keep agent-side visit links pointing at the visits workspace.
create or replace function private.notify_on_viewing_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_date text;
begin
  select l.title into v_title from public.listings l where l.id = new.listing_id;
  v_title := coalesce(v_title, 'a parcel');
  v_date := pg_catalog.to_char(new.date_key, 'FMMon FMDD, YYYY');

  insert into public.notifications (user_id, type, title, body, href)
  values (
    new.agent_id,
    'visit',
    'New visit request',
    new.contact_name || ' requested a visit to ' || v_title || ' on ' || v_date || ' at ' || new.time_slot || '.',
    '/agent/visits'
  );

  insert into public.notifications (user_id, type, title, body, href)
  values (
    new.buyer_id,
    'visit',
    'Visit request received',
    'Your visit request for ' || v_title || ' on ' || v_date || ' at ' || new.time_slot || ' was saved. The advisor will confirm shortly.',
    '/visits'
  );

  return new;
end;
$$;

-- Point agent-side message notifications at the agent messages workspace.
create or replace function private.notify_on_message_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_thread public.inquiry_threads%rowtype;
  v_title text;
  v_from_buyer boolean;
  v_recipient uuid;
begin
  select * into v_thread from public.inquiry_threads t where t.id = new.thread_id;
  if not found then
    return new;
  end if;

  v_from_buyer := new.sender_id = v_thread.buyer_id;
  v_recipient := case when v_from_buyer then v_thread.agent_id else v_thread.buyer_id end;
  if v_recipient is null then
    return new;
  end if;

  select l.title into v_title from public.listings l where l.id = v_thread.listing_id;
  v_title := coalesce(v_title, 'a parcel');

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_recipient,
    'message',
    case when v_from_buyer then 'New inquiry about ' || v_title else 'New reply about ' || v_title end,
    pg_catalog.left(new.body, 160),
    case when v_from_buyer
      then '/agent/messages?thread=' || v_thread.id::text
      else '/messages?thread=' || v_thread.id::text
    end
  );

  return new;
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
  where l.id = p_listing_id and l.status = 'active';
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

create function private.update_viewing_status(p_reference text, p_status text)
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

-- Notify the buyer when an advisor moves a visit to a new time.
create function private.notify_on_viewing_reschedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_date text;
begin
  if new.rescheduled_by is distinct from 'advisor' then
    return new;
  end if;
  if new.date_key is not distinct from old.date_key
     and new.time_slot is not distinct from old.time_slot then
    return new;
  end if;

  select l.title into v_title from public.listings l where l.id = new.listing_id;
  v_title := coalesce(v_title, 'a parcel');
  v_date := pg_catalog.to_char(new.date_key, 'FMMon FMDD, YYYY');

  insert into public.notifications (user_id, type, title, body, href)
  values (
    new.buyer_id,
    'visit',
    'Visit time updated',
    'Your advisor moved your visit to ' || v_title || ' to ' || v_date || ' at ' || new.time_slot || '.',
    '/visits'
  );

  return new;
end;
$$;

create trigger viewings_notify_reschedule
  after update of date_key, time_slot on public.viewings
  for each row execute function private.notify_on_viewing_reschedule();

create function public.update_viewing_status(p_reference text, p_status text)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.update_viewing_status(p_reference, p_status);
$$;

grant execute on function private.update_viewing_status(text, text) to authenticated;
revoke all on function public.update_viewing_status(text, text) from public, anon;
grant execute on function public.update_viewing_status(text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
