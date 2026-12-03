// Pixel-art map pieces for the Witcher ruleset, in the same style as the scenery and the soldiers:
// Nilfgaard's lumber camps, forges and barracks (black and gold), Redania's wooden watchtower
// outposts (red and white), Scoia'tael camps (green tents with a pennant in the settlement type's
// colour), insurgency (a squirrel tail on a pole), timber, the Imperial Palace, ruins and empty
// building plots. Each is drawn once on a small canvas, outlined and shaded, and cached as a data URL.

import { SUIT_COLOURS } from './icons.js';

export const PIECE_PX = 24; // art pixels across each piece
const INK = '#1b140e';
const NIL = { body: '#2c2b32', dark: '#18171c', gold: '#d9b44a', goldD: '#9c7a26' };
const RED = { red: '#b3262c', dark: '#7d1a1f', white: '#ece6da' };
const SCO = { green: '#557f31', dark: '#365620', light: '#86ad57' };
const WOOD = { mid: '#8a5a32', dark: '#5e3b1e', light: '#b58150', end: '#d9b07a' };
const STONE = { mid: '#8f8a80', dark: '#5f5b54', light: '#b8b2a5' };
const FIRE = ['#f0902c', '#f6d25a'];
const cache = {};

function canvas() { const c = document.createElement('canvas'); c.width = PIECE_PX; c.height = PIECE_PX; return c; }
function painter(ctx) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  // a triangle roof, rows from the ridge down, with the right half in shade
  const roof = (cx, top, rows, half0, c, cd) => { for (let k = 0; k < rows; k++) { const h = half0 + k; R(cx - h, top + k, h, 1, c); R(cx, top + k, h + 1, 1, cd); } };
  const D = (cx, cy, r, c) => { for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 0.4) P(cx + dx, cy + dy, c); };
  return { R, P, roof, D };
}
// A black outline round every shape, then a soft shadow on the ground underneath.
function finish(c, shadow = true, outline = true) {
  const ctx = c.getContext('2d'); const N = PIECE_PX;
  const img = ctx.getImageData(0, 0, N, N); const a = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : img.data[(y * N + x) * 4 + 3]);
  const edge = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) edge.push([x, y]);
  ctx.fillStyle = INK; if (outline) for (const [x, y] of edge) ctx.fillRect(x, y, 1, 1);
  if (shadow) {
    ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = 'rgba(10,8,6,.35)';
    for (let x = 3; x < N - 3; x++) ctx.fillRect(x, N - 2, 1, 1);
    for (let x = 5; x < N - 5; x++) ctx.fillRect(x, N - 1, 1, 1);
    ctx.globalCompositeOperation = 'source-over';
  }
  return c.toDataURL();
}
// Nilfgaard's banner: black with a gold sun.
function nilBanner(R, P, x, y) {
  R(x, y, 1, 9, WOOD.dark);
  R(x + 1, y, 4, 4, NIL.body); R(x + 1, y + 4, 1, 1, NIL.body); R(x + 4, y + 4, 1, 1, NIL.body);
  P(x + 2, y + 1, NIL.gold); P(x + 3, y + 1, NIL.gold); P(x + 2, y + 2, NIL.gold); P(x + 3, y + 2, NIL.goldD);
  P(x, y - 1, NIL.gold);
}

const DRAW = {
  // Lumber camp: a hut, a log pile and a saw.
  sawmill(p) {
    const { R, P, roof } = p;
    R(3, 13, 10, 8, WOOD.mid); R(3, 13, 10, 1, WOOD.light); for (let x = 4; x < 13; x += 3) R(x, 14, 1, 7, WOOD.dark);
    R(7, 16, 2, 5, NIL.dark);
    roof(8, 7, 6, 1, NIL.body, NIL.dark); R(2, 12, 13, 1, NIL.gold);
    for (let i = 0; i < 3; i++) { R(14, 18 - i * 2, 8 - i, 2, WOOD.mid); R(14, 18 - i * 2, 8 - i, 1, WOOD.light); P(14, 18 - i * 2, WOOD.end); P(14, 19 - i * 2, WOOD.end); }
    R(15, 21, 7, 1, STONE.light); for (let x = 15; x < 22; x += 2) P(x, 22, STONE.mid);
    nilBanner(R, P, 1, 3);
  },
  // Forge: a stone smithy with a glowing hearth, a tall chimney and an anvil.
  workshop(p) {
    const { R, P, roof } = p;
    R(3, 12, 12, 9, STONE.mid); R(3, 12, 12, 1, STONE.light);
    for (const [x, y] of [[5, 14], [10, 15], [7, 18], [12, 18], [4, 17]]) R(x, y, 2, 1, STONE.dark);
    R(6, 15, 4, 4, FIRE[0]); R(7, 16, 2, 2, FIRE[1]); R(6, 19, 4, 2, NIL.dark);
    roof(9, 8, 4, 3, NIL.body, NIL.dark); R(2, 11, 15, 1, NIL.gold);
    R(13, 3, 3, 8, STONE.mid); R(13, 3, 3, 1, STONE.light); R(15, 4, 1, 7, STONE.dark); P(14, 2, FIRE[0]);
    R(17, 17, 6, 2, STONE.dark); R(17, 17, 6, 1, STONE.light); R(19, 19, 2, 2, STONE.dark); R(18, 21, 4, 1, STONE.dark);
    nilBanner(R, P, 2, 1);
  },
  // Barracks: a long timber hall with a black roof, a door and a banner over the gate.
  recruiter(p) {
    const { R, P } = p;
    R(2, 13, 20, 8, WOOD.mid); R(2, 13, 20, 1, WOOD.light);
    for (let x = 3; x < 22; x += 3) R(x, 14, 1, 7, WOOD.dark);
    for (let k = 0; k < 4; k++) R(2 + k, 9 + k, 20 - 2 * k, 1, k === 3 ? NIL.gold : NIL.body);
    R(4, 9, 16, 1, NIL.dark);
    R(10, 16, 4, 5, NIL.dark); P(11, 18, NIL.gold);
    R(4, 15, 2, 2, FIRE[1]); R(18, 15, 2, 2, FIRE[1]);
    nilBanner(R, P, 11, 1);
  },
  // Imperial Palace: a tall stone tower hung with a great black-and-gold banner.
  keep(p) {
    const { R, P } = p;
    R(6, 6, 12, 15, STONE.mid); R(6, 6, 12, 1, STONE.light); R(16, 7, 2, 14, STONE.dark);
    for (let x = 6; x < 18; x += 3) R(x, 4, 2, 2, STONE.mid);
    R(8, 8, 8, 9, NIL.body); R(8, 17, 2, 1, NIL.body); R(14, 17, 2, 1, NIL.body); R(8, 8, 8, 1, NIL.dark);
    R(11, 10, 2, 4, NIL.gold); R(10, 11, 4, 2, NIL.gold); P(9, 9, NIL.goldD); P(14, 9, NIL.goldD); P(9, 14, NIL.goldD); P(14, 14, NIL.goldD);
    R(10, 18, 4, 3, NIL.dark);
    R(11, 0, 1, 4, WOOD.dark); R(12, 0, 3, 2, NIL.gold);
  },
  // Timber: a stack of logs with their cut ends facing out.
  wood(p) {
    const { R, P } = p;
    const log = (x, y) => { R(x, y, 7, 3, WOOD.mid); R(x, y, 7, 1, WOOD.light); R(x, y + 2, 7, 1, WOOD.dark); R(x, y, 2, 3, WOOD.end); P(x, y + 1, WOOD.mid); };
    log(3, 17); log(10, 17); log(6, 14); log(13, 14); log(9, 11);
    R(2, 20, 19, 1, WOOD.dark);
  },
  // Redania's outpost: a timber watchtower with a red roof and a red-and-white banner.
  roost(p) {
    const { R, P, roof } = p;
    R(7, 11, 2, 10, WOOD.dark); R(15, 11, 2, 10, WOOD.dark); R(9, 15, 6, 1, WOOD.mid);
    for (let k = 0; k < 6; k++) { P(9 + k, 16 + Math.floor(k * 0.8), WOOD.mid); P(14 - k, 16 + Math.floor(k * 0.8), WOOD.mid); }
    R(5, 9, 14, 3, WOOD.mid); R(5, 9, 14, 1, WOOD.light); for (let x = 6; x < 19; x += 2) P(x, 10, WOOD.dark);
    R(7, 6, 10, 3, WOOD.mid); R(10, 6, 4, 2, NIL.dark);
    roof(12, 1, 5, 1, RED.red, RED.dark);
    R(19, 0, 1, 8, WOOD.dark); R(20, 1, 4, 4, RED.red); R(21, 2, 2, 2, RED.white);
  },
  // Insurgency: a squirrel tail tied to a pole, the Scoia'tael's mark.
  symp(p) {
    const { R, P } = p;
    const { D } = p;
    R(8, 3, 2, 18, WOOD.dark); R(8, 3, 1, 18, WOOD.mid);
    const T = '#b5602b'; const TL = '#e09a58'; const TD = '#7d3f1c';
    // a bushy tail curling out from the top of the pole
    for (const [x, y, r] of [[12, 5, 2.6], [15, 7, 3.2], [16, 11, 3.4], [14, 15, 2.8], [11, 17, 1.8]]) D(x, y, r, T);
    for (const [x, y, r] of [[17, 8, 1.6], [18, 12, 1.6], [16, 15, 1.4]]) D(x, y, r, TD);
    for (const [x, y] of [[11, 4], [12, 4], [14, 5], [13, 6], [14, 9], [15, 10], [13, 13], [12, 15]]) P(x, y, TL);
    R(7, 9, 4, 2, SCO.green); R(10, 11, 2, 3, SCO.light); R(6, 11, 2, 2, SCO.light);
  },
  // An empty building plot: stakes and a rope round a patch of cleared ground (no outline).
  slot(p) {
    const { R, P } = p;
    R(4, 7, 16, 14, 'rgba(98,72,42,.38)');
    for (let x = 4; x < 20; x += 2) { P(x, 7, '#c9b48a'); P(x, 20, '#c9b48a'); }
    for (let y = 7; y < 21; y += 2) { P(4, y, '#c9b48a'); P(19, y, '#c9b48a'); }
    for (const [x, y] of [[3, 5], [19, 5], [3, 18], [19, 18]]) { R(x, y, 2, 4, WOOD.dark); P(x, y, WOOD.light); }
  },
  // Ruins: broken walls, a fallen arch, rubble and moss.
  ruin(p) {
    const { R, P } = p;
    R(3, 9, 5, 12, STONE.mid); R(3, 9, 5, 1, STONE.light); R(7, 10, 1, 11, STONE.dark); P(3, 8, STONE.mid); P(5, 7, STONE.mid);
    R(16, 12, 5, 9, STONE.mid); R(16, 12, 5, 1, STONE.light); R(20, 13, 1, 8, STONE.dark); P(18, 11, STONE.mid);
    R(8, 9, 3, 2, STONE.mid); R(13, 11, 3, 2, STONE.mid); P(11, 9, STONE.light);
    for (const [x, y] of [[9, 19], [12, 20], [14, 18], [10, 17]]) R(x, y, 2, 2, STONE.dark);
    for (const [x, y] of [[4, 12], [5, 16], [17, 15], [3, 19], [19, 18]]) P(x, y, '#5d7a3a');
  },
};

// A Scoia'tael camp: a green tent, a campfire, and a pennant in the settlement type's colour.
function camp(p, suit) {
  const { R, P } = p;
  for (let k = 0; k < 12; k++) { R(11 - k, 8 + k, k + 1, 1, '#7a9a46'); R(12, 8 + k, k + 1, 1, SCO.green); if (k % 3 === 1) { R(11 - k, 8 + k, k + 1, 1, '#94b35a'); R(12, 8 + k, k + 1, 1, '#6a8a3a'); } }
  R(2, 20, 21, 1, SCO.dark);
  for (let k = 0; k < 6; k++) R(12 - Math.ceil(k / 2), 14 + k, Math.ceil(k / 2) * 2 + 1, 1, '#1d2a12');
  R(11, 2, 1, 7, WOOD.dark); R(12, 2, 5, 3, SUIT_COLOURS[suit] || SCO.light); R(12, 5, 3, 1, SUIT_COLOURS[suit] || SCO.light);
  R(19, 18, 3, 2, WOOD.dark); P(20, 17, FIRE[0]); P(20, 16, FIRE[1]);
}

/** A data URL for a map piece: a building type (sawmill, workshop, recruiter, roost, base),
 *  a token (wood, symp, keep), 'ruin' or an empty 'slot'. Bases take the settlement type. */
export function pieceHref(t, suit) {
  const key = t === 'base' ? `base-${suit}` : t;
  if (cache[key]) return cache[key];
  const c = canvas(); const p = painter(c.getContext('2d'));
  if (t === 'base') camp(p, suit);
  else if (DRAW[t]) DRAW[t](p);
  else return null;
  cache[key] = finish(c, !['slot', 'wood', 'symp'].includes(t), t !== 'slot');
  return cache[key];
}
