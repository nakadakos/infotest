/* Original pixel art, drawn from tiny text bitmaps at runtime (no image files).
   Each character maps to a palette colour; "." is transparent. */

const PAL = {
  o: '#7a3d00', y: '#F5E611', w: '#fffbe0', d: '#F5A80C',     // gold
  k: '#12041f', W: '#ffffff',
  r: '#ff4d6d', s: '#8a1230', h: '#c9264a', l: '#ffa3b6',     // bug
  c: '#49c5c9', C: '#2b8c98', b: '#123a6b', B: '#1d5aa0',     // terminal
  g: '#5ee6a8', G: '#2fa675', e: '#e9fff4',                   // gem
  p: '#ff3da6', P: '#a3186b', v: '#b78bff', m: '#F5F2F7',
  q: '#2b1452', Q: '#40206e', n: '#5b3a8f',                   // an empty coin slot
  x: '#1d6b34', z: '#5cc45a', a: '#dff7c4',                   // watermelon rind
  u: '#6e6873', U: '#b9b3bd', j: '#050208',                   // eyes in the dark
};

const mirror = rows => rows.map(r => [...r].reverse().join(''));
/** The same drawing in different paint: swaps palette letters through `map`. */
const recolor = (rows, map) => rows.map(r => [...r].map(ch => map[ch] ?? ch).join(''));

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

  manual: [
    '.kkkkkkkkkk.',
    '.kvvvvvvvvk.',
    '.kvwwwwwwvk.',
    '.kvwkkkkwvk.',
    '.kvwwwwwwvk.',
    '.kvwkkkkwvk.',
    '.kvwwwwwwvk.',
    '.kvwkkwwwvk.',
    '.kvwwwwwwvk.',
    '.kvvvvvvvvk.',
    '.kkkkkkkkkk.',
    '............',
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

  // Bug Smash power-up: rubber duck debugging squashes every bug on screen
  duck: [
    '.....ooo....',
    '....oyyyo...',
    '....oykyo...',
    '....oyyyddd.',
    '.o..oyyyoo..',
    'oyo.oyyyo...',
    'oyyoyyyyyo..',
    'oyyyyyyyyyo.',
    'oyywwyyyyyo.',
    '.oyyywwyyo..',
    '..oooooooo..',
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

  /* the cameos on the home page's "Theme: Arcadeverse" (theme-cast.js) */
  // a chomper, facing right: mouth open, half, shut
  chompA: [
    '....ppppp....',
    '..ppppppppp..',
    '.ppllpWkppp..',
    '.plpppkkpp...',
    'ppppppppp....',
    'Ppppppp......',
    'Pppppp.......',
    'Ppppppp......',
    'PPppppppp....',
    '.Ppppppppp...',
    '.PPpppppppP..',
    '..PPPpppPPP..',
    '....PPPPP....',
  ],
  chompB: [
    '....ppppp....',
    '..ppppppppp..',
    '.ppllpWkpppp.',
    '.plpppkkpppp.',
    'pppppppppppp.',
    'Ppppppppp....',
    'Pppppp.......',
    'Ppppppppp....',
    'PPpppppppppP.',
    '.PpppppppppP.',
    '.PPpppppppPP.',
    '..PPPpppPPP..',
    '....PPPPP....',
  ],
  chompC: [
    '....ppppp....',
    '..ppppppppp..',
    '.ppllpWkpppp.',
    '.plpppkkpppp.',
    'ppppppppppppp',
    'Ppppppppppppp',
    'PppppppPPPPPP',
    'Ppppppppppppp',
    'PPpppppppppPP',
    '.PpppppppppP.',
    '.PPpppppppPP.',
    '..PPPpppPPP..',
    '....PPPPP....',
  ],
  // a sheet ghost with an "o" mouth; the hem ripples
  ghostA: [
    '....nnnnn.....',
    '..nnvvvvvnn...',
    '.nvvmmvvvvvn..',
    '.nvvvvvvvvvvn.',
    'nvvWWvvvWWvvn.',
    'nvvWkvvvWkvvvn',
    'nvvvvvvvvvvvvn',
    'nvvvvvkkvvvvvn',
    'nvvvvvkkvvvvvn',
    'nvvvvvvvvvvvvn',
    'nvvvvvvvvvvvvn',
    'nvvnvvvvnvvvvn',
    'nvn.nvvn.nvvn.',
    '.n...nn...nn..',
  ],
  ghostB: [
    '....nnnnn.....',
    '..nnvvvvvnn...',
    '.nvvmmvvvvvn..',
    '.nvvvvvvvvvvn.',
    'nvvWWvvvWWvvn.',
    'nvvWkvvvWkvvvn',
    'nvvvvvvvvvvvvn',
    'nvvvvvkkvvvvvn',
    'nvvvvvkkvvvvvn',
    'nvvvvvvvvvvvvn',
    'nvvvvvvvvvvvvn',
    'nvvvvnvvvvnvvn',
    '.nvvn.nvvn.nvn',
    '..nn...nn...n.',
  ],
  // a one-eyed alien on little legs, looking about
  alienA: [
    '..c.......c..',
    '...c.....c...',
    '...CcccccC...',
    '..ccccccccc..',
    '.cccWWWWWccc.',
    'CccWWWkkWWccC',
    'CccWWWkkWWccC',
    '.cccWWWWWccc.',
    '..ccccccccc..',
    '..c.c...c.c..',
    '.c..c...c..c.',
  ],
  alienB: [
    '..c.......c..',
    '...c.....c...',
    '...CcccccC...',
    '..ccccccccc..',
    '.cccWWWWWccc.',
    'CccWWkkWWWccC',
    'CccWWkkWWWccC',
    '.cccWWWWWccc.',
    '..ccccccccc..',
    '...c.c.c.c...',
    '..c..c.c..c..',
  ],
  // a flying saucer, the one-eyed alien at the wheel under the glass; its
  // lights chase round the rim (Crew HQ, a tap on Samaan's card)
  ufoA: [
    '........CCCCCC........',
    '......CCeeccccCC......',
    '.....CeWcggggcccC.....',
    '.....CecggWkggccC.....',
    '.....CccggWWggccC.....',
    '..nvmmmvvvvvvvvvvvvn..',
    'nvvyvvvpvvyyvvpvvvyvvn',
    '.nnvvvvvvvvvvvvvvvvnn.',
    '...nnnnnnnnnnnnnnnn...',
    '.......QQccccQQ.......',
    '.........cccc.........',
  ],
  ufoB: [
    '........CCCCCC........',
    '......CCeeccccCC......',
    '.....CeWcggggcccC.....',
    '.....CecggkWggccC.....',
    '.....CccggWWggccC.....',
    '..nvmmmvvvvvvvvvvvvn..',
    'nvvpvvvyvvppvvyvvvpvvn',
    '.nnvvvvvvvvvvvvvvvvnn.',
    '...nnnnnnnnnnnnnnnn...',
    '.......QQccccQQ.......',
    '.........eeee.........',
  ],
};
/* Nathan's watermelon head (crew.js, splat): the whole melon, striped,
   and the bits it flies apart into */
SPRITES.melon = (() => {
  const w = 16, h = 13, rows = [];
  for (let j = 0; j < h; j++) {
    let r = '';
    for (let i = 0; i < w; i++) {
      const dx = (i + 0.5 - w / 2) / (w / 2), dy = (j + 0.5 - h / 2) / (h / 2), d = dx * dx + dy * dy;
      if (d > 1) r += '.';
      else if (d > 0.8) r += 'x';
      else if ((i === 4 || i === 5) && (j === 3 || j === 4)) r += 'a';      // the shine
      else r += Math.floor((dx * (1 - 0.35 * dy * dy) + 1) * 4) % 2 ? 'x' : 'z';
    }
    rows.push(r);
  }
  return rows;
})();
SPRITES.melonSlice = [
  '....r....',
  '...rrr...',
  '..rrkrr..',
  '..rrrrr..',
  '.rkrrrkr.',
  '.rrrrrrr.',
  'aaaaaaaaa',
  'zzzzzzzzz',
  '.xxxxxxx.',
];
SPRITES.melonChunk = [
  '.rrrr.',
  'rrkrrr',
  'rrrrkr',
  'aaaaaa',
  'zzzzzz',
  '.xxxx.',
];
// once it's gone: the card goes dark, and two eyes look around over a grin
SPRITES.darkEyeC = ['.uuuuu.', 'uUUjUUu', '.uuuuu.'];
SPRITES.darkEyeL = ['.uuuuu.', 'uUjUUUu', '.uuuuu.'];
SPRITES.darkEyeR = ['.uuuuu.', 'uUUUjUu', '.uuuuu.'];
SPRITES.darkGrin = [
  'U..................U',
  '.UWWWkWWWkWWWkWWWWU.',
  '..UkkkkkkkkkkkkkkU..',
  '...UWWWkWWWkWWWWU...',
  '.....UUUUUUUUUU.....',
];
SPRITES.melonBit = ['rrr', 'rkr', 'rrr'];
SPRITES.melonRind = ['azzza', 'zxxxz', '.xxx.'];
SPRITES.cursorHot = SPRITES.cursor.map(r => r.replaceAll('W', 'y'));
// a golden bug is worth five normal ones in Bug Smash
SPRITES.goldA = recolor(SPRITES.bugA, { r: 'y', s: 'o', h: 'd', l: 'w' });
SPRITES.goldB = recolor(SPRITES.bugB, { r: 'y', s: 'o', h: 'd', l: 'w' });
// the Winners podiums: second and third place, and FIFA's ball (winner-eggs.js)
SPRITES.trophySilver = recolor(SPRITES.trophy, { o: 'n', y: 'U', w: 'W', d: 'u' });
SPRITES.trophyBronze = recolor(SPRITES.trophy, { o: 's', y: 'd', w: 'y', d: 'o' });
SPRITES.ball = [
  '...kkkkk...',
  '.kkWWWWWkk.',
  '.kWWWkWWWk.',
  'kWWWkkkWWWk',
  'kkWkkkkkWkk',
  'kkWWkkkWWkk',
  'kWWWkWkWWWk',
  'kWWWWWWWWWk',
  '.kkkWWWkkk.',
  '.kkkkWkkkk.',
  '...kkkkk...',
];
// a coin still to find: the coin drawn in shadow, for the coin log
SPRITES.coinGhost = recolor(SPRITES.coin0, { o: 'n', y: 'q', w: 'Q', d: 'Q' });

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

/** A sprite's size in its own pixels: [width, height]. */
export const spriteSize = name => [SPRITES[name][0].length, SPRITES[name].length];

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
  /* events */
  blueprint: 'M3 4h18v16H3z M3 9h18 M8 9v11 M11.5 12.5h6 M11.5 16h4',
  robot: 'M5 9h14v10H5z M12 4v5 M12 3.5h.01 M9 13h.01 M15 13h.01 M9.5 16.5h5 M2.5 12v4 M21.5 12v4',
  /* a line follower from the side: body, two wheels, and the black line it reads */
  linebot: 'M3 15.5v-3h2l2-3.5h8l2 3.5h4v3z M7 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z M17 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z M1.500 22.500h21',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M6 11a6 6 0 0 0 12 0 M12 17v4 M8.5 21h7',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  video: 'M3 6h12v12H3z M15 10l6-3.5v11L15 14z',
  cube: 'M12 2.5 21 7.5v9L12 21.5 3 16.5v-9z M3 7.5l9 5 9-5 M12 12.5v9',
  mask: 'M3 5h18v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z M8 10h.01 M16 10h.01 M9.5 14.5h5',
  ghost: 'M4 21V10a8 8 0 0 1 16 0v11l-3-2-2.5 2-2.5-2-2.5 2L7 19z M9.5 10h.01 M14.5 10h.01',
  rocket: 'M12 2.5c4 3 6 7 6 11l-3 3H9l-3-3c0-4 2-8 6-11z M12 11h.01 M9 17l-2.5 4.5 4-1.5 M15 17l2.5 4.5-4-1.5',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 1.5v4 M12 18.5v4 M1.5 12h4 M18.5 12h4',
  ball: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7.5 8 10.5l1.5 4.5h5l1.5-4.5z M12 3.5v4 M4 9.5l4 1 M20 9.5l-4 1 M9.5 15l-2.5 3.5 M14.5 15l2.5 3.5',
  mobile: 'M6 2.5h12v19H6z M10 5h4 M10.5 18.5h3',
  /* ui */
  rupee: 'M6 4h12 M6 8.5h12 M16 4c0 3.5-2.5 4.5-6 4.5H6l8 11',
  shield: 'M12 2.5 20 5.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z',
  qr: 'M3.5 3.5h6v6h-6z M14.5 3.5h6v6h-6z M3.5 14.5h6v6h-6z M14.5 14.5h2.5v2.5h-2.5z M20.5 14.5v2.5 M17.5 20.5h3 M14.5 20.5h.01',
  link: 'M9.5 14.5 14.5 9.5 M10 6.5 12.5 4a4.5 4.5 0 0 1 6.5 6.5L16.5 13 M7.5 11 5 13.5A4.5 4.5 0 0 0 11.5 20L14 17.5',
  book: 'M4 3.5h11a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z M18 20.5h2 M7 7.5h7 M7 11h7',
  phone: 'M6 2.5h4l1.5 4.5-2.5 2a12 12 0 0 0 6 6l2-2.5 4.5 1.5v4a2 2 0 0 1-2 2C11 20 4 13 3.5 4.5a2 2 0 0 1 2-2z',
  lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
  soundOn: 'M4 9h4l5-4v14l-5-4H4z M16.5 9a4 4 0 0 1 0 6 M19 6.5a8 8 0 0 1 0 11',
  soundOff: 'M4 9h4l5-4v14l-5-4H4z M17 9.5l5 5 M22 9.5l-5 5',
  pause: 'M7 5h3v14H7z M14 5h3v14h-3z',
  play: 'M7 4.5v15l12-7.5z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5 21 21',
  photo: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 9.5h.01',
  home: 'M3 11.5 12 4l9 7.5 M5.5 9.5V20h13V9.5 M10 20v-5h4v5',
  /* socials */
  instagram: 'M4 4h16v16H4z M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M17 7h.010',
  linkedin: 'M4 4h16v16H4z M8 11v5 M8 8h.010 M12 16v-5 M12 13a2 2 0 0 1 4 0v3',
  threads: 'M12 21a9 9 0 1 1 0-18c4.5 0 7.5 3 7.5 7 M15.5 10c-1-1.5-3-2-4.5-1.5-1.5.5-2 2-1 3s3 .5 4-1 1-3.5 1-4.5 M15.5 10c1 1.5 1 4-1 5.5s-5 1-6-1',
  x: 'M4 4l16 16 M20 4 4 20',
  youtube: 'M2.5 6.5h19v11h-19z M10 9.5l5 2.5-5 2.5z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3.5 9h17 M3.5 15h17 M12 3c-5 6-5 12 0 18 5-6 5-12 0-18z',
  email: 'M3 5h18v14H3z M3 6l9 7 9-7',
};

export function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;
}
