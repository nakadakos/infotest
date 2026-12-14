/* INFOFEST 2026 -- the home page.
   Content comes from data.js. The arcade runtime every page shares (score,
   coins, sound, reveals, the footer, the all-coins victory) lives in core.js;
   this file builds the home page's sections, the warp zone to the Crew and
   Hall of Fame pages, and the bonus round, where coins power the cabinets. */

import {
  SITE, sfx, buzz, icon, root, $, $$, esc, pad, clamp, sleep, reduced, finePointer, centerOf,
  store, fx, COINS, GAMES, state, award, once, setFlag, watch, toast, initStages, initCore,
  onStarPower, photoOf, galleryYears, slug,
} from './core.js';
import { avatarURL, spriteURL } from './sprites.js';
import { HeroScene } from './hero.js';
import { attract } from './attract.js';
import { initThemeCast } from './theme-cast.js';
import { initWinnerEggs, eggFor } from './winner-eggs.js';

const eventById = Object.fromEntries(SITE.events.map(e => [e.id, e]));
let scene = null;

/* ==========================================================================
   BOOT SEQUENCE (once per visit, and only when landing on the title screen)
   ========================================================================== */
async function boot() {
  const handOver = () => {
    clearTimeout(window.__bootFallback);
    root.classList.remove('is-booting');
    root.classList.add('is-live');
  };
  // someone following a link to a spot on the page came for that spot, not a show
  if (reduced || store.get('booted', false) || location.hash) { store.set('booted', true); handOver(); return; }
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
  onStarPower(on => { scene.power = on; });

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

/** The title screen drifts up and fades as you scroll away from it. */
function heroParallax(y, vh) {
  if (y >= vh * 1.2) return;
  const inner = $('.hero-inner');
  inner.style.translate = `0 ${(y * 0.22).toFixed(1)}px`;
  inner.style.opacity = clamp(1 - y / (vh * 0.85), 0, 1).toFixed(3);
  if (scene) scene.scroll = clamp(y / vh, 0, 1);
}

function initCountdown() {
  const target = new Date(SITE.start).getTime();
  const els = Object.fromEntries($$('[data-cd]').map(el => [el.dataset.cd, el]));
  const last = {};
  let timer = 0, slow = false;
  // once the fest starts, the tiles give way to a status line that follows it
  const ends = (SITE.dayEnds || []).map(t => new Date(t).getTime());
  const day2 = target + 864e5;
  const status = now => {
    if (now < ends[0]) return ['Game on!', 'Day 1 is live'];
    if (now < day2) return ['Day 1 cleared', 'Day 2 starts 9 AM'];
    if (now < ends[1]) return ['Final level', 'Day 2 is live'];
    return ['Game over', "That's a wrap"];
  };
  let shown = '';
  const tick = () => {
    const now = Date.now(), diff = target - now;
    if (!(diff > 0)) {
      const [label, line] = ends.length ? status(now) : ['Game on!', ''];
      if (label + line !== shown) {
        shown = label + line;
        $('#cd-label').textContent = label;
        const st = $('#cd-status'), row = $('#countdown .cd-row');
        if (line && st) { st.textContent = line; st.hidden = false; if (row) row.hidden = true; }
        else for (const k in els) els[k].textContent = '00';
      }
      // the status only changes at a day boundary; check once a minute
      if (timer && !slow) { clearInterval(timer); slow = true; timer = setInterval(tick, 60000); }
      if (now >= ends[ends.length - 1]) clearInterval(timer);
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
  fill($('#ticker'), ["That's a wrap", ...SITE.events.map(e => e.kind), SITE.dateLabel, SITE.host, 'GG to every player']);
  fill($('#ticker2'), ['GG', 'Thanks for playing', ...SITE.events.map(e => e.name), 'See you next year', SITE.dateLabel]);
}

/* ==========================================================================
   WINNERS: two podiums (the overall championship and Hack Quest), then a
   scoreboard per category. Everything comes from SITE.results in data.js.
   ========================================================================== */
const PLACES = [['1st', 'trophy'], ['2nd', 'trophySilver'], ['3rd', 'trophyBronze']];

function initWinners() {
  const R = SITE.results, section = $('#winners');
  if (!R) { section.hidden = true; return; }
  const place = v => (typeof v === 'string' ? { name: v.trim() } : { ...v });
  const places = list => (list || []).map(place);
  const overall = places(R.overall);
  const results = Object.fromEntries(SITE.events.map(e => [e.id, places(R.events[e.id])]));
  const hack = eventById['hack-quest'];

  const all = [overall, ...Object.values(results)].flat();
  const known = all.filter(p => p.name).length;
  $('#win-sub').textContent = known === all.length ? 'Two days, 18 games, and these are the names on top.'
    : known ? 'The names on top so far. The rest go up as they are announced.'
      : 'The last scores are being counted. Winners go up here as they are announced.';

  const details = p => [
    p.from && `<span class="w-from">${esc(p.from)}</span>`,
    p.players?.length && `<span class="w-players">${p.players.map(esc).join(', ')}</span>`,
    p.points && `<span class="w-points">${Number(p.points).toLocaleString('en-IN')} pts</span>`,
  ].filter(Boolean).join('');
  // a name with a secret behind it carries its id (winner-eggs.js)
  const egg = id => (id ? ` data-egg="${id}"` : '');
  const nameOf = (p, ev) => (p.name ? `<b class="w-name"${egg(eggFor(p, ev))}>${esc(p.name)}</b>${details(p)}` : '<b class="w-name is-tba">To be announced</b>');

  const podium = ({ id, title, note, color, titles, list }) => `
    <article class="podium frame" id="podium-${id}" data-rv style="--c:${color}">
      <header class="pod-head"><h3>${esc(title)}</h3><p>${esc(note)}</p></header>
      <ol class="pod-steps" data-n="${list.length}">
        ${list.map((p, i) => `
          <li class="pod-step p${i + 1}">
            <div class="pod-who">
              ${i ? '' : '<span class="pod-rays" aria-hidden="true"></span>'}
              <i class="pod-cup" aria-hidden="true" style="background-image:url('${spriteURL(PLACES[i][1], 8)}')"></i>
              <span class="pod-title">${esc(titles[i])}</span>
              ${nameOf(p)}
            </div>
            <span class="pod-block" aria-hidden="true">${i + 1}</span>
          </li>`).join('')}
      </ol>
    </article>`;

  $('#podiums').innerHTML = podium({
    id: 'overall', title: 'Overall championship', note: 'The colleges that topped the InfoFest 2026 tally',
    color: '#F5E611', titles: ['Overall winner', 'Overall runner-up', 'Third place'], list: overall,
  }) + podium({
    id: 'hack', title: hack.name, note: `${hack.kind} · ${hack.prize} prize pool`,
    color: hack.color, titles: ['Winner', 'Runner-up', 'Third place'], list: results[hack.id],
  });

  $('#boards').innerHTML = SITE.categories.map(c => {
    const evs = SITE.events.filter(e => e.category === c.id && e.id !== hack.id);
    return `
    <section class="board" data-rv style="--c:${c.color}">
      <h3 class="board-title">${esc(c.name)}</h3>
      <ul>
        ${evs.map(e => `
          <li class="board-row" style="--e:${e.color}">
            <div class="board-ev">${icon(e.icon)}<div><h4>${esc(e.name)}</h4><p>${esc(e.kind)}</p></div></div>
            <ol class="board-places">
              ${results[e.id].map((p, i) => `<li class="p${i + 1}"><span class="board-rank">${PLACES[i][0]}</span><div>${nameOf(p, e.id)}</div></li>`).join('') || '<li class="is-none"><b class="w-name is-tba" data-egg="robot">No winner</b></li>'}
            </ol>
          </li>`).join('')}
      </ul>
    </section>`;
  }).join('');

  initWinnerEggs(section);

  // the champions get their confetti once per visit, when the podium comes into view
  if (!overall[0]?.name || reduced) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fx.confetti(150);
  }, { threshold: 0.5 });
  io.observe($('#podium-overall'));
}

/* ==========================================================================
   STAGE 01: ABOUT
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

  // "Theme: Arcadeverse": every tap sends out a different cameo (theme-cast.js)
  const themeBtn = $('#theme-btn');
  if (themeBtn) initThemeCast(themeBtn);
}

/* ==========================================================================
   STAGE 01b: POINTS LADDER (lives inside the About stage)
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
          <ul class="pts-evs">${byTier(t.id).map(e => `<li>${esc(e.name)}</li>`).join('') || '<li class="none">—</li>'}</ul>
        </article>`).join('')}
    </div>`;
}

/* ==========================================================================
   STAGE 02: EVENTS (character-select screen)
   ========================================================================== */
let openEvent = null;
/* Registration closes at the overall deadline, or at a form's own deadlineISO.
   An event can stay open after the rest of its form with its own deadline and
   deadlineISO (FIFA does: it plays on Day 2). Its card then shows that date, and
   the form stays open until that event has closed too. */
const closeAt = x => Date.parse(x?.deadlineISO || SITE.registration.deadlineISO);
const isPast = at => Number.isFinite(at) && Date.now() >= at;
const lateEvents = f => SITE.events.filter(e => e.form === f?.id && e.deadlineISO);
function formClosed(f) {
  if (!SITE.registration.open) return true;
  return isPast(Math.max(closeAt(f), ...lateEvents(f).map(e => closeAt(e))));
}
function eventClosed(e, f) {
  if (!SITE.registration.open) return true;
  return isPast(closeAt(e.deadlineISO ? e : f));
}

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
          ${form && eventClosed(e, form)
        ? `<button class="btn" type="button" disabled aria-label="Registration closed"><span><span class="ss-closed-full">Registration </span>closed</span></button>`
        : form && form.url
        ? `<a class="btn" href="${esc(form.url)}" target="_blank" rel="noopener" data-join="${esc(e.id)}">Register${icon('link')}</a>`
        : `<a class="btn" href="#register" data-join="${esc(e.id)}">How to register</a>`}
          <button class="ss-nav" type="button" data-nav="1" aria-label="Next event">${icon('arrow')}</button>
        </div>
        ${form ? `<p class="ss-form-note">Covered by the <b>${esc(form.name)}</b> form · ${eventClosed(e, form) ? 'closed' : 'closes'} ${esc(e.deadline || form.deadline || SITE.registration.deadline)}</p>` : ''}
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
  // screen, or scrolls on to read the details, so the copy never changes under them.
  let attracting = !reduced, gridSeen = false;
  const stopAttract = () => { attracting = false; };
  ['pointerdown', 'keydown', 'focusin'].forEach(t => section.addEventListener(t, stopAttract, { passive: true }));
  screen.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') stopAttract(); });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.15 }).observe(section);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) gridSeen = true;
    else if (gridSeen) stopAttract();
  }, { threshold: 0.2 }).observe(grid);
  setInterval(() => { if (attracting && gridSeen && inView && !document.hidden) select(cur + 1, false); }, 3200);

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

  // A link straight to one game, like infofest.in/#event-quizcade. The Crew
  // page uses these to send people from a coordinator to their event.
  const deep = () => {
    // an old #team link typed onto an open page: the crew has its own page now
    if (location.hash === '#team' || location.hash === '#crew') return location.replace('crew');
    const m = /^#event-(.+)$/.exec(location.hash);
    if (m && eventById[m[1]]) openEvent(m[1]);
  };
  addEventListener('hashchange', deep);
  if (location.hash.startsWith('#event-')) requestAnimationFrame(deep);
}

/* ==========================================================================
   STAGE 03: SCHEDULE
   ========================================================================== */
function initSchedule() {
  const ready = Boolean(SITE.showSchedule && SITE.schedule.length);
  const dl = $('#schedule .sched-dl');
  if (dl) dl.hidden = !ready;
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
   STAGE 04: WARP ZONE
   --------------------------------------------------------------------------
   Two doors off the home page: Crew HQ (everyone running the fest, with
   their photos) and the Hall of Fame (photos from past fests). Both used to
   be, or would have been, long sections here; on their own pages they can
   show everyone without making the home page a marathon to scroll.
   ========================================================================== */
const TINTS = ['#ff3da6', '#35c8f0', '#F5E611', '#5ee6a8', '#F5A80C', '#b78bff', '#ff6b5e', '#5aa9ff'];

function initWarp() {
  const host = $('#warp-doors');
  if (!host) return;
  const { faculty, students, committee = [] } = SITE.team;
  // committee entries can carry a tag, "Abrar Shaikh (Frontend)": just the name here;
  // someone in two squads gets one face
  const team = [...faculty, ...students, ...committee.flatMap(g => g.members.map(raw => ({ name: raw.replace(/\s*\(.*\)\s*$/, '') })))]
    .filter((p, i, all) => all.findIndex(q => slug(q.name) === slug(p.name)) === i);
  const everyone = new Set([...team, ...SITE.events.flatMap(e => e.coords)].map(p => slug(p.name)));

  // a wall of faces: people with photos first, the rest as their pixel sprites
  const faces = team.map((p, i) => ({ ...p, pic: photoOf(p.name, p.photo), tint: TINTS[i % TINTS.length] }))
    .sort((a, b) => Boolean(b.pic) - Boolean(a.pic)).slice(0, 12);
  const face = (p, i) => `<li style="--c:${p.tint};--i:${i}"><img src="${esc(p.pic?.src || avatarURL(p.name, p.tint))}" alt=""${p.pic ? ` class="is-photo${p.pic.cut ? ' is-cut' : ''}"` : ''} loading="lazy" decoding="async"></li>`;

  const years = SITE.showGallery === false ? [] : galleryYears();
  const shots = years.reduce((n, y) => n + y.count, 0);

  host.innerHTML = `
    <a class="door frame" href="crew" style="--c:#35c8f0" data-rv>
      <span class="door-top"><span>Warp 1</span><span>${everyone.size} players</span></span>
      <span class="door-screen"><ul class="door-faces" aria-hidden="true">${faces.map(face).join('')}</ul></span>
      <span class="door-body">
        <span class="door-kicker">Player select</span>
        <b class="door-title">Crew HQ</b>
        <span class="door-copy">Faculty, coordinators and the whole committee, with photos and contacts.</span>
        <span class="btn btn-sm door-go">Enter<span class="btn-arrow" aria-hidden="true"></span></span>
      </span>
    </a>
    ${years.length ? `
    <a class="door frame" href="gallery" style="--c:#F5E611" data-rv data-if="gallery">
      <span class="door-top"><span>Warp 2</span><span>${shots ? `${shots} photos` : `${years.length} fests`}</span></span>
      <span class="door-screen door-carts" aria-hidden="true">${years.slice(0, 4).map((y, i) => `
        <span class="cart" style="--c:${y.color};--i:${i}"><span class="cart-label"><b>${esc(y.year)}</b><small>${y.count ? `${y.count} pics` : 'Soon'}</small></span></span>`).join('')}
      </span>
      <span class="door-body">
        <span class="door-kicker">Photo archive</span>
        <b class="door-title">Hall of Fame</b>
        <span class="door-copy">Photos from InfoFest ${years.map(y => esc(y.year)).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</span>
        <span class="btn btn-sm door-go">Enter<span class="btn-arrow" aria-hidden="true"></span></span>
      </span>
    </a>` : ''}`;
  host.classList.toggle('is-single', !years.length);
}

/* ==========================================================================
   STAGE 05: VENUE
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
   FINAL STAGE: REGISTER (the Google Forms + QR codes)
   ========================================================================== */
function initRegisterHub() {
  const R = SITE.registration;
  const hub = $('#reg-hub');
  const counts = {};
  for (const e of SITE.events) counts[e.form] = (counts[e.form] || 0) + 1;

  /* A form's closing line: "Closes <date>", plus each event that stays open
     longer (FIFA). Once the form's own date has passed, it says which events
     have closed and which are still open. */
  const deadlines = (f, shut) => {
    const late = lateEvents(f).filter(e => e.deadline);
    if (!shut && late.length && isPast(closeAt(f))) {
      const done = SITE.events.filter(e => e.form === f.id && !e.deadlineISO).map(e => esc(e.name));
      const open = late.filter(e => !eventClosed(e, f)).map(e => `${esc(e.name)} closes <b>${esc(e.deadline)}</b>`);
      return [done.length ? `${done.join(' and ')} closed` : '', ...open].filter(Boolean).join(' · ');
    }
    return `${shut ? 'Closed' : 'Closes'} <b>${esc(f.deadline || R.deadline)}</b>${late.map(e => ` · ${esc(e.name)} <b>${esc(e.deadline)}</b>`).join('')}`;
  };

  const render = again => {
    if (R.forms.every(f => formClosed(f))) {
      // the last deadline of all (an event can run past its form's, like FIFA)
      const last = [R, ...R.forms, ...SITE.events].filter(x => x.deadline && x.deadlineISO)
        .reduce((a, x) => (closeAt(x) > closeAt(a) ? x : a), R);
      hub.innerHTML = `
      <div class="reg-closed frame" data-rv>
        <p class="rc-kicker">Game over</p>
        <h3 class="rc-title">Registrations closed</h3>
        <p class="rc-copy">Sign-ups shut on ${esc(last.deadline)}. If you already registered, watch your event's WhatsApp group for everything else.</p>
        <a class="btn btn-ghost" href="${esc(SITE.socials.instagram)}" target="_blank" rel="noopener">Follow for next year</a>
      </div>`;
      // the page's own register buttons now just lead to this notice
      $$('a.btn[href="#register"]').forEach(a => {
        a.classList.add('is-closed');
        a.lastChild.textContent = 'Registrations closed';
      });
    } else {
      hub.innerHTML = `
    <div class="reg-forms">
      ${R.forms.map((f, i) => {
        const shut = formClosed(f);
        const live = !!f.url && !shut;
        return `
        <article class="rf frame${shut ? ' is-shut' : ''}" data-form="${esc(f.id)}" data-rv style="--c:${f.color};--rv-i:${i}">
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
          : `<span class="rf-qr-wait">${icon('qr')}<b>${shut ? 'Closed' : 'QR pending'}</b></span>`}
                <small>${shut ? 'Registration closed' : live ? 'Scan to open' : 'Link coming soon'}</small>
              </div>
              <div class="rf-cta">
                ${live
          ? `<a class="btn btn-start" href="${esc(f.url)}" target="_blank" rel="noopener" data-reg="${esc(f.id)}"><span class="btn-arrow" aria-hidden="true"></span>Open form</a>`
          : `<button class="btn btn-start" type="button" disabled><span class="btn-arrow" aria-hidden="true"></span>${shut ? 'Closed' : 'Opening soon'}</button>`}
                <p class="rf-deadline">${deadlines(f, shut)}</p>
              </div>
            </div>
          </div>
        </article>`;
      }).join('')}
    </div>
    <p class="reg-note" id="reg-note">${esc(R.note)}</p>`;
      // wake up when the next deadline passes (a form's, or an event's that runs
      // later), if the page is still open then
      const next = Math.min(...[...R.forms, ...SITE.events.filter(e => e.deadlineISO)].map(x => closeAt(x)).filter(t => t > Date.now()));
      const ms = next - Date.now() + 1000;
      if (Number.isFinite(ms) && ms < 2 ** 31 - 1) setTimeout(() => render(true), ms);
    }
    // a re-render after the page has loaded shows straight away
    if (again) $$('[data-rv]', hub).forEach(el => el.classList.add('in'));
  };
  render(false);

  hub.addEventListener('click', e => {
    const go = e.target.closest('[data-reg]');
    if (!go) return;
    sfx.coin(); buzz([20, 60, 20]);
    fx.confetti();
    once('reg:' + go.dataset.reg, 2500, centerOf(go), '+2500 PLAYER READY!');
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
   BONUS: FAQ + the general rules
   ========================================================================== */
function initFaq() {
  // each question gets its own little "cheat code" of d-pad arrows (0 = up, 90 = right...)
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
}

/* ==========================================================================
   SECRET STAGE: THE BONUS ROUND
   --------------------------------------------------------------------------
   The coin log shows every coin on the site and where it hides. Each arcade
   cabinet needs a number of coins: once you have them, you feed them into
   its slot (they fly over from the coin log, one clink at a time), the
   cabinet powers up, and it stays on for the rest of the visit. Collecting
   coins never spends them: the count only goes up.
   ========================================================================== */
const ARCADE = {
  bugsmash: { color: '#ff3da6', load: () => import('./game.js').then(m => m.openGame), blurb: 'Squash the bugs before they reach production. Leave the features alone. 30 seconds.' },
  brickblast: { color: '#35c8f0', load: () => import('./brickblast.js').then(m => m.openBrickBlast), blurb: 'Smash the pixel wall, three levels of it, and catch the power-ups on the way down.' },
};
const bestOf = id => { try { return +localStorage.getItem(`if26.${id}.best`) || 0; } catch { return 0; } };

function initArcade() {
  const log = $('#coinlog'), cabs = $('#cabinets');
  if (!log || !cabs) return;
  const total = COINS.length;
  const at = need => (need / total * 100).toFixed(2) + '%';
  log.style.setProperty('--n', total);

  /* ---- the coin log ---- */
  log.innerHTML = `
    <div class="cl-head">
      <h3 class="cl-title">Coin log</h3>
      <p class="cl-count"><b id="cl-n">0</b>/${total}</p>
    </div>
    <div class="cl-track" aria-hidden="true">
      <i class="cl-fill"></i>
      ${GAMES.map(g => `<span class="cl-mark" data-need="${g.need}" style="--at:${at(g.need)}"><b>${esc(g.name)}</b><small>${g.need}</small></span>`).join('')}
      <span class="cl-mark is-end" data-need="${total}" style="--at:100%"><b>Perfect</b><small>${total}</small></span>
    </div>
    <ol class="cl-slots">${COINS.map((c, i) => `
      <li class="cl-slot" data-id="${esc(c.id)}" style="--i:${i}">
        <a href="${esc(c.href)}"><i class="cl-coin" aria-hidden="true"></i><span class="cl-where">${esc(c.where)}</span><span class="cl-state"></span></a>
      </li>`).join('')}
    </ol>
    <p class="cl-hint" id="cl-hint"></p>`;

  /* ---- the cabinets ---- */
  cabs.innerHTML = GAMES.map((g, i) => {
    const a = ARCADE[g.id];
    return `
    <article class="cab" data-game="${esc(g.id)}" data-rv style="--c:${a.color};--rv-i:${i}">
      <header class="cab-marquee"><b>${esc(g.name)}</b></header>
      <div class="cab-screen">
        <canvas class="cab-canvas" aria-hidden="true"></canvas>
        <div class="cab-overlay">
          <p class="cab-msg"></p>
          <p class="cab-hi"></p>
        </div>
      </div>
      <div class="cab-deck">
        <div class="cab-slot" aria-hidden="true">
          <span class="cab-mouth"><i></i></span>
          <span class="cab-pips">${Array.from({ length: g.need }, () => '<i></i>').join('')}</span>
        </div>
        <p class="cab-need"></p>
        <button class="btn cab-btn" type="button" data-nosfx></button>
      </div>
      <p class="cab-blurb">${esc(a.blurb)}</p>
    </article>`;
  }).join('');

  const demos = new Map();
  for (const cab of $$('.cab', cabs)) {
    const demo = attract($('.cab-canvas', cab), cab.dataset.game);
    demos.set(cab, demo);
    $('.cab-btn', cab).addEventListener('click', () => use(cab));
  }

  // attract mode only runs while a cabinet is on screen and the tab is visible
  const seen = new Set();
  const run = () => demos.forEach((d, cab) => (seen.has(cab) && !document.hidden && !reduced ? d.start() : d.stop()));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    run();
  }, { rootMargin: '80px 0px' });
  demos.forEach((d, cab) => { io.observe(cab); d.still(); });
  document.addEventListener('visibilitychange', run);

  const stateOf = g => (state.flags.has('unlock:' + g.id) ? 'on' : state.coins.size >= g.need ? 'ready' : 'locked');

  function paint() {
    const got = state.coins.size;
    $('#cl-n').textContent = got;
    log.style.setProperty('--p', (got / total).toFixed(3));
    for (const li of $$('.cl-slot', log)) {
      const has = state.coins.has(li.dataset.id);
      li.classList.toggle('is-got', has);
      $('.cl-state', li).textContent = has ? 'Got it' : 'Missing';
    }
    for (const m of $$('.cl-mark', log)) m.classList.toggle('is-hit', got >= +m.dataset.need);

    const next = GAMES.find(g => g.need > got);
    $('#cl-hint').innerHTML = got >= total
      ? 'Perfect run. Every coin on the site is yours.'
      : next
        ? `<b>${next.need - got}</b> more coin${next.need - got === 1 ? '' : 's'} to power up ${esc(next.name)}. Tap a missing coin to warp near it.`
        : `<b>${total - got}</b> more for a perfect run, and a little something when you get there.`;

    for (const cab of $$('.cab', cabs)) {
      if (cab.dataset.busy) continue;
      const g = GAMES.find(x => x.id === cab.dataset.game);
      const s = stateOf(g);
      cab.dataset.state = s;
      const btn = $('.cab-btn', cab), hi = bestOf(g.id);
      $$('.cab-pips i', cab).forEach((p, i) => p.classList.toggle('on', s === 'on' || i < Math.min(got, g.need)));
      $('.cab-hi', cab).textContent = hi ? `Hi ${pad(hi, 6)}` : '';
      if (s === 'locked') {
        $('.cab-msg', cab).textContent = 'Insert coin';
        $('.cab-need', cab).innerHTML = `Needs <b>${g.need}</b> coins · you have <b>${got}</b>`;
        btn.className = 'btn btn-ghost cab-btn';
        btn.innerHTML = `${icon('lock')}Locked`;
        btn.setAttribute('aria-label', `${g.name} is locked. Collect ${g.need - got} more coin${g.need - got === 1 ? '' : 's'} to power it up.`);
      } else if (s === 'ready') {
        $('.cab-msg', cab).textContent = 'Insert coin';
        $('.cab-need', cab).innerHTML = `You have the <b>${g.need}</b> coins it needs`;
        btn.className = 'btn btn-pink cab-btn is-ready';
        btn.innerHTML = `<i class="coin-ico" aria-hidden="true"></i>Insert ${g.need} coins`;
        btn.setAttribute('aria-label', `Insert ${g.need} coins to power up ${g.name}`);
      } else {
        $('.cab-msg', cab).textContent = 'Press start';
        $('.cab-need', cab).innerHTML = 'Powered up';
        btn.className = 'btn btn-start cab-btn';
        btn.innerHTML = `<span class="btn-arrow" aria-hidden="true"></span>Play`;
        btn.setAttribute('aria-label', `Play ${g.name}`);
      }
    }
  }
  watch(paint);
  // a best score set in a game shows on its cabinet once you are back
  addEventListener('arcade:closed', paint);

  function use(cab) {
    const g = GAMES.find(x => x.id === cab.dataset.game);
    const s = stateOf(g);
    if (cab.dataset.busy) return;
    if (s === 'locked') {
      const short = g.need - state.coins.size;
      sfx.error(); buzz([30, 40, 30]);
      if (!reduced) cab.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 300, easing: 'steps(5)' });
      toast(`Find <b>${short}</b> more coin${short === 1 ? '' : 's'} first`);
      log.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (s === 'ready') { insert(cab, g); return; }
    play(cab, g);
  }

  /* feed the coins in: they fly from the coin log (or the HUD) into the slot */
  async function insert(cab, g) {
    cab.dataset.busy = '1';
    const btn = $('.cab-btn', cab);
    btn.disabled = true;
    const slot = $('.cab-mouth', cab), pips = $$('.cab-pips i', cab);
    pips.forEach(p => p.classList.remove('on'));
    const gap = reduced ? 0 : 0.17, lead = reduced ? 0 : 0.5;
    // every sound is put on the audio clock now, inside the tap, so phones play them
    for (let i = 0; i < g.need; i++) sfx.clink(lead + i * gap, true);
    sfx.boot(lead + g.need * gap + 0.12, true);

    if (!reduced) {
      const to = centerOf(slot);
      const sources = $$('.cl-slot.is-got .cl-coin', log).filter(el => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      });
      const hud = $('.hud-coins .coin-ico');
      for (let i = 0; i < g.need; i++) {
        const from = centerOf(sources[i] || hud);
        const coin = document.createElement('i');
        coin.className = 'flycoin';
        coin.style.left = from.x + 'px';
        coin.style.top = from.y + 'px';
        document.body.append(coin);
        const dx = to.x - from.x, dy = to.y - from.y, lift = Math.min(-60, dy * 0.5 - 90);
        coin.animate([
          { transform: 'translate(-50%, -50%) scale(1)', offset: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${lift}px)) scale(1.35)`, offset: 0.45 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.55)`, offset: 1 },
        ], { duration: 560, delay: i * gap * 1000, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' }).finished
          .then(() => {
            coin.remove();
            pips[i]?.classList.add('on');
            slot.classList.remove('gulp'); void slot.offsetWidth; slot.classList.add('gulp');
            const p = centerOf(slot);
            fx.burst(p.x, p.y, { n: 6, colors: ['#F5E611', '#fffbe0'], speed: 2.4, size: 4, life: 18 });
            buzz(8);
          });
      }
      await sleep(lead * 1000 + g.need * gap * 1000 + 160);
      cab.classList.add('is-booting');
      await sleep(900);
      cab.classList.remove('is-booting');
    }
    delete cab.dataset.busy;
    btn.disabled = false;
    setFlag('unlock:' + g.id);                 // repaints: the cabinet is on
    toast(`${esc(g.name)} <b>powered up!</b>`);
    btn.focus({ preventScroll: true });
  }

  async function play(cab, g) {
    const btn = $('.cab-btn', cab);
    sfx.select();
    const open = await ARCADE[g.id].load();
    open({
      sfx, buzz, from: btn,
      // what a run is worth to the site score: the run's score, up to 3000
      onFinish: points => { if (points > 0) award(points); },
    });
  }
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
    // "Final stage", "Bonus" and "Secret stage" are deliberate, so only touch "Stage 0X"
    const tag = $('.stage-tag', s);
    if (tag && /^stage\s*\d+$/i.test(tag.textContent.trim())) tag.textContent = `Stage ${num}`;
  }
}

/* The Events link in the nav and the deck lands on the game card, not on the
   tile grid above it: the grid is the menu, the card is what people came for.
   The href stays #events so the link still highlights with the stage. */
function initNav() {
  for (const a of $$('.hud-nav a[href="#events"], .deck a[href="#events"]')) {
    a.addEventListener('click', e => {
      const card = $('#ev-screen');
      if (!card) return;
      e.preventDefault();
      card.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#events');
    });
  }
}

/* ==========================================================================
   GO
   ========================================================================== */
initCore();
initHero();
initCountdown();
initTickers();
initWinners();
initAbout();
initPoints();
initEvents();
initSchedule();
initSponsors();
initWarp();
initVenue();
initRegisterHub();
initFaq();
initArcade();
numberStages();
initNav();
initStages({ onScroll: heroParallax });
boot();
