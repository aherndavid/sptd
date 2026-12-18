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
