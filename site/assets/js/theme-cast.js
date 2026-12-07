/* INFOFEST 2026 -- the cameos on the home page's "Theme: Arcadeverse".
   Every tap on the theme sends someone out, each with their own sound:
     Mario jumps and says one of his lines;
     a chomper eats a row of dots across the title, then the big one;
     a ghost floats up through the title and says boo;
     an alien steps down from above and the title zaps it;
     a star bounces off the title and the title flashes.
   The first tap is always Mario and the second the chomper, and the first
   five taps meet all five; after that they come in a shuffled order, never
   the same one twice in a row. A new tap cuts the last act off rather than
   piling on. The sprites are drawn in
   sprites.js; the recorded sounds (ghost, laser, alien, star) are CC0, see
   the README. With reduced motion the cameos stand still. */

import { sfx, buzz, fx, pop, centerOf, reduced, once } from './core.js';
import { sheetURL, spriteSize } from './sprites.js';

const SOUND = file => 'assets/sounds/' + file;
const VOICES = [
  ['sm64_mario_whoa.mp3', 0.45],
  ['sm64_mario_yahoo-online-audio-converter.mp3', 0.7],
  ['its-me-mario.mp3', 0.85],
].map(([file, vol]) => ({ url: SOUND(file), vol }));
const CLIP = {
  ghost: SOUND('ghost-whoosh.mp3'),
  pew: SOUND('laser-pew.mp3'),
  down: SOUND('alien-down.mp3'),
  star: SOUND('star-power-up.mp3'),
};

const shuffle = list => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/* `first` in that order, then all of `items` in a random order, then a
   fresh order, and so on: everyone once per round, never `prev` twice running */
function shuffled(items, first = []) {
  let left = first.slice();
  return prev => {
    if (!left.length) {
      left = shuffle(items);
      if (left[0] === prev) left.push(left.shift());
    }
    return left.shift();
  };
}

/* a sprite on stage: `frames` play on a loop, one round every `ms` */
function actor(frames, scale, ms = 0) {
  const [w, h] = spriteSize(frames[0]);
  const el = document.createElement('i');
  el.className = 'cast-actor' + (frames.length > 1 && ms ? ' is-anim' : '');
  el.style.cssText = `width:${w * scale}px;height:${h * scale}px;background-image:url(${sheetURL(frames, scale)});--frames:${frames.length};--ms:${ms}ms`;
  return el;
}

export function initThemeCast(btn) {
  const title = btn.querySelector('.about-theme');
  const mario = btn.querySelector('.theme-mario');
  const stage = document.createElement('span');
  stage.className = 'cast';
  stage.setAttribute('aria-hidden', 'true');
  btn.append(stage);

  /* the act on stage: its timers, sprites and sound. It clears itself away
     when it's over (`done`, the sound left to finish); a new tap ends it
     early (`cut`, the sound too). */
  let live = null;
  const begin = () => {
    live?.cut();
    const timers = [], els = [], clips = [];
    const act = {
      at: (ms, fn) => { timers.push(setTimeout(fn, ms)); },
      add: el => { stage.append(el); els.push(el); return el; },
      clip: (url, vol) => { if (sfx.clip(url, { vol })) clips.push(sfx.load(url)); },
      done() {
        timers.forEach(clearTimeout); els.forEach(e => e.remove());
        title.classList.remove('shiver', 'starry');
        if (live === act) live = null;
      },
      cut() { act.done(); clips.forEach(a => a.pause()); },
    };
    return (live = act);
  };
  // where things are, in the button's own pixels (it tilts on hover, so no rects)
  const box = () => {
    const [top, low] = title.children;
    return {
      W: btn.offsetWidth, H: btn.offsetHeight,
      gap: title.offsetTop + (top.offsetTop + top.offsetHeight + low.offsetTop) / 2,   // between "Theme" and "Arcadeverse"
      top: title.offsetTop + top.offsetTop,
    };
  };
  const at = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; return el; };
  const scaleFor = W => (W < 340 ? 2 : 3);

  /* with reduced motion: the character just shows up by the title for a moment */
  const still = (act, frame, s) => {
    const { W, top } = box();
    const [w, h] = spriteSize(frame);
    act.add(at(actor([frame], s), W / 2 - (w * s) / 2, top - h * s - 6));
    act.at(1300, act.done);
  };

  /* ---- Mario: a jump and a line ---- */
  const nextVoice = shuffled(VOICES);
  let voice = null;
  function marioAct(act) {
    if (!reduced) {
      if (mario) { mario.classList.remove('jump'); void mario.offsetWidth; mario.classList.add('jump'); }
      const c = centerOf(btn);
      fx.burst(c.x, c.y, { n: 16, colors: ['#F5E611', '#ff3da6', '#35c8f0', '#b78bff'] });
    }
    voice = nextVoice(voice);
    act.clip(voice.url, voice.vol);
  }

  /* ---- the chomper: eats the dots between the two lines, then the big one ---- */
  function chomperAct(act) {
    const { W, gap } = box(), s = scaleFor(W);
    if (reduced) { chomps(act, 4, 130); return still(act, 'chompA', s); }
    const size = 13 * s, n = Math.max(6, Math.round(W / 30)), dur = 1700;
    const y = gap - size / 2;
    const mouthAt = p => -size + p * (W + 2 * size) + size * 0.62;   // the mouth's x at progress p
    const when = x => ((x - size * 0.62 + size) / (W + 2 * size)) * dur;
    for (let k = 0; k < n; k++) {
      const big = k === n - 1, cx = ((k + 0.5) * W) / n;
      const dot = act.add(document.createElement('i'));
      dot.className = big ? 'cast-dot is-big' : 'cast-dot';
      at(dot, cx, gap);
      act.at(when(cx), () => {
        dot.remove();
        if (!big) { sfx.tone(k % 2 ? 290 : 540, 0.085, { to: k % 2 ? 540 : 290, vol: 0.05 }); return; }
        sfx.powerup(); buzz(16);
        const c = centerOf(chomp);
        fx.burst(c.x, c.y, { n: 18, colors: ['#ff3da6', '#F5E611', '#ffffff'] });
        chomp.classList.add('is-glow');
      });
    }
    const chomp = act.add(actor(['chompA', 'chompB', 'chompC', 'chompB'], s, 230));
    chomp.animate([
      { transform: `translate(${mouthAt(0) - size * 0.62}px, ${y}px)` },
      { transform: `translate(${mouthAt(1) - size * 0.62}px, ${y}px)` },
    ], { duration: dur, easing: `steps(${n * 3})`, fill: 'forwards' });
    act.at(dur + 50, act.done);
  }
  // the chomps on their own (reduced motion)
  function chomps(act, n, gapMs) {
    for (let k = 0; k < n; k++) act.at(k * gapMs, () => sfx.tone(k % 2 ? 290 : 540, 0.085, { to: k % 2 ? 540 : 290, vol: 0.05 }));
  }

  /* ---- the ghost: floats up through the title, wobbling, and says boo ---- */
  function ghostAct(act) {
    const { W, H } = box(), s = scaleFor(W) + 1;
    act.clip(CLIP.ghost, 0.5);
    if (reduced) return still(act, 'ghostA', s);
    const g = act.add(actor(['ghostA', 'ghostB'], s, 380)), gw = 14 * s;
    const x = W * 0.6 - gw / 2, y = H / 2 - gw / 2;
    g.animate([
      { transform: `translate(${x}px, ${y + 24}px)`, opacity: 0 },
      { transform: `translate(${x - 12}px, ${y - 20}px)`, opacity: 0.9, offset: 0.22 },
      { transform: `translate(${x + 12}px, ${y - 52}px)`, opacity: 0.9, offset: 0.48 },
      { transform: `translate(${x - 12}px, ${y - 84}px)`, opacity: 0.75, offset: 0.74 },
      { transform: `translate(${x + 4}px, ${y - 116}px)`, opacity: 0 },
    ], { duration: 1700, easing: 'steps(17)', fill: 'forwards' });
    title.classList.remove('shiver'); void title.offsetWidth; title.classList.add('shiver');
    act.at(420, () => { const c = centerOf(g); pop(c.x, c.y - 26, 'BOO!', '#b78bff'); });
    act.at(1750, act.done);
  }

  /* ---- the alien: three steps down, then the title zaps it ---- */
  function alienAct(act) {
    const { W, top } = box(), s = scaleFor(W) + 1;
    const aw = 13 * s, ah = 11 * s, x = W / 2 - aw / 2;
    const rows = [top - ah - 62, top - ah - 42, top - ah - 22];
    if (reduced) { act.clip(CLIP.pew, 0.4); act.at(260, () => act.clip(CLIP.down, 0.5)); return still(act, 'alienA', s); }
    const a = act.add(at(actor(['alienA', 'alienB'], s, 520), x, rows[0]));
    a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'steps(2)' });
    rows.forEach((y, k) => act.at(k * 260, () => {
      at(a, x, y);
      sfx.tone([131, 117, 104][k], 0.07, { type: 'triangle', vol: 0.09 });   // thump, thump, thump
    }));
    let beam = null;
    act.at(820, () => {
      beam = act.add(document.createElement('i'));
      beam.className = 'cast-beam';
      beam.style.cssText = `left:${W / 2 - 2}px;top:${rows[2] + ah}px;height:${top - rows[2] - ah + 8}px`;
      act.clip(CLIP.pew, 0.4);
    });
    act.at(940, () => {
      const c = centerOf(a);
      a.remove();
      beam?.classList.add('is-out');
      act.clip(CLIP.down, 0.5);
      buzz(20);
      fx.burst(c.x, c.y, { n: 22, speed: 4.2, colors: ['#49c5c9', '#e9fff4', '#F5E611'] });
      pop(c.x, c.y - 20, 'ZAP!', '#35c8f0');
    });
    act.at(1300, act.done);
  }

  /* ---- the star: bounces along the top of the title, which flashes ---- */
  function starAct(act) {
    const { W, top } = box(), s = scaleFor(W) + 1, sw = 9 * s;
    act.clip(CLIP.star, 0.5);
    if (reduced) return still(act, 'star', s);
    const st = act.add(actor(['star'], s));
    st.classList.add('cast-star');
    const x = W * 0.3 - sw / 2, y = top - sw + 4;
    st.animate([
      { transform: `translate(${x}px, ${y + 20}px) scale(.4)`, opacity: 0 },
      { transform: `translate(${x + W * 0.1}px, ${y - 64}px) scale(1)`, opacity: 1, offset: 0.18 },
      { transform: `translate(${x + W * 0.2}px, ${y}px)`, opacity: 1, offset: 0.38 },
      { transform: `translate(${x + W * 0.3}px, ${y - 44}px)`, opacity: 1, offset: 0.56 },
      { transform: `translate(${x + W * 0.4}px, ${y}px)`, opacity: 1, offset: 0.74 },
      { transform: `translate(${x + W * 0.5}px, ${y - 30}px) scale(1.1)`, opacity: 0 },
    ], { duration: 1400, easing: 'steps(18)', fill: 'forwards' });
    title.classList.remove('starry'); void title.offsetWidth; title.classList.add('starry');
    act.at(1300, () => { const c = centerOf(st); fx.burst(c.x, c.y, { n: 14, colors: ['#F5E611', '#ffffff', '#ff3da6', '#35c8f0'] }); });
    act.at(1450, act.done);
  }

  // Mario first (he was here first), then the chomper, then the other three
  // in any order, so the first five taps meet all five
  const ACTS = { mario: marioAct, chomper: chomperAct, ghost: ghostAct, alien: alienAct, star: starAct };
  const nextAct = shuffled(Object.keys(ACTS), ['mario', 'chomper', ...shuffle(['ghost', 'alien', 'star'])]);
  let last = null;

  // fetch the recordings once the theme is close to the screen
  new IntersectionObserver((seen, io) => {
    if (!seen.some(e => e.isIntersecting)) return;
    [...VOICES.map(v => v.url), ...Object.values(CLIP)].forEach(url => sfx.load(url));
    io.disconnect();
  }, { rootMargin: '600px 0px' }).observe(btn);

  btn.addEventListener('click', () => {
    const name = (last = nextAct(last));
    ACTS[name](begin());
    buzz(12);
    once('theme', 250, centerOf(btn), '+250 ARCADEVERSE!');
  });
}
