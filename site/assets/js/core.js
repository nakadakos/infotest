/* INFOFEST 2026 -- the shared arcade runtime.

   Every page runs this: the HUD score and coins, the sound button, toasts and
   score pops, the particle layer, scroll reveals, the footer, the cheat code
   and the all-coins victory screen. Each page's own script (main.js, crew.js,
   gallery.js) imports what it needs from here and calls initCore() first.

   Score, coins and one-time bonuses live in sessionStorage, so they carry
   across the pages for as long as the tab stays open. */

import { SITE } from './data.js';
import { sfx, buzz } from './sfx.js';
import { spriteURL, sheetURL, starTile, icon } from './sprites.js';
import { Fx } from './fx.js';
import { GALLERY, CREW_PHOTOS } from './photos.js';

export { SITE, sfx, buzz, icon };

export const root = document.documentElement;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n, len = 2) => String(n).padStart(len, '0');
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

/** Which page this is: 'home', 'crew' or 'gallery', from <body data-page>. */
export const page = document.body.dataset.page || 'home';
/** A link to a spot on the home page that works from every page. */
export const home = hash => (page === 'home' ? hash : './' + hash);

/* session-scoped save file: score, coins and one-time bonuses */
export const store = {
  get(k, fallback) { try { const v = sessionStorage.getItem('if26.' + k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { sessionStorage.setItem('if26.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

export const fx = new Fx($('#fx'));

/* ==========================================================================
   PHOTOS
   --------------------------------------------------------------------------
   Crew portraits and Hall of Fame photos come from photos.js, which
   tools/build_photos.py writes. See the README, "Adding photos".
   ========================================================================== */
/** "Graça Fernandes (Treasurer)" -> "graca-fernandes": how a photo file is matched to a name. */
export const slug = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** A crew member's photo as { src, cut }, or null. `cut` means a cut-out on a
    transparent background. A `photo:` in data.js wins (those are cut-outs),
    then a file from photos/crew/. showCrewPhotos: false turns them all off. */
export function photoOf(name, own) {
  if (SITE.showCrewPhotos === false) return null;
  if (own) return { src: own, cut: true };
  return CREW_PHOTOS[slug(name)] || null;
}

const YEAR_TINTS = ['#ff3da6', '#35c8f0', '#F5E611', '#5ee6a8', '#b78bff', '#F5A80C'];
/** The past fests for the Hall of Fame: every year in data.js plus any year
    that has photos, newest first, each with its photos and a colour. */
export function galleryYears() {
  const meta = new Map((SITE.gallery?.years || []).map(y => [String(y.year), y]));
  const all = new Set([...meta.keys(), ...Object.keys(GALLERY)]);
  return [...all].sort((a, b) => b - a).map((year, i) => {
    const m = meta.get(year) || {};
    const photos = GALLERY[year] || [];
    return { ...m, year, title: m.title || `InfoFest ${year}`, photos, count: photos.length, color: m.color || YEAR_TINTS[i % YEAR_TINTS.length] };
  });
}

/* ==========================================================================
   COINS AND BONUS GAMES
   --------------------------------------------------------------------------
   Every coin on the site, in the order the coin log shows them. Each one is a
   <button class="coin" data-coin="..."> in one of the pages; `where` is what
   the coin log calls that spot and `href` is how to get there. To move a
   coin, move its button. To add one, add a button and a line here.
   ========================================================================== */
export const COINS = [
  { id: 'hero', where: 'Title screen', href: home('#top') },
  { id: 'about', where: 'How to play', href: home('#about') },
  { id: 'events', where: 'Select your game', href: home('#events') },
  { id: 'schedule', where: 'Stage map', href: home('#schedule') },
  { id: 'venue', where: 'World map', href: home('#venue') },
  { id: 'register', where: 'Insert coin', href: home('#register') },
  { id: 'faq', where: 'Cheat codes', href: home('#faq') },
  { id: 'footer', where: 'Game over', href: home('#over') },
  { id: 'team', where: 'Crew HQ', href: 'crew' },
  { id: 'archive', where: 'Hall of Fame', href: 'gallery', off: SITE.showGallery === false },
].filter(c => !c.off);

/** The bonus games, and how many coins each cabinet needs before it powers on. */
export const GAMES = [
  { id: 'bugsmash', name: 'Bug Smash', need: 3 },
  { id: 'brickblast', name: 'Brick Blast', need: 6 },
];

const coinIds = new Set(COINS.map(c => c.id));

/* ==========================================================================
   SCORE / HUD
   ========================================================================== */
export const state = {
  score: store.get('score', 0),
  coins: new Set(store.get('coins', []).filter(id => coinIds.has(id))),
  flags: new Set(store.get('flags', [])),
};
let shown = state.score;
let scoreRaf = 0;

export const save = () => { store.set('score', state.score); store.set('coins', [...state.coins]); store.set('flags', [...state.flags]); };
export const rank = s => (s >= 9000 ? 'S' : s >= 6000 ? 'A' : s >= 3500 ? 'B' : s >= 1500 ? 'C' : 'D');

/* anything that shows the score or coins can watch for changes */
const watchers = new Set();
/** Call `fn(state)` now, and again whenever the score or the coins change. */
export function watch(fn) { watchers.add(fn); fn(state); }
const changed = () => watchers.forEach(fn => fn(state));

function paintScore() {
  const txt = pad(Math.round(shown), 6);
  $('#score').textContent = txt;
  const final = $('#final-score'), r = $('#final-rank');
  if (final) final.textContent = txt;
  if (r) r.textContent = state.score ? rank(state.score) : '—';
}
function runScore() {
  if (scoreRaf) return;
  const step = () => {
    const diff = state.score - shown;
    if (Math.abs(diff) < 1 || reduced) { shown = state.score; paintScore(); scoreRaf = 0; return; }
    shown += Math.sign(diff) * Math.max(1, Math.abs(diff) * 0.16);
    paintScore();
    scoreRaf = requestAnimationFrame(step);
  };
  scoreRaf = requestAnimationFrame(step);
}
export function bump(el) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

export function pop(x, y, text, color) {
  const el = document.createElement('p');
  el.className = 'pop';
  el.textContent = text;
  el.style.left = clamp(x, 60, innerWidth - 60) + 'px';
  el.style.top = Math.max(y, 80) + 'px';
  if (color) el.style.color = color;
  $('#pops').append(el);
  setTimeout(() => el.remove(), 1100);
}
export function toast(html) {
  $$('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  document.body.append(el);
  setTimeout(() => el.remove(), 2400);
}

/** Add points. `at` = {x, y} in viewport px for the floating "+100". */
export function award(points, at, text) {
  state.score += points;
  save();
  runScore();
  bump($('.hud-score'));
  if (at) pop(at.x, at.y, text ?? `+${points}`);
  changed();
}
/** Award only the first time `key` happens. */
export function once(key, points, at, text) {
  if (state.flags.has(key)) return false;
  state.flags.add(key);
  award(points, at, text);
  return true;
}
/** Remember a one-time thing (an unlocked cabinet, say) without awarding points. */
export function setFlag(key) {
  if (state.flags.has(key)) return;
  state.flags.add(key);
  save();
  changed();
}

/* ==========================================================================
   SPRITES -> CSS
   ========================================================================== */
function initSprites() {
  const url = (k, v) => root.style.setProperty(k, `url("${v}")`);
  url('--coin-sheet', sheetURL(['coin0', 'coin1', 'coin2', 'coin3'], 4));
  url('--coin-ghost', spriteURL('coinGhost', 4));
  url('--stars', starTile());
  url('--spr-term', spriteURL('term', 4));
  url('--spr-star', spriteURL('star', 4));
  url('--spr-heart', spriteURL('heart', 4));
  if (finePointer) {
    root.style.setProperty('--cur', `url("${spriteURL('cursor', 2)}") 0 0, auto`);
    root.style.setProperty('--cur-hot', `url("${spriteURL('cursorHot', 2)}") 0 0, pointer`);
  }
  $$('[data-sprite]').forEach(el => { el.style.backgroundImage = `url("${spriteURL(el.dataset.sprite, 6)}")`; });
}

function initSound() {
  const btn = $('#sfx');
  const sync = () => btn.setAttribute('aria-pressed', String(sfx.on));
  sync();
  btn.addEventListener('click', () => {
    sfx.set(!sfx.on);
    sync();
    toast(sfx.on ? 'Sound <b>on</b>' : 'Sound <b>off</b>');
  });
  // a soft blip on ordinary buttons and links; special controls play their own sound
  document.addEventListener('click', e => {
    const t = e.target.closest('a, button, summary, .chip');
    if (t && !t.closest('.coin, .tile, #sfx, #pac, .arcade, [data-nosfx]')) sfx.blip();
  }, true);
}

/* ==========================================================================
   COINS
   ========================================================================== */
function paintCoins() {
  const got = state.coins.size, total = COINS.length;
  $('#coin-n').textContent = got;
  $('#coin-max').textContent = total;
  const final = $('#final-coins');
  if (final) final.textContent = `${got}/${total}`;
  const hud = $('.hud-coins');
  hud.classList.toggle('is-full', got >= total);
  hud.setAttribute('aria-label', `Coins: ${got} of ${total}. Open the bonus games`);
}

/** The toast after each coin: what the coins are for and how close the next unlock is. */
function coinNews(got) {
  const total = COINS.length;
  const opened = GAMES.find(g => g.need === got);
  if (opened) return `${esc(opened.name)} <b>unlocked!</b>`;
  const next = GAMES.find(g => g.need > got);
  if (next) return `Coin ${got}/${total} · <b>${next.need - got}</b> more for ${esc(next.name)}`;
  return `Coin ${got}/${total} · <b>${total - got}</b> more for a perfect run`;
}

function collect(id, el) {
  if (state.coins.has(id)) return;
  state.coins.add(id);
  save();
  const at = centerOf(el);
  el.classList.add('got');
  setTimeout(() => el.remove(), 520);
  fx.burst(at.x, at.y, { n: 16, colors: ['#F5E611', '#F5A80C', '#fffbe0'] });
  buzz(14);
  const all = state.coins.size >= COINS.length;
  // the fanfare is scheduled right here inside the tap, which phones insist on
  if (all) victory(); else sfx.coin();
  award(200, at);
  bump($('.hud-coins'));
  paintCoins();
  if (!all) setTimeout(() => toast(coinNews(state.coins.size)), 380);
}

function initCoins() {
  for (const c of $$('.coin')) {
    const id = c.dataset.coin;
    if (!coinIds.has(id) || state.coins.has(id)) { c.remove(); continue; }
    c.addEventListener('click', () => collect(id, c));
  }
  paintCoins();
}

/* ==========================================================================
   ALL COINS: the victory screen, the fanfare and the fireworks
   ========================================================================== */
function victory() {
  const played = sfx.fanfare();
  starPower({ quiet: true });
  fireworks();
  showWin(played);
  // the perfect-run bonus lands on the big chord
  setTimeout(() => award(1000, { x: innerWidth / 2, y: innerHeight * 0.24 }, '+1000 PERFECT'), 2100);
}

export function fireworks() {
  if (reduced) return;
  const sets = [
    ['#F5E611', '#fff7a8', '#F5A80C'],
    ['#ff3da6', '#ffb3e0', '#ffffff'],
    ['#35c8f0', '#9fe8ff', '#ffffff'],
    ['#5ee6a8', '#e9fff4', '#F5E611'],
    ['#b78bff', '#ff3da6', '#ffffff'],
  ];
  // one shell on each strong beat of the fanfare (a sixteenth is 110 ms)
  [0, 7, 12, 16, 19, 21, 23, 26].forEach((beat, i) => setTimeout(() => {
    fx.firework(innerWidth * (0.12 + Math.random() * 0.76), innerHeight * (0.12 + Math.random() * 0.36), sets[i % sets.length]);
  }, 90 + beat * 110));
  setTimeout(() => fx.confetti(170), 90 + 19 * 110);
}

function showWin(played) {
  $('.win')?.remove();
  const total = COINS.length;
  const back = document.activeElement;
  const el = document.createElement('div');
  el.className = 'win';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'win-title');
  el.innerHTML = `
    <div class="win-box frame">
      <p class="win-kicker"><i></i>Perfect run<i></i></p>
      <h2 class="px-title win-title" id="win-title"><span data-text="All coins!">All coins!</span></h2>
      <ul class="win-coins" aria-hidden="true">${COINS.map((_, i) => `<li style="--i:${i}"></li>`).join('')}</ul>
      <p class="win-copy">You found all ${total} coins hidden around InfoFest. <b>+1000 bonus</b>, and ${GAMES.every(g => state.flags.has('unlock:' + g.id)) ? 'both bonus games are powered up and waiting' : 'both bonus cabinets are ready for your coins'}.</p>
      <div class="win-cta">
        <a class="btn btn-start" href="${home('#arcade')}" data-win="go"><span class="btn-arrow" aria-hidden="true"></span>Play bonus games</a>
        <button class="btn btn-ghost" type="button" data-win="close">Keep exploring</button>
      </div>
      ${played ? '' : `<button class="win-tune" type="button" data-win="tune" data-nosfx>${icon('soundOn')}<span>Play the victory tune</span></button>`}
    </div>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  $('[data-win="go"]', el).focus({ preventScroll: true });

  const close = () => {
    if (!el.isConnected || el.classList.contains('out')) return;
    el.classList.add('out');
    removeEventListener('keydown', onKey);
    setTimeout(() => el.remove(), reduced ? 0 : 260);
    if (back?.isConnected) back.focus({ preventScroll: true });
  };
  const onKey = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {                       // keep Tab inside the box
      const f = $$('a, button', el);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  addEventListener('keydown', onKey);
  el.addEventListener('click', e => {
    const act = e.target.closest('[data-win]')?.dataset.win;
    if (act === 'tune') {
      // asked for by name: play it once, without changing their sound setting
      const was = sfx.on;
      sfx.on = true;
      sfx.fanfare({ delay: 0.02 });
      sfx.on = was;
      return;
    }
    if (act === 'go' || act === 'close' || e.target === el) close();
  });
}

/* ==========================================================================
   STAR POWER (all coins, or the cheat code)
   ========================================================================== */
const starHooks = new Set();
/** Pages with their own effects (the hero scene) can join in: fn(true|false). */
export const onStarPower = fn => starHooks.add(fn);

export function starPower({ quiet = false } = {}) {
  if (root.classList.contains('star-power')) return;
  root.classList.add('star-power');
  starHooks.forEach(fn => fn(true));
  if (!quiet) { fx.confetti(140); sfx.power(); }
  buzz([30, 30, 30, 30, 60]);
  setTimeout(() => { root.classList.remove('star-power'); starHooks.forEach(fn => fn(false)); }, 9000);
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
function initFooter() {
  const labels = { website: 'Website', instagram: 'Instagram', threads: 'Threads', x: 'X', youtube: 'YouTube', email: 'Email' };
  const glyph = { website: 'globe' };
  const social = $('#social');
  if (social) {
    social.innerHTML = Object.entries(SITE.socials).filter(([, href]) => href)
      .map(([k, href]) => `<li><a href="${esc(href)}" aria-label="${labels[k] || k}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon(glyph[k] || k)}</a></li>`).join('');
  }
  const note = $('#preview-note');
  if (note) note.hidden = !SITE.preview;

  // CONTINUE? 9... 8... 7...
  const num = $('#continue-n'), over = $('#over');
  if (!num || !over) return;
  let n = 9, seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(over);
  setInterval(() => {
    if (!seen || document.hidden) return;
    n = n > 0 ? n - 1 : 9;
    num.textContent = n;
    if (n <= 3) sfx.tone(n === 0 ? 220 : 440, 0.07, { vol: 0.04 });
  }, 1000);
}

/* ==========================================================================
   SCROLL: stage tracking, reveals, the HUD's XP bar
   --------------------------------------------------------------------------
   `label(section)` is the toast shown the first time a stage scrolls into
   view; `onScroll(y, vh)` lets a page add its own scroll effects.
   ========================================================================== */
export function initStages({ label, points = 500, onScroll } = {}) {
  const links = $$('.hud-nav a, .deck a');
  const mark = id => links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
  const say = label || (s => `Stage ${esc(s.dataset.stage)} <b>${esc(s.dataset.name)}</b>`);

  // which stage is under the middle of the screen
  const spy = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const s = e.target;
      if (page === 'home') mark(s.id);
      if (s.id === 'top' || !root.classList.contains('is-live')) continue;
      const key = page === 'home' ? 'stage:' + s.id : `stage:${page}:${s.id}`;
      if (once(key, points, { x: innerWidth - 70, y: 96 })) {
        toast(say(s));
        sfx.stage();
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('[data-stage]').forEach(s => spy.observe(s));

  // reveal on scroll + decode the stage titles
  const scramble = el => {
    const text = el.textContent, glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#<>/[]{}=+*?';
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 650), k = Math.floor(p * text.length);
      let out = text.slice(0, k);
      for (let i = k; i < text.length; i++) out += text[i] === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0];
      el.textContent = out; el.dataset.text = out;
      if (p < 1) requestAnimationFrame(step); else { el.textContent = text; el.dataset.text = text; }
    };
    requestAnimationFrame(step);
  };
  const rv = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      rv.unobserve(e.target);
      e.target.classList.add('in');
      const title = $('.px-title > span', e.target);
      if (title && !reduced) scramble(title);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  reveal = el => rv.observe(el);
  $$('[data-rv]').forEach(el => rv.observe(el));

  // scroll-linked bits, one rAF per frame
  const hud = $('#hud'), nums = $$('.stage-num');
  let queued = false;
  const frame = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    const max = root.scrollHeight - vh;
    hud.style.setProperty('--xp', max > 0 ? (y / max).toFixed(4) : 0);
    if (reduced) return;
    onScroll?.(y, vh);
    for (const el of nums) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      el.style.setProperty('--py', ((r.top - vh * 0.3) * -0.1).toFixed(1) + 'px');
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  frame();
}
/** Watch elements added after initStages() ran (a page re-rendering a list). */
export let reveal = el => el.classList.add('in');

/* ==========================================================================
   TOUCH / CURSOR JUICE + EASTER EGGS
   ========================================================================== */
function initJuice() {
  if (reduced) return;
  // every tap throws a few pixels
  addEventListener('pointerdown', e => {
    if (e.target.closest('input, textarea, select, iframe, .arcade, .coin, .lb')) return;
    fx.burst(e.clientX, e.clientY, { n: 6, speed: 2.6, size: 4, life: 20 });
  }, { passive: true });

  // desktop: a glitter trail behind the cursor
  if (finePointer) {
    let last = 0;
    addEventListener('pointermove', e => {
      const now = performance.now();
      if (now - last < 34) return;
      last = now;
      fx.trail(e.clientX, e.clientY);
    }, { passive: true });
  }

  // up up down down left right left right B A
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let at = 0;
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea')) return;
    at = e.key === code[at] ? at + 1 : e.key === code[0] ? 1 : 0;
    if (at === code.length) { at = 0; toast('Cheat code! <b>Star power</b>'); once('konami', 1000, { x: innerWidth / 2, y: innerHeight / 2 }, '+1000 CHEATER'); starPower(); }
  });

  const title = document.title;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '▶ CONTINUE? — InfoFest 2026' : title; });
}

/* ==========================================================================
   GO -- every page calls this first
   ========================================================================== */
export function initCore() {
  // links to the Hall of Fame disappear while it is switched off in data.js
  if (SITE.showGallery === false) $$('[data-if="gallery"]').forEach(el => { el.hidden = true; });
  initSprites();
  initSound();
  initFooter();
  initCoins();
  initJuice();
  paintScore();
}
