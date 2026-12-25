-- SPTD: top three dream cars on each spotter's page. Collection slugs, in order, three at most.
-- Safe to run more than once. Until it's run, the dream cars section stays hidden on the site.
alter table public.sptd_profiles add column if not exists dream_cars text[] not null default '{}';
alter table public.sptd_profiles drop constraint if exists sptd_dream_cars_ok;
alter table public.sptd_profiles add constraint sptd_dream_cars_ok
  check (cardinality(dream_cars) <= 3 and array_position(dream_cars, null) is null and length(dream_cars::text) <= 400);
grant update (dream_cars) on public.sptd_profiles to authenticated;
