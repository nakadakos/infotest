# What's left to do

The site now runs on the real brochure: 18 events, real fees, prize pools, coordinators, rules, the points ladder and the general rules. Registration moved off the old built-in form and onto three Google Forms.

Everything below is what still blocks launch.

## Blocking — nobody can register until these are done

### 1. Fix the deadline mismatch

The brochure says registration closes **10 December 2026**, and that is what the site shows (`registration.deadline` in `data.js`). The Google Forms currently say **9 December 2026**. Make the forms agree, or change the site.

### 2. Graça Fernandes' phone number is 12 digits

The number is now on the site, as the core team asked: `+91 76664 6196244`, exactly as the brochure prints it. **It is still 12 digits**, so tapping it on a phone will not dial — an Indian mobile number is 10. Either confirm the right number and fix it in `events` → `quizcade` → `coords` in `data.js`, or accept that this one row is display-only. Worth noting the same brochure prints `+91 76664 78196` for Eshika Naik, which is a valid 10-digit number on the same prefix.

### 3. Scan both QR codes on a real phone

They decode correctly to the two form URLs, but that was checked in software, not with a camera. Scan each one off a screen and off a test print before anything goes to the printers.

## Done

- All three Google Form links are in `registration.forms` in `data.js`, so the register cards and all 18 event buttons link out live. Hack Quest has its own form, separate from Closed Events.
- The core committee is on the site, in `team.committee` in `data.js` — nine squads, 24 names, taken from the team's `CORE COMMITTEE.pdf`. It is on the Crew HQ page (`crew.html`), between the student coordinators and the event coordinators. Names only: no phone numbers or emails, so the public point of contact stays the coordinators.
- The footer no longer carries the preview-build line: `preview` in `data.js` is `false`, because all three forms are live.
- The brochure is downloadable from the How to play section, through a "Download the brochure" button. The file is `site/assets/infofest-2026-brochure.pdf` and holds the final brochure, squeezed losslessly from 45.8 MB down to 11.35 MB — see the README before replacing it, because Cloudflare will not serve a file over 25 MB.
- Branded QR codes built: `site/assets/img/qr-closed.svg` / `.png` and `qr-gaming.svg` / `.png` — brand gradient, IF logo in the middle. The SVGs are what the site shows; the PNGs are 1400px, for posters and Instagram. Rebuild both with `python tools/make_qr.py` if a link ever changes.

## Before launch

### 4. The schedule

There is no day-by-day timetable anywhere in the brochure. The Stage Map section is on the page and shows a "Coming soon" panel instead of the timings, with both dates and links out to the events and Instagram. That panel is what `initSchedule()` in `main.js` renders whenever `showSchedule` is `false` or `schedule` is empty. To show the real timetable, fill in `schedule` in `data.js` with the timings and set `showSchedule: true`; the day tabs come back and the panel disappears on its own.

What the brochure does confirm, in case it helps:

- Valorant: Day 1 (11 Dec) 11:00 AM – 5:00 PM, Round of 16. Day 2 (12 Dec) 11:00 AM – 4:30 PM, quarters to final. Report by 10:30 AM both days.
- FIFA: Day 2, check-in 9:30 AM, cutoff 10:15 AM, kick-off 11:00 AM.
- Pac-A-Pitch: slides due by 5:30 PM on Day 1.
- Pre-events (Pixel Hunt, Reel Rush): submissions close 10 Dec, 11:59 PM. 3D Level closes 10 Dec, 8:00 PM.

### 5. Crew photos

The six faculty and student coordinators have photos. Everyone else on Crew HQ, the committee and the event coordinators, shows a pixel avatar until a photo is added. Ask each person first, then put the photo in `photos/crew/` named after them and run `python tools/build_photos.py` (see "Adding photos" in the README).

### 5b. Photos from past fests

Done: the Hall of Fame (`gallery.html`) has 64 photos from 2023, 41 from 2024 and 58 from 2025, from the Google Drive downloads, in the order they were taken. Each year opens on its INFOFEST sign (`cover.jpg`). Left out: one video (`20230811_110439.mp4`, the page shows photos only) and the blurrier of two near-identical 2024 group shots. One photo in the 2023 download was taken on 24 January 2025, on the same camera as the 2024 photos, so it's in 2024.

Each year shows its photo count, not a theme. Still open: a short blurb per year in `gallery.years` in `data.js`, if you want one.

### 6. Check the link preview

`og:image` and `og:url` now point at `https://infofest.in/`. Once the site is live there, paste the link into a WhatsApp chat and confirm the preview card shows the InfoFest image and title.

## Test before launch

- Both QR codes, scanned on an Android phone and an iPhone, from a screen and from a print.
- Every "Register" button on every one of the 18 event cards — they should open the right form in a new tab.
- Every coordinator phone number is tappable and dials correctly.
- The rules dropdown on each event card opens and reads properly on a phone.
- The ten hidden coins (eight on the home page, one on Crew HQ, one in the Hall of Fame), the cheat code, and both bonus games: Bug Smash unlocks at 3 coins, Brick Blast at 6, and all ten play the victory tune.
- Open a GitHub issue for each bug you find.

## Only if there's time

- A sponsors section, if we get sponsors. Same arcade style, not a plain logo grid.
- A live college scoreboard during the fest, using the points ladder already on the site.

## Notes on what changed

- The crew moved off the home page onto its own page, Crew HQ (`/crew`), which also lists every event's coordinators and has a search box. The home page keeps a Warp zone with a door to it and one to the Hall of Fame. Old `#team` links redirect to `/crew`.

- The built-in registration form is gone, along with `backend/google-apps-script.js`. Nothing on the site collects personal data any more — it all happens inside Google Forms.
- Every coordinator's phone number from the brochure is on the site, as agreed. If anyone objects, their number can be removed from `data.js` on its own without touching anything else.
- The schedule section, the stage-map code and the tab switching are all still in `main.js` and `style.css`. Only the data is missing.
- Stage numbers are worked out at runtime by `numberStages()` in `main.js`, so hiding the schedule does not leave a gap in the count. The numbers in `index.html` are only a starting point — do not renumber them by hand. Switch the schedule back on and everything shifts back on its own.
- Something on this machine keeps deleting em dashes from the source files — it had eaten 24 of them, leaving sentences like "on the day  without it you cannot take part". Every dash in the site copy is now written as an escape instead of the character itself: `—` and `–` inside the JavaScript strings, `&mdash;` and `&ndash;` in `index.html`. They render exactly the same and plain ASCII cannot be stripped. **Write new dashes the same way.** If a sentence ever reads as though a dash went missing, search the file for two spaces in a row.
