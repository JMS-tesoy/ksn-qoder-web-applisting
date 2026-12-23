-- Cross-client live refresh: publish shared tables through Supabase Realtime.
-- Replica identity full lets RLS-filtered UPDATE/DELETE events carry the
-- columns policies need.
-- Rollback: alter publication supabase_realtime drop table ...; reset replica
-- identity to default for the affected tables.

do $$
declare
  v_table text;
begin
  if not exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach v_table in array array[
    'listings', 'inquiry_messages', 'notifications', 'offers', 'reservations'
  ] loop
    if not exists (
      select 1
      from pg_catalog.pg_publication_tables pt
      where pt.pubname = 'supabase_realtime'
        and pt.schemaname = 'public'
        and pt.tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;

alter table public.listings replica identity full;
alter table public.inquiry_messages replica identity full;
alter table public.notifications replica identity full;
alter table public.offers replica identity full;
alter table public.reservations replica identity full;
