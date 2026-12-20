-- Self-service account deletion: lets a signed-in user delete their own
-- auth account. Cascades remove the profile and all buyer-owned rows.
create function private.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  select pg_catalog.lower(coalesce(u.email, '')) into v_email
  from auth.users u
  where u.id = v_uid;
  if not found then
    raise exception 'ACCOUNT_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_email in ('maria@example.com', 'maya@ksnland.ph') then
    raise exception 'DEMO_ACCOUNT_PROTECTED' using errcode = '42501';
  end if;

  delete from auth.users u where u.id = v_uid;
end;
$$;

create function public.delete_my_account()
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_my_account();
$$;

revoke all on function private.delete_my_account() from public, anon, authenticated;
grant execute on function private.delete_my_account() to authenticated;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated, service_role;

notify pgrst, 'reload schema';
