-- Buyer handover packet (B10) and the shared private storage contract used by
-- the advisor handover packet (G10, T14).
--
-- Buyers can read their own packet and update only the post-closing checklist
-- through save_handover_checklist(). Handover documents live in the private
-- `handover-docs` bucket under `<reservation_id>/<uuid>.<ext>`; only the
-- reservation's buyer and assigned advisor can read them, and only the assigned
-- advisor can add or replace files.
--
-- Not applied by this commit. Apply manually to the hosted Supabase project.
-- Rollback: drop public.save_handover_checklist(uuid, jsonb) and
-- private.save_handover_checklist(uuid, jsonb), drop public.handover_packets,
-- drop policies ksn_handover_docs_* on storage.objects, and delete the
-- `handover-docs` bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'handover-docs',
  'handover-docs',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy ksn_handover_docs_select_parties
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'handover-docs'
    and exists (
      select 1
      from public.reservations r
      where r.id::text = (storage.foldername(name))[1]
        and (
          r.buyer_id = (select auth.uid())
          or (
            r.agent_id = (select auth.uid())
            and (select private.is_active_agent())
          )
        )
    )
  );

create policy ksn_handover_docs_insert_advisor
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'handover-docs'
    and exists (
      select 1
      from public.reservations r
      where r.id::text = (storage.foldername(name))[1]
        and r.agent_id = (select auth.uid())
        and (select private.is_active_agent())
    )
  );

create policy ksn_handover_docs_update_advisor
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'handover-docs'
    and exists (
      select 1
      from public.reservations r
      where r.id::text = (storage.foldername(name))[1]
        and r.agent_id = (select auth.uid())
        and (select private.is_active_agent())
    )
  )
  with check (
    bucket_id = 'handover-docs'
    and exists (
      select 1
      from public.reservations r
      where r.id::text = (storage.foldername(name))[1]
        and r.agent_id = (select auth.uid())
        and (select private.is_active_agent())
    )
  );

create policy ksn_handover_docs_delete_advisor
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'handover-docs'
    and exists (
      select 1
      from public.reservations r
      where r.id::text = (storage.foldername(name))[1]
        and r.agent_id = (select auth.uid())
        and (select private.is_active_agent())
    )
  );

create table public.handover_packets (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique
    references public.reservations (id) on delete cascade,
  listing_id text not null
    references public.listings (id) on delete cascade,
  buyer_id uuid not null
    references public.profiles (id) on delete cascade,
  agent_id uuid
    references public.profiles (id) on delete set null,
  documents jsonb not null default '{}'::jsonb
    check (jsonb_typeof(documents) = 'object'),
  buyer_checklist jsonb not null default '{}'::jsonb
    check (jsonb_typeof(buyer_checklist) = 'object'),
  check_in_scheduled boolean not null default false,
  handover_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index handover_packets_buyer_idx
  on public.handover_packets (buyer_id, updated_at desc);
create index handover_packets_agent_idx
  on public.handover_packets (agent_id, updated_at desc);

create trigger handover_packets_set_updated_at
  before update on public.handover_packets
  for each row execute function private.set_updated_at();

alter table public.handover_packets enable row level security;

create policy handover_packets_select_parties on public.handover_packets
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or (
      agent_id = (select auth.uid())
      and (select private.is_active_agent())
    )
  );

revoke all on public.handover_packets from anon, authenticated;
grant select on public.handover_packets to authenticated;
grant all on public.handover_packets to service_role;

create function private.save_handover_checklist(
  p_reservation_id uuid,
  p_checklist jsonb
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
  v_key text;
  v_clean jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if p_reservation_id is null then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_res
  from public.reservations r
  where r.id = p_reservation_id;
  if not found
     or v_res.buyer_id <> v_uid
     or v_res.status = 'cancelled' then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_checklist is null or jsonb_typeof(p_checklist) <> 'object' then
    raise exception 'INVALID_CHECKLIST' using errcode = '22023';
  end if;
  for v_key in select jsonb_object_keys(p_checklist) loop
    if v_key not in (
      'electricity_meter',
      'water_district',
      'amilyar_reminder'
    ) then
      raise exception 'INVALID_CHECKLIST' using errcode = '22023';
    end if;
    if jsonb_typeof(p_checklist -> v_key) <> 'boolean' then
      raise exception 'INVALID_CHECKLIST' using errcode = '22023';
    end if;
  end loop;

  v_clean := jsonb_build_object(
    'electricity_meter',
    coalesce((p_checklist ->> 'electricity_meter')::boolean, false),
    'water_district',
    coalesce((p_checklist ->> 'water_district')::boolean, false),
    'amilyar_reminder',
    coalesce((p_checklist ->> 'amilyar_reminder')::boolean, false)
  );

  insert into public.handover_packets (
    reservation_id,
    listing_id,
    buyer_id,
    agent_id,
    buyer_checklist
  )
  values (
    v_res.id,
    v_res.listing_id,
    v_res.buyer_id,
    v_res.agent_id,
    v_clean
  )
  on conflict (reservation_id) do update
  set
    buyer_checklist = excluded.buyer_checklist,
    agent_id = excluded.agent_id,
    updated_at = pg_catalog.now()
  where public.handover_packets.buyer_id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'HANDOVER_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

create function public.save_handover_checklist(
  p_reservation_id uuid,
  p_checklist jsonb
)
returns public.handover_packets
language sql
security invoker
set search_path = ''
as $$
  select * from private.save_handover_checklist(p_reservation_id, p_checklist);
$$;

revoke all on function private.save_handover_checklist(uuid, jsonb)
  from public, anon, authenticated;
grant execute on function private.save_handover_checklist(uuid, jsonb)
  to authenticated;

revoke all on function public.save_handover_checklist(uuid, jsonb)
  from public, anon;
grant execute on function public.save_handover_checklist(uuid, jsonb)
  to authenticated, service_role;

notify pgrst, 'reload schema';
