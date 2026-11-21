# What's left to do

Two tracks, one each, so you're not editing the same things at the same time.

- **Track A: content.** Getting the real info onto the site.
- **Track B: registrations.** The form, the Google Sheet behind it, and the emails.

Go roughly in order. The tasks marked "before launch" are what we need before registrations can open.

Targets: registrations open by **Sun 29 Nov**, everything else done by **Sun 6 Dec**. After that, no new features, only fixes.

## How we work

- Send me your GitHub username so I can add you to the repo.
- One branch per task, like `a1-events` or `b5-closed-screen`. Open a pull request when it's done and I'll review and merge.
- Check it on your phone before you open the PR.
- `main.js` and `style.css` are shared. Stay inside the part your task is about, and pull `main` often.
- Don't commit big design files. The PSD is already in `.gitignore`, keep it that way.
- The page has hidden stuff (coins, a cheat code, the bonus game in the FAQ). Make sure your change didn't break it.
- Stuck for more than an hour? Message me, don't sit on it.

## Track A: content

### A1. Real event details (before launch)

Get these from each event coordinator: name, a two line description, team size, duration, day and time, entry fee, prize pool, and a rulebook link (PDF or Google Doc). Put it into `events` in `site/assets/js/data.js` and delete the `PLACEHOLDER` notes as you go.

Done when no event has made-up info left in it.

### A2. Dates and schedule (before launch)

`start` (the countdown counts down to this), `dateLabel`, and the whole `schedule` list with real timings and rooms. Get the final timings from the core team, don't guess.

### A3. Show the fee and the rulebook

Every event has a `fee` field but the page never shows it. In `initEvents()` in `site/assets/js/main.js`, show the fee next to the players / duration / time chips when it's filled in. Then add a `rules` field to the events, and a "Rulebook" button on the event card when it's set. Keep it looking like the rest of the card.

### A4. Team section

Real names and roles in `team` (faculty, core team, event coordinators). For photos: ask people first, crop them square to about 400x400, save as .webp (squoosh.app does this) and keep each one under 60 KB. They go in `site/assets/img/team/`, the README says how to hook them up.

### A5. FAQ, links, venue

Real FAQ answers, the Instagram and LinkedIn links and contact email in `socials`, and double-check the travel distances in `venue.warps`.

### A6. Link previews (once the site has its final URL)

When someone shares the link on WhatsApp, the preview image comes from `og:image` in `site/index.html`. Right now that's a relative path, and link previews need the full URL. Change it to `https://<our-domain>/assets/img/og.jpg`, add an `og:url` tag, then paste the link into a WhatsApp chat to check.

## Track B: registrations

### B1. Your own test sheet (before launch)

Make a Google Sheet on your own account and follow the setup at the top of `backend/google-apps-script.js`. Put your test `/exec` URL in `registration.endpoint` on your machine only and don't commit it (if it ends up in `main`, real sign-ups go to your test sheet). Register a few times and check the rows show up.

### B2. Team members (before launch, talk to me first)

The form only asks for a team name and squad size, so we don't know who is actually in a team. When squad size is more than 1, show fields for the teammates' names. Add the new column at the end of `COLUMNS` in the Apps Script, not in the middle, or the old rows won't line up. This has to be in before launch, otherwise the early sign-ups won't have it.

### B3. Try to break it (before launch)

Empty fields, a really long name, a name that starts with `=`, double-tapping submit, two phones submitting at the same moment, a slow connection (Chrome dev tools > Network > Slow 4G), a wrong endpoint URL. Write down what happened for each one. Fix what you can and tell me about the rest.

### B4. Confirmation email

After the row is saved, email the person their ticket number using `MailApp.sendEmail` in the Apps Script. Short and plain is fine. A normal Gmail account can only send about 100 of these a day, so keep that in mind. After you change the script you have to deploy a new version, the note at the top of the file explains how.

### B5. Closing registrations

`registration.open` in `data.js` doesn't do anything right now, nothing reads it. Make `open: false` swap the form for a "registrations closed" screen in the same arcade style. Also add a `full: true` option for single events, so an event that's full can't be picked.

### B6. Sheet setup for coordinators

In your test sheet, set up what the coordinators will need: a Paid checkbox column, a Checked in checkbox column, a filter view per event, and a tab that counts sign-ups per event (COUNTIF). Put these columns to the right of the last one the script writes so they never collide. Once it works I'll copy it over to the real sheet.

## Both of you, at the end

Test each other's work on real phones, ideally one Android and one iPhone. Every link, every button, the form, the countdown, the coins and the bonus game. Open a GitHub issue for each bug you find.

## Only if there's time

- A sponsors section, if we get sponsors. Same arcade style, not a plain logo grid.
- A QR code on the ticket so check-in is a scan instead of a search.

## Not yours, I'm handling these

- The entry fee and how people pay. Until that's decided, leave `registration.upi` empty.
- The real Google Sheet. It goes on the fest's official Google account, not anyone's personal one. You build and test on your own sheet, then I set up the real one.
- Deploying to Cloudflare.
- Switching `preview` to `false` in `data.js` at launch.
