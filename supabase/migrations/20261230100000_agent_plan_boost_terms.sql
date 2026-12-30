-- Align agent billing and listing boost terms with the approved product decisions.
--
-- STAGED — NOT APPLIED to the hosted Supabase project yet. Apply after
-- 20261230090000_agent_growth.sql. Flutter tests use fake repositories until
-- then.
--
-- Changes:
--   * Free plan remains plan id 'starter' (₱0).
--   * Pro plan is ₱499/month (₱4,990 billed annually). The legacy 'brokerage'
--     enum value stays in the schema for existing rows, but new plan changes
--     accept only 'starter' and 'pro'.
--   * Boost packages keep their ids but move to the approved durations and
--     prices: spotlight 7 days / ₱299, featured 14 days / ₱549,
--     top 30 days / ₱990.
--   * Existing pending boost requests keep the amount recorded when requested;
--     admins review them as submitted.
--
-- Function signatures, public wrappers, and grants are unchanged.
-- Rollback: restore the previous definitions of private.change_billing_plan,
-- private.request_boost, and private.review_boost_payment from
-- 20261224101000_production_manual_payment_billing.sql.

-- ---------------------------------------------------------------------------
-- Billing plans
-- ---------------------------------------------------------------------------
create or replace function private.change_billing_plan(p_plan text, p_cycle text)
returns public.agent_billing
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.manila_today();
  v_cycle text := nullif(pg_catalog.btrim(coalesce(p_cycle, '')), '');
  v_row public.agent_billing%rowtype;
  v_monthly bigint;
  v_amount bigint;
  v_description text;
  v_invoice_id text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;
  if p_plan is null or p_plan not in ('starter', 'pro') then
    raise exception 'INVALID_PLAN' using errcode = '22023';
  end if;
  if v_cycle is not null and v_cycle not in ('monthly', 'annual') then
    raise exception 'INVALID_CYCLE' using errcode = '22023';
  end if;

  perform private.ensure_agent_services();

  select * into v_row
  from public.agent_billing b
  where b.agent_id = v_uid
  for update;

  v_cycle := coalesce(v_cycle, v_row.billing_cycle::text);
  if v_row.plan_id::text = p_plan and v_row.billing_cycle::text = v_cycle then
    return v_row;
  end if;

  update public.agent_billing
  set
    plan_id = p_plan::public.agent_plan,
    billing_cycle = v_cycle::public.billing_cycle
  where agent_id = v_uid
  returning * into v_row;

  v_monthly := case p_plan
    when 'pro' then 499
    else 0
  end;

  if v_monthly > 0 then
    v_amount := case when v_cycle = 'annual' then v_monthly * 10 else v_monthly end;
    v_description := pg_catalog.initcap(p_plan) || ' plan · '
      || case when v_cycle = 'annual' then 'Annual' else 'Monthly' end;
    v_invoice_id := 'INV-' || pg_catalog.to_char(v_today, 'YYYYMMDD') || '-'
      || pg_catalog.lpad(pg_catalog.nextval('public.agent_invoice_seq')::text, 4, '0');

    insert into public.agent_billing_invoices (
      agent_id, id, issued_at, description, amount, status, plan_id, billing_cycle
    )
    values (
      v_uid, v_invoice_id, v_today, v_description, v_amount, 'due',
      p_plan::public.agent_plan, v_cycle::public.billing_cycle
    );
  end if;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Boost packages
-- ---------------------------------------------------------------------------
create or replace function private.request_boost(p_listing_id text, p_package text)
returns public.agent_boost_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.manila_today();
  v_days integer;
  v_amount bigint;
  v_row public.agent_boost_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if not private.is_active_agent(v_uid) then
    raise exception 'AGENT_ACCESS_REQUIRED' using errcode = '42501';
  end if;

  v_days := case p_package
    when 'spotlight' then 7
    when 'featured' then 14
    when 'top' then 30
    else null
  end;
  v_amount := case p_package
    when 'spotlight' then 299
    when 'featured' then 549
    when 'top' then 990
    else null
  end;
  if v_days is null or v_amount is null then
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
    where b.listing_id = p_listing_id and b.status = 'active' and b.expires_at >= v_today
  ) then
    raise exception 'BOOST_ALREADY_ACTIVE' using errcode = 'P0001';
  end if;

  begin
    insert into public.agent_boost_requests (agent_id, listing_id, package_id, amount, status)
    values (v_uid, p_listing_id, p_package::public.boost_package, v_amount, 'pending_payment')
    returning * into v_row;
  exception when unique_violation then
    raise exception 'BOOST_REQUEST_OPEN' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

create or replace function private.review_boost_payment(p_request_id text, p_approve boolean)
returns public.agent_boost_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.manila_today();
  v_days integer;
  v_row public.agent_boost_requests%rowtype;
  v_listing public.listings%rowtype;
begin
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  if p_approve is null then
    raise exception 'INVALID_RESPONSE' using errcode = '22023';
  end if;

  select * into v_row
  from public.agent_boost_requests r
  where r.id = p_request_id
  for update;
  if not found then
    raise exception 'BOOST_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_row.status <> 'awaiting_verification' then
    raise exception 'INVALID_STATE' using errcode = 'P0001';
  end if;

  if p_approve then
    v_days := case v_row.package_id
      when 'spotlight' then 7
      when 'featured' then 14
      when 'top' then 30
      else null
    end;
    if v_days is null then
      raise exception 'INVALID_PACKAGE' using errcode = '22023';
    end if;

    select * into v_listing
    from public.listings l
    where l.id = v_row.listing_id and l.agent_id = v_row.agent_id and l.status = 'active';
    if not found then
      raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
    end if;

    update public.agent_boosts
    set status = 'ended'
    where listing_id = v_row.listing_id and status = 'active' and expires_at < v_today;

    if exists (
      select 1 from public.agent_boosts b
      where b.listing_id = v_row.listing_id and b.status = 'active'
    ) then
      raise exception 'BOOST_ALREADY_ACTIVE' using errcode = 'P0001';
    end if;

    begin
      insert into public.agent_boosts (
        agent_id, listing_id, package_id, started_at, expires_at, status
      )
      values (
        v_row.agent_id, v_row.listing_id, v_row.package_id,
        v_today, v_today + v_days, 'active'
      );
    exception when unique_violation then
      raise exception 'BOOST_ALREADY_ACTIVE' using errcode = 'P0001';
    end;

    update public.agent_boost_requests
    set status = 'approved', reviewed_by = v_uid, reviewed_at = pg_catalog.now()
    where id = p_request_id
    returning * into v_row;

    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.agent_id, 'system', 'Boost is live',
      'Your ' || v_row.package_id::text || ' boost for listing ' || v_row.listing_id || ' is now active.',
      '/agent/boosts'
    );
  else
    update public.agent_boost_requests
    set status = 'rejected', reviewed_by = v_uid, reviewed_at = pg_catalog.now()
    where id = p_request_id
    returning * into v_row;

    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_row.agent_id, 'system', 'Boost payment not verified',
      'We could not verify the payment for your boost request on listing ' || v_row.listing_id || '.',
      '/agent/boosts'
    );
  end if;

  return v_row;
end;
$$;

-- Privileges are unchanged from the applied migration, but re-assert them so
-- this staged script is self-contained when applied after later migrations.
revoke all on function private.change_billing_plan(text, text) from public, anon, authenticated;
revoke all on function private.request_boost(text, text) from public, anon, authenticated;
revoke all on function private.review_boost_payment(text, boolean) from public, anon, authenticated;

grant execute on function private.change_billing_plan(text, text) to authenticated;
grant execute on function private.request_boost(text, text) to authenticated;
grant execute on function private.review_boost_payment(text, boolean) to authenticated;

notify pgrst, 'reload schema';
