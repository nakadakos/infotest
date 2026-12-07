/* BONUS GAME -- "Brick Blast"
   A brick-breaker in three levels: the word INFOFEST (IF on phones), then
   2026, then a space invader with armoured bricks. Power-ups drop as the
   wall breaks: WIDE, x3, FIRE and +1UP. Clear all three to hear the victory
   fanfare. Runs inside the shared cabinet (cabinet.js); loaded on demand. */

import { openCabinet } from './cabinet.js';

const MAX_LIVES = 4;
const POWERUPS = [
  { type: 'wide', label: 'WIDE', color: '#35c8f0' },
  { type: 'multi', label: 'x3', color: '#F5E611' },
  { type: 'fire', label: 'FIRE', color: '#ff3da6' },
  { type: 'life', label: '+1UP', color: '#5ee6a8' },
];
const PINK = '#ff3da6', YELLOW = '#F5E611', CYAN = '#35c8f0', GREEN = '#5ee6a8', VIOLET = '#b78bff', ORANGE = '#F5A80C';

/* Letters five bricks tall. Wide screens get the full word, phones a short one. */
const GLYPH = {
  I: ['###', '.#.', '.#.', '.#.', '###'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  F: ['###', '#..', '##.', '#..', '#..'],
  O: ['###', '#.#', '#.#', '#.#', '###'],
  E: ['###', '#..', '##.', '#..', '###'],
  S: ['###', '#..', '###', '..#', '###'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  2: ['###', '..#', '###', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
  6: ['###', '#..', '###', '#.#', '###'],
};
/* chunkier letters for phones, where there is room for two */
const WIDE_GLYPH = {
  I: ['####', '.##.', '.##.', '.##.', '####'],
  F: ['####', '#...', '###.', '#...', '#...'],
  2: ['####', '...#', '####', '#...', '####'],
  6: ['####', '#...', '####', '#..#', '####'],
};
/* Level 3: an invader. X bricks are armoured and take two hits. */
const INVADER = [
  '..a.....a..',
  '...a...a...',
  '..bbbbbbb..',
  '.bbXbbbXbb.',
  'ccccccccccc',
  'c.cXXXXXc.c',
  'c.c.....c.c',
  '...dd.dd...',
];
const INVADER_COLORS = { a: GREEN, b: CYAN, c: VIOLET, d: PINK };

const LEVELS = [
  { name: 'INFOFEST', phone: 'IF', colors: [PINK, YELLOW, CYAN, GREEN] },
  { name: '2026', phone: '26', colors: [YELLOW, PINK, CYAN, ORANGE] },
  { name: 'INVADER', grid: INVADER },
];

function drawPixelCircle(ctx, cx, cy, r, fill, hi = '#ffffff') {
  const px = 2, g = r >= 6 ? 3 : 2, maxD2 = g === 3 ? 10 : 5;
  const ox = Math.round(cx) - 1, oy = Math.round(cy) - 1;
  ctx.fillStyle = fill;
  for (let dy = -g; dy <= g; dy++) {
    let lo = g + 1, hi2 = -g - 1;
    for (let dx = -g; dx <= g; dx++) if (dx * dx + dy * dy <= maxD2) { lo = Math.min(lo, dx); hi2 = Math.max(hi2, dx); }
    if (lo <= hi2) ctx.fillRect(ox + lo * px, oy + dy * px, (hi2 - lo + 1) * px, px);
  }
  ctx.fillStyle = hi;
  ctx.fillRect(ox - px, oy - (g - 1) * px, px, px);
  if (g >= 3) ctx.fillRect(ox - 2 * px, oy - px, px, px);
}

export function openBrickBlast(opts) {
  let api, W = 0, H = 0;
  let level = 0, bricks = [], balls = [], drops = [];
  let score = 0, lives = 3, streak = 0;
  let timers = { wide: 0, fire: 0 };
  let phase = 'play', phaseT = 0;          // play | clear (the pause between levels)
  const pad = { x: 0, y: 0, w: 110, h: 14 };
  const keys = { left: false, right: false };
  const phone = () => W < 640;

  const hud = () => {
    api.score(score);
    api.center(`${level + 1}/${LEVELS.length}`, { label: 'Level' });
    api.lives(lives, 3);
  };

  /* ---- building a level ---- */
  function build() {
    bricks = [];
    const L = LEVELS[level];
    let grid;                                              // rows of [char, color] or null
    if (L.grid) {
      grid = L.grid.map(row => [...row].map(ch => (ch === '.' ? null : { tough: ch === 'X', color: ch === 'X' ? '#d8d2e8' : INVADER_COLORS[ch] })));
    } else {
      const word = phone() ? L.phone : L.name;
      const set = phone() ? WIDE_GLYPH : GLYPH;
      grid = Array.from({ length: 5 }, () => []);
      [...word].forEach((ch, i) => {
        const g = set[ch] || GLYPH[ch];
        for (let r = 0; r < 5; r++) {
          if (i) grid[r].push(null);                       // a gap between letters
          for (const c of g[r]) grid[r].push(c === '#' ? { tough: level > 0 && r === 2, color: L.colors[i % L.colors.length] } : null);
        }
      });
      // from level 2 on, the middle bar of every letter is armoured
      for (const row of grid) for (const b of row) if (b?.tough) b.color = '#d8d2e8';
    }
    const cols = Math.max(...grid.map(r => r.length));
    const margin = phone() ? Math.max(18, Math.floor(W * 0.07)) : Math.max(18, Math.floor(W * 0.05));
    const gap = phone() ? Math.max(3, Math.floor(W / 110)) : Math.max(2, Math.min(4, Math.floor(W / 260)));
    const bw = Math.min(phone() ? 34 : 30, Math.max(6, Math.floor((W - margin * 2 - gap * (cols - 1)) / cols)));
    const bh = Math.max(phone() ? 14 : 9, Math.min(22, Math.round(bw * (phone() ? 0.66 : 0.7))));
    const x0 = Math.floor((W - (bw * cols + gap * (cols - 1))) / 2);
    const y0 = Math.max(46, Math.floor(H * 0.13));
    grid.forEach((row, r) => row.forEach((b, c) => {
      if (!b) return;
      bricks.push({ x: x0 + c * (bw + gap), y: y0 + r * (bh + gap), w: bw, h: bh, color: b.color, hp: b.tough ? 2 : 1, tough: b.tough, hit: 0 });
    }));
  }

  /* ---- paddle and balls ---- */
  const radius = () => (W < 520 ? 5 : 6);
  const baseSpeed = () => Math.max(300, Math.min(440, H * 0.62)) * (1 + level * 0.1);

  function layoutPaddle() {
    const base = Math.max(82, Math.min(132, Math.round(W * 0.2)));
    pad.w = timers.wide > 0 ? Math.min(Math.round(W * 0.44), Math.round(base * 1.5)) : base;
    pad.y = H - Math.max(42, Math.round(H * 0.08));
    pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, pad.x || W / 2));
    for (const b of balls) { b.r = radius(); if (b.stuck) { b.x = pad.x; b.y = pad.y - b.r - 2; } }
  }
  function serve() {
    balls = [{ x: pad.x, y: pad.y - radius() - 2, vx: 0, vy: 0, r: radius(), stuck: true, idle: 0 }];
  }
  function launch() {
    let went = false;
    for (const b of balls) {
      if (!b.stuck) continue;
      const a = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.24);
      b.vx = Math.sin(a) * baseSpeed();
      b.vy = -Math.cos(a) * baseSpeed();
      b.stuck = false;
      went = true;
    }
    if (went) api.sfx.paddle();
  }

  /* ---- power-ups ---- */
  function maybeDrop(x, y) {
    if (drops.length >= 3 || Math.random() > 0.22) return;
    const p = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    drops.push({ x, y, vy: Math.max(125, H * 0.22), w: W < 520 ? 38 : 44, h: W < 520 ? 16 : 18, ...p });
  }
  function catchDrop(d) {
    api.burst(d.x, pad.y, d.color, 12);
    api.buzz(14);
    if (d.type === 'wide') { timers.wide = 10; layoutPaddle(); api.sfx.powerup(); api.say(d.x, pad.y - 18, 'WIDE PADDLE!', d.color); }
    else if (d.type === 'fire') { timers.fire = 7; api.sfx.powerup(); api.say(d.x, pad.y - 18, 'FIREBALL!', d.color); }
    else if (d.type === 'life') {
      if (lives < MAX_LIVES) { lives++; api.sfx.life(); api.say(d.x, pad.y - 18, '+1 LIFE!', d.color); }
      else { score += 200; api.sfx.coin(); api.say(d.x, pad.y - 18, '+200 FULL HP', d.color); }
    } else if (d.type === 'multi') {
      const src = balls.find(b => !b.stuck) || balls[0];
      if (src) {
        if (src.stuck) launch();
        const speed = Math.max(baseSpeed(), Math.hypot(src.vx, src.vy)), base = Math.atan2(src.vx, -src.vy);
        for (const off of [-0.38, 0.38]) {
          if (balls.length >= 5) break;
          balls.push({ x: src.x, y: src.y, vx: Math.sin(base + off) * speed, vy: -Math.cos(base + off) * speed, r: src.r, stuck: false });
        }
      }
      api.sfx.powerup(); api.say(d.x, pad.y - 18, 'MULTIBALL x3!', d.color);
    }
  }

  /* ---- a level is clear ---- */
  function cleared() {
    const bonus = 500 + lives * 100;
    score += bonus;
    drops = []; balls = [];
    timers = { wide: 0, fire: 0 };
    layoutPaddle();
    hud();
    if (level === LEVELS.length - 1) {
      // the whole wall is down: the fanfare, then the results
      api.sfx.fanfare({ delay: 0.05 });
      api.flash('#F5E611', 0.3);
      api.end({ title: 'You defeated the default!', score, won: true });
      return;
    }
    api.sfx.clear(); api.buzz([20, 40, 20]);
    api.say(W / 2, H * 0.42, 'STAGE CLEAR!', '#F5E611', 14);
    api.say(W / 2, H * 0.42 + 30, `+${bonus} BONUS`, '#5ee6a8', 10);
    phase = 'clear'; phaseT = 1.7;
  }

  /* ---- one step of the simulation ---- */
  function step(dt) {
    if (timers.wide > 0) { timers.wide = Math.max(0, timers.wide - dt); if (!timers.wide) layoutPaddle(); }
    if (timers.fire > 0) timers.fire = Math.max(0, timers.fire - dt);

    const padSpeed = Math.max(420, W * 0.85);
    if (keys.left) pad.x -= padSpeed * dt;
    if (keys.right) pad.x += padSpeed * dt;
    pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, pad.x));

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += d.vy * dt;
      const caught = d.y + d.h / 2 >= pad.y && d.y - d.h / 2 <= pad.y + pad.h && Math.abs(d.x - pad.x) <= (d.w + pad.w) / 2;
      if (caught) { catchDrop(d); drops.splice(i, 1); } else if (d.y - d.h > H) drops.splice(i, 1);
    }

    const alive = [];
    for (const ball of balls) {
      if (ball.stuck) { ball.x = pad.x; ball.y = pad.y - ball.r - 2; alive.push(ball); continue; }
      // move in small steps so a fast ball can't tunnel through a brick
      const dist = Math.hypot(ball.vx, ball.vy) * dt;
      const n = Math.max(1, Math.ceil(dist / (ball.r * 0.9)));
      for (let s = 0; s < n; s++) {
        ball.x += (ball.vx * dt) / n;
        ball.y += (ball.vy * dt) / n;
        if (ball.x - ball.r <= 4) { ball.x = 4 + ball.r; ball.vx = Math.abs(ball.vx); api.sfx.wall(); }
        else if (ball.x + ball.r >= W - 4) { ball.x = W - 4 - ball.r; ball.vx = -Math.abs(ball.vx); api.sfx.wall(); }
        if (ball.y - ball.r <= 4) { ball.y = 4 + ball.r; ball.vy = Math.abs(ball.vy); api.sfx.wall(); }

        // the paddle: where it lands decides the angle it leaves at
        if (ball.vy > 0 && ball.y + ball.r >= pad.y && ball.y - ball.r <= pad.y + pad.h && Math.abs(ball.x - pad.x) <= pad.w / 2 + ball.r) {
          const at = Math.max(-1, Math.min(1, (ball.x - pad.x) / (pad.w / 2)));
          const speed = Math.min(baseSpeed() * 1.45, Math.hypot(ball.vx, ball.vy) * 1.015);
          ball.vx = Math.sin(at * 1.05) * speed;
          ball.vy = -Math.cos(at * 1.05) * speed;
          ball.y = pad.y - ball.r - 1;
          streak = 0;
          api.sfx.paddle(); api.buzz(6);
        }

        for (const b of bricks) {
          if (b.hp <= 0) continue;
          const cx = Math.max(b.x, Math.min(ball.x, b.x + b.w)), cy = Math.max(b.y, Math.min(ball.y, b.y + b.h));
          const dx = ball.x - cx, dy = ball.y - cy;
          if (dx * dx + dy * dy > ball.r * ball.r) continue;
          const fire = timers.fire > 0;
          if (!fire) {
            const l = ball.x + ball.r - b.x, r = b.x + b.w - (ball.x - ball.r), t = ball.y + ball.r - b.y, u = b.y + b.h - (ball.y - ball.r);
            if (Math.min(l, r) < Math.min(t, u)) { ball.vx = l < r ? -Math.abs(ball.vx) : Math.abs(ball.vx); }
            else { ball.vy = t < u ? -Math.abs(ball.vy) : Math.abs(ball.vy); }
          }
          b.hp = fire ? 0 : b.hp - 1;
          if (b.hp > 0) {                                  // an armoured brick cracks
            b.hit = 0.15;
            api.sfx.clank(); api.buzz(8);
            api.burst(b.x + b.w / 2, b.y + b.h / 2, '#ffffff', 5, 70);
          } else {
            streak++;
            const gain = (b.tough ? 40 : 20) + Math.min(streak - 1, 8) * 5;
            score += gain;
            api.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, b.tough ? 12 : 8);
            api.say(b.x + b.w / 2, b.y, streak > 2 ? `+${gain} x${streak}` : `+${gain}`);
            maybeDrop(b.x + b.w / 2, b.y + b.h / 2);
            fire ? api.sfx.fire() : api.sfx.brick(streak);
            api.buzz(10);
          }
          if (!fire) break;
        }
      }
      if (timers.fire > 0 && Math.random() < 0.45) api.burst(ball.x, ball.y, PINK, 1, 20);
      if (ball.y - ball.r <= H) alive.push(ball);
    }
    balls = alive;

    if (!balls.length) {
      lives--; streak = 0;
      drops = []; timers = { wide: 0, fire: 0 };
      layoutPaddle();
      api.flash('#ff3c5a', 0.25); api.shake(6, 0.25);
      api.sfx.hurt(); api.buzz([40, 40, 40]);
      if (lives <= 0) { hud(); api.sfx.error(); api.end({ title: 'Game over', score }); return; }
      serve();
    }
    for (const b of bricks) if (b.hit > 0) b.hit = Math.max(0, b.hit - dt);
    hud();
    if (bricks.every(b => b.hp <= 0)) cleared();
  }

  const game = {
    id: 'brickblast',
    title: 'Brick Blast',
    color: '#35c8f0',
    keys: 'Drag, mouse or arrow keys to move · tap or Space to launch · P to pause',
    intro: () => `
      <ul class="arcade-legend is-chips">
        ${POWERUPS.map(p => `<li><b class="chip-pu" style="--c:${p.color}">${p.label}</b><small>${{ wide: 'Wider paddle', multi: 'Three balls', fire: 'Smash through', life: 'Extra life' }[p.type]}</small></li>`).join('')}
      </ul>
      <p>Three walls to knock down: <b>${phone() ? 'IF' : 'INFOFEST'}</b>, then <b>${phone() ? '26' : '2026'}</b>, then an invader. Silver bricks take two hits. Catch what falls.</p>`,
    setup(a) { api = a; hud(); },
    resize(w, h) {
      const pw = W, rebuild = !api?.playing && phase === 'play' && (phone() !== (w < 640) || !bricks.length);
      W = w; H = h;
      if (rebuild || !pw) { build(); pad.x = W / 2; serve(); }
      else pad.x = (pad.x / pw) * W;
      layoutPaddle();
    },
    reset() {
      level = 0; score = 0; lives = 3; streak = 0;
      timers = { wide: 0, fire: 0 }; drops = []; phase = 'play';
      build();
      pad.x = W / 2;
      serve();
      layoutPaddle();
      hud();
    },
    update(dt) {
      if (phase === 'clear') {
        phaseT -= dt;
        if (phaseT <= 0) { level++; phase = 'play'; build(); serve(); layoutPaddle(); hud(); }
        return;
      }
      step(dt);
    },
    draw(ctx) {
      ctx.fillStyle = '#0a0218';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.fillStyle = 'rgba(53,200,240,.07)';
      for (let x = 16; x < W; x += 32) ctx.fillRect(x, 0, 1, H);
      for (let y = 16; y < H; y += 32) ctx.fillRect(0, y, W, 1);

      for (const b of bricks) {
        if (b.hp <= 0) continue;
        const bevel = b.h >= 14 ? 3 : 2;
        ctx.fillStyle = b.hit > 0 ? '#ffffff' : b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(255,255,255,.38)';
        ctx.fillRect(b.x, b.y, b.w, bevel);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.fillRect(b.x, b.y + b.h - bevel, b.w, bevel);
        if (b.tough) {
          ctx.fillStyle = 'rgba(18,4,31,.55)';                 // rivets, and a crack once it's hit
          ctx.fillRect(b.x + 2, b.y + bevel + 1, 2, 2);
          ctx.fillRect(b.x + b.w - 4, b.y + bevel + 1, 2, 2);
          if (b.hp === 1) {
            const mx = Math.round(b.x + b.w / 2);
            ctx.fillRect(mx - 1, b.y + 1, 2, Math.round(b.h / 2));
            ctx.fillRect(mx + 1, b.y + Math.round(b.h / 2), 2, Math.round(b.h / 2) - 1);
          }
        }
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = api.font(7);
      for (const d of drops) {
        const x = Math.round(d.x - d.w / 2), y = Math.round(d.y - d.h / 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 2, d.w + 4, d.h + 4);
        ctx.fillStyle = d.color; ctx.fillRect(x, y, d.w, d.h);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, d.w, 2);
        ctx.fillStyle = '#12041f'; ctx.fillText(d.label, Math.round(d.x), Math.round(d.y) + 1);
      }

      const px = Math.round(pad.x - pad.w / 2);
      ctx.fillStyle = timers.wide > 0 ? GREEN : CYAN;
      ctx.fillRect(px, pad.y, pad.w, pad.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 2, pad.y + 2, pad.w - 4, 3);
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.fillRect(px, pad.y + pad.h - 3, pad.w, 3);

      for (const b of balls) drawPixelCircle(ctx, b.x, b.y, b.r, timers.fire > 0 ? PINK : YELLOW, timers.fire > 0 ? YELLOW : '#ffffff');

      ctx.textAlign = 'left';
      ctx.font = api.font(8);
      let y = 18;
      if (timers.wide > 0) { ctx.fillStyle = CYAN; ctx.fillText(`WIDE ${Math.ceil(timers.wide)}s`, 12, y); y += 16; }
      if (timers.fire > 0) { ctx.fillStyle = PINK; ctx.fillText(`FIRE ${Math.ceil(timers.fire)}s`, 12, y); }

      ctx.textAlign = 'center';
      if (phase === 'clear' && phaseT < 1.1) {
        ctx.font = api.font(phone() ? 12 : 16);
        ctx.fillStyle = '#12041f'; ctx.fillText(`LEVEL ${level + 2}`, W / 2 + 3, H * 0.62 + 3);
        ctx.fillStyle = CYAN; ctx.fillText(`LEVEL ${level + 2}`, W / 2, H * 0.62);
      } else if (api.playing && balls.some(b => b.stuck)) {
        ctx.font = api.font(9);
        ctx.fillStyle = '#bfb0da';
        ctx.fillText('TAP OR SPACE TO LAUNCH', W / 2, pad.y - 34);
      }
    },
    pointer(type, x) {
      if (phase !== 'play') return;
      pad.x = Math.max(pad.w / 2 + 8, Math.min(W - pad.w / 2 - 8, x));
      if (type === 'down' && balls.some(b => b.stuck)) launch();
    },
    key(type, e) {
      const down = type === 'down', k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = down; return true; }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = down; return true; }
      if (down && (k === ' ' || k === 'ArrowUp') && phase === 'play') { launch(); return true; }
      return false;
    },
    rank: s => (s >= 6000 ? 'Default defeated' : s >= 3500 ? 'Wall wrecker' : s >= 1800 ? 'Brick breaker' : s >= 700 ? 'Bouncer' : 'Rookie'),
  };

  openCabinet(game, opts);
}
