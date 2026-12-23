-- Shared reservations: ₱50,000 fee, 30-day hold, buyer stage progression.
-- Writes go through RPCs only.
-- Rollback: drop tables; drop functions; drop sequence; drop enums
-- reservation_status, reservation_method.

create type public.reservation_status as enum (
  'reserved',
  'due-diligence',
  'payments',
  'completed',
  'cancelled'
);

create type public.reservation_method as enum (
  'bank',
  'gcash',
  'card'
);

create sequence public.reservation_reference_seq start with 2482;

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KSN-R-' || nextval('public.reservation_reference_seq')),
  listing_id text not null references public.listings (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  fee bigint not null default 50000
    check (fee = 50000),
  method public.reservation_method not null,
  status public.reservation_status not null default 'reserved',
  contact_name text not null
    check (char_length(btrim(contact_name)) between 2 and 80),
  contact_email text not null
    check (char_length(btrim(contact_email)) between 3 and 120),
  contact_phone text not null
    check (char_length(btrim(contact_phone)) between 6 and 24),
  reserved_at timestamptz not null default now(),
  hold_expires_at timestamptz not null default (now() + interval '30 days'),
  updated_at timestamptz not null default now()
);

create unique index reservations_one_active_per_listing_idx
  on public.reservations (listing_id)
  where status not in ('cancelled', 'completed');
create index reservations_buyer_idx on public.reservations (buyer_id, reserved_at desc);
create index reservations_agent_idx on public.reservations (agent_id, reserved_at desc);

create trigger reservations_set_updated_at
  before update on public.reservations
  for each row execute function private.set_updated_at();

create function private.create_reservation(
  p_listing_id text,
  p_method text,
  p_name text,
  p_email text,
  p_phone text
)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_listing record;
  v_existing public.reservations%rowtype;
  v_row public.reservations%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select l.id, l.agent_id, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active';
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_listing.agent_id = v_uid then
    raise exception 'CANNOT_RESERVE_OWN_LISTING' using errcode = '42501';
  end if;

  if p_method is null or p_method not in ('bank', 'gcash', 'card') then
    raise exception 'INVALID_METHOD' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_name) not between 2 and 80 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_email) not between 3 and 120
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_phone) not between 6 and 24 then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;

  select * into v_existing
  from public.reservations r
  where r.listing_id = p_listing_id
    and r.status not in ('cancelled', 'completed')
  for update;
  if found then
    if v_existing.buyer_id = v_uid then
      return v_existing;
    end if;
    raise exception 'RESERVATION_ALREADY_ACTIVE' using errcode = 'P0001';
  end if;

  begin
    insert into public.reservations (
      listing_id, buyer_id, agent_id, method, contact_name, contact_email, contact_phone
    )
    values (
      p_listing_id, v_uid, v_listing.agent_id,
      p_method::public.reservation_method, v_name, v_email, v_phone
    )
    returning * into v_row;
  exception when unique_violation then
    raise exception 'RESERVATION_ALREADY_ACTIVE' using errcode = 'P0001';
  end;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_listing.agent_id,
    'listing',
    'New reservation on ' || v_listing.title,
    v_name || ' reserved ' || v_listing.title || ' — ₱50,000 hold for 30 days.',
    '/agent/dashboard'
  );

  return v_row;
end;
$$;

create function private.advance_reservation(p_reference text)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.reservations%rowtype;
  v_next public.reservation_status;
  v_title text;
  v_base text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.reservations r
  where r.reference = p_reference
  for update;
  if not found
     or not (
       v_row.buyer_id = v_uid
       or (v_row.agent_id = v_uid and private.is_active_agent(v_uid))
     ) then
    raise exception 'RESERVATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_next := case v_row.status
    when 'reserved' then 'due-diligence'::public.reservation_status
    when 'due-diligence' then 'payments'::public.reservation_status
    when 'payments' then 'completed'::public.reservation_status
    else null
  end;
  if v_next is null then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  update public.reservations
  set status = v_next
  where id = v_row.id
  returning * into v_row;

  select l.title into v_title from public.listings l where l.id = v_row.listing_id;
  v_base := 'Reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing')
    || ' moved to ' || v_next::text || '.';

  if v_row.buyer_id = v_uid then
    insert into public.notifications (user_id, type, title, body, href)
    values (v_row.agent_id, 'listing', 'Reservation advanced', v_base, '/agent/dashboard');
  else
    insert into public.notifications (user_id, type, title, body, href)
    values (v_row.buyer_id, 'listing', 'Reservation advanced', v_base, '/reservations/' || v_row.reference);
  end if;

  return v_row;
end;
$$;

create function private.cancel_reservation(p_reference text)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.reservations%rowtype;
  v_title text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.reservations r
  where r.reference = p_reference and r.buyer_id = v_uid
  for update;
  if not found then
    raise exception 'RESERVATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status in ('completed', 'cancelled') then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  update public.reservations
  set status = 'cancelled'
  where id = v_row.id
  returning * into v_row;

  select l.title into v_title from public.listings l where l.id = v_row.listing_id;
  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_row.agent_id,
    'listing',
    'Reservation cancelled',
    'Reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing') || ' was cancelled.',
    '/agent/dashboard'
  );

  return v_row;
end;
$$;

create function public.create_reservation(
  p_listing_id text,
  p_method text,
  p_name text,
  p_email text,
  p_phone text
)
returns public.reservations
language sql
security invoker
set search_path = ''
as $$
  select * from private.create_reservation(p_listing_id, p_method, p_name, p_email, p_phone);
$$;

create function public.advance_reservation(p_reference text)
returns public.reservations
language sql
security invoker
set search_path = ''
as $$
  select * from private.advance_reservation(p_reference);
$$;

create function public.cancel_reservation(p_reference text)
returns public.reservations
language sql
security invoker
set search_path = ''
as $$
  select * from private.cancel_reservation(p_reference);
$$;

alter table public.reservations enable row level security;

create policy reservations_select_participant on public.reservations
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or (agent_id = (select auth.uid()) and (select private.is_active_agent()))
  );

revoke all on public.reservations from anon, authenticated;
revoke all on sequence public.reservation_reference_seq from anon, authenticated;
grant select on public.reservations to authenticated;
grant all on public.reservations to service_role;
grant all on sequence public.reservation_reference_seq to service_role;

revoke all on function private.create_reservation(text, text, text, text, text) from public, anon, authenticated;
revoke all on function private.advance_reservation(text) from public, anon, authenticated;
revoke all on function private.cancel_reservation(text) from public, anon, authenticated;
grant execute on function private.create_reservation(text, text, text, text, text) to authenticated;
grant execute on function private.advance_reservation(text) to authenticated;
grant execute on function private.cancel_reservation(text) to authenticated;

revoke all on function public.create_reservation(text, text, text, text, text) from public, anon;
revoke all on function public.advance_reservation(text) from public, anon;
revoke all on function public.cancel_reservation(text) from public, anon;
grant execute on function public.create_reservation(text, text, text, text, text) to authenticated, service_role;
grant execute on function public.advance_reservation(text) to authenticated, service_role;
grant execute on function public.cancel_reservation(text) to authenticated, service_role;

notify pgrst, 'reload schema';
