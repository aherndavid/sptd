-- SPTD: automatic plate and face blurring (v1.25.0).
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Run it AFTER deploying the sptd-blur function: from here on, spotters can't put photos in storage themselves.

-- One row per photo sent for blurring: for the daily limit, and so Review can point out photos where no plate was found.
create table if not exists public.sptd_photo_blurs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  path       text not null,
  plates     int,            -- how many plates were blurred (empty: the blur didn't finish)
  faces      int,
  created_at timestamptz not null default now()
);
create index if not exists sptd_photo_blurs_user_time on public.sptd_photo_blurs (user_id, created_at desc);
create index if not exists sptd_photo_blurs_path on public.sptd_photo_blurs (path);
alter table public.sptd_photo_blurs enable row level security;
revoke all on public.sptd_photo_blurs from anon, authenticated;
grant all on public.sptd_photo_blurs to service_role;
grant select on public.sptd_photo_blurs to authenticated;
drop policy if exists "admins read blurs" on public.sptd_photo_blurs;
create policy "admins read blurs" on public.sptd_photo_blurs
  for select to authenticated using (public.sptd_is_admin());

-- Only admins can upload to the bucket directly ("Blur more" in Review needs it).
-- Everyone else's photos go through the sptd-blur function, which saves only the blurred copy.
drop policy if exists "sptd upload own" on storage.objects;
drop policy if exists "sptd upload admin" on storage.objects;
create policy "sptd upload admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sptd-spots' and public.sptd_is_admin());
