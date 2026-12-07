/* Attract mode for the cabinets in the bonus round: a tiny demo of each game
   playing itself on a low-res screen, the way arcade machines show off
   between players. main.js only runs it while the cabinet is on screen. */

import { spriteCanvas } from './sprites.js';

const W = 128, H = 96;        // the cabinet screen in game pixels; CSS scales it up crisply
const rand = (a, b) => a + Math.random() * (b - a);

export function attract(canvas, kind) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const step = (kind === 'brickblast' ? brickDemo : bugDemo)(ctx);
  let raf = 0, last = 0;
  const loop = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    step(dt);
    raf = requestAnimationFrame(loop);
  };
  return {
    start() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    /** draw one frame without animating (reduced motion, or before it scrolls in) */
    still() { step(0); },
  };
}

function backdrop(ctx) {
  ctx.fillStyle = '#0a0218';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,61,166,.1)';
  for (let x = 4; x < W; x += 8) ctx.fillRect(x, 0, 1, H);
  for (let y = 4; y < H; y += 8) ctx.fillRect(0, y, W, 1);
}

/* ---- Bug Smash: bugs crawl down, a cursor hunts them, features drift past ---- */
function bugDemo(ctx) {
  const bug = [spriteCanvas('bugA', 1), spriteCanvas('bugB', 1)];
  const gem = spriteCanvas('gem', 1), cur = spriteCanvas('cursor', 1);
  const line = H - 12;
  let ents = [], splats = [], spawn = 0, t = 0;
  const hand = { x: W / 2, y: H / 2, target: null, cool: 0 };
  // start mid-game, not on an empty screen
  for (let i = 0; i < 4; i++) ents.push({ x: rand(12, W - 12), y: rand(8, line - 20), vy: rand(9, 15), gem: i === 3, ph: rand(0, 6) });

  return dt => {
    t += dt;
    spawn -= dt;
    if (spawn <= 0) { ents.push({ x: rand(12, W - 12), y: -8, vy: rand(9, 16), gem: Math.random() < 0.22, ph: rand(0, 6) }); spawn = rand(0.5, 1.1); }
    for (const e of ents) { e.y += e.vy * dt; e.sx = e.x + Math.sin(t * 3 + e.ph) * 4; }
    ents = ents.filter(e => e.y < line);

    // the cursor goes for the bug closest to production and squashes it
    if (!hand.target || !ents.includes(hand.target)) {
      hand.target = ents.filter(e => !e.gem).sort((a, b) => b.y - a.y)[0] || null;
    }
    hand.cool -= dt;
    if (hand.target) {
      const e = hand.target, dx = e.sx - hand.x, dy = e.y - hand.y, d = Math.hypot(dx, dy);
      const sp = 110 * dt;
      if (d > sp) { hand.x += dx / d * sp; hand.y += dy / d * sp; }
      if (d < 4 && hand.cool <= 0) {
        splats.push({ x: e.sx, y: e.y, life: 0.35 });
        ents.splice(ents.indexOf(e), 1);
        hand.target = null;
        hand.cool = 0.25;
      }
    }
    for (const s of splats) s.life -= dt;
    splats = splats.filter(s => s.life > 0);

    backdrop(ctx);
    ctx.fillStyle = 'rgba(94,230,168,.12)';
    ctx.fillRect(0, line, W, H - line);
    ctx.fillStyle = '#5ee6a8';
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, line, 4, 1);
    for (const s of splats) {
      const k = 1 - s.life / 0.35;
      ctx.fillStyle = `rgba(255,77,109,${1 - k})`;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283, r = 3 + k * 9;
        ctx.fillRect(Math.round(s.x + Math.cos(a) * r) - 1, Math.round(s.y + Math.sin(a) * r) - 1, 2, 2);
      }
    }
    for (const e of ents) {
      const img = e.gem ? gem : bug[Math.floor(t * 7 + e.ph) % 2];
      ctx.drawImage(img, Math.round(e.sx - img.width / 2), Math.round(e.y - img.height / 2));
    }
    ctx.drawImage(cur, Math.round(hand.x - 1), Math.round(hand.y - 1));
  };
}

/* ---- Brick Blast: a ball, a paddle that plays itself, a wall to clear ---- */
function brickDemo(ctx) {
  const colors = ['#ff3da6', '#F5E611', '#35c8f0', '#5ee6a8'];
  const cols = 9, rows = 4, bw = 12, bh = 5, gap = 2;
  const x0 = Math.round((W - (cols * bw + (cols - 1) * gap)) / 2), y0 = 10;
  let bricks = [], sparks = [];
  const ball = { x: W / 2, y: H - 22, vx: 46, vy: -58 };
  const pad = { x: W / 2, w: 20, y: H - 9 };
  const build = () => {
    bricks = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: x0 + c * (bw + gap), y: y0 + r * (bh + gap), c: colors[r] });
  };
  build();
  // knock a few out first so the demo looks like a game in progress
  for (let i = 0; i < 7; i++) bricks.splice(Math.floor(Math.random() * bricks.length), 1);

  return dt => {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < 2) { ball.x = 2; ball.vx = Math.abs(ball.vx); }
    if (ball.x > W - 4) { ball.x = W - 4; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < 2) { ball.y = 2; ball.vy = Math.abs(ball.vy); }
    // the paddle drifts after the ball, a little late, like a person would
    pad.x += Math.max(-70 * dt, Math.min(70 * dt, ball.x + 1 - pad.x));
    if (ball.vy > 0 && ball.y + 2 >= pad.y && ball.y <= pad.y + 2 && Math.abs(ball.x + 1 - pad.x) <= pad.w / 2 + 2) {
      ball.vy = -Math.abs(ball.vy);
      ball.vx = (ball.x + 1 - pad.x) / (pad.w / 2) * 60 + rand(-6, 6);
      if (Math.abs(ball.vx) < 18) ball.vx = Math.sign(ball.vx || 1) * 18;
    }
    if (ball.y > H + 4) { ball.x = pad.x; ball.y = pad.y - 4; ball.vx = rand(-40, 40); ball.vy = -58; }
    for (let i = 0; i < bricks.length; i++) {
      const b = bricks[i];
      if (ball.x + 2 < b.x || ball.x > b.x + bw || ball.y + 2 < b.y || ball.y > b.y + bh) continue;
      bricks.splice(i, 1);
      ball.vy = -ball.vy;
      for (let k = 0; k < 6; k++) sparks.push({ x: b.x + bw / 2, y: b.y + bh / 2, vx: rand(-30, 30), vy: rand(-30, 30), c: b.c, life: 0.4 });
      break;
    }
    if (!bricks.length) build();
    for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    sparks = sparks.filter(s => s.life > 0);

    backdrop(ctx);
    for (const b of bricks) {
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.fillRect(b.x, b.y, bw, 1);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(b.x, b.y + bh - 1, bw, 1);
    }
    for (const s of sparks) { ctx.globalAlpha = Math.max(0, s.life / 0.4); ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#35c8f0';
    ctx.fillRect(Math.round(pad.x - pad.w / 2), pad.y, pad.w, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(pad.x - pad.w / 2) + 1, pad.y, pad.w - 2, 1);
    ctx.fillStyle = '#F5E611';
    ctx.fillRect(Math.round(ball.x), Math.round(ball.y), 3, 3);
  };
}
