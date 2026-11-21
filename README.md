# InfoFest 2026 website

Website for InfoFest 2026, the tech fest of Goa Business School, Goa University.

Plain HTML, CSS and JavaScript. No framework, no npm install, no build step. Edit a file, refresh the page.

## Run it locally

You need Python 3, just for the local server:

```
python tools/serve.py
```

Then open http://localhost:5173.

Double-clicking `index.html` won't work, the scripts are ES modules and browsers block those on `file://`.

Most people will open this on their phone, so check your changes in phone view (in Chrome: F12, then Ctrl+Shift+M).

## What's where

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
design/                  original files from the design team, and the brand board
tools/
  serve.py               local server
  build_assets.py        makes the web images from the files in design/
```

## Changing content

Nearly everything is in `site/assets/js/data.js`. Anything marked `PLACEHOLDER` is dummy text that still needs the real details.

It's a JS file, so watch the commas and quotes. If the page goes blank after an edit, open the console (F12) and it'll point you to the line.

Team photos: put a small square image in `site/assets/img/team/` and add `photo: 'assets/img/team/name.webp'` to that person in `data.js`. Anyone without a photo gets a pixel avatar.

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

Hosted on Cloudflare. Only the `site/` folder gets uploaded.

```
npx wrangler deploy
```

Needs Node and a login to the Cloudflare account.

## Working on this

- Work on a branch and open a pull request. Don't push straight to `main`.
- Check on a real phone before you open the PR.
- Don't commit the PSD or other big design files. They're in `.gitignore`, keep it that way.
- There's hidden stuff on the page (coins, a cheat code, a bonus game in the FAQ). Make sure your change didn't break it.

What's left to do is in [TASKS.md](TASKS.md).
