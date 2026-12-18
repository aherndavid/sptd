-- SPTD (Spotted): likes (v1.13.0).
-- Signed-in spotters can like other people's live spots, once per spot.
-- Each like gives the spot's spotter 1 point (on the Top leaderboard); unliking takes it back.
-- If a spot is taken down, its like points go with it, and come back if it's approved again.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

-- Points per like. Change the number here, then re-run (spots already liked keep what they gave).
create or replace function public.sptd_like_points() returns int language sql immutable as $$ select 1 $$;

alter table public.sptd_spots add column if not exists likes int not null default 0;

create table if not exists public.sptd_likes (
  user_id    uuid not null references auth.users (id) on delete cascade,
  spot_id    uuid not null references public.sptd_spots (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, spot_id)
);
create index if not exists sptd_likes_spot on public.sptd_likes (spot_id);

-- Only live spots, and never your own
create or replace function public.sptd_can_like(p_spot uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sptd_spots s where s.id = p_spot and s.status = 'approved' and s.user_id <> auth.uid())
$$;
grant execute on function public.sptd_can_like(uuid) to authenticated;

alter table public.sptd_likes enable row level security;
drop policy if exists "likes readable by all" on public.sptd_likes;
create policy "likes readable by all" on public.sptd_likes for select using (true);
drop policy if exists "like other people's spots" on public.sptd_likes;
create policy "like other people's spots" on public.sptd_likes for insert to authenticated
  with check (user_id = auth.uid() and public.sptd_can_like(spot_id));
drop policy if exists "unlike your own likes" on public.sptd_likes;
create policy "unlike your own likes" on public.sptd_likes for delete to authenticated using (user_id = auth.uid());
grant select on public.sptd_likes to anon, authenticated;
grant insert (user_id, spot_id), delete on public.sptd_likes to authenticated;

-- A like or unlike: count it on the spot, and give or take the spotter's point while the spot is live
create or replace function public.sptd_like_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sid uuid; d int; owner uuid; st text;
begin
  if tg_op = 'INSERT' then sid := new.spot_id; d := 1; else sid := old.spot_id; d := -1; end if;
  update public.sptd_spots set likes = greatest(0, likes + d) where id = sid returning user_id, status into owner, st;
  if found and st = 'approved' then
    update public.sptd_profiles set points = greatest(0, points + d * public.sptd_like_points()) where user_id = owner;
  end if;
  return null;
end;
$$;
drop trigger if exists sptd_likes_count on public.sptd_likes;
create trigger sptd_likes_count after insert or delete on public.sptd_likes
  for each row execute function public.sptd_like_changed();

-- Taken down or approved again: the spot's like points go or come back with it
create or replace function public.sptd_like_points_on_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.likes > 0 and new.status = 'approved' and old.status <> 'approved' then
    update public.sptd_profiles set points = points + new.likes * public.sptd_like_points() where user_id = new.user_id;
  elsif old.likes > 0 and old.status = 'approved' and new.status <> 'approved' then
    update public.sptd_profiles set points = greatest(0, points - old.likes * public.sptd_like_points()) where user_id = old.user_id;
  end if;
  return null;
end;
$$;
drop trigger if exists sptd_spots_like_points on public.sptd_spots;
create trigger sptd_spots_like_points after update of status on public.sptd_spots
  for each row execute function public.sptd_like_points_on_status();

-- Public feed: same as before, with the like count on the end.
create or replace view public.sptd_feed with (security_invoker = on) as
  select s.id, s.car_slug, s.car_key, s.make, s.model, s.area, s.photos, s.caption,
         s.first_spot, s.points_awarded, s.created_at, s.reviewed_at, s.user_id,
         p.username, s.rarity, s.local_first, s.likes
  from public.sptd_spots s
  left join public.sptd_profiles p on p.user_id = s.user_id
  where s.status = 'approved';
grant select on public.sptd_feed to anon, authenticated;
