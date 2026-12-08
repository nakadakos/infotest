# InfoFest 2026 website

![InfoFest 2026](site/assets/img/og.jpg)

The website for InfoFest 2026 — "Defeat the Default" — the tech fest of Goa Business School, Goa University, on 11 and 12 December 2026. The whole site is themed like an arcade game, and it's built for phones first since that's where most people will open it.

## What's on it

- Title screen with a countdown to the fest
- All 18 events as a "select your game" screen, with fees, prize pools, coordinators and full rules
- The college points ladder (Legendary / Epic / Rare / Common)
- Venue with a map, FAQ and the general rules
- Registration: three Google Forms, each with a QR code
- Ten hidden coins across all three pages, a cheat code, and two bonus arcade games (Bug Smash and Brick Blast) that the coins unlock
- Tap "Theme: Arcadeverse" for a cameo, a different one each tap: Mario, a chomper eating dots, a ghost, an alien that gets zapped, a bouncing star. Each has its own sound

Two more pages hang off the home page's Warp zone:

- **Crew HQ** (`/crew`): the faculty and student coordinators, the whole core committee and every event's coordinators, with photos, contacts and a search box. Tap Samaan Sayed's card (Web Masters) and a UFO beams his photo up, flies off with it and brings it back; tap Abrar Shaikh's and the chomper runs through his row eating his photo, then he respawns. On Saieel Malvankar's card the paper in his hand is alight, smoke curling off it. Every so often the cards of Sanket sir, Chandrakant Tamoskar and Samuel D'Souza flicker to pixel art burning with an aura; tap one to see it straight away.
- **Hall of Fame** (`/gallery`): photos from past InfoFests, one game cartridge per year. The cartridge you pick drops into a console and its photos come up below (tap the console to reseat it)

The day-by-day schedule section is built but switched off (`showSchedule` in `data.js`) until we have real timings.

## How it's built

Plain HTML, CSS and JavaScript. No framework and no build step. Registration is handled by three Google Forms that the site links to, and the site is hosted on Cloudflare.

## Running it locally

You need Python 3 for the local server:

```
python tools/serve.py
```

Then open http://localhost:5173. Check it in your browser's phone view too (in Chrome: F12, then Ctrl+Shift+M).

Opening `index.html` directly won't work. The scripts are ES modules, and browsers block those on `file://`.

The other pages are at http://localhost:5173/crew and http://localhost:5173/gallery. Both the local server and Cloudflare serve `crew.html` at `/crew`, so links never need the `.html`.

## Project layout

```
site/                    the website. only this folder gets deployed
  index.html             home: the title screen, events, venue, FAQ, registration, bonus games
  crew.html              Crew HQ
  gallery.html           Hall of Fame
  assets/js/data.js      all the content: dates, forms, events, rules, points, crew, past fests, links
  assets/js/core.js      what every page shares: HUD, score, coins, sound, footer
  assets/js/main.js      builds each section of the home page
  assets/js/crew.js      builds Crew HQ
  assets/js/gallery.js   builds the Hall of Fame
  assets/js/photos.js    the list of crew and past-fest photos. written by build_photos.py
  assets/js/theme-cast.js  the cameos on "Theme: Arcadeverse"
  assets/js/*.js         the arcade bits: hero animation, sounds, sprites, the two bonus games
  assets/css/style.css   the styles every page uses. brand colours are at the top
  assets/css/pages.css   the extra styles for Crew HQ and the Hall of Fame
  assets/img/            images used by the site, including the registration QR codes
  assets/sounds/         recorded sound clips (every other sound is made in sfx.js); see "Sound credits"
  assets/infofest-2026-brochure.pdf   the brochure the "Download the brochure" button serves
design/                  original artwork from the design team, and the brand board
photos/                  originals for Crew HQ and the Hall of Fame (not in git; see "Adding photos")
tools/
  serve.py               local server
  build_photos.py        turns the photos in photos/ into web images for the site
  make_qr.py             builds the registration QR codes from the links in data.js
  build_assets.py        makes the web images from the files in design/
```

## Changing content

Nearly everything is in `site/assets/js/data.js`. Anything marked `PLACEHOLDER` is dummy text that still needs the real details.

It's a JS file, so watch the commas and quotes. If the page goes blank after an edit, open the console (F12) and it'll point you to the line.

## Adding photos

Crew photos and past-fest photos both go through one script. It resizes them, strips their location data and lists them for the site:

```
pip install pillow
python tools/build_photos.py
```

The first run makes the folders. Drop the photos in and run it again:

```
photos/
  crew/              one photo per person, named after them: "Aakanksha Sawant.jpg"
  gallery/
    2025/            one folder per year
    2024/
    2023/
```

- **Crew HQ.** Name each file the way the name is spelled in `data.js`; case, spaces and dashes don't matter. Cut-outs on a transparent background (PNG) look best. A `photo:` set on someone in `data.js` wins over a file here, and anyone without a photo keeps their pixel avatar. An `icon:` (pixel art, 4:5) replaces the generated avatar the card glitches to; with `iconFrames:` it's an animation, its frames side by side in one image. Sanket sir's is made from `design/sanket-pixel-art.jpeg`: six frames of a burning aura. Chandrakant's (`chandrakant-aura.png`) and Samuel's (`samuel-aura.png`) are made the same way from the meme clips they picked, in the site's colours: six frames each, 36 by 45 pixels a frame like Sanket sir's, and 40 by 40 for Samuel's square mini card. The committee is names only in `data.js`, so a member's own art goes in `ART` in `crew.js` instead, by the slug of their name. Instead of glitching like the others, a card with an aura flickers to it on the same 12-second beat: a few flashes, a clear look at the aura for 2.4 seconds, a few more flashes, then back to the photo, 3.7 seconds in all. A tap plays the flicker straight away. The timings are the `photo-flicker`, `icon-flicker` and `static-flicker` keyframes in `pages.css`; if you move where the flicker starts, change `AURA_AT` in `crew.js` to match. The UFO on Samaan's card is `abduct()` in `crew.js`: `UFO_FOR` there says whose card it comes for (the slug of their name), and the saucer is drawn in `sprites.js` (`ufoA`, `ufoB`). It only comes for a card with a photo, since it needs one to take. The chomper on Abrar's card is `chomp()` in `crew.js`: `CHOMP_FOR` says whose card it comes for, and it is the home page's chomper (`chompA` to `chompC` in `sprites.js`). The smoke on Saieel's card is `SMOKE` in `crew.js`: where the tip of the paper sits in his photo, as percent across and percent down. The numbers fit that photo, so a new photo of him needs new ones.
- **Hall of Fame.** Photos show in file-name order, so number them (`01-...`, `02-...`). The file name becomes the caption: `03-prize-ceremony.jpg` reads "Prize ceremony", and camera names like `IMG_2041.jpg` get none (Google Drive's `Copy of ...` is ignored too). Start one file's name with `cover` to show it first and big. The 2023, 2024 and 2025 photos are already in, numbered in the order they were taken (`001.jpg`, `002.jpg`, ...): rename one to `014-prize-ceremony.jpg` to caption it. A new year folder shows up on the page by itself; add the year to `gallery.years` in `data.js` to give it a title and a blurb.
- iPhone HEIC photos also need `pip install pillow-heif`.

Every photo is turned the right way up, resized, saved as WebP and stripped of its EXIF data, which includes the GPS location phones store in each picture. Unchanged photos are skipped, and a photo you delete from `photos/` disappears from the site on the next run. Each crew photo's link ends in `?v=` and a short hash of the image, so when you replace someone's photo the new one shows up straight away. Without it, Cloudflare and people's browsers would keep showing the old one for up to a week.

`photos/` itself isn't committed (only the web copies are), so keep the originals somewhere safe. A year folder that's empty, or `photos/crew/` when it's empty, leaves the photos already on the site alone, so running the script on a computer without the originals won't wipe the Hall of Fame. To take a whole year off the site, delete its folder in `site/assets/img/gallery/` as well.

Commit what the script writes: `site/assets/img/crew/`, `site/assets/img/gallery/` and `site/assets/js/photos.js`. The originals in `photos/` stay out of git, so keep them on Drive.

Two switches in `data.js`: `showCrewPhotos: false` puts everyone back on pixel avatars, and `showGallery: false` hides the Hall of Fame and every link to it.

## Replacing the brochure

The "Download the brochure" button in the How to play section serves
`site/assets/infofest-2026-brochure.pdf`. If you drop in a new version:

1. **Shrink it first.** The files the design team hands over run 40 to 46 MB, mostly
   duplicated images. Cloudflare refuses any single file over 25 MB, and nobody on
   mobile data wants a 46 MB download. This gets it to about 11 MB with no loss of
   quality at all — it only throws away duplicate and unused objects:

   ```
   python -c "import fitz; d=fitz.open('in.pdf'); d.save('out.pdf', garbage=4, deflate=True, clean=True)"
   ```

2. Save it over `site/assets/infofest-2026-brochure.pdf`.
3. Update the page count and the file size in the `.manual` block in `index.html` —
   the page count sits in the `<small>`, the size on the button.

## Registrations

There are three Google Forms:

- **Closed Events**: one submission per college, covering the 14 non-gaming, non-hackathon events.
- **Open Gaming**: one submission per tournament, for Valorant, FIFA and BGMI.
- **Hackathon**: one submission per team, for Hack Quest only.

All three links live in `registration.forms` in `data.js`. Each event picks its form
with a `form` key (`closed`, `gaming` or `hack`), and the card counts update themselves. While a `url` is empty the site shows that form's card greyed out with an "Opening soon" button, so nothing links anywhere broken.

Each card also shows a QR code, in the brand gradient with the IF logo in the middle. They are static SVGs built from the links:

```
pip install segno pillow numpy
python tools/make_qr.py
```

That writes an SVG for the site and a 1400px PNG for posters and Instagram. Useful flags: `--no-png` for SVG only, and `--plain` for a plain black code with no logo, if a scanner ever struggles with the art.

Every code is decoded again after it is drawn, at full size and shrunk right down, and the script refuses to write one that does not read back. That check is software only, so still scan the real thing with a phone before it goes to a printer.

If you restyle them, keep the gradient colours dark: the brand yellow and orange do not have enough contrast against white for a camera. Rounding the three corner eyes much more than they already are also stops scanners finding them — the built-in check will catch it and refuse to write the file.

To close registrations, set `registration.open` to `false` in `data.js`. The two cards are replaced by a "registrations closed" screen.

## Updating the logo art

Replace the PNGs in `design/` and run:

```
pip install pillow numpy scipy opencv-python
python tools/build_assets.py
```

The wordmark has to stay on the flat `#170630` background or the cut-out breaks.

## Deploying

```
npx wrangler deploy
```

Needs Node and a login to the Cloudflare account. Only the `site/` folder gets uploaded.

## Sound credits

These clips in `site/assets/sounds/` come from Juhani Junkala's "The Essential Retro Video Game Sound Effects Collection [512 sounds]" on OpenGameArt.org, released under CC0 (public domain, so no credit is required; it's here anyway): `aura-power-on.mp3` (the auras on Crew HQ), and `ghost-whoosh.mp3`, `laser-pew.mp3`, `alien-down.mp3` and `star-power-up.mp3` (the theme cameos). The three Mario clips aren't from this pack. The chomper's chomps and the cartridge going into the console, like every other sound on the site, are made in `sfx.js`.

---

Artwork by the InfoFest design team. Built by the InfoFest web team.
