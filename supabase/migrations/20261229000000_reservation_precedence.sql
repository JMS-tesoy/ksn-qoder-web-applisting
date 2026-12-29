-- Reservation precedence: committing a 30-day reservation closes competing
-- buyers' pending offers on the same listing in the same listing-locked
-- transaction. The reserving buyer's own offer is left intact.

create or replace function private.close_competing_pending_offers(
  p_listing_id text,
  p_reservation_buyer uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_closed record;
begin
  select l.title into v_title
  from public.listings l
  where l.id = p_listing_id;

  for v_closed in
    update public.offers o
       set status = 'declined',
           responded_at = pg_catalog.now()
     where o.listing_id = p_listing_id
       and o.buyer_id <> p_reservation_buyer
       and o.status in ('submitted', 'countered')
    returning *
  loop
    insert into public.offer_events (offer_id, at, label)
    values (v_closed.id, pg_catalog.now(), 'Offer closed - listing reserved');

    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_closed.buyer_id,
      'listing',
      'Offer closed - listing reserved',
      'Another buyer reserved ' || coalesce(v_title, 'this listing')
        || '. Your offer is no longer active.',
      '/offers/' || v_closed.reference
    );
  end loop;
end;
$$;

create or replace function private.create_reservation(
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

  perform private.expire_stale_reservations();

  -- Lock the listing row: serializes reservations against offers for this listing.
  select l.id, l.agent_id, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active'
    for update;
  if not found or not private.is_active_agent(v_listing.agent_id) then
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

  if exists (
    select 1 from public.offers o
    where o.listing_id = p_listing_id
      and o.status = 'accepted'
      and o.buyer_id <> v_uid
  ) then
    raise exception 'LISTING_UNDER_OFFER' using errcode = 'P0001';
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
    select * into v_existing
    from public.reservations r
    where r.listing_id = p_listing_id
      and r.status not in ('cancelled', 'completed');
    if found and v_existing.buyer_id = v_uid then
      return v_existing;
    end if;
    raise exception 'RESERVATION_ALREADY_ACTIVE' using errcode = 'P0001';
  end;

  perform private.close_competing_pending_offers(p_listing_id, v_uid);

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_listing.agent_id,
    'listing',
    'New reservation on ' || v_listing.title,
    v_name || ' reserved ' || v_listing.title || ' — ₱50,000 hold for 30 days.',
    '/agent/reservations'
  );

  return v_row;
end;
$$;

-- Backfill any pre-existing overlap where a listing already has an active
-- reservation and another buyer's pending offer.
do $$
declare
  v_reservation record;
begin
  for v_reservation in
    select distinct r.listing_id, r.buyer_id
    from public.reservations r
    where r.status not in ('cancelled', 'completed')
  loop
    perform private.close_competing_pending_offers(
      v_reservation.listing_id,
      v_reservation.buyer_id
    );
  end loop;
end;
$$;

notify pgrst, 'reload schema';
