/* BONUS STAGE — "Bug Smash"
   An original 30-second tap game: squash the bugs before they reach
   production, and keep your thumbs off the features. Loaded on demand. */

import { spriteCanvas, spriteURL, icon } from './sprites.js';

const BEST_KEY = 'if26.bugsmash.best';
const ROUND = 30;
const rand = (a, b) => a + Math.random() * (b - a);
const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
const writeBest = v => { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* ignore */ } };

export function openGame({ sfx, buzz, onFinish }) {
  if (document.querySelector('.arcade')) return;

  const el = document.createElement('div');
  el.className = 'arcade';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Bug Smash mini-game');
  el.innerHTML = `
    <div class="arcade-bar">
      <span>Score <b data-g="score">0</b></span>
      <span class="arcade-time"><b data-g="time">${ROUND}</b></span>
      <span class="arcade-right">
        <span class="arcade-lives" data-g="lives"><i></i><i></i><i></i></span>
        <button class="arcade-close" type="button" aria-label="Close game">${icon('close')}</button>
      </span>
    </div>
    <div class="arcade-stage"><canvas></canvas><div class="arcade-panel"></div></div>`;
  document.body.append(el);
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';

  const ui = Object.fromEntries([...el.querySelectorAll('[data-g]')].map(n => [n.dataset.g, n]));
  const stage = el.querySelector('.arcade-stage');
  const panel = el.querySelector('.arcade-panel');
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const bug = [spriteCanvas('bugA', 4), spriteCanvas('bugB', 4)];
  const gem = spriteCanvas('gem', 4);

  let W = 0, H = 0, raf = 0, last = 0, playing = false;
  let ents = [], splats = [], texts = [];
  let score = 0, lives = 3, time = ROUND, combo = 0, spawnIn = 0, flash = 0, elapsed = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (!playing) draw();
  };
  const prodY = () => H - 54;

  function hud() {
    ui.score.textContent = score;
    ui.time.textContent = Math.max(0, Math.ceil(time));
    [...ui.lives.children].forEach((h, i) => h.classList.toggle('off', i >= lives));
  }

  function start() {
    ents = []; splats = []; texts = [];
    score = 0; lives = 3; time = ROUND; combo = 0; spawnIn = 0.4; flash = 0; elapsed = 0;
    panel.hidden = true;
    playing = true; last = 0;
    hud();
    sfx.start();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function finish(reason) {
    playing = false;
    cancelAnimationFrame(raf);
    const best = readBest(), isBest = score > best;
    if (isBest) writeBest(score);
    reason === 'time' ? sfx.win() : sfx.error();
    panel.hidden = false;
    panel.innerHTML = `
      <h3>${reason === 'time' ? 'Time up!' : 'Prod is down!'}</h3>
      <p class="big">Score <b>${score}</b><br>Best <b>${Math.max(best, score)}</b>${isBest && score ? '<br>New high score!' : ''}</p>
      <button class="btn btn-start" type="button" data-act="start">Play again</button>
      <button class="btn btn-ghost" type="button" data-act="close">Back to site</button>`;
    onFinish?.(Math.min(score, 3000));
    draw();
  }

  function spawn() {
    const feature = Math.random() < 0.2;
    const speed = H * (0.15 + Math.min(elapsed, ROUND) / ROUND * 0.2) * rand(0.85, 1.2);
    ents.push({ feature, x: rand(34, W - 34), y: -30, vy: speed, ph: rand(0, 6.28), wob: rand(6, 20), t: 0 });
  }

  function say(x, y, text, color) { texts.push({ x, y, text, color, life: 0.8 }); }

  function hit(x, y) {
    if (!playing) return;
    let best = null, bd = 46 * 46;
    for (const e of ents) {
      const dx = e.sx - x, dy = e.y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) { combo = 0; return; }
    ents.splice(ents.indexOf(best), 1);
    if (best.feature) {
      lives--; combo = 0; flash = 0.25;
      say(best.sx, best.y, 'THAT WAS A FEATURE!', '#ff8585');
      sfx.hurt(); buzz([40, 40, 40]);
    } else {
      combo++;
      const gain = 10 + Math.min(combo - 1, 10) * 2;
      score += gain;
      splats.push({ x: best.sx, y: best.y, life: 0.35 });
      say(best.sx, best.y - 14, combo > 2 ? `+${gain} x${combo}` : `+${gain}`, '#F5E611');
      sfx.squash(); buzz(10);
    }
    hud();
    if (lives <= 0) finish('lives');
  }

  function loop(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!document.hidden) update(dt);
    draw();
    if (playing) raf = requestAnimationFrame(loop);
  }

  function update(dt) {
    elapsed += dt; time -= dt; flash = Math.max(0, flash - dt);
    spawnIn -= dt;
    if (spawnIn <= 0) { spawn(); spawnIn = 0.78 - Math.min(elapsed, ROUND) / ROUND * 0.46; }

    const line = prodY();
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i];
      e.t += dt; e.y += e.vy * dt;
      e.sx = Math.max(24, Math.min(W - 24, e.x + Math.sin(e.t * 3 + e.ph) * e.wob));
      if (e.y < line) continue;
      ents.splice(i, 1);
      if (e.feature) { score += 5; say(e.sx, line - 16, 'SHIPPED +5', '#5ee6a8'); }
      else { lives--; combo = 0; flash = 0.25; say(e.sx, line - 16, 'BUG IN PROD!', '#ff8585'); sfx.hurt(); buzz(60); }
    }
    for (const s of splats) s.life -= dt;
    for (const t of texts) { t.life -= dt; t.y -= 34 * dt; }
    splats = splats.filter(s => s.life > 0);
    texts = texts.filter(t => t.life > 0);

    hud();
    if (lives <= 0) finish('lives');
    else if (time <= 0) finish('time');
  }

  function draw() {
    ctx.fillStyle = '#0a0218';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,61,166,.08)';
    for (let x = 16; x < W; x += 32) ctx.fillRect(x, 0, 1, H);
    for (let y = 16; y < H; y += 32) ctx.fillRect(0, y, W, 1);

    // the production line the bugs are crawling toward
    const line = prodY();
    ctx.fillStyle = 'rgba(94,230,168,.1)';
    ctx.fillRect(0, line, W, H - line);
    ctx.fillStyle = '#5ee6a8';
    for (let x = 0; x < W; x += 16) ctx.fillRect(x, line, 10, 3);
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PRODUCTION', W / 2, line + 26);

    for (const s of splats) {
      const k = 1 - s.life / 0.35;
      ctx.fillStyle = `rgba(255,77,109,${1 - k})`;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283, r = 8 + k * 26;
        ctx.fillRect(Math.round(s.x + Math.cos(a) * r) - 3, Math.round(s.y + Math.sin(a) * r) - 3, 6, 6);
      }
    }
    for (const e of ents) {
      const img = e.feature ? gem : bug[Math.floor(e.t * 7) % 2];
      const x = Math.round((e.sx ?? e.x) - img.width / 2), y = Math.round(e.y - img.height / 2);
      ctx.drawImage(img, x, y);
    }
    ctx.font = '9px "Press Start 2P", monospace';
    for (const t of texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2.4);
      ctx.fillStyle = '#12041f'; ctx.fillText(t.text, Math.max(70, Math.min(W - 70, t.x)) + 2, t.y + 2);
      ctx.fillStyle = t.color; ctx.fillText(t.text, Math.max(70, Math.min(W - 70, t.x)), t.y);
    }
    ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = `rgba(255,60,90,${flash * 1.6})`; ctx.fillRect(0, 0, W, H); }
  }

  function close() {
    playing = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('keydown', onKey);
    document.documentElement.style.overflow = prevOverflow;
    el.remove();
  }
  const onKey = e => { if (e.key === 'Escape') close(); };

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    hit(e.clientX - r.left, e.clientY - r.top);
  });
  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'start') start();
    if (act === 'close' || e.target.closest('.arcade-close')) close();
  });
  addEventListener('keydown', onKey);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  panel.innerHTML = `
    <h3>Bug Smash</h3>
    <div class="arcade-legend">
      <span><i style="background-image:url('${spriteURL('bugA', 4)}')"></i>Smash</span>
      <span><i style="background-image:url('${spriteURL('gem', 4)}')"></i>Don't touch</span>
    </div>
    <p>Squash every bug before it reaches production. Tap a feature and you lose a life. You have ${ROUND} seconds.</p>
    <button class="btn btn-start" type="button" data-act="start">Start</button>`;
  resize();
  hud();
  el.querySelector('[data-act="start"]').focus({ preventScroll: true });
}
