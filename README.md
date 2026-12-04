# InfoFest 2026 website

![InfoFest 2026](site/assets/img/og.jpg)

The website for InfoFest 2026 — "Defeat the Default" — the tech fest of Goa Business School, Goa University, on 11 and 12 December 2026. The whole site is themed like an arcade game, and it's built for phones first since that's where most people will open it.

## What's on it

- Title screen with a countdown to the fest
- All 18 events as a "select your game" screen, with fees, prize pools, coordinators and full rules
- The college points ladder (Legendary / Epic / Rare / Common)
- Crew, venue with a map, FAQ and the general rules
- Registration: three Google Forms, each with a QR code
- Hidden coins, a cheat code and a small bonus game for anyone who pokes around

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

## Project layout

```
site/                    the website. only this folder gets deployed
  index.html
  assets/js/data.js      all the content: dates, forms, events, rules, points, crew, links
  assets/js/main.js      builds each section of the page
  assets/js/*.js         the arcade bits: hero animation, sounds, sprites, bonus game
  assets/css/style.css   all the styles. brand colours are at the top
  assets/img/            images used by the site, including the registration QR codes
  assets/infofest-2026-brochure.pdf   the brochure the "Download the brochure" button serves
design/                  original artwork from the design team, and the brand board
tools/
  serve.py               local server
  make_qr.py             builds the registration QR codes from the links in data.js
  build_assets.py        makes the web images from the files in design/
```

## Changing content

Nearly everything is in `site/assets/js/data.js`. Anything marked `PLACEHOLDER` is dummy text that still needs the real details.

It's a JS file, so watch the commas and quotes. If the page goes blank after an edit, open the console (F12) and it'll point you to the line.

Team photos go in `site/assets/img/team/`. Then add `photo: 'assets/img/team/name.webp'` to that person in `data.js`. Anyone without a photo gets a pixel avatar.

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

---

Artwork by the InfoFest design team. Built by the InfoFest web team.
