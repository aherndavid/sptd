-- SPTD: smaller copies of spot photos, so the feed and grids load quickly (v1.55.0).
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Each photo 1.jpg now has 1.m.jpg (feed size) and 1.s.jpg (thumbnail) beside it, made by sptd-blur from the blurred photo.
-- This lets anyone see the small copies of a live spot's photos, the same as the full photos.
-- Until it's run, the page quietly loads the full photos instead.

drop policy if exists "sptd view" on storage.objects;
create policy "sptd view" on storage.objects
  for select using (
    bucket_id = 'sptd-spots' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.sptd_is_admin()
      or exists (select 1 from public.sptd_spots s where s.status = 'approved'
                 and regexp_replace(storage.objects.name, '\.(m|s)\.jpg$', '.jpg') = any (s.photos))
    )
  );
