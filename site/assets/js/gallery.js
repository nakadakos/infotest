/* INFOFEST 2026 -- the Hall of Fame: photos from past fests, a year at a
   time. Each year is a game cartridge; picking one drops it into the
   console under the shelf and loads its photos, and any photo opens full
   screen. The years and their blurbs come from
   SITE.gallery in data.js, the photos from photos.js, which
   tools/build_photos.py writes. */

import {
  SITE, sfx, buzz, icon, $, $$, esc, pad, reduced, centerOf, once,
  initCore, initStages, galleryYears, reveal,
} from './core.js';

const years = SITE.showGallery === false ? [] : galleryYears();
const carts = $('#carts'), panel = $('#hof-panel');
let cur = -1;

/* ---- the cartridges ---- */
function renderCarts() {
  carts.innerHTML = years.map((y, i) => `
    <button class="cart" type="button" role="tab" id="cart-${esc(y.year)}" aria-controls="hof-panel" aria-selected="false" tabindex="-1" style="--c:${y.color};--i:${i}">
      <span class="cart-shell">
        <span class="cart-label">
          ${y.photos[0] ? `<img src="${esc(y.photos[0].thumb)}" alt="" loading="lazy" decoding="async">` : '<i class="cart-static" aria-hidden="true"></i>'}
          <b>${esc(y.year)}</b>
        </span>
        <span class="cart-foot">${y.count ? `${y.count} photo${y.count === 1 ? '' : 's'}` : 'Coming soon'}</span>
      </span>
    </button>`).join('');
}

/* ---- one year ---- */
function yearHTML(y) {
  const head = `
    <header class="hof-head">
      <p class="hof-kicker">${y.count ? `${y.count} photo${y.count === 1 ? '' : 's'}` : 'Coming soon'}</p>
      <h2 class="px-title"><span data-text="${esc(y.title)}">${esc(y.title)}</span></h2>
      ${y.blurb ? `<p class="hof-blurb">${esc(y.blurb)}</p>` : ''}
    </header>`;
  if (!y.count) {
    const mail = SITE.socials?.email ? `${SITE.socials.email}?subject=${encodeURIComponent(`Photos from InfoFest ${y.year}`)}` : '';
    return `${head}
      <div class="nosignal frame" style="--c:${y.color}">
        <div class="nosignal-screen" aria-hidden="true"><i></i><b>No signal</b></div>
        <div class="nosignal-copy">
          <p class="nosignal-title">Still loading ${esc(y.year)}</p>
          <p>The photos from InfoFest ${esc(y.year)} are still being dug out of old phones and drives.</p>
          ${mail ? `<a class="btn btn-sm" href="${esc(mail)}">${icon('camera')}Send us yours</a>` : ''}
        </div>
      </div>`;
  }
  return `${head}
    <ul class="shots">
      ${y.photos.map((p, k) => `
        <li class="shot${k === 0 ? ' is-cover' : ''}" data-rv style="--rv-i:${k % 6}">
          <button type="button" data-k="${k}" aria-label="Open photo ${k + 1} of ${y.count}${p.caption ? `: ${esc(p.caption)}` : ''}">
            <img src="${esc(p.thumb)}" width="${p.w}" height="${p.h}" alt="${esc(p.caption || `InfoFest ${y.year}, photo ${k + 1}`)}" loading="lazy" decoding="async">
            ${p.caption ? `<span class="shot-cap">${esc(p.caption)}</span>` : ''}
            <span class="shot-n" aria-hidden="true">${pad(k + 1)}</span>
          </button>
        </li>`).join('')}
    </ul>`;
}

/* ---- the console: the picked cartridge flies off the shelf and drops in ---- */
const deck = $('#console'), slot = $('.console-slot', deck), lcd = $('.console-lcd b', deck);
let landing = 0;

/* it's in: the light comes on and the screen below switches on */
function boot(y, cart, byUser) {
  deck.classList.add('on');
  lcd.textContent = y.year;
  panel.classList.remove('off');
  if (!byUser) return;
  if (!reduced) {
    deck.classList.remove('clunk'); void deck.offsetWidth; deck.classList.add('clunk');
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
  }
  sfx.cartIn();
  buzz(14);
  once('hof:' + y.year, 50, centerOf(cart));
}

/* the cartridge moves through `frames`; the console is off until it lands */
function drop(y, cart, frames, ms) {
  clearTimeout(landing);
  deck.classList.remove('on');
  lcd.textContent = '····';
  panel.classList.add('off');
  cart.animate(frames, { duration: ms, easing: `steps(${Math.round(ms / 50)}, jump-end)` });
  landing = setTimeout(() => boot(y, cart, true), ms);
}

function insert(i, byUser) {
  const y = years[i], from = $$('.cart', carts)[i];
  const animate = byUser && !reduced;
  // whatever was in there pops out
  for (const old of $$('.console-cart', slot)) {
    if (!animate) { old.remove(); continue; }
    old.getAnimations().forEach(a => a.cancel());
    old.classList.add('out');
    setTimeout(() => old.remove(), 220);
  }
  const cart = document.createElement('span');
  cart.className = 'console-cart';
  cart.style.setProperty('--c', y.color);
  cart.innerHTML = $('.cart-shell', from).outerHTML;     // the same cartridge
  slot.append(cart);
  deck.style.setProperty('--c', y.color);
  if (!animate) { clearTimeout(landing); return boot(y, cart, byUser); }

  // from its place on the shelf, up over the slot, then down into it
  const a = from.getBoundingClientRect(), b = cart.getBoundingClientRect();
  drop(y, cart, [
    { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` },
    { transform: `translateY(${-0.45 * b.height}px)`, offset: 0.72 },
    { transform: 'none' },
  ], 460);
}

/* tapping the console reseats the cartridge: out, a blow, back in */
function reseat() {
  const cart = $('.console-cart:not(.out)', slot), y = years[cur];
  if (!cart || !y) return;
  sfx.tone(260, 0.07, { type: 'triangle', to: 520, vol: 0.07 });
  if (reduced) return boot(y, cart, true);
  cart.getAnimations().forEach(a => a.cancel());
  drop(y, cart, [
    { transform: 'none' },
    { transform: `translateY(${-0.5 * cart.offsetHeight}px)`, offset: 0.45 },
    { transform: 'none' },
  ], 400);
}

function select(i, byUser) {
  if (i === cur || !years[i]) return;
  const before = $$('.cart', carts)[cur];
  cur = i;
  const y = years[i];
  $$('.cart', carts).forEach((c, k) => {
    c.setAttribute('aria-selected', String(k === i));
    c.tabIndex = k === i ? 0 : -1;
  });
  panel.setAttribute('aria-labelledby', `cart-${y.year}`);
  panel.style.setProperty('--c', y.color);
  panel.innerHTML = yearHTML(y);
  $$('[data-rv]', panel).forEach(reveal);
  if (!byUser && !reduced) { panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); }
  if (byUser && before && !reduced) {   // the one that was playing goes back on the shelf
    before.classList.remove('back'); void before.offsetWidth; before.classList.add('back');
  }
  insert(i, byUser);
  if (byUser) history.replaceState(null, '', '#' + y.year);
}

/* ---- full-screen viewer ---- */
function openViewer(y, k, back) {
  const list = y.photos, n = list.length;
  const el = document.createElement('div');
  el.className = 'lb';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `${y.title} photos`);
  el.style.setProperty('--c', y.color);
  el.innerHTML = `
    <div class="lb-bar">
      <span class="lb-count" aria-live="polite"></span>
      <span class="lb-title">${esc(y.title)}</span>
      <button class="lb-btn" type="button" data-lb="close" aria-label="Close">${icon('close')}</button>
    </div>
    <figure class="lb-stage">
      <img class="lb-img" alt="">
      <figcaption class="lb-cap"></figcaption>
    </figure>
    <button class="lb-nav lb-prev" type="button" data-lb="-1" aria-label="Previous photo">${icon('back')}</button>
    <button class="lb-nav lb-next" type="button" data-lb="1" aria-label="Next photo">${icon('arrow')}</button>`;
  document.body.append(el);
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  const img = $('.lb-img', el), cap = $('.lb-cap', el), count = $('.lb-count', el);
  let at = k, token = 0;

  const preload = i => { const p = list[(i + n) % n]; if (p) new Image().src = p.src; };
  const show = (i, dir = 0) => {
    at = (i + n) % n;
    const p = list[at], mine = ++token;
    count.textContent = `${pad(at + 1)} / ${pad(n)}`;
    cap.textContent = p.caption || '';
    cap.hidden = !p.caption;
    img.alt = p.caption || `InfoFest ${y.year}, photo ${at + 1}`;
    img.width = p.w; img.height = p.h;
    // the small version straight away, the sharp one as soon as it arrives
    img.src = p.thumb;
    const full = new Image();
    full.onload = () => { if (mine === token) img.src = p.src; };
    full.src = p.src;
    if (dir && !reduced) img.animate([{ opacity: 0.2, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'steps(5)' });
    preload(at + 1); preload(at - 1);
  };
  const go = d => { show(at + d, d); sfx.blip(); };
  const close = () => {
    removeEventListener('keydown', onKey);
    document.documentElement.style.overflow = prevOverflow;
    el.classList.add('out');
    setTimeout(() => el.remove(), reduced ? 0 : 180);
    back?.focus({ preventScroll: true });
  };
  const onKey = e => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Tab') {
      const f = $$('button', el), i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  el.addEventListener('click', e => {
    const act = e.target.closest('[data-lb]')?.dataset.lb;
    if (act === 'close' || e.target === el || e.target.classList.contains('lb-stage')) close();
    else if (act) go(+act);
  });
  // swipe left and right on phones
  let sx = 0, sy = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) close();      // or flick it down to close
  }, { passive: true });
  addEventListener('keydown', onKey);
  show(at);
  requestAnimationFrame(() => el.classList.add('in'));
  $('[data-lb="close"]', el).focus({ preventScroll: true });
}

/* ---- GO ---- */
initCore();
if (!years.length) {
  carts.hidden = deck.hidden = true;
  $('#hof-note').textContent = 'The Hall of Fame opens soon, with photos from past InfoFests.';
  panel.innerHTML = '';
} else {
  if (SITE.gallery?.note) $('#hof-note').textContent = SITE.gallery.note;
  renderCarts();
  deck.addEventListener('click', reseat);
  carts.addEventListener('click', e => {
    const c = e.target.closest('.cart');
    if (c) select($$('.cart', carts).indexOf(c), true);
  });
  carts.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (cur + d + years.length) % years.length;
    select(i, true);
    $$('.cart', carts)[i].focus();
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b) { sfx.select(); openViewer(years[cur], +b.dataset.k, b); once('hof:view', 100, centerOf(b)); }
  });
  // gallery#2024 opens on that year; otherwise the newest year that has photos
  const fromHash = years.findIndex(y => '#' + y.year === location.hash);
  select(fromHash >= 0 ? fromHash : Math.max(0, years.findIndex(y => y.count)), false);
  addEventListener('hashchange', () => {
    const i = years.findIndex(y => '#' + y.year === location.hash);
    if (i >= 0) select(i, false);
  });
}
initStages({ label: () => 'Now loading <b>Hall of Fame</b>', points: 250 });
