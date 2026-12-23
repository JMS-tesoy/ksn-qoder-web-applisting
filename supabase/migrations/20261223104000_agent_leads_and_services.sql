-- Agent workspace services: leads, verification, billing, and boosts.
-- Defaults for an active agent are materialised idempotently by
-- ensure_agent_services(); all writes go through RPCs.
-- Rollback: drop tables, functions, sequences, and enums added here.

create type public.lead_source as enum ('viewing', 'offer', 'inquiry', 'direct');

create type public.lead_status as enum ('new', 'contacted', 'qualified', 'closed');

create type public.agent_verification_status as enum (
  'action_required',
  'in_review',
  'verified'
);

create type public.agent_plan as enum ('starter', 'pro', 'brokerage');

create type public.billing_cycle as enum ('monthly', 'annual');

create type public.invoice_status as enum ('paid', 'due');

create type public.payment_method_kind as enum ('gcash', 'card', 'bank');

create type public.boost_package as enum ('spotlight', 'featured', 'top');

create type public.boost_status as enum ('active', 'ended');

create sequence public.agent_lead_reference_seq start with 3101;

create sequence public.agent_boost_seq start with 2002;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.agent_leads (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KSN-L-' || nextval('public.agent_lead_reference_seq')),
  agent_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text references public.listings (id) on delete set null,
  name text not null
    check (char_length(btrim(name)) between 2 and 120),
  email text not null default ''
    check (char_length(email) <= 160),
  phone text not null default ''
    check (char_length(phone) <= 40),
  source public.lead_source not null default 'direct',
  status public.lead_status not null default 'new',
  note text not null default ''
    check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index agent_leads_agent_idx on public.agent_leads (agent_id, created_at desc);

create trigger agent_leads_set_updated_at
  before update on public.agent_leads
  for each row execute function private.set_updated_at();

create table public.agent_lead_overrides (
  agent_id uuid not null references public.profiles (id) on delete cascade,
  lead_key text not null
    check (lead_key ~ '^[A-Za-z0-9._:-]{1,160}$'),
  status public.lead_status not null,
  last_touch_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (agent_id, lead_key)
);

create trigger agent_lead_overrides_set_updated_at
  before update on public.agent_lead_overrides
  for each row execute function private.set_updated_at();

create table public.agent_verifications (
  agent_id uuid primary key references public.profiles (id) on delete cascade,
  status public.agent_verification_status not null default 'action_required',
  doc_identity boolean not null default false,
  doc_license boolean not null default false,
  doc_authority boolean not null default false,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create trigger agent_verifications_set_updated_at
  before update on public.agent_verifications
  for each row execute function private.set_updated_at();

create table public.agent_billing (
  agent_id uuid primary key references public.profiles (id) on delete cascade,
  plan_id public.agent_plan not null default 'pro',
  billing_cycle public.billing_cycle not null default 'monthly',
  payment_kind public.payment_method_kind not null default 'gcash',
  payment_detail text not null default '•••• 0142'
    check (char_length(payment_detail) between 4 and 40),
  renewal_on date not null default (private.manila_today() + 15),
  updated_at timestamptz not null default now()
);

create trigger agent_billing_set_updated_at
  before update on public.agent_billing
  for each row execute function private.set_updated_at();

create table public.agent_billing_invoices (
  agent_id uuid not null references public.profiles (id) on delete cascade,
  id text not null
    check (id ~ '^INV-[0-9]{8}-[0-9]{2}$'),
  issued_at date not null,
  description text not null
    check (char_length(description) between 1 and 120),
  amount bigint not null
    check (amount >= 0),
  status public.invoice_status not null default 'due',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (agent_id, id)
);

create index agent_billing_invoices_agent_idx
  on public.agent_billing_invoices (agent_id, issued_at desc);

create table public.agent_boosts (
  agent_id uuid not null references public.profiles (id) on delete cascade,
  id text not null default ('BST-' || nextval('public.agent_boost_seq')),
  listing_id text not null references public.listings (id) on delete cascade,
  package_id public.boost_package not null,
  started_at date not null default private.manila_today(),
  expires_at date not null,
  status public.boost_status not null default 'active',
  impressions integer not null default 0
    check (impressions >= 0),
  clicks integer not null default 0
    check (clicks >= 0),
  created_at timestamptz not null default now(),
  primary key (agent_id, id),
  check (expires_at >= started_at)
);

create unique index agent_boosts_one_active_per_listing_idx
  on public.agent_boosts (listing_id)
  where status = 'active';
create index agent_boosts_agent_idx on public.agent_boosts (agent_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Defaults
-- ---------------------------------------------------------------------------
create function private.ensure_agent_services()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.manila_today();
  v_listing_one text;
  v_listing_two text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  insert into public.agent_verifications (agent_id)
  values (v_uid)
  on conflict (agent_id) do nothing;

  insert into public.agent_billing (agent_id, plan_id, billing_cycle, payment_kind, payment_detail, renewal_on)
  values (v_uid, 'pro', 'monthly', 'gcash', '•••• 0142', v_today + 15)
  on conflict (agent_id) do nothing;

  if not exists (
    select 1 from public.agent_billing_invoices i where i.agent_id = v_uid
  ) then
    insert into public.agent_billing_invoices (agent_id, id, issued_at, description, amount, status)
    values
      (v_uid, 'INV-' || pg_catalog.to_char(v_today - 6, 'YYYYMMDD') || '-01', v_today - 6, 'Pro plan · Monthly', 1499, 'due'),
      (v_uid, 'INV-' || pg_catalog.to_char(v_today - 30, 'YYYYMMDD') || '-01', v_today - 30, 'Pro plan · Monthly', 1499, 'paid'),
      (v_uid, 'INV-' || pg_catalog.to_char(v_today - 60, 'YYYYMMDD') || '-01', v_today - 60, 'Pro plan · Monthly', 1499, 'paid')
    on conflict (agent_id, id) do nothing;
  end if;

  if not exists (
    select 1 from public.agent_boosts b where b.agent_id = v_uid
  ) then
    select l.id into v_listing_one
    from public.listings l
    where l.agent_id = v_uid and l.status = 'active'
    order by case when l.id = 'KSNOAC' then 0 else 1 end, l.created_at
    limit 1;
    if v_listing_one is not null then
      insert into public.agent_boosts (
        agent_id, id, listing_id, package_id, started_at, expires_at, status, impressions, clicks
      )
      values (
        v_uid, 'BST-2001', v_listing_one, 'featured', v_today - 2, v_today + 5, 'active', 1284, 63
      )
      on conflict (agent_id, id) do nothing;
    end if;

    select l.id into v_listing_two
    from public.listings l
    where l.agent_id = v_uid and l.status = 'active' and l.id is distinct from v_listing_one
    order by case when l.id = 'KSN01' then 0 else 1 end, l.created_at
    limit 1;
    if v_listing_two is not null then
      insert into public.agent_boosts (
        agent_id, id, listing_id, package_id, started_at, expires_at, status, impressions, clicks
      )
      values (
        v_uid, 'BST-2002', v_listing_two, 'spotlight', v_today - 14, v_today - 11, 'ended', 642, 21
      )
      on conflict (agent_id, id) do nothing;
    end if;
  end if;
end;
$$;

create function public.ensure_agent_services()
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.ensure_agent_services();
$$;

-- ---------------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------------
create function private.add_agent_lead(
  p_listing_id text,
  p_name text,
  p_email text,
  p_phone text,
  p_source text,
  p_note text
)
returns public.agent_leads
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_listing_id text := nullif(pg_catalog.btrim(coalesce(p_listing_id, '')), '');
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_note text := pg_catalog.btrim(coalesce(p_note, ''));
  v_row public.agent_leads%rowtype;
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
  if v_email <> ''
     and (
       pg_catalog.char_length(v_email) > 160
       or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     ) then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;
  if v_phone <> '' and pg_catalog.char_length(v_phone) not between 6 and 40 then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;
  if p_source is null or p_source not in ('viewing', 'offer', 'inquiry', 'direct') then
    raise exception 'INVALID_SOURCE' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_note) > 500 then
    raise exception 'INVALID_NOTE' using errcode = '22023';
  end if;
  if v_listing_id is not null and not exists (
    select 1 from public.listings l
    where l.id = v_listing_id and l.agent_id = v_uid
  ) then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into public.agent_leads (
    agent_id, listing_id, name, email, phone, source, note
  )
  values (
    v_uid, v_listing_id, v_name, v_email, v_phone,
    p_source::public.lead_source, v_note
  )
  returning * into v_row;

  return v_row;
end;
$$;

create function private.set_lead_override(p_lead_key text, p_status text)
returns public.agent_lead_overrides
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := pg_catalog.btrim(coalesce(p_lead_key, ''));
  v_prev public.agent_lead_overrides%rowtype;
  v_row public.agent_lead_overrides%rowtype;
  v_prev_order integer;
  v_next_order integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_key) > 160 or v_key !~ '^[A-Za-z0-9._:-]+$' then
    raise exception 'INVALID_LEAD_KEY' using errcode = '22023';
  end if;
  if p_status is null or p_status not in ('new', 'contacted', 'qualified', 'closed') then
    raise exception 'INVALID_STATUS' using errcode = '22023';
  end if;

  select * into v_prev
  from public.agent_lead_overrides o
  where o.agent_id = v_uid and o.lead_key = v_key
  for update;

  if found then
    v_prev_order := case v_prev.status
      when 'new' then 0 when 'contacted' then 1 when 'qualified' then 2 else 3
    end;
    v_next_order := case p_status
      when 'new' then 0 when 'contacted' then 1 when 'qualified' then 2 else 3
    end;
    if v_next_order < v_prev_order then
      raise exception 'LEAD_STATUS_REGRESSION' using errcode = '22023';
    end if;
  end if;

  insert into public.agent_lead_overrides (agent_id, lead_key, status, last_touch_at)
  values (v_uid, v_key, p_status::public.lead_status, pg_catalog.now())
  on conflict (agent_id, lead_key) do update
  set status = excluded.status, last_touch_at = excluded.last_touch_at
  returning * into v_row;

  return v_row;
end;
$$;

create function private.update_agent_lead_status(p_lead_id uuid, p_status text)
returns public.agent_leads
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_leads%rowtype;
  v_prev_order integer;
  v_next_order integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new', 'contacted', 'qualified', 'closed') then
    raise exception 'INVALID_STATUS' using errcode = '22023';
  end if;

  select * into v_row
  from public.agent_leads l
  where l.id = p_lead_id and l.agent_id = v_uid
  for update;
  if not found then
    raise exception 'LEAD_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_prev_order := case v_row.status
    when 'new' then 0 when 'contacted' then 1 when 'qualified' then 2 else 3
  end;
  v_next_order := case p_status
    when 'new' then 0 when 'contacted' then 1 when 'qualified' then 2 else 3
  end;
  if v_next_order < v_prev_order then
    raise exception 'LEAD_STATUS_REGRESSION' using errcode = '22023';
  end if;

  update public.agent_leads
  set status = p_status::public.lead_status
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Verification
-- ---------------------------------------------------------------------------
create function private.toggle_verification_doc(p_doc text)
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_verifications%rowtype;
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

  if p_doc = 'identity' then
    update public.agent_verifications set doc_identity = not doc_identity where agent_id = v_uid returning * into v_row;
  elsif p_doc = 'license' then
    update public.agent_verifications set doc_license = not doc_license where agent_id = v_uid returning * into v_row;
  else
    update public.agent_verifications set doc_authority = not doc_authority where agent_id = v_uid returning * into v_row;
  end if;

  return v_row;
end;
$$;

create function private.submit_verification()
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_verifications%rowtype;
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
  if v_row.status <> 'action_required' then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;
  if not (v_row.doc_identity and v_row.doc_license and v_row.doc_authority) then
    raise exception 'VERIFICATION_INCOMPLETE' using errcode = '22023';
  end if;

  update public.agent_verifications
  set status = 'in_review', submitted_at = pg_catalog.now(), reviewed_at = null
  where agent_id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

create function private.review_agent_verification(p_agent_id uuid, p_approved boolean)
returns public.agent_verifications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.agent_verifications%rowtype;
begin
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  if p_approved is null then
    raise exception 'INVALID_RESPONSE' using errcode = '22023';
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
    set status = 'verified', reviewed_at = pg_catalog.now()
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
      reviewed_at = null,
      doc_license = false,
      doc_authority = false
    where agent_id = p_agent_id
    returning * into v_row;

    insert into public.notifications (user_id, type, title, body, href)
    values (
      p_agent_id, 'system', 'Verification needs changes',
      'Attach your PRC licence and seller authority again, then resubmit.', '/agent/verification'
    );
  end if;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Billing
-- ---------------------------------------------------------------------------
create function private.change_billing_plan(p_plan text, p_cycle text)
returns public.agent_billing
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cycle text := nullif(pg_catalog.btrim(coalesce(p_cycle, '')), '');
  v_row public.agent_billing%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_plan is null or p_plan not in ('starter', 'pro', 'brokerage') then
    raise exception 'INVALID_PLAN' using errcode = '22023';
  end if;
  if v_cycle is not null and v_cycle not in ('monthly', 'annual') then
    raise exception 'INVALID_CYCLE' using errcode = '22023';
  end if;

  perform private.ensure_agent_services();

  update public.agent_billing
  set
    plan_id = p_plan::public.agent_plan,
    billing_cycle = coalesce(v_cycle, billing_cycle::text)::public.billing_cycle
  where agent_id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

create function private.update_payment_method(p_kind text, p_reference text)
returns public.agent_billing
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reference text := pg_catalog.regexp_replace(coalesce(p_reference, ''), '\s', '', 'g');
  v_row public.agent_billing%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('gcash', 'card', 'bank') then
    raise exception 'INVALID_PAYMENT_KIND' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_reference) not between 4 and 64 then
    raise exception 'INVALID_REFERENCE' using errcode = '22023';
  end if;

  perform private.ensure_agent_services();

  update public.agent_billing
  set
    payment_kind = p_kind::public.payment_method_kind,
    payment_detail = '•••• ' || pg_catalog.right(v_reference, 4)
  where agent_id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

create function private.pay_invoice(p_invoice_id text)
returns public.agent_billing_invoices
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_billing_invoices%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  perform private.ensure_agent_services();

  select * into v_row
  from public.agent_billing_invoices i
  where i.agent_id = v_uid and i.id = p_invoice_id
  for update;
  if not found then
    raise exception 'INVOICE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status = 'paid' then
    return v_row;
  end if;

  update public.agent_billing_invoices
  set status = 'paid', paid_at = pg_catalog.now()
  where agent_id = v_uid and id = p_invoice_id
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Boosts
-- ---------------------------------------------------------------------------
create function private.start_boost(p_listing_id text, p_package text)
returns public.agent_boosts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.manila_today();
  v_days integer;
  v_row public.agent_boosts%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  v_days := case p_package
    when 'spotlight' then 3
    when 'featured' then 7
    when 'top' then 14
    else null
  end;
  if v_days is null then
    raise exception 'INVALID_PACKAGE' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.listings l
    where l.id = p_listing_id and l.agent_id = v_uid and l.status = 'active'
  ) then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  perform private.ensure_agent_services();

  if exists (
    select 1 from public.agent_boosts b
    where b.listing_id = p_listing_id and b.status = 'active'
  ) then
    raise exception 'BOOST_ALREADY_ACTIVE' using errcode = 'P0001';
  end if;

  begin
    insert into public.agent_boosts (
      agent_id, listing_id, package_id, started_at, expires_at, status
    )
    values (
      v_uid, p_listing_id, p_package::public.boost_package,
      v_today, v_today + v_days, 'active'
    )
    returning * into v_row;
  exception when unique_violation then
    raise exception 'BOOST_ALREADY_ACTIVE' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

create function private.end_boost(p_boost_id text)
returns public.agent_boosts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.agent_boosts%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  perform private.ensure_agent_services();

  select * into v_row
  from public.agent_boosts b
  where b.agent_id = v_uid and b.id = p_boost_id
  for update;
  if not found then
    raise exception 'BOOST_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status = 'ended' then
    return v_row;
  end if;

  update public.agent_boosts
  set status = 'ended'
  where agent_id = v_uid and id = p_boost_id
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Public wrappers
-- ---------------------------------------------------------------------------
create function public.add_agent_lead(
  p_listing_id text,
  p_name text,
  p_email text,
  p_phone text,
  p_source text,
  p_note text
)
returns public.agent_leads
language sql
security invoker
set search_path = ''
as $$
  select * from private.add_agent_lead(p_listing_id, p_name, p_email, p_phone, p_source, p_note);
$$;

create function public.set_lead_override(p_lead_key text, p_status text)
returns public.agent_lead_overrides
language sql
security invoker
set search_path = ''
as $$
  select * from private.set_lead_override(p_lead_key, p_status);
$$;

create function public.update_agent_lead_status(p_lead_id uuid, p_status text)
returns public.agent_leads
language sql
security invoker
set search_path = ''
as $$
  select * from private.update_agent_lead_status(p_lead_id, p_status);
$$;

create function public.toggle_verification_doc(p_doc text)
returns public.agent_verifications
language sql
security invoker
set search_path = ''
as $$
  select * from private.toggle_verification_doc(p_doc);
$$;

create function public.submit_verification()
returns public.agent_verifications
language sql
security invoker
set search_path = ''
as $$
  select * from private.submit_verification();
$$;

create function public.review_agent_verification(p_agent_id uuid, p_approved boolean)
returns public.agent_verifications
language sql
security invoker
set search_path = ''
as $$
  select * from private.review_agent_verification(p_agent_id, p_approved);
$$;

create function public.change_billing_plan(p_plan text, p_cycle text)
returns public.agent_billing
language sql
security invoker
set search_path = ''
as $$
  select * from private.change_billing_plan(p_plan, p_cycle);
$$;

create function public.update_payment_method(p_kind text, p_reference text)
returns public.agent_billing
language sql
security invoker
set search_path = ''
as $$
  select * from private.update_payment_method(p_kind, p_reference);
$$;

create function public.pay_invoice(p_invoice_id text)
returns public.agent_billing_invoices
language sql
security invoker
set search_path = ''
as $$
  select * from private.pay_invoice(p_invoice_id);
$$;

create function public.start_boost(p_listing_id text, p_package text)
returns public.agent_boosts
language sql
security invoker
set search_path = ''
as $$
  select * from private.start_boost(p_listing_id, p_package);
$$;

create function public.end_boost(p_boost_id text)
returns public.agent_boosts
language sql
security invoker
set search_path = ''
as $$
  select * from private.end_boost(p_boost_id);
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.agent_leads enable row level security;
alter table public.agent_lead_overrides enable row level security;
alter table public.agent_verifications enable row level security;
alter table public.agent_billing enable row level security;
alter table public.agent_billing_invoices enable row level security;
alter table public.agent_boosts enable row level security;

create policy agent_leads_select_own on public.agent_leads
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_lead_overrides_select_own on public.agent_lead_overrides
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_verifications_select_own on public.agent_verifications
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_billing_select_own on public.agent_billing
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_billing_invoices_select_own on public.agent_billing_invoices
  for select to authenticated
  using (agent_id = (select auth.uid()));

create policy agent_boosts_select_own on public.agent_boosts
  for select to authenticated
  using (agent_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke all on public.agent_leads, public.agent_lead_overrides,
  public.agent_verifications, public.agent_billing,
  public.agent_billing_invoices, public.agent_boosts
  from anon, authenticated;
revoke all on sequence public.agent_lead_reference_seq, public.agent_boost_seq
  from anon, authenticated;

grant select on public.agent_leads, public.agent_lead_overrides,
  public.agent_verifications, public.agent_billing,
  public.agent_billing_invoices, public.agent_boosts
  to authenticated;

grant all on public.agent_leads, public.agent_lead_overrides,
  public.agent_verifications, public.agent_billing,
  public.agent_billing_invoices, public.agent_boosts
  to service_role;
grant all on sequence public.agent_lead_reference_seq, public.agent_boost_seq
  to service_role;

revoke all on function private.ensure_agent_services() from public, anon, authenticated;
revoke all on function private.add_agent_lead(text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function private.set_lead_override(text, text) from public, anon, authenticated;
revoke all on function private.update_agent_lead_status(uuid, text) from public, anon, authenticated;
revoke all on function private.toggle_verification_doc(text) from public, anon, authenticated;
revoke all on function private.submit_verification() from public, anon, authenticated;
revoke all on function private.review_agent_verification(uuid, boolean) from public, anon, authenticated;
revoke all on function private.change_billing_plan(text, text) from public, anon, authenticated;
revoke all on function private.update_payment_method(text, text) from public, anon, authenticated;
revoke all on function private.pay_invoice(text) from public, anon, authenticated;
revoke all on function private.start_boost(text, text) from public, anon, authenticated;
revoke all on function private.end_boost(text) from public, anon, authenticated;
grant execute on function private.ensure_agent_services() to authenticated;
grant execute on function private.add_agent_lead(text, text, text, text, text, text) to authenticated;
grant execute on function private.set_lead_override(text, text) to authenticated;
grant execute on function private.update_agent_lead_status(uuid, text) to authenticated;
grant execute on function private.toggle_verification_doc(text) to authenticated;
grant execute on function private.submit_verification() to authenticated;
grant execute on function private.review_agent_verification(uuid, boolean) to authenticated;
grant execute on function private.change_billing_plan(text, text) to authenticated;
grant execute on function private.update_payment_method(text, text) to authenticated;
grant execute on function private.pay_invoice(text) to authenticated;
grant execute on function private.start_boost(text, text) to authenticated;
grant execute on function private.end_boost(text) to authenticated;

revoke all on function public.ensure_agent_services() from public, anon;
revoke all on function public.add_agent_lead(text, text, text, text, text, text) from public, anon;
revoke all on function public.set_lead_override(text, text) from public, anon;
revoke all on function public.update_agent_lead_status(uuid, text) from public, anon;
revoke all on function public.toggle_verification_doc(text) from public, anon;
revoke all on function public.submit_verification() from public, anon;
revoke all on function public.review_agent_verification(uuid, boolean) from public, anon;
revoke all on function public.change_billing_plan(text, text) from public, anon;
revoke all on function public.update_payment_method(text, text) from public, anon;
revoke all on function public.pay_invoice(text) from public, anon;
revoke all on function public.start_boost(text, text) from public, anon;
revoke all on function public.end_boost(text) from public, anon;
grant execute on function public.ensure_agent_services() to authenticated, service_role;
grant execute on function public.add_agent_lead(text, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.set_lead_override(text, text) to authenticated, service_role;
grant execute on function public.update_agent_lead_status(uuid, text) to authenticated, service_role;
grant execute on function public.toggle_verification_doc(text) to authenticated, service_role;
grant execute on function public.submit_verification() to authenticated, service_role;
grant execute on function public.review_agent_verification(uuid, boolean) to authenticated, service_role;
grant execute on function public.change_billing_plan(text, text) to authenticated, service_role;
grant execute on function public.update_payment_method(text, text) to authenticated, service_role;
grant execute on function public.pay_invoice(text) to authenticated, service_role;
grant execute on function public.start_boost(text, text) to authenticated, service_role;
grant execute on function public.end_boost(text) to authenticated, service_role;

notify pgrst, 'reload schema';
