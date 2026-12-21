-- SPTD v1.23.0 (21 Dec 2026): Events page (#events). Car meets, shows, cruises and track days.
-- Anyone signed in can add an event for free. It waits for an admin to check it, then shows on the Events page.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.

create table if not exists public.sptd_events (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (length(title) between 3 and 80),
  kind          text not null default 'meet' check (kind in ('meet', 'show', 'cruise', 'track', 'other')),
  event_date    date not null,
  start_time    time,
  end_date      date check (end_date is null or end_date >= event_date),
  venue         text not null check (length(venue) between 2 and 120),
  town          text not null check (length(town) between 2 and 60),
  details       text check (length(details) <= 1000),
  link          text check (link is null or (length(link) <= 300 and link ~* '^https?://')),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  decline_reason text check (length(decline_reason) <= 300),
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz
);
create index if not exists sptd_events_upcoming on public.sptd_events (status, event_date);
alter table public.sptd_events enable row level security;

-- Live events are public; you also see your own (so you can see it's waiting); admins see everything
drop policy if exists "events readable" on public.sptd_events;
create policy "events readable" on public.sptd_events
  for select using (status = 'approved' or user_id = auth.uid() or public.sptd_is_admin());

-- Signed-in spotters add events, always as waiting
drop policy if exists "add own event" on public.sptd_events;
create policy "add own event" on public.sptd_events
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

-- Only admins approve, turn down or edit
drop policy if exists "admins update events" on public.sptd_events;
create policy "admins update events" on public.sptd_events
  for update to authenticated using (public.sptd_is_admin()) with check (public.sptd_is_admin());

-- Admins remove any event; spotters can remove their own while it's still waiting
drop policy if exists "remove event" on public.sptd_events;
create policy "remove event" on public.sptd_events
  for delete to authenticated using (public.sptd_is_admin() or (user_id = auth.uid() and status = 'pending'));

revoke all on public.sptd_events from public, anon, authenticated;
grant select on public.sptd_events to anon, authenticated;
grant insert (title, kind, event_date, start_time, end_date, venue, town, details, link) on public.sptd_events to authenticated;
grant update, delete on public.sptd_events to authenticated;
grant all on public.sptd_events to service_role;

-- New events: not in the past, not more than a year ahead, and at most 5 waiting per spotter (stops spam)
create or replace function public.sptd_events_check()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.event_date < (now() at time zone 'Europe/London')::date then
    raise exception 'That date has already gone';
  end if;
  if new.event_date > (now() at time zone 'Europe/London')::date + 366 then
    raise exception 'Events can be added up to a year ahead';
  end if;
  if not public.sptd_is_admin() and (select count(*) from public.sptd_events where user_id = new.user_id and status = 'pending') >= 5 then
    raise exception 'You already have 5 events waiting to be checked';
  end if;
  return new;
end;
$$;
drop trigger if exists sptd_events_check on public.sptd_events;
create trigger sptd_events_check before insert on public.sptd_events
  for each row execute function public.sptd_events_check();
