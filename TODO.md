# SPTD to-do list

What needs doing, what we're waiting for, and what's next. Claude checks this at the start of each session and keeps it up to date.
Note: GitHub Pages publishes every file in this repo, so this list is public at sptd.uk/TODO.md. Never put keys, passwords or private details here.

Last updated: 25 Dec 2026 (v1.61.2 live)

## David to do

- [ ] **Check v1.55.0 on your phone**: the feed should load faster; open a spot, tap a photo, swipe, close it with the X
- [ ] **v1.50.0, faster spotting (live 24 Dec, plate reading needs steps 1 and 2)**:
  1. Check the Plate Recognizer account can use Snapshot (plate reading) as well as Blur. Same token
  2. Supabase → Edge Functions → `sptd-plate`: paste in the new `supabase/functions/sptd-plate/index.ts` and deploy (needs `DVLA_API_KEY` and `PLATE_RECOGNIZER_TOKEN` in Secrets). Optional: `PLATE_MMC=1` if you pay for Plate Recognizer's make and model add-on, so the model fills in too
  3. Read the privacy page changes (sections 3, 4 and 5)
  4. Test on a real phone: take photos, plate fills in, save a few, close the app, come back, send
- [ ] **Test editing a live spot (v1.54.0)**: open a live spot → Edit this spot (admin), then try changing the car and adding blur
- [ ] **v1.53.0, car check for every spotter (page live 25 Dec, needs steps 1 and 2)**:
  1. Supabase SQL editor: paste and run `supabase/migrations/20261225_sptd_car_checks.sql` (the daily limit: 30 checks per spotter)
  2. Supabase → Edge Functions → `sptd-identify`: paste in the new `supabase/functions/sptd-identify/index.ts` and deploy
  3. Once live: `npm run log -- "1.53.0" "Spotting" "Not sure what car it is? SPTD checks it from your photos, and an admin double-checks before it goes live"`

## Waiting for

- **Beanie**: stays on "Coming soon" until the supplier replies about cost and terms

## Shop
- [ ] **Photo**: men's tee front, if the supplier has a normal (not flat) one without the old car design
- [ ] **Place a real test order** and check it arrives, the print and the size
- [ ] **When an order comes in**: Check Stripe daily (and turn on email alerts for payments). Place it with the supplier the same day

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

- **v1.61.2** (25 Dec 2026): acid wash tee has a back photo and a sharper front, and the ladies sweatshirt has a sharper back
- **v1.61.1** (25 Dec 2026): new, sharper front and back photos for the men's sweatshirt
- **v1.61.0** (25 Dec 2026): the Face ID lock screen now looks like SPTD, with the logo and David's Lamborghini photo behind it
- **v1.60.0** (25 Dec 2026): clothes are on sale. Buy buttons on all ten items go to Stripe. Delivery and returns page is live and linked from the shop and footer, and the privacy page covers shop orders. Beanie still "Coming soon". Ladies sweatshirt leads with its normal photo, with the flat arm-logo photos after it
- **v1.59.0** (25 Dec 2026): on a computer every feed card is the same size (a wide box): portrait photos are enlarged to fill it, mixes show side by side. 2 cards a row on most laptops, 3 on big screens
- **v1.58.0** (25 Dec 2026): feed on a computer uses more of the screen (up to 1800px) and fits as many columns as there's room for: 3 on most laptops, 4 from about 1600px wide, so two wide cards sit side by side
- **v1.57.0** (25 Dec 2026): feed on a computer shapes each card to its photos: portrait cards a touch wider, landscape cards twice as wide at the same height, and a mix of both shows every photo side by side with portraits at the ends. Phones unchanged
- **v1.56.1** (25 Dec 2026): privacy page Face ID paragraph read and approved by David, with one wording fix (passkeys can sync to your other devices)
- **v1.56.0** (25 Dec 2026): Face ID (or fingerprint) signs spotters in with no email code once they've turned it on under Me, using Supabase's passkeys. Also unlocks the 30 minute lock. Privacy page updated. Passkeys switched on in Supabase (ID `sptd.uk`) and tested by David on his phone: works
- **v1.55.1** (25 Dec 2026): small copies switched on: database rule run, `sptd-blur` deployed, and the 21 older photos given copies. `npm run small-photos` now asks for the key instead of needing it typed into the command
- **v1.55.0** (25 Dec 2026): the feed and grids load small copies of photos instead of the full ones (once the steps above are done). Icons no longer hold up the page loading. On a spot's page, tapping a photo opens it full screen with swiping, arrows and an X; arrows and a photo count on a computer too
- **v1.54.2** (25 Dec 2026): feed cards are all the same size whatever the car: make and model on one line, one row of facts, room for two lines of caption, and cards side by side on a computer line up. Tiles in Me match too
- **v1.54.1** (25 Dec 2026): portrait photos sit in a tall (3:4) box instead of a square or landscape one: in the feed, on car and profile pages, in Me, and in the photos you're about to send
- **v1.54.0** (25 Dec 2026): admins can change a live spot's car (points are worked out again) and add more blur to its photos, from the spot's page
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
