-- Account-level profile photos: one immutable object reference per profile,
-- owner-scoped Storage writes, and a definer-only profile pointer update.

alter table public.profiles
  add column avatar_path text;

alter table public.profiles
  add constraint profiles_avatar_path_shape_check
  check (
    avatar_path is null
    or avatar_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy ksn_avatars_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy ksn_avatars_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create function private.set_my_avatar(p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_previous text;
  v_extension text;
  v_expected_mime text;
  v_object record;
  v_size bigint;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;

  if p_path is not null then
    if p_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
       or pg_catalog.split_part(p_path, '/', 1) <> v_uid::text then
      raise exception 'AVATAR_PATH_NOT_OWNED' using errcode = '42501';
    end if;

    v_extension := pg_catalog.split_part(p_path, '.', 2);
    v_expected_mime := case v_extension
      when 'webp' then 'image/webp'
      when 'jpg' then 'image/jpeg'
      when 'png' then 'image/png'
    end;

    select o.metadata
      into v_object
      from storage.objects o
      where o.bucket_id = 'avatars'
        and o.name = p_path;

    if not found then
      raise exception 'AVATAR_OBJECT_NOT_FOUND' using errcode = 'P0002';
    end if;

    if coalesce(v_object.metadata ->> 'size', '') !~ '^[0-9]+$' then
      raise exception 'AVATAR_OBJECT_INVALID' using errcode = '22023';
    end if;
    v_size := (v_object.metadata ->> 'size')::bigint;
    if v_size <= 0 or v_size > 5242880 then
      raise exception 'AVATAR_OBJECT_INVALID' using errcode = '22023';
    end if;

    if pg_catalog.lower(coalesce(v_object.metadata ->> 'mimetype', '')) <> v_expected_mime then
      raise exception 'AVATAR_OBJECT_INVALID' using errcode = '22023';
    end if;
  end if;

  select p.avatar_path
    into v_previous
    from public.profiles p
    where p.id = v_uid
    for update;

  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.profiles
  set avatar_path = p_path
  where id = v_uid;

  return v_previous;
end;
$$;

create function public.set_my_avatar(p_path text)
returns text
language sql
security invoker
set search_path = ''
as $$
  select private.set_my_avatar(p_path);
$$;

revoke all on function private.set_my_avatar(text) from public, anon, authenticated;
grant execute on function private.set_my_avatar(text) to authenticated;

revoke all on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated, service_role;

notify pgrst, 'reload schema';
