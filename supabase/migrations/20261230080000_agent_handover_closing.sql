-- Advisor closing and handover packet actions (G17/G10, Flutter T14).
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply after
-- 20261230050000_buyer_handover.sql. Flutter tests use fake repositories
-- until then.
--
-- Adds advisor RPCs for the private handover packet created by
-- 20261230050000_buyer_handover.sql:
--   * save_handover_document(): attach/replace one of the five closing
--     documents after validating the private storage object under
--     `<reservation_id>/<uuid>.<ext>`.
--   * schedule_handover_checkin(): toggle the 30-day courtesy check-in.
--   * send_handover_packet(): require all five documents ready, stamp
--     handover_sent_at, and notify the buyer with a link to the packet.
--
-- Only the reservation's assigned active advisor can call these RPCs.
-- Rollback: drop public/private save_handover_document(uuid, text, text,
-- text, text), schedule_handover_checkin(uuid, boolean), and
-- send_handover_packet(uuid).

create function private.save_handover_document(
  p_reservation_id uuid,
  p_doc_id text,
  p_path text,
  p_name text,
  p_detail text
)
returns public.handover_packets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_res public.reservations%rowtype;
  v_row public.handover_packets%rowtype;
  v_path text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_path, '')));
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_detail text := pg_catalog.btrim(coalesce(p_detail, ''));
  v_extension text;
  v_expected_mime text;
  v_pattern text;
  v_object record;
  v_size bigint;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_reservation_id is null then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_doc_id is null or p_doc_id not in (
    'tct', 'ecar', 'doas', 'tax_declaration', 'survey_plan'
  ) then
    raise exception 'INVALID_DOCUMENT' using errcode = '22023';
  end if;

  select * into v_res
  from public.reservations r
  where r.id = p_reservation_id
  for update;
  if not found
     or v_res.agent_id <> v_uid
     or v_res.status = 'cancelled' then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_pattern := '^' || v_res.id::text
    || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
    || '\.(pdf|jpg|png|webp)$';
  if v_path !~ v_pattern then
    raise exception 'HANDOVER_DOCUMENT_PATH_INVALID' using errcode = '42501';
  end if;

  v_extension := pg_catalog.split_part(v_path, '.', 2);
  v_expected_mime := case v_extension
    when 'pdf' then 'application/pdf'
    when 'jpg' then 'image/jpeg'
    when 'png' then 'image/png'
    when 'webp' then 'image/webp'
  end;

  select o.metadata
    into v_object
    from storage.objects o
    where o.bucket_id = 'handover-docs'
      and o.name = v_path;
  if not found then
    raise exception 'HANDOVER_OBJECT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if coalesce(v_object.metadata ->> 'size', '') !~ '^[0-9]+$' then
    raise exception 'HANDOVER_OBJECT_INVALID' using errcode = '22023';
  end if;
  v_size := (v_object.metadata ->> 'size')::bigint;
  if v_size <= 0 or v_size > 5242880 then
    raise exception 'HANDOVER_OBJECT_INVALID' using errcode = '22023';
  end if;
  if pg_catalog.lower(coalesce(v_object.metadata ->> 'mimetype', ''))
     <> v_expected_mime then
    raise exception 'HANDOVER_OBJECT_INVALID' using errcode = '22023';
  end if;

  if pg_catalog.char_length(v_name) > 160 then
    v_name := pg_catalog.left(v_name, 160);
  end if;
  if pg_catalog.char_length(v_detail) > 200 then
    raise exception 'INVALID_DETAIL' using errcode = '22023';
  end if;

  insert into public.handover_packets (
    reservation_id,
    listing_id,
    buyer_id,
    agent_id,
    documents
  )
  values (
    v_res.id,
    v_res.listing_id,
    v_res.buyer_id,
    v_res.agent_id,
    jsonb_build_object(
      p_doc_id,
      jsonb_build_object(
        'status', 'ready',
        'path', v_path,
        'name', v_name,
        'detail', v_detail,
        'updated_at', pg_catalog.now()
      )
    )
  )
  on conflict (reservation_id) do update
  set
    documents = coalesce(public.handover_packets.documents, '{}'::jsonb)
      || jsonb_build_object(
        p_doc_id,
        jsonb_build_object(
          'status', 'ready',
          'path', v_path,
          'name', v_name,
          'detail', v_detail,
          'updated_at', pg_catalog.now()
        )
      ),
    agent_id = excluded.agent_id,
    updated_at = pg_catalog.now()
  returning * into v_row;

  return v_row;
end;
$$;

create function public.save_handover_document(
  p_reservation_id uuid,
  p_doc_id text,
  p_path text,
  p_name text,
  p_detail text
)
returns public.handover_packets
language sql
security invoker
set search_path = ''
as $$
  select * from private.save_handover_document(
    p_reservation_id, p_doc_id, p_path, p_name, p_detail
  );
$$;

create function private.schedule_handover_checkin(
  p_reservation_id uuid,
  p_scheduled boolean
)
returns public.handover_packets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_res public.reservations%rowtype;
  v_row public.handover_packets%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_scheduled is null then
    raise exception 'INVALID_CHECKIN' using errcode = '22023';
  end if;
  if p_reservation_id is null then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_res
  from public.reservations r
  where r.id = p_reservation_id
  for update;
  if not found
     or v_res.agent_id <> v_uid
     or v_res.status = 'cancelled' then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into public.handover_packets (
    reservation_id,
    listing_id,
    buyer_id,
    agent_id,
    check_in_scheduled
  )
  values (
    v_res.id,
    v_res.listing_id,
    v_res.buyer_id,
    v_res.agent_id,
    p_scheduled
  )
  on conflict (reservation_id) do update
  set
    check_in_scheduled = excluded.check_in_scheduled,
    agent_id = excluded.agent_id,
    updated_at = pg_catalog.now()
  returning * into v_row;

  return v_row;
end;
$$;

create function public.schedule_handover_checkin(
  p_reservation_id uuid,
  p_scheduled boolean
)
returns public.handover_packets
language sql
security invoker
set search_path = ''
as $$
  select * from private.schedule_handover_checkin(p_reservation_id, p_scheduled);
$$;

create function private.send_handover_packet(p_reservation_id uuid)
returns public.handover_packets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_res public.reservations%rowtype;
  v_row public.handover_packets%rowtype;
  v_title text;
  v_doc text;
  v_pattern text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_reservation_id is null then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_res
  from public.reservations r
  where r.id = p_reservation_id
  for update;
  if not found
     or v_res.agent_id <> v_uid
     or v_res.status = 'cancelled' then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_row
  from public.handover_packets hp
  where hp.reservation_id = p_reservation_id
  for update;
  if not found then
    raise exception 'HANDOVER_INCOMPLETE' using errcode = '22023';
  end if;

  v_pattern := '^' || v_res.id::text
    || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
    || '\.(pdf|jpg|png|webp)$';
  foreach v_doc in array array[
    'tct', 'ecar', 'doas', 'tax_declaration', 'survey_plan'
  ]
  loop
    if coalesce(v_row.documents -> v_doc ->> 'status', '') <> 'ready'
       or coalesce(v_row.documents -> v_doc ->> 'path', '') !~ v_pattern then
      raise exception 'HANDOVER_INCOMPLETE' using errcode = '22023';
    end if;
  end loop;

  update public.handover_packets
  set
    handover_sent_at = pg_catalog.now(),
    agent_id = v_res.agent_id,
    updated_at = pg_catalog.now()
  where id = v_row.id
  returning * into v_row;

  select l.title into v_title
  from public.listings l
  where l.id = v_res.listing_id;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_res.buyer_id,
    'listing',
    'Handover packet ready',
    'Your advisor sent the handover packet for '
      || coalesce(v_title, 'a listing') || ' (reservation '
      || v_res.reference || '). All five closing documents are ready to view.',
    '/reservations/' || v_res.reference || '/handover'
  );

  return v_row;
end;
$$;

create function public.send_handover_packet(p_reservation_id uuid)
returns public.handover_packets
language sql
security invoker
set search_path = ''
as $$
  select * from private.send_handover_packet(p_reservation_id);
$$;

revoke all on function private.save_handover_document(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function private.save_handover_document(uuid, text, text, text, text)
  to authenticated;

revoke all on function public.save_handover_document(uuid, text, text, text, text)
  from public, anon;
grant execute on function public.save_handover_document(uuid, text, text, text, text)
  to authenticated, service_role;

revoke all on function private.schedule_handover_checkin(uuid, boolean)
  from public, anon, authenticated;
grant execute on function private.schedule_handover_checkin(uuid, boolean)
  to authenticated;

revoke all on function public.schedule_handover_checkin(uuid, boolean)
  from public, anon;
grant execute on function public.schedule_handover_checkin(uuid, boolean)
  to authenticated, service_role;

revoke all on function private.send_handover_packet(uuid)
  from public, anon, authenticated;
grant execute on function private.send_handover_packet(uuid)
  to authenticated;

revoke all on function public.send_handover_packet(uuid)
  from public, anon;
grant execute on function public.send_handover_packet(uuid)
  to authenticated, service_role;

notify pgrst, 'reload schema';
