-- Buyer counteroffers and 48-hour seller-counter expiry.
-- Adds offers.expires_at, a buyer_counter_offer RPC that revises the buyer's
-- figure on a countered offer (status reset to submitted for the existing
-- agent response workflow), and expire_stale_offers to release unanswered
-- counters. Existing offer_status enum values and agent RPCs are preserved.
--
-- Rollback: drop function public.buyer_counter_offer(text, bigint),
-- private.buyer_counter_offer(text, bigint), public.expire_stale_offers(),
-- private.expire_stale_offers(), trigger offers_set_expiry, function
-- private.set_offer_expiry(); recreate private.respond_to_offer from
-- 20261228000000_fix_workflow_race_conditions.sql; alter table public.offers
-- drop column expires_at. Buyer revisions stored as submitted offers remain
-- valid.

alter table public.offers add column if not exists expires_at timestamptz;

update public.offers
set expires_at = coalesce(responded_at, updated_at, created_at) + interval '48 hours'
where status = 'countered' and expires_at is null;

create index if not exists offers_active_expiry_idx
  on public.offers (expires_at)
  where status = 'countered' and expires_at is not null;

-- ---------------------------------------------------------------------------
-- Offers: 48-hour counter expiry trigger
-- ---------------------------------------------------------------------------
create or replace function private.set_offer_expiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'countered'
     and (
       old.status is distinct from 'countered'
       or new.counter_amount is distinct from old.counter_amount
     ) then
    new.expires_at := pg_catalog.now() + interval '48 hours';
  elsif old.status = 'countered' and new.status = 'submitted' then
    new.expires_at := null;
  elsif new.status in ('accepted', 'declined', 'withdrawn') then
    new.expires_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists offers_set_expiry on public.offers;
create trigger offers_set_expiry
  before update on public.offers
  for each row execute function private.set_offer_expiry();

-- ---------------------------------------------------------------------------
-- Offers: expiry sweep for unanswered seller counters
-- ---------------------------------------------------------------------------
create or replace function private.expire_stale_offers()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.offers%rowtype;
  v_title text;
  v_count integer := 0;
begin
  for v_row in
    with expired as (
      update public.offers o
         set status = 'declined',
             expires_at = null,
             responded_at = pg_catalog.now()
       where o.status = 'countered'
         and o.expires_at is not null
         and o.expires_at <= pg_catalog.now()
      returning o.*
    )
    select * from expired
  loop
    v_count := v_count + 1;
    select l.title into v_title
      from public.listings l
      where l.id = v_row.listing_id;

    insert into public.offer_events (offer_id, at, label)
    values (v_row.id, v_row.responded_at, 'Counteroffer expired');
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.buyer_id,
      'listing',
      'Counteroffer expired',
      'Your counteroffer on ' || coalesce(v_title, 'a listing')
        || ' expired after 48 hours. Make a new offer if you are still interested.',
      '/offers/' || v_row.reference
    );
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.agent_id,
      'listing',
      'Counteroffer expired',
      'The counteroffer to ' || v_row.buyer_name || ' on '
        || coalesce(v_title, 'a listing') || ' expired after 48 hours.',
      '/agent/offers'
    );
  end loop;
  return v_count;
end;
$$;

create or replace function public.expire_stale_offers()
returns integer
language sql
security invoker
set search_path = ''
as $$
  select private.expire_stale_offers();
$$;

-- ---------------------------------------------------------------------------
-- Offers: buyer revises a seller counteroffer
-- ---------------------------------------------------------------------------
create or replace function private.buyer_counter_offer(
  p_reference text,
  p_amount bigint
)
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
  if p_amount is null then
    raise exception 'INVALID_REVISION' using errcode = '22023';
  end if;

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
  if v_row.expires_at is not null and v_row.expires_at <= pg_catalog.now() then
    raise exception 'OFFER_EXPIRED' using errcode = '22023';
  end if;
  if p_amount < 100000
     or p_amount < v_row.amount
     or p_amount > v_row.counter_amount then
    raise exception 'INVALID_REVISION' using errcode = '22023';
  end if;

  update public.offers
  set amount = p_amount,
      status = 'submitted',
      counter_amount = null,
      responded_at = pg_catalog.now()
  where id = v_row.id
  returning * into v_row;

  insert into public.offer_events (offer_id, at, label)
  values (
    v_row.id,
    v_row.responded_at,
    'Buyer countered at ₱' || pg_catalog.to_char(v_row.amount, 'FM999,999,999,999')
  );

  select l.title into v_title
    from public.listings l
    where l.id = v_row.listing_id;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_row.agent_id,
    'listing',
    'Buyer revised offer',
    v_row.buyer_name || ' revised their offer on ' || coalesce(v_title, 'a listing')
      || ' to ₱' || pg_catalog.to_char(v_row.amount, 'FM999,999,999,999') || '.',
    '/agent/offers'
  );

  return v_row;
end;
$$;

create or replace function public.buyer_counter_offer(
  p_reference text,
  p_amount bigint
)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.buyer_counter_offer(p_reference, p_amount);
$$;

-- ---------------------------------------------------------------------------
-- Offers: buyer accepts / declines a counteroffer (with expiry check)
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
  if v_row.expires_at is not null and v_row.expires_at <= pg_catalog.now() then
    raise exception 'OFFER_EXPIRED' using errcode = '22023';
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

revoke all on function private.set_offer_expiry() from public, anon, authenticated;
revoke all on function private.expire_stale_offers() from public, anon, authenticated;
grant execute on function private.expire_stale_offers() to authenticated, service_role;
revoke all on function public.expire_stale_offers() from public, anon;
grant execute on function public.expire_stale_offers() to authenticated, service_role;
revoke all on function private.buyer_counter_offer(text, bigint) from public, anon, authenticated;
grant execute on function private.buyer_counter_offer(text, bigint) to authenticated, service_role;
revoke all on function public.buyer_counter_offer(text, bigint) from public, anon;
grant execute on function public.buyer_counter_offer(text, bigint) to authenticated, service_role;

notify pgrst, 'reload schema';
