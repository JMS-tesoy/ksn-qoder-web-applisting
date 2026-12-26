-- Anonymous visitors have no USAGE on schema private, so the SECURITY INVOKER
-- wrapper added in 20261224102000 could not run for signed-out submissions.
-- Make only the public submit wrapper SECURITY DEFINER so anon can call it;
-- table access stays locked down and validation remains in the private RPC.

create or replace function public.submit_seller_request(
  p_name text,
  p_phone text,
  p_city text,
  p_land_type text,
  p_area text,
  p_notes text
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.submit_seller_request(
    p_name, p_phone, p_city, p_land_type, p_area, p_notes
  );
$$;

revoke all on function public.submit_seller_request(text, text, text, text, text, text) from public;
grant execute on function public.submit_seller_request(text, text, text, text, text, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
