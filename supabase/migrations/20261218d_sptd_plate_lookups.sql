-- SPTD: plate lookup counter (for the daily limit; each lookup costs money).
-- The plate itself is never stored. Only the sptd-plate edge function (service role) touches this table.
create table if not exists public.sptd_plate_lookups (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  looked_at timestamptz not null default now()
);
create index if not exists sptd_plate_lookups_user_time on public.sptd_plate_lookups (user_id, looked_at desc);
alter table public.sptd_plate_lookups enable row level security;
revoke all on public.sptd_plate_lookups from anon, authenticated;
grant all on public.sptd_plate_lookups to service_role;
