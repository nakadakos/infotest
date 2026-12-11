/* INFOFEST 2026 -- Crew HQ: everyone running the fest, with their photos.
   Names, roles and contacts come from SITE.team and the coordinators on each
   event in data.js. Photos come from a `photo:` in data.js or from the files
   tools/build_photos.py lists in photos.js; anyone without one gets their
   own pixel sprite, generated from their name. */

import {
  SITE, sfx, buzz, icon, $, $$, esc, reduced, fx, centerOf, once, pop,
  initCore, initStages, photoOf, slug,
} from './core.js';
import { avatarURL, seededLevel, sheetURL, spriteSize, spriteURL } from './sprites.js';

const TINTS = ['#ff3da6', '#35c8f0', '#F5E611', '#5ee6a8', '#F5A80C', '#b78bff', '#ff6b5e', '#5aa9ff'];
const tel = p => p.replace(/[^\d+]/g, '');
/* what the search looks through, lower-case and without accents */
const searchable = (...parts) => esc(parts.filter(Boolean).join(' ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
/* "Saini Haldankar (Treasurer)" -> ["Saini Haldankar", "Treasurer"] */
const split = raw => { const m = /^(.*?)\s*\((.*)\)\s*$/.exec(raw); return m ? [m[1], m[2]] : [raw, '']; };
/* a long email wraps after the @ and the dots, never mid-word */
const wrappable = e => {
  const cut = e.lastIndexOf('.');
  const head = cut < 0 ? e : e.slice(0, cut), tail = cut < 0 ? '' : e.slice(cut);
  return esc(head).replace(/[@.]/g, '$&<wbr>') + esc(tail);
};
/* each card glitches on its own beat, not all at once */
const beat = name => -((parseInt(slug(name).replace(/[^a-z0-9]/g, '').slice(0, 6), 36) || 0) % 9000);

/* ---- a face: the photo on a little CRT, or the pixel sprite ---- */
/* `art` is someone's own pixel art (an `icon:` in data.js, or ART below for
   the committee): it takes the generated sprite's place and fills the
   screen. With more than one frame it plays as an animation and flickers in
   instead of glitching (pages.css, photo-flicker), and a tap on the card
   flickers it straight away. */
function face(name, own, tint, cls, art) {
  const pic = photoOf(name, own);
  const frames = Math.max(1, art?.frames || 1);
  const sprite = art
    // the image goes in the inline style, so its path is read from the page;
    // a url() handed over in a custom property would be read from the CSS file's folder
    ? `<i class="${cls}-icon is-own${frames > 1 ? ' is-anim' : ''}${art.story ? ' is-story' : ''}" style="background-image:url('${esc(art.src)}');--frames:${frames}" aria-hidden="true"></i>`
    : `<img class="${cls}-icon" src="${avatarURL(name, tint)}" alt="" width="88" height="88">`;
  if (!pic) return { pic, html: sprite };
  return {
    pic,
    html: `${sprite}<img class="${cls}-photo${pic.cut ? ' is-cut' : ''}" src="${esc(pic.src)}" alt="${esc(name)}" loading="lazy" decoding="async">`,
  };
}
const artOf = m => (m.icon ? { src: m.icon, frames: m.iconFrames, story: m.iconStory } : null);

/* The committee is names only in data.js, so a member's own pixel art goes
   here, by the name's slug: { src, frames }, like `icon:` and `iconFrames:`
   on a coordinator, but square to fit the mini card. With frames it gets
   the aura flicker. Samuel's is the LEGO meme he picked. */
const ART = {
  'samuel-d-souza': { src: 'assets/img/samuel-aura.png', frames: 6 },
  'prachi-gaonkar': { src: 'assets/img/prachi-aura.png?v=pup', frames: 6 },   // a cream wolf pup, laughing, tongue out
  'saini-haldankar': { src: 'assets/img/saini-aura.png?v=rosetta', frames: 6 }, // an espresso, a rosetta poured leaf by leaf, steam
  'shreyash-vaigankar': { src: 'assets/img/shreyash-aura.png?v=vibe', frames: 6 }, // seen from behind, pointing out over a glittering sea
  'apa-mestry': { src: 'assets/img/apa-aura.png?v=vibe', frames: 6 },              // a chunky 3/4 coupe, white lightning decals, big wing
  'james-lobo': { src: 'assets/img/james-aura.png?v=vibe', frames: 6 },            // a tower speaker, woofers pumping, waves rolling out
  'rupali-arlekar': { src: 'assets/img/rupali-aura.png?v=tux', frames: 6 },  // a tuxedo cat, blinking
  'sudipam-naik': { src: 'assets/img/sudipam-aura.png?v=red', frames: 6 },        // a hand tipping a hat brim over the eyes, a huge grin, red tee
  'yash-vengurlekar': { src: 'assets/img/yash-aura.png', frames: 6 },       // a hooded cyber-samurai, LED-teeth half-mask lighting up, katana hilt, neon city
  'vishwam-dicholkar': { src: 'assets/img/vishwam-aura.png?v=apple3', frames: 6, story: true },  // an apple, bitten on the right by someone you can't see, one bite every 0.4 s
  'saniya-bhartu': { src: 'assets/img/saniya-aura.png?v=viewfinder', frames: 6 },   // her own photo through a camera viewfinder: focus locks, click + flash, the shot flies off as a print
  'vedang-phadte': { src: 'assets/img/vedang-aura.png?v=combo', frames: 6 },   // a taekwondo fighter in a white dobok, facing left (away from Aakanksha's card): guard, chamber, high kick, re-chamber, punch, guard
  'srinidhi-sawant': { src: 'assets/img/srinidhi-aura.png', frames: 6 },   // her handmade paper flowers: a kraft-wrapped bouquet, blooming one flower at a time
  'saniya-sawal': { src: 'assets/img/saniya-sawal-aura.png', frames: 6 },  // finance: rupee notes and a coin stack, coins dropping in, cha-ching
  // a happy chick with a three-spiked star head, hatching out of an arcade-patterned egg
  'aakanksha-sawant': { src: 'assets/img/aakanksha-aura.png?v=spikes', frames: 6 },
  // Nathan's card glitches to the dark face his watermelon leaves behind (splat, below)
  // (glitch: it glitches in like everyone's sprite, its eyes looking around, rather than flickering like an aura)
  'nathan-ave-pereira': { src: 'assets/img/nathan-dark.png?v=noapple', frames: 6, glitch: true },
};
/* ... and at the end of his flicker on a tap, his blocks come apart and
   turn into spinning see-through blue gears (gears(), below) */
const GEARS_FOR = 'samuel-d-souza';

/* Saieel's paper is alight: where its tip sits in his photo, percent across
   and percent down. An ember glows on that spot and smoke curls up off it
   (pages.css, .smoke). The numbers fit that one photo, so a new photo needs
   new ones; a card showing no photo gets no smoke. */
const SMOKE = { 'saieel-malvankar': [33.4, 47] };
const smoke = (name, pic) => {
  const at = pic && SMOKE[slug(name)];
  return at
    ? `<span class="smoke" style="--sx:${at[0]}%;--sy:${at[1]}%" aria-hidden="true">${'<span class="smoke-puff"></span>'.repeat(6)}<span class="smoke-ember"></span></span>`
    : '';
};

/* ---- the coordinators: big cards with contacts ---- */
function card(m, i, slot, level) {
  const c = TINTS[i % TINTS.length];
  const art = artOf(m);
  const f = face(m.name, m.photo, c, 'pc', art);
  return `
    <article class="pc" data-rv data-q="${searchable(m.name, m.role, slot)}" style="--c:${c};--rv-i:${i % 4};--d:${beat(m.name)}ms">
      <div class="pc-top"><span>${slot}</span><span>${level}</span></div>
      <div class="pc-ava${f.pic ? ' is-screen' : ''}${art?.frames > 1 && !art.glitch ? ' has-aura' : ''}">${f.html}</div>
      <h3 class="pc-name">${esc(m.name)}</h3>
      <p class="pc-role">${esc(m.role)}</p>
      <p class="pc-contact">
        ${m.phone ? `<a href="tel:${esc(tel(m.phone))}">${icon('phone')}<span>${esc(m.phone)}</span></a>` : ''}
        ${m.email ? `<a href="mailto:${esc(m.email)}">${icon('email')}<span>${wrappable(m.email)}</span></a>` : ''}
      </p>
    </article>`;
}

/* ---- the committee: one party per squad, a mini card per member ---- */
function parties(committee) {
  return committee.map((g, gi) => {
    const c = TINTS[gi % TINTS.length];
    // "Design Heads" -> "Design head" under each name
    const role = g.name.replace(/s$/i, '').replace(/\bHead\b/, 'head');
    return `
      <section class="party" data-group style="--c:${c};--n:${g.members.length};--rv-i:${gi % 3}" data-rv aria-labelledby="party-${gi}">
        <h3 class="party-name" id="party-${gi}">${esc(g.name)}<small>${g.members.length}</small></h3>
        <ul class="party-list">
          ${g.members.map(raw => {
            const [name, extra] = split(raw);
            const art = ART[slug(name)] || null;
            const f = face(name, null, c, 'mini', art);
            // the marks for the UFO and the chomper (abduct, chomp, below): both need a photo to take
            const egg = !f.pic ? '' : slug(name) === UFO_FOR ? ' data-ufo' : slug(name) === CHOMP_FOR ? ' data-chomp' : slug(name) === MELON_FOR ? ' data-melon' : '';
            const gear = slug(name) === GEARS_FOR ? ' data-gears' : slug(name) === CHEEP_FOR ? ' data-cheep' : slug(name) === CRUNCH_FOR ? ' data-crunch' : '';
            return `
            <li class="mini" data-q="${searchable(name, extra, g.name)}" style="--d:${beat(name)}ms"${egg}${gear}>
              <div class="mini-ava${f.pic ? ' is-screen' : ''}${art?.frames > 1 && !art.glitch ? ' has-aura' : ''}">${f.html}${smoke(name, f.pic)}</div>
              <p class="mini-name">${esc(name)}</p>
              <p class="mini-role">${esc(extra || role)}</p>
            </li>`;
          }).join('')}
        </ul>
      </section>`;
  }).join('');
}

/* ---- event coordinators: one card per event ---- */
function coops(events) {
  return events.filter(e => e.coords.length).map((e, i) => `
    <article class="coop" data-rv data-q="${searchable(e.name, e.kind, e.type, ...e.coords.map(c => c.name))}" style="--c:${e.color};--rv-i:${i % 3}">
      <header class="coop-head">
        <span class="coop-ico">${icon(e.icon)}</span>
        <span><b class="coop-ev">${esc(e.name)}</b><small class="coop-kind">${esc(e.kind)}</small></span>
      </header>
      <ul class="coop-list">
        ${e.coords.map(c => {
          const pic = photoOf(c.name);
          return `
          <li>
            <img class="coop-ava${pic ? ' is-photo' : ''}${pic?.cut ? ' is-cut' : ''}" src="${esc(pic?.src || avatarURL(c.name, e.color))}" alt="" width="40" height="40" loading="lazy">
            <b>${esc(c.name)}</b>
            ${c.phone ? `<a href="tel:${esc(tel(c.phone))}" aria-label="Call ${esc(c.name)}, ${esc(c.phone)}">${icon('phone')}<span>${esc(c.phone)}</span></a>` : ''}
          </li>`;
        }).join('')}
      </ul>
      <a class="coop-go" href="./#event-${esc(e.id)}">Event details${icon('arrow')}</a>
    </article>`).join('');
}

function render() {
  const { faculty, students, committee = [] } = SITE.team;
  const coords = SITE.events.flatMap(e => e.coords);
  // someone in two squads (Agraj: FIFA head and an all-rounder) counts once
  const members = new Set(committee.flatMap(g => g.members.map(raw => slug(split(raw)[0])))).size;

  $('#crew-gm').innerHTML = faculty.map((m, i) => card(m, i + 5, 'GM', 'LVL MAX')).join('');
  $('#crew-sc').innerHTML = students.map((m, i) => card(m, i, 'P' + (i + 1), 'LVL ' + seededLevel(m.name + m.role))).join('');
  $('#crew-party').innerHTML = parties(committee);
  $('#crew-coop').innerHTML = coops(SITE.events);

  const stats = [
    [faculty.length, 'Faculty'],
    [students.length, 'Coordinators'],
    [members, 'Committee'],
    [coords.length, 'Event leads'],
  ];
  $('#crew-stats').innerHTML = stats.map(([n, label], i) => `<li style="--rv-i:${i}"><b>${n}</b><span>${label}</span></li>`).join('');
  if (!committee.length) $('#party').hidden = true;
}

/* ---- the finder ---- */
function initFinder() {
  const input = $('#crew-q'), count = $('#crew-count'), none = $('#crew-none');
  const items = $$('[data-q]');
  const sections = $$('.crew-stage');
  let searched = false;

  const run = () => {
    const words = input.value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const el of items) {
      const hit = words.every(w => el.dataset.q.includes(w));
      el.hidden = !hit;
      if (hit) { shown++; el.classList.add('in'); }    // skip the scroll-in for search results
    }
    for (const g of $$('[data-group]')) {
      g.hidden = !$('.mini:not([hidden])', g);
      if (!g.hidden && words.length) g.classList.add('in');
    }
    for (const s of sections) s.hidden = !$('.pc:not([hidden]), .mini:not([hidden]), .coop:not([hidden])', s);
    none.hidden = shown > 0;
    // the jump links only offer sections that still have someone in them
    for (const a of $$('.jump a')) a.hidden = Boolean($(a.getAttribute('href'))?.hidden);
    count.textContent = words.length ? (shown ? `${shown} found` : 'No match') : '';
    if (words.length && !searched) { searched = true; once('crew:search', 50); }
  };
  input.addEventListener('input', run);
  $('#crew-clear').addEventListener('click', () => { input.value = ''; run(); input.focus(); });

  // "/" jumps to the search box, like on most sites with one
  addEventListener('keydown', e => {
    if (e.key !== '/' || e.target.closest('input, textarea') || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}

/* ---- tap a card: the sprite hops and the screen glitches ---- */
const AURA_SOUND = 'assets/sounds/aura-power-on.mp3';
/* Aakanksha's chick cheeps instead: two rising peeps, short and soft-toned */
const CHEEP_FOR = 'aakanksha-sawant';
const peep = (f, delay, vol) => {
  // a held sine sweeping up, with a soft triangle an octave down for body,
  // so it carries on small speakers without getting shrill
  sfx.tone(f, 0.13, { type: 'sine', to: f * 1.45, vol, hold: true, delay });
  sfx.tone(f / 2, 0.13, { type: 'triangle', to: f * 0.72, vol: vol * 0.45, hold: true, delay });
};
const cheep = () => { peep(1500, 0, 0.28); peep(1700, 0.18, 0.24); };
/* Vishwam's apple gets crunched instead: one bite sound per bite in the art
   (frames 1 to 4 of 6, 0.4 s apart, see the story timing below) */
const CRUNCH_FOR = 'vishwam-dicholkar';
const crunch = delay => {
  sfx.noise(0.07, { hp: 1600, vol: 0.09, delay });                       // the snap of the skin
  sfx.tone(240, 0.07, { type: 'triangle', to: 110, vol: 0.12, delay });  // the thunk of the teeth
  sfx.noise(0.05, { hp: 3200, vol: 0.05, delay: delay + 0.05 });         // crumbs
};
const FLICKER = ['photo-flicker', 'icon-flicker', 'static-flicker'];

/* An aura (Sanket sir's, Chandrakant's, Samuel's) flickers in 64% of the
   way into its card's 12 s beat (pages.css, photo-flicker). A tap moves the
   card's animations to that point, so it flickers now, and the beat carries
   on from there. */
const AURA_AT = 0.64;
/* A story aura (`iconStory:` in data.js, like Masoom's transformation)
   plays its frames once across the clear look instead of looping fast:
   2.4 s a pass, lined up to start 8.04 s into the beat (pages.css,
   .is-story). STORY_FROM is that line-up as a delay; flicker() keeps the
   frames in step with the flicker when a tap jumps it. */
const STORY_MS = 2400, STORY_FROM = -1560;
/* a tap lines the story up to start this long after it (flicker(), below) */
const STORY_LEAD = STORY_MS - ((AURA_AT * 12000 - STORY_FROM) % STORY_MS);
const crunches = () => { for (let k = 1; k <= 4; k++) crunch((STORY_LEAD + k * STORY_MS / 6) / 1000); };
function flicker(ava) {
  for (const a of ava.getAnimations({ subtree: true })) {
    if (a.animationName === 'art-frames' && a.effect.target.classList.contains('is-story')) {
      const { delay } = a.effect.getTiming();
      // whole passes later is the same frame; a negative time would leave it
      // "not started yet", stuck on frame 0
      let t = delay + ((AURA_AT * 12000 - STORY_FROM) % STORY_MS);
      while (t < 0) t += STORY_MS;
      a.currentTime = t;
      continue;
    }
    if (!FLICKER.includes(a.animationName)) continue;
    const { duration, delay } = a.effect.getTiming();
    a.currentTime = ((AURA_AT * duration + delay) % duration + duration) % duration;
  }
}

/* A show that swaps a photo's animation for its own (headless, respawn
   blink) restarts the photo's 12 s glitch from zero when it hands it back,
   out of step with the sprite's: the photo would then sit on top while the
   sprite glitches in. This puts the photo's beat back on the sprite's. */
function resync(ava) {
  const beat = el => el?.getAnimations().find(a => a.effect.getTiming().duration === 12000);
  const ref = beat($('.mini-icon, .pc-icon', ava)), photo = beat($('.mini-photo, .pc-photo', ava));
  if (ref && photo) photo.currentTime = ref.currentTime;
}

/* ---- Samaan's card: a UFO beams his photo up, flies off with it, and
   brings it back. A tap on his card starts it, and a tap during the show
   just thuds. The saucer is ufoA/ufoB in sprites.js; it, its beam and the
   photo in flight go on a layer over the page (pages.css, .ufo-layer), in page
   coordinates, so scrolling mid-show doesn't throw them off. With reduced
   motion nothing flies: the saucer shows up above the card while the photo
   is gone. About 5.8 s (3 s with reduced motion), sounds made in sfx.js. ---- */
const UFO_FOR = 'samaan-sayed';   // whose card: the slug of their name in data.js
const UFO_GAP = 46;               // from the saucer down to the card: the beam
let ufoBusy = false;

const ufoSound = {
  hum: () => { sfx.tone(620, 0.7, { type: 'pulse25', vol: 0.035, hold: true, vib: 0.14 }); sfx.tone(930, 0.7, { type: 'triangle', vol: 0.03, hold: true, vib: 0.14 }); },
  up: () => sfx.tone(190, 0.85, { type: 'pulse12', to: 1500, vol: 0.045 }),
  down: () => sfx.tone(1500, 0.85, { type: 'pulse12', to: 190, vol: 0.045 }),
  gulp: () => { sfx.tone(880, 0.12, { to: 240, vol: 0.07 }); sfx.noise(0.07, { hp: 2400, vol: 0.03 }); },
  away: () => sfx.tone(760, 0.5, { type: 'pulse25', to: 180, vol: 0.04, vib: 0.1 }),
  leave: () => sfx.tone(320, 0.6, { type: 'pulse25', to: 1300, vol: 0.04, vib: 0.1 }),
};
// a score pop near a card, kept clear of the screen's edges
const popAt = (el, text, color) => {
  const c = centerOf(el);
  return { x: Math.min(Math.max(c.x, 100), innerWidth - 100), y: c.y - 34, text, color };
};
// where an element sits on the page, and so on a layer over it. From the
// layout, not the screen: the hop on a tap and the slide-in as a section
// scrolls into view are transforms, and the card ends up where its layout says
const spot = el => {
  let x = 0, y = 0;
  for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

function abduct(card) {
  if (ufoBusy) { sfx.miss(); return; }
  ufoBusy = true;
  const ava = $('.mini-ava', card), photo = $('.mini-photo', ava);
  const at = (ms, fn) => setTimeout(fn, ms);
  const layer = document.createElement('div');
  layer.className = 'ufo-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.height = document.documentElement.scrollHeight + 'px';
  document.body.append(layer);
  const add = (tag, cls) => { const el = document.createElement(tag); el.className = cls; layer.append(el); return el; };

  const s = ava.offsetWidth < 96 ? 3 : 4;
  const [sw, sh] = spriteSize('ufoA'), uw = sw * s, uh = sh * s;
  const ufo = add('i', 'cast-actor is-anim ufo');
  ufo.style.cssText = `width:${uw}px;height:${uh}px;background-image:url(${sheetURL(['ufoA', 'ufoB'], s)});--frames:2;--ms:360ms`;

  // make room on screen: the saucer goes above the card, clear of the HUD,
  // and the card should be clear of the bottom deck on phones
  const a = spot(ava), W = layer.clientWidth;
  const css = getComputedStyle(document.documentElement);
  const room = (parseFloat(css.getPropertyValue('--hud-h')) || 54) + uh + UFO_GAP + 16;
  const top = a.y - scrollY;
  const low = top + a.h - (innerHeight - (parseFloat(css.getPropertyValue('--deck-h')) || 0) - 12);
  const dy = top < room ? top - room : low > 0 ? Math.min(low, top - room) : 0;
  if (dy) scrollBy(0, dy);

  const hover = { x: a.x + a.w / 2 - uw / 2, y: a.y - UFO_GAP - uh };
  const from = Math.random() < 0.5 ? -1 : 1;             // it comes in from the left (-1) or the right (1)
  const edge = d => (d < 0 ? -uw - 24 : W + 24);          // just off that side of the screen
  const pos = (x, y, offset) => ({ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)`, ...(offset != null && { offset }) });
  const fly = (frames, ms, steps) => {
    const run = ufo.animate(frames, { duration: ms, easing: `steps(${steps})`, fill: 'forwards' });
    ufo.flight?.cancel();
    ufo.flight = run;
  };
  const beam = up => {
    const a = spot(ava), top = hover.y + uh - s, w = a.w + 12;
    const half = ((2 * s) / w) * 100;                     // it leaves the saucer 4 sprite pixels wide
    const b = add('i', 'ufo-beam' + (up ? ' is-up' : ''));
    b.style.cssText = `left:${a.x - 6}px;top:${top}px;width:${w}px;height:${a.y + a.h - top}px;clip-path:polygon(${50 - half}% 0, ${50 + half}% 0, 100% 100%, 0 100%)`;
    return b;
  };
  const beamOff = b => { b.classList.add('is-out'); at(220, () => b.remove()); };
  // the photo in flight: a copy on the layer, from the card up into the saucer
  const loot = () => {
    const a = spot(ava), img = add('img', 'ufo-loot');
    img.src = photo.currentSrc || photo.src;
    img.alt = '';
    img.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
    const dx = hover.x + uw / 2 - (a.x + a.w / 2), dy = hover.y + uh - s - (a.y + a.h / 2);
    const frames = [
      { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
      { transform: 'translate(0, -10px) scale(.92) rotate(-6deg)', offset: 0.15 },
      { transform: `translate(${dx * 0.4}px, ${dy * 0.45}px) scale(.62) rotate(6deg)`, offset: 0.48 },
      { transform: `translate(${dx * 0.75}px, ${dy * 0.78}px) scale(.34) rotate(-6deg)`, offset: 0.78 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(0deg)`, opacity: 0.4 },
    ];
    return { img, frames };
  };
  const hop = () => { card.classList.remove('picked'); void card.offsetWidth; card.classList.add('picked'); };
  const gone = () => {
    ava.classList.add('is-abducted');
    ufoSound.gulp(); buzz(20);
    const p = popAt(ava, 'ABDUCTED!', '#35c8f0');
    pop(p.x, p.y, p.text, p.color);
  };
  const back = () => {
    ava.classList.remove('is-abducted');
    sfx.powerup(); buzz(16);
    const p = popAt(ava, 'BEAMED BACK!', '#5ee6a8');
    if (!once('crew:ufo', 500, p, '+500 BEAMED BACK')) pop(p.x, p.y, p.text, p.color);
  };
  const end = () => { layer.remove(); ufoBusy = false; };

  hop();
  ufoSound.hum();
  buzz(12);

  if (reduced) {
    ufo.style.transform = `translate(${hover.x}px, ${hover.y}px)`;
    at(450, gone);
    at(900, () => { ufo.hidden = true; });
    at(1900, () => { ufo.hidden = false; ufoSound.hum(); });
    at(2350, back);
    at(2900, end);
    return;
  }

  // in, beam the photo up, and away with it
  fly([pos(edge(from), hover.y - 130), pos(hover.x - from * 26, hover.y + 8, 0.72), pos(hover.x, hover.y)], 650, 13);
  at(650, () => ufo.classList.add('is-hover'));
  let b, l;
  at(700, () => { b = beam(true); ufoSound.up(); });
  at(820, () => {
    l = loot();
    ava.classList.add('is-abducted');
    l.img.animate(l.frames, { duration: 850, easing: 'steps(12)', fill: 'forwards' });
  });
  at(1670, () => {
    l.img.remove();
    ufo.classList.add('is-glow');
    at(240, () => ufo.classList.remove('is-glow'));
    gone();
  });
  at(1760, () => beamOff(b));
  at(1900, () => {
    ufo.classList.remove('is-hover');
    ufoSound.away();
    fly([pos(hover.x, hover.y), pos(hover.x + from * 12, hover.y + 4, 0.22), pos(edge(-from), hover.y - 110)], 560, 10);
  });
  // ... and back from the other side, to put it where it was
  at(3200, () => {
    ufoSound.hum();
    fly([pos(edge(-from), hover.y - 110), pos(hover.x + from * 26, hover.y + 8, 0.72), pos(hover.x, hover.y)], 650, 13);
  });
  at(3850, () => ufo.classList.add('is-hover'));
  at(3900, () => { b = beam(false); ufoSound.down(); });
  at(4000, () => {
    l = loot();
    l.img.animate(l.frames, { duration: 850, easing: 'steps(12)', direction: 'reverse', fill: 'forwards' });
  });
  at(4850, () => {
    l.img.remove();
    back();
    hop();
    const c = centerOf(ava);
    fx.burst(c.x, c.y, { n: 22, speed: 4.2, colors: ['#35c8f0', '#5ee6a8', '#e9fff4', '#F5E611'] });
  });
  at(4950, () => beamOff(b));
  at(5100, () => {
    ufo.classList.remove('is-hover');
    ufoSound.leave();
    // up and off the top of the screen, wherever that is by now
    fly([pos(hover.x, hover.y), pos(hover.x, hover.y + 8, 0.25), pos(hover.x - from * 40, scrollY - uh - 40)], 620, 10);
  });
  at(5760, end);
}

/* ---- Abrar's card: the chomper eats his photo. A tap on his card sends
   the home page's chomper (chompA-C in sprites.js) along his row: in from
   one side of the screen, through his photo in four bites and out the other
   side. His screen says GAME OVER until he respawns, blinking, a moment
   later. Like the UFO it runs on a layer over the page (pages.css,
   .chomp-layer), and a tap during the show just thuds. With reduced motion
   the chomper only sits by the card while the photo is gone. About 3.5 s. ---- */
const CHOMP_FOR = 'abrar-shaikh';   // whose card: the slug of their name in data.js
const BITES = 4, BITE_MS = 170;     // the photo goes in this many bites, this far apart
let chompBusy = false;

const chompSound = {
  near: () => sfx.seq([392, 330, 262], 0.08, { type: 'pulse25', vol: 0.05 }),
  bite: k => { sfx.tone(k % 2 ? 290 : 540, 0.085, { to: k % 2 ? 540 : 290, vol: 0.06 }); sfx.noise(0.05, { hp: 1800, vol: 0.035 }); },
  gulp: () => { sfx.tone(620, 0.18, { to: 140, vol: 0.07 }); sfx.noise(0.08, { hp: 900, vol: 0.03, delay: 0.05 }); },
};

function chomp(card) {
  if (chompBusy) { sfx.miss(); return; }
  chompBusy = true;
  const ava = $('.mini-ava', card), photo = $('.mini-photo', ava);
  const at = (ms, fn) => setTimeout(fn, ms);
  const layer = document.createElement('div');
  layer.className = 'chomp-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.height = document.documentElement.scrollHeight + 'px';
  document.body.append(layer);

  // keep the card clear of the HUD at the top, and of the deck at the bottom on phones
  const a = spot(ava), W = layer.clientWidth;
  const css = getComputedStyle(document.documentElement);
  const top = a.y - scrollY, room = (parseFloat(css.getPropertyValue('--hud-h')) || 54) + 16;
  const low = top + a.h - (innerHeight - (parseFloat(css.getPropertyValue('--deck-h')) || 0) - 12);
  const dy = top < room ? top - room : low > 0 ? Math.min(low, top - room) : 0;
  if (dy) scrollBy(0, dy);

  // the chomper: a little taller than the photo, so it takes it whole
  const s = Math.max(4, Math.round((a.h * 1.15) / 13)), size = 13 * s;
  const y = Math.round(a.y + a.h / 2 - size / 2);
  const dir = Math.random() < 0.5 ? 1 : -1;               // 1: in from the left, heading right
  const flip = dir > 0 ? '' : ' scaleX(-1)';              // the sprite faces right
  const mouth = dir > 0 ? size * 0.62 : size * 0.38;      // where it bites, from its left edge
  const chomper = document.createElement('i');
  chomper.className = 'cast-actor is-anim chomper';
  chomper.style.cssText = `width:${size}px;height:${size}px;background-image:url(${sheetURL(['chompA', 'chompB', 'chompC', 'chompB'], s)});--frames:4;--ms:230ms`;
  layer.append(chomper);
  const place = (x, offset, easing) => ({ transform: `translate(${Math.round(x)}px, ${y}px)${flip}`, offset, easing });

  const hop = () => { card.classList.remove('picked'); void card.offsetWidth; card.classList.add('picked'); };
  const eaten = () => {
    ava.classList.add('is-eaten');
    chompSound.gulp(); buzz(20);
    const p = popAt(ava, 'CHOMPED!', '#ff3da6');
    pop(p.x, p.y, p.text, p.color);
  };
  const respawn = blink => {
    ava.classList.remove('is-eaten');
    resync(ava);
    if (blink) { ava.classList.add('is-respawn'); at(1000, () => { ava.classList.remove('is-respawn'); resync(ava); }); }
    sfx.life(); buzz(16);
    const p = popAt(ava, 'RESPAWN!', '#5ee6a8');
    if (!once('crew:chomp', 500, p, '+500 RESPAWN')) pop(p.x, p.y, p.text, p.color);
  };
  const end = () => { layer.remove(); chompBusy = false; };

  hop();
  chompSound.near();
  buzz(12);

  if (reduced) {
    // it just sits by the card, on the side with more room, facing it
    const left = a.x > W - (a.x + a.w);
    chomper.classList.remove('is-anim');
    chomper.style.transform = `translate(${Math.round(left ? a.x - size - 6 : a.x + a.w + 6)}px, ${y}px)${left ? '' : ' scaleX(-1)'}`;
    for (let k = 0; k < BITES; k++) at(k * 130, () => chompSound.bite(k));
    at(BITES * 130, eaten);
    at(1100, () => { chomper.hidden = true; });
    at(1900, () => respawn(false));
    at(2400, end);
    return;
  }

  // in, through the photo a bite at a time, and out the other side
  const near = dir > 0 ? a.x : a.x + a.w, far = dir > 0 ? a.x + a.w : a.x;
  const x0 = dir > 0 ? -size - 20 : W + 20, x3 = dir > 0 ? W + 20 : -size - 20;
  const x1 = near - mouth, x2 = far - mouth;
  const run = (from, to) => Math.min(Math.max(Math.abs(to - from) / 0.9, 350), 1100);   // 0.9 px a ms
  const t1 = run(x0, x1), t2 = BITES * BITE_MS, t3 = run(x2, x3), D = t1 + t2 + t3;
  const steps = ms => `steps(${Math.max(4, Math.round(ms / 50))})`;
  chomper.animate([
    place(x0, 0, steps(t1)),
    place(x1, t1 / D, `steps(${BITES})`),
    place(x2, (t1 + t2) / D, steps(t3)),
    place(x3, 1),
  ], { duration: D, fill: 'forwards' });
  // the photo goes from the side the chomper comes in, in step with its bites
  const cut = f => (dir > 0 ? `inset(0 0 0 ${f}%)` : `inset(0 ${f}% 0 0)`);
  const bites = photo.animate([
    { clipPath: cut(0), offset: 0 },
    { clipPath: cut(0), offset: t1 / D, easing: `steps(${BITES})` },
    { clipPath: cut(100), offset: (t1 + t2) / D },
    { clipPath: cut(100), offset: 1 },
  ], { duration: D, fill: 'forwards' });
  at(t1, () => chomper.style.setProperty('--ms', '120ms'));       // munching faster
  for (let k = 1; k <= BITES; k++) {
    at(t1 + k * BITE_MS, () => {
      chompSound.bite(k);
      const r = ava.getBoundingClientRect(), f = k / BITES;
      fx.burst(dir > 0 ? r.left + f * r.width : r.right - f * r.width, r.top + r.height / 2,
        { n: 8, speed: 3.4, colors: ['#ffffff', '#ff3da6', '#F5E611', '#ffd6f0'] });
    });
  }
  at(t1 + t2, () => {
    chomper.style.setProperty('--ms', '230ms');
    chomper.classList.add('is-glow');
    at(260, () => chomper.classList.remove('is-glow'));
    eaten();
  });
  // gone off the other side: back he comes
  at(D + 600, () => {
    bites.cancel();
    respawn(true);
    hop();
    const c = centerOf(ava);
    fx.burst(c.x, c.y, { n: 20, speed: 4, colors: ['#5ee6a8', '#e9fff4', '#F5E611', '#35c8f0'] });
  });
  at(D + 1700, end);
}

/* ---- Nathan's card: his head turns into a watermelon, swells, and bursts.
   A tap on his card drops a pixel melon (sprites.js, melon) over his head;
   it throbs three times, redder each time, then bursts into slices, chunks
   and seeds that fly off the card under gravity, juice splats over the
   screen, and the card goes dark but for two eyes looking around over a
   grin, until his head grows back, blinking. Like
   the UFO and the chomper it runs on a layer over the page (pages.css,
   .melon-layer), and a tap during the show just thuds. With reduced motion
   nothing flies: the melon shows, the photo goes headless, and comes back.
   About 3.6 s. ---- */
const MELON_FOR = 'nathan-ave-pereira';   // whose card: the slug of their name in data.js
// where his head is in his photo, in percent of its frame: centre, width, height
const HEAD = { x: 55, y: 36, w: 64, h: 62 };
let melonBusy = false;

const melonSound = {
  pop: () => sfx.seq([523, 659, 880], 0.06, { type: 'pulse25', vol: 0.05 }),
  swell: k => sfx.tone(160 + k * 70, 0.22, { type: 'pulse12', to: 260 + k * 110, vol: 0.05, vib: 0.2 }),
  boom: () => {
    sfx.noise(0.45, { hp: 120, vol: 0.12 });
    sfx.tone(140, 0.4, { to: 40, vol: 0.09 });
    sfx.noise(0.25, { hp: 2600, vol: 0.05, delay: 0.05 });
  },
  drip: () => sfx.seq([988, 0, 740, 0, 587], 0.07, { type: 'triangle', vol: 0.03 }),
};

function splat(card) {
  if (melonBusy) { sfx.miss(); return; }
  melonBusy = true;
  const ava = $('.mini-ava', card);
  const at = (ms, fn) => setTimeout(fn, ms);
  const layer = document.createElement('div');
  layer.className = 'melon-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.height = document.documentElement.scrollHeight + 'px';
  document.body.append(layer);
  const add = (cls, sprite, s) => {
    const el = document.createElement('i');
    const [w, h] = spriteSize(sprite);
    el.className = 'melon-bit ' + cls;
    el.style.cssText = `width:${w * s}px;height:${h * s}px;background-image:url(${spriteURL(sprite, s)})`;
    layer.append(el);
    return el;
  };

  // keep the card clear of the HUD at the top, and of the deck at the bottom on phones
  const css = getComputedStyle(document.documentElement);
  let a = spot(ava);
  const top = a.y - scrollY, room = (parseFloat(css.getPropertyValue('--hud-h')) || 54) + 60;
  const low = top + a.h - (innerHeight - (parseFloat(css.getPropertyValue('--deck-h')) || 0) - 12);
  const dy = top < room ? top - room : low > 0 ? Math.min(low, top - room) : 0;
  if (dy) scrollBy(0, dy);
  a = spot(ava);

  // the melon: as wide as his head, centred on it
  const head = { x: a.x + (a.w * HEAD.x) / 100, y: a.y + (a.h * HEAD.y) / 100 };
  const s = Math.max(3, Math.round((a.w * HEAD.w) / 100 / 16));
  const [mw, mh] = spriteSize('melon');
  const melon = add('melon-whole', 'melon', s);
  melon.style.left = Math.round(head.x - (mw * s) / 2) + 'px';
  melon.style.top = Math.round(head.y - (mh * s) / 2) + 'px';

  const hop = () => { card.classList.remove('picked'); void card.offsetWidth; card.classList.add('picked'); };
  // what's left once it's gone: the card goes dark, two eyes look around, and a grin
  const dark = document.createElement('div');
  dark.className = 'melon-dark';
  dark.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
  dark.hidden = true;
  layer.append(dark);
  const es = Math.max(2, Math.round((a.w * 0.13) / 7)), gs = Math.max(2, Math.round((a.w * 0.5) / 20));
  const eyes = [36, 64].map(x => {
    const e = document.createElement('i');
    e.className = 'melon-eye';
    e.style.cssText = `width:${7 * es}px;height:${3 * es}px;left:${x}%;top:40%;background-image:url(${spriteURL('darkEyeC', es)})`;
    dark.append(e);
    return e;
  });
  const grin = document.createElement('i');
  grin.className = 'melon-eye';
  grin.style.cssText = `width:${20 * gs}px;height:${5 * gs}px;left:50%;top:66%;background-image:url(${spriteURL('darkGrin', gs)})`;
  dark.append(grin);
  eyes.forEach(e => { e.style.opacity = 0; });
  grin.style.opacity = 0;
  const fadeIn = (el, ms) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'steps(4)', fill: 'forwards' });
  // after the burst, once the bits have flown: dark, then the eyes look
  // around, then the grin, then (regrow) back to his photo
  const DARK = 1500, EYES = 1900, GRIN = 3200, BACK = 4400;
  const scene = () => {
    layer.querySelectorAll('.melon-bit, .melon-juice').forEach(el => el !== dark && el.remove());
    dark.hidden = false;
    fadeIn(dark, 300);
    at(EYES - DARK, () => {
      eyes.forEach(e => fadeIn(e, 400));
      if (!reduced) ['L', 'C', 'R', 'R', 'C', 'L', 'C'].forEach((d, i) => at(450 + i * 150, () => look(d)));
    });
    at(GRIN - DARK, () => { fadeIn(grin, 350); sfx.tone(196, 0.5, { type: 'triangle', to: 98, vol: 0.04 }); });
  };
  const look = dir => eyes.forEach(e => { e.style.backgroundImage = `url(${spriteURL('darkEye' + dir, es)})`; });
  const burst = () => {
    melon.remove();
    ava.classList.add('is-splat');
    melonSound.boom(); buzz([30, 20, 40]);
    const p = popAt(ava, 'SPLAT!', '#ff4d6d');
    pop(p.x, p.y, p.text, p.color);
  };
  const regrow = blink => {
    dark.remove();
    ava.classList.remove('is-splat');
    resync(ava);
    if (blink) { ava.classList.add('is-respawn'); at(1000, () => { ava.classList.remove('is-respawn'); resync(ava); }); }
    sfx.life(); buzz(16);
    const p = popAt(ava, 'HEAD REGROWN!', '#5ee6a8');
    if (!once('crew:melon', 500, p, '+500 HEAD REGROWN')) pop(p.x, p.y, p.text, p.color);
  };
  const end = () => { layer.remove(); melonBusy = false; };

  hop();
  melonSound.pop();
  buzz(12);

  if (reduced) {
    at(900, burst);
    at(900 + 400, () => { scene(); eyes.forEach(e => { e.getAnimations().forEach(x => x.finish()); }); });
    at(900 + 2400, () => regrow(false));
    at(900 + 2900, end);
    return;
  }

  // the melon lands on his head, then throbs three times, redder each time
  melon.animate([
    { transform: 'translateY(-40px) scale(.4)', opacity: 0 },
    { transform: 'translateY(4px) scale(1.1, .9)', opacity: 1, offset: 0.7 },
    { transform: 'none', opacity: 1 },
  ], { duration: 320, easing: 'steps(6)', fill: 'forwards' });
  for (let k = 0; k < 3; k++) {
    at(420 + k * 380, () => {
      melonSound.swell(k);
      const g = 1.12 + k * 0.08;
      melon.animate([
        { transform: 'scale(1)', filter: 'none' },
        { transform: `scale(${g}, ${g - 0.06}) rotate(${k % 2 ? -4 : 4}deg)`, filter: `saturate(${1.4 + k * 0.4}) hue-rotate(${-30 - k * 35}deg) brightness(${1.1 + k * 0.1})` },
        { transform: `scale(${1 + k * 0.04})`, filter: 'none' },
      ], { duration: 340, easing: 'steps(5)', fill: 'forwards' });
      ava.animate([
        { transform: 'translate(0, 0)' }, { transform: `translate(${2 + k}px, -1px)` },
        { transform: `translate(${-2 - k}px, 1px)` }, { transform: 'translate(0, 0)' },
      ], { duration: 180, easing: 'steps(4)' });
    });
  }

  // BOOM: the bits fly off under gravity, spinning
  const T = 420 + 3 * 380;
  at(T, () => {
    burst();
    const r = ava.getBoundingClientRect();
    const sx = r.left + (r.width * HEAD.x) / 100, sy = r.top + (r.height * HEAD.y) / 100;
    fx.burst(sx, sy, { n: 34, speed: 6.5, size: 6, colors: ['#ff4d6d', '#c9264a', '#ff3da6', '#5cc45a', '#1d6b34', '#12041f'] });
    fx.burst(sx, sy, { n: 14, speed: 3, size: 4, colors: ['#12041f'] });          // seeds
    const kinds = ['melonSlice', 'melonSlice', 'melonSlice', 'melonChunk', 'melonChunk', 'melonChunk', 'melonChunk',
      'melonRind', 'melonRind', 'melonRind', 'melonBit', 'melonBit', 'melonBit', 'melonBit'];
    kinds.forEach((kind, i) => {
      const bit = add('', kind, Math.max(2, s - (kind === 'melonBit' ? 1 : 0)));
      const [bw, bh] = spriteSize(kind);
      const x0 = head.x - (bw * bit.offsetHeight / bh) / 2, y0 = head.y - bit.offsetHeight / 2;
      const ang = (i / kinds.length) * Math.PI * 2 + Math.random() * 0.5;
      const v = 5 + Math.random() * 5, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v - 6;
      const spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 480);
      const frames = [];
      for (let f = 0; f <= 12; f++) {
        const tt = f * 4;                       // 4 "ticks" a frame, gravity 0.55 a tick
        frames.push({
          transform: `translate(${Math.round(x0 + vx * tt)}px, ${Math.round(y0 + vy * tt + 0.275 * tt * tt)}px) rotate(${Math.round((spin * f) / 12)}deg)`,
          opacity: f > 9 ? 1 - (f - 9) / 3 : 1,
        });
      }
      bit.animate(frames, { duration: 1100 + Math.random() * 300, easing: 'linear', fill: 'forwards' });
    });
    // juice: red splats around the card that drip a little and fade
    for (let i = 0; i < 9; i++) {
      const j = document.createElement('i');
      j.className = 'melon-juice';
      const sz = (2 + Math.floor(Math.random() * 3)) * s;
      const jx = a.x + a.w * (0.05 + Math.random() * 0.9), jy = a.y + a.h * (0.05 + Math.random() * 0.75);
      j.style.cssText = `left:${Math.round(jx)}px;top:${Math.round(jy)}px;width:${sz}px;height:${sz}px;--s:${s}px`;
      layer.append(j);
      j.animate([
        { transform: 'scale(0)', opacity: 1 },
        { transform: 'scale(1)', opacity: 1, offset: 0.08 },
        { transform: `translateY(${s * 3}px) scaleY(1.3)`, opacity: 0.9, offset: 0.7 },
        { transform: `translateY(${s * 5}px) scaleY(1.4)`, opacity: 0 },
      ], { duration: 1500, easing: 'steps(8)', fill: 'forwards', delay: i * 25 });
    }
    ava.animate([
      { transform: 'translate(0, 0)' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(5px, -4px)' },
      { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, -1px)' }, { transform: 'translate(0, 0)' },
    ], { duration: 320, easing: 'steps(6)' });
    at(700, melonSound.drip);
  });
  // ... and it grows back
  at(T + DARK, scene);
  at(T + BACK, () => {
    regrow(true);
    hop();
    const c = centerOf(ava);
    fx.burst(c.x, c.y, { n: 20, speed: 4, colors: ['#5ee6a8', '#5cc45a', '#e9fff4', '#F5E611'] });
  });
  at(T + BACK + 700, end);
}

/* ---- Samuel's card: a tap plays his flicker, and near the end of its
   clear look the LEGO man comes apart: his head, torso and two hands break
   off in random directions, and each turns into a spinning see-through blue
   gear that drifts off and fades, while his photo comes back underneath. On
   a layer over the page like the others. Not with reduced motion. ---- */
const GEAR_AT = 2500;   // ms after the tap
// the pieces, in his art's own pixels (a 40 x 40 frame): x, y, w, h
const PIECES = [
  { x: 11, y: 5, w: 23, h: 25 },    // head
  { x: 9, y: 30, w: 21, h: 10 },    // torso
  { x: 0, y: 29, w: 7, h: 11 },     // left hand
  { x: 29, y: 28, w: 10, h: 12 },   // right hand
];
let gearsBusy = false;
let gearURL = '';
function gearSprite() {
  if (gearURL) return gearURL;
  const n = 20, c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const tooth = Math.cos(ang * 8) > 0.2;
    const outer = tooth ? 9.6 : 7.4;
    if (r > outer || r < 2.6) continue;
    const rim = r > outer - 1.3 || r < 3.8 || (r > 5.2 && r < 6.2);
    ctx.fillStyle = rim ? 'rgba(170, 220, 255, .95)' : 'rgba(60, 140, 255, .5)';
    ctx.fillRect(x, y, 1, 1);
  }
  return (gearURL = c.toDataURL());
}
const gearSound = k => sfx.tone(900 + k * 180, 0.07, { type: 'triangle', vol: 0.03 });

function gears(card) {
  if (gearsBusy || reduced) return;
  gearsBusy = true;
  const ava = $('.mini-ava', card), art = ART[GEARS_FOR];
  const at = (ms, fn) => setTimeout(fn, ms);
  at(GEAR_AT, () => {
    const layer = document.createElement('div');
    layer.className = 'melon-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.height = document.documentElement.scrollHeight + 'px';
    document.body.append(layer);
    const a = spot(ava), u = a.w / 40;            // one of his art's pixels, on screen
    // the frame showing now: the sheet is `frames` squares side by side
    const icon = $('.mini-icon', ava);
    const bx = icon ? parseFloat(getComputedStyle(icon).backgroundPositionX) || 0 : 0;
    const frame = Math.min(art.frames - 1, Math.round((bx / 100) * (art.frames - 1)));
    ava.classList.add('is-geared');
    sfx.noise(0.14, { hp: 2200, vol: 0.05 });
    buzz([14, 30, 14]);
    PIECES.forEach((pc, k) => {
      const w = pc.w * u, h = pc.h * u;
      const tile = document.createElement('i');
      tile.className = 'gear-tile';
      tile.style.cssText = `left:${a.x + pc.x * u}px;top:${a.y + pc.y * u}px;width:${w}px;height:${h}px;` +
        `background-image:url(${art.src});background-size:${a.w * art.frames}px ${a.h}px;background-position:${-(frame * a.w + pc.x * u)}px ${-pc.y * u}px`;
      const g = document.createElement('i');
      g.className = 'gear';
      const gs = Math.max(w, h) * 1.15;            // the gear: about the piece's size, round
      g.style.cssText = `width:${gs}px;height:${gs}px;left:${(w - gs) / 2}px;top:${(h - gs) / 2}px;background-image:url(${gearSprite()})`;
      tile.append(g);
      layer.append(tile);
      // a random direction each, a little upward on the whole
      const ang = Math.random() * Math.PI * 2, dist = a.w * (0.9 + Math.random() * 0.8);
      const ex = Math.cos(ang) * dist, ey = Math.sin(ang) * dist * 0.8 - a.w * 0.3;
      const spin = (Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 400);
      const tilt = (Math.random() - 0.5) * 30;
      tile.animate([
        { transform: 'translate(0, 0)' },
        { transform: `translate(${ex * 0.12}px, ${ey * 0.12}px) rotate(${tilt}deg)`, offset: 0.18 },
        { transform: `translate(${ex * 0.16}px, ${ey * 0.16}px) rotate(${tilt}deg)`, offset: 0.3 },
        { transform: `translate(${ex * 0.8}px, ${ey * 0.8}px) rotate(${spin}deg)`, opacity: 1, offset: 0.82 },
        { transform: `translate(${ex}px, ${ey}px) rotate(${spin * 1.2}deg) scale(.8)`, opacity: 0 },
      ], { duration: 2000 + Math.random() * 300, easing: 'steps(22)', fill: 'forwards', delay: k * 40 });
      // the piece gives way to its gear as it comes loose
      at(500 + k * 60, () => { tile.classList.add('is-gear'); gearSound(k); });
    });
    at(800, () => ava.classList.remove('is-geared'));
    at(2700, () => { layer.remove(); gearsBusy = false; });
  });
}

function initPick() {
  if ($('.has-aura')) sfx.load(AURA_SOUND);
  $('#crew-results').addEventListener('click', e => {
    const el = e.target.closest('.pc, .mini');
    if (!el || e.target.closest('a')) return;
    if (el.hasAttribute('data-ufo')) { abduct(el); return; }
    if (el.hasAttribute('data-chomp')) { chomp(el); return; }
    if (el.hasAttribute('data-melon')) { splat(el); return; }
    const at = centerOf($('.pc-ava, .mini-ava', el) || el);
    const aura = $('.has-aura', el);
    if (aura) {
      // no hop and flash on this card: they would wash out the flicker
      if (reduced) {
        // no flicker either: the art just swaps in for 2.4 s, as long as the
        // clear look in the flicker (pages.css .zap)
        aura.classList.add('zap');
        clearTimeout(aura.off);
        aura.off = setTimeout(() => aura.classList.remove('zap'), 2400);
      } else {
        flicker(aura);
        if (el.hasAttribute('data-gears')) gears(el);
        fx.burst(at.x, at.y, { n: 24, speed: 4.6, colors: ['#ff3da6', '#b78bff', '#ffd6f0', '#ffffff'] });
      }
      if (el.hasAttribute('data-cheep')) cheep();
      else if (el.hasAttribute('data-crunch')) crunches();
      else sfx.clip(AURA_SOUND, { vol: 0.5 });
      buzz(24);
      if (!once('crew:aura', 500, { x: at.x, y: at.y - 30 }, '+500 AURA')) pop(at.x, at.y - 30, '+AURA', '#ff3da6');
      return;
    }
    el.classList.remove('picked'); void el.offsetWidth; el.classList.add('picked');
    sfx.select(); buzz(8);
    if (!reduced) fx.burst(at.x, at.y, { n: 10, speed: 3.2 });
  });
}

/* ---- GO ---- */
render();
initCore();
initFinder();
initPick();
initStages({ label: s => `Crew HQ · <b>${esc(s.dataset.name)}</b>`, points: 250 });
