-- SPTD: profile photos. Optional; the first letter of the spotter name shows when there isn't one.
-- Public bucket, one file per spotter: <user id>/avatar.jpg (square JPEG, made on the phone, max 1 MB).

alter table public.sptd_profiles add column if not exists avatar_url text;

grant insert (user_id, username, avatar_url) on public.sptd_profiles to authenticated;
grant update (username, avatar_url) on public.sptd_profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sptd-avatars', 'sptd-avatars', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "sptd avatar insert own" on storage.objects;
create policy "sptd avatar insert own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sptd-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "sptd avatar update own" on storage.objects;
create policy "sptd avatar update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'sptd-avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'sptd-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "sptd avatar delete own" on storage.objects;
create policy "sptd avatar delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sptd-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- upsert needs to read the existing file
drop policy if exists "sptd avatar read" on storage.objects;
create policy "sptd avatar read" on storage.objects
  for select using (bucket_id = 'sptd-avatars');
