-- SPTD: david@sptd.uk is the only admin.
-- Sign in to the site as david@sptd.uk once BEFORE running this: the others are only removed if that account has signed in.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
insert into public.sptd_admins (email) values ('david@sptd.uk') on conflict do nothing;

delete from public.sptd_admins
where email <> 'david@sptd.uk'
  and exists (select 1 from auth.users where lower(email) = 'david@sptd.uk' and last_sign_in_at is not null);

select email as admins from public.sptd_admins;   -- should show david@sptd.uk only
