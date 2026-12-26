-- Production landowner valuation / listing requests.
--
-- Replaces the session-only prototype SellerModal: anyone can send a real
-- valuation request from the website, and KSN admins track follow-up in the
-- admin workspace. Visitors are not granted table access; writes go through a
-- SECURITY DEFINER RPC, and only admins can read or update requests.
-- Rollback: drop public.update_seller_request(uuid, text),
-- public.submit_seller_request(text, text, text, text, text, text),
-- private.update_seller_request(uuid, text),
-- private.submit_seller_request(text, text, text, text, text, text),
-- and public.seller_requests.

create table public.seller_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  name text not null check (pg_catalog.char_length(pg_catalog.btrim(name)) between 2 and 120),
  phone text not null check (pg_catalog.char_length(pg_catalog.btrim(phone)) between 7 and 24),
  city text not null check (pg_catalog.char_length(pg_catalog.btrim(city)) between 2 and 80),
  land_type text not null check (pg_catalog.char_length(pg_catalog.btrim(land_type)) between 2 and 60),
  area_text text not null check (pg_catalog.char_length(pg_catalog.btrim(area_text)) between 1 and 60),
  notes text not null default '' check (pg_catalog.char_length(notes) <= 500),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'closed')),
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seller_requests_created_idx
  on public.seller_requests (created_at desc);
create index seller_requests_status_idx
  on public.seller_requests (status, created_at desc);

alter table public.seller_requests enable row level security;

create policy seller_requests_select_admin on public.seller_requests
  for select to authenticated
  using ((select private.is_admin()));

revoke all on public.seller_requests from anon, authenticated;
grant select on public.seller_requests to authenticated;
grant all on public.seller_requests to service_role;

-- ---------------------------------------------------------------------------
-- Submit a landowner request (public)
-- ---------------------------------------------------------------------------
create function private.submit_seller_request(
  p_name text,
  p_phone text,
  p_city text,
  p_land_type text,
  p_area text,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_city text := pg_catalog.btrim(coalesce(p_city, ''));
  v_land_type text := pg_catalog.btrim(coalesce(p_land_type, ''));
  v_area text := pg_catalog.btrim(coalesce(p_area, ''));
  v_notes text := pg_catalog.btrim(coalesce(p_notes, ''));
begin
  if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 120 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if v_phone !~ '^[0-9+() .-]{7,24}$' then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_city) < 2 or pg_catalog.char_length(v_city) > 80 then
    raise exception 'INVALID_CITY' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_land_type) < 2 or pg_catalog.char_length(v_land_type) > 60 then
    raise exception 'INVALID_LAND_TYPE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_area) < 1 or pg_catalog.char_length(v_area) > 60 then
    raise exception 'INVALID_AREA' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_notes) > 500 then
    raise exception 'INVALID_NOTES' using errcode = '22023';
  end if;

  insert into public.seller_requests (
    user_id, name, phone, city, land_type, area_text, notes
  )
  values (
    (select auth.uid()), v_name, v_phone, v_city, v_land_type, v_area, v_notes
  )
  returning id into v_id;

  return v_id;
end;
$$;

create function public.submit_seller_request(
  p_name text,
  p_phone text,
  p_city text,
  p_land_type text,
  p_area text,
  p_notes text
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.submit_seller_request(
    p_name, p_phone, p_city, p_land_type, p_area, p_notes
  );
$$;

-- ---------------------------------------------------------------------------
-- Admin follow-up status
-- ---------------------------------------------------------------------------
create function private.update_seller_request(p_request_id uuid, p_status text)
returns public.seller_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.seller_requests;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  if p_status not in ('new', 'contacted', 'closed') then
    raise exception 'INVALID_STATUS' using errcode = '22023';
  end if;

  update public.seller_requests
  set
    status = p_status,
    handled_by = case when p_status = 'new' then null else v_uid end,
    handled_at = case when p_status = 'new' then null else now() end,
    updated_at = now()
  where id = p_request_id
  returning * into v_row;

  if not found then
    raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

create function public.update_seller_request(p_request_id uuid, p_status text)
returns public.seller_requests
language sql
security invoker
set search_path = ''
as $$
  select * from private.update_seller_request(p_request_id, p_status);
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke all on function private.submit_seller_request(text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function private.update_seller_request(uuid, text) from public, anon, authenticated;

grant execute on function private.submit_seller_request(text, text, text, text, text, text) to anon, authenticated, service_role;
grant execute on function private.update_seller_request(uuid, text) to authenticated;

revoke all on function public.submit_seller_request(text, text, text, text, text, text) from public;
revoke all on function public.update_seller_request(uuid, text) from public, anon;

grant execute on function public.submit_seller_request(text, text, text, text, text, text) to anon, authenticated, service_role;
grant execute on function public.update_seller_request(uuid, text) to authenticated, service_role;

notify pgrst, 'reload schema';
