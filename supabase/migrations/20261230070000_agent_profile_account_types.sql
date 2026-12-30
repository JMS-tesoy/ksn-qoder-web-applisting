-- Agent/owner profile editing and account-type-aware verification (Flutter T13).
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply with the
-- companion backend deployment after 20261230030000_account_persona_complete_profile.sql.
-- Flutter tests use fake repositories/services until then.
--
-- Adds:
--   * profile credential/contact columns (agency, PRC/DHSUD numbers, supervising
--     broker PRC, licence expiry, lead SMS alerts).
--   * update_my_agent_profile() for active advisors/owners.
--   * set_my_persona() to switch between buyer and agent/owner personas without
--     changing the server-controlled role/agent_status. Seller type is kept as a
--     dormant preference when switching to buyer so switching back restores it.
--   * owner verification path: government ID + TCT (authority), optional tax
--     declaration (tax_dec), and account-type-aware submit/review rules.
--
-- Rollback: drop public/private update_my_agent_profile and set_my_persona,
-- restore the 20261230000000 set_verification_document / submit_verification /
-- review_agent_verification definitions, restore the agent_verification_docs doc
-- check without tax_dec, drop agent_verifications.doc_tax_dec, recreate the
-- profiles_seller_type_agent_only_check constraint (after clearing seller_type
-- for buyer personas), and drop the added profile columns.

alter table public.profiles
  add column if not exists agency_name text not null default ''
    check (pg_catalog.char_length(agency_name) <= 160),
  add column if not exists prc_license_no text not null default ''
    check (pg_catalog.char_length(prc_license_no) <= 40),
  add column if not exists dhsud_reg_no text not null default ''
    check (pg_catalog.char_length(dhsud_reg_no) <= 40),
  add column if not exists supervising_broker_prc text not null default ''
    check (pg_catalog.char_length(supervising_broker_prc) <= 40),
  add column if not exists license_valid_until date,
  add column if not exists lead_sms_alerts boolean not null default true;

-- Buyer personas hide seller_type in both clients; keeping it stored (rather
-- than clearing it) lets an active advisor switch back to the agent persona
-- with their broker/salesperson/owner choice intact.
alter table public.profiles
  drop constraint if exists profiles_seller_type_agent_only_check;

-- ---------------------------------------------------------------------------
-- Agent/owner profile update
-- ---------------------------------------------------------------------------
create function private.update_my_agent_profile(
  p_name text,
  p_phone text,
  p_location text,
  p_bio text,
  p_agency_name text,
  p_seller_type text,
  p_prc_license_no text,
  p_dhsud_reg_no text,
  p_supervising_broker_prc text,
  p_license_valid_until text,
  p_lead_sms_alerts boolean
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_location text := pg_catalog.btrim(coalesce(p_location, ''));
  v_bio text := pg_catalog.btrim(coalesce(p_bio, ''));
  v_agency text := pg_catalog.btrim(coalesce(p_agency_name, ''));
  v_seller text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_seller_type, '')));
  v_prc text := pg_catalog.btrim(coalesce(p_prc_license_no, ''));
  v_dhsud text := pg_catalog.btrim(coalesce(p_dhsud_reg_no, ''));
  v_supervising text := pg_catalog.btrim(coalesce(p_supervising_broker_prc, ''));
  v_license_raw text := pg_catalog.btrim(coalesce(p_license_valid_until, ''));
  v_license date;
  v_row public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_name) not between 2 and 120 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if v_phone <> '' and v_phone !~ '^[+][1-9][0-9]{7,14}$' then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_location) > 120 then
    raise exception 'INVALID_LOCATION' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_bio) > 500 then
    raise exception 'INVALID_BIO' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_agency) > 160 then
    raise exception 'INVALID_AGENCY' using errcode = '22023';
  end if;
  if v_seller not in ('broker', 'salesperson', 'owner') then
    raise exception 'INVALID_SELLER_TYPE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_prc) > 40 then
    raise exception 'INVALID_PRC_LICENSE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_dhsud) > 40 then
    raise exception 'INVALID_DHSUD' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_supervising) > 40 then
    raise exception 'INVALID_SUPERVISING_BROKER' using errcode = '22023';
  end if;
  if v_seller = 'salesperson' and v_supervising = '' then
    raise exception 'SUPERVISING_BROKER_REQUIRED' using errcode = '22023';
  end if;

  if v_license_raw <> '' then
    begin
      v_license := v_license_raw::date;
    exception when others then
      raise exception 'INVALID_LICENSE_DATE' using errcode = '22023';
    end;
  end if;

  update public.profiles p
  set
    name = v_name,
    phone = v_phone,
    location = v_location,
    bio = v_bio,
    agency_name = v_agency,
    seller_type = v_seller,
    prc_license_no = v_prc,
    dhsud_reg_no = v_dhsud,
    supervising_broker_prc = v_supervising,
    license_valid_until = v_license,
    lead_sms_alerts = coalesce(p_lead_sms_alerts, true)
  where p.id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

create function public.update_my_agent_profile(
  p_name text,
  p_phone text,
  p_location text,
  p_bio text,
  p_agency_name text,
  p_seller_type text,
  p_prc_license_no text,
  p_dhsud_reg_no text,
  p_supervising_broker_prc text,
  p_license_valid_until text,
  p_lead_sms_alerts boolean
)
returns public.profiles
language sql
security invoker
set search_path = ''
as $$
  select * from private.update_my_agent_profile(
    p_name, p_phone, p_location, p_bio, p_agency_name, p_seller_type,
    p_prc_license_no, p_dhsud_reg_no, p_supervising_broker_prc,
    p_license_valid_until, p_lead_sms_alerts
  );
$$;

revoke all on function private.update_my_agent_profile(
  text, text, text, text, text, text, text, text, text, text, boolean
) from public, anon, authenticated;
grant execute on function private.update_my_agent_profile(
  text, text, text, text, text, text, text, text, text, text, boolean
) to authenticated;

revoke all on function public.update_my_agent_profile(
  text, text, text, text, text, text, text, text, text, text, boolean
) from public, anon;
grant execute on function public.update_my_agent_profile(
  text, text, text, text, text, text, text, text, text, text, boolean
) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Persona switch (buyer vs agent/owner); role and agent_status stay guarded
-- ---------------------------------------------------------------------------
create function private.set_my_persona(p_account_type text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_account text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_account_type, '')));
  v_row public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if v_account not in ('buyer', 'agent') then
    raise exception 'INVALID_ACCOUNT_TYPE' using errcode = '22023';
  end if;

  update public.profiles p
  set account_type = v_account
  where p.id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

create function public.set_my_persona(p_account_type text)
returns public.profiles
language sql
security invoker
set search_path = ''
as $$
  select * from private.set_my_persona(p_account_type);
$$;

revoke all on function private.set_my_persona(text) from public, anon, authenticated;
grant execute on function private.set_my_persona(text) to authenticated;

revoke all on function public.set_my_persona(text) from public, anon;
grant execute on function public.set_my_persona(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Account-type-aware verification documents
-- ---------------------------------------------------------------------------
alter table public.agent_verifications
  add column if not exists doc_tax_dec boolean not null default false;

alter table public.agent_verification_docs
  drop constraint if exists agent_verification_docs_doc_check;
alter table public.agent_verification_docs
  add constraint agent_verification_docs_doc_check
  check (doc in ('identity', 'license', 'authority', 'tax_dec'));

create or replace function private.set_verification_document(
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
  if p_doc is null or p_doc not in ('identity', 'license', 'authority', 'tax_dec') then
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
  elsif p_doc = 'tax_dec' then
    update public.agent_verifications
    set doc_tax_dec = (p_path is not null)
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

-- Direct owners verify with government ID + TCT (stored in doc_authority);
-- advisors keep the three-document PRC path. The tax declaration stays optional.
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
  v_seller text;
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

  select coalesce(p.seller_type, '')
    into v_seller
    from public.profiles p
    where p.id = v_uid;

  if v_seller = 'owner' then
    select pg_catalog.count(*)
      into v_docs
      from public.agent_verification_docs d
      where d.agent_id = v_uid
        and d.doc in ('identity', 'authority');

    if not (v_row.doc_identity and v_row.doc_authority) or v_docs < 2 then
      raise exception 'VERIFICATION_INCOMPLETE' using errcode = '22023';
    end if;
  else
    select pg_catalog.count(*)
      into v_docs
      from public.agent_verification_docs d
      where d.agent_id = v_uid
        and d.doc in ('identity', 'license', 'authority');

    if not (v_row.doc_identity and v_row.doc_license and v_row.doc_authority) or v_docs < 3 then
      raise exception 'VERIFICATION_INCOMPLETE' using errcode = '22023';
    end if;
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

create or replace function private.review_agent_verification(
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
  v_seller text;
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
    select coalesce(p.seller_type, '')
      into v_seller
      from public.profiles p
      where p.id = p_agent_id;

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
      p_agent_id,
      'system',
      'Verification needs changes',
      case
        when v_seller = 'owner'
          then 'Re-upload the owner documents named in the review note, then resubmit.'
        else 'Attach your PRC licence and seller authority again, then resubmit.'
      end,
      '/agent/verification'
    );
  end if;

  return v_row;
end;
$$;

notify pgrst, 'reload schema';
