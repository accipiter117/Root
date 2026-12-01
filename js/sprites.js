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

function paint(ctx, layer, dx = 0, dy = 0, lid = null, eye = 'K') {
  if (!layer) return;
  layer.rows.forEach((row, k) => {
    for (let x = 0; x < row.length; x++) {
      let ch = row[x];
      if (ch === '.') continue;
      if (ch === 'E') ch = lid || eye;
      ctx.fillStyle = PAL[ch] || '#f0f';
      ctx.fillRect(x + dx, layer.y + k + dy, 1, 1);
    }
  });
}

// pose: { legs: 'stand'|'a'|'b', bob: 0|-1, weapon: dy, tail: dx, shield: dy, blink }
function draw(f, pose) {
  const sp = SPRITES[f];
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const bob = pose.bob || 0;
  const lg = sp.legs[pose.legs];
  paint(ctx, sp.shadow);
  paint(ctx, sp.back, 0, bob);
  paint(ctx, sp.tail, pose.tail || 0, bob);
  paint(ctx, lg);
  // Bobbing up stretches the legs by repeating their top row, so there's no gap.
  if (bob) paint(ctx, { y: lg.y - 1, rows: [lg.rows[0]] });
  paint(ctx, sp.body, 0, bob, pose.blink ? sp.lid : null, sp.eye || 'K');
  paint(ctx, sp.shield, 0, bob + (pose.shield || 0));
  paint(ctx, sp.weapon, 0, bob + (pose.weapon || 0));
  return c.toDataURL();
}

// Idle timeline, one step every IDLE_MS: mostly still, with a breath, a weapon shift, a tail flick and a blink.
export const IDLE_MS = 230;
const IDLE_POSES = [
  {}, {}, { bob: -1 }, { bob: -1, tail: 1 }, {}, { weapon: -1, shield: 1 }, { weapon: -1, shield: 1, tail: 1 }, {}, { blink: true }, {}, { tail: 1 }, {},
];
export const IDLE_LEN = IDLE_POSES.length;

const FRAMES = {};
export function buildSprites() {
  for (const f of Object.keys(SPRITES)) {
    FRAMES[f] = { a: draw(f, { legs: 'a' }), b: draw(f, { legs: 'b' }), idle: IDLE_POSES.map((p) => draw(f, { legs: 'stand', ...p })) };
  }
}
export const hasSprite = (f) => !!SPRITES[f];
export function walkHref(f, frame) { return FRAMES[f][frame]; }
export function idleHref(f, step) { return FRAMES[f].idle[((step % IDLE_LEN) + IDLE_LEN) % IDLE_LEN]; }
export const SPRITE_W = W * PX; export const SPRITE_H = H * PX;
