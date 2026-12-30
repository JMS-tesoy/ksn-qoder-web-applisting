-- Listing growth tools for advisors (G8/G9/G18, Flutter T15).
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply after
-- 20261230080000_agent_handover_closing.sql. Flutter tests use fake
-- repositories until then.
--
-- Adds:
--   * listing_events: deduplicated daily view/impression events recorded through
--     track_listing_event(). Event dates use Asia/Manila so the 7-day chart
--     aligns with Philippine days.
--   * get_my_listing_analytics(): advisor-only JSON report with views, saves,
--     funnel counts, previous-period views, daily views, and a comparable
--     price-per-sqm benchmark from active listings.
--   * listing_cobroke_settings + set_listing_cobroke(): per-listing co-broke
--     switch with default 3% total commission and 50/50 partner split.
--   * cobroke_referrals: read-only partner referral tracker for the listing's
--     advisor. Referrals are created by KSN operations/service role.
--
-- Rollback: drop public/private track_listing_event(text, text),
-- get_my_listing_analytics(integer), set_listing_cobroke(text, boolean), then
-- drop public.cobroke_referrals, public.listing_cobroke_settings,
-- public.listing_events.

create table public.listing_events (
  id bigint generated always as identity primary key,
  listing_id text not null references public.listings (id) on delete cascade,
  event_type text not null check (event_type in ('impression', 'view')),
  actor_id uuid not null references public.profiles (id) on delete cascade,
  event_date date not null default ((now() at time zone 'Asia/Manila')::date),
  created_at timestamptz not null default now(),
  unique (listing_id, event_type, actor_id, event_date)
);

create index listing_events_listing_date_idx
  on public.listing_events (listing_id, event_type, event_date);

create table public.listing_cobroke_settings (
  listing_id text primary key references public.listings (id) on delete cascade,
  is_open boolean not null default false,
  commission_pct numeric(5, 2) not null default 3
    check (commission_pct > 0 and commission_pct <= 20),
  partner_split_pct integer not null default 50
    check (partner_split_pct between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger listing_cobroke_settings_set_updated_at
  before update on public.listing_cobroke_settings
  for each row execute function private.set_updated_at();

create table public.cobroke_referrals (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  partner_name text not null
    check (char_length(btrim(partner_name)) between 2 and 120),
  partner_prc text not null default ''
    check (char_length(partner_prc) <= 40),
  partner_area text not null default ''
    check (char_length(partner_area) <= 120),
  buyer_name text not null
    check (char_length(btrim(buyer_name)) between 2 and 120),
  buyer_note text not null default ''
    check (char_length(buyer_note) <= 120),
  status text not null default 'visit_set'
    check (status in ('visit_set', 'hold', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cobroke_referrals_listing_idx
  on public.cobroke_referrals (listing_id, created_at desc);

create trigger cobroke_referrals_set_updated_at
  before update on public.cobroke_referrals
  for each row execute function private.set_updated_at();

alter table public.listing_cobroke_settings enable row level security;
alter table public.cobroke_referrals enable row level security;

create policy listing_cobroke_settings_select_owner
  on public.listing_cobroke_settings
  for select
  to authenticated
  using (
    (select private.is_active_agent())
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.agent_id = (select auth.uid())
    )
  );

create policy cobroke_referrals_select_owner
  on public.cobroke_referrals
  for select
  to authenticated
  using (
    (select private.is_active_agent())
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.agent_id = (select auth.uid())
    )
  );

revoke all on public.listing_events from anon, authenticated;
revoke all on public.listing_cobroke_settings from anon, authenticated;
revoke all on public.cobroke_referrals from anon, authenticated;

grant select on public.listing_cobroke_settings to authenticated;
grant select on public.cobroke_referrals to authenticated;
grant all on public.listing_events to service_role;
grant all on public.listing_cobroke_settings to service_role;
grant all on public.cobroke_referrals to service_role;

create function private.track_listing_event(
  p_listing_id text,
  p_event_type text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_agent uuid;
  v_status text;
  v_inserted integer := 0;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if p_event_type is null or p_event_type not in ('impression', 'view') then
    raise exception 'INVALID_EVENT' using errcode = '22023';
  end if;

  select l.agent_id, l.status
    into v_agent, v_status
    from public.listings l
    where l.id = p_listing_id;
  if not found or v_status <> 'active' or v_agent = v_uid then
    return false;
  end if;

  insert into public.listing_events (listing_id, event_type, actor_id)
  values (p_listing_id, p_event_type, v_uid)
  on conflict (listing_id, event_type, actor_id, event_date) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted > 0;
end;
$$;

create function public.track_listing_event(
  p_listing_id text,
  p_event_type text
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.track_listing_event(p_listing_id, p_event_type);
$$;

create function private.get_my_listing_analytics(p_days integer default 7)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (pg_catalog.now() at time zone 'Asia/Manila')::date;
  v_start date;
  v_prev_start date;
  v_start_ts timestamptz;
  v_end_ts timestamptz;
  v_listing public.listings%rowtype;
  v_listings jsonb := '[]'::jsonb;
  v_views bigint;
  v_impressions bigint;
  v_prev_views bigint;
  v_saves bigint;
  v_inquiries bigint;
  v_offers bigint;
  v_visits bigint;
  v_daily jsonb;
  v_avg numeric;
  v_sample bigint;
  v_basis text;
  v_price_per_sqm numeric;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'INVALID_RANGE' using errcode = '22023';
  end if;

  v_start := v_today - (p_days - 1);
  v_prev_start := v_start - p_days;
  v_start_ts := v_start::timestamp at time zone 'Asia/Manila';
  v_end_ts := (v_today + 1)::timestamp at time zone 'Asia/Manila';

  for v_listing in
    select l.*
    from public.listings l
    where l.agent_id = v_uid
    order by
      case when l.status = 'active' then 0 else 1 end,
      l.listed_at desc nulls last,
      l.id
  loop
    select count(*) into v_views
    from public.listing_events e
    where e.listing_id = v_listing.id
      and e.event_type = 'view'
      and e.event_date between v_start and v_today;

    select count(*) into v_impressions
    from public.listing_events e
    where e.listing_id = v_listing.id
      and e.event_type = 'impression'
      and e.event_date between v_start and v_today;

    select count(*) into v_prev_views
    from public.listing_events e
    where e.listing_id = v_listing.id
      and e.event_type = 'view'
      and e.event_date between v_prev_start and (v_start - 1);

    select count(*) into v_saves
    from public.favorites f
    where f.listing_id = v_listing.id
      and f.created_at >= v_start_ts
      and f.created_at < v_end_ts;

    select count(*) into v_inquiries
    from public.inquiry_threads t
    where t.listing_id = v_listing.id
      and t.created_at >= v_start_ts
      and t.created_at < v_end_ts;

    select count(*) into v_offers
    from public.offers o
    where o.listing_id = v_listing.id
      and o.created_at >= v_start_ts
      and o.created_at < v_end_ts;

    select count(*) into v_visits
    from public.viewings w
    where w.listing_id = v_listing.id
      and w.status <> 'cancelled'
      and w.created_at >= v_start_ts
      and w.created_at < v_end_ts;

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'date', (v_start + g.n)::text,
          'views', (
            select count(*)
            from public.listing_events e
            where e.listing_id = v_listing.id
              and e.event_type = 'view'
              and e.event_date = (v_start + g.n)::date
          )
        )
        order by g.n
      ),
      '[]'::jsonb
    )
    into v_daily
    from pg_catalog.generate_series(0, p_days - 1) as g(n);

    v_avg := null;
    v_sample := 0;
    v_basis := null;
    v_price_per_sqm := case
      when v_listing.price is not null
       and v_listing.price > 0
       and v_listing.area_sqm > 0
      then round(v_listing.price::numeric / v_listing.area_sqm, 2)
      else null
    end;

    if v_price_per_sqm is not null then
      if nullif(pg_catalog.btrim(coalesce(v_listing.barangay, '')), '') is not null then
        select avg(l.price::numeric / l.area_sqm), count(*)
          into v_avg, v_sample
          from public.listings l
          where l.id <> v_listing.id
            and l.status = 'active'
            and l.price is not null
            and l.price > 0
            and l.area_sqm > 0
            and pg_catalog.lower(l.city) = pg_catalog.lower(v_listing.city)
            and pg_catalog.lower(coalesce(l.barangay, ''))
              = pg_catalog.lower(coalesce(v_listing.barangay, ''));
        if v_sample > 0 then
          v_basis := 'barangay';
        end if;
      end if;
      if v_sample = 0 then
        select avg(l.price::numeric / l.area_sqm), count(*)
          into v_avg, v_sample
          from public.listings l
          where l.id <> v_listing.id
            and l.status = 'active'
            and l.price is not null
            and l.price > 0
            and l.area_sqm > 0
            and pg_catalog.lower(l.city) = pg_catalog.lower(v_listing.city);
        if v_sample > 0 then
          v_basis := 'city';
        end if;
      end if;
    end if;

    v_listings := v_listings || jsonb_build_array(
      jsonb_build_object(
        'listing_id', v_listing.id,
        'title', v_listing.title,
        'price', v_listing.price,
        'area_sqm', v_listing.area_sqm,
        'price_per_sqm', v_price_per_sqm,
        'city', v_listing.city,
        'barangay', v_listing.barangay,
        'status', v_listing.status,
        'views', v_views,
        'impressions', v_impressions,
        'previous_views', v_prev_views,
        'saves', v_saves,
        'inquiries', v_inquiries,
        'offers', v_offers,
        'visits', v_visits,
        'daily_views', v_daily,
        'area_basis', v_basis,
        'area_avg_price_per_sqm',
          case when v_sample > 0 then round(v_avg, 2) else null end,
        'area_sample_size', v_sample
      )
    );
  end loop;

  return jsonb_build_object(
    'days', p_days,
    'generated_at', pg_catalog.now(),
    'listings', v_listings
  );
end;
$$;

create function public.get_my_listing_analytics(p_days integer default 7)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.get_my_listing_analytics(p_days);
$$;

create function private.set_listing_cobroke(
  p_listing_id text,
  p_open boolean
)
returns public.listing_cobroke_settings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings%rowtype;
  v_row public.listing_cobroke_settings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_open is null then
    raise exception 'INVALID_OPEN' using errcode = '22023';
  end if;
  if p_listing_id is null then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_listing
  from public.listings l
  where l.id = p_listing_id
  for update;
  if not found or v_listing.agent_id <> v_uid then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_listing.status not in ('active', 'paused') then
    raise exception 'COBROKE_UNAVAILABLE' using errcode = '22023';
  end if;

  insert into public.listing_cobroke_settings (listing_id, is_open)
  values (p_listing_id, p_open)
  on conflict (listing_id) do update
  set
    is_open = excluded.is_open,
    updated_at = pg_catalog.now()
  returning * into v_row;

  return v_row;
end;
$$;

create function public.set_listing_cobroke(
  p_listing_id text,
  p_open boolean
)
returns public.listing_cobroke_settings
language sql
security invoker
set search_path = ''
as $$
  select private.set_listing_cobroke(p_listing_id, p_open);
$$;

revoke all on function private.track_listing_event(text, text)
  from public, anon, authenticated;
grant execute on function private.track_listing_event(text, text)
  to authenticated;

revoke all on function public.track_listing_event(text, text)
  from public, anon;
grant execute on function public.track_listing_event(text, text)
  to authenticated, service_role;

revoke all on function private.get_my_listing_analytics(integer)
  from public, anon, authenticated;
grant execute on function private.get_my_listing_analytics(integer)
  to authenticated;

revoke all on function public.get_my_listing_analytics(integer)
  from public, anon;
grant execute on function public.get_my_listing_analytics(integer)
  to authenticated, service_role;

revoke all on function private.set_listing_cobroke(text, boolean)
  from public, anon, authenticated;
grant execute on function private.set_listing_cobroke(text, boolean)
  to authenticated;

revoke all on function public.set_listing_cobroke(text, boolean)
  from public, anon;
grant execute on function public.set_listing_cobroke(text, boolean)
  to authenticated, service_role;

notify pgrst, 'reload schema';
