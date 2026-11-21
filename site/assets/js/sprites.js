/* Original pixel art, drawn from tiny text bitmaps at runtime (no image files).
   Each character maps to a palette colour; "." is transparent. */

const PAL = {
  o: '#7a3d00', y: '#F5E611', w: '#fffbe0', d: '#F5A80C',     // gold
  k: '#12041f', W: '#ffffff',
  r: '#ff4d6d', s: '#8a1230', h: '#c9264a', l: '#ffa3b6',     // bug
  c: '#49c5c9', C: '#2b8c98', b: '#123a6b', B: '#1d5aa0',     // terminal
  g: '#5ee6a8', G: '#2fa675', e: '#e9fff4',                   // gem
  p: '#ff3da6', P: '#a3186b', v: '#b78bff', m: '#F5F2F7',
};

const mirror = rows => rows.map(r => [...r].reverse().join(''));

const COIN1 = [
  '....oooo....',
  '...oyyyyo...',
  '..oywyyyyo..',
  '..oywddyyo..',
  '..oywddydo..',
  '..oywddydo..',
  '..oyyddydo..',
  '..oyyddydo..',
  '..oyyddydo..',
  '..oyyyyddo..',
  '...oddddo...',
  '....oooo....',
];

const SPRITES = {
  coin0: [
    '....oooo....',
    '..ooyyyyoo..',
    '.oywwyyyyyo.',
    '.oywyddyyyo.',
    'oywyyddyyydo',
    'oywyyddyyydo',
    'oyyyyddyyydo',
    'oyyyyddyyydo',
    '.oyyyddyydo.',
    '.oyyyyyyddo.',
    '..ooddddoo..',
    '....oooo....',
  ],
  coin1: COIN1,
  coin2: [
    '....oooo....',
    '....owyo....',
    '....owyo....',
    '....owyo....',
    '....owyo....',
    '....oyyo....',
    '....oyyo....',
    '....oyyo....',
    '....oydo....',
    '....oydo....',
    '....oydo....',
    '....oooo....',
  ],
  coin3: mirror(COIN1),

  star: [
    '....y....',
    '....y....',
    '...yyy...',
    'yyyyyyyyy',
    '.yywyyyy.',
    '..yyyyy..',
    '..yyyyy..',
    '.yyy.yyy.',
    '.y.....y.',
  ],

  spark: [
    '...W...',
    '...W...',
    '..WWW..',
    'WWWWWWW',
    '..WWW..',
    '...W...',
    '...W...',
  ],

  heart: [
    '.rr.rr.',
    'rWrrrrr',
    'rrrrrrr',
    '.rrrrr.',
    '..rrr..',
    '...r...',
  ],

  // the fest mascot: a little terminal with a ">_" prompt
  term: [
    '.ccccccccc.',
    'cbbbbbbbbbc',
    'cbWbbbbbbbc',
    'cbbWbbbbbbc',
    'cbWbbWWWbbc',
    'cbbbbbbbbbc',
    '.CCCCCCCCC.',
    '....CCC....',
    '...CCCCC...',
  ],

  joystick: [
    '....pppp....',
    '...pWpppp...',
    '...pppppP...',
    '....pPPP....',
    '.....mm.....',
    '.....mm.....',
    '.....mm.....',
    '..vvvmmvvv..',
    '.vvvvvvvvvv.',
    'vvyvvvvvvpvv',
    'vvvvvvvvvvvv',
    '.PPPPPPPPPP.',
  ],

  trophy: [
    '.oooooooooo.',
    'oywyyyyyyydo',
    'oywyyyyyyydo',
    'o.oyyyyyyo.o',
    'o.oywyyydo.o',
    '.oooyyyyooo.',
    '...oyyydo...',
    '....oydo....',
    '....oydo....',
    '...oyyydo...',
    '..oyyyyydo..',
    '..oooooooo..',
  ],

  bugA: [
    '..l.....l..',
    '...l...l...',
    '....hhh....',
    'l..rrrrr..l',
    '.lrrsrsrrl.',
    '..rrrrrrr..',
    'llrrsrsrrll',
    '..rrrrrrr..',
    '.lrrsrsrrl.',
    'l..rrrrr..l',
    '....rrr....',
  ],
  bugB: [
    '...l...l...',
    '...l...l...',
    '....hhh....',
    '.l.rrrrr.l.',
    'l.rrsrsrr.l',
    '..rrrrrrr..',
    '.lrrsrsrrl.',
    'l.rrrrrrr.l',
    '..rrsrsrr..',
    '.l.rrrrr.l.',
    '....rrr....',
  ],

  gem: [
    '...ggg...',
    '..geegg..',
    '.geggGGg.',
    'gegggggGg',
    'ggggggGGg',
    '.ggggGGg.',
    '..gggGg..',
    '...gGg...',
    '....g....',
  ],

  cursor: [
    'p...........',
    'pp..........',
    'pWp.........',
    'pWWp........',
    'pWWWp.......',
    'pWWWWp......',
    'pWWWWWp.....',
    'pWWWWWWp....',
    'pWWWWWWWp...',
    'pWWWWWWWWp..',
    'pWWWWWWpppp.',
    'pWWWpWWp....',
    'pWWp.pWWp...',
    'pWp..pWWp...',
    'pp....pWWp..',
    'p......pp...',
  ],
};
SPRITES.cursorHot = SPRITES.cursor.map(r => r.replaceAll('W', 'y'));

const cache = new Map();

function paint(ctx, rows, scale, ox = 0, oy = 0) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const col = PAL[row[i]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + i * scale, oy + j * scale, scale, scale);
    }
  });
}

/** A sprite as an offscreen canvas (used by the mini-game). */
export function spriteCanvas(name, scale = 4) {
  const key = `c:${name}:${scale}`;
  if (cache.has(key)) return cache.get(key);
  const rows = SPRITES[name];
  const c = document.createElement('canvas');
  c.width = rows[0].length * scale;
  c.height = rows.length * scale;
  paint(c.getContext('2d'), rows, scale);
  cache.set(key, c);
  return c;
}

/** A sprite as a data: URL (used for CSS backgrounds and <img>). */
export function spriteURL(name, scale = 4) {
  const key = `u:${name}:${scale}`;
  if (!cache.has(key)) cache.set(key, spriteCanvas(name, scale).toDataURL());
  return cache.get(key);
}

/** Several same-sized sprites side by side: a sprite sheet for steps() animations. */
export function sheetURL(names, scale = 4) {
  const key = `s:${names.join()}:${scale}`;
  if (cache.has(key)) return cache.get(key);
  const w = SPRITES[names[0]][0].length * scale;
  const h = SPRITES[names[0]].length * scale;
  const c = document.createElement('canvas');
  c.width = w * names.length;
  c.height = h;
  const ctx = c.getContext('2d');
  names.forEach((n, i) => paint(ctx, SPRITES[n], scale, i * w, 0));
  cache.set(key, c.toDataURL());
  return cache.get(key);
}

/* ---- deterministic random ------------------------------------------- */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seededLevel = str => 60 + (hash(str) % 40);

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** A unique little pixel creature for each crew member, generated from their name. */
export function avatarURL(seed, color = '#ff3da6') {
  const key = `a:${seed}:${color}`;
  if (cache.has(key)) return cache.get(key);
  const R = rng(hash(seed));
  const W = 11, H = 11, half = 5, S = 8;
  const g = Array.from({ length: H }, () => Array(W).fill(0));
  const set = (x, y, v) => { if (y >= 0 && y < H && x >= 0 && x <= half) { g[y][x] = v; g[y][W - 1 - x] = v; } };

  // solid core, noisy silhouette around it
  for (let y = 2; y <= 8; y++) for (let x = 0; x <= half; x++) {
    const core = x >= 2 && y >= 3 && y <= 7;
    const p = core ? 1 : 0.2 + 0.16 * x + (y > 2 && y < 8 ? 0.18 : 0);
    if (R() < p) set(x, y, 1);
  }
  // ears / antennae and feet
  const ear = 1 + Math.floor(R() * 3);
  set(ear, 1, 1); if (R() < 0.6) set(ear, 0, 1);
  if (R() < 0.5) set(ear + 1, 1, 1);
  const foot = 1 + Math.floor(R() * 3);
  set(foot, 9, 1); if (R() < 0.6) set(foot, 10, 1);
  if (R() < 0.5) set(4, 9, 1);
  // a few darker "armor" pixels
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(R() * (half + 1)), y = 2 + Math.floor(R() * 7);
    if (g[y][x] === 1) set(x, y, 2);
  }
  // face: eyes + mouth
  const eyeY = 4 + (R() < 0.5 ? 0 : 1), eyeX = R() < 0.5 ? 3 : 4;
  set(eyeX, eyeY, 3); set(eyeX, eyeY - 1, 4);
  const mouthY = eyeY + 2;
  if (R() < 0.7) set(5, mouthY, 3);
  if (R() < 0.5) set(4, mouthY, 3);

  const colors = { 1: color, 2: shade(color, -70), 3: '#12041f', 4: '#ffffff' };
  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const ctx = c.getContext('2d');
  g.forEach((row, y) => row.forEach((v, x) => {
    if (!v) return;
    ctx.fillStyle = colors[v];
    ctx.fillRect(x * S, y * S, S, S);
  }));
  cache.set(key, c.toDataURL());
  return cache.get(key);
}

/** Tileable field of pixel stars for the fixed page background. */
export function starTile(size = 320, count = 46) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const R = rng(2026);
  const tints = ['#F5F2F7', '#F5F2F7', '#F5F2F7', '#9fe8ff', '#ffb3e0', '#F5E611'];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(R() * (size - 6)) + 3, y = Math.floor(R() * (size - 6)) + 3;
    ctx.fillStyle = tints[Math.floor(R() * tints.length)];
    ctx.globalAlpha = 0.25 + R() * 0.6;
    const big = R() < 0.14;
    ctx.fillRect(x, y, 2, 2);
    if (big) { ctx.fillRect(x - 2, y, 6, 2); ctx.fillRect(x, y - 2, 2, 6); }
  }
  return c.toDataURL();
}

/* ---- neon line icons -------------------------------------------------- */
const ICONS = {
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  flag: 'M5 22V3 M5 4h13l-3 4.5 3 4.5H5',
  code: 'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16',
  bug: 'M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0z M12 10v9 M3 13h5 M16 13h5 M4.5 6.5 8 9 M19.5 6.5 16 9 M4.5 20 8 17 M19.5 20 16 17 M9.5 4l1.5 2 M14.5 4 13 6',
  pen: 'M3 21l1.5-5.5L17 3l4 4L8.500 19.500z M14 6l4 4 M3 21l5.500-1.500',
  quiz: 'M3 3h18v18H3z M9 9.500a3 3 0 1 1 4.600 2.500c-1 .700-1.600 1.300-1.600 2.500 M12 17.500h.010',
  chip: 'M7 7h10v10H7z M10 10h4v4h-4z M9 2.500V7 M15 2.500V7 M9 17v4.500 M15 17v4.500 M2.500 9H7 M2.500 15H7 M17 9h4.500 M17 15h4.500',
  gamepad: 'M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.500 1.700L15 14H9l-1.500 1.700A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4z M7 10v3 M5.500 11.500h3 M16 10.500h.010 M18 12.500h.010',
  users: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M2 20c0-3.300 3-6 7-6s7 2.700 7 6 M16 4.500a3.500 3.500 0 0 1 0 6.500 M18 14.500c2.400.800 4 2.900 4 5.500',
  pin: 'M12 22s7-6.200 7-12a7 7 0 1 0-14 0c0 5.800 7 12 7 12z M12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  arrow: 'M4 12h15 M13 6l6 6-6 6',
  back: 'M20 12H5 M11 6l-6 6 6 6',
  close: 'M5 5l14 14 M19 5 5 19',
  instagram: 'M4 4h16v16H4z M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M17 7h.010',
  linkedin: 'M4 4h16v16H4z M8 11v5 M8 8h.010 M12 16v-5 M12 13a2 2 0 0 1 4 0v3',
  email: 'M3 5h18v14H3z M3 6l9 7 9-7',
};

export function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;
}
