-- SPTD v1.2.0 (18 Dec 2026): david@sptd.uk as an admin, and the private build log shown in the admin panel (#admin).
-- Run after 20261218_sptd_spots.sql. Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- THE LOG ENTRIES ARE NOT IN THIS FILE: GitHub Pages publishes everything in this repo. Add them with
--   npm run log -- "<version>" "<area>" "<what changed>" "<details, optional>"
-- or from the Build log box in the admin panel.

-- Admins: add david@sptd.uk (david@carbonography.co.uk and davidpaulahern@gmail.com stay)
insert into public.sptd_admins (email) values ('david@sptd.uk') on conflict do nothing;

-- The build log: every change to SPTD with its version and date. Only admins can read or add to it.
create table if not exists public.sptd_changelog (
  id bigint generated always as identity primary key,
  version text not null check (length(version) between 1 and 30),   -- '1.2.0', or the date where there was no version
  released_on date not null default (now() at time zone 'Europe/London')::date,
  area text not null check (length(area) between 1 and 40),
  summary text not null check (length(summary) between 1 and 300),
  details text check (length(details) <= 4000),
  commit text,
  created_at timestamptz not null default now(),
  unique (version, summary)
);
create index if not exists sptd_changelog_newest on public.sptd_changelog (released_on desc, id desc);
alter table public.sptd_changelog enable row level security;

drop policy if exists "admins read the log" on public.sptd_changelog;
create policy "admins read the log" on public.sptd_changelog
  for select to authenticated using (public.sptd_is_admin());

drop policy if exists "admins add to the log" on public.sptd_changelog;
create policy "admins add to the log" on public.sptd_changelog
  for insert to authenticated with check (public.sptd_is_admin());

drop policy if exists "admins remove from the log" on public.sptd_changelog;
create policy "admins remove from the log" on public.sptd_changelog
  for delete to authenticated using (public.sptd_is_admin());

revoke all on public.sptd_changelog from public, anon, authenticated;
grant select, delete on public.sptd_changelog to authenticated;
grant insert (version, released_on, area, summary, details) on public.sptd_changelog to authenticated;
grant all on public.sptd_changelog to service_role;
