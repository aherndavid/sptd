# SPTD to-do list

What needs doing, what we're waiting for, and what's next. Claude checks this at the start of each session and keeps it up to date.
Note: GitHub Pages publishes every file in this repo, so this list is public at sptd.uk/TODO.md. Never put keys, passwords or private details here.

Last updated: 24 Dec 2026 (v1.50.0 live, v1.51.0 waiting)

## David to do

- [ ] **v1.50.0, faster spotting (live 24 Dec, plate reading needs steps 1 and 2)**:
  1. Check the Plate Recognizer account can use Snapshot (plate reading) as well as Blur. Same token
  2. Supabase → Edge Functions → `sptd-plate`: paste in the new `supabase/functions/sptd-plate/index.ts` and deploy (needs `DVLA_API_KEY` and `PLATE_RECOGNIZER_TOKEN` in Secrets). Optional: `PLATE_MMC=1` if you pay for Plate Recognizer's make and model add-on, so the model fills in too
  3. Read the privacy page changes (sections 3, 4 and 5)
  4. Test on a real phone: take photos, plate fills in, save a few, close the app, come back, send
- [ ] **v1.51.0 Face ID unlock and v1.52.0 car check in Review (built, NOT live yet)**: say yes to pushing them. Then:
  - Face ID: on your phone, Me → Unlock with Face ID. Test by coming back after 30 minutes
  - Car check: get an API key at console.anthropic.com (API keys), add it in Supabase → Edge Functions → Secrets as `ANTHROPIC_API_KEY`, then deploy `sptd-identify` from `supabase/functions/sptd-identify/index.ts` (Verify JWT on). Each check costs a few pence
  - Build log, once live:
    - `npm run log -- "1.51.0" "Site" "Face ID (or fingerprint) unlock: after 30 minutes away SPTD locks instead of signing you out"`
    - `npm run log -- "1.52.0" "Spotting" "Spots can be sent without naming the car; they're named in Review before going live"`
    - `npm run log -- "1.52.0" "Review" "Check what car it is from the photos, then pick it from the list or use the name, before approving"`

- [ ] **Shop descriptions**: send the fabric details for each item from its Tapstitch page, for the full descriptions
- [ ] **Shop photos still to come**: a new hoodie back, and backs for the acid wash long sleeve tee
- [ ] **Make david@sptd.uk the only admin**: sign in to the site as david@sptd.uk first, then in the Supabase SQL editor paste and run `supabase/migrations/20261221f_sptd_one_admin.sql`. It should list david@sptd.uk only
  - Afterwards: `npm run log -- "1.26.1" "Admin" "david@sptd.uk is the only admin"`
- [ ] **Switch on the 3-hour delay on posts**: Supabase SQL editor, paste and run `supabase/migrations/20261221e_sptd_post_delay.sql`
- [ ] **Switch on the Events page** (v1.23.0): Supabase SQL editor, paste and run `supabase/migrations/20261221b_sptd_events.sql`. Until then the Events page says "Events are coming soon" and nobody can add one. After that, new events show at the top of Review (the pink tick in the header counts them too)
- [ ] **Before the shop opens**:
  - Check the draft delivery and returns page (`returns.html`), and say where returns should go. Then Claude takes off "Draft", links it from the shop and footer, and lets search engines find it
  - Make a Stripe Payment Link for each item and paste them into the Stripe tab of the merch spreadsheet. Steps in SETUP.md
  - Hear back from Tapstitch: is VAT or duty included, and could a customer be charged on delivery?
  - Order samples and check the print and sizes
  - Claude: add shop orders to the privacy policy (who gets names and addresses: Stripe and the clothing supplier, including outside the UK)
- [ ] **Switch on rarity points and the once-a-month name limit** (one file): Supabase SQL editor, paste and run `supabase/migrations/20261221_sptd_catchup.sql`. It replaces running `20261219b_sptd_rarity.sql` and `20261220_sptd_rename_limit.sql` separately (the rarity file on its own would now clash with the likes update). Until then, approving gives a flat 10 points, the rarity filter doesn't show, and names can be changed any time
- [ ] **Switch on the number plate lookup with your DVLA key** (v1.24.0). Steps in SETUP.md under "Number plate lookup":
  1. Supabase SQL editor: run `supabase/migrations/20261218d_sptd_plate_lookups.sql` (skip if already run)
  2. Supabase → Edge Functions → Secrets: add `DVLA_API_KEY` (and `DVLA_API_URL` for the test address if it's a test key)
  3. Supabase → Edge Functions: deploy `sptd-plate` from `supabase/functions/sptd-plate/index.ts` (Verify JWT on)
  4. Try a plate on your phone
- [ ] **Add the build log entries** for v1.4.0 and v1.5.0 (needs your Supabase login, so run it on your computer from the SPTD folder):
  - `npm run log -- "1.49.0" "Feed" "Car photos open in a rounded box, and close with the X or a tap on the photo"`
  - `npm run log -- "1.49.0" "Site" "The Lamborghini opening screen now shows on every visit unless you are signed in"`
  - `npm run log -- "1.48.1" "Site" "Sign-in box moved up so the bottom is not cut off on phones"`
  - `npm run log -- "1.48.1" "Site" "Browser and phone icons now show the slanted SPTD logo on black"`
  - `npm run log -- "1.48.0" "Site" "Smaller sign-in box so the car shows, with the spotting rules opening out of it"`
  - `npm run log -- "1.47.2" "Site" "Off-white boxes back behind the merch photos"`
  - `npm run log -- "1.47.1" "Site" "Back button on fact sheets"`
  - `npm run log -- "1.47.0" "Feed" "Car pages put the real spots first, with a small library photo, and fact sheets are now dark"`
  - `npm run log -- "1.46.0" "Site" "Shop photos have no background now: the clothes sit straight on the dark page"`
  - `npm run log -- "1.45.3" "Spotting" "Automatic photo blurring is working again"`
  - `npm run log -- "1.45.2" "Spotting" "Number plates get a plain blur instead of the blur company's logo"`
  - `npm run log -- "1.45.0" "Site" "Ladies shorts added to the shop, with a waist and hips size guide"`
  - `npm run log -- "1.44.1" "Site" "Price added for the ladies sports jacket"`
  - `npm run log -- "1.44.0" "Site" "Ladies sports jacket added to the shop"`
  - `npm run log -- "1.43.2" "Site" "Men's tee back photo now shows the sleeve logo"`
  - `npm run log -- "1.43.1" "Site" "Ladies sweatshirt photo now shows the sleeve logo, and a draft delivery and returns page is ready to check"`
  - `npm run log -- "1.42.4" "Site" "New photo for the men's sweatshirt, showing the crew neck and sleeve logo"`
  - `npm run log -- "1.42.3" "Site" "Acid wash sweater renamed to Men's Acid Wash Long Sleeve Tee"`
  - `npm run log -- "1.42.2" "Site" "Men's long sleeve tee now shows as black in the shop, not navy"`
  - `npm run log -- "1.42.1" "Site" "Event form date and time boxes fit on phones, and the version number no longer hides behind the header icons"`
  - `npm run log -- "1.42.0" "Site" "Ladies mineral wash hoodie added to the shop, and a sleeve photo for the ladies sweatshirt"`
  - `npm run log -- "1.41.0" "Site" "Men's acid wash sweater added to the shop"`
  - `npm run log -- "1.37.2" "Site" "Women's tee added to the shop"`
  - `npm run log -- "1.37.1" "Site" "Sticker pack taken out of the shop"`
  - `npm run log -- "1.37.0" "Site" "Real merch photos in the shop: zip hoodie, men's tee and beanie"`
  - `npm run log -- "1.36.1" "Spotting" "Sending a spot shows upload progress, waits longer for the blur, and says which part went wrong"`
  - `npm run log -- "1.36.0" "Feed" "Spots now show the car's stats from its fact sheet: headline facts in the feed, and power, speed, weight and more on the spot page"`
  - `npm run log -- "1.35.1" "Spotting" "If blurring a photo gets no answer, it stops after 45 seconds and lets you try again"`
  - `npm run log -- "1.35.0" "Site" "New spotted Lamborghini video and photo on the login page, portrait on phones and landscape on desktop"`
  - `npm run log -- "1.34.1" "Site" "Yellow Lamborghini video taken off the mobile login page"`
  - `npm run log -- "1.34.0" "Site" "New colours: black, greys and off-white, with only the logo in colour"`
  - `npm run log -- "1.33.1" "Site" "Updates now show properly straight away, instead of mixing with old saved styling"`
  - `npm run log -- "1.33.0" "Site" "Cleaner upright font across the site, with only the SPTD logo slanted"`
  - `npm run log -- "1.32.0" "Site" "Four more car wallpapers, and the wallpaper only changes when you press Select"`
  - `npm run log -- "1.31.3" "Site" "Both BMW M2s taken out of the wallpapers"`
  - `npm run log -- "1.26.0" "Spotting" "Location comes only from the phone, rounded to a square mile; type the car in if the plate is not found; report link on every spot"`
  - `npm run log -- "1.24.4" "Spotting" "Find the car by its plate first, then add and blur the photos"`
  - `npm run log -- "1.24.2" "Spotting" "Rules now say to blur every plate when a photo shows more than one car"`
  - `npm run log -- "1.24.1" "Spotting" "Blur boxes can be tilted to fit number plates at an angle"`
  - `npm run log -- "1.24.0" "Spotting" "Number plate lookup now uses the free DVLA service: type a plate and it finds the make, colour and year, then you pick the model"`
  - `npm run log -- "1.23.0" "Site" "New Events page: car meets, shows and cruises. Anyone signed in can add one free, and it goes live once David approves it"`
  - `npm run log -- "1.4.0" "Spotting" "Chunkier spot screen, slanted logo, drag-to-blur boxes and profile photos"`
  - `npm run log -- "1.5.0" "Spotting" "Type a number plate and the app finds the car"`
  - `npm run log -- "1.10.2" "Site" "Top bar no longer gets cut off after typing on the spot form"`
  - `npm run log -- "1.14.0" "Site" "Spotter names can be changed once a month"`
  - `npm run log -- "1.15.0" "Site" "New shop page: swipe through SPTD merch and buy with Stripe"`
  - `npm run log -- "1.19.0" "Legal" "Footer on every page: links, dpaul.studio, and the company, VAT and ICO details"`
  - `npm run log -- "1.18.0" "Car list" "Fact sheets now open inside SPTD, in the Instagram poster style, with a Save poster button"`
  - `npm run log -- "1.17.0" "Feed" "On a computer, filter the feed by rarity, make and area"`
  - `npm run log -- "1.16.0" "Site" "Proper desktop layout: menu across the top, spots in a grid, arrows to flick through photos. Phones unchanged"`
  - `npm run log -- "1.13.1" "Feed" "Swipe through a spot's photos right in the feed, no need to tap in first"`
  - `npm run log -- "1.11.0" "Points" "Rarer cars earn more points: 10 everyday, 25 special, 50 rare, 100 hypercar, plus 10 for the first spot in an area"`
- [ ] **Test profile photos** on your phone (the SQL was run on 18 Dec)
- [ ] **Re-send the two screenshots** of the screens you wanted restyled. They never arrived on 18 Dec, so only the Spot a car screen got the chunkier text and boxes.

## Waiting for

- Nothing right now

## Ideas / later

- **New cars in the Collection**: run `node sync-catalogue.mjs ../carbonography/gallery/cars.json` (or with no path, from the live site) and commit `catalogue.json` and `facts/`, so new cars get fact sheets too
- **Desktop, next steps**: a map of spots, keyboard arrows on a spot's photos; filter counts could narrow as you pick (they count all spots for now)
- Rarity points, later: tune the tiers by how often each car actually gets spotted in the app
- **Spotter levels**: Bronze, Silver, Gold, Platinum, then Legend at the top, climbing the more you spot and share. A badge on your profile
- Short video clips (say 10 seconds max) once people are using it; full phone videos are too big
- Wallpaper: save it to the spotter's account so it follows them to other devices (it's per phone for now)
- Restyle the car and spot detail pages to match (Feed, Top and Me done in v1.6.0)
- Blur plates in profile photos too (only spot photos go through the automatic blur)
- Cars that people type in themselves have no collection image or fact sheet, so maybe add them to the collection once approved
- Bold icons (`ph-bold`, e.g. on the Share button) don't show because only the regular and fill icon styles are loaded

## Done

- **v1.37.3** (22 Dec 2026, needs the function redeployed): `sptd-blur` takes in the whole photo before replying, so its errors reach the page instead of hanging it. File size was not the cause of the stuck blur
- **v1.49.0** (23 Dec 2026): the Lamborghini opening screen shows on every visit for anyone not signed in, not just the first. Links straight to a spot or page still open it. An opened car photo sits in a rounded box nearly the width of the phone, and closes with an X or a tap on the photo
- **v1.48.1** (23 Dec 2026): sign-in box moved up, and the page now fits the visible screen on phones so the bottom isn't cut off. Browser tab and home screen icons are the slanted SPTD logo on black
- **v1.48.0** (22 Dec 2026): smaller sign-in box at the bottom of the opening screen, so more of the car shows. The spotting rules open out of it when tapped, and the cookie question moves to the top of that screen
- **v1.47.2** (22 Dec 2026): off-white tiles back behind the merch photos, and the wallpaper back on the shop page. The see-through `cut-*.webp` copies are kept in `Assets/merch/`, unused
- **v1.47.1** (22 Dec 2026): Back button on fact sheets. It stays in view as you scroll on a phone
- **v1.47.0** (22 Dec 2026): on a car's page, spotters' photos come first and big, and the library photo is a small thumbnail by the name (still big if nobody has spotted it). Fact sheets and their posters are dark, with the logo's orange
- **v1.46.0** (22 Dec 2026): merch photos cut out, no off-white tile. The wallpaper is off on the shop page so it doesn't show through
- **v1.45.3** (22 Dec 2026): photo blurring working again, confirmed by David with a real photo. The cause was a missing `PLATE_RECOGNIZER_TOKEN` secret. Temporary upload check page removed
- **v1.45.2** (22 Dec 2026): number plates get a plain blur, not Plate Recognizer's PL8REC logo
- **v1.45.1** (22 Dec 2026): back photo added for the ladies sweatshirt
- **v1.45.0** (22 Dec 2026): ladies shorts added to the shop at £30, with front and back photos and a size guide for waist and hips
- **v1.44.1** (22 Dec 2026): ladies sports jacket priced at £45
- **v1.44.0** (22 Dec 2026): ladies sports jacket added to the shop with front and back photos and a size guide. No price until David confirms it
- **v1.43.2** (22 Dec 2026): men's tee back photo replaced with one showing the sleeve logo
- **v1.43.1** (22 Dec 2026): ladies sweatshirt leads with the photo showing the sleeve logo (old photo removed). Draft delivery and returns page at `returns.html`, not linked from anywhere yet
- **v1.43.0** (22 Dec 2026): shop shows prices, sizes, a fit note and a size guide (inches or centimetres) for each item, and the 3 week delivery time for the made to order clothes. Still "Coming soon" until the Stripe links are in
- **v1.42.5** (22 Dec 2026): back photo added for the men's sweatshirt
- **v1.42.4** (22 Dec 2026): men's sweatshirt photo and description now match the real one (crew neck, SPTD on the sleeve)
- **v1.42.3** (22 Dec 2026): acid wash sweater renamed Men's Acid Wash Long Sleeve Tee, as it's a T-shirt
- **v1.42.2** (22 Dec 2026): men's long sleeve tee is black, not navy: photos recoloured and description changed
- **v1.42.1** (22 Dec 2026): on phones, the event form's date and time boxes stay inside the form (iPhones were stretching them), one per line; version number sits under the logo so the header icons don't cover it
- **v1.42.0** (22 Dec 2026): ladies mineral wash hoodie added to the shop (front and back), and a flat photo showing the sleeve logo on the ladies sweatshirt
- **v1.41.0** (22 Dec 2026): men's acid wash sweater added to the shop; rows are three across on desktop
- **v1.40.0** (22 Dec 2026): men's tee back in the shop with its new front photo (SPTD on the sleeve) and a back photo; rows are four across on big screens
- **v1.39.0** (22 Dec 2026): shop split into rows: Men's (zip hoodie, sweatshirt, long sleeve tee), Ladies (sweatshirt, tee) and For everyone (beanie). Set by `group` in `MERCH`
- **v1.38.0** (22 Dec 2026): sweatshirts (men's and women's) and navy long sleeve tee added to the shop, back photo added to the women's tee. Lamborghini-print photos removed by David, so the hoodie shows its front only and the men's short sleeve tee is hidden until its new front arrives. Three to a row on desktop
- **v1.37.2** (22 Dec 2026): women's tee added to the shop, back to four in a row on desktop
- **v1.37.1** (22 Dec 2026): sticker pack taken out of the shop; three items to a row on desktop
- **v1.37.0** (22 Dec 2026): real merch photos in the shop: zip hoodie (front and back), men's tee and beanie, on off-white tiles. Placeholder prices taken off. The site uses the square `.webp` copies in `Assets/merch/`, made from David's originals beside them
- **v1.36.3** (22 Dec 2026): photos are sent at about 1 MB and up to 1,800 px (were up to 2.9 MB and 2,000 px), to see if that stops the blur getting stuck
- **v1.36.2** (22 Dec 2026, needs David to run the SQL and redeploy the function): every step of the blur function has a time limit and is timed in the logs, a blur that stalls is tried once more, and the edge functions get access to all SPTD tables
- **v1.36.1** (22 Dec 2026): sending a spot shows upload progress, allows 75 seconds for the blur (was 45 for upload and blur together), and the error says whether the upload or the blur failed
- **v1.36.0** (22 Dec 2026): spots show the car's stats from its fact sheet: three headline facts on the feed card, and a stats panel with a link to the full sheet on the spot page. Cars typed in by hand have no fact sheet, so they show none
- **v1.35.1** (22 Dec 2026): blurring a photo stops after 45 seconds with a clear message, and keeps the photos, instead of saying "Blurring" forever
- **v1.35.0** (22 Dec 2026): sign-in screen shows the spotted Lamborghini: the video plays once, then the photo for a minute, then the video again (portrait on phones, landscape on desktop). The site uses the small silent copies (`Assets/spotted-lambo-*-web.mp4` and `.webp`), made from David's originals beside them. All spotted Ferrari photos removed, and the link preview is now the Lamborghini (`Assets/sptd-share.jpg`)
- **v1.34.1** (22 Dec 2026): yellow Lamborghini video removed from the mobile sign-in screen, which now just shows the photo
- **v1.34.0** (21 Dec 2026): colours changed to black, greys and off-white. Only the TD in the logo keeps its colour; errors stay red. David is trying it out. To go back, the old colours are noted in tailwind.config.js and the v1.33.1 commit
- **v1.33.1** (21 Dec 2026): browsers now fetch the new styles with every version, so an update can't show with old styling
- **v1.33.0** (21 Dec 2026): font changed from slanted Kanit to upright Barlow and Barlow Condensed, which looks more professional. Only the logo is slanted now
- **v1.32.0** (21 Dec 2026): four more wallpapers (F40, 911 Carrera RS, Corvette ZR1, Abarth 695), eleven in all. The arrows only look through them now; "Select this one" sets the wallpaper
- **v1.31.3** (21 Dec 2026): both BMW M2s taken out of the wallpapers, leaving seven
- **v1.31.1** (21 Dec 2026): Bugatti Chiron taken out of the wallpapers, leaving nine
- **v1.31.0** (21 Dec 2026): new font, Kanit, on every page. Headings, menus and buttons are slanted to match the logo. The wallpaper picker shows one at a time with left and right arrows, and keeps your own photo when you try the cars. On desktop, the Me page panels let a little of the wallpaper through; the number boxes and buttons stay solid
- **v1.30.0** (21 Dec 2026): ten new ready-made wallpapers from David replace the old six, in high resolution (`Assets/wallpapers/`)
- **v1.29.0** (21 Dec 2026): the Me page has a proper desktop layout: profile, points and menu on the left, spots and wallpaper on the right. Wallpapers are sharper: your own photo is saved at the screen's full size (was 900 px wide), and the ready-made cars show the whole photo on desktop instead of a stretched close-up. Mobile layout is unchanged
- **v1.28.0** (21 Dec 2026): on desktop, the Rules and Events pages use bigger text and the same width as the feed, and each Shop description fits on one line so the Coming soon buttons line up. Mobile is unchanged
- **v1.27.0** (21 Dec 2026, live): number plates and faces blurred automatically on the server when a spot is sent, using Plate Recognizer. Only the blurred copy is saved, and nothing is sent if the blur fails. Review marks photos where no plate was found
- **v1.26.0** (21 Dec 2026): the area comes only from the spotter's device, rounded to about a square mile (admins can still type it, for older photos). If a plate isn't found, the make and model boxes open. "Report this spot" under every spot emails support@sptd.uk.
- **v1.24.4** (21 Dec 2026): Spot a car asks for the car first (number plate or search), then the photos, so you can type the plate before you blur it. (1.24.3 is the blur bonus, on its own branch)
- **v1.24.2** (21 Dec 2026): rules page says to blur every plate when there is more than one car in the photo
- **v1.24.1** (21 Dec 2026): blur boxes can be tilted to fit a plate at an angle: drag the round button on the box's top left corner. Works when spotting and in Review. Blur right at the edge of a photo is now as strong as everywhere else
- **v1.24.0** (21 Dec 2026): number plate lookup switched to the free DVLA Vehicle Enquiry Service (key arrived 21 Dec). Gives make, colour and year; the app lists that make's cars so the spotter picks the model, or fills in the make if it's not in the list. UK Vehicle Data still works as a fallback if its key is ever added
- **v1.23.0** (21 Dec 2026): Events page (`#events`): upcoming meets, shows, cruises and track days grouped by month, with map and Add to calendar links. "Got an event coming up? Add it free" form for signed-in spotters (at most 5 waiting each). Events wait in Review for approval; admins can take a live one down. Links in the desktop menu, a calendar button in the phone header, the footer and the Me page
- **v1.22.0** (20 Dec 2026): Google Analytics (G-ERRJY16GZQ) on every page, through `analytics.js`. It only loads after a visitor taps Accept on the cookie banner (UK law). Cookie and privacy policies updated, with a "change your analytics choice" link on the cookie page
- **v1.21.1** (19 Dec 2026): desktop footer always sits at the bottom of the screen on short pages (same place on every page), and after the content on long ones
- **v1.21.0** (19 Dec 2026): desktop: bigger top menu and Sign in button, feed title and Everyone/Following on one row, slimmer footer, so the feed fits a 1280×800 screen or larger without scrolling (while there are only a few spots). Phones: sign-in video plays once, fades to the spotted Ferrari, and plays again a minute later
- **v1.20.0** (19 Dec 2026): desktop feed filter panel: bigger text, rarity colours as bigger rounded squares, and it never scrolls (Make and Area show as many as fit, the rest go in More…)
- **v1.19.5** (19 Dec 2026): sign-in video shrunk from 9 MB to about 0.6 MB (silent, 540×960): `Assets/sptd-lambo.webm`, with `sptd-lambo.mp4` for phones that can't play WebM. The original `sptd lambo.webm` is kept on David's computer but no longer published
- **v1.19.4** (19 Dec 2026): on computers the sign-in screen shows the spotted Ferrari side view (`Assets/sptd-ferrari-desktop.jpg`, from `2.png`) with the SPTD logo see-through across the car
- **v1.19.3** (19 Dec 2026): sign-in video plays on phones only; computers show a still frame (`Assets/sptd-lambo-still.jpg`) and never download the video
- **v1.19.2** (19 Dec 2026): the sign-in screen plays the SPTD Lambo video (`Assets/sptd lambo.webm`, muted, on a loop) in place of the scrolling logo and the Ferrari photo
- **v1.19.1** (19 Dec 2026): new SPTD logo image (white SP, orange TD, `Assets/sptd-logo.webp`) in the top bar, footer, sign-in screen scroller and the Terms, Privacy and Cookies pages
- **v1.19.0** (19 Dec 2026): footer at the bottom of every page: Rules, Shop, Terms, Privacy, Cookies, support email, "A dPaul site" link to dpaul.studio, and the small print (CitiIT Limited trading as SPTD, company no. 15811174, VAT no. GB 473 5892 49, ICO ZC267323, registered office)
- **v1.18.0** (19 Dec 2026): fact sheets open inside SPTD (`#facts/<car>`) instead of on Carbonography. A poster in the Instagram post style (cream, black lettering, orange lines, the car cut out with its shadow, three key facts) with SPTD and sptd.uk in place of the Carbonography logo, then the whole fact sheet in the same look: intro, paint and interior, value today and new, every spec section. Save poster downloads it as a picture. Fact data is copied into `facts/` by `sync-catalogue.mjs`; the car photos and cut-outs still load from the Collection's site
- **v1.17.0** (19 Dec 2026): desktop feed filters down the left: rarity, make and area, each with how many spots it has. Click to filter, click again to switch off, filters combine, "Clear all" resets. Top 12 makes and areas shown, the rest in a "More" dropdown. Rarity only shows once the rarity SQL has been run. Phones unchanged
- **v1.16.0** (19 Dec 2026): desktop layout from laptop size up (phones unchanged). Menu across the top with a Spot a car button instead of the bottom bar; feed in a grid (2 across, 3 on big screens); shop 4 across; reading pages (rules, Me, Top, spot form) in a centred column; arrow buttons on hover to step through photos, since you can't swipe with a mouse; latest-spot pop-up sits bottom right
- **v1.15.0** (19 Dec 2026): shop page (`#shop`, bag button top right and on Me). Hoodie, tee, cap and stickers on a plain background; swipe left and right through each item's photos; Buy opens Stripe checkout. Shows "Coming soon" until the Stripe links are added
- **v1.14.0** (18 Dec 2026): spotter names can be changed once a month. Picking your first name is free; after a change, the button on Me shows the date of the next allowed change, and you're asked to confirm before changing. Database: `20261220_sptd_rename_limit.sql` (needs running)
- **v1.13.1** (18 Dec 2026): photos on a feed card now swipe left and right straight away, no need to open the spot first; the counter shows which photo you're on (e.g. 2/3), and a tap still opens the spot
- **v1.13.0** (18 Dec 2026): likes. Heart on every spot (Feed and spot page); one like per spotter per spot, not your own; each like gives the spotter 1 point on the leaderboard, taken back if unliked or the spot is taken down. Database: `20261219c_sptd_likes.sql` (already run)
- **v1.12.0** (18 Dec 2026): signed out automatically after 30 minutes without use; SPTD logo scrolls right to left on a loop on the sign-in screen
- **v1.11.0** (18 Dec 2026): rarity points. 10 everyday, 25 special, 50 rare, 100 hypercar, plus 50 for the first ever spot and 10 for the first in that area. The tier is picked when approving (suggested from the make, remembered per car) and shows as a badge on spots. Rules and FAQs updated. Database: `20261219b_sptd_rarity.sql` (needs running)
- **v1.10.2** (18 Dec 2026): the top bar (logo and buttons) no longer gets cut off. The page was left pushed up after the phone keyboard closed; it now snaps back, and the bar leaves room for the notch
- **v1.10.1** (18 Dec 2026): wallpaper cars show the whole front corner (nose to front wheel), with a blurred copy of the photo filling above and below
- **v1.10.0** (18 Dec 2026): wallpapers zoom in on the front corner of each car so they fit a portrait phone; your own photo opens a framer (pinch and drag to frame the front corner)
- **v1.9.0** (18 Dec 2026): follow other spotters (spotter pages at #u/name, Follow buttons, Following tab on the Feed, find spotters on Top); Latest spot pop-up once for each new approved spot. Database: `20261219_sptd_follows.sql` (already run)
- **v1.8.0** (18 Dec 2026): FAQs (10 questions) at the bottom of the Rules page; Me button now says Rules and FAQs
- **v1.7.1** (18 Dec 2026): Me page buttons (Admin panel, Spotting rules, Change spotter name, Log out) in the chunky font, icons removed
- **v1.7.0** (18 Dec 2026): wallpaper behind the whole app in orange monotone. Pick from 6 collection cars or your own photo (Me page; saved on the phone)
- **v1.6.0** (18 Dec 2026): Feed, Top and Me restyled to match Spot a car: big chunky headings, thicker boxes, bigger text
- **v1.5.3** (18 Dec 2026): bigger bottom menu icons and labels, bigger camera button
- **v1.5.2** (18 Dec 2026): small browser-tab icons now just the car in the lens, no lettering (it turned to mush that small)
- **v1.5.1** (18 Dec 2026): favicons and home-screen icon linked up; app named SPTD with a black theme
- **v1.5.0** (18 Dec 2026): number plate lookup with UK Vehicle Data. Plate never saved, limit of 20 a day per spotter
- **v1.4.0** (18 Dec 2026): chunkier Spot a car screen, slanted SPTD logo, drag-to-blur boxes, profile photos
