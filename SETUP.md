# SPTD (Spotted): setup

**v1.2.0 (18 Dec 2026).** People spot a car, blur the plate, pick the car, say roughly where, and send it. You approve it on the site and it goes live. Same Supabase project as Carbonography (`ucnqhcxsomfelpgmruhb`), and the same email-code sign-in.

## What's on the site

- **Feed** (`/#feed`): approved spots, newest first. Anyone can look; no sign-in needed.
- **Spot** (camera button): which car, photos (up to 4), roughly where, a rule tick, **Send for approval**. Sign-in needed.
- **Car page** (`/#car/<slug>`): the Collection picture, a **Fact sheet** link to carbonography.co.uk, and every spot of that car. This is the link for Instagram posts.
- **Spot page** (`/#s/<id>`): one spot, all its photos, Share.
- **Top**: leaderboard. **Rules**: the spotting rules. **Me**: spotter name, points, my spots with their status.
- **Review** (pink badge in the header, admins only): pending spots, oldest first.
- **Admin panel** (`/#admin`, the sliders button in the header or **Admin panel** under Me, admins only): counts (waiting, live, turned down, spotters), a link to Review, **Live spots** with **Take down** (hides it and takes its points back), and the **Build log**.
- **Version**: shown beside the SPTD logo (and on the sign-in screen). Change `SITE.version` in index.html on every update.
- **Terms, Privacy, Cookies**: terms.html, privacy.html, cookies.html, linked from the sign-in screen, Rules and Me. SPTD only stores what it needs to sign you in, so there's no cookie banner. If analytics are ever added, add a banner first.

## Privacy built in

- **Plates and faces**: blurred automatically when a spot is sent (`sptd-blur` function), and only the blurred copy is saved. If the blur fails, the spot isn't sent. Spotters can tap a photo to blur anything else, and tilt the box with its top left button. In Review, a photo where no plate was found has a yellow **No plate found: check** label; tap it to **Blur more**, which overwrites the stored photo.
- **Location**: "Use my location" snaps the phone's position to the middle of a ~1 mile square *on the phone*, then looks up the area name ("Mayfair, London"). The exact position is never sent or stored. Spotters can't type the area; only admins can (for older photos).
- **Photo data**: every photo is redrawn on the phone before upload, which strips hidden EXIF data, including GPS.
- **Storage**: photos are private. Anyone can see photos of approved spots; pending ones only the spotter and admins.

## Points

- **10** per approved spot, **+50** if it's the first approved spot of that car ever. Turning down a spot that was approved takes its points back.
- Change the numbers: `sptd_points_per_spot()` and `sptd_first_spot_bonus()` at the top of the SQL file, then re-run it. Also change the wording on the Top and Rules pages in index.html.
- **Same car again**: a spotter can't post the same car within 24 hours anywhere, or in the same ~1 mile square within 7 days. Other spotters can. Change the intervals in `sptd_check_duplicate()`.

## 1. Database (2 minutes)

Supabase → **SQL Editor** → New query → paste all of `supabase/migrations/20261218_sptd_spots.sql` → **Run**. Safe to run again.

Creates `sptd_profiles`, `sptd_spots`, the `sptd_feed` view, the private `sptd-spots` bucket and all the security rules. The only admin is david@sptd.uk (`sptd_admins` table at the top of the file).

## 1b. Admin and build log (v1.2.0)

Supabase → **SQL Editor** → paste all of `supabase/migrations/20261218b_sptd_admin.sql` → **Run**. Safe to run again. It adds **david@sptd.uk** as an admin (the mailbox must exist to receive the sign-in code) and creates the private build log table `sptd_changelog`. Only admins can read or add to it.

Add log entries from the **Build log** box in the admin panel, or from this Mac:

```
npm run log -- "1.2.0" "Admin" "Admin panel with build log" "Optional details"
```

The entries live in Supabase only, never in the repo (GitHub Pages publishes every file).

## 2. Alert emails (optional, recommended)

Supabase → Edge Functions → **Deploy a new function** → **Via editor** → name `sptd-notify` → paste the code from `supabase/functions/sptd-notify/index.ts` → deploy. Leave **Verify JWT on**.

Or: `npx supabase functions deploy sptd-notify --project-ref ucnqhcxsomfelpgmruhb`

It uses the secrets Carbonography already has (`RESEND_API_KEY`, `NOTIFY_EMAIL`). Each new spot emails you the photos, car, area and a **Review it** button. Without it, check the pink badge on the site.

## 3. Sign-in redirect

Supabase → Authentication → **URL Configuration** → Redirect URLs → add `https://www.sptd.uk/**` (and `http://localhost:8001/**` for testing). Probably done already, since sign-in worked before.

## 4. Test

1. Open the site, sign in, go to **Me** and pick a spotter name.
2. Camera button → pick a car → add a photo → **Use my location** → tick the box → **Send for approval**.
3. The pink badge shows 1 (and the alert email arrives). Tap it → **Approve**.
4. The spot is on the Feed; your points show in the header (60 if it's the first of that car).

## Approving

- **Approve**: points awarded, and it's live straight away, or 3 hours after it was sent once `20261221e_sptd_post_delay.sql` has been run (change the time in `sptd_post_delay()`). Admins and the spotter see it without the wait.
- **Turn down**: asks for a reason, which the spotter sees under **Me**.
- **Blur more**: tap any photo first (people standing near the car, a plate they missed).
- **Not in the list yet** (e.g. a T.50): approve it as it is, and its page lives at `/#car/x-gordon-murray-t-50`. Once you add the car to the Collection and refresh the list (below), type it in that spot's **Link to a Collection car** box, or run:
  ```sql
  update public.sptd_spots set car_slug = '<collection slug>' where car_key = 'x-gordon-murray-t-50';
  ```

## The car list

`catalogue.json` is a small copy of the Collection (cars, bikes, race cars). After adding cars to Carbonography:

```
node sync-catalogue.mjs
git add catalogue.json && git commit -m "Car list: sync with Collection" && git push
```

Pictures and fact sheets load straight from carbonography.co.uk/gallery/.

## Instagram posts

Car page link: `https://www.sptd.uk/#car/<slug>` (the slug is the Collection one, as in carbonography.co.uk/gallery/<slug>/). Spot link: the **Share** button on the spot.

## Not built yet

- **Link previews**: WhatsApp/Instagram show the general SPTD picture for every link, because `#` links are one page. Per-car preview pages (like the Collection's share images) are the next step.
- Notifications to spotters when a spot is approved.
- A London-only leaderboard.
- Takedown requests go to support@sptd.uk (set up that mailbox, or change the address on the Rules page, terms.html and privacy.html).
- Deleting an account on request: Supabase → Authentication → Users → delete the user (their profile and spots go with it), then delete their folder (named with their user id) in Storage → sptd-spots.

## Styles

Tailwind. After changing classes in index.html: `npm install` once, then `npm run build`.

## Number plate lookup (v1.24.0, DVLA)

Spotters type a plate and the app finds the car. Uses the free DVLA Vehicle Enquiry Service. DVLA gives the make, colour and year but not the model, so the app shows that make's cars from the list and the spotter picks the model. The plate is never saved or shown.

1. Supabase → SQL Editor → run `supabase/migrations/20261218d_sptd_plate_lookups.sql` (the daily-limit counter). Skip if already run.
2. Supabase → Edge Functions → Secrets → add `DVLA_API_KEY` = the key from DVLA's email. Never put it in this repo or in index.html.
   - If DVLA sent a **test (UAT) key**, also add `DVLA_API_URL` = `https://uat.driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles`. Test keys only return made-up test cars. Delete this secret once you have the live key.
   - Optional: `PLATE_DAILY_LIMIT` (default 20 lookups per spotter per day).
3. Supabase → Edge Functions → `sptd-plate` (or Deploy a new function → Via editor → name `sptd-plate`) → paste `supabase/functions/sptd-plate/index.ts` → deploy. Leave Verify JWT on.
4. On your phone: Spot a car → type a real plate → Find. It should say e.g. "It's a red Porsche from 2019" and list Porsches.

Until it's set up, the plate box just says "Plate lookup isn't set up yet" and the list search works as before.

UK Vehicle Data (paid, gives the model too) is still supported: add `UKVD_API_KEY` instead. It's only used when there's no `DVLA_API_KEY`.

## Automatic blurring (v1.27.0, Plate Recognizer)

Do these in one sitting, in this order. Between steps 4 and 5 nobody can send a spot from the old version of the site.

1. Sign up at platerecognizer.com, turn on **Blur**, and copy the API token. The free plan covers 2,500 photos a month. In the account settings, turn off storing images.
2. Supabase → Edge Functions → Secrets → add `PLATE_RECOGNIZER_TOKEN` = the token. Never put it in this repo or in index.html.
   - Optional: `BLUR_DAILY_LIMIT` (default 40 photos per spotter per day).
3. Supabase → Edge Functions → Deploy a new function → Via editor → name `sptd-blur` → paste `supabase/functions/sptd-blur/index.ts` → deploy. Leave Verify JWT on.
4. Supabase → SQL Editor → run `supabase/migrations/20261221c_sptd_auto_blur.sql`. This also stops spotters uploading photos without the blur.
5. Merge the `auto-blur-live` branch into `main`, and wait for the site to show v1.27.0.
6. On your phone: send a spot with a clear plate. In Review the plate should be blurred.

If you ever re-run `20261218_sptd_spots.sql`, run step 4 again straight after, because the old file lets unblurred uploads back in.

To change provider, rewrite the `blurPhoto` function in `supabase/functions/sptd-blur/index.ts`. Nothing else needs to change, apart from the name in privacy.html.

Profile photos don't go through the blur.

## Shop (Stripe Payment Links)

The shop page (`#shop`) needs no server: each item's Buy button opens a Stripe Payment Link.

1. Stripe dashboard → Payment Links → New. Add the item as a product: one-off price in GBP, including VAT (UK delivery is in the price)
2. Options: collect billing and shipping addresses, United Kingdom only. For clothes, add a custom field "Size" (dropdown). Leave "adjust quantity" off, as one size field can't cover two items
3. Copy each link (https://buy.stripe.com/...) into `link` for that item in `MERCH` in index.html
4. Photos: square WebPs on off-white (`#EFEBE3`) in `Assets/merch/`, listed in that item's `images` (first one shows first; swipe for the rest)

Payment links are public by design, so they're safe to commit. Never commit the Stripe secret key.
