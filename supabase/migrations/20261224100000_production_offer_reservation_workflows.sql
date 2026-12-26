-- Production offer + reservation workflow.
-- Replaces buyer-simulated seller review with agent-side offer responses,
-- gates offers/reservations on active agents, enforces 30-day hold expiry,
-- limits reservation stage progression to the listing's advisor, and blocks
-- competing offers/reservations while a listing is under offer.
--
-- Rollback: recreate the previous bodies from 20261223102000_offers.sql and
-- 20261223103000_reservations.sql (restores private.simulate_offer_review and
-- buyer-side advance_reservation); drop function public.agent_respond_to_offer,
-- private.agent_respond_to_offer, public.expire_stale_reservations,
-- private.expire_stale_reservations; drop index public.offers_one_accepted_per_listing_idx.
-- Data: offers/reservations created or changed by this workflow stay valid.

-- ---------------------------------------------------------------------------
-- Hold expiry sweep (30-day reservation holds)
-- ---------------------------------------------------------------------------
create function private.expire_stale_reservations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.reservations%rowtype;
  v_title text;
  v_count integer := 0;
begin
  for v_row in
    with expired as (
      update public.reservations r
         set status = 'cancelled'
       where r.status not in ('cancelled', 'completed')
         and r.hold_expires_at <= pg_catalog.now()
      returning r.*
    )
    select * from expired
  loop
    v_count := v_count + 1;
    select l.title into v_title from public.listings l where l.id = v_row.listing_id;

    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Reservation hold expired',
      'Reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing')
        || ' expired after its 30-day hold. You can reserve again or make a new offer.',
      '/reservations/' || v_row.reference
    );
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.agent_id,
      'listing',
      'Reservation hold expired',
      'Reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing')
        || ' expired after its 30-day hold.',
      '/agent/reservations'
    );
  end loop;
  return v_count;
end;
$$;

create function public.expire_stale_reservations()
returns integer
language sql
security invoker
set search_path = ''
as $$
  select private.expire_stale_reservations();
$$;

-- ---------------------------------------------------------------------------
-- Offers: production submit / withdraw / respond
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

  select l.id, l.agent_id, l.price, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active';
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

create or replace function private.withdraw_offer(p_reference text)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.offers%rowtype;
  v_title text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_row
  from public.offers o
  where o.reference = p_reference and o.buyer_id = v_uid
  for update;
  if not found then
    raise exception 'OFFER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_row.status = 'accepted' then
    raise exception 'OFFER_ALREADY_ACCEPTED' using errcode = 'P0001';
  end if;
  if v_row.status = 'withdrawn' then
    return v_row;
  end if;

  update public.offers
  set status = 'withdrawn', responded_at = pg_catalog.now()
  where id = v_row.id
  returning * into v_row;

  insert into public.offer_events (offer_id, at, label)
  values (v_row.id, v_row.responded_at, 'Offer withdrawn');

  select l.title into v_title from public.listings l where l.id = v_row.listing_id;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_row.agent_id,
    'listing',
    'Offer withdrawn',
    v_row.buyer_name || ' withdrew their offer on ' || coalesce(v_title, 'a listing') || '.',
    '/agent/offers'
  );

  return v_row;
end;
$$;

create or replace function private.respond_to_offer(p_reference text, p_accept boolean)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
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

create function private.agent_respond_to_offer(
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

create function public.agent_respond_to_offer(
  p_reference text,
  p_action text,
  p_counter_amount bigint default null,
  p_note text default null
)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.agent_respond_to_offer(p_reference, p_action, p_counter_amount, p_note);
$$;

-- ---------------------------------------------------------------------------
-- Reservations: production create / advance / cancel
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

  select l.id, l.agent_id, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active';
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

create or replace function private.advance_reservation(p_reference text)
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
  v_stage text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  perform private.expire_stale_reservations();

  select * into v_row
  from public.reservations r
  where r.reference = p_reference
  for update;
  if not found then
    raise exception 'RESERVATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.agent_id <> v_uid or not private.is_active_agent(v_uid) then
    if v_row.buyer_id = v_uid then
      raise exception 'ADVISOR_ONLY' using errcode = '42501';
    end if;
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
  v_stage := case v_next
    when 'due-diligence' then 'Due diligence'
    when 'payments' then 'Payments'
    when 'completed' then 'Completed'
    else v_next::text
  end;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_row.buyer_id,
    'listing',
    'Reservation moved to ' || v_stage,
    'Your advisor moved reservation ' || v_row.reference || ' on '
      || coalesce(v_title, 'a listing') || ' to ' || v_stage || '.',
    '/reservations/' || v_row.reference
  );

  return v_row;
end;
$$;

create or replace function private.cancel_reservation(p_reference text)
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
  where r.reference = p_reference
  for update;
  if not found then
    raise exception 'RESERVATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.buyer_id <> v_uid
     and not (v_row.agent_id = v_uid and private.is_active_agent(v_uid)) then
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

  if v_row.buyer_id = v_uid then
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.agent_id,
      'listing',
      'Reservation cancelled',
      'Reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing') || ' was cancelled by the buyer.',
      '/agent/reservations'
    );
  else
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Reservation cancelled',
      'Your advisor cancelled reservation ' || v_row.reference || ' on ' || coalesce(v_title, 'a listing') || '.',
      '/reservations/' || v_row.reference
    );
  end if;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Retire simulated seller review
-- ---------------------------------------------------------------------------
drop function if exists public.simulate_offer_review(text);
drop function if exists private.simulate_offer_review(text);

-- ---------------------------------------------------------------------------
-- One accepted offer per listing
-- ---------------------------------------------------------------------------
create unique index if not exists offers_one_accepted_per_listing_idx
  on public.offers (listing_id)
  where status = 'accepted';

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function private.expire_stale_reservations() from public, anon, authenticated;
grant execute on function private.expire_stale_reservations() to authenticated, service_role;
revoke all on function public.expire_stale_reservations() from public, anon;
grant execute on function public.expire_stale_reservations() to authenticated, service_role;

revoke all on function private.agent_respond_to_offer(text, text, bigint, text) from public, anon, authenticated;
grant execute on function private.agent_respond_to_offer(text, text, bigint, text) to authenticated;
revoke all on function public.agent_respond_to_offer(text, text, bigint, text) from public, anon;
grant execute on function public.agent_respond_to_offer(text, text, bigint, text) to authenticated, service_role;

notify pgrst, 'reload schema';
