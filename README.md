# InfoFest 2026 website

![InfoFest 2026](site/assets/img/og.jpg)

The website for InfoFest 2026, the tech fest of Goa Business School, Goa University. The whole site is themed like an arcade game, and it's built for phones first since that's where most people will open it.

## What's on it

- Title screen with a countdown to the fest
- Events, shown as a "select your game" screen
- Day by day schedule
- Team, venue with a map, and an FAQ
- Registration form that saves sign-ups to a Google Sheet
- Hidden coins, a cheat code and a small bonus game for anyone who pokes around

## How it's built

Plain HTML, CSS and JavaScript. No framework and no build step. Registrations go to a Google Sheet through Google Apps Script, and the site is hosted on Cloudflare.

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
  assets/js/data.js      all the content: dates, events, schedule, team, FAQ, links
  assets/js/main.js      builds each section of the page, plus the registration form
  assets/js/*.js         the arcade bits: hero animation, sounds, sprites, bonus game
  assets/css/style.css   all the styles. brand colours are at the top
  assets/img/            images used by the site
backend/
  google-apps-script.js  saves registrations to a Google Sheet (runs on Google, not on our server)
design/                  original artwork from the design team, and the brand board
tools/
  serve.py               local server
  build_assets.py        makes the web images from the files in design/
```

## Changing content

Nearly everything is in `site/assets/js/data.js`. Anything marked `PLACEHOLDER` is dummy text that still needs the real details.

It's a JS file, so watch the commas and quotes. If the page goes blank after an edit, open the console (F12) and it'll point you to the line.

Team photos go in `site/assets/img/team/`. Then add `photo: 'assets/img/team/name.webp'` to that person in `data.js`. Anyone without a photo gets a pixel avatar.

## Registrations

The form sends each sign-up to a Google Apps Script, which adds a row to a Google Sheet. Setup steps are at the top of `backend/google-apps-script.js`. The script's `/exec` URL goes in `registration.endpoint` in `data.js`.

If `endpoint` is empty the form runs in demo mode. It shows the ticket but saves nothing.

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
