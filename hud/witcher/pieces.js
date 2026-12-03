// Pixel-art map pieces for the Witcher ruleset, in the style of the scenery and the soldiers:
// Nilfgaard's lumber camps, forges and barracks (black and gold), Redania's wooden watchtower
// outposts (red and white), Scoia'tael camps (elven tents with a pennant in the settlement type's
// colour), insurgency (a pitchfork and torch crossed), timber, the Imperial Palace, ruins and empty
// building plots. Each is drawn once on a 40 x 40 canvas (a little finer than the ground's
// pixels), outlined and given a shadow, and cached as a data URL.

import { SUIT_COLOURS } from './icons.js';

export const PIECE_PX = 40; // art pixels across each piece
const N = PIECE_PX;
const INK = '#1b140e';
const NIL = { body: '#2c2b32', mid: '#3a3942', dark: '#18171c', gold: '#d9b44a', goldL: '#f0d27a', goldD: '#9c7a26' };
const RED = { red: '#b3262c', light: '#d4443f', dark: '#7d1a1f', white: '#ece6da' };
const SCO = { green: '#557f31', dark: '#365620', light: '#86ad57', pale: '#a9c77a', canvas: '#7a9a46' };
const WOOD = { mid: '#8a5a32', dark: '#5e3b1e', deep: '#432a15', light: '#b58150', end: '#d9b07a', ring: '#a87a4a' };
const STONE = { mid: '#8f8a80', dark: '#5f5b54', deep: '#4a4741', light: '#b8b2a5', pale: '#cfc9bb' };
const STEEL = { mid: '#9aa1a8', light: '#d7dde2', dark: '#5f666d' };
const FIRE = { red: '#d8452a', orange: '#f0902c', yellow: '#f6d25a', white: '#fff3c0' };
const GLOW = '#f2c55c';
const MOSS = ['#5d7a3a', '#76964a'];
const cache = {};

function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function painter(ctx, seed) {
  const rnd = rng(seed);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), h); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  const D = (cx, cy, r, c) => { for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 0.4) P(cx + dx, cy + dy, c); };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) P(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); };
  // Vertical planks with dark seams, a lit top edge and the odd knot.
  const planks = (x, y, w, h) => {
    R(x, y, w, h, WOOD.mid);
    for (let i = x + 2; i < x + w; i += 3) R(i, y, 1, h, WOOD.dark);
    R(x, y, w, 1, WOOD.light);
    for (let k = 0; k < (w * h) / 40; k++) P(x + Math.floor(rnd() * w), y + 1 + Math.floor(rnd() * (h - 1)), WOOD.deep);
  };
  // Stone courses: mortar every third row, joints staggered, some stones lighter or darker.
  const bricks = (x, y, w, h) => {
    R(x, y, w, h, STONE.mid);
    for (let row = 0; row * 3 < h; row++) {
      const yy = y + row * 3; R(x, yy, w, 1, STONE.dark);
      for (let j = x + (row % 2 ? 2 : 0); j < x + w; j += 5) R(j, yy, 1, Math.min(3, y + h - yy), STONE.dark);
      for (let j = x + (row % 2 ? 3 : 1); j < x + w - 2; j += 5) { const v = rnd(); if (yy + 3 > y + h) continue; if (v < 0.25) R(j, yy + 1, 3, 2, STONE.light); else if (v < 0.4) R(j, yy + 1, 3, 2, STONE.deep); }
    }
    R(x, y, w, 1, STONE.pale);
  };
  // A pitched roof from a ridge down to the eaves, in shingle rows; the right half in shade.
  const roof = (cx, top, rows, half0, c, cd, cl) => {
    for (let k = 0; k < rows; k++) {
      const h = half0 + k; R(cx - h, top + k, h, 1, c); R(cx, top + k, h + 1, 1, cd);
      if (k % 2 === 1) for (let j = cx - h + (k % 4 === 1 ? 1 : 3); j < cx + h; j += 4) P(j, top + k, j < cx ? cl || cd : NIL.dark);
    }
  };
  const window = (x, y, w, h) => { R(x - 1, y - 1, w + 2, h + 2, WOOD.dark); R(x, y, w, h, GLOW); R(x, y, w, 1, FIRE.white); if (w > 2) R(x + Math.floor(w / 2), y, 1, h, WOOD.dark); };
  // Nilfgaard's banner: a black swallowtail flag with a gold sun, on a pole with a gold finial.
  const nilBanner = (x, y, pole = 14) => {
    R(x, y, 2, pole, WOOD.deep); R(x, y, 1, pole, WOOD.mid); R(x - 1, y - 2, 4, 2, NIL.gold); P(x, y - 3, NIL.goldL);
    R(x + 2, y + 1, 8, 9, NIL.body); R(x + 2, y + 10, 3, 2, NIL.body); R(x + 7, y + 10, 3, 2, NIL.body); R(x + 2, y + 1, 8, 1, NIL.mid);
    R(x + 5, y + 4, 3, 3, NIL.gold); P(x + 6, y + 3, NIL.gold); P(x + 6, y + 7, NIL.gold); P(x + 4, y + 5, NIL.gold); P(x + 8, y + 5, NIL.gold); P(x + 5, y + 4, NIL.goldL);
    R(x + 9, y + 2, 1, 8, NIL.dark);
  };
  const smoke = (x, y) => { for (const [dx, dy, c] of [[0, 0, '#8e8a84'], [1, -2, '#a19d97'], [-1, -4, '#b3afa9'], [1, -6, '#c7c3bd']]) { P(x + dx, y + dy, c); P(x + dx + 1, y + dy, c); } };
  // A cut log seen end on: bark rim, pale wood, a growth ring and the heart.
  const logEnd = (x, y, r = 3.4) => { D(x, y, r, WOOD.dark); D(x, y, r - 0.7, WOOD.end); D(x, y, r - 1.7, '#9a6a3e'); D(x, y, r - 2.4, WOOD.end); P(x, y, WOOD.deep); P(x - 1, y - Math.round(r) + 1, '#f0d4a4'); };
  return { R, P, D, line, planks, bricks, roof, window, nilBanner, smoke, logEnd };
}

// A black outline round every shape, then a soft shadow on the ground underneath.
function finish(c, { shadow = true, outline = true } = {}) {
  const ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, N, N); const a = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : img.data[(y * N + x) * 4 + 3] > 40);
  if (outline) {
    const edge = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) edge.push([x, y]);
    ctx.fillStyle = INK; for (const [x, y] of edge) ctx.fillRect(x, y, 1, 1);
  }
  if (shadow) {
    ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = 'rgba(10,8,6,.32)';
    for (let x = 4; x < N - 4; x++) ctx.fillRect(x, N - 3, 1, 1);
    for (let x = 6; x < N - 6; x++) ctx.fillRect(x, N - 2, 1, 1);
    ctx.globalCompositeOperation = 'source-over';
  }
  return c.toDataURL();
}

const DRAW = {
  // Lumber camp: a timber hut with a shingled black roof, a log pile, a log on a sawhorse, an axe in a stump.
  sawmill(p) {
    const { R, P, D, line, planks, roof, window, nilBanner, logEnd } = p;
    planks(4, 21, 17, 15); R(4, 21, 1, 15, WOOD.light);
    R(9, 27, 5, 9, WOOD.deep); R(10, 28, 3, 8, NIL.dark); P(12, 31, NIL.gold); R(8, 26, 7, 1, WOOD.dark);
    window(16, 24, 3, 3);
    roof(12, 11, 10, 1, NIL.body, NIL.dark, NIL.mid); R(2, 20, 21, 1, NIL.gold); R(2, 21, 21, 1, NIL.goldD);
    // log pile, ends facing out
    for (const [x, y] of [[25, 33], [31, 33], [28, 28]]) logEnd(x, y, 3);
    // sawhorse, log and saw
    line(24, 26, 22, 30, WOOD.dark); line(24, 26, 26, 30, WOOD.dark); line(33, 26, 31, 30, WOOD.dark); line(33, 26, 35, 30, WOOD.dark);
    R(22, 23, 15, 3, WOOD.mid); R(22, 23, 15, 1, WOOD.light); D(22, 24, 1.5, WOOD.end);
    R(28, 19, 1, 7, STEEL.light); R(27, 18, 3, 2, WOOD.dark); for (let y = 20; y < 26; y += 2) P(29, y, STEEL.dark);
    // stump with an axe
    R(34, 33, 5, 3, WOOD.mid); R(34, 33, 5, 1, WOOD.end); line(36, 33, 38, 29, WOOD.dark); R(37, 28, 2, 2, STEEL.mid);
    for (const [x, y] of [[21, 36], [25, 37], [30, 36], [17, 37]]) P(x, y, WOOD.end);
    nilBanner(2, 4, 17);
  },
  // Forge: a stone smithy with a roaring hearth, a tall sparking chimney, and an anvil, barrel and tools under a lean-to.
  workshop(p) {
    const { R, P, line, bricks, roof, nilBanner, smoke } = p;
    bricks(3, 19, 20, 17);
    R(7, 26, 9, 10, WOOD.deep); R(8, 25, 7, 1, WOOD.deep); R(8, 27, 7, 9, '#2a1a12');
    R(8, 32, 7, 4, FIRE.red); R(9, 30, 5, 4, FIRE.orange); R(10, 29, 3, 4, FIRE.yellow); R(11, 30, 1, 3, FIRE.white);
    for (const [x, y] of [[6, 27], [16, 27], [7, 25], [15, 25]]) P(x, y, '#c9762f');
    roof(13, 11, 8, 2, NIL.body, NIL.dark, NIL.mid); R(2, 18, 22, 1, NIL.gold); R(2, 19, 22, 1, NIL.goldD);
    bricks(17, 3, 5, 16); R(16, 2, 7, 2, STONE.pale);
    for (const [x, y, c] of [[18, 0, FIRE.yellow], [20, 1, FIRE.orange], [22, 0, FIRE.yellow]]) P(x, y, c);
    smoke(24, 6);
    R(23, 21, 15, 2, WOOD.mid); R(23, 21, 15, 1, WOOD.light);
    R(36, 23, 2, 13, WOOD.dark);
    R(26, 33, 6, 3, WOOD.mid); R(26, 33, 6, 1, WOOD.end);
    R(25, 28, 9, 2, STEEL.mid); R(25, 28, 9, 1, STEEL.light); R(23, 28, 2, 1, STEEL.mid); R(27, 30, 5, 3, STEEL.dark);
    R(29, 26, 1, 2, WOOD.dark); R(28, 25, 3, 1, STEEL.dark);
    line(19, 22, 21, 26, STEEL.dark); line(21, 22, 19, 26, STEEL.dark);
    R(33, 30, 4, 6, WOOD.mid); R(33, 30, 4, 1, '#3d6e8a'); R(33, 32, 4, 1, STEEL.dark); R(33, 34, 4, 1, STEEL.dark);
    nilBanner(4, 4, 15);
  },
  // Barracks: a long timber-framed hall with a black roof, an arched door, lit windows, a shield and a spear rack.
  recruiter(p) {
    const { R, P, planks, window, nilBanner } = p;
    planks(2, 21, 35, 15);
    for (const x of [2, 12, 25, 36]) R(x, 21, 2, 15, WOOD.deep);
    R(2, 28, 35, 1, WOOD.deep);
    for (let k = 0; k < 9; k++) R(5 - k * 0.4, 12 + k, 30 + k * 0.8, 1, k % 2 ? NIL.body : NIL.mid);
    R(4, 12, 32, 1, NIL.dark); R(1, 20, 38, 1, NIL.gold); R(1, 21, 38, 1, NIL.goldD);
    for (let j = 6; j < 35; j += 4) P(j, 16, NIL.dark);
    R(16, 26, 7, 10, WOOD.deep); R(17, 25, 5, 1, WOOD.deep); R(17, 27, 5, 9, NIL.dark); R(19, 27, 1, 9, WOOD.dark); P(21, 31, NIL.gold);
    window(6, 24, 3, 3); window(29, 24, 3, 3);
    R(13, 23, 3, 4, NIL.body); P(14, 24, NIL.gold); P(14, 25, NIL.gold); R(13, 23, 3, 1, NIL.mid);
    for (const x of [32, 34, 36]) { R(x, 25, 1, 11, WOOD.light); R(x, 23, 1, 2, STEEL.light); }
    R(31, 32, 7, 1, WOOD.dark);
    nilBanner(18, 1, 12);
  },
  // The Imperial Palace: a stone keep with turrets, a portcullis gate and a great black banner with a radiant gold sun.
  keep(p) {
    const { R, P, D, bricks, roof } = p;
    bricks(10, 10, 20, 26);
    for (let x = 10; x < 30; x += 4) R(x, 7, 2, 3, STONE.mid);
    bricks(5, 14, 6, 22); bricks(29, 14, 6, 22);
    roof(8, 7, 7, 0, NIL.body, NIL.dark, NIL.mid); roof(32, 7, 7, 0, NIL.body, NIL.dark, NIL.mid);
    R(7, 3, 2, 4, NIL.gold); R(31, 3, 2, 4, NIL.gold);
    P(7, 19, NIL.dark); P(7, 20, NIL.dark); P(32, 19, NIL.dark); P(32, 20, NIL.dark);
    R(13, 11, 14, 17, NIL.body); R(13, 11, 14, 1, NIL.mid); R(13, 28, 4, 2, NIL.body); R(23, 28, 4, 2, NIL.body); R(26, 12, 1, 16, NIL.dark);
    D(20, 19, 2.6, NIL.gold); D(20, 19, 1.2, NIL.goldL);
    for (const [dx, dy] of [[0, -5], [0, 5], [-5, 0], [5, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]]) P(20 + dx, 19 + dy, NIL.gold);
    for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0]]) P(20 + dx, 19 + dy, NIL.goldD);
    R(16, 30, 8, 6, '#1a1612'); R(17, 29, 6, 1, '#1a1612');
    for (let x = 17; x < 24; x += 2) R(x, 30, 1, 6, STEEL.dark);
    R(16, 32, 8, 1, STEEL.dark);
    R(19, 0, 1, 7, WOOD.deep); R(20, 0, 5, 3, NIL.gold); R(20, 3, 3, 1, NIL.gold);
  },
  // Timber: a stack of cut logs, end grain showing, bound with rope.
  wood(p) {
    const { R, logEnd } = p;
    // a stack of nine logs, end on, with a rope round the middle
    for (const [x, y] of [[9, 31], [17, 31], [25, 31], [33, 31], [13, 24], [21, 24], [29, 24], [17, 17], [25, 17]]) logEnd(x, y, 4);
    R(20, 13, 2, 23, '#c9b48a'); R(20, 13, 1, 23, '#e2d2a8');
    R(4, 35, 33, 1, WOOD.deep);
  },
  // Redania's outpost: a timber watchtower on braced legs, a ladder, a lookout with a crossbow, a red roof and a red-and-white banner.
  roost(p) {
    const { R, P, line, planks, roof } = p;
    R(9, 18, 3, 18, WOOD.dark); R(27, 18, 3, 18, WOOD.dark); R(13, 18, 2, 18, WOOD.deep); R(24, 18, 2, 18, WOOD.deep);
    line(11, 21, 27, 33, WOOD.mid); line(27, 21, 11, 33, WOOD.mid); R(11, 27, 16, 1, WOOD.mid);
    R(18, 18, 1, 18, WOOD.light); R(21, 18, 1, 18, WOOD.light); for (let y = 20; y < 36; y += 3) R(18, y, 4, 1, WOOD.light);
    planks(5, 14, 30, 4); R(5, 17, 30, 1, WOOD.deep);
    for (let x = 5; x < 35; x += 4) R(x, 10, 1, 4, WOOD.dark); R(5, 10, 30, 1, WOOD.mid);
    planks(10, 7, 20, 7); R(17, 9, 6, 3, '#1a1612');
    P(19, 9, '#d9b48a'); P(20, 9, '#d9b48a'); R(19, 8, 2, 1, STEEL.mid); R(21, 10, 3, 1, WOOD.dark); P(24, 10, STEEL.light);
    roof(20, 0, 7, 3, RED.red, RED.dark, RED.light); R(10, 6, 21, 1, RED.dark);
    R(32, 1, 2, 22, WOOD.deep); R(32, 1, 1, 22, WOOD.mid); P(32, 0, STEEL.light);
    R(34, 2, 4, 12, RED.red); R(34, 14, 1, 2, RED.red); R(37, 14, 1, 2, RED.red); R(37, 3, 1, 11, RED.dark);
    R(35, 5, 1, 6, RED.white); R(34, 7, 3, 1, RED.white); P(35, 4, RED.white);
  },
  // Insurgency: a pitchfork and a burning torch crossed, bound with a green Scoia'tael ribbon.
  symp(p) {
    const { R, P, D, line } = p;
    const thick = (x0, y0, x1, y1, c, cl) => { line(x0, y0, x1, y1, c); line(x0 + 1, y0, x1 + 1, y1, c); line(x0, y0 + 1, x1, y1 + 1, cl || c); };
    // torch: handle from bottom right up to the top left, a cloth wrap, then the flame
    thick(33, 36, 13, 15, WOOD.dark, WOOD.mid);
    R(11, 12, 5, 5, '#5a4632'); R(12, 13, 3, 3, '#3d2f22'); line(11, 15, 15, 12, '#7a6248');
    // a teardrop flame licking upwards
    D(12, 9, 3.4, FIRE.red); D(11, 6, 2.6, FIRE.red); D(10, 3, 1.6, FIRE.red); P(10, 1, FIRE.red); P(14, 4, FIRE.red);
    D(12, 9, 2.4, FIRE.orange); D(11, 6, 1.7, FIRE.orange); P(10, 3, FIRE.orange);
    D(12, 10, 1.3, FIRE.yellow); P(11, 7, FIRE.yellow); P(12, 10, FIRE.white);
    for (const [x, y, c] of [[15, 2, FIRE.yellow], [7, 5, FIRE.orange], [16, 6, FIRE.red]]) P(x, y, c);
    // pitchfork: shaft from bottom left up to the top right, a crossbar and three tines
    thick(6, 36, 26, 15, WOOD.dark, WOOD.light);
    line(23, 13, 30, 20, STEEL.dark); line(24, 13, 31, 20, STEEL.mid);
    for (const [x, y] of [[23, 13], [27, 16], [31, 20]]) { line(x, y, x + 6, y - 7, STEEL.mid); line(x + 1, y, x + 7, y - 7, STEEL.light); }
    // the binding where they cross
    R(17, 22, 6, 3, SCO.green); R(17, 22, 6, 1, SCO.light); P(20, 23, SCO.dark);
    line(18, 25, 15, 30, SCO.green); line(19, 25, 16, 30, SCO.light); line(22, 25, 24, 29, SCO.dark); line(21, 25, 23, 29, SCO.green);
  },
  // An empty building plot: stakes, a rope, cleared earth and a few stones (no outline).
  slot(p) {
    const { R, P } = p;
    R(6, 12, 28, 23, 'rgba(98,72,42,.34)');
    for (let x = 6; x < 34; x += 2) { P(x, 12, '#c9b48a'); P(x, 34, '#c9b48a'); }
    for (let y = 12; y < 35; y += 2) { P(6, y, '#c9b48a'); P(33, y, '#c9b48a'); }
    for (const [x, y] of [[5, 9], [32, 9], [5, 31], [32, 31]]) { R(x, y, 3, 6, WOOD.dark); R(x, y, 1, 6, WOOD.light); P(x + 1, y - 1, WOOD.mid); }
    for (const [x, y] of [[12, 20], [24, 26], [18, 29], [27, 17]]) R(x, y, 2, 1, 'rgba(176,168,150,.7)');
  },
  // Ruins: broken stone walls, a fallen arch and column, rubble, ivy and moss.
  ruin(p) {
    const { R, P, D, bricks } = p;
    bricks(3, 12, 9, 24); for (const [x, y] of [[3, 10], [5, 8], [7, 9], [9, 11]]) R(x, y, 2, 3, STONE.mid);
    bricks(27, 18, 9, 18); for (const [x, y] of [[28, 16], [31, 15], [33, 17]]) R(x, y, 2, 3, STONE.mid);
    for (let i = 0; i < 7; i++) { const a = Math.PI - (i / 6) * 1.2; R(17 + Math.cos(a) * 7, 13 - Math.sin(a) * 6, 2, 2, i % 2 ? STONE.light : STONE.mid); }
    R(14, 31, 12, 4, STONE.light); R(14, 34, 12, 1, STONE.dark); D(26, 33, 2, STONE.pale); P(26, 33, STONE.mid);
    for (const [x, y] of [[13, 36], [19, 36], [24, 37], [30, 37], [16, 29]]) R(x, y, 3, 2, STONE.dark);
    for (let y = 13; y < 34; y += 2) P(4 + ((y * 7) % 3), y, MOSS[y % 2]);
    for (const [x, y] of [[8, 14], [9, 18], [6, 25], [28, 20], [33, 26], [30, 31], [35, 22], [20, 31]]) { P(x, y, MOSS[0]); P(x + 1, y, MOSS[1]); }
  },
};

// A Scoia'tael camp: an elven tent and a smaller one behind, a pennant in the settlement type's
// colour, a campfire ringed with stones, and a bow and quiver by a log.
function camp(p, suit) {
  const { R, P, D, line } = p;
  const flag = SUIT_COLOURS[suit] || SCO.light;
  for (let k = 0; k < 9; k++) { R(9 - k, 15 + k, k + 1, 1, SCO.dark); R(10, 15 + k, k + 1, 1, '#2b4519'); }
  for (let k = 0; k < 18; k++) { R(21 - k, 13 + k, k + 1, 1, k % 4 === 1 ? SCO.pale : SCO.canvas); R(22, 13 + k, k + 1, 1, k % 4 === 1 ? SCO.light : SCO.green); }
  for (let k = 0; k < 9; k++) R(22 - Math.ceil(k / 2), 22 + k, Math.ceil(k / 2) * 2 + 1, 1, '#1d2a12');
  line(21, 22, 17, 30, SCO.pale);
  for (let k = 2; k < 18; k += 4) P(21 - k, 13 + k, '#c4dd96');
  R(4, 31, 36, 1, SCO.dark);
  R(21, 2, 2, 12, WOOD.deep); R(21, 2, 1, 12, WOOD.mid);
  R(23, 3, 9, 4, flag); R(23, 7, 6, 1, flag); R(23, 8, 3, 1, flag);
  for (const [x, y] of [[30, 35], [33, 36], [36, 35], [35, 33], [31, 33]]) R(x, y, 2, 1, STONE.mid);
  R(32, 33, 4, 2, WOOD.dark); D(34, 31, 1.6, FIRE.orange); P(34, 30, FIRE.yellow); P(33, 29, FIRE.yellow); P(34, 28, FIRE.white);
  R(2, 33, 10, 3, WOOD.mid); R(2, 33, 10, 1, WOOD.light); D(2, 34, 1.4, WOOD.end);
  for (let i = 0; i < 9; i++) P(4 + Math.round(Math.sin((i / 8) * Math.PI) * 2), 24 + i, WOOD.light);
  line(4, 24, 4, 32, '#e8e4da');
  R(8, 27, 2, 6, WOOD.deep); P(8, 26, '#d6d2c8'); P(9, 25, '#d6d2c8');
}

// ---------- Symbol style: a faction-coloured shield (buildings) or disc (tokens) with a clear emblem ----------
const SHIELD = { marquise: [NIL.body, NIL.gold, NIL.goldL], eyrie: [RED.red, RED.white, '#ffffff'], alliance: [SCO.dark, SCO.pale, '#d8ecb4'], none: [STONE.deep, STONE.light, STONE.pale] };
function shield(p, f) {
  const { R } = p; const [fill, rim] = SHIELD[f];
  for (let y = 0; y < 34; y++) { const half = y < 18 ? 14 : Math.max(1, Math.round(14 - ((y - 18) / 16) * 13)); R(20 - half, 3 + y, half * 2, 1, rim); }
  for (let y = 2; y < 32; y++) { const half = y < 18 ? 12 : Math.max(0, Math.round(12 - ((y - 18) / 14) * 12)); if (half) R(20 - half, 3 + y, half * 2, 1, fill); }
  R(8, 5, 24, 1, '#ffffff22');
}
function disc(p, f) { const { D } = p; const [fill, rim] = SHIELD[f]; D(20, 20, 17, rim); D(20, 20, 15, fill); }
const SYMBOL = {
  sawmill(p) { // a two-man saw over a log
    const { R, P, D } = p; const [, g, gl] = SHIELD.marquise;
    shield(p, 'marquise');
    R(9, 12, 22, 4, g); R(9, 12, 22, 1, gl); for (let x = 9; x < 31; x += 2) P(x, 16, g);
    R(7, 9, 2, 9, NIL.goldD); R(31, 9, 2, 9, NIL.goldD); R(7, 9, 2, 1, gl); R(31, 9, 2, 1, gl);
    R(11, 22, 17, 6, NIL.goldD); R(11, 22, 17, 1, g); D(28, 25, 3.2, g); D(28, 25, 1.8, NIL.goldD); P(28, 25, g);
  },
  workshop(p) { // an anvil and a hammer, with sparks
    const { R, P, line } = p; const [, g, gl] = SHIELD.marquise;
    shield(p, 'marquise');
    R(11, 19, 18, 3, g); R(11, 19, 18, 1, gl); R(8, 19, 3, 2, g); P(7, 19, g);
    R(16, 22, 8, 4, NIL.goldD); R(13, 26, 14, 3, g);
    line(15, 17, 22, 10, NIL.goldD); line(16, 17, 23, 10, g); R(21, 7, 7, 4, g); R(21, 7, 7, 1, gl);
    for (const [x, y] of [[29, 14], [31, 11], [27, 16], [12, 14]]) P(x, y, FIRE.yellow);
  },
  recruiter(p) { // crossed spears behind a round shield
    const { R, P, D, line } = p; const [, g, gl] = SHIELD.marquise;
    shield(p, 'marquise');
    line(10, 31, 28, 11, g); line(11, 31, 29, 11, NIL.goldD); line(30, 31, 12, 11, g); line(29, 31, 11, 11, NIL.goldD);
    for (const [x, y, d] of [[29, 10, 1], [11, 10, -1]]) { D(x, y, 2, gl); P(x + d * 2, y - 2, gl); }
    D(20, 21, 5, g); D(20, 21, 3.6, NIL.body); D(20, 21, 1.6, g); P(19, 20, gl);
  },
  keep(p) { // a gold tower on black
    const { R, P } = p; const [, g, gl] = SHIELD.marquise;
    disc(p, 'marquise');
    R(14, 14, 12, 15, g); R(14, 14, 12, 1, gl); for (let x = 14; x < 26; x += 3) R(x, 11, 2, 3, g);
    R(18, 22, 4, 7, NIL.dark); R(19, 21, 2, 1, NIL.dark); P(16, 17, NIL.dark); P(23, 17, NIL.dark); R(11, 29, 18, 2, NIL.goldD);
  },
  wood(p) { // three log ends on black
    const { logEnd } = p; disc(p, 'marquise');
    logEnd(15, 24, 4.2); logEnd(25, 24, 4.2); logEnd(20, 15, 4.2);
  },
  roost(p) { // a white watchtower on red
    const { R, P, line } = p; const w = RED.white;
    shield(p, 'eyrie');
    R(14, 18, 2, 12, w); R(24, 18, 2, 12, w); line(15, 20, 25, 28, w); line(25, 20, 15, 28, w);
    R(11, 15, 18, 3, w); R(14, 11, 12, 4, w); R(17, 12, 6, 2, RED.dark);
    for (let k = 0; k < 4; k++) R(20 - 3 - k * 2, 7 + k, 6 + k * 4, 1, w); P(20, 6, w);
  },
  symp(p) { // a pitchfork and torch crossed, on green
    const { R, P, D, line } = p;
    disc(p, 'alliance');
    for (const d of [0, 1, 2]) line(29 + d, 31, 15 + d, 14, d === 1 ? WOOD.light : WOOD.mid);
    R(13, 10, 5, 5, '#5a4632'); R(14, 11, 3, 3, '#3d2f22');
    D(15, 7, 3.4, FIRE.red); D(15, 7, 2.4, FIRE.orange); D(15, 8, 1.2, FIRE.yellow); P(14, 3, FIRE.orange); P(16, 2, FIRE.red); P(15, 4, FIRE.yellow);
    for (const d of [0, 1, 2]) line(9 + d, 31, 22 + d, 16, d === 1 ? WOOD.light : WOOD.mid);
    line(20, 15, 28, 22, STEEL.dark); line(21, 15, 29, 22, STEEL.mid);
    for (const [x, y] of [[20, 15], [24, 18], [28, 22]]) { line(x, y, x + 5, y - 6, STEEL.mid); line(x + 1, y, x + 6, y - 6, STEEL.light); }
    R(16, 22, 8, 3, SCO.pale); R(16, 22, 8, 1, '#ffffff');
  },
  ruin(p) { // a broken arch in pale stone
    const { R, P } = p; const s1 = STONE.pale;
    disc(p, 'none');
    R(11, 14, 5, 16, s1); R(24, 19, 5, 11, s1); for (let i = 0; i < 6; i++) R(13 + i * 1.6, 13 - Math.round(Math.sin((i / 6) * 1.6) * 3), 2, 2, s1);
    R(10, 29, 20, 2, STONE.light); P(12, 16, STONE.mid); P(26, 22, STONE.mid);
  },
};
// A Scoia'tael camp as a symbol: a pale tent on a green shield, with a pennant in the settlement type's colour.
function campSymbol(p, suit) {
  const { R, line } = p; const pale = SCO.pale;
  shield(p, 'alliance');
  for (let k = 0; k < 11; k++) R(20 - k, 14 + k, k * 2 + 1, 1, k % 3 === 1 ? '#c4dd96' : pale);
  for (let k = 0; k < 6; k++) R(20 - Math.ceil(k / 2), 19 + k, Math.ceil(k / 2) * 2 + 1, 1, '#22331a');
  line(17, 11, 23, 17, WOOD.light); line(23, 11, 17, 17, WOOD.light); R(9, 25, 22, 1, pale);
  line(20, 11, 20, 5, WOOD.light); R(21, 5, 7, 4, SUIT_COLOURS[suit] || SCO.light); R(21, 9, 4, 1, SUIT_COLOURS[suit] || SCO.light);
}

/** A data URL for a map piece: a building type (sawmill, workshop, recruiter, roost, base),
 *  a token (wood, symp, keep), 'ruin' or an empty 'slot'. Bases take the settlement type. */
export function pieceHref(t, suit, style = 'buildings') {
  const sym = style === 'symbols' && t !== 'slot';
  const key = `${sym ? 's:' : ''}${t === 'base' ? `base-${suit}` : t}`;
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const p = painter(c.getContext('2d'), key.length * 97 + key.charCodeAt(0));
  if (t === 'base') (sym ? campSymbol : camp)(p, suit);
  else if (sym && SYMBOL[t]) SYMBOL[t](p);
  else if (DRAW[t]) DRAW[t](p);
  else return null;
  cache[key] = finish(c, { shadow: !['slot', 'wood'].includes(t), outline: t !== 'slot' });
  return cache[key];
}
