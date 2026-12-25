-- SPTD: car check counter (for the daily limit; each check of a spotter's photos costs money).
-- Nothing about the photos or the answer is stored. Only the sptd-identify edge function (service role) touches this table.
create table if not exists public.sptd_car_checks (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  checked_at timestamptz not null default now()
);
create index if not exists sptd_car_checks_user_time on public.sptd_car_checks (user_id, checked_at desc);
alter table public.sptd_car_checks enable row level security;
revoke all on public.sptd_car_checks from anon, authenticated;
grant all on public.sptd_car_checks to service_role;
