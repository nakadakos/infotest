/* BONUS GAME -- "Bug Smash"
   An original 30-second tap game: squash the bugs before they reach
   production and keep your thumbs off the features. Golden bugs are worth
   five of the ordinary kind, and the rubber duck debugs the whole screen at
   once. Runs inside the shared cabinet (cabinet.js); loaded on demand. */

import { spriteCanvas, spriteURL } from './sprites.js';
import { openCabinet } from './cabinet.js';

const ROUND = 30;
const rand = (a, b) => a + Math.random() * (b - a);

export function openGame(opts) {
  let api, W = 0, H = 0, spr;
  let ents = [], splats = [];
  let score = 0, lives = 3, time = ROUND, combo = 0, spawnIn = 0, elapsed = 0, lastSec = ROUND, ducks = 0;
  const line = () => H - 54;                       // where production starts

  const hud = () => {
    api.score(score);
    const left = Math.max(0, Math.ceil(time));
    api.center(left, { label: 'Time', warn: left <= 5 });
    api.lives(lives, 3);
  };

  function spawn() {
    const p = Math.min(elapsed, ROUND) / ROUND;
    const roll = Math.random();
    const kind = roll < 0.18 ? 'feature'
      : roll < 0.25 ? 'gold'
        : roll < 0.28 && elapsed > 5 && !ents.some(e => e.kind === 'duck') && ducks < 2 ? 'duck'
          : 'bug';
    if (kind === 'duck') ducks++;
    const speed = H * (0.14 + p * 0.2) * rand(0.85, 1.2) * (kind === 'gold' ? 1.45 : kind === 'duck' ? 0.55 : 1);
    ents.push({ kind, x: rand(36, W - 36), y: -30, vy: speed, ph: rand(0, 6.28), wob: kind === 'gold' ? rand(18, 30) : rand(6, 20), t: 0 });
  }

  function squash(e, gain, color, text) {
    ents.splice(ents.indexOf(e), 1);
    score += gain;
    splats.push({ x: e.sx, y: e.y, life: 0.35, color });
    api.burst(e.sx, e.y, color, 8);
    api.say(e.sx, e.y - 16, text, color === '#ff4d6d' ? '#F5E611' : color);
  }

  function hurt(x, y, text) {
    lives--; combo = 0;
    api.say(x, y, text, '#ff8585');
    api.flash('#ff3c5a', 0.25);
    api.shake(7, 0.28);
    api.sfx.hurt(); api.buzz([40, 40, 40]);
  }

  function hit(x, y) {
    // the nearest thing under the finger; features get a smaller hit area so a
    // near miss on a bug doesn't cost a life
    let best = null, bd = Infinity;
    for (const e of ents) {
      const r = e.kind === 'feature' ? 30 : e.kind === 'duck' ? 52 : 46;
      const d = Math.hypot(e.sx - x, e.y - y);
      if (d < r && d < bd) { bd = d; best = e; }
    }
    if (!best) { combo = 0; api.sfx.miss(); return; }
    if (best.kind === 'feature') {
      ents.splice(ents.indexOf(best), 1);
      hurt(best.sx, best.y, 'THAT WAS A FEATURE!');
    } else if (best.kind === 'duck') {
      // rubber duck debugging: every bug on screen is fixed at once
      const bugs = ents.filter(e => e.kind === 'bug' || e.kind === 'gold');
      ents.splice(ents.indexOf(best), 1);
      for (const b of bugs) squash(b, b.kind === 'gold' ? 50 : 10, b.kind === 'gold' ? '#F5E611' : '#ff4d6d', b.kind === 'gold' ? '+50' : '+10');
      combo += bugs.length;
      api.say(best.sx, best.y - 10, bugs.length ? `DEBUGGED x${bugs.length}!` : 'QUACK!', '#F5E611', 11);
      api.flash('#F5E611', 0.18);
      api.sfx.quack(); api.buzz([20, 30, 20]);
    } else {
      combo++;
      const bonus = Math.min(combo - 1, 10) * 2;
      if (best.kind === 'gold') {
        squash(best, 50 + bonus * 2, '#F5E611', combo > 2 ? `+${50 + bonus * 2} x${combo}` : `+${50 + bonus * 2} GOLD`);
        api.sfx.gold(); api.buzz(16);
      } else {
        squash(best, 10 + bonus, '#ff4d6d', combo > 2 ? `+${10 + bonus} x${combo}` : `+${10 + bonus}`);
        api.sfx.squash(); api.buzz(10);
      }
    }
    hud();
    if (lives <= 0) over();
  }

  function over() {
    api.sfx.error();
    api.end({ title: 'Prod is down!', score });
  }

  const game = {
    id: 'bugsmash',
    title: 'Bug Smash',
    color: '#ff3da6',
    keys: 'Tap or click the bugs · P or Esc to pause',
    intro: () => `
      <ul class="arcade-legend">
        <li><i style="background-image:url('${spriteURL('bugA', 4)}')"></i>Bug<small>+10</small></li>
        <li><i style="background-image:url('${spriteURL('goldA', 4)}')"></i>Gold bug<small>+50</small></li>
        <li><i style="background-image:url('${spriteURL('duck', 4)}')"></i>Duck<small>Fixes all</small></li>
        <li class="is-bad"><i style="background-image:url('${spriteURL('gem', 4)}')"></i>Feature<small>Hands off</small></li>
      </ul>
      <p>Squash the bugs before they reach production. Hit a feature and you lose a life. ${ROUND} seconds, three lives, and quick hits stack a combo.</p>`,
    setup(a) {
      api = a;
      spr = {
        bug: [spriteCanvas('bugA', 4), spriteCanvas('bugB', 4)],
        gold: [spriteCanvas('goldA', 4), spriteCanvas('goldB', 4)],
        feature: [spriteCanvas('gem', 4)],
        duck: [spriteCanvas('duck', 4)],
      };
      hud();
    },
    resize(w, h) { W = w; H = h; },
    reset() {
      ents = []; splats = [];
      score = 0; lives = 3; time = ROUND; combo = 0; spawnIn = 0.4; elapsed = 0; lastSec = ROUND; ducks = 0;
      hud();
    },
    update(dt) {
      elapsed += dt; time -= dt;
      spawnIn -= dt;
      if (spawnIn <= 0) { spawn(); spawnIn = 0.8 - Math.min(elapsed, ROUND) / ROUND * 0.48; }

      // the last five seconds tick
      const sec = Math.ceil(time);
      if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0) api.sfx.tick(); }

      const y0 = line();
      for (let i = ents.length - 1; i >= 0; i--) {
        const e = ents[i];
        e.t += dt; e.y += e.vy * dt;
        e.sx = Math.max(26, Math.min(W - 26, e.x + Math.sin(e.t * (e.kind === 'duck' ? 1.6 : 3) + e.ph) * e.wob));
        if (e.y < y0) continue;
        ents.splice(i, 1);
        if (e.kind === 'feature') { score += 5; api.say(e.sx, y0 - 16, 'SHIPPED +5', '#5ee6a8', 8); }
        else if (e.kind === 'bug') hurt(e.sx, y0 - 16, 'BUG IN PROD!');
        else if (e.kind === 'gold') { combo = 0; api.say(e.sx, y0 - 16, 'IT GOT AWAY', '#bfb0da', 8); }
      }
      for (const s of splats) s.life -= dt;
      splats = splats.filter(s => s.life > 0);

      hud();
      if (lives <= 0) over();
      else if (time <= 0) { api.sfx.win(); api.end({ title: 'Time up!', score, won: true }); }
    },
    draw(ctx) {
      ctx.fillStyle = '#0a0218';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.fillStyle = 'rgba(255,61,166,.08)';
      for (let x = 16; x < W; x += 32) ctx.fillRect(x, 0, 1, H);
      for (let y = 16; y < H; y += 32) ctx.fillRect(0, y, W, 1);

      // production, the line the bugs are crawling toward
      const y0 = line();
      ctx.fillStyle = 'rgba(94,230,168,.1)';
      ctx.fillRect(0, y0, W, H - y0);
      ctx.fillStyle = '#5ee6a8';
      for (let x = 0; x < W; x += 16) ctx.fillRect(x, y0, 10, 3);
      ctx.font = api.font(8);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PRODUCTION', W / 2, y0 + 26);

      for (const s of splats) {
        const k = 1 - s.life / 0.35;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = s.color;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.283, r = 8 + k * 26;
          ctx.fillRect(Math.round(s.x + Math.cos(a) * r) - 3, Math.round(s.y + Math.sin(a) * r) - 3, 6, 6);
        }
        ctx.globalAlpha = 1;
      }
      for (const e of ents) {
        const frames = spr[e.kind];
        const img = frames[Math.floor(e.t * 7) % frames.length];
        const bob = e.kind === 'duck' ? Math.round(Math.sin(e.t * 5) * 3) : 0;
        const x = Math.round((e.sx ?? e.x) - img.width / 2), y = Math.round(e.y - img.height / 2) + bob;
        if (e.kind === 'gold' || e.kind === 'duck') {           // a glow so the good stuff stands out
          ctx.fillStyle = e.kind === 'gold' ? 'rgba(245,230,17,.18)' : 'rgba(255,251,224,.14)';
          ctx.fillRect(x - 6, y - 6, img.width + 12, img.height + 12);
        }
        ctx.drawImage(img, x, y);
      }

      if (combo >= 3) {
        ctx.font = api.font(10);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#12041f'; ctx.fillText(`COMBO x${combo}`, 16, 24);
        ctx.fillStyle = combo >= 10 ? '#F5E611' : '#ff3da6'; ctx.fillText(`COMBO x${combo}`, 14, 22);
      }
    },
    pointer(type, x, y) { if (type === 'down') hit(x, y); },
    rank: s => (s >= 1200 ? 'Legendary debugger' : s >= 800 ? '10x engineer' : s >= 500 ? 'Senior dev' : s >= 250 ? 'Junior dev' : 'Intern'),
  };

  openCabinet(game, opts);
}
