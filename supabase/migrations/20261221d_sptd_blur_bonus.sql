-- SPTD: 5 bonus points when the spotter covered every number plate before sending (v1.24.3).
-- The admin ticks it when approving. It's per spot, not per blur box, so extra boxes earn nothing.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Works with or without the rarity update: it adds to whatever sptd_award_points has just given.

create or replace function public.sptd_blur_bonus() returns int language sql immutable as $$ select 5 $$;

alter table public.sptd_spots add column if not exists plates_covered boolean not null default false;
grant update (plates_covered) on public.sptd_spots to authenticated; -- RLS limits this to admins

create or replace function public.sptd_award_blur_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status <> 'approved' and new.plates_covered then
    new.points_awarded := new.points_awarded + public.sptd_blur_bonus();   -- so a take down takes it back too
    update public.sptd_profiles set points = points + public.sptd_blur_bonus() where user_id = new.user_id;
  end if;
  return new;
end $$;

-- Triggers run in name order, so this one comes straight after sptd_spots_points.
drop trigger if exists sptd_spots_points_blur on public.sptd_spots;
create trigger sptd_spots_points_blur before update of status on public.sptd_spots
  for each row execute function public.sptd_award_blur_bonus();
