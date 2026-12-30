-- Buyer decision workspace (B13-B26): private per-user evaluation data,
-- checklists, visit notes, affordability plans, preferences, agent questions,
-- location notes, and next-step tasks.
--
-- Every table is owner-scoped with row-level security: only the signed-in
-- buyer can read or write their own workspace rows. Public listings remain
-- the source of listing facts; workspace rows only add personal context.
--
-- Not applied by this commit. Apply manually to the hosted Supabase project.
-- Rollback: drop the eight public.workspace_* tables in dependency order.

create table public.workspace_evaluations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  classification text not null
    check (classification in (
      'high_potential', 'considering', 'top_choice', 'not_suitable'
    )),
  remarks text not null default ''
    check (char_length(remarks) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index workspace_evaluations_user_updated_idx
  on public.workspace_evaluations (user_id, updated_at desc);

create table public.workspace_checklists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  items jsonb not null default '{}'::jsonb
    check (jsonb_typeof(items) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.workspace_visit_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  visit_date date,
  summary text not null default '' check (char_length(summary) <= 2000),
  liked text not null default '' check (char_length(liked) <= 4000),
  concerns text not null default '' check (char_length(concerns) <= 4000),
  questions text not null default '' check (char_length(questions) <= 4000),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspace_visit_notes_user_idx
  on public.workspace_visit_notes (user_id, visit_date desc nulls last, updated_at desc);

create table public.workspace_affordability (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  asking_price bigint not null default 0 check (asking_price >= 0),
  available_budget bigint not null default 0 check (available_budget >= 0),
  transfer_cost bigint not null default 85000 check (transfer_cost >= 0),
  legal_cost bigint not null default 35000 check (legal_cost >= 0),
  survey_cost bigint not null default 25000 check (survey_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.workspace_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  purpose text not null default 'residential'
    check (purpose in ('residential', 'agricultural', 'commercial', 'coastal')),
  location text not null default ''
    check (char_length(location) <= 120),
  budget_range text not null default '1m_3m'
    check (budget_range in ('1m_3m', '3m_6m', '6m_plus')),
  min_area_sqm integer not null default 200
    check (min_area_sqm between 0 and 1000000),
  road_access text not null default 'required'
    check (road_access in ('required', 'preferred', 'any')),
  terrain text not null default 'flat'
    check (terrain in ('flat', 'gently_sloping', 'any')),
  utilities text not null default 'power_water'
    check (utilities in ('power_water', 'power_only', 'offgrid_ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  body text not null
    check (char_length(btrim(body)) between 1 and 500),
  status text not null default 'to_ask'
    check (status in ('to_ask', 'asked', 'answered', 'needs_follow_up')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspace_questions_user_listing_idx
  on public.workspace_questions (user_id, listing_id, created_at);

create table public.workspace_location_notes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  assessments jsonb not null default '{}'::jsonb
    check (jsonb_typeof(assessments) = 'object'),
  private_note text not null default ''
    check (char_length(private_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.workspace_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text references public.listings (id) on delete set null,
  title text not null
    check (char_length(btrim(title)) between 1 and 200),
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspace_tasks_user_done_idx
  on public.workspace_tasks (user_id, done, due_date nulls last, created_at);

create trigger workspace_evaluations_touch
  before update on public.workspace_evaluations
  for each row execute function private.set_updated_at();
create trigger workspace_checklists_touch
  before update on public.workspace_checklists
  for each row execute function private.set_updated_at();
create trigger workspace_visit_notes_touch
  before update on public.workspace_visit_notes
  for each row execute function private.set_updated_at();
create trigger workspace_affordability_touch
  before update on public.workspace_affordability
  for each row execute function private.set_updated_at();
create trigger workspace_preferences_touch
  before update on public.workspace_preferences
  for each row execute function private.set_updated_at();
create trigger workspace_questions_touch
  before update on public.workspace_questions
  for each row execute function private.set_updated_at();
create trigger workspace_location_notes_touch
  before update on public.workspace_location_notes
  for each row execute function private.set_updated_at();
create trigger workspace_tasks_touch
  before update on public.workspace_tasks
  for each row execute function private.set_updated_at();

alter table public.workspace_evaluations enable row level security;
alter table public.workspace_checklists enable row level security;
alter table public.workspace_visit_notes enable row level security;
alter table public.workspace_affordability enable row level security;
alter table public.workspace_preferences enable row level security;
alter table public.workspace_questions enable row level security;
alter table public.workspace_location_notes enable row level security;
alter table public.workspace_tasks enable row level security;

create policy workspace_evaluations_owner_all on public.workspace_evaluations
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_checklists_owner_all on public.workspace_checklists
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_visit_notes_owner_all on public.workspace_visit_notes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_affordability_owner_all on public.workspace_affordability
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_preferences_owner_all on public.workspace_preferences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_questions_owner_all on public.workspace_questions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_location_notes_owner_all on public.workspace_location_notes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workspace_tasks_owner_all on public.workspace_tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on
  public.workspace_evaluations,
  public.workspace_checklists,
  public.workspace_visit_notes,
  public.workspace_affordability,
  public.workspace_preferences,
  public.workspace_questions,
  public.workspace_location_notes,
  public.workspace_tasks
from anon, authenticated;

grant select, insert, update, delete on
  public.workspace_evaluations,
  public.workspace_checklists,
  public.workspace_visit_notes,
  public.workspace_affordability,
  public.workspace_preferences,
  public.workspace_questions,
  public.workspace_location_notes,
  public.workspace_tasks
to authenticated;

grant all on
  public.workspace_evaluations,
  public.workspace_checklists,
  public.workspace_visit_notes,
  public.workspace_affordability,
  public.workspace_preferences,
  public.workspace_questions,
  public.workspace_location_notes,
  public.workspace_tasks
to service_role;

notify pgrst, 'reload schema';
