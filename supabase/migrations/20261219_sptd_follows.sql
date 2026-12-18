-- SPTD v1.9.0 (18 Dec 2026): following other spotters, like Instagram. No requests: tap Follow on someone's spotter page.
-- Who follows whom is public (follower and following counts on spotter pages). You can only add or remove your own follows.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

create table if not exists public.sptd_follows (
  follower   uuid not null references auth.users (id) on delete cascade,
  followee   uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists sptd_follows_followee_idx on public.sptd_follows (followee);
alter table public.sptd_follows enable row level security;

drop policy if exists "follows readable by all" on public.sptd_follows;
create policy "follows readable by all" on public.sptd_follows
  for select using (true);

drop policy if exists "follow as yourself" on public.sptd_follows;
create policy "follow as yourself" on public.sptd_follows
  for insert to authenticated with check (follower = auth.uid());

drop policy if exists "unfollow as yourself" on public.sptd_follows;
create policy "unfollow as yourself" on public.sptd_follows
  for delete to authenticated using (follower = auth.uid());

revoke all on public.sptd_follows from public, anon, authenticated;
grant select on public.sptd_follows to anon, authenticated;
grant insert (follower, followee), delete on public.sptd_follows to authenticated;
grant all on public.sptd_follows to service_role;
