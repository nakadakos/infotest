/* BONUS STAGE — "INFOFEST / IF Brick Blast"
   Arcade brick-breaker with power-ups, pixel-circle ball, and WebAudio SFX.
   Spells INFOFEST on tablets/desktops and IF on phones. Loaded on demand. */

import { icon } from './sprites.js';

const BEST_KEY = 'if26.brickblast.best';
const SFX_KEY = 'if26.sfx';
const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
const writeBest = v => { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* ignore */ } };

// 5-row compact pixel patterns for INFOFEST (desktop/tablet) and IF (phone)
const GLYPHS_INFOFEST = [
  { color: '#ff3da6', rows: ['###', '.#.', '.#.', '.#.', '###'] },
  { color: '#F5E611', rows: ['#..#', '##.#', '#.##', '#..#', '#..#'] },
  { color: '#35c8f0', rows: ['###', '#..', '##.', '#..', '#..'] },
  { color: '#5ee6a8', rows: ['###', '#.#', '#.#', '#.#', '###'] },
  { color: '#ff3da6', rows: ['###', '#..', '##.', '#..', '#..'] },
  { color: '#F5E611', rows: ['###', '#..', '##.', '#..', '###'] },
  { color: '#35c8f0', rows: ['###', '#..', '###', '..#', '###'] },
  { color: '#5ee6a8', rows: ['###', '.#.', '.#.', '.#.', '.#.'] },
];

const GLYPHS_IF = [
  { color: '#ff3da6', rows: ['####', '.##.', '.##.', '.##.', '####'] },
  { color: '#F5E611', rows: ['####', '#...', '###.', '#...', '#...'] },
];

const GRID_ROWS = 5;
const MAX_LIVES = 4;

const POWERUPS = [
  { type: 'wide', label: 'WIDE', color: '#35c8f0' },
  { type: 'multi', label: 'x3', color: '#F5E611' },
  { type: 'fire', label: 'FIRE', color: '#ff3da6' },
  { type: 'life', label: '+1UP', color: '#5ee6a8' },
];

function drawPixelCircle(ctx, cx, cy, r, fill, hi = '#ffffff') {
  const px = 2;
  const g = r >= 6 ? 3 : 2;
  const maxD2 = g === 3 ? 10 : 5;
  const ox = Math.round(cx) - Math.floor(px / 2);
  const oy = Math.round(cy) - Math.floor(px / 2);

  ctx.fillStyle = fill;
  for (let dy = -g; dy <= g; dy++) {
    let minDx = g + 1;
    let maxDx = -g - 1;
    for (let dx = -g; dx <= g; dx++) {
      if (dx * dx + dy * dy <= maxD2) {
        if (dx < minDx) minDx = dx;
        if (dx > maxDx) maxDx = dx;
      }
    }
    if (minDx <= maxDx) {
      ctx.fillRect(ox + minDx * px, oy + dy * px, (maxDx - minDx + 1) * px, px);
    }
  }

  ctx.fillStyle = hi;
  ctx.fillRect(ox - px, oy - (g - 1) * px, px, px);
  if (g >= 3) ctx.fillRect(ox - 2 * px, oy - px, px, px);
}

export function openBrickBlast({ sfx, buzz, onFinish }) {
  if (document.querySelector('.arcade')) return;

  const el = document.createElement('div');
  el.className = 'arcade';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Brick Blast mini-game');
  el.innerHTML = `
    <div class="arcade-bar">
      <span>Score <b data-g="score">0</b></span>
      <span class="arcade-time">Left <b data-g="left">0</b></span>
      <span class="arcade-right">
        <span class="arcade-lives" data-g="lives"><i></i><i></i><i></i></span>
        <button class="arcade-sfx" type="button" data-act="sfx" aria-pressed="${Boolean(sfx.on)}" aria-label="Sound effects">
          <svg class="ico ico-on" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z M16.5 9a4 4 0 0 1 0 6 M19 6.5a8 8 0 0 1 0 11" />
          </svg>
          <svg class="ico ico-off" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z M17 9.5l5 5 M22 9.5l-5 5" />
          </svg>
        </button>
        <button class="arcade-close" type="button" aria-label="Close game">${icon('close')}</button>
      </span>
    </div>
    <div class="arcade-stage"><canvas></canvas><div class="arcade-panel"></div></div>`;
  document.body.append(el);
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';

  const ui = Object.fromEntries([...el.querySelectorAll('[data-g]')].map(n => [n.dataset.g, n]));
  const sfxBtn = el.querySelector('[data-act="sfx"]');
  const stage = el.querySelector('.arcade-stage');
  const panel = el.querySelector('.arcade-panel');
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, raf = 0, last = 0, playing = false, finished = false;
  let activeWord = 'INFOFEST';
  let bricks = [], balls = [], drops = [], sparks = [], texts = [];
  let score = 0, lives = 3, streak = 0, flash = 0, awarded = false;
  let timers = { wide: 0, fire: 0 };
  let pad = { x: 0, y: 0, w: 110, h: 14 };
  const keys = { left: false, right: false };

  const syncSfxUI = () => {
    sfxBtn.setAttribute('aria-pressed', String(Boolean(sfx.on)));
    document.getElementById('sfx')?.setAttribute('aria-pressed', String(Boolean(sfx.on)));
  };

  function setIntroPanel() {
    if (playing || finished) return;
    panel.innerHTML = `
      <h3>${activeWord} Brick Blast</h3>
      <p>Move the paddle with your finger, mouse, or arrow keys to smash every brick in <b>${activeWord}</b>. Catch drops for <b>WIDE</b>, <b>x3</b>, <b>FIRE</b> &amp; <b>+1UP</b>!</p>
      <button class="btn btn-start" type="button" data-act="start">Start</button>`;
  }

  function buildBricks() {
    bricks = [];
    const isPhone = W < 640;
    const glyphs = isPhone ? GLYPHS_IF : GLYPHS_INFOFEST;
    activeWord = isPhone ? 'IF' : 'INFOFEST';
    const cols = glyphs.reduce((s, g) => s + g.rows[0].length, 0) + (glyphs.length - 1);

    const marginX = isPhone ? Math.max(18, Math.floor(W * 0.08)) : Math.max(18, Math.floor(W * 0.05));
    const gap = isPhone ? Math.max(3, Math.floor(W / 110)) : Math.max(2, Math.min(4, Math.floor(W / 260)));
    const maxBw = isPhone ? 32 : 26;
    const bw = Math.min(maxBw, Math.max(6, Math.floor((W - marginX * 2 - gap * (cols - 1)) / cols)));
    const bh = isPhone
      ? Math.max(14, Math.min(22, Math.round(bw * 0.68)))
      : Math.max(8, Math.min(18, Math.round(bw * 0.72)));
    const totalW = bw * cols + gap * (cols - 1);
    const startX = Math.floor((W - totalW) / 2);
    const startY = Math.max(46, Math.floor(H * 0.14));

    let colOffset = 0;
    for (const g of glyphs) {
      const gw = g.rows[0].length;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < gw; c++) {
          if (g.rows[r][c] !== '#') continue;
          bricks.push({
            x: startX + (colOffset + c) * (bw + gap),
            y: startY + r * (bh + gap),
            w: bw,
            h: bh,
            color: g.color,
            alive: true,
          });
        }
      }
      colOffset += gw + 1;
    }
  }

  function ballRadius() {
    return W < 520 ? 5 : 6;
  }

  function layoutPaddle() {
    const baseW = Math.max(82, Math.min(132, Math.round(W * 0.2)));
    pad.w = timers.wide > 0 ? Math.min(Math.round(W * 0.44), Math.round(baseW * 1.48)) : baseW;
    pad.h = 14;
    pad.y = H - Math.max(42, Math.round(H * 0.08));
    pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, pad.x || W / 2));
    const r = ballRadius();
    for (const b of balls) {
      b.r = r;
      if (b.stuck) {
        b.x = pad.x;
        b.y = pad.y - b.r - 2;
      }
    }
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevW = W, prevH = H;
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (!playing) {
      buildBricks();
      pad.x = W / 2;
      layoutPaddle();
      if (!finished) setIntroPanel();
      hud();
      draw();
    } else if (prevW && prevH) {
      pad.x = (pad.x / prevW) * W;
      layoutPaddle();
    }
  };

  function hud() {
    ui.score.textContent = score;
    ui.left.textContent = bricks.filter(b => b.alive).length;
    const totalHearts = Math.max(3, lives);
    if (ui.lives.children.length !== totalHearts) {
      ui.lives.innerHTML = Array.from({ length: totalHearts }, () => '<i></i>').join('');
    }
    [...ui.lives.children].forEach((h, i) => h.classList.toggle('off', i >= lives));
  }

  function resetBall() {
    const r = ballRadius();
    balls = [{ x: pad.x, y: pad.y - r - 2, vx: 0, vy: 0, r, stuck: true }];
  }

  function launchBall() {
    if (!playing) return;
    let launched = false;
    const speed = Math.max(300, Math.min(460, H * 0.68));
    for (const b of balls) {
      if (!b.stuck) continue;
      const angle = ((Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.24));
      b.vx = Math.sin(angle) * speed;
      b.vy = -Math.cos(angle) * speed;
      b.stuck = false;
      launched = true;
    }
    if (launched) sfx.paddle();
  }

  function start() {
    let autoStartedSfx = false;
    try {
      if (localStorage.getItem(SFX_KEY) === null && !sfx.on) {
        sfx.set(true);
        autoStartedSfx = true;
      }
    } catch { /* ignore */ }
    syncSfxUI();

    finished = false;
    score = 0; lives = 3; streak = 0; flash = 0; awarded = false;
    timers = { wide: 0, fire: 0 };
    drops = []; sparks = []; texts = [];
    buildBricks();
    pad.x = W / 2;
    resetBall();
    layoutPaddle();
    panel.hidden = true;
    playing = true; last = 0;
    hud();
    if (!autoStartedSfx) sfx.start();
    launchBall();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function finish(won) {
    playing = false;
    finished = true;
    cancelAnimationFrame(raf);
    drops = [];
    timers = { wide: 0, fire: 0 };
    if (won) score += 500;
    const best = readBest(), isBest = score > best;
    if (isBest) writeBest(score);
    won ? sfx.win() : sfx.error();
    panel.hidden = false;
    panel.innerHTML = `
      <h3>${won ? 'You defeated the default!' : 'Game Over!'}</h3>
      <p class="big">Score <b>${score}</b><br>Best <b>${Math.max(best, score)}</b>${isBest && score ? '<br>New high score!' : ''}</p>
      <button class="btn btn-start" type="button" data-act="start">Play again</button>
      <button class="btn btn-ghost" type="button" data-act="close">Back to site</button>`;
    if (!awarded) {
      awarded = true;
      onFinish?.(Math.min(score, 3000));
    }
    hud();
    draw();
  }

  function burst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 50 + Math.random() * 110;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, life: 0.4 });
    }
  }

  function say(x, y, text, color) { texts.push({ x, y, text, color, life: 0.85 }); }

  function spawnPowerup(x, y) {
    if (drops.length >= 3 || Math.random() > 0.24) return;
    const pick = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    const pw = W < 520 ? 36 : 42;
    const ph = W < 520 ? 16 : 18;
    drops.push({ x, y, vy: Math.max(125, H * 0.22), w: pw, h: ph, ...pick });
  }

  function applyPowerup(d) {
    burst(d.x, pad.y, d.color, 12);
    buzz(14);
    if (d.type === 'wide') {
      timers.wide = 10;
      layoutPaddle();
      sfx.powerup();
      say(d.x, pad.y - 18, 'WIDE PADDLE!', d.color);
    } else if (d.type === 'fire') {
      timers.fire = 7;
      sfx.powerup();
      say(d.x, pad.y - 18, 'FIREBALL!', d.color);
    } else if (d.type === 'life') {
      if (lives < MAX_LIVES) {
        lives++;
        sfx.life();
        say(d.x, pad.y - 18, '+1 LIFE!', d.color);
      } else {
        score += 200;
        sfx.coin?.();
        say(d.x, pad.y - 18, '+200 FULL HP', d.color);
      }
    } else if (d.type === 'multi') {
      const src = balls.find(b => !b.stuck) || balls[0];
      if (src) {
        if (src.stuck) launchBall();
        const speed = Math.max(300, Math.hypot(src.vx, src.vy));
        const baseAngle = Math.atan2(src.vx, -src.vy);
        for (const offset of [-0.38, 0.38]) {
          if (balls.length >= 4) break;
          const a = baseAngle + offset;
          balls.push({
            x: src.x,
            y: src.y,
            vx: Math.sin(a) * speed,
            vy: -Math.cos(a) * speed,
            r: src.r,
            stuck: false,
          });
        }
      }
      sfx.powerup();
      say(d.x, pad.y - 18, 'MULTIBALL x3!', d.color);
    }
  }

  function update(dt) {
    flash = Math.max(0, flash - dt);
    if (timers.wide > 0) {
      timers.wide = Math.max(0, timers.wide - dt);
      if (timers.wide === 0) layoutPaddle();
    }
    if (timers.fire > 0) timers.fire = Math.max(0, timers.fire - dt);

    const padSpeed = Math.max(420, W * 0.85);
    if (keys.left) pad.x -= padSpeed * dt;
    if (keys.right) pad.x += padSpeed * dt;
    pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, pad.x));

    // Falling power-ups
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += d.vy * dt;
      const caught =
        d.y + d.h / 2 >= pad.y &&
        d.y - d.h / 2 <= pad.y + pad.h &&
        d.x + d.w / 2 >= pad.x - pad.w / 2 &&
        d.x - d.w / 2 <= pad.x + pad.w / 2;
      if (caught) {
        applyPowerup(d);
        drops.splice(i, 1);
      } else if (d.y - d.h > H) {
        drops.splice(i, 1);
      }
    }

    const survivingBalls = [];
    for (const ball of balls) {
      if (ball.stuck) {
        ball.x = pad.x;
        ball.y = pad.y - ball.r - 2;
        survivingBalls.push(ball);
        continue;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (timers.fire > 0 && Math.random() < 0.45) {
        sparks.push({ x: ball.x, y: ball.y, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28, color: '#ff3da6', life: 0.22 });
      }

      if (ball.x - ball.r <= 4) { ball.x = 4 + ball.r; ball.vx = Math.abs(ball.vx); sfx.wall(); }
      else if (ball.x + ball.r >= W - 4) { ball.x = W - 4 - ball.r; ball.vx = -Math.abs(ball.vx); sfx.wall(); }
      if (ball.y - ball.r <= 4) { ball.y = 4 + ball.r; ball.vy = Math.abs(ball.vy); sfx.wall(); }

      // Paddle collision
      if (
        ball.vy > 0 &&
        ball.y + ball.r >= pad.y &&
        ball.y - ball.r <= pad.y + pad.h &&
        ball.x + ball.r >= pad.x - pad.w / 2 &&
        ball.x - ball.r <= pad.x + pad.w / 2
      ) {
        const hitPos = Math.max(-1, Math.min(1, (ball.x - pad.x) / (pad.w / 2)));
        const speed = Math.min(560, Math.hypot(ball.vx, ball.vy) * 1.015);
        const angle = hitPos * 1.05;
        ball.vx = Math.sin(angle) * speed;
        ball.vy = -Math.cos(angle) * speed;
        ball.y = pad.y - ball.r - 1;
        streak = 0;
        sfx.paddle();
        buzz(6);
      }

      // Brick collisions
      for (const b of bricks) {
        if (!b.alive) continue;
        const cx = Math.max(b.x, Math.min(ball.x, b.x + b.w));
        const cy = Math.max(b.y, Math.min(ball.y, b.y + b.h));
        const dx = ball.x - cx, dy = ball.y - cy;
        if (dx * dx + dy * dy <= ball.r * ball.r) {
          b.alive = false;
          if (timers.fire <= 0) {
            const overlapL = (ball.x + ball.r) - b.x;
            const overlapR = (b.x + b.w) - (ball.x - ball.r);
            const overlapT = (ball.y + ball.r) - b.y;
            const overlapB = (b.y + b.h) - (ball.y - ball.r);
            if (Math.min(overlapL, overlapR) < Math.min(overlapT, overlapB)) ball.vx = -ball.vx;
            else ball.vy = -ball.vy;
          }

          streak++;
          const gain = 20 + Math.min(streak - 1, 8) * 5;
          score += gain;
          burst(b.x + b.w / 2, b.y + b.h / 2, b.color);
          say(b.x + b.w / 2, b.y, streak > 2 ? `+${gain} x${streak}` : `+${gain}`, '#F5E611');
          spawnPowerup(b.x + b.w / 2, b.y + b.h / 2);
          timers.fire > 0 ? sfx.fire() : sfx.brick(streak);
          buzz(10);
          if (timers.fire <= 0) break;
        }
      }

      if (ball.y - ball.r <= H) survivingBalls.push(ball);
    }

    balls = survivingBalls;
    if (balls.length === 0) {
      lives--;
      streak = 0;
      flash = 0.25;
      drops = [];
      timers = { wide: 0, fire: 0 };
      layoutPaddle();
      sfx.hurt();
      buzz([40, 40, 40]);
      if (lives <= 0) { finish(false); return; }
      resetBall();
    }

    for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    for (const t of texts) { t.life -= dt; t.y -= 32 * dt; }
    sparks = sparks.filter(s => s.life > 0);
    texts = texts.filter(t => t.life > 0);

    hud();
    if (bricks.every(b => !b.alive)) finish(true);
  }

  function draw() {
    ctx.fillStyle = '#0a0218';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,61,166,.08)';
    for (let x = 16; x < W; x += 32) ctx.fillRect(x, 0, 1, H);
    for (let y = 16; y < H; y += 32) ctx.fillRect(0, y, W, 1);

    for (const b of bricks) {
      if (!b.alive) continue;
      const bevel = b.h >= 14 ? 3 : 2;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,.38)';
      ctx.fillRect(b.x, b.y, b.w, bevel);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(b.x, b.y + b.h - bevel, b.w, bevel);
    }

    // Power-up capsules
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '7px "Press Start 2P", monospace';
    for (const d of drops) {
      const dx = Math.round(d.x - d.w / 2);
      const dy = Math.round(d.y - d.h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - 2, dy - 2, d.w + 4, d.h + 4);
      ctx.fillStyle = d.color;
      ctx.fillRect(dx, dy, d.w, d.h);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(dx, dy, d.w, 2);
      ctx.fillStyle = '#12041f';
      ctx.fillText(d.label, Math.round(d.x), Math.round(d.y) + 1);
    }

    // Paddle
    const px = Math.round(pad.x - pad.w / 2);
    ctx.fillStyle = timers.wide > 0 ? '#5ee6a8' : '#35c8f0';
    ctx.fillRect(px, pad.y, pad.w, pad.h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 2, pad.y + 2, pad.w - 4, 3);

    // Pixel-circle ball(s)
    for (const ball of balls) {
      const fill = timers.fire > 0 ? '#ff3da6' : '#F5E611';
      const hi = timers.fire > 0 ? '#F5E611' : '#ffffff';
      drawPixelCircle(ctx, ball.x, ball.y, ball.r, fill, hi);
    }

    // Active timed power-up indicators
    if (playing && (timers.wide > 0 || timers.fire > 0)) {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.textAlign = 'left';
      let badgeY = 18;
      if (timers.wide > 0) {
        ctx.fillStyle = '#35c8f0';
        ctx.fillText(`WIDE ${Math.ceil(timers.wide)}s`, 12, badgeY);
        badgeY += 16;
      }
      if (timers.fire > 0) {
        ctx.fillStyle = '#ff3da6';
        ctx.fillText(`FIRE ${Math.ceil(timers.fire)}s`, 12, badgeY);
      }
    }

    if (playing && balls.some(b => b.stuck)) {
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bfb0da';
      ctx.fillText('TAP OR SPACE TO LAUNCH', W / 2, pad.y - 34);
    }

    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 0.4);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x - 3), Math.round(s.y - 3), 6, 6);
    }
    ctx.globalAlpha = 1;

    ctx.font = '9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2.4);
      const tx = Math.max(60, Math.min(W - 60, t.x));
      ctx.fillStyle = '#12041f'; ctx.fillText(t.text, tx + 2, t.y + 2);
      ctx.fillStyle = t.color; ctx.fillText(t.text, tx, t.y);
    }
    ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = `rgba(255,60,90,${flash * 1.6})`; ctx.fillRect(0, 0, W, H); }
  }

  function loop(now) {
    const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
    last = now;
    if (!document.hidden) update(dt);
    draw();
    if (playing) raf = requestAnimationFrame(loop);
  }

  function movePointer(clientX) {
    const r = canvas.getBoundingClientRect();
    pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, clientX - r.left));
  }

  function close() {
    playing = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    document.documentElement.style.overflow = prevOverflow;
    el.remove();
  }

  const onKeyDown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    if (e.key === ' ' && playing && balls.some(b => b.stuck)) { e.preventDefault(); launchBall(); }
  };
  const onKeyUp = e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  };

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    movePointer(e.clientX);
    if (playing && balls.some(b => b.stuck)) launchBall();
  });
  canvas.addEventListener('pointermove', e => {
    if (!playing) return;
    movePointer(e.clientX);
  });
  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'start') start();
    if (act === 'sfx') { sfx.set(!sfx.on); syncSfxUI(); }
    if (act === 'close' || e.target.closest('.arcade-close')) close();
  });
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  resize();
  el.querySelector('[data-act="start"]')?.focus({ preventScroll: true });
}
