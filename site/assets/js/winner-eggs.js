/* INFOFEST 2026 -- the secrets in the Winners stage (home page).
   Tap a winner's name and it plays a little scene that suits the team; the
   trophies and the one event nobody won have one too. Each secret pays out once,
   the line under the scoreboards counts them, and finding them all sets off the
   fireworks. main.js marks the names with data-egg="<id>" (see eggFor). */

import { sfx, buzz, $, $$, esc, slug, reduced, centerOf, fx, state, once, watch, toast, pop, fireworks } from './core.js';
import { spriteURL, sheetURL, spriteSize } from './sprites.js';

const layer = () => $('#pops');
const rand = (a, b) => a + Math.random() * (b - a);
const later = (ms, fn) => setTimeout(fn, ms);

/* An element on the effects layer, placed by its centre, gone when its animation ends. */
function put(cls, x, y, html = '') {
  const el = document.createElement('div');
  el.className = `egg ${cls}`;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.innerHTML = html;
  layer().append(el);
  return el;
}
const play = (el, frames, opts) => {
  const a = el.animate(frames, { fill: 'both', ...opts });
  a.finished.then(() => el.remove(), () => el.remove());
  return a;
};
/* A sprite as a div; two names make it flip between them. */
function spriteAt(names, x, y, scale) {
  const [w, h] = spriteSize(names[0]);
  const el = put('egg-sprite', x, y);
  el.style.width = w * scale + 'px';
  el.style.height = h * scale + 'px';
  el.style.backgroundImage = `url("${names.length > 1 ? sheetURL(names, 4) : spriteURL(names[0], 4)}")`;
  if (names.length > 1) {
    el.style.backgroundSize = '200% 100%';
    el.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '100% 0' }], { duration: 560, iterations: Infinity, easing: 'steps(2, jump-none)' });
  }
  return el;
}
const shake = (el, px = 6, ms = 320) => el.animate(
  [0, -1, 1, -0.7, 0.5, 0].map((k, i) => ({ transform: `translate(${k * px}px, ${(i % 2 ? 1 : -1) * Math.abs(k) * px * 0.6}px)` })),
  { duration: ms, easing: 'steps(6)' });

/* Swap a name's text for a moment, then put the real one back. */
function retext(el, steps, ms) {
  const real = el.textContent;
  el.style.minWidth = el.offsetWidth + 'px';
  steps.forEach((t, i) => later(i * ms, () => { el.textContent = t; }));
  later(steps.length * ms, () => { el.textContent = real; el.style.minWidth = ''; });
  return steps.length * ms;
}

/* ==========================================================================
   THE SCENES: { say: the toast, ms: how long it holds the name, run(el, at) }
   ========================================================================== */
const EGGS = {
  /* the name decodes itself while green code rains down the screen */
  'glitch-matrix': {
    say: 'Glitch Matrix <b>rewrote the code</b>', ms: 1900,
    run(el) {
      const glyphs = '01<>/{}#$%&*+=?', real = el.textContent;
      retext(el, Array.from({ length: 16 }, (_, k) => [...real].map((c, i) => (c === ' ' || i < (k - 5) * real.length / 11 ? c : glyphs[(Math.random() * glyphs.length) | 0])).join('')), 70);
      const cols = Math.min(34, Math.round(innerWidth / 24));
      for (let i = 0; i < cols; i++) {
        const text = Array.from({ length: 12 }, () => (Math.random() < 0.5 ? '0' : '1')).join('<br>');
        play(put('egg-rain', (i + 0.5) * innerWidth / cols, 0, text),
          [{ transform: 'translate(-50%, -100%)' }, { transform: `translate(-50%, ${innerHeight + 20}px)` }],
          { duration: rand(1100, 2000), delay: rand(0, 500), easing: 'linear' });
      }
      for (let i = 0; i < 12; i++) sfx.tone(rand(500, 1900), 0.04, { type: 'pulse12', vol: 0.04, delay: i * 0.08 });
    },
  },

  /* a wave of aliens marches across; tap them all before they get away */
  'space-invaders': {
    say: 'Incoming! <b>Tap the aliens</b>', ms: 6200,
    run() {
      const cols = innerWidth < 600 ? 4 : 7, rows = 2, step = 50, w = cols * step;
      const wave = put('egg-wave', 0, 0);
      wave.style.width = w + 'px';
      let left = cols * rows;
      for (let i = 0; i < cols * rows; i++) {
        const a = spriteAt(['alienA', 'alienB'], (i % cols + 0.5) * step, (Math.floor(i / cols) + 0.5) * 46, 3);
        wave.append(a);
        a.addEventListener('pointerdown', e => {
          e.stopPropagation();
          fx.burst(e.clientX, e.clientY, { n: 16, colors: ['#49c5c9', '#ffffff', '#F5E611'] });
          sfx.squash(); buzz(12);
          a.remove();
          if (--left) return;
          pop(innerWidth / 2, innerHeight * 0.4, 'WAVE CLEARED!');
          fx.confetti(90); sfx.win();
          clearInterval(beat);
          wave.remove();
        });
      }
      const x1 = innerWidth - w - 12, top = innerHeight * 0.2, at = (x, row) => ({ transform: `translate(${x}px, ${top + row * 34}px)` });
      play(wave, [{ ...at(-w, 0), easing: 'steps(16)' }, { ...at(x1, 0), easing: 'steps(1)' }, { ...at(x1, 1), easing: 'steps(14)' }, { ...at(12, 1), easing: 'steps(1)' }, { ...at(12, 2), easing: 'steps(16)' }, at(innerWidth + 10, 2)],
        { duration: 6000 });
      let n = 0;
      const bass = [98, 87, 82, 73];
      const beat = setInterval(() => {
        if (!wave.isConnected) { clearInterval(beat); return; }
        sfx.tone(bass[n++ % 4], 0.12, { type: 'triangle', vol: 0.16 });
      }, 420);
    },
  },

  /* the name sprints off the right edge and comes back round from the left */
  'sonic-surge': {
    say: 'Sonic Surge <b>broke the sound barrier</b>', ms: 1300,
    run(el, at) {
      const r = el.getBoundingClientRect(), out = innerWidth - r.left + 30, back = -r.right - 30;
      el.animate([
        { transform: 'none', offset: 0 }, { transform: 'translateX(-14px) skewX(12deg)', offset: 0.16, easing: 'ease-in' },
        { transform: `translateX(${out}px) skewX(-28deg)`, offset: 0.44, easing: 'steps(1)' },
        { transform: `translateX(${back}px) skewX(-28deg)`, offset: 0.5, easing: 'ease-out' },
        { transform: 'translateX(12px) skewX(8deg)', offset: 0.88 }, { transform: 'none', offset: 1 },
      ], { duration: 1250 });
      for (let i = 0; i < 12; i++) {
        play(put('egg-streak', 0, at.y + rand(-26, 26)), [{ transform: 'translateX(-40vw)' }, { transform: 'translateX(120vw)' }],
          { duration: rand(260, 460), delay: 260 + i * 45, easing: 'linear' });
      }
      sfx.tone(180, 0.5, { type: 'sawtooth', to: 1500, vol: 0.05, delay: 0.12 });
      later(540, () => { sfx.noise(0.35, { hp: 500, vol: 0.12 }); shake($('#winners .wrap'), 5); });
    },
  },

  /* a heartbeat of neon rings */
  'cyber-pulse': {
    say: 'Cyber Pulse <b>detected</b>', ms: 1700,
    run(el, at) {
      [0, 180, 700, 880].forEach((ms, i) => later(ms, () => {
        const ring = put('egg-ring', at.x, at.y);
        ring.style.color = i % 2 ? '#ff3da6' : '#35c8f0';
        play(ring, [{ transform: 'translate(-50%, -50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }], { duration: 800, easing: 'steps(12)' });
        el.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 170, easing: 'steps(4)' });
        sfx.tone(i % 2 ? 98 : 131, 0.16, { type: 'triangle', vol: 0.2, to: 60 });
        buzz(20);
      }));
    },
  },

  /* a run of hits, then the finisher */
  'combo-breakers': {
    say: 'Combo Breakers <b>10 hit combo!</b>', ms: 1900,
    run(el, at) {
      for (let i = 1; i <= 10; i++) {
        later(i * 120, () => {
          const x = at.x + rand(-70, 70), y = at.y + rand(-34, 34);
          fx.burst(x, y, { n: 7, colors: ['#ff4d6d', '#F5A80C', '#ffffff'] });
          shake(el, i < 10 ? 5 : 12, 130);
          sfx.brick(i);
          if (i % 2) return;
          play(put('egg-hit', at.x, at.y - 46, `x${i}`), [{ transform: 'translate(-50%, -50%) scale(1.7)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.5 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }], { duration: 260, easing: 'steps(4)' });
        });
      }
      later(1400, () => { pop(at.x, at.y - 30, 'COMBO!', '#ff4d6d'); fx.burst(at.x, at.y, { n: 34, speed: 8 }); sfx.hurt(); buzz([30, 30, 60]); });
    },
  },

  /* the name fades out and the ghosts it left float away */
  'pixel-phantoms': {
    say: 'Pixel Phantoms <b>were never here</b>', ms: 2600,
    run(el, at) {
      el.animate([{ opacity: 1 }, { opacity: 0, offset: 0.2 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], { duration: 2600, easing: 'steps(14)' });
      for (let i = 0; i < 6; i++) {
        const sway = rand(16, 46) * (i % 2 ? 1 : -1), x = at.x + (i - 2.5) * 34;
        const ghost = spriteAt(['ghostA', 'ghostB'], x, at.y, 3);
        play(ghost, [0, 1, 2, 3, 4].map(k => ({ transform: `translate(calc(-50% + ${k % 2 ? sway : 0}px), calc(-50% - ${k * 70}px))`, opacity: k === 4 ? 0 : 0.9 })),
          { duration: 2300, delay: 200 + i * 90 });
      }
      [659, 622, 587, 554].forEach((f, i) => sfx.tone(f, 0.4, { type: 'sine', vol: 0.12, delay: i * 0.24, hold: true, vib: 0.03 }));
    },
  },

  /* Hack Quest's winner: a crown of fireworks over the name */
  epitome: {
    say: 'Epitome: <b>the best of the best</b>', ms: 1500,
    run(el, at) {
      [-120, 0, 120].forEach((dx, i) => later(i * 260, () => {
        fx.firework(Math.min(innerWidth - 40, Math.max(40, at.x + dx)), Math.max(90, at.y - 130 - (i === 1 ? 40 : 0)), ['#F5E611', '#fff7a8', '#ff3da6']);
        sfx.noise(0.25, { hp: 900, vol: 0.08 });
      }));
      sfx.seq([784, 988, 1175, 1568], 0.12, { vol: 0.07, type: 'pulse25' });
    },
  },

  /* three giant footsteps */
  'tech-titans': {
    say: 'Tech Titans <b>are on the move</b>', ms: 1700,
    run(el, at) {
      for (let i = 0; i < 3; i++) {
        later(i * 480, () => {
          shake($('#winners .wrap'), 9 + i * 4, 300);
          el.animate([{ transform: 'translateY(-16px) scale(1.15)' }, { transform: 'scale(1.1, .8)' }, { transform: 'none' }], { duration: 300, easing: 'steps(5)' });
          for (let k = -2; k <= 2; k++) fx.burst(at.x + k * 34, at.y + 16, { n: 6, colors: ['#bfb0da', '#8a78ad', '#ffffff'], speed: 3 });
          sfx.tone(82, 0.26, { type: 'triangle', to: 36, vol: 0.3 });
          sfx.noise(0.16, { hp: 200, vol: 0.1 });
          buzz(50);
        });
      }
    },
  },

  /* GG, everywhere */
  ggx: {
    say: 'GG <b>from GGX</b>', ms: 1500,
    run() {
      for (let i = 0; i < 16; i++) {
        later(i * 75, () => {
          const gg = put('egg-gg', rand(40, innerWidth - 40), rand(100, innerHeight - 120), 'GG');
          gg.style.color = ['#ff5252', '#F5E611', '#35c8f0', '#ff3da6'][i % 4];
          gg.style.fontSize = rand(16, 44) + 'px';
          play(gg, [{ transform: 'translate(-50%, -50%) scale(0)' }, { transform: 'translate(-50%, -50%) scale(1.2)', offset: 0.2 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }], { duration: 900, easing: 'steps(10)' });
          sfx.tone(392 * 2 ** ((i % 8) / 12), 0.05, { type: 'pulse25', vol: 0.05 });
        });
      }
    },
  },

  /* light pours out from behind the name */
  radiants: {
    say: 'Radiants <b>at full brightness</b>', ms: 2000,
    run(el, at) {
      play(put('egg-sun', at.x, at.y), [
        { transform: 'translate(-50%, -50%) scale(0) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1) rotate(20deg)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%, -50%) scale(1.1) rotate(50deg)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -50%) scale(1.3) rotate(70deg)', opacity: 0 },
      ], { duration: 2000 });
      [523, 659, 784, 1047].forEach((f, i) => sfx.tone(f, 1.2 - i * 0.15, { type: 'triangle', vol: 0.07, delay: i * 0.1, hold: true }));
    },
  },

  /* placards bob up from the bottom of the screen */
  'protest-boys': {
    say: 'Protest Boys <b>demand a rematch</b>', ms: 2800,
    run() {
      const signs = ['One more round!', 'Revive us!', 'Chicken dinner now!', 'Longer lunch break'].slice(0, innerWidth < 600 ? 3 : 4);
      signs.forEach((t, i) => {
        const s = put('egg-sign', (i + 0.5) * innerWidth / signs.length, innerHeight, `<b>${t}</b>`), tilt = i % 2 ? 4 : -4;
        const y = k => ({ transform: `translate(-50%, ${k}%) rotate(${tilt}deg)` });
        play(s, [y(10), { ...y(-100), offset: 0.14 }, { ...y(-86), offset: 0.28 }, { ...y(-100), offset: 0.42 }, { ...y(-86), offset: 0.56 }, { ...y(-100), offset: 0.7 }, { ...y(-86), offset: 0.82 }, y(10)], { duration: 2600, delay: i * 70 });
      });
      for (let i = 0; i < 4; i++) { sfx.tone(196, 0.12, { vol: 0.07, delay: 0.3 + i * 0.5 }); sfx.tone(262, 0.16, { vol: 0.07, delay: 0.5 + i * 0.5 }); }
    },
  },

  /* two of everything */
  '2welx': {
    say: '2welx <b>x2</b>', ms: 1500,
    run(el, at) {
      for (const dir of [-1, 1]) {
        const twin = put('egg-twin', at.x, at.y, esc(el.textContent));
        twin.style.color = dir < 0 ? '#F5A80C' : '#35c8f0';
        play(twin, [{ transform: 'translate(-50%, -50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${dir * 46}px), calc(-50% - 30px)) scale(1.3)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${dir * 46}px), calc(-50% - 30px)) scale(1.3)`, opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -50%)', opacity: 0 }], { duration: 1400, easing: 'steps(8)' });
      }
      sfx.coin(); later(220, () => sfx.coin());
    },
  },

  /* maybe trying? definitely tried */
  wemaybetrying: {
    say: 'No maybe <b>about it</b>', ms: 2300,
    run(el) {
      retext(el, ['WeMaybe...', 'WeMaybe?', 'WeProbably', 'WeDefinitely', 'WeDefinitelyDid!'], 440);
      [330, 349, 392, 440, 659].forEach((f, i) => sfx.tone(f, 0.12, { vol: 0.06, delay: i * 0.44 }));
    },
  },

  /* FIFA: the ball bounces in and the net shakes */
  goal: {
    say: 'GOOOAL! <b>Top corner</b>', ms: 1700,
    run(el, at) {
      const ball = spriteAt(['ball'], at.x, at.y, 4);
      const go = (x, y, turn) => ({ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${turn}deg)` });
      const from = -at.x - 40;
      play(ball, [{ ...go(from, -150, -900), easing: 'ease-in' }, { ...go(from * 0.6, 20, -600), offset: 0.28, easing: 'ease-out' }, { ...go(from * 0.35, -90, -360), offset: 0.45, easing: 'ease-in' }, { ...go(from * 0.12, 20, -100), offset: 0.6, easing: 'ease-out' }, { ...go(0, -6, 0), offset: 0.75 }, { ...go(0, -6, 0), opacity: 0 }], { duration: 1500 });
      [420, 900].forEach(ms => later(ms, () => sfx.paddle()));
      later(1120, () => {
        pop(at.x, at.y - 24, 'GOAL!', '#5ee6a8');
        fx.confetti(80); shake(el, 8); sfx.noise(0.9, { hp: 700, vol: 0.12 }); sfx.start(); buzz([40, 40, 80]);
      });
    },
  },

  /* Arcade Drift: nobody crossed the line, so the robot goes for a lap alone */
  robot: {
    say: 'The robot <b>is still lapping</b>', ms: 3000,
    run(el) {
      const row = el.closest('.board-row'), r = row.getBoundingClientRect();
      const bot = put('egg-bot', r.left, r.bottom, $('.board-ev .ico', row).outerHTML);
      const x = [0, 0.3, 0.42, 0.5, 0.62, 1].map(k => k * (r.width - 20)), y = [0, 0, -14, 10, 0, 0];
      play(bot, x.map((v, i) => ({ transform: `translate(${v}px, calc(-100% + ${y[i]}px)) rotate(${[0, 0, -18, 16, 0, 0][i]}deg)` })), { duration: 2800 });
      for (let i = 0; i < 14; i++) sfx.tone(i % 2 ? 196 : 220, 0.07, { type: 'pulse12', vol: 0.045, delay: i * 0.19 });
    },
  },
};

/** The secret behind a result: by team name, by the team under a college, or FIFA's ball. */
export function eggFor(p, eventId) {
  for (const key of [slug(p.name), slug(p.from)]) if (Object.hasOwn(EGGS, key)) return key;
  return eventId === 'fifa' ? 'goal' : '';
}

export function initWinnerEggs(section) {
  const names = $$('[data-egg]', section);
  const ids = new Set([...names.map(el => el.dataset.egg), 'trophy']);
  const found = () => [...ids].filter(id => state.flags.has('egg:' + id)).length;

  const note = $('#win-secrets');
  watch(() => {
    const n = found();
    note.innerHTML = n === ids.size ? `Every secret found. <b>${n}/${ids.size}</b>`
      : `Psst: the winners are hiding something. Tap their names. <b>${n}/${ids.size}</b>`;
  });

  /* the first time pays out; the last one to be found gets the fireworks */
  const reward = (id, at) => {
    if (!once('egg:' + id, 250, { x: at.x, y: at.y - 40 }) || found() < ids.size) return;
    later(2600, () => { toast('All the winners\' secrets <b>found!</b>'); fireworks(); sfx.win(); });
  };

  let busy = false, cups = 0, cupTimer = 0;
  section.addEventListener('click', e => {
    const name = e.target.closest('[data-egg]'), cup = e.target.closest('.pod-cup');
    if (name && !busy) {
      const egg = EGGS[name.dataset.egg], at = centerOf(name);
      busy = true;
      later(reduced ? 300 : egg.ms, () => { busy = false; });
      toast(egg.say);
      if (reduced) sfx.select(); else egg.run(name, at);
      reward(name.dataset.egg, at);
    } else if (cup) {
      // a trophy hops and spills coins; five quick taps on them set one off
      const at = centerOf(cup);
      clearTimeout(cupTimer);
      cupTimer = later(1400, () => { cups = 0; });
      cups++;
      sfx.brick(cups * 2); buzz(15);
      if (!reduced) {
        cup.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-12deg)' }, { transform: 'translateY(0) rotate(9deg)' }, { transform: 'none' }], { duration: 340, easing: 'steps(6)' });
        fx.burst(at.x, at.y - 20, { n: 12, colors: ['#F5E611', '#F5A80C', '#fffbe0'], speed: 5 });
      }
      if (cups < 5) return;
      cups = 0;
      toast('Champions! <b>Take a bow</b>');
      sfx.power();
      if (!reduced) [-1, 0, 1].forEach((k, i) => later(i * 200, () => fx.firework(innerWidth * (0.5 + k * 0.28), innerHeight * 0.3)));
      reward('trophy', at);
    }
  });
}
