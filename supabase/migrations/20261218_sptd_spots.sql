-- SPTD (Spotted): spots, spotter profiles, points and photo storage.
-- Same Supabase project as Carbonography (ucnqhcxsomfelpgmruhb).
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

-- ---------------------------------------------------------------------------
-- Admins (who can review spots). Change the emails here, then re-run.
-- ---------------------------------------------------------------------------
create table if not exists public.sptd_admins (
  email text primary key
);
alter table public.sptd_admins enable row level security;
insert into public.sptd_admins (email) values
  ('david@carbonography.co.uk'),
  ('davidpaulahern@gmail.com')
on conflict do nothing;

create or replace function public.sptd_is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.sptd_admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.sptd_is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Points rules. Change the numbers here, then re-run.
-- ---------------------------------------------------------------------------
create or replace function public.sptd_points_per_spot() returns int language sql immutable as $$ select 10 $$;
create or replace function public.sptd_first_spot_bonus() returns int language sql immutable as $$ select 50 $$;

-- ---------------------------------------------------------------------------
-- Spotter profiles: username and points. Everyone can see them (leaderboard).
-- Spotters can set their own username; only the database changes points.
-- ---------------------------------------------------------------------------
create table if not exists public.sptd_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  username   text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  points     int not null default 0,
  spots      int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.sptd_profiles enable row level security;

drop policy if exists "profiles readable by all" on public.sptd_profiles;
create policy "profiles readable by all" on public.sptd_profiles
  for select using (true);

drop policy if exists "own profile insert" on public.sptd_profiles;
create policy "own profile insert" on public.sptd_profiles
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "own profile update" on public.sptd_profiles;
create policy "own profile update" on public.sptd_profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke insert, update on public.sptd_profiles from anon, authenticated;
grant select on public.sptd_profiles to anon, authenticated;
grant insert (user_id, username) on public.sptd_profiles to authenticated;
grant update (username) on public.sptd_profiles to authenticated;

-- One key per car: the Collection slug, or "x-make-model" for cars not in
-- the list yet (e.g. "x-gordon-murray-t-50").
create or replace function public.sptd_car_key(slug text, make text, model text)
returns text language sql immutable as $$
  select case when coalesce(slug, '') <> '' then slug
         else 'x-' || trim(both '-' from regexp_replace(lower(coalesce(make, '') || '-' || coalesce(model, '')), '[^a-z0-9]+', '-', 'g'))
         end
$$;

-- ---------------------------------------------------------------------------
-- Spots. Location is only ever the centre of a ~1 mile square, never the
-- exact spot: the phone rounds it before anything is sent.
-- ---------------------------------------------------------------------------
create table if not exists public.sptd_spots (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  car_slug       text,                 -- Collection slug, if the car is in the list
  make           text not null check (length(make) between 1 and 60),
  model          text not null check (length(model) between 1 and 80),
  car_key        text generated always as (public.sptd_car_key(car_slug, make, model)) stored,
  area           text not null check (length(area) between 2 and 80),  -- e.g. "Kensington, London"
  cell           text,                 -- centre of the ~1 mile square, "51.4985,-0.1931"
  photos         text[] not null check (cardinality(photos) between 1 and 4),
  caption        text check (length(caption) <= 280),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  decline_reason text,
  first_spot     boolean not null default false,
  points_awarded int not null default 0,
  notified_at    timestamptz,
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);
create index if not exists sptd_spots_status_idx on public.sptd_spots (status, created_at desc);
create index if not exists sptd_spots_car_idx    on public.sptd_spots (car_key, status);
create index if not exists sptd_spots_user_idx   on public.sptd_spots (user_id, created_at desc);

alter table public.sptd_spots enable row level security;

drop policy if exists "approved spots readable by all" on public.sptd_spots;
create policy "approved spots readable by all" on public.sptd_spots
  for select using (status = 'approved' or user_id = auth.uid() or public.sptd_is_admin());

drop policy if exists "spotters add their own" on public.sptd_spots;
create policy "spotters add their own" on public.sptd_spots
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

drop policy if exists "admins review" on public.sptd_spots;
create policy "admins review" on public.sptd_spots
  for update to authenticated using (public.sptd_is_admin()) with check (public.sptd_is_admin());

drop policy if exists "delete own pending or admin" on public.sptd_spots;
create policy "delete own pending or admin" on public.sptd_spots
  for delete to authenticated using ((user_id = auth.uid() and status = 'pending') or public.sptd_is_admin());

revoke insert, update on public.sptd_spots from anon, authenticated;
grant select, delete on public.sptd_spots to authenticated;
grant select on public.sptd_spots to anon;
grant insert (id, user_id, car_slug, make, model, area, cell, photos, caption) on public.sptd_spots to authenticated;
grant update (car_slug, make, model, area, status, decline_reason, reviewed_at) on public.sptd_spots to authenticated; -- RLS limits this to admins

-- Same car again: a spotter can't post the same car twice within 24 hours,
-- or in the same ~1 mile square within 7 days. (Other spotters can.)
create or replace function public.sptd_check_duplicate()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if exists (
    select 1 from public.sptd_spots s
    where s.user_id = new.user_id
      and s.car_key = public.sptd_car_key(new.car_slug, new.make, new.model)
      and s.status in ('pending', 'approved')
      and s.id <> new.id
      and (s.created_at > now() - interval '24 hours'
           or (s.cell = new.cell and s.created_at > now() - interval '7 days'))
  ) then
    raise exception 'SPTD_DUPLICATE: You''ve already posted this car recently. Spot it somewhere else another day.';
  end if;
  return new;
end;
$$;
drop trigger if exists sptd_spots_duplicate on public.sptd_spots;
create trigger sptd_spots_duplicate before insert on public.sptd_spots
  for each row execute function public.sptd_check_duplicate();

-- Points: approved = 10, plus the bonus if it's the first approved spot of
-- that car ever. Taking an approval back takes the points back.
create or replace function public.sptd_award_points()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  pts int;
  is_first boolean;
begin
  if new.status = 'approved' and old.status <> 'approved' then
    is_first := not exists (
      select 1 from public.sptd_spots s
      where s.car_key = public.sptd_car_key(new.car_slug, new.make, new.model)
        and s.status = 'approved' and s.id <> new.id
    );
    pts := public.sptd_points_per_spot() + case when is_first then public.sptd_first_spot_bonus() else 0 end;
    new.first_spot := is_first;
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

-- Public feed: approved spots with the spotter's username.
create or replace view public.sptd_feed with (security_invoker = on) as
  select s.id, s.car_slug, s.car_key, s.make, s.model, s.area, s.photos, s.caption,
         s.first_spot, s.points_awarded, s.created_at, s.reviewed_at, s.user_id,
         p.username
  from public.sptd_spots s
  left join public.sptd_profiles p on p.user_id = s.user_id
  where s.status = 'approved';
grant select on public.sptd_feed to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Photo storage: private bucket. Paths are <user id>/<spot id>/<n>.jpg.
-- Anyone can view photos of approved spots; pending ones only the spotter
-- and admins. Admins can overwrite a photo (to blur more).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sptd-spots', 'sptd-spots', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- If you ever re-run this file, run 20261221c_sptd_auto_blur.sql again after it: this rule lets spotters upload unblurred photos.
drop policy if exists "sptd upload own" on storage.objects;
create policy "sptd upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sptd-spots' and ((storage.foldername(name))[1] = auth.uid()::text or public.sptd_is_admin()));

drop policy if exists "sptd view" on storage.objects;
create policy "sptd view" on storage.objects
  for select using (
    bucket_id = 'sptd-spots' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.sptd_is_admin()
      or exists (select 1 from public.sptd_spots s where s.status = 'approved' and storage.objects.name = any (s.photos))
    )
  );

drop policy if exists "sptd admin update" on storage.objects;
create policy "sptd admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'sptd-spots' and public.sptd_is_admin())
  with check (bucket_id = 'sptd-spots' and public.sptd_is_admin());

drop policy if exists "sptd delete own or admin" on storage.objects;
create policy "sptd delete own or admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sptd-spots' and ((storage.foldername(name))[1] = auth.uid()::text or public.sptd_is_admin()));
