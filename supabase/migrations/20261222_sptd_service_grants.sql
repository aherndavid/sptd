-- SPTD: let the edge functions (service role) use every SPTD table.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Fixes "permission denied for table sptd_plate_lookups". Spotters' own access doesn't change: service_role is only used on the server.
do $$
declare t record;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname like 'sptd\_%' and c.relkind in ('r', 'v', 'p')
  loop
    execute format('grant all on public.%I to service_role', t.relname);
  end loop;
end $$;

-- Should list every table with "true" beside it.
select c.relname as table_name, has_table_privilege('service_role', c.oid, 'select, insert, update') as functions_can_use_it
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname like 'sptd\_%' and c.relkind = 'r'
order by 1;
