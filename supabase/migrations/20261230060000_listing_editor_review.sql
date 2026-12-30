-- Listing editor review workflow (Flutter roadmap T12).
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply with the
-- companion backend deployment; Flutter tests use fake repositories until then.
--
-- Adds:
--   * pending_review listing status for submitted-for-review publishing (D5).
--   * listing_docs / road_right_of_way_verified / flood_free_elevated columns.
--   * extended upsert_my_listing params (province, payment terms, utilities /
--     road access, coordinates, ordered images, listing docs, readiness flags).
--   * pending_review transitions in set_my_listing_status and an admin-only
--     review_listing_submission RPC (approve -> active, reject -> draft).
--   * private `listing-docs` bucket for agent listing documents.
--
-- Rollback: drop the ksn_listing_docs_* storage policies and bucket, drop
-- public/private review_listing_submission, restore the previous
-- upsert_my_listing / set_my_listing_status definitions, drop the added
-- columns, and recreate public.listing_status without pending_review (requires
-- no rows in pending_review).

alter type public.listing_status add value if not exists 'pending_review';

alter table public.listings
  add column if not exists listing_docs jsonb not null default '{}'::jsonb,
  add column if not exists road_right_of_way_verified boolean not null default false,
  add column if not exists flood_free_elevated boolean not null default false;

-- ---------------------------------------------------------------------------
-- Storage bucket + object policies (private listing documents)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-docs',
  'listing-docs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy ksn_listing_docs_select_own
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'listing-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy ksn_listing_docs_select_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'listing-docs'
    and (select private.is_admin())
  );

create policy ksn_listing_docs_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

create policy ksn_listing_docs_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  )
  with check (
    bucket_id = 'listing-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

create policy ksn_listing_docs_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

-- ---------------------------------------------------------------------------
-- Listing upsert (extended editor payload; old 11-arg callers still work)
-- ---------------------------------------------------------------------------
drop function if exists public.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text
);
drop function if exists private.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text
);

create function private.upsert_my_listing(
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
  p_status text,
  p_province text default null,
  p_payment_terms text[] default null,
  p_road_access text default null,
  p_utilities text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_images text[] default null,
  p_listing_docs jsonb default null,
  p_road_right_of_way boolean default null,
  p_flood_free boolean default null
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
  v_province text := pg_catalog.btrim(coalesce(p_province, ''));
  v_status public.listing_status;
  v_row public.listings%rowtype;
  v_seq bigint;
  v_slug_base text;
  v_slug text;
  v_suffix integer := 0;
  v_attempt integer;
  v_payment_terms text[];
  v_road_access text := nullif(pg_catalog.btrim(coalesce(p_road_access, '')), '');
  v_utilities text := nullif(pg_catalog.btrim(coalesce(p_utilities, '')), '');
  v_images text[];
  v_docs jsonb;
  v_doc record;
  v_item text;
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

  if v_province = '' then
    v_province := case
      when v_city in ('Dauin', 'Bacong') then 'Negros Oriental'
      else 'Negros Occidental'
    end;
  elsif v_province not in ('Negros Oriental', 'Negros Occidental') then
    raise exception 'INVALID_PROVINCE' using errcode = '22023';
  end if;

  if p_payment_terms is not null then
    v_payment_terms := array[]::text[];
    foreach v_item in array p_payment_terms loop
      v_item := pg_catalog.btrim(coalesce(v_item, ''));
      if v_item not in (
        'Spot Cash', 'Bank Financing', 'Pag-IBIG', 'In-house Installment'
      ) then
        raise exception 'INVALID_PAYMENT_TERMS' using errcode = '22023';
      end if;
      if not v_item = any(v_payment_terms) then
        v_payment_terms := pg_catalog.array_append(v_payment_terms, v_item);
      end if;
    end loop;
  end if;

  if pg_catalog.char_length(coalesce(v_road_access, '')) > 240
     or pg_catalog.char_length(coalesce(v_utilities, '')) > 240 then
    raise exception 'INVALID_UTILITIES' using errcode = '22023';
  end if;

  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'INVALID_COORDINATES' using errcode = '22023';
  end if;
  if p_latitude is not null and (
    p_latitude not between 8.5 and 10.5
    or p_longitude not between 122.5 and 124.0
  ) then
    raise exception 'INVALID_COORDINATES' using errcode = '22023';
  end if;

  if p_images is null then
    v_images := array[v_image];
  else
    v_images := p_images;
  end if;
  if pg_catalog.cardinality(v_images) not between 1 and 8 then
    raise exception 'INVALID_IMAGE' using errcode = '22023';
  end if;
  foreach v_item in array v_images loop
    v_item := pg_catalog.btrim(coalesce(v_item, ''));
    if v_item = ''
       or pg_catalog.char_length(v_item) > 500
       or v_item like '%..%'
       or not (
         v_item like 'https://%'
         or v_item ~ '^/images/[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
       ) then
      raise exception 'INVALID_IMAGE' using errcode = '22023';
    end if;
  end loop;
  v_image := v_images[1];

  if p_listing_docs is not null then
    v_docs := p_listing_docs;
    if pg_catalog.jsonb_typeof(v_docs) <> 'object' then
      raise exception 'INVALID_DOCUMENTS' using errcode = '22023';
    end if;
    for v_doc in select * from pg_catalog.jsonb_each(v_docs) loop
      if v_doc.key not in ('tct', 'rpt')
         or pg_catalog.jsonb_typeof(v_doc.value) <> 'object' then
        raise exception 'INVALID_DOCUMENTS' using errcode = '22023';
      end if;
      if not coalesce((
        (v_doc.value ->> 'path') ~ (
          '^' || v_uid::text ||
          '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$'
        )
      ), false) then
        raise exception 'INVALID_DOCUMENTS' using errcode = '22023';
      end if;
      if pg_catalog.char_length(coalesce(v_doc.value ->> 'name', '')) > 160 then
        raise exception 'INVALID_DOCUMENTS' using errcode = '22023';
      end if;
    end loop;
  end if;

  if v_listing_id = '' then
    if p_status is null or p_status not in ('active', 'draft', 'pending_review') then
      raise exception 'INVALID_STATUS' using errcode = '22023';
    end if;
    v_status := p_status::public.listing_status;
    v_payment_terms := coalesce(v_payment_terms, array[]::text[]);
    v_docs := coalesce(v_docs, '{}'::jsonb);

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

    for v_attempt in 1..8 loop
      begin
        insert into public.listings (
          id, slug, agent_id, status, title, city, barangay, province, price,
          area_sqm, property_type, description, images, title_status, listed_at,
          payment_terms, road_access, utilities, latitude, longitude,
          listing_docs, road_right_of_way_verified, flood_free_elevated
        )
        values (
          'AGL-' || v_seq::text, v_slug, v_uid, v_status, v_title, v_city, v_barangay,
          v_province, p_price, p_area_sqm, v_type, v_description,
          v_images, v_title_status, private.manila_today(),
          v_payment_terms, v_road_access, v_utilities, p_latitude, p_longitude,
          v_docs, coalesce(p_road_right_of_way, false), coalesce(p_flood_free, false)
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
      when p_images is not null then v_images
      when pg_catalog.cardinality(images) > 1 then array[v_image] || images[2:]
      else array[v_image]
    end,
    payment_terms = coalesce(v_payment_terms, payment_terms),
    road_access = case when p_road_access is not null then v_road_access else road_access end,
    utilities = case when p_utilities is not null then v_utilities else utilities end,
    latitude = coalesce(p_latitude, latitude),
    longitude = coalesce(p_longitude, longitude),
    listing_docs = coalesce(v_docs, listing_docs),
    road_right_of_way_verified = coalesce(p_road_right_of_way, road_right_of_way_verified),
    flood_free_elevated = coalesce(p_flood_free, flood_free_elevated)
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

create function public.upsert_my_listing(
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
  p_status text,
  p_province text default null,
  p_payment_terms text[] default null,
  p_road_access text default null,
  p_utilities text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_images text[] default null,
  p_listing_docs jsonb default null,
  p_road_right_of_way boolean default null,
  p_flood_free boolean default null
)
returns public.listings
language sql
security invoker
set search_path = ''
as $$
  select * from private.upsert_my_listing(
    p_listing_id, p_title, p_city, p_barangay, p_property_type, p_price,
    p_area_sqm, p_description, p_title_status, p_image, p_status,
    p_province, p_payment_terms, p_road_access, p_utilities, p_latitude,
    p_longitude, p_images, p_listing_docs, p_road_right_of_way, p_flood_free
  );
$$;

revoke all on function private.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text,
  text, text[], text, text, double precision, double precision, text[],
  jsonb, boolean, boolean
) from public, anon, authenticated;
grant execute on function private.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text,
  text, text[], text, text, double precision, double precision, text[],
  jsonb, boolean, boolean
) to authenticated;

revoke all on function public.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text,
  text, text[], text, text, double precision, double precision, text[],
  jsonb, boolean, boolean
) from public, anon;
grant execute on function public.upsert_my_listing(
  text, text, text, text, text, bigint, numeric, text, text, text, text,
  text, text[], text, text, double precision, double precision, text[],
  jsonb, boolean, boolean
) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Listing status transitions (pending_review submission + withdrawal)
-- ---------------------------------------------------------------------------
create or replace function private.set_my_listing_status(p_listing_id text, p_status text)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_next text := pg_catalog.btrim(coalesce(p_status, ''));
  v_row public.listings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  if v_next not in ('active', 'paused', 'sold', 'pending_review', 'draft') then
    raise exception 'INVALID_STATUS' using errcode = '22023';
  end if;

  select * into v_row
  from public.listings l
  where l.id = p_listing_id and l.agent_id = v_uid
  for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not (
    (v_row.status = 'draft' and v_next in ('pending_review', 'active'))
    or (v_row.status = 'pending_review' and v_next = 'draft')
    or (v_row.status = 'active' and v_next in ('paused', 'sold'))
    or (v_row.status = 'paused' and v_next in ('active', 'sold'))
  ) then
    raise exception 'INVALID_STATUS_TRANSITION' using errcode = '22023';
  end if;

  update public.listings
  set
    status = v_next::public.listing_status,
    listed_at = case
      when v_next = 'active' then coalesce(listed_at, private.manila_today())
      else listed_at
    end
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin listing review: approve -> active, reject -> draft
-- ---------------------------------------------------------------------------
create or replace function private.review_listing_submission(
  p_listing_id text,
  p_decision text
)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_decision text := pg_catalog.btrim(coalesce(p_decision, ''));
  v_row public.listings%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  if v_decision not in ('approve', 'reject') then
    raise exception 'INVALID_DECISION' using errcode = '22023';
  end if;

  select * into v_row
  from public.listings l
  where l.id = p_listing_id
  for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'pending_review' then
    raise exception 'INVALID_STATE_TRANSITION' using errcode = '22023';
  end if;

  update public.listings
  set
    status = case when v_decision = 'approve'
      then 'active'::public.listing_status
      else 'draft'::public.listing_status
    end,
    listed_at = case
      when v_decision = 'approve' then coalesce(listed_at, private.manila_today())
      else listed_at
    end
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.review_listing_submission(
  p_listing_id text,
  p_decision text
)
returns public.listings
language sql
security invoker
set search_path = ''
as $$
  select * from private.review_listing_submission(p_listing_id, p_decision);
$$;

revoke all on function private.review_listing_submission(text, text)
  from public, anon, authenticated;
grant execute on function private.review_listing_submission(text, text)
  to authenticated;
revoke all on function public.review_listing_submission(text, text)
  from public, anon;
grant execute on function public.review_listing_submission(text, text)
  to authenticated, service_role;

notify pgrst, 'reload schema';
