-- SPTD: approved spots stay hidden from the public until 3 hours after they were sent,
-- so a post never shows where a car (or the spotter) is right now.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Admins see everything, and spotters see their own, without the wait. The feed and the photos follow this rule too.

create or replace function public.sptd_post_delay() returns interval language sql immutable as $$ select interval '3 hours' $$;

drop policy if exists "approved spots readable by all" on public.sptd_spots;
create policy "approved spots readable by all" on public.sptd_spots
  for select using (
    (status = 'approved' and created_at <= now() - public.sptd_post_delay())
    or user_id = auth.uid() or public.sptd_is_admin()
  );
