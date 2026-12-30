-- Agent viewing availability for the visits calendar and booking defaults.
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply after
-- 20261230100000_agent_plan_boost_terms.sql. Flutter tests use the fake
-- repository until then.
--
-- Adds public.agent_viewing_availability:
--   * one row per advisor (agent_id primary key)
--   * open_weekdays uses ISO weekdays 1 = Monday … 7 = Sunday; defaults to
--     Tuesday–Sunday (array[2,3,4,5,6,7])
--   * at least one weekday and at least one time window must remain selected
--   * live_video_walkthroughs records whether the advisor accepts remote
--     walk-throughs for OFW / out-of-province buyers
--
-- RLS allows an advisor to read and manage only their own row and only while
-- their agent account is active. Times are interpreted in PHT (UTC+8) by the
-- app; no timezone column is needed.
--
-- Rollback: drop table public.agent_viewing_availability;

create table public.agent_viewing_availability (
  agent_id uuid primary key references public.profiles (id) on delete cascade,
  open_weekdays smallint[] not null default array[2, 3, 4, 5, 6, 7]::smallint[],
  morning boolean not null default true,
  afternoon boolean not null default true,
  live_video_walkthroughs boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint agent_viewing_availability_weekdays_check check (
    cardinality(open_weekdays) between 1 and 7
    and open_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
  ),
  constraint agent_viewing_availability_windows_check check (morning or afternoon)
);

create trigger agent_viewing_availability_set_updated_at
  before update on public.agent_viewing_availability
  for each row execute function private.set_updated_at();

alter table public.agent_viewing_availability enable row level security;

create policy agent_viewing_availability_select_own
  on public.agent_viewing_availability
  for select
  to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_viewing_availability_insert_own
  on public.agent_viewing_availability
  for insert
  to authenticated
  with check (
    agent_id = (select auth.uid())
    and (select private.is_active_agent())
  );

create policy agent_viewing_availability_update_own
  on public.agent_viewing_availability
  for update
  to authenticated
  using (
    agent_id = (select auth.uid())
    and (select private.is_active_agent())
  )
  with check (
    agent_id = (select auth.uid())
    and (select private.is_active_agent())
  );

revoke all on public.agent_viewing_availability from anon, authenticated;
grant select, insert, update on public.agent_viewing_availability to authenticated;
grant all on public.agent_viewing_availability to service_role;

notify pgrst, 'reload schema';
