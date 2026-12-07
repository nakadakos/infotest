/* The cabinet every bonus game runs in: a full-screen dialog with the score
   bar, a canvas that keeps itself sized to the screen, 3-2-1-GO, pause,
   a results screen, best scores, floating text, sparks, screen shake and the
   sound switch. A game only brings its rules and its drawing (see game.js and
   brickblast.js). Loaded on demand, the first time someone presses Play. */

import { icon } from './sprites.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const readBest = id => { try { return +localStorage.getItem(`if26.${id}.best`) || 0; } catch { return 0; } };
const writeBest = (id, v) => { try { localStorage.setItem(`if26.${id}.best`, String(v)); } catch { /* storage blocked */ } };
/** what one run can add to the site score, so the games can't swamp the rest */
const BANK_CAP = 3000;

/**
 * Open a game. `game` supplies:
 *   id, title, intro() -> html, keys (a line about the controls)
 *   setup(api)          once, when the cabinet opens
 *   resize(W, H)        whenever the screen changes size (CSS pixels)
 *   reset()             a fresh run
 *   update(dt)          advance the game by dt seconds
 *   draw(ctx)           paint a frame
 *   pointer(type, x, y) 'down' | 'move' | 'up'
 *   key(type, e)        'down' | 'up'; return true if the key was used
 *   rank(score)         optional: a title for the results screen
 * and calls api.end({ title, score, won }) when the run is over.
 */
export function openCabinet(game, { sfx, buzz, onFinish, from } = {}) {
  if (document.querySelector('.arcade')) return;

  const el = document.createElement('div');
  el.className = 'arcade';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `${game.title}, a bonus game`);
  el.style.setProperty('--c', game.color || '#ff3da6');
  el.innerHTML = `
    <div class="arcade-bar">
      <span class="arcade-score"><small>Score</small> <b data-g="score">0</b></span>
      <span class="arcade-time" data-g="mid"><small data-g="label"></small> <b data-g="center"></b></span>
      <span class="arcade-right">
        <span class="arcade-lives" data-g="lives"></span>
        <button class="arcade-btn" type="button" data-act="pause" aria-label="Pause">${icon('pause')}</button>
        <button class="arcade-btn arcade-sfx" type="button" data-act="sfx" aria-pressed="false" aria-label="Sound">${icon('soundOn', 'ico-on')}${icon('soundOff', 'ico-off')}</button>
        <button class="arcade-btn arcade-close" type="button" data-act="close" aria-label="Close game">${icon('close')}</button>
      </span>
    </div>
    <div class="arcade-stage">
      <canvas></canvas>
      <p class="arcade-count" aria-live="assertive"></p>
      <div class="arcade-panel" role="group"></div>
    </div>`;
  document.body.append(el);
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';

  const ui = Object.fromEntries([...el.querySelectorAll('[data-g]')].map(n => [n.dataset.g, n]));
  const stage = el.querySelector('.arcade-stage');
  stage.tabIndex = -1;
  const panel = el.querySelector('.arcade-panel');
  const countEl = el.querySelector('.arcade-count');
  const pauseBtn = el.querySelector('[data-act="pause"]');
  const sfxBtn = el.querySelector('[data-act="sfx"]');
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, raf = 0, last = 0, cdTimer = 0;
  let mode = 'intro';            // intro | count | play | pause | over
  let texts = [], sparks = [], shakeT = 0, shakeP = 0, flashT = 0, flashC = '#ff3c5a';
  let banked = false;

  const syncSound = () => {
    sfxBtn.setAttribute('aria-pressed', String(sfx.on));
    document.getElementById('sfx')?.setAttribute('aria-pressed', String(sfx.on));
  };
  syncSound();

  /* ---- what the game can call ---- */
  const api = {
    sfx, buzz, reduced,
    get W() { return W; },
    get H() { return H; },
    get playing() { return mode === 'play'; },
    font: px => `${px}px "Press Start 2P", monospace`,
    score(n) { ui.score.textContent = n; },
    center(value, { label, warn = false } = {}) {
      if (label != null) ui.label.textContent = label;
      ui.center.textContent = value;
      ui.mid.classList.toggle('warn', warn);
    },
    lives(n, max = 3) {
      const total = Math.max(max, n);
      if (ui.lives.children.length !== total) ui.lives.innerHTML = '<i></i>'.repeat(total);
      [...ui.lives.children].forEach((h, i) => h.classList.toggle('off', i >= n));
      ui.lives.setAttribute('aria-label', `${n} lives`);
    },
    /** floating text that drifts up and fades */
    say(x, y, text, color = '#F5E611', size = 9) { texts.push({ x, y, text, color, size, life: 0.85, max: 0.85 }); },
    /** a ring of pixel sparks */
    burst(x, y, color, n = 8, speed = 110) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, v = speed * (0.45 + Math.random() * 0.7);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, life: 0.42, size: Math.random() < 0.3 ? 6 : 4 });
      }
    },
    shake(power = 6, time = 0.25) { if (!reduced) { shakeP = power; shakeT = time; } },
    flash(color = '#ff3c5a', time = 0.25) { flashC = color; flashT = time; },
    end,
  };

  /* ---- sizing ---- */
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    game.resize(W, H);
    if (!raf) paint();
  };

  /* ---- the frame ---- */
  function paint() {
    ctx.save();
    if (shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * shakeP * 2), Math.round((Math.random() - 0.5) * shakeP * 2));
    game.draw(ctx);
    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 0.42);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x - s.size / 2), Math.round(s.y - s.size / 2), s.size, s.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.max) * 2.4);
      ctx.font = api.font(t.size);
      const x = Math.max(70, Math.min(W - 70, t.x));
      ctx.fillStyle = '#12041f'; ctx.fillText(t.text, x + 2, t.y + 2);
      ctx.fillStyle = t.color; ctx.fillText(t.text, x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (flashT > 0) {
      ctx.globalAlpha = Math.min(0.55, flashT * 2);
      ctx.fillStyle = flashC;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (mode === 'play') game.update(dt);
    // the sparks and text keep settling for a moment after the run ends
    if (mode === 'play' || mode === 'over') {
      for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; }
      for (const t of texts) { t.life -= dt; t.y -= 34 * dt; }
      sparks = sparks.filter(s => s.life > 0);
      texts = texts.filter(t => t.life > 0);
      shakeT = Math.max(0, shakeT - dt);
      flashT = Math.max(0, flashT - dt);
    }
    if (raf) paint();
  }
  const runLoop = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };

  /* ---- panels ---- */
  const cta = buttons => `<div class="ap-cta">${buttons}</div>`;
  function show(html, focus = '[data-act]') {
    panel.innerHTML = html;
    panel.hidden = false;
    pauseBtn.disabled = true;
    panel.querySelector(focus)?.focus({ preventScroll: true });
  }
  function hidePanel() { panel.hidden = true; pauseBtn.disabled = false; }

  function intro() {
    mode = 'intro';
    const best = readBest(game.id);
    show(`
      <p class="ap-kicker">Bonus game</p>
      <h3>${esc(game.title)}</h3>
      ${game.intro()}
      ${cta(`<button class="btn btn-start" type="button" data-act="start"><span class="btn-arrow" aria-hidden="true"></span>Start</button>`)}
      <p class="ap-keys">${game.keys}</p>
      ${best ? `<p class="ap-best">Your best <b>${best}</b></p>` : ''}`);
  }

  /* ---- 3, 2, 1, GO ---- */
  function countdown(steps, ms, then) {
    mode = 'count';
    hidePanel();
    // focus the screen itself, so Space launches the ball instead of pressing a button
    stage.focus({ preventScroll: true });
    runLoop();
    let i = 0;
    const tick = () => {
      if (mode !== 'count') return;
      const n = steps[i++];
      countEl.textContent = n === 0 ? 'GO!' : String(n);
      countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      sfx.count(n);
      cdTimer = setTimeout(i < steps.length ? tick : () => { countEl.textContent = ''; then(); }, n === 0 ? ms * 0.55 : ms);
    };
    tick();
  }

  function start() {
    syncSound();
    texts = []; sparks = []; shakeT = 0; flashT = 0; banked = false;
    game.reset();
    countdown([3, 2, 1, 0], 560, () => { mode = 'play'; });
  }

  function pause() {
    if (mode !== 'play' && mode !== 'count') return;
    clearTimeout(cdTimer);
    countEl.textContent = '';
    mode = 'pause';
    stopLoop();
    paint();
    sfx.pause();
    show(`
      <p class="ap-kicker">${esc(game.title)}</p>
      <h3>Paused</h3>
      ${cta(`<button class="btn btn-start" type="button" data-act="resume"><span class="btn-arrow" aria-hidden="true"></span>Resume</button>
        <button class="btn btn-ghost" type="button" data-act="restart">Restart</button>
        <button class="btn btn-ghost" type="button" data-act="close">Quit</button>`)}`);
  }
  function resume() {
    if (mode !== 'pause') return;
    sfx.resume();
    countdown([3, 2, 1], 420, () => { mode = 'play'; });
  }

  /** The game calls this when the run is over. */
  function end({ title, score = 0, won = false }) {
    if (mode === 'over') return;
    mode = 'over';
    clearTimeout(cdTimer);
    const best = readBest(game.id), isBest = score > best;
    if (isBest) writeBest(game.id, score);
    const points = Math.min(score, BANK_CAP);
    if (!banked) { banked = true; onFinish?.(points); }
    const rank = game.rank?.(score);
    // let the last sparks settle for a moment before the panel drops in
    setTimeout(() => {
      if (mode !== 'over') return;
      stopLoop();
      paint();
      show(`
        <p class="ap-kicker">${won ? 'Stage clear' : 'Game over'}</p>
        <h3>${esc(title)}</h3>
        <dl class="ap-score">
          <div><dt>Score</dt><dd>${score}</dd></div>
          <div><dt>Best</dt><dd>${Math.max(best, score)}</dd></div>
        </dl>
        ${isBest && score ? '<p class="ap-new">New high score!</p>' : ''}
        ${rank ? `<p class="ap-rank">Rank <b>${esc(rank)}</b></p>` : ''}
        ${points ? `<p class="ap-bank">+${points} added to your 1UP score</p>` : ''}
        ${cta(`<button class="btn btn-start" type="button" data-act="start"><span class="btn-arrow" aria-hidden="true"></span>Play again</button>
          <button class="btn btn-ghost" type="button" data-act="close">Back to site</button>`)}`);
    }, reduced ? 0 : 650);
  }

  /* ---- leaving ---- */
  function close() {
    mode = 'closed';
    clearTimeout(cdTimer);
    stopLoop();
    ro.disconnect();
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onHide);
    document.documentElement.style.overflow = prevOverflow;
    el.remove();
    if (from?.isConnected) from.focus({ preventScroll: true });
    dispatchEvent(new Event('arcade:closed'));
  }

  /* ---- input ---- */
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (mode !== 'play') return;
    canvas.setPointerCapture?.(e.pointerId);
    game.pointer?.('down', ...at(e));
  });
  canvas.addEventListener('pointermove', e => { if (mode === 'play') game.pointer?.('move', ...at(e)); });
  canvas.addEventListener('pointerup', e => { if (mode === 'play') game.pointer?.('up', ...at(e)); });

  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); if (mode === 'play' || mode === 'count') pause(); else close(); return; }
    if ((e.key === 'p' || e.key === 'P') && (mode === 'play' || mode === 'pause')) { mode === 'play' ? pause() : resume(); return; }
    if (e.key === 'Tab') {                                   // keep focus inside the cabinet
      const f = [...el.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent);
      const i = f.indexOf(document.activeElement);
      if (i < 0) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0])?.focus(); }
      else if (e.shiftKey && i === 0) { e.preventDefault(); f.at(-1)?.focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
      return;
    }
    if (mode === 'play' && game.key?.('down', e)) e.preventDefault();
  };
  const onKeyUp = e => { game.key?.('up', e); };
  const onBlur = () => pause();
  const onHide = () => { if (document.hidden) pause(); };

  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'start' || act === 'restart') start();
    else if (act === 'resume') resume();
    else if (act === 'pause') pause();
    else if (act === 'close') close();
    else if (act === 'sfx') { sfx.set(!sfx.on, { quiet: true }); syncSound(); if (sfx.on) sfx.select(); }
  });
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onHide);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  game.setup?.(api);
  resize();
  intro();
}
