-- Agent listing writes: validated create/update, status transitions, and
-- draft-only delete for active agents. All writes go through RPCs.
-- Rollback: drop public wrappers, private functions, sequence; restricted
-- listings writes were already absent.

create sequence public.listing_reference_seq start with 3002;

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

create function private.set_my_listing_status(p_listing_id text, p_status text)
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

  if v_next not in ('active', 'paused', 'sold') then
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
    (v_row.status = 'draft' and v_next = 'active')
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

create function private.delete_my_listing(p_listing_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_status public.listing_status;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  select l.status into v_status
  from public.listings l
  where l.id = p_listing_id and l.agent_id = v_uid
  for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_status <> 'draft' then
    raise exception 'LISTING_NOT_DRAFT' using errcode = '22023';
  end if;

  delete from public.listings where id = p_listing_id;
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
  p_status text
)
returns public.listings
language sql
security invoker
set search_path = ''
as $$
  select * from private.upsert_my_listing(
    p_listing_id, p_title, p_city, p_barangay, p_property_type, p_price,
    p_area_sqm, p_description, p_title_status, p_image, p_status
  );
$$;

create function public.set_my_listing_status(p_listing_id text, p_status text)
returns public.listings
language sql
security invoker
set search_path = ''
as $$
  select * from private.set_my_listing_status(p_listing_id, p_status);
$$;

create function public.delete_my_listing(p_listing_id text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_my_listing(p_listing_id);
$$;

-- Listing writes stay RPC-only.
revoke insert, update, delete on public.listings from anon, authenticated;
revoke all on sequence public.listing_reference_seq from anon, authenticated;
grant all on sequence public.listing_reference_seq to service_role;

revoke all on function private.upsert_my_listing(text, text, text, text, text, bigint, numeric, text, text, text, text) from public, anon, authenticated;
revoke all on function private.set_my_listing_status(text, text) from public, anon, authenticated;
revoke all on function private.delete_my_listing(text) from public, anon, authenticated;
grant execute on function private.upsert_my_listing(text, text, text, text, text, bigint, numeric, text, text, text, text) to authenticated;
grant execute on function private.set_my_listing_status(text, text) to authenticated;
grant execute on function private.delete_my_listing(text) to authenticated;

revoke all on function public.upsert_my_listing(text, text, text, text, text, bigint, numeric, text, text, text, text) from public, anon;
revoke all on function public.set_my_listing_status(text, text) from public, anon;
revoke all on function public.delete_my_listing(text) from public, anon;
grant execute on function public.upsert_my_listing(text, text, text, text, text, bigint, numeric, text, text, text, text) to authenticated, service_role;
grant execute on function public.set_my_listing_status(text, text) to authenticated, service_role;
grant execute on function public.delete_my_listing(text) to authenticated, service_role;

notify pgrst, 'reload schema';
