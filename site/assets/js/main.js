/* INFOFEST 2026 — front-end logic.
   Content comes from data.js; this file only brings the arcade to life. */

import { SITE } from './data.js';
import { sfx, buzz } from './sfx.js';
import { spriteURL, sheetURL, avatarURL, starTile, icon, seededLevel } from './sprites.js';
import { HeroScene } from './hero.js';
import { Fx } from './fx.js';

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n, len = 2) => String(n).padStart(len, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const eventById = Object.fromEntries(SITE.events.map(e => [e.id, e]));

/* session-scoped save file: score, coins and one-time bonuses */
const store = {
  get(k, fallback) { try { const v = sessionStorage.getItem('if26.' + k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { sessionStorage.setItem('if26.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const fx = new Fx($('#fx'));
let scene = null;

/* ==========================================================================
   SPRITES -> CSS
   ========================================================================== */
function initSprites() {
  const url = (k, v) => root.style.setProperty(k, `url("${v}")`);
  url('--coin-sheet', sheetURL(['coin0', 'coin1', 'coin2', 'coin3'], 4));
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

/* ==========================================================================
   SCORE / HUD
   ========================================================================== */
const state = {
  score: store.get('score', 0),
  coins: new Set(store.get('coins', [])),
  flags: new Set(store.get('flags', [])),
};
let shown = state.score;
let scoreRaf = 0;
let coinTotal = 0;
const BONUS_COINS = 5;
const BRICK_POINTS = 5000;

const save = () => { store.set('score', state.score); store.set('coins', [...state.coins]); store.set('flags', [...state.flags]); };
const rank = s => (s >= 9000 ? 'S' : s >= 6000 ? 'A' : s >= 3500 ? 'B' : s >= 1500 ? 'C' : 'D');

function paintUnlock(boxId, lockId, btnId, have, need, promptText) {
  const box = $(boxId), lockNote = $(lockId), playBtn = $(btnId);
  if (!box || !lockNote || !playBtn) return;
  const unlocked = have >= need;
  box.classList.toggle('is-locked', !unlocked);
  playBtn.disabled = !unlocked;
  playBtn.innerHTML = unlocked ? 'Play' : `${icon('lock')}Locked (${have}/${need})`;
  lockNote.innerHTML = unlocked ? 'Unlocked! Ready to play.' : `${icon('lock')}${promptText}`;
}
function paintBrickLock() {
  paintUnlock(
    '#brick-bonus',
    '#brick-lock',
    '#play-brick',
    state.score,
    BRICK_POINTS,
    `Score ${BRICK_POINTS} points across the site to unlock (${state.score}/${BRICK_POINTS}).`
  );
}
function paintScore() {
  const txt = pad(Math.round(shown), 6);
  $('#score').textContent = txt;
  $('#final-score').textContent = txt;
  $('#final-rank').textContent = state.score ? rank(state.score) : '\u2014';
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
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

function pop(x, y, text, color) {
  const el = document.createElement('p');
  el.className = 'pop';
  el.textContent = text;
  el.style.left = clamp(x, 60, innerWidth - 60) + 'px';
  el.style.top = Math.max(y, 80) + 'px';
  if (color) el.style.color = color;
  $('#pops').append(el);
  setTimeout(() => el.remove(), 1100);
}
function toast(html) {
  $$('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  document.body.append(el);
  setTimeout(() => el.remove(), 2400);
}

/** Add points. `at` = {x, y} in viewport px for the floating "+100". */
function award(points, at, text) {
  const prev = state.score;
  state.score += points;
  save();
  runScore();
  bump($('.hud-score'));
  paintBrickLock();
  if (prev < BRICK_POINTS && state.score >= BRICK_POINTS) {
    setTimeout(() => toast('Brick Blast <b>unlocked!</b>'), 650);
  }
  if (at) pop(at.x, at.y, text ?? `+${points}`);
}
/** Award only the first time `key` happens. */
function once(key, points, at, text) {
  if (state.flags.has(key)) return false;
  state.flags.add(key);
  award(points, at, text);
  return true;
}
const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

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
    if (t && !t.closest('.coin, .tile, #sfx, #pac, .arcade')) sfx.blip();
  }, true);
}

/* ==========================================================================
   BOOT SEQUENCE
   ========================================================================== */
async function boot() {
  const handOver = () => {
    clearTimeout(window.__bootFallback);
    root.classList.remove('is-booting');
    root.classList.add('is-live');
  };
  if (reduced || store.get('booted', false)) { handOver(); return; }
  store.set('booted', true);

  const el = document.createElement('div');
  el.id = 'boot';
  el.innerHTML = `
    <div class="boot-in">
      <pre class="boot-log" aria-hidden="true"></pre>
      <div class="boot-logo"><img src="assets/img/logo-if-640.webp" alt=""></div>
      <div class="boot-bar"><i></i></div>
      <p class="boot-hint">Tap to skip</p>
    </div>`;
  document.body.append(el);

  let skipped = false, wake = null;
  const skip = () => { skipped = true; wake?.(); };
  el.addEventListener('pointerdown', skip, { once: true });
  addEventListener('keydown', skip, { once: true });
  const wait = ms => (skipped ? Promise.resolve() : new Promise(r => { wake = r; setTimeout(r, ms); }));

  const log = $('.boot-log', el);
  const lines = [
    ['INFOFEST BIOS v20.26', '', 300],
    ['RAM CHECK ........ ', '640K OK', 150],
    ['SPRITES .......... ', 'LOADED', 150],
    ['JOYSTICK ......... ', 'READY', 150],
    ['HIGH SCORES ...... ', 'WIPED', 150],
    ['PLAYER 1 ......... ', 'FOUND', 220],
  ];
  await wait(560);
  for (const [a, b, ms] of lines) {
    if (skipped) break;
    log.insertAdjacentHTML('beforeend', `${esc(a)}<b>${esc(b)}</b>\n`);
    sfx.type();
    await wait(ms);
  }
  if (!skipped) {
    $('.boot-logo', el).classList.add('in');
    $('.boot-bar', el).classList.add('go');
    sfx.stage();
    await wait(1050);
  }
  el.classList.add('out');
  handOver();
  sfx.start();
  await sleep(480);
  el.remove();
}

/* ==========================================================================
   HERO
   ========================================================================== */
function initHero() {
  const hero = $('.hero'), inner = $('.hero-inner');
  $('#hero-host').textContent = `${SITE.host} · ${SITE.university}`;
  scene = new HeroScene($('.hero-canvas'), { reduced });

  // Sit the horizon in the gap between the tagline block and the buttons, so
  // the logo floats in the sky and the calls to action stand on the grid.
  // offsetTop ignores transforms, so entrance/parallax animations don't matter.
  const sub = $('.hero-sub'), tag = $('.hero-tag'), cta = $('.hero-cta');
  const topIn = el => { let y = 0; for (; el && el !== hero; el = el.offsetParent) y += el.offsetTop; return y; };
  const placeHorizon = () => {
    const ref = sub.offsetParent ? sub : tag;
    scene.setHorizon((topIn(ref) + ref.offsetHeight + topIn(cta)) / 2 + 2);
  };
  placeHorizon();
  new ResizeObserver(placeHorizon).observe(inner);
  document.fonts?.ready.then(placeHorizon);

  if (!reduced) {
    const tilt = (nx, ny, k) => {
      scene.pointer(nx, ny);
      inner.style.transform = `perspective(1000px) rotateY(${(nx * k).toFixed(2)}deg) rotateX(${(-ny * k * 0.7).toFixed(2)}deg)`;
    };
    if (finePointer) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        tilt(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1, 4);
      });
      hero.addEventListener('pointerleave', () => tilt(0, 0, 0));
    } else if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      // Android: tilt the phone to shift the scene (iOS needs a permission prompt, so we skip it there)
      addEventListener('deviceorientation', e => {
        if (e.gamma == null || e.beta == null) return;
        tilt(clamp(e.gamma / 28, -1, 1), clamp((e.beta - 45) / 28, -1, 1), 6);
      }, { passive: true });
    }
  }

  // tap the trophy (hero on phones, sticker on desktop) for a little wobble
  for (const art of [$('.hero-trophy'), $('#sticker')]) {
    art.addEventListener('click', () => {
      const at = centerOf(art);
      if (!reduced) {
        $('img', art).animate(
          [{ transform: 'none' }, { transform: 'scale(1.12) rotate(-8deg)' }, { transform: 'scale(.95) rotate(6deg)' }, { transform: 'none' }],
          { duration: 460, easing: 'steps(8)' });
        fx.burst(at.x, at.y, { n: 18, speed: 5.5 });
      }
      sfx.select(); buzz(10);
      once('trophy', 100, at);
    });
  }

  const pac = $('#pac');
  pac.addEventListener('click', () => {
    pac.classList.remove('spin'); void pac.offsetWidth; pac.classList.add('spin');
    const at = centerOf(pac);
    fx.burst(at.x, at.y, { n: 14, colors: ['#F5E611', '#F5A80C', '#ff3d3d', '#ffffff'] });
    sfx.coin(); buzz(12);
    once('pac', 250, at, '+250 CHOMP!');
  });
}

function initCountdown() {
  const target = new Date(SITE.start).getTime();
  const els = Object.fromEntries($$('[data-cd]').map(el => [el.dataset.cd, el]));
  const last = {};
  let timer = 0;
  const tick = () => {
    const diff = target - Date.now();
    if (!(diff > 0)) {
      $('#cd-label').textContent = 'Game on!';
      for (const k in els) els[k].textContent = '00';
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    for (const k in v) {
      const txt = pad(v[k]);
      if (last[k] === txt) continue;
      els[k].textContent = txt;
      if (last[k] !== undefined && !reduced) {
        els[k].animate([{ transform: 'translateY(-40%)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'steps(4)' });
      }
      last[k] = txt;
    }
  };
  tick();
  timer = setInterval(tick, 1000);
}

function initTickers() {
  const fill = (el, items) => {
    const half = items.map(t => `<span>${esc(t)}</span>`).join('');
    el.innerHTML = half + half;         // two identical halves = seamless loop
  };
  fill($('#ticker'), ['Registrations open', ...SITE.events.map(e => e.kind), SITE.dateLabel, SITE.host, 'Register now']);
  fill($('#ticker2'), ['Insert coin', 'Player 1 ready?', ...SITE.events.map(e => e.name), 'High score awaits', SITE.dateLabel]);
  const schedTicker = $('#sched-ticker');
  if (schedTicker) fill(schedTicker, Array(4).fill('Schedule is live \u00b7 View stage map'));
}

/* ==========================================================================
   STAGE 01 — ABOUT
   ========================================================================== */
function initAbout() {
  /* [number the reel lands on, label, optional text to show instead] */
  const stats = [
    [SITE.events.length, 'Games to play'],
    [2, 'Days of mayhem'],
    [24, 'Hour hackathon'],
    [112, 'In prize money', '₹1,12,000'],
  ];
  const list = $('#stats');
  /* a long value like ₹1,12,000 needs a smaller size, or it runs off a phone */
  list.innerHTML = stats.map(([n, label, text], i) => `<li class="stat" data-rv style="--rv-i:${i}"><b data-count="${n}"${text ? ` data-text="${esc(text)}"` : ''}>00</b><span>${esc(label)}</span></li>`).join('');

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const b = $('b', e.target), end = +b.dataset.count, final = b.dataset.text || pad(end);
      /* shrink only once the long value lands, so the reel keeps its full size */
      const land = () => { b.textContent = final; if (final.length > 3) b.dataset.wide = ''; };
      if (reduced) { land(); continue; }
      const t0 = performance.now();
      const roll = now => {
        const p = Math.min(1, (now - t0) / 900);
        if (p < 1) b.textContent = pad(Math.floor(Math.random() * 100)); else land();
        if (p < 1) setTimeout(() => requestAnimationFrame(roll), 60);
      };
      requestAnimationFrame(roll);
    }
  }, { threshold: 0.6 });
  $$('.stat', list).forEach(el => io.observe(el));

  // the sticker leans toward the cursor
  const sticker = $('#sticker');
  if (sticker && finePointer && !reduced) {
    const art = sticker.parentElement;
    art.addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      sticker.style.transform = `perspective(800px) rotateY(${nx * 22}deg) rotateX(${-ny * 18}deg)`;
    });
    art.addEventListener('pointerleave', () => { sticker.style.transform = ''; });
  }

  const themeBtn = $('#theme-btn');
  if (themeBtn) {
    const mario = $('.theme-mario', themeBtn);
    themeBtn.addEventListener('click', () => {
      const at = centerOf(themeBtn);
      if (!reduced) {
        if (mario) { mario.classList.remove('jump'); void mario.offsetWidth; mario.classList.add('jump'); }
        fx.burst(at.x, at.y, { n: 16, colors: ['#F5E611', '#ff3da6', '#35c8f0', '#b78bff'] });
      }
      sfx.coin(); buzz(12);
      once('theme', 250, at, '+250 ARCADEVERSE!');
    });
  }
}

/* ==========================================================================
   STAGE 01b — POINTS LADDER (lives inside the About stage)
   ========================================================================== */
function initPoints() {
  const P = SITE.points;
  const byTier = id => SITE.events.filter(e => e.rarity === id);

  $('#points').innerHTML = `
    <header class="pts-head" data-rv>
      <h3>Score table</h3>
      <p>${esc(P.note)}</p>
    </header>
    <div class="pts-grid">
      ${P.tiers.map((t, i) => `
        <article class="pts-card" data-rv style="--c:${t.color};--rv-i:${i % 4}">
          <div class="pts-top"><span class="pts-badge">${icon('shield')}</span><b>${esc(t.name)}</b></div>
          <dl class="pts-rows">
            <div><dt>1st place</dt><dd>${t.first}</dd></div>
            <div><dt>2nd place</dt><dd>${t.second}</dd></div>
            <div><dt>Taking part</dt><dd>${t.part}</dd></div>
          </dl>
          <ul class="pts-evs">${byTier(t.id).map(e => `<li>${esc(e.name)}</li>`).join('') || '<li class="none">\u2014</li>'}</ul>
        </article>`).join('')}
    </div>`;
}

/* ==========================================================================
   STAGE 02 — EVENTS (character-select screen)
   ========================================================================== */
let openEvent = null;
function initEvents() {
  const grid = $('#ev-grid'), screen = $('#ev-screen'), section = $('#events');
  const n = SITE.events.length;
  let cur = -1, userTook = false, inView = false;

  grid.innerHTML = SITE.events.map((e, i) => `
    <button class="tile" type="button" role="option" aria-selected="false" data-i="${i}" style="--c:${e.color}" aria-label="${esc(e.name)}: ${esc(e.kind)}">
      <small>${pad(i + 1)}</small>${icon(e.icon)}<em>${esc(e.code)}</em><b class="p1">P1</b>
    </button>`).join('');
  const tiles = $$('.tile', grid);

  const tierById = Object.fromEntries(SITE.points.tiers.map(t => [t.id, t]));
  const catById = Object.fromEntries(SITE.categories.map(c => [c.id, c]));
  const formById = Object.fromEntries(SITE.registration.forms.map(f => [f.id, f]));
  const tel = p => p.replace(/[^\d+]/g, '');

  const html = (e, i) => {
    const cat = catById[e.category];
    const tier = tierById[e.rarity];
    const form = formById[e.form];
    return `
    <div class="ss-top"><span>P1 select</span><span>${pad(i + 1)}/${pad(n)}</span></div>
    <div class="ss-body">
      <div class="ss-art">
        <div class="ss-rays"></div>
        <span class="ss-no">${pad(i + 1)}</span>
        <div class="ss-icon">${icon(e.icon)}</div>
        <span class="ss-code">${esc((e.type || e.kind).toUpperCase())} // ${esc(e.name)}</span>
      </div>
      <div class="ss-info">
        <p class="ss-cat" style="--c:${cat ? cat.color : 'var(--mute)'}">${esc(cat ? cat.name : '')}</p>
        <h3 class="ss-name">${esc(e.name)}</h3>
        <p class="ss-kind">${esc(e.kind)}</p>
        <p class="ss-blurb">${esc(e.blurb)}</p>
        <ul class="ss-chips">
          <li>${icon('users')}${esc(e.players)}</li>
          <li>${icon('clock')}${esc(e.duration)}</li>
          <!-- the chip's icon is a ₹ already, so the fee text drops its own -->
          <li class="${e.fee === 'Free' ? 'free' : 'paid'}">${icon('rupee')}${esc(e.fee.replace(/^₹\s*/, ''))}</li>
          ${e.cap ? `<li>${icon('flag')}${esc(e.cap)}</li>` : ''}
        </ul>

        <div class="ss-tier">
          ${tier
        ? `<span class="ss-badge" style="--c:${tier.color}">${icon('shield')}${esc(tier.name)}</span>
               <span class="ss-tier-pts"><b>${tier.first}</b> 1st · <b>${tier.second}</b> 2nd · <b>${tier.part}</b> taking part</span>`
        : e.category === 'points'
          ? `<span class="ss-tier-pts">Earns bonus points for your college</span>`
          : `<span class="ss-badge off">${icon('shield')}No tally points</span>
                 <span class="ss-tier-pts">Played for the prize pool only</span>`}
        </div>

        ${e.prize ? `<div class="ss-prize"><span>Prize pool</span><b>${esc(e.prize).replace('₹', '<i class="rs">₹</i>')}</b></div>` : ''}

        ${e.coords.length ? `<ul class="ss-coords">
          <li class="ss-coords-h">${icon('phone')}Coordinators</li>
          ${e.coords.map(c => `<li><b>${esc(c.name)}</b>${c.phone ? `<a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : ''}</li>`).join('')}
        </ul>` : ''}

        ${e.rules.length ? `<details class="ss-rules">
          <summary>${icon('book')}<span>Rules${e.rounds.length ? ' & rounds' : ''}</span><i class="plus" aria-hidden="true"></i></summary>
          <div class="ss-rules-in">
            <ul class="ss-rulist">${e.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
            ${e.rounds.length ? `<ol class="ss-rounds">${e.rounds.map(r => `<li><b>${esc(r.name)}</b><span>${esc(r.detail)}</span></li>`).join('')}</ol>` : ''}
            ${e.judging ? `<p class="ss-judge"><b>Judging.</b> ${esc(e.judging)}</p>` : ''}
          </div>
        </details>` : ''}

        <div class="ss-actions">
          <button class="ss-nav" type="button" data-nav="-1" aria-label="Previous event">${icon('back')}</button>
          ${form && form.url
        ? `<a class="btn" href="${esc(form.url)}" target="_blank" rel="noopener" data-join="${esc(e.id)}">Register${icon('link')}</a>`
        : `<a class="btn" href="#register" data-join="${esc(e.id)}">How to register</a>`}
          <button class="ss-nav" type="button" data-nav="1" aria-label="Next event">${icon('arrow')}</button>
        </div>
        ${form ? `<p class="ss-form-note">Covered by the <b>${esc(form.name)}</b> form · closes ${esc(form.deadline || SITE.registration.deadline)}</p>` : ''}
      </div>
    </div>`;
  };

  function select(i, byUser) {
    i = (i + n) % n;
    if (i === cur) return;
    cur = i;
    const e = SITE.events[i];
    tiles.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    screen.style.setProperty('--c', e.color);
    screen.innerHTML = html(e, i);
    if (!reduced) { screen.classList.remove('swap'); void screen.offsetWidth; screen.classList.add('swap'); }
    if (byUser) {
      if (!userTook) { userTook = true; screen.setAttribute('aria-live', 'polite'); }
      sfx.select(); buzz(8);
      once('ev:' + e.id, 50, centerOf(tiles[i]));
    }
  }

  grid.addEventListener('click', e => {
    const t = e.target.closest('.tile');
    if (t) select(+t.dataset.i, true);
  });
  grid.addEventListener('keydown', e => {
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (!move) return;
    e.preventDefault();
    select(cur + move, true);
    tiles[cur].focus();
  });
  screen.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { select(cur + +nav.dataset.nav, true); return; }
    const join = e.target.closest('[data-join]');
    if (join) {
      // no live form link yet: send them to the register stage and light up
      // the card for the form this event belongs to
      const ev = eventById[join.dataset.join];
      const card = ev && $(`.rf[data-form="${CSS.escape(ev.form)}"]`);
      if (card) {
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      }
    }
  });

  // swipe the screen left / right to change game
  let sx = 0, sy = 0;
  screen.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) select(cur + (dx < 0 ? 1 : -1), true);
  }, { passive: true });

  select(0, false);

  // "Attract mode": cycle through the games while the tile grid is on screen.
  // It stops for good the moment the visitor touches anything here, hovers the
  // screen, or scrolls on to read the details — the copy never changes under them.
  let attract = !reduced, gridSeen = false;
  const stopAttract = () => { attract = false; };
  ['pointerdown', 'keydown', 'focusin'].forEach(t => section.addEventListener(t, stopAttract, { passive: true }));
  screen.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') stopAttract(); });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.15 }).observe(section);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) gridSeen = true;
    else if (gridSeen) stopAttract();
  }, { threshold: 0.2 }).observe(grid);
  setInterval(() => { if (attract && gridSeen && inView && !document.hidden) select(cur + 1, false); }, 3200);

  openEvent = id => {
    const idx = SITE.events.findIndex(e => e.id === id);
    if (idx < 0) return;
    stopAttract();
    if (idx === cur) {
      sfx.select(); buzz(8);
      if (!reduced) { screen.classList.remove('swap'); void screen.offsetWidth; screen.classList.add('swap'); }
    } else {
      select(idx, true);
    }
    screen.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };
}

/* ==========================================================================
   STAGE 03 — SCHEDULE
   ========================================================================== */
function initSchedule() {
  const ready = Boolean(SITE.showSchedule && SITE.schedule.length);
  const dl = $('#schedule .sched-dl');
  if (dl) dl.hidden = !ready;
  const banner = $('.sched-banner');
  if (banner) banner.hidden = !ready;
  if (!ready) {
    const day = n => new Date(new Date(SITE.start).getTime() + n * 864e5)
      .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
    $('#day-tabs').hidden = true;
    $('#schedule .stage-sub').textContent = 'Two days, back to back. The hour-by-hour run is still being locked in.';
    $('#days').innerHTML = `
      <div class="soon frame" data-rv>
        <p class="soon-kicker">Now loading</p>
        <h3 class="soon-title">Coming soon</h3>
        <p class="soon-copy">The full timetable lands here once the core team signs it off. Until then, every event page already lists its own duration and rounds.</p>
        <div class="soon-bar" aria-hidden="true"><i></i></div>
        <ul class="soon-days">
          <li><b>Day 1</b><span>${esc(day(0))}</span></li>
          <li><b>Day 2</b><span>${esc(day(1))}</span></li>
        </ul>
        <div class="soon-cta">
          <a class="btn btn-sm" href="#events">See the events</a>
          <a class="btn btn-sm btn-ghost" href="${esc(SITE.socials.instagram)}" target="_blank" rel="noopener">Follow for updates</a>
        </div>
      </div>`;
    return;
  }
  $('#day-tabs').hidden = false;
  const tabs = $('#day-tabs'), days = $('#days');
  tabs.innerHTML = SITE.schedule.map((d, i) => `
    <button class="day-tab" type="button" role="tab" id="tab-${i}" aria-controls="day-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      ${esc(d.label)}<small>${esc(d.date)}</small>
    </button>`).join('');

  const renderMatrix = d => {
    const totalCols = d.columns.reduce((sum, c) => sum + (c.span || 1), 0);
    const covered = Array.from({ length: d.slots.length }, () => Array(totalCols).fill(false));
    const breakByRow = new Map();
    for (const br of d.breaks || []) {
      breakByRow.set(br.row, br);
      for (let r = br.row; r < br.row + (br.span || 1); r++) {
        covered[r].fill(true);
      }
    }
    const blockAt = new Map();
    for (const bl of d.blocks || []) {
      blockAt.set(`${bl.row}:${bl.col}`, bl);
      for (let r = bl.row; r < bl.row + (bl.span || 1); r++) {
        for (let c = bl.col; c < bl.col + (bl.cspan || 1); c++) covered[r][c] = true;
      }
    }

    const headCols = d.columns.map(c =>
      `<th scope="col" class="mx-room"${c.span > 1 ? ` colspan="${c.span}"` : ''}>${esc(c.label)}</th>`
    ).join('');

    const rowsHtml = d.slots.map((slot, r) => {
      const br = breakByRow.get(r);
      if (br) {
        return `<tr class="mx-break-row">
          <th scope="row" class="mx-time">${esc(slot)}</th>
          <td class="mx-break" colspan="${totalCols}"${br.span > 1 ? ` rowspan="${br.span}"` : ''}><span>${esc(br.title)}</span></td>
        </tr>`;
      }
      let cells = '';
      for (let c = 0; c < totalCols; c++) {
        const bl = blockAt.get(`${r}:${c}`);
        if (bl) {
          const ev = eventById[bl.tag];
          const color = ev?.color || bl.color || '#7d67ad';
          const topType = bl.type || ev?.kind || '';
          const inner = `${topType ? `<span class="tag">${esc(topType)}</span>` : ''}<b>${esc(bl.title)}</b>`;
          cells += `<td class="mx-ev${ev ? ' mx-link' : ''}"${ev ? ` data-ev="${esc(ev.id)}"` : ''}${bl.span > 1 ? ` rowspan="${bl.span}"` : ''}${bl.cspan > 1 ? ` colspan="${bl.cspan}"` : ''} style="--c:${color}">
            ${ev ? `<button type="button" class="mx-btn" aria-label="View ${esc(bl.title)} in Select your game">${inner}</button>` : inner}
          </td>`;
          c += (bl.cspan || 1) - 1;
        } else if (!covered[r][c]) {
          cells += `<td class="mx-empty"></td>`;
        }
      }
      return `<tr><th scope="row" class="mx-time">${esc(slot)}</th>${cells}</tr>`;
    }).join('');

    return `
      <div class="sched-top">
        <span>${esc(d.world)}</span>
        <span>${esc(d.label)} · ${esc(d.date)} · Scroll →</span>
      </div>
      <div class="sched-wrap">
        <table class="mx-table">
          <thead>
            <tr>
              <th scope="col" class="mx-time mx-corner">
                <span class="mx-ax-x">Classroom →</span>
                <span class="mx-ax-y">↓ Time</span>
              </th>
              ${headCols}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
  };

  days.innerHTML = SITE.schedule.map((d, i) => `
    <div class="day frame sched-card" id="day-${i}" role="tabpanel" aria-labelledby="tab-${i}" ${i ? 'hidden' : ''}>
      ${renderMatrix(d)}
    </div>`).join('');

  const tabEls = $$('.day-tab', tabs), panels = $$('.day', days);
  const show = (i, byUser) => {
    if (byUser && tabEls[i]?.getAttribute('aria-selected') === 'true') return;
    tabEls.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    if (!reduced && byUser && panels[i]) {
      panels[i].classList.remove('swap');
      void panels[i].offsetWidth;
      panels[i].classList.add('swap');
    }
    if (byUser) { sfx.select(); once('day:' + i, 50, centerOf(tabEls[i])); }
  };
  tabs.addEventListener('click', e => { const t = e.target.closest('.day-tab'); if (t) show(tabEls.indexOf(t), true); });
  tabs.addEventListener('keydown', e => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    const i = (tabEls.findIndex(t => t.getAttribute('aria-selected') === 'true') + dir + tabEls.length) % tabEls.length;
    show(i, true); tabEls[i].focus();
  });
  days.addEventListener('click', e => {
    const el = e.target.closest('[data-ev]');
    if (el && openEvent) openEvent(el.dataset.ev);
  });
}

/* ==========================================================================
   STAGE 04 — CREW
   ========================================================================== */
function initTeam() {
  const tints = ['#ff3da6', '#35c8f0', '#F5E611', '#5ee6a8', '#F5A80C', '#b78bff', '#ff6b5e', '#5aa9ff'];
  const tel = p => p.replace(/[^\d+]/g, '');
  /* let a long address wrap after the @ and the dots, never mid-word
     and never right before the .in, which would strand it on a line */
  const wrappable = e => {
    const cut = e.lastIndexOf('.');
    const head = cut < 0 ? e : e.slice(0, cut), tail = cut < 0 ? '' : e.slice(cut);
    return esc(head).replace(/[@.]/g, '$&<wbr>') + esc(tail);
  };
  const contact = m => `
    <p class="pc-contact">
      ${m.phone ? `<a href="tel:${esc(tel(m.phone))}">${icon('phone')}<span>${esc(m.phone)}</span></a>` : ''}
      ${m.email ? `<a href="mailto:${esc(m.email)}">${icon('email')}<span>${wrappable(m.email)}</span></a>` : ''}
    </p>`;
  const card = (m, i, slot, level) => {
    const c = tints[i % tints.length];
    const sprite = `<img class="pc-icon" src="${avatarURL(m.name + '|' + m.role + '|' + i, c)}" alt="" width="88" height="88">`;
    const hasPhoto = SITE.showCrewPhotos && m.photo;
    const face = hasPhoto
      ? `${sprite}<img class="photo pc-photo" src="${esc(m.photo)}" alt="${esc(m.name)}" decoding="async">`
      : sprite;
    return `<article class="pc" data-rv style="--c:${c};--rv-i:${i % 4};--d:${-((i * 137) % 900)}ms">
      <div class="pc-top"><span>${slot}</span><span>${level}</span></div>
      <div class="pc-ava${hasPhoto ? ' is-screen' : ''}">${face}</div>
      <h4 class="pc-name">${esc(m.name)}</h4>
      <p class="pc-role">${esc(m.role)}</p>
      ${contact(m)}
    </article>`;
  };
  const { faculty, students, committee = [] } = SITE.team;

  /* the core committee: squads of names, no contact details */
  const squads = !committee.length ? '' : `
    <div class="crew-group">
      <h3 class="crew-title">Party members <small>Core committee</small></h3>
      <ul class="squads">
        ${committee.map((g, i) => `
          <li class="squad" data-rv style="--c:${tints[i % tints.length]};--rv-i:${i % 3}">
            <h4 class="squad-name">${esc(g.name)}</h4>
            <ul class="squad-list${g.cols === 2 ? ' cols-2' : ''}"${g.cols === 2 ? ` style="--rows:${Math.ceil(g.members.length / 2)}"` : ''}>${g.members.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
          </li>`).join('')}
      </ul>
    </div>`;

  $('#crew').innerHTML = `
    <div class="crew-group">
      <h3 class="crew-title">Game masters <small>Faculty coordinators</small></h3>
      <div class="crew-grid gm">${faculty.map((m, i) => card(m, i + 5, 'GM', 'LVL MAX')).join('')}</div>
    </div>
    <div class="crew-group">
      <h3 class="crew-title">Player select <small>Student coordinators</small></h3>
      <div class="crew-grid sc">${students.map((m, i) => card(m, i, 'P' + (i + 1), 'LVL ' + seededLevel(m.name + m.role))).join('')}</div>
    </div>
    ${squads}
    <div class="crew-group">
      <h3 class="crew-title">Co-op mode <small>Event coordinators</small></h3>
      <ul class="hiscore" data-rv>
        ${SITE.events.flatMap(ev => ev.coords.map(c => `
          <li>
            <span class="hs-ev" style="--c:${ev.color}">${esc(ev.name)}<small>${esc(ev.kind)}</small></span>
            <span class="hs-name">${esc(c.name)}</span>
            ${c.phone ? `<a class="hs-tel" href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : '<span class="hs-tel none">\u2014</span>'}
          </li>`)).join('')}
      </ul>
    </div>`;
}

/* ==========================================================================
   STAGE 05 — VENUE
   ========================================================================== */
function initVenue() {
  const v = SITE.venue, radar = $('#radar');
  $('#venue-name').textContent = v.name;
  $('#venue-lines').innerHTML = v.lines.map(esc).join('<br>');
  $('#venue-coords').textContent = v.coords;
  $('#venue-link').href = v.mapLink;
  $('#venue-warps').innerHTML = v.warps.map(w => `<li><b>${esc(w.from)}</b><span>${esc(w.dist)}</span><small>${esc(w.by)}</small></li>`).join('');

  const unlock = $('#radar-unlock');
  unlock.innerHTML = '<span>Tap to explore</span>';
  unlock.addEventListener('click', () => { radar.classList.add('live'); once('map', 100, centerOf(radar)); });
  $('#venue-link').addEventListener('click', e => once('directions', 100, centerOf(e.currentTarget)));

  // the live map only loads when the visitor gets close to this section
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    $('#radar-map').innerHTML = `<iframe title="Map: ${esc(v.name)}, ${esc(v.lines[0])}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${esc(v.mapEmbed)}"></iframe>`;
  }, { rootMargin: '500px 0px' });
  io.observe(radar);
}

/* ==========================================================================
   FINAL STAGE — REGISTER (two Google Forms + QR codes)
   ========================================================================== */
function initRegisterHub() {
  const R = SITE.registration;
  const hub = $('#reg-hub');
  const counts = {};
  for (const e of SITE.events) counts[e.form] = (counts[e.form] || 0) + 1;

  if (!R.open) {
    hub.innerHTML = `
      <div class="reg-closed frame" data-rv>
        <p class="rc-kicker">Game over</p>
        <h3 class="rc-title">Registrations closed</h3>
        <p class="rc-copy">Sign-ups shut on ${esc(R.deadline)}. If you already registered, watch your event's WhatsApp group for everything else.</p>
        <a class="btn btn-ghost" href="${esc(SITE.socials.instagram)}" target="_blank" rel="noopener">Follow for next year</a>
      </div>`;
    return;
  }

  hub.innerHTML = `
    <div class="reg-forms">
      ${R.forms.map((f, i) => {
    const live = !!f.url;
    return `
        <article class="rf frame" data-form="${esc(f.id)}" data-rv style="--c:${f.color};--rv-i:${i}">
          <div class="rf-top"><span>Form ${pad(i + 1)}</span><span>${counts[f.id] || 0} event${counts[f.id] === 1 ? '' : 's'}</span></div>
          <div class="rf-body">
            <div class="rf-head">
              <span class="rf-ico">${icon(f.icon)}</span>
              <div>
                <h3>${esc(f.name)}</h3>
                <p class="rf-kind">${esc(f.kind)}</p>
              </div>
            </div>
            <p class="rf-blurb">${esc(f.blurb)}</p>
            <ol class="rf-steps">${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>

            <div class="rf-go">
              <div class="rf-qr">
                ${live
        ? `<img src="${esc(f.qr)}" alt="QR code for the ${esc(f.name)} registration form" width="150" height="150" loading="lazy">`
        : `<span class="rf-qr-wait">${icon('qr')}<b>QR pending</b></span>`}
                <small>${live ? 'Scan to open' : 'Link coming soon'}</small>
              </div>
              <div class="rf-cta">
                ${live
        ? `<a class="btn btn-start" href="${esc(f.url)}" target="_blank" rel="noopener" data-reg="${esc(f.id)}"><span class="btn-arrow" aria-hidden="true"></span>Open form</a>`
        : `<button class="btn btn-start" type="button" disabled><span class="btn-arrow" aria-hidden="true"></span>Opening soon</button>`}
                <p class="rf-deadline">Closes <b>${esc(f.deadline || R.deadline)}</b></p>
              </div>
            </div>
          </div>
        </article>`;
  }).join('')}
    </div>
    <p class="reg-note" id="reg-note">${esc(R.note)}</p>`;

  hub.addEventListener('click', e => {
    const go = e.target.closest('[data-reg]');
    if (!go) return;
    sfx.coin(); buzz([20, 60, 20]);
    fx.confetti();
    once('reg:' + go.dataset.reg, 2500, centerOf(go), '+2500 PLAYER READY!');
  });
}


/* ==========================================================================
   BONUS — FAQ + mini-game
   ========================================================================== */
function initFaq() {
  // each question gets its own little "cheat code" of d-pad arrows (0 = up, 90 = right…)
  const combos = [[0, 0, 180], [270, 90, 0], [180, 270, 90], [90, 0, 270], [0, 180, 180], [270, 270, 90], [90, 180, 0], [180, 0, 90]];
  $('#faq-list').innerHTML = SITE.faq.map((item, i) => `
    <details class="qa" data-rv style="--rv-i:${i % 3}">
      <summary>
        <span class="keys" aria-hidden="true">${combos[i % combos.length].map(r => `<i style="--r:${r}deg"></i>`).join('')}</span>
        <span>${esc(item.q)}</span>
        <span class="plus" aria-hidden="true"></span>
      </summary>
      <p>${esc(item.a)}</p>
    </details>`).join('');
  $('#faq-list').addEventListener('toggle', e => {
    if (e.target.open) once('faq:' + $$('.qa').indexOf(e.target), 50, centerOf($('summary', e.target)));
  }, true);

  /* the general rules, straight from the brochure */
  $('#rulebook').innerHTML = `
    <h3 class="rb-title" data-rv>General rules</h3>
    <div class="rb-list">
      ${SITE.rules.map((group, i) => `
        <details class="qa rb" data-rv style="--rv-i:${i % 3}">
          <summary>
            <span class="rb-n" aria-hidden="true">${pad(i + 1)}</span>
            <span>${esc(group.title)}</span>
            <span class="plus" aria-hidden="true"></span>
          </summary>
          <ul class="rb-items">${group.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </details>`).join('')}
    </div>`;

  $('#play-bonus').addEventListener('click', async () => {
    if (state.coins.size < BONUS_COINS) {
      toast(`Collect ${BONUS_COINS} coins to unlock (${state.coins.size}/${BONUS_COINS})`);
      return;
    }
    const { openGame } = await import('./game.js');
    openGame({ sfx, buzz, onFinish: points => { if (points > 0) award(points, { x: innerWidth / 2, y: innerHeight / 2 }, `+${points} BONUS`); } });
  });

  $('#play-brick').addEventListener('click', async () => {
    if (state.score < BRICK_POINTS) {
      toast(`Score ${BRICK_POINTS} points to unlock (${state.score}/${BRICK_POINTS})`);
      return;
    }
    const { openBrickBlast } = await import('./brickblast.js');
    openBrickBlast({ sfx, buzz, onFinish: points => { if (points > 0) award(points, { x: innerWidth / 2, y: innerHeight / 2 }, `+${points} BRICK BLAST`); } });
  });
}

/* ==========================================================================
   SPONSORS
   ========================================================================== */
function initSponsors() {
  const section = $('#sponsors');
  if (section) section.hidden = !SITE.showSponsors;
  if (!SITE.showSponsors) return;
  const S = SITE.sponsors;
  const host = $('#sponsors-list');
  if (!S || !host) return;
  const note = $('#sponsors-note');
  if (note && S.note) note.textContent = S.note;
  const tints = ['#F5E611', '#ff3da6', '#35c8f0', '#5ee6a8', '#F5A80C', '#b78bff'];
  host.innerHTML = S.groups.map((g, gi) => {
    const gridCls = g.variant === 'logo' ? 'sp-logos' : g.variant === 'name' ? 'sp-names' : '';
    return `
    <div class="sp-group">
      ${g.title ? `<h3 class="crew-title">${esc(g.title)}</h3>` : ''}
      <div class="sp-grid ${gridCls}">
        ${g.items.map((item, i) => {
          const c = tints[(gi * 2 + i) % tints.length];
          const cls = `sp-card${item.logo || item.image ? ' has-logo' : ''}`;
          const body = `
            ${item.tier ? `<span class="sp-tier">${esc(item.tier)}</span>` : ''}
            ${item.image ? `<div class="sp-media"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>` : ''}
            ${item.logo ? `<div class="sp-logo"><img src="${esc(item.logo)}" alt="${esc(item.name)} logo" loading="lazy"></div>` : ''}
            <h4 class="sp-name">${esc(item.name)}</h4>
            ${item.blurb ? `<p class="sp-blurb">${esc(item.blurb)}</p>` : ''}`;
          return item.url
            ? `<a class="${cls}" href="${esc(item.url)}" target="_blank" rel="noopener" data-rv style="--c:${c};--rv-i:${i % 4}">${body}</a>`
            : `<article class="${cls}" data-rv style="--c:${c};--rv-i:${i % 4}">${body}</article>`;
        }).join('')}
      </div>
    </div>`;
  }).join('');
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
function initFooter() {
  const labels = { website: 'Website', instagram: 'Instagram', threads: 'Threads', x: 'X', youtube: 'YouTube', email: 'Email' };
  const glyph = { website: 'globe' };
  $('#social').innerHTML = Object.entries(SITE.socials).filter(([, href]) => href)
    .map(([k, href]) => `<li><a href="${esc(href)}" aria-label="${labels[k] || k}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon(glyph[k] || k)}</a></li>`).join('');
  $('#preview-note').hidden = !SITE.preview;

  // CONTINUE? 9… 8… 7…
  const num = $('#continue-n');
  let n = 9, seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe($('#over'));
  setInterval(() => {
    if (!seen || document.hidden) return;
    n = n > 0 ? n - 1 : 9;
    num.textContent = n;
    if (n <= 3) sfx.tone(n === 0 ? 220 : 440, 0.07, { vol: 0.04 });
  }, 1000);
}

/* ==========================================================================
   COINS
   ========================================================================== */
function paintCoins() {
  const got = state.coins.size;
  $('#coin-n').textContent = got;
  $('#coin-max').textContent = coinTotal;
  $('#final-coins').textContent = `${got}/${coinTotal}`;
  paintUnlock(
    '#bonus',
    '#bonus-lock',
    '#play-bonus',
    got,
    BONUS_COINS,
    `Collect ${BONUS_COINS} coins across the site to unlock (${got}/${BONUS_COINS} collected).`
  );
}
function initCoins() {
  const coins = $$('.coin');
  coinTotal = coins.length;
  coins.forEach(c => {
    const id = c.dataset.coin;
    if (state.coins.has(id)) { c.remove(); return; }
    c.addEventListener('click', () => {
      if (state.coins.has(id)) return;
      state.coins.add(id);
      const at = centerOf(c);
      c.classList.add('got');
      setTimeout(() => c.remove(), 520);
      fx.burst(at.x, at.y, { n: 16, colors: ['#F5E611', '#F5A80C', '#fffbe0'] });
      sfx.coin(); buzz(14);
      award(200, at);
      bump($('.hud-coins'));
      paintCoins();
      if (state.coins.size === BONUS_COINS) setTimeout(() => toast('Bug Smash <b>unlocked!</b>'), 450);
      if (state.coins.size === coinTotal) setTimeout(() => { toast('All coins! <b>Star power</b>'); award(1000, { x: innerWidth / 2, y: innerHeight / 2 }, '+1000 PERFECT'); starPower(); }, 500);
    });
  });
  paintCoins();
}

/* ==========================================================================
   STAGE NUMBERS
   --------------------------------------------------------------------------
   The numbers in the markup are only a starting point. Hiding a stage (the
   schedule, while we have no timings) would leave a gap in the count, so the
   visible ones get renumbered here instead. Turn the schedule back on and
   everything shifts back on its own.
   ========================================================================== */
function numberStages() {
  let i = 0;
  for (const s of $$('main .stage')) {
    if (s.hidden) continue;
    const num = pad(++i);
    s.dataset.stage = num;
    const badge = $('.stage-num', s);
    if (badge) badge.textContent = num;
    // "Final stage" and "Bonus" are deliberate, so only touch "Stage 0X"
    const tag = $('.stage-tag', s);
    if (tag && /^stage\s*\d+$/i.test(tag.textContent.trim())) tag.textContent = `Stage ${num}`;
  }
}

/* ==========================================================================
   SCROLL: stage tracking, reveals, parallax
   ========================================================================== */
function initStages() {
  const links = $$('.hud-nav a, .deck a');
  const mark = id => links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));

  /* the Events link in the nav and the deck lands on the game card, not on the
     tile grid above it: the grid is the menu, the card is what people came for.
     The href stays #events so the link still highlights with the stage. */
  for (const a of $$('.hud-nav a[href="#events"], .deck a[href="#events"]')) {
    a.addEventListener('click', e => {
      const card = $('#ev-screen');
      if (!card) return;
      e.preventDefault();
      card.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#events');
    });
  }

  // which stage is under the middle of the screen
  const spy = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const s = e.target;
      mark(s.id);
      if (s.id === 'top' || !root.classList.contains('is-live')) continue;
      if (once('stage:' + s.id, 500, { x: innerWidth - 70, y: 96 })) {
        toast(`Stage ${esc(s.dataset.stage)} <b>${esc(s.dataset.name)}</b>`);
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
  $$('[data-rv]').forEach(el => rv.observe(el));

  // scroll-linked bits, one rAF per frame
  const hud = $('#hud'), inner = $('.hero-inner'), nums = $$('.stage-num');
  let queued = false;
  const frame = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    const max = root.scrollHeight - vh;
    hud.style.setProperty('--xp', max > 0 ? (y / max).toFixed(4) : 0);
    if (!reduced) {
      if (y < vh * 1.2) {
        inner.style.translate = `0 ${(y * 0.22).toFixed(1)}px`;
        inner.style.opacity = clamp(1 - y / (vh * 0.85), 0, 1).toFixed(3);
        if (scene) scene.scroll = clamp(y / vh, 0, 1);
      }
      for (const el of nums) {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        el.style.setProperty('--py', ((r.top - vh * 0.3) * -0.1).toFixed(1) + 'px');
      }
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  frame();
}

/* ==========================================================================
   TOUCH / CURSOR JUICE + EASTER EGGS
   ========================================================================== */
function starPower() {
  if (root.classList.contains('star-power')) return;
  root.classList.add('star-power');
  if (scene) scene.power = true;
  fx.confetti(140);
  sfx.power(); buzz([30, 30, 30, 30, 60]);
  setTimeout(() => { root.classList.remove('star-power'); if (scene) scene.power = false; }, 9000);
}

function initJuice() {
  if (reduced) return;
  // every tap throws a few pixels
  addEventListener('pointerdown', e => {
    if (e.target.closest('input, textarea, select, iframe, .arcade, .coin')) return;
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

  // ↑ ↑ ↓ ↓ ← → ← → B A
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let at = 0;
  addEventListener('keydown', e => {
    at = e.key === code[at] ? at + 1 : e.key === code[0] ? 1 : 0;
    if (at === code.length) { at = 0; toast('Cheat code! <b>Star power</b>'); once('konami', 1000, { x: innerWidth / 2, y: innerHeight / 2 }, '+1000 CHEATER'); starPower(); }
  });

  const title = document.title;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '▶ CONTINUE? \u2014 InfoFest 2026' : title; });
}

/* ==========================================================================
   GO
   ========================================================================== */
initSprites();
initSound();
initHero();
initCountdown();
initTickers();
initAbout();
initPoints();
initEvents();
initSchedule();
initSponsors();
numberStages();
initTeam();
initVenue();
initRegisterHub();
initFaq();
initFooter();
initCoins();
initStages();
initJuice();
paintScore();
paintBrickLock();
boot();
