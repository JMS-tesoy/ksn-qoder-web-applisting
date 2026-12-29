-- Agent verification document uploads and admin review.
--
-- Replaces the checklist-only verification:
--   * Agents upload the three documents (government ID, PRC licence, seller
--     authority) to the private `verification-docs` bucket and attach them
--     through set_verification_document(); submit_verification() now requires
--     all three uploaded files.
--   * Admins review submissions in the web admin page (and through
--     review_agent_verification, which now takes an optional note); requesting
--     changes clears the licence/authority uploads while keeping the ID.
-- toggle_verification_doc is kept for older clients but can no longer unlock
-- submission on its own.
-- Rollback: drop policies ksn_verification_docs_* on storage.objects, drop the
-- `verification-docs` bucket, drop public.agent_verification_docs, drop the
-- added policy/column from public.agent_verifications, and restore the
-- previous private.submit_verification / private.review_agent_verification
-- (2-arg) plus public wrappers.

-- ---------------------------------------------------------------------------
-- Storage bucket + object policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-docs',
  'verification-docs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy ksn_verification_docs_select_own
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy ksn_verification_docs_select_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and (select private.is_admin())
  );

create policy ksn_verification_docs_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

create policy ksn_verification_docs_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_agent())
  );

-- ---------------------------------------------------------------------------
-- Schema adjustments
-- ---------------------------------------------------------------------------
alter table public.agent_verifications
  add column review_note text not null default ''
    check (pg_catalog.char_length(review_note) <= 500);

create table public.agent_verification_docs (
  agent_id uuid not null references public.profiles (id) on delete cascade,
  doc text not null check (doc in ('identity', 'license', 'authority')),
  storage_path text not null unique
    check (
      storage_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$'
    ),
  original_name text not null default ''
    check (pg_catalog.char_length(original_name) <= 160),
  uploaded_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  primary key (agent_id, doc)
);

create trigger agent_verification_docs_set_updated_at
  before update on public.agent_verification_docs
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Verification document RPC
-- ---------------------------------------------------------------------------
create function private.set_verification_document(
  p_doc text,
  p_path text,
  p_name text
)
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_verifications%rowtype;
  v_extension text;
  v_expected_mime text;
  v_object record;
  v_size bigint;
  v_name text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_doc is null or p_doc not in ('identity', 'license', 'authority') then
    raise exception 'INVALID_DOCUMENT' using errcode = '22023';
  end if;

  perform private.ensure_agent_services();

  select * into v_row
  from public.agent_verifications v
  where v.agent_id = v_uid
  for update;
  if not found then
    raise exception 'VERIFICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'action_required' then
    raise exception 'VERIFICATION_LOCKED' using errcode = 'P0001';
  end if;

  if p_path is null then
    delete from public.agent_verification_docs d
    where d.agent_id = v_uid and d.doc = p_doc;
  else
    if p_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$'
       or pg_catalog.split_part(p_path, '/', 1) <> v_uid::text then
      raise exception 'VERIFICATION_PATH_NOT_OWNED' using errcode = '42501';
    end if;

    if exists (
      select 1
      from public.agent_verification_docs d
      where d.storage_path = p_path
        and (d.agent_id <> v_uid or d.doc <> p_doc)
    ) then
      raise exception 'VERIFICATION_PATH_NOT_OWNED' using errcode = '42501';
    end if;

    v_extension := pg_catalog.split_part(p_path, '.', 2);
    v_expected_mime := case v_extension
      when 'pdf' then 'application/pdf'
      when 'jpg' then 'image/jpeg'
      when 'png' then 'image/png'
      when 'webp' then 'image/webp'
    end;

    select o.metadata
      into v_object
      from storage.objects o
      where o.bucket_id = 'verification-docs'
        and o.name = p_path;

    if not found then
      raise exception 'VERIFICATION_OBJECT_NOT_FOUND' using errcode = 'P0002';
    end if;

    if coalesce(v_object.metadata ->> 'size', '') !~ '^[0-9]+$' then
      raise exception 'VERIFICATION_OBJECT_INVALID' using errcode = '22023';
    end if;
    v_size := (v_object.metadata ->> 'size')::bigint;
    if v_size <= 0 or v_size > 5242880 then
      raise exception 'VERIFICATION_OBJECT_INVALID' using errcode = '22023';
    end if;

    if pg_catalog.lower(coalesce(v_object.metadata ->> 'mimetype', '')) <> v_expected_mime then
      raise exception 'VERIFICATION_OBJECT_INVALID' using errcode = '22023';
    end if;

    v_name := pg_catalog.btrim(coalesce(p_name, ''));
    if pg_catalog.char_length(v_name) > 160 then
      v_name := pg_catalog.left(v_name, 160);
    end if;

    insert into public.agent_verification_docs (agent_id, doc, storage_path, original_name)
    values (v_uid, p_doc, p_path, v_name)
    on conflict (agent_id, doc) do update
    set
      storage_path = excluded.storage_path,
      original_name = excluded.original_name,
      uploaded_at = pg_catalog.now(),
      updated_at = pg_catalog.now();
  end if;

  if p_doc = 'identity' then
    update public.agent_verifications
    set doc_identity = (p_path is not null)
    where agent_id = v_uid
    returning * into v_row;
  elsif p_doc = 'license' then
    update public.agent_verifications
    set doc_license = (p_path is not null)
    where agent_id = v_uid
    returning * into v_row;
  else
    update public.agent_verifications
    set doc_authority = (p_path is not null)
    where agent_id = v_uid
    returning * into v_row;
  end if;

  return v_row;
end;
$$;

create function public.set_verification_document(
  p_doc text,
  p_path text,
  p_name text
)
returns public.agent_verifications
language sql
security invoker
set search_path = ''
as $$
  select * from private.set_verification_document(p_doc, p_path, p_name);
$$;

revoke all on function private.set_verification_document(text, text, text) from public, anon, authenticated;
grant execute on function private.set_verification_document(text, text, text) to authenticated;

revoke all on function public.set_verification_document(text, text, text) from public, anon;
grant execute on function public.set_verification_document(text, text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Submit (requires all three uploaded files)
-- ---------------------------------------------------------------------------
create or replace function private.submit_verification()
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_verifications%rowtype;
  v_docs integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  perform private.ensure_agent_services();

  select * into v_row
  from public.agent_verifications v
  where v.agent_id = v_uid
  for update;
  if not found then
    raise exception 'VERIFICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'action_required' then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  select pg_catalog.count(*)
    into v_docs
    from public.agent_verification_docs d
    where d.agent_id = v_uid
      and d.doc in ('identity', 'license', 'authority');

  if not (v_row.doc_identity and v_row.doc_license and v_row.doc_authority) or v_docs < 3 then
    raise exception 'VERIFICATION_INCOMPLETE' using errcode = '22023';
  end if;

  update public.agent_verifications
  set
    status = 'in_review',
    submitted_at = pg_catalog.now(),
    reviewed_at = null,
    review_note = ''
  where agent_id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Review (approve or request changes with an optional note)
-- ---------------------------------------------------------------------------
drop function public.review_agent_verification(uuid, boolean);
drop function private.review_agent_verification(uuid, boolean);

create function private.review_agent_verification(
  p_agent_id uuid,
  p_approved boolean,
  p_note text default null
)
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.agent_verifications%rowtype;
  v_note text;
begin
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  if p_approved is null then
    raise exception 'INVALID_RESPONSE' using errcode = '22023';
  end if;

  v_note := pg_catalog.btrim(coalesce(p_note, ''));
  if pg_catalog.char_length(v_note) > 500 then
    raise exception 'INVALID_NOTE' using errcode = '22023';
  end if;

  select * into v_row
  from public.agent_verifications v
  where v.agent_id = p_agent_id
  for update;
  if not found then
    raise exception 'VERIFICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'in_review' then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  if p_approved then
    update public.agent_verifications
    set
      status = 'verified',
      reviewed_at = pg_catalog.now(),
      review_note = v_note
    where agent_id = p_agent_id
    returning * into v_row;

    insert into public.notifications (user_id, type, title, body, href)
    values (
      p_agent_id, 'system', 'Verification approved',
      'Your agent verification was approved.', '/agent/verification'
    );
  else
    update public.agent_verifications
    set
      status = 'action_required',
      submitted_at = null,
      reviewed_at = pg_catalog.now(),
      review_note = v_note,
      doc_license = false,
      doc_authority = false
    where agent_id = p_agent_id
    returning * into v_row;

    delete from public.agent_verification_docs d
    where d.agent_id = p_agent_id
      and d.doc in ('license', 'authority');

    insert into public.notifications (user_id, type, title, body, href)
    values (
      p_agent_id, 'system', 'Verification needs changes',
      'Attach your PRC licence and seller authority again, then resubmit.', '/agent/verification'
    );
  end if;

  return v_row;
end;
$$;

create function public.review_agent_verification(
  p_agent_id uuid,
  p_approved boolean,
  p_note text default null
)
returns public.agent_verifications
language sql
security invoker
set search_path = ''
as $$
  select * from private.review_agent_verification(p_agent_id, p_approved, p_note);
$$;

revoke all on function private.review_agent_verification(uuid, boolean, text) from public, anon, authenticated;
grant execute on function private.review_agent_verification(uuid, boolean, text) to authenticated;

revoke all on function public.review_agent_verification(uuid, boolean, text) from public, anon;
grant execute on function public.review_agent_verification(uuid, boolean, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Row-level security + privileges
-- ---------------------------------------------------------------------------
alter table public.agent_verification_docs enable row level security;

create policy agent_verifications_select_admin on public.agent_verifications
  for select to authenticated
  using ((select private.is_admin()));

create policy agent_verification_docs_select_own on public.agent_verification_docs
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_verification_docs_select_admin on public.agent_verification_docs
  for select to authenticated
  using ((select private.is_admin()));

revoke all on public.agent_verification_docs from anon, authenticated;
grant select on public.agent_verification_docs to authenticated;
grant all on public.agent_verification_docs to service_role;

notify pgrst, 'reload schema';
