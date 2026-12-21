# SPTD (Spotted): instructions for Claude

www.sptd.uk, served by GitHub Pages from `main` (repo aherndavid/sptd). Same Supabase project as Carbonography (`ucnqhcxsomfelpgmruhb`). Full guide: SETUP.md.

## Check the to-do list

Read TODO.md at the start of every session: what David has to do, what we're waiting for, and ideas for later. Keep it up to date (tick things off, move finished work to Done). It's public on GitHub Pages, so no keys or private details.

## Always bump the site version

Every change pushed to the site MUST bump `SITE.version` in index.html, in the same commit, and `version` in package.json to match.
David checks the number beside the SPTD logo (top left) to confirm his phone has the latest version.

- Patch (1.2.0 → 1.2.1) for fixes and small tweaks
- Minor (1.2.0 → 1.3.0) for new features or layout changes

## Always add to the build log

Every time the version is bumped or a change is pushed, add an entry to the private build log (`sptd_changelog`, shown in the admin panel at `/#admin`):

`npm run log -- "<version>" "<area>" "<one plain-English line a non-developer would understand>" "<optional details>"`

- Areas in use: Site, Spotting, Feed, Review, Admin, Points, Car list, Emails, Database, Legal
- Only log what has actually been done
- NEVER commit log entries (no SQL inserts in a tracked file): GitHub Pages publishes every file in this repo

## Styles

Tailwind. After changing classes in index.html: `npm run build` (run `npm install` once first), and commit styles.css.
Also run `npm run build` after EVERY version bump, even with no class changes: it stamps the version onto the stylesheet and script links so browsers don't mix a new page with old saved styles. Commit the .html files it changes.
The legal pages (terms.html, privacy.html, cookies.html) use legal.css, not Tailwind.
