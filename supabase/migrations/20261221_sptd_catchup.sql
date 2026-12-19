-- SPTD (Spotted): catch-up, 19 Dec 2026. Switches on rarity points (v1.11.0) and the once-a-month
-- name change (v1.14.0) in one go, and keeps the likes column on the feed (v1.13.0).
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

-- ===== Rarity points =====
-- SPTD (Spotted): rarity points (v1.11.0).
-- The rarer the car, the more points. Plus a small bonus for the first spot of
-- that car in a ~1 mile square, kept small so nobody farms quiet areas.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
--
--   Everyday  10   (anything not listed below)
--   Special   25   (Porsche, Maserati, Lotus, Bentley, BMW M, AMG ...)
--   Rare      50   (Ferrari, Lamborghini, McLaren, Rolls-Royce, Aston Martin ...)
--   Hypercar 100   (Bugatti, Koenigsegg, Pagani, LaFerrari, P1, 918 ...)
--   + 50 for the first ever spot of that car on SPTD (as before)
--   + 10 for the first spot of that car in that ~1 mile square (if it isn't the first ever)
--
-- The admin picks the tier when approving (the app suggests one). The choice is
-- remembered for that car, so the next spot of it gets the same suggestion.

-- ---------------------------------------------------------------------------
-- Points rules. Change the numbers here, then re-run.
-- ---------------------------------------------------------------------------
create or replace function public.sptd_tier_points(tier text) returns int language sql immutable as $$
  select case tier when 'hypercar' then 100 when 'rare' then 50 when 'special' then 25 else 10 end
$$;
create or replace function public.sptd_local_first_bonus() returns int language sql immutable as $$ select 10 $$;

-- Starting tier by make (used when the car has no tier of its own yet).
create or replace function public.sptd_make_tier(make text) returns text language sql immutable as $$
  select case
    when lower(coalesce(make, '')) in ('bugatti', 'koenigsegg', 'pagani', 'rimac', 'gordon murray', 'gordon murray automotive', 'hennessey', 'ssc')
      then 'hypercar'
    when lower(coalesce(make, '')) in ('ferrari', 'lamborghini', 'mclaren', 'rolls-royce', 'rolls royce', 'aston martin', 'maybach', 'spyker', 'noble', 'ariel', 'de tomaso', 'lucid')
      then 'rare'
    when lower(coalesce(make, '')) in ('porsche', 'maserati', 'lotus', 'bentley', 'alpina', 'morgan', 'tvr', 'caterham', 'alfa romeo', 'polestar', 'genesis')
      then 'special'
    else 'everyday'
  end
$$;

-- ---------------------------------------------------------------------------
-- Tiers for particular cars (overrides the make). Readable by all, admins edit.
-- ---------------------------------------------------------------------------
create table if not exists public.sptd_car_tiers (
  car_key    text primary key,
  tier       text not null check (tier in ('everyday', 'special', 'rare', 'hypercar')),
  updated_at timestamptz not null default now()
);
alter table public.sptd_car_tiers enable row level security;
drop policy if exists "car tiers readable by all" on public.sptd_car_tiers;
create policy "car tiers readable by all" on public.sptd_car_tiers for select using (true);
drop policy if exists "admins edit car tiers" on public.sptd_car_tiers;
create policy "admins edit car tiers" on public.sptd_car_tiers
  for all to authenticated using (public.sptd_is_admin()) with check (public.sptd_is_admin());
grant select on public.sptd_car_tiers to anon, authenticated;
grant insert, update, delete on public.sptd_car_tiers to authenticated;

-- A few famous ones to start with (cars not in the Collection use "x-make-model").
insert into public.sptd_car_tiers (car_key, tier) values
  ('x-ferrari-laferrari', 'hypercar'), ('x-ferrari-sf90-stradale', 'hypercar'), ('x-ferrari-enzo', 'hypercar'),
  ('x-ferrari-f40', 'hypercar'), ('x-ferrari-f50', 'hypercar'), ('x-ferrari-daytona-sp3', 'hypercar'),
  ('x-mclaren-p1', 'hypercar'), ('x-mclaren-senna', 'hypercar'), ('x-mclaren-f1', 'hypercar'), ('x-mclaren-speedtail', 'hypercar'),
  ('x-porsche-918-spyder', 'hypercar'), ('x-porsche-carrera-gt', 'hypercar'),
  ('x-lamborghini-revuelto', 'hypercar'), ('x-lamborghini-sian', 'hypercar'), ('x-lamborghini-countach-lpi-800-4', 'hypercar'),
  ('x-aston-martin-valkyrie', 'hypercar'), ('x-aston-martin-one-77', 'hypercar'),
  ('x-mercedes-amg-one', 'hypercar'), ('x-ford-gt', 'rare'),
  ('x-porsche-911-gt3-rs', 'rare'), ('x-porsche-911-gt2-rs', 'rare'), ('x-porsche-911-s-t', 'rare')
on conflict (car_key) do nothing;

create or replace function public.sptd_suggest_tier(p_car_key text, p_make text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select tier from public.sptd_car_tiers where car_key = p_car_key), public.sptd_make_tier(p_make))
$$;
grant execute on function public.sptd_suggest_tier(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- New columns on spots
-- ---------------------------------------------------------------------------
alter table public.sptd_spots add column if not exists rarity text check (rarity in ('everyday', 'special', 'rare', 'hypercar'));
alter table public.sptd_spots add column if not exists local_first boolean not null default false;
grant update (rarity) on public.sptd_spots to authenticated; -- RLS limits this to admins

-- ---------------------------------------------------------------------------
-- Points trigger (replaces the flat 10 points)
-- ---------------------------------------------------------------------------
create or replace function public.sptd_award_points()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  pts int;
  is_first boolean;
  is_local_first boolean;
  key text;
  picked boolean;
begin
  if new.status = 'approved' and old.status <> 'approved' then
    key := public.sptd_car_key(new.car_slug, new.make, new.model);
    picked := new.rarity is not null;
    new.rarity := coalesce(new.rarity, public.sptd_suggest_tier(key, new.make));
    -- The admin's pick is remembered for this car
    if picked and public.sptd_is_admin() then
      insert into public.sptd_car_tiers (car_key, tier) values (key, new.rarity)
        on conflict (car_key) do update set tier = excluded.tier, updated_at = now();
    end if;
    is_first := not exists (
      select 1 from public.sptd_spots s
      where s.car_key = key and s.status = 'approved' and s.id <> new.id
    );
    is_local_first := not is_first and new.cell is not null and not exists (
      select 1 from public.sptd_spots s
      where s.car_key = key and s.cell = new.cell and s.status = 'approved' and s.id <> new.id
    );
    pts := public.sptd_tier_points(new.rarity)
         + case when is_first then public.sptd_first_spot_bonus() else 0 end
         + case when is_local_first then public.sptd_local_first_bonus() else 0 end;
    new.first_spot := is_first;
    new.local_first := is_local_first;
    new.points_awarded := pts;
    new.reviewed_at := coalesce(new.reviewed_at, now());
    insert into public.sptd_profiles (user_id, points, spots) values (new.user_id, pts, 1)
      on conflict (user_id) do update set points = sptd_profiles.points + pts, spots = sptd_profiles.spots + 1;
  elsif old.status = 'approved' and new.status <> 'approved' then
    update public.sptd_profiles
      set points = greatest(0, points - old.points_awarded), spots = greatest(0, spots - 1)
      where user_id = old.user_id;
    new.points_awarded := 0;
    new.first_spot := false;
    new.local_first := false;
  end if;
  if new.status <> old.status and new.status <> 'pending' then
    new.reviewed_at := coalesce(new.reviewed_at, now());
  end if;
  return new;
end;
$$;
drop trigger if exists sptd_spots_points on public.sptd_spots;
create trigger sptd_spots_points before update of status on public.sptd_spots
  for each row execute function public.sptd_award_points();

-- Public feed: same as before, with the rarity added on the end.
alter table public.sptd_spots add column if not exists likes int not null default 0;   -- from the likes update, in case
create or replace view public.sptd_feed with (security_invoker = on) as
  select s.id, s.car_slug, s.car_key, s.make, s.model, s.area, s.photos, s.caption,
         s.first_spot, s.points_awarded, s.created_at, s.reviewed_at, s.user_id,
         p.username, s.rarity, s.local_first, s.likes
  from public.sptd_spots s
  left join public.sptd_profiles p on p.user_id = s.user_id
  where s.status = 'approved';
grant select on public.sptd_feed to anon, authenticated;


-- ===== Once-a-month name change =====
-- SPTD (Spotted): spotter names can be changed once a month (v1.14.0).
-- Picking your first name doesn't count. After that, a change is allowed if the last one was 30 or more days ago.
-- The app shows the date of the next allowed change; this check makes sure it holds even outside the app.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

alter table public.sptd_profiles add column if not exists username_changed_at timestamptz;

create or replace function public.sptd_rename_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.username is distinct from old.username then
    if old.username is not null then
      if old.username_changed_at is not null and old.username_changed_at > now() - interval '30 days' then
        raise exception 'sptd_rename_too_soon' using errcode = 'P0001',
          hint = to_char(old.username_changed_at + interval '30 days', 'YYYY-MM-DD"T"HH24:MI:SSOF');
      end if;
      new.username_changed_at := now();
    end if;
  else
    new.username_changed_at := old.username_changed_at;   -- nobody can reset the clock by hand
  end if;
  return new;
end $$;

drop trigger if exists sptd_rename_limit on public.sptd_profiles;
create trigger sptd_rename_limit before update on public.sptd_profiles
  for each row execute function public.sptd_rename_limit();
