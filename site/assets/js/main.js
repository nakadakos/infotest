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

const save = () => { store.set('score', state.score); store.set('coins', [...state.coins]); store.set('flags', [...state.flags]); };
const rank = s => (s >= 9000 ? 'S' : s >= 6000 ? 'A' : s >= 3500 ? 'B' : s >= 1500 ? 'C' : 'D');

function paintScore() {
  const txt = pad(Math.round(shown), 6);
  $('#score').textContent = txt;
  $('#final-score').textContent = txt;
  $('#final-rank').textContent = state.score ? rank(state.score) : '—';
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
  state.score += points;
  save();
  runScore();
  bump($('.hud-score'));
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
  fill($('#ticker'), ['Registrations open', ...SITE.events.map(e => e.kind), SITE.dateLabel, SITE.host, 'Press start']);
  fill($('#ticker2'), ['Insert coin', 'Player 1 ready?', ...SITE.events.map(e => e.name), 'High score awaits', SITE.dateLabel]);
}

/* ==========================================================================
   STAGE 01 — ABOUT
   ========================================================================== */
function initAbout() {
  const stats = [
    [SITE.events.length, 'Games to play'],
    [SITE.schedule.length, 'Days of mayhem'],
    [24, 'Hour hackathon'],
    [1, 'High score to beat'],
  ];
  const list = $('#stats');
  list.innerHTML = stats.map(([n, label], i) => `<li class="stat" data-rv style="--rv-i:${i}"><b data-count="${n}">00</b><span>${esc(label)}</span></li>`).join('');

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const b = $('b', e.target), end = +b.dataset.count;
      if (reduced) { b.textContent = pad(end); continue; }
      const t0 = performance.now();
      const roll = now => {
        const p = Math.min(1, (now - t0) / 900);
        b.textContent = p < 1 ? pad(Math.floor(Math.random() * 100)) : pad(end);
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
}

/* ==========================================================================
   STAGE 02 — EVENTS (character-select screen)
   ========================================================================== */
function initEvents() {
  const grid = $('#ev-grid'), screen = $('#ev-screen'), section = $('#events');
  const n = SITE.events.length;
  let cur = -1, userTook = false, inView = false;

  grid.innerHTML = SITE.events.map((e, i) => `
    <button class="tile" type="button" role="option" aria-selected="false" data-i="${i}" style="--c:${e.color}" aria-label="${esc(e.name)}: ${esc(e.kind)}">
      <small>${pad(i + 1)}</small>${icon(e.icon)}<em>${esc(e.code)}</em><b class="p1">P1</b>
    </button>`).join('');
  const tiles = $$('.tile', grid);

  const html = (e, i) => `
    <div class="ss-top"><span>P1 select</span><span>${pad(i + 1)}/${pad(n)}</span></div>
    <div class="ss-body">
      <div class="ss-art">
        <div class="ss-rays"></div>
        <span class="ss-no">${pad(i + 1)}</span>
        <div class="ss-icon">${icon(e.icon)}</div>
        <span class="ss-code">${esc(e.code)} // ${esc(e.kind)}</span>
      </div>
      <div class="ss-info">
        <h3 class="ss-name">${esc(e.name)}</h3>
        <p class="ss-kind">${esc(e.kind)}</p>
        <p class="ss-blurb">${esc(e.blurb)}</p>
        <ul class="ss-chips">
          <li>${icon('users')}${esc(e.players)}</li>
          <li>${icon('clock')}${esc(e.duration)}</li>
          <li>${icon('flag')}${esc(e.when)}</li>
        </ul>
        <dl class="ss-stats">
          ${SITE.statLabels.map((label, k) => `
            <div><dt>${esc(label)}</dt>
            <dd class="bar" role="img" aria-label="${e.stats[k]} out of 5">${[0, 1, 2, 3, 4].map(s => `<i class="${s < e.stats[k] ? 'on' : ''}" style="--n:${s + k * 2}"></i>`).join('')}</dd></div>`).join('')}
        </dl>
        <div class="ss-prize"><span>${e.prize ? 'Prize pool' : 'Prize pool · loading'}</span>${e.prize
          ? `<b>${esc(e.prize).replace('₹', '<i class="rs">₹</i>')}</b>`
          : '<b><i class="rs">₹</i><span data-reel>--,---</span></b>'}</div>
        <div class="ss-actions">
          <button class="ss-nav" type="button" data-nav="-1" aria-label="Previous event">${icon('back')}</button>
          <a class="btn" href="#register" data-join="${esc(e.id)}">Join game</a>
          <button class="ss-nav" type="button" data-nav="1" aria-label="Next event">${icon('arrow')}</button>
        </div>
      </div>
    </div>`;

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
      const box = $(`#reg-events input[value="${CSS.escape(join.dataset.join)}"]`);
      if (box) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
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

  // prize reels keep spinning until a real prize is set in data.js
  setInterval(() => {
    if (!inView || document.hidden) return;
    const reel = $('[data-reel]', screen);
    if (reel) reel.textContent = `${pad(Math.floor(Math.random() * 100))},${pad(Math.floor(Math.random() * 1000), 3)}`;
  }, 90);
}

/* ==========================================================================
   STAGE 03 — SCHEDULE
   ========================================================================== */
let timelines = [];
function initSchedule() {
  const tabs = $('#day-tabs'), days = $('#days');
  tabs.innerHTML = SITE.schedule.map((d, i) => `
    <button class="day-tab" type="button" role="tab" id="tab-${i}" aria-controls="day-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      ${esc(d.label)}<small>${esc(d.date)}</small>
    </button>`).join('');

  days.innerHTML = SITE.schedule.map((d, i) => `
    <div class="day" id="day-${i}" role="tabpanel" aria-labelledby="tab-${i}" ${i ? 'hidden' : ''}>
      <h3 class="day-title"><b>${esc(d.world)}</b><span>${esc(d.label)} · ${esc(d.date)}</span></h3>
      <div class="tl">
        <i class="tl-run" aria-hidden="true"></i>
        <ol class="tl-list">
          ${d.items.map(it => {
            const ev = eventById[it.tag];
            return `<li class="tl-item"${ev ? ` style="--c:${ev.color}"` : ''}>
              <time>${esc(it.time)}</time>
              <div>
                <h4>${esc(it.title)}</h4>
                <p>${esc(it.note)}</p>
                <div class="tl-meta">${ev ? `<span class="tag">${esc(ev.code)}</span>` : ''}<span class="where">${icon('pin')}${esc(it.where)}</span></div>
              </div>
            </li>`;
          }).join('')}
        </ol>
      </div>
    </div>`).join('');

  const tabEls = $$('.day-tab', tabs), panels = $$('.day', days);
  const show = (i, byUser) => {
    tabEls.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    updateTimelines();
    if (byUser) { sfx.select(); once('day:' + i, 50, centerOf(tabEls[i])); }
  };
  tabs.addEventListener('click', e => { const t = e.target.closest('.day-tab'); if (t) show(tabEls.indexOf(t), true); });
  tabs.addEventListener('keydown', e => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    const i = (tabEls.findIndex(t => t.getAttribute('aria-selected') === 'true') + dir + tabEls.length) % tabEls.length;
    show(i, true); tabEls[i].focus();
  });

  timelines = $$('.tl', days).map(tl => ({ tl, items: $$('.tl-item', tl) }));
}

/* the progress beam + mascot follow the scroll down each day's timeline */
function updateTimelines() {
  const anchor = innerHeight * 0.58;
  for (const { tl, items } of timelines) {
    if (!tl.offsetParent) continue;
    const r = tl.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const p = reduced ? 1 : clamp((anchor - r.top) / r.height, 0, 1);
    tl.style.setProperty('--p', p.toFixed(4));
    const y = r.height * p;
    for (const it of items) it.classList.toggle('on', it.offsetTop + 14 <= y);
  }
}

/* ==========================================================================
   STAGE 04 — CREW
   ========================================================================== */
function initTeam() {
  const tints = ['#ff3da6', '#35c8f0', '#F5E611', '#5ee6a8', '#F5A80C', '#b78bff', '#ff6b5e', '#5aa9ff'];
  const card = (m, i, slot, level) => {
    const c = tints[i % tints.length];
    const face = m.photo
      ? `<img class="photo" src="${esc(m.photo)}" alt="" loading="lazy">`
      : `<img src="${avatarURL(m.name + '|' + m.role + '|' + i, c)}" alt="" width="88" height="88">`;
    return `<article class="pc" data-rv style="--c:${c};--rv-i:${i % 4};--d:${-((i * 137) % 900)}ms">
      <div class="pc-top"><span>${slot}</span><span>${level}</span></div>
      <div class="pc-ava">${face}</div>
      <h4 class="pc-name">${esc(m.name)}</h4>
      <p class="pc-role">${esc(m.role)}</p>
    </article>`;
  };
  const ord = k => ['1st', '2nd', '3rd'][k] || `${k + 1}th`;
  const { masters, core, coordinators } = SITE.team;

  $('#crew').innerHTML = `
    <div class="crew-group">
      <h3 class="crew-title">Game masters <small>Faculty coordinators</small></h3>
      <div class="crew-grid gm">${masters.map((m, i) => card(m, i + 5, 'GM', 'LVL MAX')).join('')}</div>
    </div>
    <div class="crew-group">
      <h3 class="crew-title">Player select <small>Core team</small></h3>
      <div class="crew-grid">${core.map((m, i) => card(m, i, 'P' + (i + 1), 'LVL ' + seededLevel(m.name + m.role))).join('')}</div>
    </div>
    <div class="crew-group">
      <h3 class="crew-title">Co-op mode <small>Event coordinators</small></h3>
      <ol class="hiscore" data-rv>
        ${coordinators.map((m, i) => {
          const ev = eventById[m.event];
          return `<li><span class="hs-rank">${ord(i)}</span><span class="hs-name">${esc(m.name)}</span>${ev ? `<span class="hs-ev" style="--c:${ev.color}">${esc(ev.name)}</span>` : ''}</li>`;
        }).join('')}
      </ol>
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
   FINAL STAGE — REGISTER
   ========================================================================== */
function initRegister() {
  const R = SITE.registration;
  const form = $('#reg-form'), ticket = $('#ticket'), err = $('#reg-error'), submit = $('#reg-submit');
  const chips = $('#reg-events');
  const demo = !R.endpoint;

  chips.innerHTML = SITE.events.map(e => `
    <label class="chip" style="--c:${e.color}">
      <input type="checkbox" name="events" value="${esc(e.id)}">
      <span>${icon(e.icon)}${esc(e.name)}</span>
    </label>`).join('');

  $('#reg-note').innerHTML = esc(R.feeNote) + (demo ? '<br><b>Demo mode — sign-ups are not being saved yet.</b>' : '');

  if (R.upi?.id) {
    const pay = $('#reg-pay');
    pay.hidden = false;
    pay.innerHTML = `Pay <b>${esc(R.upi.amount || 'the entry fee')}</b> by UPI to <b>${esc(R.upi.id)}</b>${R.upi.payee ? ` (${esc(R.upi.payee)})` : ''}, then enter the transaction ID.
      <label class="f"><span>UPI transaction ID</span><input name="txn" type="text" maxlength="40" required placeholder="12-digit reference"></label>`;
  }

  // squad-size stepper
  const sizeOut = $('#size-out'), sizeIn = form.elements.size;
  $('.stepper', form).addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    const v = clamp(+sizeIn.value + +b.dataset.step, 1, R.maxTeamSize || 4);
    sizeIn.value = v; sizeOut.textContent = v;
  });

  const fail = (msg, el) => {
    err.textContent = msg; err.hidden = false;
    sfx.error(); buzz([30, 40, 30]);
    if (el) { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); el.focus?.({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); }
  };
  form.addEventListener('input', e => { e.target.classList?.remove('bad'); err.hidden = true; });
  chips.addEventListener('change', () => { $('.f-events', form).classList.remove('bad'); err.hidden = true; });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = form.elements;
    const val = k => f[k].value.trim();
    const picked = $$('input[name="events"]:checked', form).map(i => eventById[i.value]);

    if (val('name').length < 2) return fail('Enter your name, player.', f.name);
    if (val('college').length < 2) return fail('Which college are you from?', f.college);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) return fail('That email looks off.', f.email);
    if (val('phone').replace(/\D/g, '').length < 10) return fail('Enter a 10-digit phone number.', f.phone);
    if (!picked.length) return fail('Pick at least one game.', $('.f-events', form));
    if (f.txn && val('txn').length < 6) return fail('Enter your UPI transaction ID.', f.txn);

    const data = {
      ticket: 'IF26-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
      name: val('name'), college: val('college'), email: val('email'), phone: val('phone'),
      events: picked.map(p => p.name + ' (' + p.kind + ')').join(', '),
      team: val('team'), size: f.size.value,
      txn: f.txn ? val('txn') : '',
    };

    submit.disabled = true; submit.classList.add('loading');
    $('span', submit).textContent = 'Inserting…';
    try {
      if (val('website')) await sleep(700);                 // spam trap tripped: pretend, save nothing
      else if (demo) await sleep(900);
      else {
        // text/plain keeps this a "simple" request, which Google Apps Script accepts cross-origin
        const res = await fetch(R.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
        const out = await res.json();
        if (!out.ok) throw new Error(out.error || 'rejected');
      }
      showTicket(data);
    } catch (ex) {
      console.error('Registration failed', ex);
      fail('Connection lost — your sign-up was not saved. Try again.');
    } finally {
      submit.disabled = false; submit.classList.remove('loading');
      $('span', submit).textContent = 'Insert coin';
    }
  });

  function showTicket(d) {
    form.hidden = true;
    ticket.hidden = false;
    ticket.innerHTML = `
      <p class="ticket-kicker">Player registered!</p>
      <div class="ticket">
        <header><b>InfoFest 2026</b><span>Admit one</span></header>
        <h3>${esc(d.name)}</h3>
        <dl>
          <dt>Ticket</dt><dd>${esc(d.ticket)}</dd>
          <dt>Games</dt><dd>${esc(d.events)}</dd>
          <dt>Squad</dt><dd>${esc(d.team || 'Solo run')} · ${esc(d.size)} player${d.size === '1' ? '' : 's'}</dd>
          <dt>College</dt><dd>${esc(d.college)}</dd>
        </dl>
        <div class="barcode"></div>
        ${demo ? '<p class="ticket-demo">Demo mode — this sign-up was not saved</p>' : ''}
      </div>
      <p class="ticket-tip">${demo ? 'This is a preview of the confirmation. Connect the Google Sheet to start saving real sign-ups.' : 'Screenshot this ticket and keep it handy for check-in.'}</p>
      <button class="btn btn-ghost" type="button" id="reg-again">Add another player</button>`;
    $('#reg-again').addEventListener('click', () => {
      form.reset(); sizeIn.value = 1; sizeOut.textContent = 1;
      ticket.hidden = true; form.hidden = false;
      $('#register').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
    ticket.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    fx.confetti(); sfx.win(); buzz([20, 60, 20, 60, 40]);
    once('registered', 5000, { x: innerWidth / 2, y: innerHeight / 2 }, '+5000 PLAYER READY!');
  }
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

  $('#play-bonus').addEventListener('click', async () => {
    const { openGame } = await import('./game.js');
    openGame({ sfx, buzz, onFinish: points => { if (points > 0) award(points, { x: innerWidth / 2, y: innerHeight / 2 }, `+${points} BONUS`); } });
  });
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
function initFooter() {
  const labels = { instagram: 'Instagram', linkedin: 'LinkedIn', email: 'Email' };
  $('#social').innerHTML = Object.entries(SITE.socials).filter(([, href]) => href)
    .map(([k, href]) => `<li><a href="${esc(href)}" aria-label="${labels[k] || k}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon(k)}</a></li>`).join('');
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
  $('#coin-n').textContent = state.coins.size;
  $('#coin-max').textContent = coinTotal;
  $('#final-coins').textContent = `${state.coins.size}/${coinTotal}`;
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
      if (state.coins.size === coinTotal) setTimeout(() => { toast('All coins! <b>Star power</b>'); award(1000, { x: innerWidth / 2, y: innerHeight / 2 }, '+1000 PERFECT'); starPower(); }, 500);
    });
  });
  paintCoins();
}

/* ==========================================================================
   SCROLL: stage tracking, reveals, parallax
   ========================================================================== */
function initStages() {
  const links = $$('.hud-nav a, .deck a');
  const mark = id => links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));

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
    updateTimelines();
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
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '▶ CONTINUE? — InfoFest 2026' : title; });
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
initEvents();
initSchedule();
initTeam();
initVenue();
initRegister();
initFaq();
initFooter();
initCoins();
initStages();
initJuice();
paintScore();
boot();
