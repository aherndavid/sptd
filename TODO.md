# SPTD to-do list

What needs doing, what we're waiting for, and what's next. Claude checks this at the start of each session and keeps it up to date.
Note: GitHub Pages publishes every file in this repo, so this list is public at sptd.uk/TODO.md. Never put keys, passwords or private details here.

Last updated: 18 Dec 2026 (v1.5.2)

## David to do

- [ ] **Switch on the number plate lookup** (built and live in v1.5.0, but it does nothing until this is done). Full steps in SETUP.md:
  1. Sign up at ukvehicledata.co.uk, top up, copy the API key (a paid key, because the trial key isn't allowed on a public site)
  2. Supabase SQL editor: run `supabase/migrations/20261218d_sptd_plate_lookups.sql`
  3. Supabase → Edge Functions → Secrets: add `UKVD_API_KEY`
  4. Supabase → Edge Functions: deploy `sptd-plate` from `supabase/functions/sptd-plate/index.ts` (Verify JWT on)
- [ ] **Add the build log entries** for v1.4.0 and v1.5.0 (needs your Supabase login, so run it on your computer from the SPTD folder):
  - `npm run log -- "1.4.0" "Spotting" "Chunkier spot screen, slanted logo, drag-to-blur boxes and profile photos"`
  - `npm run log -- "1.5.0" "Spotting" "Type a number plate and the app finds the car"`
- [ ] **Test profile photos** on your phone (the SQL was run on 18 Dec)
- [ ] **Re-send the two screenshots** of the screens you wanted restyled. They never arrived on 18 Dec, so only the Spot a car screen got the chunkier text and boxes.

## Waiting for

- **DVLA Vehicle Enquiry Service API key**: requested 18 Dec 2026, along with a test environment. It's free but only gives make, colour and year, not the model, so it can't replace UK Vehicle Data. When it arrives, it could be used to double-check colour or year.

## Ideas / later

- Restyle the other screens (feed, profile, car pages) to match the chunkier Spot a car screen
- Automatic number plate detection in photos (would need a plate-recognition model; for now the blur box starts where plates usually are)
- Cars that people type in themselves have no collection image or fact sheet, so maybe add them to the collection once approved
- Bold icons (`ph-bold`, e.g. on the Share button) don't show because only the regular and fill icon styles are loaded

## Done

- **v1.5.2** (18 Dec 2026): small browser-tab icons now just the car in the lens, no lettering (it turned to mush that small)
- **v1.5.1** (18 Dec 2026): favicons and home-screen icon linked up; app named SPTD with a black theme
- **v1.5.0** (18 Dec 2026): number plate lookup with UK Vehicle Data. Plate never saved, limit of 20 a day per spotter
- **v1.4.0** (18 Dec 2026): chunkier Spot a car screen, slanted SPTD logo, drag-to-blur boxes, profile photos
