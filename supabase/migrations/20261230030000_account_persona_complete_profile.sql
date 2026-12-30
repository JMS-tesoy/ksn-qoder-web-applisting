-- Account persona for sign-up and profile completion (buyer vs agent/owner,
-- plus broker/salesperson/direct owner for the agent persona). These are
-- profile preferences only: security role (`role`) and `agent_status` stay
-- server-controlled so choosing "Agent" never grants the advisor workspace.
--
-- Rollback: drop function public.complete_my_profile(text, text, text),
-- private.complete_my_profile(text, text, text); recreate private.handle_new_user
-- from 20261219041956_buyer_core_schema.sql; alter table public.profiles drop
-- column seller_type, drop column account_type.

alter table public.profiles
  add column account_type text not null default 'buyer',
  add column seller_type text not null default '';

alter table public.profiles
  add constraint profiles_account_type_check
  check (account_type in ('buyer', 'agent'));
alter table public.profiles
  add constraint profiles_seller_type_check
  check (seller_type in ('', 'broker', 'salesperson', 'owner'));
alter table public.profiles
  add constraint profiles_seller_type_agent_only_check
  check (account_type = 'agent' or seller_type = '');

-- Existing advisor accounts keep their agent persona after the backfill.
update public.profiles
set account_type = 'agent'
where role = 'agent';

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_intent text;
  v_account_type text;
  v_seller_type text;
begin
  v_name := coalesce(
    nullif(pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), ''),
    nullif(pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(pg_catalog.split_part(coalesce(new.email, ''), '@', 1), ''),
    'KSN guest'
  );
  v_phone := pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'phone', ''));
  v_intent := coalesce(new.raw_user_meta_data ->> 'intent', 'browsing');
  if v_intent not in ('home', 'investment', 'farm', 'browsing') then
    v_intent := 'browsing';
  end if;
  v_account_type := pg_catalog.lower(
    pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'account_type', 'buyer'))
  );
  if v_account_type not in ('buyer', 'agent') then
    v_account_type := 'buyer';
  end if;
  v_seller_type := pg_catalog.lower(
    pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'seller_type', ''))
  );
  if v_account_type <> 'agent'
     or v_seller_type not in ('broker', 'salesperson', 'owner') then
    v_seller_type := '';
  end if;

  insert into public.profiles (
    id, name, phone, intent, account_type, seller_type
  )
  values (
    new.id, v_name, v_phone, v_intent, v_account_type, v_seller_type
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create function private.complete_my_profile(
  p_account_type text,
  p_seller_type text,
  p_phone text
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_account text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_account_type, '')));
  v_seller text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_seller_type, '')));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_row public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  if v_account not in ('buyer', 'agent') then
    raise exception 'INVALID_ACCOUNT_TYPE' using errcode = '22023';
  end if;

  if v_account = 'buyer' then
    v_seller := '';
  elsif v_seller not in ('broker', 'salesperson', 'owner') then
    raise exception 'INVALID_SELLER_TYPE' using errcode = '22023';
  end if;

  if v_phone <> '' and v_phone !~ '^[+][1-9][0-9]{7,14}$' then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;

  update public.profiles p
  set account_type = v_account,
      seller_type = v_seller,
      phone = v_phone
  where p.id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

create function public.complete_my_profile(
  p_account_type text,
  p_seller_type text default '',
  p_phone text default ''
)
returns public.profiles
language sql
security invoker
set search_path = ''
as $$
  select * from private.complete_my_profile(
    p_account_type, p_seller_type, p_phone
  );
$$;

revoke all on function private.complete_my_profile(text, text, text) from public, anon, authenticated;
grant execute on function private.complete_my_profile(text, text, text) to authenticated, service_role;
revoke all on function public.complete_my_profile(text, text, text) from public, anon;
grant execute on function public.complete_my_profile(text, text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
