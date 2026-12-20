-- KSN Property Finder — Milestone 1 (buyer core)
-- Profiles, catalog listings, favorites, viewings, inquiry threads/messages,
-- notifications, row-level security, and RPC functions exposed to the app.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('buyer', 'agent');
create type public.listing_status as enum ('active', 'draft', 'paused', 'sold');
create type public.viewing_status as enum ('requested', 'confirmed', 'completed', 'cancelled');
create type public.notification_type as enum ('listing', 'visit', 'message', 'system');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  location text not null default '',
  bio text not null default '',
  avatar_tone text not null default 'forest'
    check (avatar_tone in ('forest', 'clay', 'sun', 'moss', 'sage')),
  intent text not null default 'browsing'
    check (intent in ('home', 'investment', 'farm', 'browsing')),
  role public.user_role not null default 'buyer',
  preferences jsonb not null default '{
    "propertyTypes": ["Residential Lot", "Coastal Land"],
    "minBudget": 2000000,
    "maxBudget": 8000000,
    "contactPreference": "email",
    "viewingReminders": true,
    "newListings": true,
    "priceDrops": false,
    "advisorNotes": true
  }'::jsonb check (jsonb_typeof(preferences) = 'object'),
  verified boolean not null default false,
  member_since date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id text primary key,
  slug text not null unique,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  status public.listing_status not null default 'active',
  title text not null,
  city text not null,
  barangay text,
  province text not null,
  price bigint,
  price_per_sqm numeric(12, 2),
  area_sqm numeric not null,
  property_type text not null check (property_type in (
    'Residential Lot', 'Farm Lot', 'Beachfront', 'Commercial Lot',
    'Hillside Lot', 'Agricultural Land', 'Vacant Land', 'Coastal Land'
  )),
  description text not null default '',
  features text[] not null default '{}',
  images text[] not null default '{}',
  featured boolean not null default false,
  is_new boolean not null default false,
  title_status text,
  zoning text,
  terrain text,
  road_access text,
  utilities text,
  view text,
  listed_at date,
  accessibility text[] not null default '{}',
  legal_details text[] not null default '{}',
  financial_details text[] not null default '{}',
  payment_terms text[] not null default '{}',
  amenities jsonb not null default '{"existing": [], "advertisedOrUnconfirmed": [], "planned": []}'::jsonb,
  alternative_reported_values text[] not null default '{}',
  verification_notes text[] not null default '{}',
  verification_status text not null default 'needs_verification'
    check (verification_status in ('verified', 'needs_verification')),
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listings_status_city_idx on public.listings (status, city);
create index listings_agent_idx on public.listings (agent_id);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create sequence public.viewing_reference_seq start with 2049;

create table public.viewings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KSN-V-' || nextval('public.viewing_reference_seq')),
  listing_id text not null references public.listings (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  date_key date not null,
  time_slot text not null
    check (time_slot in ('09:00', '10:30', '13:00', '14:30', '16:00')),
  status public.viewing_status not null default 'requested',
  contact_name text not null default '',
  contact_email text not null default '',
  contact_phone text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index viewings_active_slot_idx
  on public.viewings (agent_id, date_key, time_slot)
  where status in ('requested', 'confirmed');
create index viewings_buyer_idx on public.viewings (buyer_id, date_key);
create index viewings_agent_idx on public.viewings (agent_id, date_key);

create table public.inquiry_threads (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  buyer_last_read_at timestamptz,
  agent_last_read_at timestamptz,
  unique (listing_id, buyer_id)
);

create index inquiry_threads_buyer_idx on public.inquiry_threads (buyer_id, last_message_at desc);
create index inquiry_threads_agent_idx on public.inquiry_threads (agent_id, last_message_at desc);

create table public.inquiry_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.inquiry_threads (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index inquiry_messages_thread_idx on public.inquiry_messages (thread_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text not null default '',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- Helper functions (private schema)
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create function private.manila_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (pg_catalog.now() at time zone 'Asia/Manila')::date;
$$;

create function private.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'role cannot be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_intent text;
begin
  v_name := coalesce(
    nullif(pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), ''),
    nullif(pg_catalog.split_part(coalesce(new.email, ''), '@', 1), ''),
    'KSN guest'
  );
  v_phone := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'phone', ''));
  v_intent := coalesce(new.raw_user_meta_data ->> 'intent', 'browsing');
  if v_intent not in ('home', 'investment', 'farm', 'browsing') then
    v_intent := 'browsing';
  end if;

  insert into public.profiles (id, name, phone, intent)
  values (new.id, v_name, v_phone, v_intent)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function private.guard_profile_role();

create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function private.set_updated_at();

create trigger viewings_set_updated_at
  before update on public.viewings
  for each row execute function private.set_updated_at();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Booking helpers and RPC implementations (private schema)
-- ---------------------------------------------------------------------------
create function private.validate_slot(p_date date, p_time text)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_today date := private.manila_today();
begin
  if p_time is null or p_time not in ('09:00', '10:30', '13:00', '14:30', '16:00') then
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

create function private.available_slots(p_listing_id text, p_from date, p_to date)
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
    values ('09:00'), ('10:30'), ('13:00'), ('14:30'), ('16:00')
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

create function private.request_viewing(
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
  where l.id = p_listing_id and l.status = 'active';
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

create function private.reschedule_viewing(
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
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.viewings v
  where v.reference = p_reference and v.buyer_id = v_uid
  for update;
  if not found then
    raise exception 'VIEWING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status not in ('requested', 'confirmed') then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'NAME_REQUIRED' using errcode = '22023';
  end if;
  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_email, ''))) = 0 then
    raise exception 'EMAIL_REQUIRED' using errcode = '22023';
  end if;

  perform private.validate_slot(p_date, p_time);

  begin
    update public.viewings
    set date_key = p_date,
        time_slot = p_time,
        contact_name = pg_catalog.btrim(p_name),
        contact_email = pg_catalog.btrim(p_email),
        contact_phone = pg_catalog.btrim(coalesce(p_phone, '')),
        note = pg_catalog.btrim(coalesce(p_note, '')),
        status = 'requested'
    where id = v_row.id
    returning * into v_row;
  exception when unique_violation then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

create function private.cancel_viewing(p_reference text)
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
  where v.reference = p_reference and v.buyer_id = v_uid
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

create function private.send_inquiry(p_listing_id text, p_body text)
returns public.inquiry_threads
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_agent uuid;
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

  insert into public.inquiry_threads (listing_id, buyer_id, agent_id, last_message_at)
  values (p_listing_id, v_uid, v_agent, pg_catalog.now())
  on conflict (listing_id, buyer_id)
  do update set last_message_at = excluded.last_message_at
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

create function private.send_message(p_thread_id uuid, p_body text)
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

create function private.mark_thread_read(p_thread_id uuid)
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
  where id = p_thread_id and (buyer_id = v_uid or agent_id = v_uid);

  if not found then
    raise exception 'THREAD_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Notification triggers (insert-only, security definer)
-- ---------------------------------------------------------------------------
create function private.notify_on_viewing_insert()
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
    '/agent/leads'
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

create function private.notify_on_viewing_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_date text;
  v_title_text text;
  v_body text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status not in ('confirmed', 'completed', 'cancelled') then
    return new;
  end if;
  -- A buyer cancelling their own request does not need a notification.
  if new.status = 'cancelled' and auth.uid() is not distinct from new.buyer_id then
    return new;
  end if;

  select l.title into v_title from public.listings l where l.id = new.listing_id;
  v_title := coalesce(v_title, 'a parcel');
  v_date := pg_catalog.to_char(new.date_key, 'FMMon FMDD, YYYY');

  if new.status = 'confirmed' then
    v_title_text := 'Visit confirmed';
    v_body := 'Your visit to ' || v_title || ' on ' || v_date || ' at ' || new.time_slot || ' is confirmed.';
  elsif new.status = 'completed' then
    v_title_text := 'Visit completed';
    v_body := 'Your visit to ' || v_title || ' on ' || v_date || ' at ' || new.time_slot || ' is marked completed.';
  else
    v_title_text := 'Visit cancelled';
    v_body := 'Your visit to ' || v_title || ' on ' || v_date || ' at ' || new.time_slot || ' was cancelled.';
  end if;

  insert into public.notifications (user_id, type, title, body, href)
  values (new.buyer_id, 'visit', v_title_text, v_body, '/visits');

  return new;
end;
$$;

create function private.notify_on_message_insert()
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
    case when v_from_buyer then '/agent/leads' else '/messages?thread=' || v_thread.id::text end
  );

  return new;
end;
$$;

create trigger viewings_notify_insert
  after insert on public.viewings
  for each row execute function private.notify_on_viewing_insert();

create trigger viewings_notify_status_change
  after update of status on public.viewings
  for each row execute function private.notify_on_viewing_status_change();

create trigger inquiry_messages_notify_insert
  after insert on public.inquiry_messages
  for each row execute function private.notify_on_message_insert();

-- ---------------------------------------------------------------------------
-- Public RPC wrappers (security invoker; logic lives in private schema)
-- ---------------------------------------------------------------------------
create function public.available_slots(p_listing_id text, p_from date, p_to date)
returns table (date_key date, time_slot text)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.date_key, s.time_slot from private.available_slots(p_listing_id, p_from, p_to) s;
$$;

create function public.request_viewing(
  p_listing_id text, p_date date, p_time text,
  p_name text, p_email text, p_phone text, p_note text
)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.request_viewing(p_listing_id, p_date, p_time, p_name, p_email, p_phone, p_note);
$$;

create function public.reschedule_viewing(
  p_reference text, p_date date, p_time text,
  p_name text, p_email text, p_phone text, p_note text
)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.reschedule_viewing(p_reference, p_date, p_time, p_name, p_email, p_phone, p_note);
$$;

create function public.cancel_viewing(p_reference text)
returns public.viewings
language sql
security invoker
set search_path = ''
as $$
  select * from private.cancel_viewing(p_reference);
$$;

create function public.send_inquiry(p_listing_id text, p_body text)
returns public.inquiry_threads
language sql
security invoker
set search_path = ''
as $$
  select * from private.send_inquiry(p_listing_id, p_body);
$$;

create function public.send_message(p_thread_id uuid, p_body text)
returns public.inquiry_messages
language sql
security invoker
set search_path = ''
as $$
  select * from private.send_message(p_thread_id, p_body);
$$;

create function public.mark_thread_read(p_thread_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.mark_thread_read(p_thread_id);
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.viewings enable row level security;
alter table public.inquiry_threads enable row level security;
alter table public.inquiry_messages enable row level security;
alter table public.notifications enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy listings_select_public_or_own on public.listings
  for select to anon, authenticated
  using (status = 'active' or agent_id = (select auth.uid()));

create policy favorites_select_own on public.favorites
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy favorites_insert_own on public.favorites
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.listings l
      where l.id = favorites.listing_id and l.status = 'active'
    )
  );

create policy favorites_delete_own on public.favorites
  for delete to authenticated
  using (user_id = (select auth.uid()));

create policy viewings_select_participant on public.viewings
  for select to authenticated
  using (buyer_id = (select auth.uid()) or agent_id = (select auth.uid()));

create policy inquiry_threads_select_participant on public.inquiry_threads
  for select to authenticated
  using (buyer_id = (select auth.uid()) or agent_id = (select auth.uid()));

create policy inquiry_messages_select_participant on public.inquiry_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.inquiry_threads t
      where t.id = inquiry_messages.thread_id
        and (t.buyer_id = (select auth.uid()) or t.agent_id = (select auth.uid()))
    )
  );

create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy notifications_delete_own on public.notifications
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to authenticated, service_role;

revoke all on public.profiles, public.listings, public.favorites, public.viewings,
  public.inquiry_threads, public.inquiry_messages, public.notifications
  from anon, authenticated;
revoke all on sequence public.viewing_reference_seq from anon, authenticated;

grant select on public.listings to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (name, phone, location, bio, avatar_tone, intent, preferences)
  on public.profiles to authenticated;

grant select, insert, delete on public.favorites to authenticated;
grant select on public.viewings, public.inquiry_threads, public.inquiry_messages to authenticated;
grant select, update (read_at), delete on public.notifications to authenticated;

grant all on public.profiles, public.listings, public.favorites, public.viewings,
  public.inquiry_threads, public.inquiry_messages, public.notifications
  to service_role;
grant all on sequence public.viewing_reference_seq to service_role;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.available_slots(text, date, date) to authenticated;
grant execute on function private.request_viewing(text, date, text, text, text, text, text) to authenticated;
grant execute on function private.reschedule_viewing(text, date, text, text, text, text, text) to authenticated;
grant execute on function private.cancel_viewing(text) to authenticated;
grant execute on function private.send_inquiry(text, text) to authenticated;
grant execute on function private.send_message(uuid, text) to authenticated;
grant execute on function private.mark_thread_read(uuid) to authenticated;

revoke all on function public.available_slots(text, date, date) from public, anon;
revoke all on function public.request_viewing(text, date, text, text, text, text, text) from public, anon;
revoke all on function public.reschedule_viewing(text, date, text, text, text, text, text) from public, anon;
revoke all on function public.cancel_viewing(text) from public, anon;
revoke all on function public.send_inquiry(text, text) from public, anon;
revoke all on function public.send_message(uuid, text) from public, anon;
revoke all on function public.mark_thread_read(uuid) from public, anon;

grant execute on function public.available_slots(text, date, date) to authenticated, service_role;
grant execute on function public.request_viewing(text, date, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.reschedule_viewing(text, date, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.cancel_viewing(text) to authenticated, service_role;
grant execute on function public.send_inquiry(text, text) to authenticated, service_role;
grant execute on function public.send_message(uuid, text) to authenticated, service_role;
grant execute on function public.mark_thread_read(uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
