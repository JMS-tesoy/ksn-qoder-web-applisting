-- Race-condition hardening for offer / reservation / viewing / listing creation.
--
-- Problems fixed:
--   * submit_offer, create_reservation, respond_to_offer and
--     agent_respond_to_offer guarded "is this listing reserved / under offer?"
--     with plain EXISTS reads against different tables. Two concurrent
--     requests (e.g. one offer + one reservation, or an offer acceptance + a
--     reservation) could both pass and commit, leaving a listing with both an
--     accepted offer and an active reservation from different buyers.
--     Fix: take a row lock on the listing (SELECT ... FOR UPDATE) first, so
--     every workflow mutation for a listing runs one at a time. Lock order is
--     always listing -> offer/reservation.
--   * Duplicate submits (double click) that lost the unique-index race raised
--     an error instead of returning the caller's existing row. Now the unique
--     violation is resolved by re-reading: same buyer -> idempotent return,
--     different buyer -> the original business error.
--   * respond_to_offer (buyer accepting a counteroffer) never checked for a
--     competing active reservation, so an accepted offer could overlap a
--     reservation made while the offer was only countered.
--   * request_viewing treated a buyer's own double-click as SLOT_TAKEN; now it
--     returns their existing active viewing for the same slot/listing.
--   * upsert_my_listing checked slug uniqueness with a read-then-insert loop
--     that could collide under concurrency; now the insert is retried on
--     unique_violation with a suffixed slug.
--
-- Rollback: recreate the previous bodies from
-- 20261224100000_production_offer_reservation_workflows.sql,
-- 20261220090000_agent_onboarding_workflow.sql, and
-- 20261223101000_agent_listing_writes.sql.

-- ---------------------------------------------------------------------------
-- Offers: submit (listing lock + idempotent duplicate submit)
-- ---------------------------------------------------------------------------
create or replace function private.submit_offer(
  p_listing_id text,
  p_amount bigint,
  p_terms text,
  p_message text,
  p_name text,
  p_email text,
  p_phone text
)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_message text := pg_catalog.btrim(coalesce(p_message, ''));
  v_listing record;
  v_existing public.offers%rowtype;
  v_row public.offers%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  perform private.expire_stale_reservations();

  -- Lock the listing row: serializes offers and reservations for this listing.
  select l.id, l.agent_id, l.price, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active'
    for update;
  if not found or not private.is_active_agent(v_listing.agent_id) then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_listing.agent_id = v_uid then
    raise exception 'CANNOT_OFFER_OWN_LISTING' using errcode = '42501';
  end if;

  if p_amount is null or p_amount < 100000 then
    raise exception 'INVALID_AMOUNT' using errcode = '22023';
  end if;
  if v_listing.price is not null
     and p_amount::numeric > pg_catalog.floor(v_listing.price::numeric * 1.2) then
    raise exception 'OFFER_TOO_HIGH' using errcode = '22023';
  end if;
  if p_terms is null or p_terms not in ('cash', 'bank', 'installment') then
    raise exception 'INVALID_TERMS' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_message) > 400 then
    raise exception 'INVALID_MESSAGE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_name) not between 2 and 120 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_email) not between 3 and 160
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_phone) not between 6 and 40 then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.listing_id = p_listing_id
      and r.status not in ('cancelled', 'completed')
  ) then
    raise exception 'LISTING_RESERVED' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.offers o
    where o.listing_id = p_listing_id
      and o.status = 'accepted'
  ) then
    raise exception 'LISTING_UNDER_OFFER' using errcode = 'P0001';
  end if;

  select * into v_existing
  from public.offers o
  where o.listing_id = p_listing_id
    and o.status in ('submitted', 'countered')
  for update;
  if found then
    if v_existing.buyer_id = v_uid then
      return v_existing;
    end if;
    raise exception 'OFFER_ALREADY_ACTIVE' using errcode = 'P0001';
  end if;

  begin
    insert into public.offers (
      listing_id, buyer_id, agent_id, amount, terms, message,
      buyer_name, buyer_email, buyer_phone
    )
    values (
      p_listing_id, v_uid, v_listing.agent_id, p_amount,
      p_terms::public.offer_terms, v_message, v_name, v_email, v_phone
    )
    returning * into v_row;
  exception when unique_violation then
    select * into v_existing
    from public.offers o
    where o.listing_id = p_listing_id
      and o.status in ('submitted', 'countered');
    if found and v_existing.buyer_id = v_uid then
      return v_existing;
    end if;
    raise exception 'OFFER_ALREADY_ACTIVE' using errcode = 'P0001';
  end;

  insert into public.offer_events (offer_id, at, label)
  values (v_row.id, v_row.created_at, 'Offer submitted');

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_listing.agent_id,
    'listing',
    'New offer on ' || v_listing.title,
    v_name || ' offered ₱' || pg_catalog.to_char(v_row.amount, 'FM999,999,999,999')
      || ' (' || p_terms || ' terms).',
    '/agent/offers'
  );

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Offers: buyer accepts / declines a counteroffer (listing lock + reservation gap)
-- ---------------------------------------------------------------------------
create or replace function private.respond_to_offer(p_reference text, p_accept boolean)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_listing_id text;
  v_row public.offers%rowtype;
  v_title text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if p_accept is null then
    raise exception 'INVALID_RESPONSE' using errcode = '22023';
  end if;

  perform private.expire_stale_reservations();

  -- Find the listing first (no lock), then lock the listing before the offer
  -- row so every workflow function uses the same lock order.
  select o.listing_id into v_listing_id
  from public.offers o
  where o.reference = p_reference and o.buyer_id = v_uid;
  if not found then
    raise exception 'OFFER_NOT_FOUND' using errcode = 'P0002';
  end if;

  perform 1
  from public.listings l
  where l.id = v_listing_id
  for update;

  select * into v_row
  from public.offers o
  where o.reference = p_reference and o.buyer_id = v_uid
  for update;
  if not found then
    raise exception 'OFFER_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'countered' or v_row.counter_amount is null then
    raise exception 'OFFER_NOT_COUNTERED' using errcode = '22023';
  end if;

  if p_accept then
    if exists (
      select 1 from public.reservations r
      where r.listing_id = v_row.listing_id
        and r.status not in ('cancelled', 'completed')
        and r.buyer_id <> v_row.buyer_id
    ) then
      raise exception 'LISTING_RESERVED' using errcode = 'P0001';
    end if;
    begin
      update public.offers
      set status = 'accepted', amount = counter_amount, responded_at = pg_catalog.now()
      where id = v_row.id
      returning * into v_row;
    exception when unique_violation then
      raise exception 'LISTING_UNDER_OFFER' using errcode = 'P0001';
    end;
    insert into public.offer_events (offer_id, at, label)
    values (v_row.id, v_row.responded_at, 'Counteroffer accepted');
  else
    update public.offers
    set status = 'declined', responded_at = pg_catalog.now()
    where id = v_row.id
    returning * into v_row;
    insert into public.offer_events (offer_id, at, label)
    values (v_row.id, v_row.responded_at, 'Counteroffer declined');
  end if;

  select l.title into v_title from public.listings l where l.id = v_row.listing_id;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_row.agent_id,
    'listing',
    case when p_accept then 'Offer accepted' else 'Counteroffer declined' end,
    v_row.buyer_name
      || case when p_accept then ' accepted the counteroffer on '
              else ' declined the counteroffer on ' end
      || coalesce(v_title, 'a listing') || '.',
    '/agent/offers'
  );

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Offers: agent responds (listing lock before offer lock)
-- ---------------------------------------------------------------------------
create or replace function private.agent_respond_to_offer(
  p_reference text,
  p_action text,
  p_counter_amount bigint default null,
  p_note text default null
)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_action text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_action, '')));
  v_note text := pg_catalog.btrim(coalesce(p_note, ''));
  v_listing_id text;
  v_row public.offers%rowtype;
  v_title text;
  v_price bigint;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if v_action not in ('accept', 'counter', 'decline') then
    raise exception 'INVALID_ACTION' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_note) > 400 then
    raise exception 'INVALID_MESSAGE' using errcode = '22023';
  end if;

  perform private.expire_stale_reservations();

  select o.listing_id into v_listing_id
  from public.offers o
  where o.reference = p_reference and o.agent_id = v_uid;
  if not found then
    raise exception 'OFFER_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Lock the listing row before the offer row (consistent lock order).
  perform 1
  from public.listings l
  where l.id = v_listing_id
  for update;

  select * into v_row
  from public.offers o
  where o.reference = p_reference and o.agent_id = v_uid
  for update;
  if not found then
    raise exception 'OFFER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select l.title, l.price
    into v_title, v_price
    from public.listings l
    where l.id = v_row.listing_id;

  if v_action = 'accept' then
    if v_row.status <> 'submitted' then
      raise exception 'OFFER_NOT_SUBMITTED' using errcode = '22023';
    end if;
    if exists (
      select 1 from public.reservations r
      where r.listing_id = v_row.listing_id
        and r.status not in ('cancelled', 'completed')
        and r.buyer_id <> v_row.buyer_id
    ) then
      raise exception 'RESERVATION_ACTIVE' using errcode = 'P0001';
    end if;
    begin
      update public.offers
      set status = 'accepted', responded_at = pg_catalog.now()
      where id = v_row.id
      returning * into v_row;
    exception when unique_violation then
      raise exception 'LISTING_UNDER_OFFER' using errcode = 'P0001';
    end;
    insert into public.offer_events (offer_id, at, label, note)
    values (v_row.id, v_row.responded_at, 'Offer accepted', nullif(v_note, ''));
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Offer accepted',
      'Your offer on ' || coalesce(v_title, 'a listing') || ' was accepted at ₱'
        || pg_catalog.to_char(v_row.amount, 'FM999,999,999,999')
        || '. Reserve the parcel to start your 30-day hold.',
      '/offers/' || v_row.reference
    );
    return v_row;
  end if;

  if v_action = 'counter' then
    if v_row.status <> 'submitted' then
      raise exception 'OFFER_NOT_SUBMITTED' using errcode = '22023';
    end if;
    if p_counter_amount is null
       or p_counter_amount < 100000
       or p_counter_amount < v_row.amount
       or (v_price is not null
           and p_counter_amount::numeric > pg_catalog.floor(v_price::numeric * 1.2)) then
      raise exception 'INVALID_COUNTER' using errcode = '22023';
    end if;
    update public.offers
    set status = 'countered', counter_amount = p_counter_amount, responded_at = pg_catalog.now()
    where id = v_row.id
    returning * into v_row;
    insert into public.offer_events (offer_id, at, label, note)
    values (
      v_row.id,
      v_row.responded_at,
      'Advisor countered at ₱' || pg_catalog.to_char(v_row.counter_amount, 'FM999,999,999,999'),
      nullif(v_note, '')
    );
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Counteroffer received',
      'Your offer on ' || coalesce(v_title, 'a listing') || ' received a counteroffer of ₱'
        || pg_catalog.to_char(v_row.counter_amount, 'FM999,999,999,999') || '.',
      '/offers/' || v_row.reference
    );
    return v_row;
  end if;

  -- decline
  if v_row.status = 'submitted' then
    update public.offers
    set status = 'declined', responded_at = pg_catalog.now()
    where id = v_row.id
    returning * into v_row;
    insert into public.offer_events (offer_id, at, label, note)
    values (v_row.id, v_row.responded_at, 'Offer declined', nullif(v_note, ''));
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Offer declined',
      'Your offer on ' || coalesce(v_title, 'a listing') || ' was declined.',
      '/offers/' || v_row.reference
    );
    return v_row;
  end if;

  if v_row.status = 'accepted' then
    if exists (
      select 1 from public.reservations r
      where r.listing_id = v_row.listing_id
        and r.status not in ('cancelled', 'completed')
    ) then
      raise exception 'RESERVATION_ACTIVE' using errcode = 'P0001';
    end if;
    update public.offers
    set status = 'declined', responded_at = pg_catalog.now()
    where id = v_row.id
    returning * into v_row;
    insert into public.offer_events (offer_id, at, label, note)
    values (v_row.id, v_row.responded_at, 'Accepted offer released', nullif(v_note, ''));
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Offer released',
      'The accepted offer on ' || coalesce(v_title, 'a listing')
        || ' was released. You can make a new offer if you are still interested.',
      '/offers/' || v_row.reference
    );
    return v_row;
  end if;

  raise exception 'INVALID_STATE' using errcode = '22023';
end;
$$;

-- ---------------------------------------------------------------------------
-- Reservations: create (listing lock + idempotent duplicate submit)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Viewings: request (idempotent duplicate submit for the same buyer)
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
-- Listings: slug generation under concurrency
-- ---------------------------------------------------------------------------
create or replace function private.upsert_my_listing(
  p_listing_id text,
  p_title text,
  p_city text,
  p_barangay text,
  p_property_type text,
  p_price bigint,
  p_area_sqm numeric,
  p_description text,
  p_title_status text,
  p_image text,
  p_status text
)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_listing_id text := pg_catalog.btrim(coalesce(p_listing_id, ''));
  v_title text := pg_catalog.btrim(coalesce(p_title, ''));
  v_city text := pg_catalog.btrim(coalesce(p_city, ''));
  v_barangay text := pg_catalog.btrim(coalesce(p_barangay, ''));
  v_type text := pg_catalog.btrim(coalesce(p_property_type, ''));
  v_description text := pg_catalog.btrim(coalesce(p_description, ''));
  v_title_status text := pg_catalog.btrim(coalesce(p_title_status, ''));
  v_image text := pg_catalog.btrim(coalesce(p_image, ''));
  v_province text;
  v_status public.listing_status;
  v_row public.listings%rowtype;
  v_seq bigint;
  v_slug_base text;
  v_slug text;
  v_suffix integer := 0;
  v_attempt integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_title) not between 8 and 90 then
    raise exception 'INVALID_TITLE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_city) not between 2 and 80 then
    raise exception 'INVALID_CITY' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_barangay) not between 2 and 40 then
    raise exception 'INVALID_BARANGAY' using errcode = '22023';
  end if;
  if v_type not in (
    'Residential Lot', 'Farm Lot', 'Beachfront', 'Commercial Lot',
    'Hillside Lot', 'Agricultural Land', 'Vacant Land', 'Coastal Land'
  ) then
    raise exception 'INVALID_PROPERTY_TYPE' using errcode = '22023';
  end if;
  if p_price is null or p_price < 500000 or p_price > 1000000000000 then
    raise exception 'INVALID_PRICE' using errcode = '22023';
  end if;
  if p_area_sqm is null or p_area_sqm < 100 or p_area_sqm > 10000000 then
    raise exception 'INVALID_AREA' using errcode = '22023';
  end if;
  if v_description = '' then
    v_description := 'A newly listed ' || pg_catalog.lower(v_type)
      || ' in ' || v_barangay || ', ' || v_city || '.';
  end if;
  if pg_catalog.char_length(v_description) > 500 then
    raise exception 'INVALID_DESCRIPTION' using errcode = '22023';
  end if;
  if v_title_status not in (
    'Clean title · TCT',
    'Tax Declaration',
    'Transfer in progress',
    'Mother title · for segregation'
  ) then
    raise exception 'INVALID_TITLE_STATUS' using errcode = '22023';
  end if;
  if v_image = ''
     or pg_catalog.char_length(v_image) > 500
     or v_image like '%..%'
     or not (
       v_image like 'https://%'
       or v_image ~ '^/images/[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
     ) then
    raise exception 'INVALID_IMAGE' using errcode = '22023';
  end if;

  v_province := case
    when v_city in ('Dauin', 'Bacong') then 'Negros Oriental'
    else 'Negros Occidental'
  end;

  if v_listing_id = '' then
    if p_status is null or p_status not in ('active', 'draft') then
      raise exception 'INVALID_STATUS' using errcode = '22023';
    end if;
    v_status := p_status::public.listing_status;

    v_seq := pg_catalog.nextval('public.listing_reference_seq');
    v_slug_base := pg_catalog.btrim(
      pg_catalog.regexp_replace(pg_catalog.lower(v_title), '[^a-z0-9]+', '-', 'g'), '-'
    );
    v_slug_base := coalesce(nullif(pg_catalog.left(v_slug_base, 60), ''), 'listing');
    v_slug := v_slug_base;
    while exists (select 1 from public.listings l where l.slug = v_slug) loop
      v_suffix := v_suffix + 1;
      v_slug := v_slug_base || '-' || v_seq::text
        || case when v_suffix > 1 then '-' || v_suffix::text else '' end;
    end loop;

    -- Insert with retry: the read-then-insert check above can race with a
    -- concurrent insert of the same slug; on unique_violation pick a new slug.
    for v_attempt in 1..8 loop
      begin
        insert into public.listings (
          id, slug, agent_id, status, title, city, barangay, province, price,
          area_sqm, property_type, description, images, title_status, listed_at
        )
        values (
          'AGL-' || v_seq::text, v_slug, v_uid, v_status, v_title, v_city, v_barangay,
          v_province, p_price, p_area_sqm, v_type, v_description,
          array[v_image], v_title_status, private.manila_today()
        )
        returning * into v_row;
        return v_row;
      exception when unique_violation then
        v_suffix := v_suffix + 1;
        v_slug := v_slug_base || '-' || v_seq::text || '-' || v_suffix::text;
        if v_attempt >= 4 then
          v_slug := v_slug || '-' || pg_catalog.substr(
            pg_catalog.md5(pg_catalog.random()::text || pg_catalog.clock_timestamp()::text),
            1, 8
          );
        end if;
      end;
    end loop;
    raise exception 'LISTING_CREATE_CONFLICT' using errcode = 'P0001';
  end if;

  select * into v_row
  from public.listings l
  where l.id = v_listing_id and l.agent_id = v_uid
  for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.listings
  set
    title = v_title,
    city = v_city,
    barangay = v_barangay,
    province = v_province,
    property_type = v_type,
    price = p_price,
    area_sqm = p_area_sqm,
    description = v_description,
    title_status = v_title_status,
    images = case
      when pg_catalog.cardinality(images) > 1 then array[v_image] || images[2:]
      else array[v_image]
    end
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

notify pgrst, 'reload schema';
