// Sprites v2 (preview only): same pixel models as sprites.js, with automatic
// top-left lighting, and many more animation frames: a 4-frame walk with arm
// swing, a wave through the tail, ear twitches, breathing, blinking and an attack lunge.
// 8-bit warrior sprites, drawn at the same pixel size as the Atlas trees
// (1 art pixel = 8 map units) so the troops and the wood read as one style.
// Each sprite is built from layers of pixel rows (body, weapon, tail or shield,
// legs) so the idle frames can move a part by a pixel: a breath, a raised
// weapon, a tail flick, a blink. Facing right, 20 x 24 pixels.

const W = 20; const H = 24;
export const PX = 8;

const PAL = {
  K: '#2e2618', s: 'rgba(20,14,8,0.28)',
  M: '#c3c8cf', m: '#8d949e', W: '#f4f6f8', Y: '#d9b44a', B: '#6b4423', R: '#c0392b', P: '#8a5a2b',
  // cat
  O: '#e0782f', o: '#b9531a', L: '#f8d2a8', p: '#f2a6a0', N: '#d9607a',
  // bird
  U: '#3b6fc4', u: '#2c5599', C: '#cfe0f6', X: '#f3efe4', F: '#e9a23b', A: '#f2b33d',
  // vagabond (raccoon)
  Z: '#8e8a84', z: '#5e5a55', V: '#ddd6ca', H: '#7a5230', h: '#5a3a20',
  // alliance
  G: '#3fa34d', g: '#2e7d3a', T: '#d9b98c', n: '#a8835a', J: '#8a5a33', j: '#5a3a20', D: '#9a6a3a', r: '#e4b9a0',
};

// A layer: top row y and its rows. 'E' is an eye (ink, or the lid colour when blinking).
const L = (y, rows) => ({ y, rows });

const SPRITES = {
  marquise: {
    lid: 'o',
    body: L(0, [
      '........K....K......',
      '.......KOK..KOK.....',
      '.......KpOK.KpOK....',
      '......KMMMMMMMMK....',
      '.....KMWWMMMMMMmK...',
      '....KmmmmmmmmmmmmK..',
      '.....KOOOOOOOOOoK...',
      '.....KOOEOOOOEOoK...',
      '.....KOOOOOOLLLNK...',
      '......KOOOOLLLLK....',
      '.......KKKKKKKK.....',
      '......KMMMMMMMmK....',
      '.....KMWMMMMMMmmK...',
      '.....KMMMMMMMMmmK...',
      '.....KMMMMMMMMmmK...',
      '.....KBBBBBYBBBBK...',
      '.....KOOOLLLLOooK...',
      '......KKOOOOOoKK....',
    ]),
    tail: L(10, [
      '..K.................',
      '.KOK................',
      '.KOK................',
      '.KOK................',
      '..KOK...............',
      '...KOKK.............',
      '....KOOK............',
    ]),
    weapon: L(2, [
      '..................K.',
      '.................KWK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '................KYYY',
      '...............KOOK.',
      '..............KOOK..',
    ]),
    legs: {
      stand: L(18, ['......KOK.KOK.......', '......KOK.KOK.......', '.....KBBK.KBBK......', '.....KKKK.KKKK......']),
      a: L(18, ['......KOKKOK........', '.....KOK..KOK.......', '....KBBK...KBBK.....', '....KKKK...KKKK.....']),
      b: L(18, ['.......KOKOK........', '.......KOKOK........', '......KBBKBBK.......', '......KKKKKKK.......']),
    },
    shadow: L(22, ['....ssssssssss......']),
  },
  eyrie: {
    lid: 'u',
    body: L(0, [
      '..........u.u.......',
      '.........KuKuK......',
      '........KMMMMMK.....',
      '.......KMWMMMMmK....',
      '......KmmmmmmmmmK...',
      '.......KUUUUXEUKAA..',
      '.......KUUUUUUUKAAA.',
      '.......KUUUUUUUKAA..',
      '........KUUUUUuK....',
      '.......KKCCUUUuuK...',
      '......KUCCCUUUuuK...',
      '.....KUUCCCCUUuuK...',
      '....KUUUCCCCUUUuK...',
      '....KUUUCCCCUUUuK...',
      '...KuUUUCCCCUUuK....',
      '..KuuKUUUCCUUuK.....',
      '.KuuK.KUUUUUuK......',
      'KK....KKKKKKK.......',
    ]),
    tail: null,
    shield: L(10, [
      '.....KKKKKKK........',
      '.....KXXUXXK........',
      '.....KUUUUUK........',
      '.....KXXUXXK........',
      '.....KXXUXXK........',
      '......KXUXK.........',
      '.......KUK..........',
      '........K...........',
    ]),
    weapon: L(0, [
      '.................K..',
      '................KMK.',
      '................KWK.',
      '...............RKPK.',
      '..............RRKPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '...............KuuK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '.................K..',
    ]),
    legs: {
      stand: L(18, ['.........F..F.......', '.........F..F.......', '........FFF.FFF.....']),
      a: L(18, ['........F....F......', '.......F......F.....', '.....FFF......FFF...']),
      b: L(18, ['..........FF........', '..........FF........', '.........FFFFF......']),
    },
    shadow: L(21, ['....ssssssssss......']),
  },
  vagabond: {
    lid: 'K', eye: 'W',
    back: L(7, [
      '...KKKK.............',
      '..KDDDDK............',
      '..KDYDDK............',
      '..KDDDDK............',
      '..KDDDDK............',
      '...KKKK.............',
    ]),
    tail: L(13, [
      'KKK.................',
      'KZZK................',
      '.KKKK...............',
      '.KZZZK..............',
      '..KKKKK.............',
    ]),
    body: L(0, [
      '.......K.....K......',
      '......KzK...KzK.....',
      '......KZZKKKZZK.....',
      '.....KZZZZZZZZZK....',
      '.....KVVZZZZZVVK....',
      '.....KKKKKZKKKKKK...',
      '.....KKEKKZKKEKVVK..',
      '.....KVVVVZVVVVVVKK.',
      '......KVVVVVVVVVK...',
      '.......KKKKKKKKK....',
      '......KHHHHHHHHK....',
      '.....KHHhHHHHHhHK...',
      '.....KHHhHHHHHhHK...',
      '.....KHHhHHHHHhHK...',
      '.....KBBBBBYBBBBK...',
      '.....KHHHHHHHHhHK...',
      '......KHHHHHHHhK....',
      '.......KKKKKKKK.....',
    ]),
    weapon: L(2, [
      '..................K.',
      '.................KWK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '.................KMK',
      '................KYYY',
      '...............KZZK.',
      '..............KZZK..',
    ]),
    legs: {
      stand: L(18, ['......KZK.KZK.......', '......KZK.KZK.......', '.....KhhK.KhhK......', '.....KKKK.KKKK......']),
      a: L(18, ['......KZKKZK........', '.....KZK..KZK.......', '....KhhK...KhhK.....', '....KKKK...KKKK.....']),
      b: L(18, ['.......KZKZK........', '.......KZKZK........', '......KhhKhhK.......', '......KKKKKKK.......']),
    },
    shadow: L(22, ['....ssssssssss......']),
  },
  alliance: {
    lid: 'g',
    body: L(4, [
      '.....KnK.....KnK....',
      '....KnrnK...KnrnK...',
      '.....KKggggggKK.....',
      '....KggggggggggK....',
      '....KggKTTTTTgggK...',
      '...KggKTETTETgggK...',
      '...KggKTTTnTTggK....',
      '...KgggKTTTTKgggK...',
      '....KggggggggggK....',
      '...KGGJJJJJJJGGGK...',
      '..KGGJjJJJJjJGGGK...',
      '..KGGJJjJJjJJGGGK...',
      '..KGGJJJjjJJJGGgK...',
      '..KGGJJjjjjJJGGgK...',
      '..KGGGjjjjjjGGggK...',
      '...KKGGGGGGGGggK....',
      '.....KKKKKKKKKK.....',
    ]),
    tail: null,
    shield: L(13, [
      '..KKKK..............',
      '.KDDGDK.............',
      'KDDMMDDK............',
      'KDGMMGDK............',
      '.KDDGDK.............',
      '..KKKK..............',
    ]),
    weapon: L(1, [
      '.................K..',
      '................KMK.',
      '................KWK.',
      '................KMK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '...............KTTK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '................KPK.',
      '.................K..',
    ]),
    legs: {
      stand: L(21, ['......KjK.KjK.......', '......KKK.KKK.......']),
      a: L(21, ['.....KjK...KjK......', '....KKK.....KKK.....']),
      b: L(21, ['.......KjjjK........', '.......KKKKK........']),
    },
    shadow: L(23, ['....ssssssssss......']),
  },
};


const LIGHT = (hex, a) => {
  if (!hex.startsWith('#')) return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * a)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
};

// Paint a layer into a character grid (not straight to pixels) so it can be shaded afterwards.
// opts: dx, dy, lid (blink), eye, wave (per-row x offset function), earUp (lift the right ear rows).
function stamp(grid, layer, o = {}) {
  if (!layer) return;
  layer.rows.forEach((row, k) => {
    const rowDx = (o.wave ? o.wave(k, layer.rows.length) : 0) + (o.dx || 0);
    for (let x = 0; x < row.length; x++) {
      let ch = row[x];
      if (ch === '.') continue;
      if (ch === 'E') ch = o.lid || o.eye || 'K';
      let y = layer.y + k + (o.dy || 0);
      if (o.earUp && layer.y + k <= 2 && x >= 11) y -= 1;
      const X = x + rowDx;
      if (y < 0 || y >= H || X < 0 || X >= W) continue;
      grid[y][X] = ch;
    }
  });
}

// Light from the top left: pixels with open space above get a highlight, pixels with
// an edge to their right fall into shadow. Ink, steel highlights and shadow are left alone.
function shadeGrid(grid, flash) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const open = (x, y) => y < 0 || x < 0 || x >= W || y >= H || grid[y][x] === '.' || grid[y][x] === 'K' || grid[y][x] === 's';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = grid[y][x];
    if (ch === '.') continue;
    let col = PAL[ch] || '#f0f';
    if (ch !== 'K' && ch !== 's' && ch !== 'W') {
      if (open(x, y - 1)) col = LIGHT(col, 0.1);
      else if (open(x + 1, y)) col = LIGHT(col, -0.09);
      else if (open(x, y + 1)) col = LIGHT(col, -0.05);
    }
    if (flash && ch !== 's') col = ch === 'K' ? '#7a2a1a' : '#fff1e8';
    ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1);
  }
  return c.toDataURL();
}

// pose: legs, bob, weapon:[dx,dy], shield:dy, tailPhase, blink, earUp, body:[dx,dy], flash
function draw(f, pose) {
  const sp = SPRITES[f];
  const grid = Array.from({ length: H }, () => Array(W).fill('.'));
  const bob = pose.bob || 0;
  const [bx, by] = pose.body || [0, 0];
  const lg = sp.legs[pose.legs];
  stamp(grid, sp.shadow);
  stamp(grid, sp.back, { dx: bx, dy: bob + by });
  if (sp.tail) {
    const ph = pose.tailPhase || 0;
    // A wave runs down the tail: the tip moves most, the root stays put.
    stamp(grid, sp.tail, { dx: bx, dy: bob + by, wave: (k, n) => (k < n * 0.45 ? Math.round(Math.sin(ph) * 1.2) : k < n * 0.7 ? Math.round(Math.sin(ph - 0.8) * 0.6) : 0) });
  }
  stamp(grid, lg, { dx: bx });
  if (bob) stamp(grid, { y: lg.y - 1, rows: [lg.rows[0]] }, { dx: bx });
  stamp(grid, sp.body, { dx: bx, dy: bob + by, lid: pose.blink ? sp.lid : null, eye: sp.eye, earUp: pose.earUp });
  stamp(grid, sp.shield, { dx: bx, dy: bob + by + (pose.shield || 0) });
  const [wx, wy] = pose.weapon || [0, 0];
  stamp(grid, sp.weapon, { dx: bx + wx, dy: bob + by + wy });
  return shadeGrid(grid, pose.flash);
}

// ---- Animation timelines ----
// Idle: 16 steps. The tail wave runs continuously; breaths, a weapon shift, an ear
// twitch and a blink are laid over it at different points so nothing repeats in step.
export const IDLE_MS = 150;
const IDLE = Array.from({ length: 16 }, (_, i) => ({
  legs: 'stand',
  tailPhase: (i / 16) * Math.PI * 2,
  bob: [4, 5, 6, 12, 13].includes(i) ? -1 : 0,
  weapon: [8, 9, 10].includes(i) ? [0, -1] : [0, 0],
  shield: [8, 9, 10].includes(i) ? 1 : 0,
  earUp: i === 2 || i === 11,
  blink: i === 14,
}));
// Walk: contact, passing (up), contact, passing (up), with the weapon arm swinging.
export const WALK_MS = 110;
const WALK = [
  { legs: 'a', bob: 0, weapon: [1, 0], tailPhase: 0 },
  { legs: 'stand', bob: -1, weapon: [0, -1], tailPhase: 1.6 },
  { legs: 'b', bob: 0, weapon: [-1, 0], tailPhase: 3.1 },
  { legs: 'stand', bob: -1, weapon: [0, -1], tailPhase: 4.7 },
];
// Attack: wind up, lunge, strike, recover.
export const ATTACK_MS = 120;
const ATTACK = [
  { legs: 'stand', weapon: [-1, -2], body: [-1, 0], tailPhase: 0 },
  { legs: 'a', weapon: [1, 0], body: [1, 0], tailPhase: 1 },
  { legs: 'a', weapon: [2, 2], body: [1, 0], tailPhase: 2 },
  { legs: 'stand', weapon: [0, 0], tailPhase: 3 },
];
const HURT = [{ legs: 'stand', flash: true, body: [-1, 0] }, { legs: 'stand', body: [-1, 0] }, { legs: 'stand', flash: true }, { legs: 'stand' }];

const FRAMES = {};
export function buildSprites() {
  for (const f of Object.keys(SPRITES)) {
    FRAMES[f] = { idle: IDLE.map((p) => draw(f, p)), walk: WALK.map((p) => draw(f, p)), attack: ATTACK.map((p) => draw(f, p)), hurt: HURT.map((p) => draw(f, p)) };
  }
  return FRAMES;
}
export const hasSprite = (f) => !!SPRITES[f];
export const SPRITE_W = W * PX; export const SPRITE_H = H * PX;
