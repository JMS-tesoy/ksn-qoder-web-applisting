-- Shared buyer offers: one active offer per listing, advisor counter review,
-- counter responses, and withdraw. Writes go through RPCs only.
-- Rollback: drop tables offer_events, offers; drop functions; drop sequence;
-- drop enums offer_status, offer_terms.

create type public.offer_status as enum (
  'submitted',
  'countered',
  'accepted',
  'declined',
  'withdrawn'
);

create type public.offer_terms as enum (
  'cash',
  'bank',
  'installment'
);

create sequence public.offer_reference_seq start with 1040;

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KSN-O-' || nextval('public.offer_reference_seq')),
  listing_id text not null references public.listings (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  amount bigint not null
    check (amount >= 100000),
  terms public.offer_terms not null,
  message text not null default ''
    check (char_length(message) <= 400),
  status public.offer_status not null default 'submitted',
  counter_amount bigint
    check (counter_amount is null or counter_amount >= 100000),
  buyer_name text not null
    check (char_length(btrim(buyer_name)) between 2 and 120),
  buyer_email text not null
    check (char_length(btrim(buyer_email)) between 3 and 160),
  buyer_phone text not null
    check (char_length(btrim(buyer_phone)) between 6 and 40),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  updated_at timestamptz not null default now()
);

create unique index offers_one_active_per_listing_idx
  on public.offers (listing_id)
  where status in ('submitted', 'countered');
create index offers_buyer_idx on public.offers (buyer_id, created_at desc);
create index offers_agent_idx on public.offers (agent_id, created_at desc);

create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function private.set_updated_at();

create table public.offer_events (
  id bigint generated always as identity primary key,
  offer_id uuid not null references public.offers (id) on delete cascade,
  at timestamptz not null default now(),
  label text not null
    check (char_length(label) between 1 and 200),
  note text
    check (note is null or char_length(note) <= 400)
);

create index offer_events_offer_idx on public.offer_events (offer_id, at);

create function private.submit_offer(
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

  select l.id, l.agent_id, l.price, l.title
    into v_listing
    from public.listings l
    where l.id = p_listing_id and l.status = 'active';
  if not found then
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
    '/agent/leads'
  );

  return v_row;
end;
$$;

create function private.withdraw_offer(p_reference text)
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
    '/agent/leads'
  );

  return v_row;
end;
$$;

create function private.simulate_offer_review(p_reference text)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.offers%rowtype;
  v_price bigint;
  v_asking numeric;
  v_counter bigint;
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
  if v_row.status <> 'submitted' then
    raise exception 'OFFER_NOT_SUBMITTED' using errcode = '22023';
  end if;

  select l.price into v_price from public.listings l where l.id = v_row.listing_id;
  v_asking := coalesce(v_price::numeric, v_row.amount::numeric * 1.05);
  v_counter := (
    pg_catalog.round(((v_row.amount::numeric + v_asking) / 2.0) / 10000.0) * 10000
  )::bigint;

  update public.offers
  set status = 'countered', counter_amount = v_counter
  where id = v_row.id
  returning * into v_row;

  insert into public.offer_events (offer_id, at, label, note)
  values (
    v_row.id,
    pg_catalog.now(),
    'Advisor countered at ₱' || pg_catalog.to_char(v_counter, 'FM999,999,999,999'),
    'Seller is open to this figure. Accept to lock the price.'
  );

  return v_row;
end;
$$;

create function private.respond_to_offer(p_reference text, p_accept boolean)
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
    update public.offers
    set status = 'accepted', amount = counter_amount, responded_at = pg_catalog.now()
    where id = v_row.id
    returning * into v_row;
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
    '/agent/leads'
  );

  return v_row;
end;
$$;

create function public.submit_offer(
  p_listing_id text,
  p_amount bigint,
  p_terms text,
  p_message text,
  p_name text,
  p_email text,
  p_phone text
)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.submit_offer(
    p_listing_id, p_amount, p_terms, p_message, p_name, p_email, p_phone
  );
$$;

create function public.withdraw_offer(p_reference text)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.withdraw_offer(p_reference);
$$;

create function public.simulate_offer_review(p_reference text)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.simulate_offer_review(p_reference);
$$;

create function public.respond_to_offer(p_reference text, p_accept boolean)
returns public.offers
language sql
security invoker
set search_path = ''
as $$
  select * from private.respond_to_offer(p_reference, p_accept);
$$;

alter table public.offers enable row level security;
alter table public.offer_events enable row level security;

create policy offers_select_participant on public.offers
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or (agent_id = (select auth.uid()) and (select private.is_active_agent()))
  );

create policy offer_events_select_participant on public.offer_events
  for select to authenticated
  using (
    exists (
      select 1 from public.offers o
      where o.id = offer_events.offer_id
        and (
          o.buyer_id = (select auth.uid())
          or (o.agent_id = (select auth.uid()) and (select private.is_active_agent()))
        )
    )
  );

revoke all on public.offers, public.offer_events from anon, authenticated;
revoke all on sequence public.offer_reference_seq from anon, authenticated;
grant select on public.offers, public.offer_events to authenticated;
grant all on public.offers, public.offer_events to service_role;
grant all on sequence public.offer_reference_seq to service_role;

revoke all on function private.submit_offer(text, bigint, text, text, text, text, text) from public, anon, authenticated;
revoke all on function private.withdraw_offer(text) from public, anon, authenticated;
revoke all on function private.simulate_offer_review(text) from public, anon, authenticated;
revoke all on function private.respond_to_offer(text, boolean) from public, anon, authenticated;
grant execute on function private.submit_offer(text, bigint, text, text, text, text, text) to authenticated;
grant execute on function private.withdraw_offer(text) to authenticated;
grant execute on function private.simulate_offer_review(text) to authenticated;
grant execute on function private.respond_to_offer(text, boolean) to authenticated;

revoke all on function public.submit_offer(text, bigint, text, text, text, text, text) from public, anon;
revoke all on function public.withdraw_offer(text) from public, anon;
revoke all on function public.simulate_offer_review(text) from public, anon;
revoke all on function public.respond_to_offer(text, boolean) from public, anon;
grant execute on function public.submit_offer(text, bigint, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.withdraw_offer(text) to authenticated, service_role;
grant execute on function public.simulate_offer_review(text) to authenticated, service_role;
grant execute on function public.respond_to_offer(text, boolean) to authenticated, service_role;

notify pgrst, 'reload schema';
