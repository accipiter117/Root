// The Witcher map floor in pixels: dark, damp countryside in the mood of Velen, snow over
// the far north, thick forests, scattered marshes and the Velen battlefield bogs (banners,
// bones and broken arms), mountains, the sea, Lake Vizima and ponds, and the Pontar, which
// splits round Oxenfurt and again round Novigrad at its mouth. Settlements are clustered:
// villages of huts with farms, towns round a market and temple, cities round a central castle.
// Most art is at 1 pixel = 8 map units; mountains are drawn at double detail.
// On top, an animated layer: gusts that sway the trees, flowing water, smoke, windmills,
// flapping banners, marsh mist, crows and clouds.
// Cosmetic only: it has its own random stream and never touches the game state.

import { MAP_W, MAP_H } from '../js/data.js';
import * as SB from '../world/sprites/buildings.js';
import * as SM from '../world/sprites/mountains.js';
import * as STO from '../world/sprites/trees-old.js';
import * as ST3 from '../world/sprites/trees.js';
import { TREES_3D } from '../world/treepref.js';
const ST = TREES_3D ? ST3 : STO;
import * as SF from '../world/sprites/farms.js';
import * as SW from '../world/sprites/water.js';
import { WCLEARINGS as CLEARINGS, WPATHS as PATHS, WFORESTS as FORESTS, PONTAR_EAST, PLACES, PONTAR, ISLANDS, COAST, LAKES, MOUNTAINS, BOGS, SNOWLINE, HILLS, coreOf, slotSpots } from './map.js';

const PX = 8; const HI = 2; // map units per art pixel; mountain detail factor
const W = MAP_W / PX; const H = MAP_H / PX;
// The scenery runs on past the board's edge, so the map can fill a screen of any shape:
// more sea to the west, mountains east, snow north, woods south. Art pixels each side.
const PADX = 200; const PADY = 60; // wide enough for 2:1 screens, so the scenery reaches both edges
const X0 = -PADX; const X1 = W + PADX; const Y0 = -PADY; const Y1 = H + PADY;
const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const WPAD = { x: PADX * PX, y: PADY * PX }; // in map units
// The extra land beyond the board uses its own random numbers, so the board itself looks exactly as before.
let padRand = null;
const GR = 500 / PX; // glade radius in art pixels
const INK = '#231d16';

function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
const px = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function disc(ctx, x, y, r) {
  const ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r + 0.3) ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
}
// Value noise in octaves, for natural coasts, lake shores and bog edges.
function hash(ix, iy, s) { let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const ix = Math.floor(x); const iy = Math.floor(y); const fx = x - ix; const fy = y - iy; const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy); const a = hash(ix, iy, s); const b = hash(ix + 1, iy, s); const c = hash(ix, iy + 1, s); const d = hash(ix + 1, iy + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s = 0) { let t = 0; let amp = 0.5; let f = 1 / 18; for (let o = 0; o < 4; o++) { t += amp * (vnoise(x * f, y * f, s + o * 17) - 0.5) * 2; amp *= 0.5; f *= 2; } return t; }
const noise = (x, y, k = 0) => Math.sin(x / 9 + y / 13 + k) * 0.5 + Math.sin(y / 7 - x / 11 + k * 2) * 0.35 + Math.sin((x + y) / 4.5 + k) * 0.15;

// ---------------- Lines that wander ----------------
function wander(a, b, amp, seed, step = 40) {
  const rand = rng(seed);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / step));
  const nx = -(b[1] - a[1]) / len; const ny = (b[0] - a[0]) / len;
  const f1 = 1 + rand() * 1.5; const f2 = 2.5 + rand() * 2; const p1 = rand() * 6.3; const p2 = rand() * 6.3;
  let drift = 0; const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    drift = drift * 0.8 + (rand() - 0.5) * 0.5;
    const off = (Math.sin(t * Math.PI * f1 + p1) * 0.65 + Math.sin(t * Math.PI * f2 + p2) * 0.35 + drift * 0.4) * amp * Math.sin(t * Math.PI);
    pts.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off]);
  }
  return pts;
}
function trace(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i].map((v) => v / PX); const [x2, y2] = pts[i + 1].map((v) => v / PX);
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2);
    for (let k = 0; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  return out;
}
function arc(cx, cy, r, a0, a1, seed) { // a channel hugging an island, with a little wobble
  const rand = rng(seed); const pts = []; const n = Math.max(8, Math.round((Math.abs(a1 - a0) * r) / 40));
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; const rr = r * (1 + Math.sin(i * 0.7 + rand() * 0.3) * 0.04); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
}
const CP = (i) => [CLEARINGS[i].x, CLEARINGS[i].y];
const PATH_PIX = PATHS.map(([a, b], k) => trace(wander(CP(a), CP(b), 55, 100 + k)));

// The Pontar as several channels: the main line, both sides of Oxenfurt, both sides of Novigrad.
const CHANNELS = (() => {
  const mark = PONTAR.indexOf('OXENFURT');
  const before = PONTAR.slice(0, mark); const after = PONTAR.slice(mark + 1);
  const ox = CLEARINGS[9]; const nv = CLEARINGS[8]; const RO = ISLANDS[9]; const RN = ISLANDS[8];
  const ang = (c, p) => Math.atan2(p[1] - c.y, p[0] - c.x);
  const aIn = ang(ox, before[before.length - 1]); const aOut = ang(ox, after[0]);
  const pt = (c, a, r) => [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r];
  const out = [];
  const main = (pts, seed, amp) => { let all = []; for (let i = 0; i < pts.length - 1; i++) { const s2 = wander(pts[i], pts[i + 1], amp, seed + i, 30); all = all.concat(i ? s2.slice(1) : s2); } return all; };
  out.push({ pts: main([...before, pt(ox, aIn, RO)], 700, 120), r: 5 });
  out.push({ pts: wander([MAP_W + PADX * PX + 80, PONTAR_EAST], before[0], 90, 690, 30), r: 5 }); // from beyond the board's east edge
  // round Oxenfurt: a thin channel over the top, the wide main channel underneath (the border)
  let a1 = aOut; while (a1 > aIn) a1 -= Math.PI * 2;
  out.push({ pts: arc(ox.x, ox.y, RO, aIn, a1, 11), r: 1.5 });
  a1 = aOut; while (a1 < aIn) a1 += Math.PI * 2;
  out.push({ pts: arc(ox.x, ox.y, RO, aIn, a1, 12), r: 5 });
  const mouth = after[after.length - 1];
  const aN = ang(nv, mouth);
  out.push({ pts: main([pt(ox, aOut, RO), ...after, pt(nv, aN, RN)], 720, 110), r: 5 });
  const toSea = (pts) => { const [x, y] = pts[pts.length - 1]; return pts.concat([[x - 160, y + 10], [x - 420, y + 30]]); };
  out.push({ pts: toSea(arc(nv.x, nv.y, RN, aN, -Math.PI, 13)), r: 4, delta: true }); // north of Novigrad to the sea
  out.push({ pts: toSea(arc(nv.x, nv.y, RN, aN, Math.PI, 14)), r: 4, delta: true }); // south of Novigrad to the sea
  return out.map((c) => ({ ...c, pix: trace(c.pts) }));
})();
function brush(ctx, pix, r, colour) { ctx.fillStyle = colour; for (const [x, y] of pix) disc(ctx, x, y, r); }

// ---------------- Zones ----------------
const G = CLEARINGS.map((c) => ({ x: c.x / PX, y: c.y / PX, place: PLACES[c.id], id: c.id, core: coreOf(c.id), slots: slotSpots(c.id).map((o) => ({ x: o.x / PX, y: o.y / PX })) }));
// The sea's edge: a smooth coast through COAST, roughened with noise so it isn't a drawn curve.
const COAST_X = (() => {
  const xs = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    const yy = y * PX; let i = 0; while (i < COAST.length - 2 && COAST[i + 1][0] < yy) i++;
    const [y0, d0] = COAST[i]; const [y1, d1] = COAST[i + 1]; const t = Math.max(0, Math.min(1, (yy - y0) / (y1 - y0)));
    const k = t * t * (3 - 2 * t);
    xs[y] = (d0 + (d1 - d0) * k) / PX + fbm(0, y * 1.6, 7) * 7;
  }
  return xs;
})();
const seaDepth = (x, y) => COAST_X[Math.max(0, Math.min(H - 1, Math.floor(y)))] + fbm(x * 2, y * 2, 9) * 2.5 - x; // > 0 is sea
const inSea = (x, y) => seaDepth(x, y) > 0;
const lakeDepth = (x, y) => { let q = -9; for (let i = 0; i < LAKES.length; i++) { const l = LAKES[i]; const o = ((x * PX - l.x) / l.rx) ** 2 + ((y * PX - l.y) / l.ry) ** 2; q = Math.max(q, 1 + fbm(x * 1.5, y * 1.5, 30 + i) * 0.55 - o); } return q; }; // > 0 is water
const inLake = (x, y) => lakeDepth(x, y) > 0;
const wetLand = (x, y) => inSea(x, y) || inLake(x, y);
const bogAt = (x, y) => { let v = 0; for (const b of BOGS) { const d = Math.hypot(x * PX - b.x, y * PX - b.y) / (b.r * (1 + fbm(x, y, 5) * 0.45)); if (d < 1) v = Math.max(v, 1 - d); } return v; };
const battleAt = (x, y) => BOGS.some((b) => b.battle && Math.hypot(x * PX - b.x, y * PX - b.y) < b.r * 0.95);
let MTN_ALL = null;
const inMountains = (x, y) => (MTN_ALL ||= MOUNTAINS.concat(PAD_MOUNTAINS)).some((m) => x * PX > m.x1 && x * PX < m.x2 && y * PX > m.y1 && y * PX < m.y2);
// Farms are planned up front so the woods and marshes can leave room for them.
const FARMS = [];
// Keep the settlements, their building spaces and farms clear; pad (in pixels) softens the edge.
function keepClear(x, y, pad = 0) {
  for (const g of G) {
    const d = Math.hypot(x - g.x, y - g.y);
    const R = ISLANDS[g.id] ? ISLANDS[g.id] / PX + 4 : g.core;
    if (d < R + pad) return true;
    for (const s2 of g.slots) if (Math.abs(x - s2.x) < 11 + pad * 0.5 && Math.abs(y - s2.y) < 11 + pad * 0.5) return true;
  }
  for (const f of FARMS) if (Math.abs(x - f.x) < f.w / 2 + 2 + pad * 0.3 && Math.abs(y - f.y) < f.h / 2 + 2 + pad * 0.3) return true;
  return false;
}
const nearGlade = (x, y, k = 1) => G.some((g) => Math.hypot(x - g.x, y - g.y) < g.core * k);
const snowLat = (x, y, shift = 0) => Math.max(0, Math.min(1, (SNOWLINE / PX + shift - y) / 22 + noise(x, y, 8) * 0.6 + 0.2));
const snowAt = (x, y) => snowLat(x, y);

// ---------------- Seasons ----------------
// The map is painted once per season. Layout (where every tree, farm and house stands) never
// changes: each painting step has its own random stream, and anything that differs by season
// uses position noise (hash, fbm) rather than drawing from those streams.
export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'];
const SEASONS = {
  spring: { id: 'spring', grass: ['#58693e', '#506238', '#5f7243', '#485a35'], fleck: ['#677d45', '#4a5f37'], flowers: 0.006,
    leaves: ['#466c31', '#4f7535', '#41652d', '#547a39'], blossom: 0.035, fields: [['#6f8540', '#5e7236'], ['#5d6a38', '#4c582e'], ['#6b5a3a', '#57482e']],
    hill: ['#62744a', '#556740', '#455535'], reeds: ['#6f7a3e', '#62703a'], earth: ['#6f6243', '#7a6c4a'],
    clouds: 15, wet: 0.7, birds: 3, mist: 0.07 },
  summer: { id: 'summer', grass: ['#5b6941', '#53613b', '#626f46', '#4d5a37'], fleck: ['#66734a', '#48553a'], flowers: 0,
    leaves: ['#3a5a32', '#3a5a32', '#3a5a32', '#355330'], autumnal: 0.14, fields: [['#8a7a3c', '#6e6230'], ['#5d6a38', '#4c582e'], ['#6b5a3a', '#57482e']],
    hill: ['#5f6b44', '#525d3b', '#434d31'], reeds: ['#7b7a3e', '#6a6a36'], earth: ['#6f6243', '#7a6c4a'],
    clouds: 6, wet: 0, birds: 2, mist: 0.07 },
  autumn: { id: 'autumn', grass: ['#646440', '#5a5a39', '#6c6b45', '#525233'], fleck: ['#7a6a3c', '#55502f'], flowers: 0,
    leaves: ['#b5822a', '#a0521f', '#8a2e1c', '#6e4a24', '#c79a2e', '#93611f'], fields: [['#9a8448', '#7e6c3a'], ['#6b5a3a', '#57482e'], ['#6b5a3a', '#57482e']],
    hill: ['#77703f', '#665f37', '#544e2e'], reeds: ['#8a6f3e', '#76603a'], earth: ['#665a3e', '#716345'],
    clouds: 17, wet: 0.8, birds: 2, mist: 0.11 },
  winter: { id: 'winter', grass: ['#5c6052', '#53574a', '#63675a', '#4b4f43'], fleck: ['#6b6e60', '#45493e'], flowers: 0,
    leaves: null, fields: [['#6a6052', '#5a5246'], ['#6a6052', '#5a5246'], ['#6a6052', '#5a5246']],
    hill: ['#e2e7eb', '#cfd6dc', '#b4bdc4'], reeds: ['#8a7a58', '#76694c'], earth: ['#6a6150', '#756b58'],
    clouds: 8, wet: 0.6, birds: 1, mist: 0.05 },
};
let SEA = SEASONS.summer;
// How far a point is from the nearest mountain range, in art pixels (0 inside one).
function mtnDist(x, y) { if (GEO) { const i = gi(x, y); if (i >= 0) return GEO.md[i]; } return mtnDistRaw(x, y); }
function mtnDistRaw(x, y) {
  let d = 1e9;
  for (const m of (MTN_ALL ||= MOUNTAINS.concat(PAD_MOUNTAINS))) {
    const dx = Math.max(m.x1 / PX - x, 0, x - m.x2 / PX); const dy = Math.max(m.y1 / PX - y, 0, y - m.y2 / PX);
    d = Math.min(d, Math.hypot(dx, dy));
  }
  return d;
}
// Chance (0 to 1) that the ground at a point lies under snow this season.
function snowCover(x, y) {
  if (SNOWG) { const i = gi(x, y); if (i >= 0) return SNOWG[i]; }
  return snowCoverRaw(x, y, mtnDist(x, y), null);
}
function snowCoverRaw(x, y, md, wf) {
  const nearM = (r, k) => (md < r ? ((r - md) / r) * k : 0);
  switch (SEA.id) {
    case 'spring': return Math.min(1, Math.max(snowLat(x, y, 26), nearM(14, 0.75)));
    case 'autumn': return Math.min(1, Math.max(snowLat(x, y, 6), nearM(6, 0.5)));
    case 'winter': {
      // Blanketed across the north (Kaedwen, northern Redania), patchy further south.
      const lat = 1 - y / H;
      const v = 0.8 + lat * 0.8 + (wf ?? fbm(x * 1.4, y * 1.4, 21)) * 0.6 + nearM(30, 0.45);
      return Math.max(0, Math.min(1, (v - 0.55) * 2.5));
    }
    default: return Math.min(1, Math.max(snowLat(x, y), nearM(3, 0.4)));
  }
}
// Geometry that never changes with the season, worked out once per pixel and kept.
let GEO = null;
function geo() {
  if (GEO) return GEO;
  const FW = X1 - X0; const FH = Y1 - Y0; const n = FW * FH;
  const sea = new Float32Array(n); const lake = new Float32Array(n); const bog = new Float32Array(n); const md = new Float32Array(n); const wf = new Float32Array(n);
  for (let y = Y0, i = 0; y < Y1; y++) for (let x = X0; x < X1; x++, i++) {
    sea[i] = seaDepth(x, y); lake[i] = lakeDepth(x, y); bog[i] = bogAt(x, y); md[i] = mtnDistRaw(x, y); wf[i] = fbm(x * 1.4, y * 1.4, 21);
  }
  GEO = { FW, FH, sea, lake, bog, md, wf };
  return GEO;
}
const gi = (x, y) => { const ix = Math.round(x) - X0; const iy = Math.round(y) - Y0; return ix < 0 || iy < 0 || ix >= GEO.FW || iy >= GEO.FH ? -1 : iy * GEO.FW + ix; };
// This season's snow cover, worked out once per pixel when the season is painted.
let SNOWG = null;
function snowGrid() {
  geo(); const g = new Float32Array(GEO.FW * GEO.FH);
  for (let y = Y0, i = 0; y < Y1; y++) for (let x = X0; x < X1; x++, i++) g[i] = snowCoverRaw(x, y, GEO.md[i], GEO.wf[i]);
  SNOWG = g;
}
function lineMask(r) {
  const m = new Uint8Array(W * H);
  const mark = (pix, rr) => { for (const [x, y] of pix) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const X = Math.round(x) + dx; const Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1; } };
  PATH_PIX.forEach((p) => mark(p, r)); CHANNELS.forEach((c) => mark(c.pix, r + 2));
  return m;
}

// ---------------- Ground ----------------
function ground(ctx, rand0) {
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const rand = inBoard(x, y) ? rand0 : padRand;
    const n = noise(x, y) + noise(x * 2.3, y * 2.1, 4) * 0.4;
    const GR = SEA.grass;
    let c = n > 0.55 ? GR[3] : n > 0.15 ? GR[1] : n < -0.55 ? GR[2] : GR[0];
    if (rand() < 0.08) c = rand() < 0.5 ? SEA.fleck[0] : SEA.fleck[1];
    const h1 = hash(x, y, 11); const h2 = hash(x, y, 12);
    if (SEA.flowers && h1 < SEA.flowers) c = h2 < 0.4 ? '#d9c7e0' : h2 < 0.75 ? '#e6dc8a' : '#efece4';
    const sn = snowCover(x, y);
    if (sn > 0 && (SEA.id === 'winter' ? sn + (h1 - 0.5) * 0.5 > 0.55 : h1 < sn)) c = h2 < 0.75 ? (SEA.id === 'winter' ? '#dde3e8' : '#c5ccd1') : (SEA.id === 'winter' ? '#c9d1d8' : '#b0b8bf');
    px(ctx, x, y, c);
  }
}
function waters(ctx, rand0) {
  let rand = rand0;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    rand = inBoard(x, y) ? rand0 : padRand;
    const gix = gi(x, y); const sd = GEO.sea[gix]; const ld = sd > 0 ? -9 : GEO.lake[gix];
    if (sd > 0) {
      const d = sd + (rand() - 0.5) * 1.6; // dithered bands: surf, shallows, deep
      px(ctx, x, y, d < 1.2 ? '#8f8566' : d < 2.6 ? '#4f7f8c' : d < 7 ? '#3b6a7e' : d < 14 ? '#305d73' : '#284f66');
    } else if (ld > 0) {
      const d = ld + (rand() - 0.5) * 0.08;
      if (SEA.id === 'winter' && d < 0.3 + fbm(x * 3, y * 3, 41) * 0.25) px(ctx, x, y, hash(x, y, 13) < 0.12 ? '#e4ecf0' : d < 0.12 ? '#c3d2d9' : '#afc2cb'); // ice from the shore in
      else px(ctx, x, y, d < 0.04 ? '#59563a' : d < 0.13 ? '#456b6c' : d < 0.35 ? '#3a6068' : '#30525c');
    } else if (sd > -2.5 && rand() < 0.6) px(ctx, x, y, rand() < 0.5 ? '#8a7f5e' : '#776d50'); // a strip of beach
    else if (ld > -0.12 && rand() < 0.55) px(ctx, x, y, rand() < 0.5 ? '#4d5235' : '#5a5a3c'); // muddy lake shore
  }
  rand = rand0;
  for (let i = 0; i < 700; i++) { // reeds round the lake and the odd rock in the shallows
    const x = Math.round(rand() * W); const y = Math.round(rand() * H); const ld = lakeDepth(x, y);
    if (ld > -0.1 && ld < 0.06) { px(ctx, x, y, SEA.reeds[0]); px(ctx, x, y - 1, SEA.reeds[1]); if (rand() < 0.4) px(ctx, x + 1, y - 2, '#5a3b22'); }
    else if (ld > 0.1 && ld < 0.2 && rand() < 0.15) { px(ctx, x, y, '#6f6a60'); px(ctx, x + 1, y, '#58544c'); }
  }
}

// ---------------- Bogs ----------------
const BANNERS = []; // [x, y, colours] flags that flap in the overlay
const BOG_MIST = [];
function bogs(ctx, rand0) {
  let rand = rand0;
  const pool = (x, y) => { const v = bogAt(x, y); return v > 0.15 && noise(x * 1.7, y * 1.9, 2) + v * 0.9 > 0.95; };
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    rand = inBoard(x, y) ? rand0 : padRand;
    const gix = gi(x, y); const v = GEO.bog[gix];
    if (v <= 0 || GEO.sea[gix] > 0 || GEO.lake[gix] > 0 || keepClear(x, y, 2 + rand() * 7)) continue;
    if (pool(x, y)) { px(ctx, x, y, SEA.id === 'winter' ? (hash(x, y, 14) < 0.5 ? '#8fa3a8' : '#7d9196') : noise(x * 1.7, y * 1.9, 2) + v > 1.25 ? '#26392f' : '#304538'); continue; }
    if (v > 0.05) {
      const k = rand();
      if (SEA.id === 'winter' && snowCover(x, y) + (hash(x, y, 15) - 0.5) * 0.5 > 0.6) { px(ctx, x, y, k < 0.6 ? '#d5dce1' : '#bfc8cf'); continue; }
      const BC = SEA.id === 'autumn' ? ['#5a5233', '#655c3a', '#4f4a30', '#6b6040'] : SEA.id === 'spring' ? ['#4d5a35', '#56633b', '#46522f', '#5d6a40'] : SEA.id === 'winter' ? ['#55574a', '#5e6052', '#4d4f43', '#66675a'] : ['#4b4f33', '#55553a', '#45482f', '#5d5c3e'];
      px(ctx, x, y, k < 0.35 ? BC[0] : k < 0.6 ? BC[1] : k < 0.8 ? BC[2] : BC[3]);
    }
  }
  rand = rand0;
  for (let i = 0; i < 2600; i++) {
    const x = Math.round(rand() * W); const y = Math.round(rand() * H);
    const v = bogAt(x, y);
    if (v < 0.08 || wetLand(x, y) || keepClear(x, y, 5)) continue;
    const k = rand();
    if (pool(x, y)) {
      if (k < 0.25) { if (SEA.id !== 'winter') { px(ctx, x, y, SEA.id === 'autumn' ? '#6b6a34' : '#4f6b3a'); px(ctx, x + 1, y, SEA.id === 'autumn' ? '#7a6f38' : '#5f7d44'); } } // lily pads
      else if (k < 0.3) px(ctx, x, y, '#4a6660');
      continue;
    }
    if (k < 0.55) { // a reed clump with cattails
      for (let r = 0; r < 3 + Math.floor(rand() * 3); r++) { const rx = x + r - 1; const h = 2 + Math.floor(rand() * 3); rect(ctx, rx, y - h, 1, h, rand() < 0.5 ? SEA.reeds[0] : SEA.reeds[1]); if (rand() < 0.4) rect(ctx, rx, y - h - 1, 1, 2, '#5a3b22'); }
    } else if (k < 0.66) { // a dead tree
      const h = 5 + Math.floor(rand() * 5);
      rect(ctx, x, y - h, 1, h + 1, '#3e352b'); px(ctx, x + 1, y - h + 1, '#3e352b');
      px(ctx, x - 1, y - h + 2, '#3e352b'); px(ctx, x - 2, y - h + 1, '#3e352b'); px(ctx, x + 1, y - 3, '#3e352b'); px(ctx, x + 2, y - 4, '#3e352b');
    } else if (k < 0.72) { rect(ctx, x, y, 2, 1, '#6a5a3c'); px(ctx, x + 1, y - 1, '#6a5a3c'); } // a rotten stump
  }
  // the battlefield: banners of all sides, bones, helmets, shields and broken spears
  const SIDES = [['#1b1b1d', '#c9a43a'], ['#a3262b', '#e6e0d4'], ['#2f4f94', '#e6e0d4'], ['#1b1b1d', '#c9a43a']];
  for (let i = 0; i < 1800; i++) {
    const x = Math.round(rand() * W); const y = Math.round(rand() * H);
    if (!battleAt(x, y) || wetLand(x, y) || pool(x, y) || keepClear(x, y, 5)) continue;
    const k = rand(); const side = SIDES[Math.floor(rand() * SIDES.length)];
    if (k < 0.05) { rect(ctx, x, y - 13, 1, 14, '#4a3a2a'); px(ctx, x, y - 14, '#8a8478'); rect(ctx, x - 1, y, 3, 1, 'rgba(14,10,6,.4)'); BANNERS.push([x + 1, y - 13, side, true]); }
    else if (k < 0.1) { rect(ctx, x, y, 5, 2, side[0]); px(ctx, x + 1, y, side[1]); rect(ctx, x + 5, y, 2, 2, '#7d7a74'); px(ctx, x - 1, y + 1, '#5a4a35'); px(ctx, x + 2, y + 2, '#4a1d18'); } // a fallen soldier
    else if (k < 0.2) { px(ctx, x + 1, y, '#d8d2c2'); px(ctx, x, y - 1, '#e6e0d4'); px(ctx, x + 1, y - 1, '#e6e0d4'); px(ctx, x, y, '#2a2420'); } // a skull
    else if (k < 0.42) { rect(ctx, x, y, 3, 1, '#cfc8b6'); if (rand() < 0.5) px(ctx, x + 1, y - 1, '#cfc8b6'); } // bones
    else if (k < 0.55) { rect(ctx, x, y - 1, 3, 2, '#7d7a74'); px(ctx, x + 1, y - 2, '#9a968e'); } // a helmet
    else if (k < 0.7) { rect(ctx, x, y - 1, 3, 3, side[0]); px(ctx, x + 1, y, side[1]); } // a fallen shield
    else if (k < 0.82) { for (let t = 0; t < 6; t++) px(ctx, x + t, y - Math.round(t * 0.8), '#5a4a35'); px(ctx, x + 6, y - 5, '#a8a29a'); } // a spear stuck in the mud
    else if (k < 0.86) { ctx.fillStyle = '#4a3a2a'; for (let a = 0; a < 16; a++) ctx.fillRect(Math.round(x + Math.cos(a / 2.5) * 2), Math.round(y + Math.sin(a / 2.5) * 2), 1, 1); px(ctx, x, y, '#4a3a2a'); } // a cart wheel
  }
  for (const b of BOGS) for (let k = 0; k < Math.round(b.r / 140); k++) BOG_MIST.push({ x: b.x / PX + ((rand() - 0.5) * b.r) / PX, y: b.y / PX + ((rand() - 0.5) * b.r) / PX * 0.8, r: 6 + rand() * 8, ph: rand() * 6 });
}


// ---------------- Sprite Forge pieces (world/sprites/, made in accipiter117/Atlas) ----------------
// Buildings, mountains and trees are drawn at the canvas's double detail (HI): one sprite pixel is
// half an art pixel. Each piece stands on its foot, the middle of its lowest solid row.
const SPRC = new Map();
function spr(mod, id, frame = null) {
  const key = `${id}|${frame}`; let s = SPRC.get(key); if (s) return s;
  if (!mod.hasSprite(id)) return null;
  const rows = frame === null ? mod.framePixels(id, 'walk', 0) : mod.framePixels(id, 'idle', frame);
  const h = rows.length; const w = rows[0].length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const img = g.createImageData(w, h);
  let foot = 0; let minX = w; let maxX = 0;
  rows.forEach((r, y) => r.forEach((col, x) => {
    if (!col) return; let rr; let gg; let bb; let a = 255;
    if (col[0] === '#') { const n = parseInt(col.slice(1), 16); rr = n >> 16; gg = (n >> 8) & 255; bb = n & 255; } else { const v = col.slice(col.indexOf('(') + 1, -1).split(',').map(Number); [rr, gg, bb] = v; a = Math.round((v[3] ?? 1) * 255); }
    const i = (y * w + x) * 4; img.data[i] = rr; img.data[i + 1] = gg; img.data[i + 2] = bb; img.data[i + 3] = a;
    if (a === 255) { foot = Math.max(foot, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  }));
  g.putImageData(img, 0, 0);
  const d = mod.dims(id);
  s = { c, fx: Math.round((minX + maxX) / 2), fy: foot, ox: d.ox, oy: d.oy, map: mod.unitInfo(id).map || {} };
  SPRC.set(key, s); return s;
}
// Draw a piece with its foot at art pixel (x, y) on a double-detail canvas; returns its top left.
function stamp(ctx, s, x, y) { const X0 = Math.round(x * HI) - s.fx; const Y0 = Math.round(y * HI) - s.fy; ctx.drawImage(s.c, X0, Y0); return [X0, Y0]; }
// The piece's banner, smoke and mill sails, back in art pixels for the moving layer.
function liveBits(s, X0, Y0, flag) {
  const at = ([mx, my]) => [(X0 + s.ox + mx) / HI, (Y0 + s.oy + my) / HI];
  if (s.map.flag && flag) { const [fx, fy] = at(s.map.flag); BANNERS.push([fx, fy, flag]); }
  for (const sp of s.map.smoke || []) SMOKE.push(at(sp));
  if (s.map.mill) MILLS.push(at(s.map.mill));
}
// Buildings are collected while the settlements are laid out, then drawn back to front.
const BLD = [];
const pieceId = (id, snow) => (snow && SB.hasSprite(`${id}-snow`) ? `${id}-snow` : id);
function drawBuildings(ctx) {
  BLD.sort((a, b) => a.y - b.y || a.x - b.x).forEach((b) => { const s = spr(SB, pieceId(b.id, b.snow)); if (!s) return; const [X0, Y0] = stamp(ctx, s, b.x, b.y); liveBits(s, X0, Y0, b.flag); });
}

// ---------------- Mountains (double detail) ----------------
// Drawn on a canvas at twice the resolution, so a mountain is the same size on the map
// but has finer rock, ridges and snow. Coordinates here are in half-pixels.
const ROCK = [['#9b9384', '#7e776b', '#5d574e'], ['#8f7f69', '#736451', '#544939'], ['#878d95', '#6b7179', '#4d525a'], ['#a09a8c', '#827c70', '#615c53']];
const PEAK_H = [22, 28, 34, 42]; // the pack's four sizes, in double-detail pixels
function mountain(ctx, x, y, h, rand, hill) {
  const ax = x / HI; const ay = y / HI;
  if (hill) { const sp = spr(SM, `hill-${Math.floor(rand() * 3)}-${SEA.id}`); if (sp) stamp(ctx, sp, ax, ay); return; }
  const look = ax > W - 40 && ay < 175 ? 'blue' : ay < 40 ? 'blue' : ax > 440 && ax < 510 && ay > 280 ? 'mahakam' : ax > 400 && ax < 480 && ay < 150 ? 'kestrel' : ax > W ? (ay > 360 ? 'mahakam' : 'blue') : 'amell';
  let k = 0; for (let i = 1; i < PEAK_H.length; i++) if (Math.abs(PEAK_H[i] - h) < Math.abs(PEAK_H[k] - h)) k = i;
  const north = ay < SNOWLINE / PX + 30;
  const f = (north ? 0.4 : 0.22) + { spring: 0.12, summer: 0, autumn: 0.06, winter: 0.32 }[SEA.id] + rand() * 0.15;
  const sp = spr(SM, `${look}-${k}-${f < 0.26 ? 'bare' : f < 0.5 ? 'cap' : 'snow'}`); if (sp) stamp(ctx, sp, ax, ay);
}
function mountains(ctx, rand) {
  const peaks = [];
  for (const m of PAD_MOUNTAINS) { // the ranges carry on past the board's edge
    for (let y = m.y1 / PX; y < m.y2 / PX; y += 6) for (let x = m.x1 / PX; x < m.x2 / PX; x += 8) {
      const jx = x + (padRand() - 0.5) * 8; const jy = y + (padRand() - 0.5) * 5;
      if (inBoard(jx, jy) || padRand() < 0.15) continue;
      const hill = padRand() < 0.2;
      peaks.push([jx, jy, hill ? 4 + Math.round(padRand() * 4) : Math.round(8 + padRand() * 12), hill, padRand]);
    }
  }
  for (const m of MOUNTAINS) {
    for (let y = m.y1 / PX; y < m.y2 / PX; y += 6) for (let x = m.x1 / PX; x < m.x2 / PX; x += 8) {
      const jx = x + (rand() - 0.5) * 8; const jy = y + (rand() - 0.5) * 5;
      if (jx < -6 || jy < 4 || jx > W + 6 || jy > H + 12 || keepClear(jx, jy, 12) || rand() < 0.2) continue;
      const edge = Math.min(jx - m.x1 / PX, m.x2 / PX - jx, jy - m.y1 / PX, m.y2 / PX - jy) / 20;
      const hill = edge < 0.6 && rand() < 0.65;
      const h = hill ? 4 + Math.round(rand() * 4) : Math.round(8 + rand() * 8 + Math.min(1, edge) * rand() * 10);
      peaks.push([jx, jy, h, hill]);
    }
  }
  // a few hills and crags poking out of the forests
  for (const [hx, hy, n] of HILLS) {
    for (let k = 0; k < n + 2; k++) {
      const x = hx / PX + (rand() - 0.5) * 26; const y = hy / PX + (rand() - 0.5) * 14;
      if (keepClear(x, y, 6)) continue;
      const hill = k >= n; const h = hill ? 4 + Math.round(rand() * 3) : 7 + Math.round(rand() * 6);
      peaks.push([x, y, h, hill]); HILL_SPOTS.push([x, y, h * (hill ? 1.2 : 0.8)]);
    }
  }
  peaks.sort((a, b) => a[1] - b[1]).forEach(([x, y, h, hill, rr]) => mountain(ctx, Math.round(x * HI), Math.round(y * HI), h * HI, rr || rand, hill));
}
const HILL_SPOTS = [];
const PAD_MOUNTAINS = [
  { x1: 3900, y1: -PADY * PX - 60, x2: MAP_W + PADX * PX + 60, y2: 0 }, // the Blue Mountains, north
  { x1: MAP_W, y1: -60, x2: MAP_W + PADX * PX + 60, y2: 1300 }, // and east
  { x1: MAP_W, y1: 2950, x2: MAP_W + PADX * PX + 60, y2: MAP_H + PADY * PX + 60 }, // Mahakam
  { x1: 5450, y1: MAP_H, x2: MAP_W, y2: MAP_H + PADY * PX + 60 },
  { x1: MAP_W + 260, y1: 1300, x2: MAP_W + PADX * PX + 60, y2: 1420 }, // foothills down to the river
  { x1: MAP_W + 260, y1: 1620, x2: MAP_W + PADX * PX + 60, y2: 2950 },
];

// ---------------- Paths, river, bridges ----------------
function paths(ctx) { for (const p of PATH_PIX) brush(ctx, p, 2.6, '#4e3e28'); for (const p of PATH_PIX) brush(ctx, p, 1.8, '#8c7650'); }
const widthAt = (c, x) => c.r + (c.delta ? Math.max(0, Math.min(4, (34 - x) / 4)) : 0); // the delta opens out to sea
function river(ctx) {
  const pass = (k, extra, colour) => { ctx.fillStyle = colour; for (const c of CHANNELS) for (const [x, y] of c.pix) if (!inSea(x, y)) disc(ctx, x, y, widthAt(c, x) * k + extra); }; // the river ends at the shore
  if (SEA.id === 'winter') { pass(1, 1, '#8d979c'); pass(1, 0, '#294f63'); pass(0.45, 0, '#33627a'); } // frosted banks
  else { pass(1, 1, '#3d4d32'); pass(1, 0, '#2d5a73'); pass(0.45, 0, '#3a6e8a'); }
}
const BRIDGES = (() => {
  const wet = new Uint8Array(W * H);
  for (const c of CHANNELS) for (const [x, y] of c.pix) { const r = c.r; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r + 1) continue; const X = Math.round(x) + dx; const Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) wet[Y * W + X] = 1; } }
  const isWet = ([x, y]) => wet[Math.round(y) * W + Math.round(x)] === 1;
  const out = [];
  for (const pix of PATH_PIX) {
    for (let i = 0; i < pix.length; i++) {
      if (!isWet(pix[i])) continue;
      let j = i; while (j + 1 < pix.length && isWet(pix[j + 1])) j++;
      const m = pix[(i + j) >> 1];
      if (j - i < 60 && !out.some((q) => Math.hypot(q.x - m[0], q.y - m[1]) < 10)) {
        const a = pix[Math.max(0, i - 6)]; const b = pix[Math.min(pix.length - 1, j + 6)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        out.push({ x: m[0], y: m[1], ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, half: Math.max(7, (j - i) / 4 + 3) });
      }
      i = j;
    }
  }
  return out;
})();
// The Sprite Forge stone bridges, at double detail on the hills layer (the drawn ones stand in if missing).
function bridgePieces(hctx) {
  for (const { x, y, ux, uy } of BRIDGES) {
    const id = Math.abs(ux) >= Math.abs(uy) ? 'bridge-stone-h' : 'bridge-stone-v';
    const snowy = SEA.id === 'winter' && snowCover(x, y) > 0.45;
    const s = (snowy && spr(SW, `${id}-snow`)) || spr(SW, id); if (!s) continue;
    stamp(hctx, s, x, y + (id.endsWith('-v') ? 4 : 2));
  }
}
const BRIDGE_PIECES = () => SW.hasSprite('bridge-stone-h');
function bridges(ctx) {
  if (BRIDGE_PIECES()) return;
  for (const { x, y, ux, uy, half } of BRIDGES) {
    const vx = -uy; const vy = ux; const R = Math.ceil(half + 5);
    const shadow = []; const deck = [];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const t = dx * ux + dy * uy; const s2 = dx * vx + dy * vy;
      if (Math.abs(t) <= half && Math.abs(s2) <= 3.6) deck.push([Math.round(x + dx), Math.round(y + dy), t, s2]);
      const ts = (dx - 1) * ux + (dy - 2) * uy; const ss = (dx - 1) * vx + (dy - 2) * vy;
      if (Math.abs(ts) <= half && Math.abs(ss) <= 3.6) shadow.push([Math.round(x + dx), Math.round(y + dy)]);
    }
    for (const [X, Y] of shadow) px(ctx, X, Y, 'rgba(14,22,28,.4)');
    for (const [X, Y, t, s2] of deck) px(ctx, X, Y, Math.abs(s2) > 2.6 ? (s2 < 0 ? '#a39a8b' : '#5e564d') : Math.floor(t + half) % 3 === 0 ? '#7a7164' : '#8d8475');
    for (const e of [-half, half]) for (const sd of [-3.2, 3.2]) { const X = x + ux * e + vx * sd; const Y = y + uy * e + vy * sd; rect(ctx, X - 1, Y - 1, 2, 2, '#4a433b'); px(ctx, X - 1, Y - 1, '#b0a797'); }
  }
}

// ---------------- Buildings ----------------
const SMOKE = []; const MILLS = [];
const ROOFS = { thatch: ['#8f7440', '#7a6236'], tile: ['#7a3226', '#66291f'], slate: ['#3e4a5a', '#333d4b'], shingle: ['#5a4434', '#4a382b'], lead: ['#5b5f66', '#4b4f55'] };
function roofRows(ctx, x, y, w, rows, roof, snowy) {
  for (let k = 0; k < rows; k++) {
    const ww = w - 2 * k; if (ww < 1) break;
    const l = Math.ceil(ww / 2);
    rect(ctx, x - Math.floor(ww / 2), y - k, l, 1, snowy ? '#e6eaee' : roof[0]);
    rect(ctx, x - Math.floor(ww / 2) + l, y - k, ww - l, 1, snowy ? '#c9d0d6' : roof[1]);
  }
}
// Each building has a footprint (w, h) so clusters can pack them; draw(ctx, x, y) puts its base at y.
const B = {
  // Footprints in art pixels (for packing a settlement); each draws as a Sprite Forge piece.
  hut: { w: 9, h: 9, draw(ctx, x, y, o) { BLD.push({ id: 'hut', x, y, snow: o.snow }); } },
  cottage: { w: 9, h: 10, draw(ctx, x, y, o) { BLD.push({ id: 'cottage', x, y, snow: o.snow }); } },
  house: { w: 9, h: 14, draw(ctx, x, y, o) { BLD.push({ id: o.roof === ROOFS.slate || o.roof === ROOFS.lead ? 'house-slate' : 'house', x, y, snow: o.snow }); } },
  tall: { w: 7, h: 16, draw(ctx, x, y, o) { BLD.push({ id: o.roof === ROOFS.slate || o.roof === ROOFS.lead ? 'townhouse-blue' : 'townhouse', x, y, snow: o.snow }); } },
  long: { w: 15, h: 9, draw(ctx, x, y, o) { BLD.push({ id: 'cottage', x, y, snow: o.snow }); } },
  temple: { w: 11, h: 22, draw(ctx, x, y, o) { BLD.push({ id: 'temple', x, y, snow: o.snow }); } },
  windmill: { w: 7, h: 14, draw(ctx, x, y) { BLD.push({ id: 'windmill', x, y }); } },
  well: { w: 4, h: 5, draw(ctx, x, y) { BLD.push({ id: 'well', x, y }); } },
  hay: { w: 4, h: 3, draw(ctx, x, y) { BLD.push({ id: 'hay', x, y }); } },
  cart: { w: 5, h: 3, draw(ctx, x, y) { rect(ctx, x - 2, y - 2, 5, 2, '#5a3e26'); px(ctx, x - 2, y, '#2a2018'); px(ctx, x + 2, y, '#2a2018'); } },
};
// A castle at the heart of a city: a curtain wall with corner towers, a gatehouse and a tall keep.
function castle(ctx, x, y, o) {
  BLD.push({ id: o.flag === FLAGS.nilfgaard ? 'city' : 'city-red', x, y, snow: o.snow, flag: o.flag || ['#7a3226', '#d9b860'] });
}
// A baron's castle: a smaller walled keep with two round towers.
function manor(ctx, x, y, o) {
  BLD.push({ id: 'manor', x, y, snow: o.snow, flag: o.flag });
}
// The old witcher keep: a breached wall and a tall, battered tower.
function witcherKeep(ctx, x, y, o) {
  BLD.push({ id: 'witcher-keep', x, y, snow: o.snow });
}

// ---------------- Settlements ----------------
function pathAngles(id) { return PATHS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map((o) => Math.atan2(CLEARINGS[o].y - CLEARINGS[id].y, CLEARINGS[o].x - CLEARINGS[id].x)); }
const angGap = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
function settlementGround(ctx, g, rand) {
  const p1 = rand() * 6.3; const p2 = rand() * 6.3; const island = ISLANDS[g.id];
  const R = island ? island / PX - 2 : g.core * 0.95;
  const edge = (a) => R * (1 + (island ? 0.03 : 0.1) * Math.sin(3 * a + p1) + 0.05 * Math.sin(7 * a + p2));
  const M = Math.ceil(R * 1.25) + 4;
  for (let dy = -M; dy <= M; dy++) for (let dx = -M; dx <= M; dx++) {
    const d = Math.hypot(dx, dy); const a = Math.atan2(dy, dx); const x = g.x + dx; const y = g.y + dy;
    const e = edge(a); const core = g.core * 0.95 * (1 + 0.1 * Math.sin(3 * a + p1));
    let c = null;
    if (d < core - 2 || (d < core + 2 && rand() < (core + 2 - d) / 4)) c = rand() < 0.15 ? SEA.earth[0] : SEA.earth[1]; // trodden earth, dithered at the edge
    else if (island && d < e) c = rand() < 0.15 ? SEA.grass[0] : SEA.grass[1]; // island meadow
    if (!c) continue;
    const sn = snowCover(x, y);
    if (sn > 0.2 && hash(x, y, 16) < sn * 0.9) c = hash(x, y, 17) < 0.7 ? '#c9d0d4' : '#b4bcc2';
    px(ctx, x, y, c);
  }
}
function planFarms(g, rand, n) {
  const avoid = pathAngles(g.id);
  for (let i = 0, tries = 0; i < n && tries < 80; tries++) {
    const a = rand() * Math.PI * 2;
    if (avoid.some((v) => angGap(a, v) < 0.4)) continue;
    const r = g.core + 5 + rand() * 10;
    const x = Math.round(g.x + Math.cos(a) * r); const y = Math.round(g.y + Math.sin(a) * r * 0.85);
    const w = 9 + Math.round(rand() * 6); const h = 6 + Math.round(rand() * 3);
    if (g.slots.some((s2) => Math.abs(s2.x - x) < 11 + w / 2 && Math.abs(s2.y - y) < 11 + h / 2)) continue;
    if (FARMS.some((f) => Math.abs(f.x - x) < (f.w + w) / 2 + 1 && Math.abs(f.y - y) < (f.h + h) / 2 + 1)) continue;
    FARMS.push({ x, y, w, h, crop: Math.floor(rand() * 3), crow: rand() < 0.3 });
    i++;
  }
}
// Fields are Sprite Forge pieces (world/sprites/farms.js): crop 0 wheat, 1 greens, 2 plough; small up to
// 12 art pixels wide, large above; the winter field wherever the snow lies. Each stands centred on its footprint.
const CROPS = ['wheat', 'greens', 'plough'];
function drawFarms(ctx) {
  for (const { x, y, w, h, crop } of FARMS) {
    const snowy = SEA.id === 'winter' || (SEA.id !== 'summer' && snowCover(x, y) > 0.4);
    const id = `farm-${CROPS[crop]}-${w > 12 ? 'l' : 's'}-${snowy ? 'winter' : SEA.id}`;
    const sp = spr(SF, id);
    if (sp) { ctx.drawImage(sp.c, Math.round(x * HI - sp.c.width / 2), Math.round(y * HI - sp.c.height / 2)); continue; }
    let c = SEA.fields[crop]; // fallback: the old striped field
    if (snowy) c = ['#dce2e7', '#c9d1d8'];
    for (let k = 0; k < h; k++) rect(ctx, (x - w / 2) * HI, (y - h / 2 + k) * HI, w * HI, HI, c[k % 2]);
  }
}
// Pack buildings into a cluster round the centre, keep the streets clear, and draw back to front.
function cluster(ctx, g, rand, list, radius, avoid, o, reserved = []) {
  const placed = reserved.slice();
  const free = (x, y, w, h) => placed.every((p) => Math.abs(p.x - x) * 2 > p.w + w + 1 || Math.abs(p.y - y) * 2 > p.h + h - 2);
  const offStreet = (x, y) => avoid.every((a) => { const dx = x - g.x; const dy = y - g.y; const along = dx * Math.cos(a) + dy * Math.sin(a); const across = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); return along < 0 || across > 3.5; });
  const out = [];
  for (const [kind, opts] of list) {
    const b = B[kind];
    for (let t = 0; t < 80; t++) {
      const a = rand() * Math.PI * 2; const r = Math.sqrt(rand()) * radius;
      const x = Math.round(g.x + Math.cos(a) * r); const y = Math.round(g.y + Math.sin(a) * r * 0.8 + 3);
      if (!free(x, y - b.h / 2, b.w, b.h) || !offStreet(x, y)) continue;
      const p = { x, y: y - b.h / 2, w: b.w, h: b.h, kind, opts, by: y };
      placed.push(p); out.push(p);
      break;
    }
  }
  out.sort((p, q) => p.by - q.by).forEach((p) => B[p.kind].draw(ctx, p.x, p.by, { ...o, ...p.opts }));
}
const pickRoof = (rand, set) => ROOFS[set[Math.floor(rand() * set.length)]];
const FLAGS = { redania: ['#a3262b', '#e6e0d4'], nilfgaard: ['#1b1b1d', '#c9a43a'], kaedwen: ['#c9a43a', '#2f4f94'], temeria: ['#2f4f94', '#e6e0d4'] };
function settlement(ctx, g, rand) {
  const avoid = pathAngles(g.id);
  const snow = snowCover(g.x, g.y) > 0.4;
  if (g.place.name === 'Kaer Morhen') { witcherKeep(ctx, g.x, g.y + 4, { snow: true }); return; }
  if (g.place.name === 'La Valette') { // the baron's castle on a rise, its village gathered below
    const list = [['well', {}], ['hut', { smoke: true }], ['hut', {}], ['cottage', { roof: ROOFS.shingle, smoke: true }], ['hut', { smoke: true }], ['long', { roof: ROOFS.thatch }], ['hay', {}], ['cart', {}]];
    cluster(ctx, g, rand, list, g.core * 1.05, avoid, { snow }, [{ x: g.x, y: g.y - 14, w: 21, h: 26 }]);
    manor(ctx, g.x, g.y - 4, { flag: FLAGS.temeria });
    return;
  }
  if (g.place.suit === 'rabbit') { // village
    const list = [['well', {}], ['hut', { smoke: true }], ['hut', {}], ['hut', { smoke: true }], ['cottage', { roof: pickRoof(rand, ['thatch', 'shingle']), smoke: true }], ['hut', {}], ['long', { roof: ROOFS.thatch }], ['hay', {}], ['hay', {}], ['cart', {}]];
    if (rand() < 0.6) list.splice(3, 0, ['windmill', {}]);
    cluster(ctx, g, rand, list, g.core * 0.95, avoid, { snow });
  } else if (g.place.suit === 'fox') { // town
    const list = [['temple', {}]];
    for (let i = 0; i < 11; i++) list.push([rand() < 0.4 ? 'house' : rand() < 0.5 ? 'cottage' : 'tall', { roof: pickRoof(rand, ['tile', 'shingle', 'slate', 'thatch']), smoke: rand() < 0.5 }]);
    list.push(['well', {}], ['cart', {}]);
    if (rand() < 0.5) list.push(['windmill', {}]);
    cluster(ctx, g, rand, list, g.core * 0.95, avoid, { snow });
  } else { // city: houses packed round a central castle, inside a low wall
    const flag = g.place.region === 'Temeria' ? FLAGS.nilfgaard : FLAGS.redania;
    const list = [];
    for (let i = 0; i < 16; i++) list.push([rand() < 0.45 ? 'tall' : rand() < 0.6 ? 'house' : 'cottage', { roof: pickRoof(rand, ['tile', 'slate', 'lead', 'tile']), smoke: rand() < 0.4 }]);
    list.push(['temple', {}]);
    for (let k = 0; k < 220; k++) {
      const a = (k / 220) * Math.PI * 2; if (avoid.some((v) => angGap(a, v) < 0.16)) continue;
      const x = g.x + Math.cos(a) * (g.core + 3); const y = g.y + Math.sin(a) * (g.core + 1) + 2;
      rect(ctx, x, y - 1, 1, 2, '#6c665c'); px(ctx, x, y - 2, '#8a847a');
    }
    const cy = g.y + 2;
    cluster(ctx, g, rand, list, g.core * 0.98, avoid, { snow }, [{ x: g.x, y: cy - 13, w: 29, h: 30 }]);
    castle(ctx, g.x, cy, { snow, flag });
  }
}
// Novigrad and Oxenfurt spill over the water: houses on the far banks, mostly to the north.
function suburbs(ctx, g, rand) {
  const R = ISLANDS[g.id]; if (!R) return;
  const avoid = pathAngles(g.id);
  for (let k = 0; k < 8; k++) {
    let a = -Math.PI / 2 + (rand() - 0.5) * 2.6;
    if (k > 5) a = Math.PI / 2 + (rand() - 0.5) * 1.6;
    if (avoid.some((v) => angGap(a, v) < 0.3)) continue;
    const r = R / PX + 9 + rand() * 4;
    const cx = g.x + Math.cos(a) * r; const cy = g.y + Math.sin(a) * r;
    if (cx < 6 || wetLand(cx, cy) || wetLand(cx - 6, cy)) continue;
    const n = 2 + Math.floor(rand() * 3);
    const spots = [];
    for (let i = 0; i < n; i++) spots.push([Math.round(cx + (i - n / 2) * 8 + (rand() - 0.5) * 3), Math.round(cy + (rand() - 0.5) * 5)]);
    spots.sort((p, q) => p[1] - q[1]).forEach(([x, y]) => B[rand() < 0.5 ? 'house' : 'cottage'].draw(ctx, x, y, { roof: pickRoof(rand, ['tile', 'slate', 'shingle']), smoke: rand() < 0.4, snow: snowCover(x, y) > 0.4 }));
  }
}

// ---------------- Trees ----------------
// Conifers stand round the mountains and across the cold north, and are green all year.
// Everywhere else the woods are broadleaf: fresh green in spring, dark green with a little gold
// in summer, all gold, rust and red in autumn, bare in winter.
function isConifer(x, y, k) {
  const md = mtnDist(x, y); const h = hash(x, y, 31);
  if (md < 26) return h < 0.85 - md * 0.012;
  if (y < SNOWLINE / PX + 70) return h < 0.6;
  return h < 0.1 + Math.max(0, 0.25 - (y - SNOWLINE / PX - 70) / 400) || k < 0.04;
}
function tree(ctx, x, y, kind, tint, lean, snow, conifer) {
  if (conifer) {
    const col = shade('#22402a', tint);
    const rows = [1, 3, 3, 5, 5, 7, 7];
    rect(ctx, x + 1, y + 1, 4, 1, 'rgba(14,10,6,.35)'); px(ctx, x, y, '#3a2a1a');
    rows.forEach((w, k) => { const r = y - rows.length + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const h = Math.ceil(w / 2); rect(ctx, x0, r, h, 1, snow && k % 2 === 1 ? '#dfe4e8' : shade(col, 0.08)); rect(ctx, x0 + h, r, w - h, 1, shade(col, -0.1)); });
    return;
  }
  rect(ctx, x + 1, y + 1, 4, 1, 'rgba(14,10,6,.35)');
  if (!SEA.leaves) { // winter: bare branches, a little snow along them where it's lying
    const bark = shade('#4a3b2d', tint); const twig = shade('#5c4b3a', tint); const l = lean;
    rect(ctx, x, y - 4, 1, 5, bark);
    for (const [dx, dy] of [[-1, -3], [-2, -4], [1, -4], [2, -5], [0, -5], [-1, -6], [1, -6], [-3, -5], [2, -3]]) px(ctx, x + dx + (dy < -4 ? l : 0), y + dy, twig);
    if (snow) { px(ctx, x - 2 + l, y - 5, '#e6eaee'); px(ctx, x + 2 + l, y - 6, '#e6eaee'); px(ctx, x + l, y - 6, '#dfe4e8'); }
    return;
  }
  let col;
  const h = hash(x, y, 32);
  if (SEA.id === 'summer') col = kind > 0.93 ? '#7d5a2a' : kind > 0.86 ? '#857636' : SEA.leaves[Math.floor(h * SEA.leaves.length)];
  else col = SEA.leaves[Math.floor(h * SEA.leaves.length)];
  col = shade(col, tint);
  const bloom = SEA.blossom && hash(x, y, 33) < SEA.blossom ? (hash(x, y, 34) < 0.5 ? '#cfa9b6' : '#d9d2b8') : null;
  const rows = [3, 5, 5, 5, 3];
  rect(ctx, x, y - 1, 1, 2, '#3a2a1a');
  rows.forEach((w, k) => {
    const r = y - rows.length - 1 + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const hh = Math.ceil(w / 2);
    const top = snow && k === 0 ? '#dfe4e8' : bloom && k < 2 ? bloom : shade(col, 0.08);
    rect(ctx, x0, r, hh, 1, top); rect(ctx, x0 + hh, r, w - hh, 1, bloom && k === 0 ? shade(bloom, -0.1) : shade(col, -0.1));
  });
}
function treeSpots(rand) {
  const lines = lineMask(4);
  const spots = [];
  const rand0 = rand;
  for (let iy = -18; 4 + 3.6 * iy < Y1 + 2; iy++) for (let ix = -31; 2 + 4 * ix < X1; ix++) {
    const gy = 4 + 3.6 * iy; const gx = 2 + 4 * ix;
    const board = iy >= 0 && gy < H && ix >= 0 && gx < W;
    rand = board ? rand0 : padRand;
    const x = gx + (rand() - 0.5) * 3; const y = gy + (rand() - 0.5) * 2;
    if (board && (x < 1 || y < 8 || x > W - 2 || y > H - 1)) continue;
    if (keepClear(x, y + 2, 3 + rand() * 7) || wetLand(x, y) || wetLand(x, y - 4) || inMountains(x, y) || bogAt(x, y) > 0.05 + rand() * 0.12) continue;
    if (HILL_SPOTS.some(([hx, hy, r]) => Math.abs(x - hx) < r && y < hy + 3 && y > hy - r * 1.6)) continue;
    if (inBoard(Math.round(x), Math.round(y)) && lines[Math.round(y) * W + Math.round(x)]) continue;
    if (Object.entries(ISLANDS).some(([id, R]) => Math.hypot(x - G[id].x, y - G[id].y) < R / PX + 17)) continue; // room for the suburbs
    const near = Math.min(...FORESTS.map((f) => Math.hypot(x * PX - f.x, y * PX - f.y))) / 900;
    if (rand() > 0.92 - near * 0.42 + noise(x, y, 1) * 0.3) continue;
    const kr = rand(); const kt = (rand() - 0.5) * 0.08;
    if (TREES_3D && hash(Math.round(x), Math.round(y), 61) < 0.25) continue; // the 3D trees are a little bigger: thin the woods by a quarter
    spots.push([Math.round(x), Math.round(y), kr, kt]);
  }
  return spots.sort((a, b) => a[1] - b[1]);
}
const LEAN = [0, 1, 0, -1];
// Trees are the hand-made pixel trees, swaying by a pixel in gusts, each a step out of time with
// its neighbours (LEAN). In winter the leafless broadleaf trees are Sprite Forge pieces (bare limbs
// with snow), drawn at double detail and swaying the same way through the piece's own lean frames.
const BARE_LEAN = [null, 1, null, 3]; // still, lean one way, still, lean the other: the pieces' idle frames
// Which pack tree stands at a spot: pines (two shapes) by the mountains and in the north, broadleaf (two
// shapes) elsewhere, in the season's look; autumn spread over three shades, and in summer the odd tree
// already turning gold. The same choice as the world map's treeId() in world/paint.js.
function treeId(x, y, con, snow, sn) {
  if (con) return `pine-${hash(x, y, 52) < 0.5 ? 0 : 1}-${snow ? 'snow' : 'green'}`;
  let s = sn;
  if (sn === 'autumn') { const h = hash(x, y, 53); s = h < 0.4 ? 'autumn' : h < 0.7 ? 'autumn-rust' : 'autumn-late'; }
  else if (sn === 'summer' && hash(x, y, 35) > 0.94) s = 'autumn';
  return `broad-${hash(x, y, 51) < 0.6 ? 0 : 1}-${s}`;
}
function drawTrees(ctx, spots, f) {
  for (const [x, y, k, t] of spots) {
    const con = isConifer(x, y, k); const step = f === null ? 0 : (f + Math.floor(x / 5) + (con ? 1 : 0)) % 4;
    // Every tree is a Sprite Forge 3D piece (Dec 2026), chosen as on the world map (treeId), leaning
    // through the piece's own idle frames; the hand-made tree only if the pack lacks one.
    // 3D: every tree is a piece. Pixel trees (the default): only winter's bare broadleaf trees are.
    if (TREES_3D || (SEA.id === 'winter' && !con)) { const sp = spr(ST, treeId(x, y, con, snowCover(x, y) > 0.35, SEA.id), BARE_LEAN[step]); if (sp) { stamp(ctx, sp, x, y); continue; } }
    ctx.save(); ctx.scale(HI, HI); tree(ctx, x, y, k, t, LEAN[step], snowCover(x, y) > 0.35, con); ctx.restore();
  }
}


// ---------------- Moving things ----------------
const CENTRES = CHANNELS.map((c) => c.pix.filter((_, i) => i % 2 === 0).map(([x, y]) => [Math.round(x), Math.round(y)]).filter(([x, y]) => !inSea(x, y)));
const UNDER = CENTRES.map((cs) => cs.map(([x, y]) => BRIDGES.some((b) => Math.hypot(b.x - x, b.y - y) < b.half + 2)));
function water(ctx, tick, rand) {
  CENTRES.forEach((cs, ci) => {
    const n = cs.length;
    for (let i = 0; i < n; i++) { if (UNDER[ci][i]) continue; const p = (((i - tick * 2) % 14) + 14) % 14; if (p < 4) px(ctx, cs[i][0], cs[i][1], p < 2 ? '#5f9cb8' : '#4a86a3'); }
    for (let g = 0; g < 4; g++) { const i = Math.floor((g * n) / 4 + tick * 1.5) % n; if (!UNDER[ci][i]) px(ctx, cs[i][0], cs[i][1], 'rgba(230,240,245,.7)'); }
  });
  for (let k = 0; k < 8; k++) { const x = rand() * W; const y = rand() * H; if ((inSea(x, y) && inSea(x + 3, y)) || (inLake(x, y) && inLake(x + 3, y))) { px(ctx, x, y, 'rgba(220,230,235,.6)'); px(ctx, x + 1, y, 'rgba(220,230,235,.4)'); } }
}
function smoke(ctx, tick, list) {
  list.forEach(([x, y], i) => {
    for (let k = 0; k < 3; k++) {
      const t = ((tick + i * 7 + k * 9) % 27) / 27;
      ctx.fillStyle = `rgba(190,188,182,${(0.75 * (1 - t)).toFixed(2)})`;
      const s = t < 0.35 ? 1 : 2;
      ctx.fillRect(Math.round(x + t * 5 + Math.sin(t * 6 + i)), Math.round(y - t * 12), s, s);
    }
  });
}
function windmills(ctx, tick, list) {
  for (const [x, y] of list) {
    const a0 = ((tick % 16) / 16) * (Math.PI / 2);
    ctx.fillStyle = '#d6ccb4';
    for (let s = 0; s < 4; s++) { const a = a0 + (s * Math.PI) / 2; for (let r = 1; r <= 5; r++) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); }
    px(ctx, x, y, '#3a2a1a');
  }
}
function banners(ctx, tick, list) {
  list.forEach(([x, y, [c1, c2], ragged], i) => {
    const f = Math.floor(tick / 3 + i) % 3;
    const w = ragged ? 6 : 4; const h = ragged ? 5 : 3;
    for (let j = 0; j < w; j++) {
      const wave = Math.round(Math.sin(j * 1.3 + f * 2.1) * 0.7);
      // a ragged banner loses bits off its trailing edge and is torn in places
      const len = ragged ? h - ((j * 7 + i) % 3 === 0 ? 2 : (j > w - 3 ? 1 : 0)) : h;
      for (let k = 0; k < len; k++) {
        if (ragged && (j * 3 + k * 5 + i) % 11 === 0) continue;
        px(ctx, x + j, y + k + wave, k === Math.floor(h / 2) && j > 0 && j < w - 1 ? c2 : c1);
      }
    }
  });
}
function mist(ctx, tick, list, a) {
  ctx.fillStyle = `rgba(200,208,205,${a})`;
  for (const m of list) {
    const x = m.x + Math.sin(tick / 40 + m.ph) * 6; const y = m.y + Math.cos(tick / 55 + m.ph) * 2;
    disc(ctx, x, y, m.r); disc(ctx, x + m.r * 0.7, y + 1, m.r * 0.7);
  }
}
function cloudSprite(seed, dark) {
  const r = rng(seed); const w = 70 + Math.round(r() * 50); const h = 30 + Math.round(r() * 14);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const blobs = [];
  for (let i = 0; i < 9; i++) blobs.push([10 + r() * (w - 20), h * 0.55 + (r() - 0.5) * h * 0.35, 7 + r() * 9]);
  g.fillStyle = dark ? '#7f878e' : '#a9b0b6'; for (const [x, y, rr] of blobs) disc(g, x, y + 2, rr);
  g.fillStyle = dark ? '#a3abb2' : '#d3d8dc'; for (const [x, y, rr] of blobs) disc(g, x - 1, y, rr - 1.5);
  const s = document.createElement('canvas'); s.width = w; s.height = h;
  const sg = s.getContext('2d'); sg.fillStyle = '#10140c'; for (const [x, y, rr] of blobs) disc(sg, x, y, rr);
  return { c, s, w, h };
}
// The cold north: snow falls from clouds over it in every season.
const NORTH_Y = [Y0 + 4, SNOWLINE / PX + 26];
function makeClouds(season) {
  const r = rng(77 + SEASON_NAMES.indexOf(season.id) * 13);
  const out = [];
  for (let i = 0; i < season.clouds; i++) {
    const wet = r() < season.wet ? (season.id === 'winter' ? 'snow' : 'rain') : null;
    out.push({ ...cloudSprite(300 + i, !!wet), x: X0 + r() * (X1 - X0), y: Y0 + 10 + r() * (Y1 - Y0 - 80), v: (wet ? 0.12 : 0.18) + r() * 0.14, wet, seed: i * 31 });
  }
  for (let i = 0; i < 3; i++) out.push({ ...cloudSprite(400 + i, true), x: X0 + ((i + r() * 0.5) / 3) * (X1 - X0), y: NORTH_Y[0] + r() * (NORTH_Y[1] - NORTH_Y[0]), v: 0.08 + r() * 0.08, wet: 'snow', band: NORTH_Y, seed: 200 + i * 17 });
  if (season.id === 'winter') { // snow clouds hang about the mountains, wandering to and fro over the peaks
    const q = rng(913);
    (MTN_ALL ||= MOUNTAINS.concat(PAD_MOUNTAINS)).forEach((m, k) => {
      const bx0 = Math.max(X0, m.x1 / PX); const bx1 = Math.min(X1, m.x2 / PX); const by0 = Math.max(Y0, m.y1 / PX); const by1 = Math.min(Y1, m.y2 / PX);
      if (bx1 - bx0 < 20 || by1 - by0 < 20) return;
      const n = Math.max(1, Math.min(5, Math.round(((bx1 - bx0) * (by1 - by0)) / 9000)));
      for (let i = 0; i < n; i++) {
        const sp = cloudSprite(500 + k * 10 + i, true);
        const x = bx0 + q() * (bx1 - bx0) - sp.w / 2; const y = Math.max(Y0, by0 + q() * (by1 - by0) - sp.h - 6);
        out.push({ ...sp, x, y, v: 0, wet: 'snow', seed: 300 + k * 13 + i * 7, peaks: true, home: { x, y, ax: 16 + q() * 24, ay: 3 + q() * 5, ph: q() * 6.28, sp: 0.0016 + q() * 0.0016 } });
      }
    });
  }
  return out;
}
// Rain and snow fall from a wet cloud to the ground just beneath it.
function precip(ctx, cl, tick) {
  const n = cl.wet === 'rain' ? 46 : cl.peaks ? 84 : 62; const fall = cl.wet === 'rain' ? 34 : cl.peaks ? 64 : 44; // heavy rain, thick snow (deeper over the peaks)
  for (let i = 0; i < n; i++) {
    const dx = 6 + ((i * 37 + cl.seed) % Math.max(1, cl.w - 12));
    const ph = (i * 13 + cl.seed * 7) % fall;
    const d = cl.wet === 'rain' ? (tick * 3.2 + ph) % fall : (tick * 0.8 + ph) % fall;
    const fade = 1 - d / fall;
    const x = cl.x + dx; const y = cl.y + cl.h * 0.62 + d;
    if (cl.wet === 'rain') {
      ctx.fillStyle = `rgba(170,190,205,${(0.6 * fade).toFixed(2)})`;
      ctx.fillRect(Math.round(x - d * 0.25), Math.round(y), 1, 2);
    } else {
      const a = Math.min(1, fade * 1.6); const fx = Math.round(x + Math.sin(tick / 6 + i) * 1.6); const fy = Math.round(y);
      if (cl.peaks) { ctx.fillStyle = `rgba(70,80,96,${(0.55 * a).toFixed(2)})`; ctx.fillRect(fx + 1, fy + 1, 1, 1); } // a shadow, so the flakes show against snow
      ctx.fillStyle = `rgba(244,247,250,${(0.9 * a).toFixed(2)})`; ctx.fillRect(fx, fy, 1, 1);
    }
  }
}
function drawClouds(ctx, clouds, tick) {
  for (const cl of clouds) {
    if (cl.home) { const h = cl.home; cl.x = h.x + Math.sin(tick * h.sp * 6 + h.ph) * h.ax; cl.y = h.y + Math.sin(tick * h.sp * 4.3 + h.ph * 1.7) * h.ay; }
    else cl.x += cl.v;
    if (!cl.home && cl.x > X1 + 10) { cl.x = X0 - cl.w - 10; cl.y = cl.band ? cl.band[0] + Math.random() * (cl.band[1] - cl.band[0]) : Y0 + 10 + Math.random() * (Y1 - Y0 - 80); }
    if (cl.wet) precip(ctx, cl, tick);
    ctx.globalAlpha = 0.2; ctx.drawImage(cl.s, Math.round(cl.x + 22), Math.round(cl.y + 46));
    ctx.globalAlpha = cl.peaks ? 0.38 : cl.wet ? 0.66 : 0.58; ctx.drawImage(cl.c, Math.round(cl.x), Math.round(cl.y));
    ctx.globalAlpha = 1;
  }
}
function makeFlock(r) {
  const fromLeft = r() < 0.5; const n = 3 + Math.floor(r() * 4);
  return { x: fromLeft ? X0 - 20 : X1 + 20, y: 30 + r() * (H - 60), vx: (fromLeft ? 1 : -1) * (0.9 + r() * 0.5), vy: (r() - 0.5) * 0.3, birds: Array.from({ length: n }, (_, i) => ({ dx: -i * 5 * (fromLeft ? 1 : -1) + (r() - 0.5) * 3, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3 + (r() - 0.5) * 2, ph: r() * 4 })) };
}
function drawBirds(ctx, flocks, tick, r) {
  for (let f = 0; f < flocks.length; f++) {
    const fl = flocks[f];
    fl.x += fl.vx; fl.y += fl.vy + Math.sin(tick / 9 + f) * 0.15;
    if (fl.x < X0 - 60 || fl.x > X1 + 60) { flocks[f] = makeFlock(r); continue; }
    for (const b of fl.birds) {
      const x = Math.round(fl.x + b.dx); const y = Math.round(fl.y + b.dy); const up = Math.floor(tick / 2 + b.ph) % 2 === 0;
      px(ctx, x, y + 4, 'rgba(10,12,8,.25)');
      ctx.fillStyle = '#141311';
      ctx.fillRect(x, y, 1, 1);
      if (up) { ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1); }
      else { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x - 2, y + 1, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }
    }
  }
}

// Paint the whole map for one season: the still picture plus the layers the gusts redraw.
// Every step gets its own random stream so the layout is the same whatever the season. It's a
// generator so the next season can be painted a step at a time while the game is quiet.
function* seasonSteps(name) {
  const FW = X1 - X0; const FH = Y1 - Y0;
  const step = (k) => { padRand = rng(4321 + k * 97); return rng(1234 + k * 7919); };
  geo(); snowGrid(); yield;
  const base = document.createElement('canvas'); base.width = FW; base.height = FH;
  const b = base.getContext('2d'); b.translate(PADX, PADY);
  SMOKE.length = 0; MILLS.length = 0; BANNERS.length = 0; BOG_MIST.length = 0; BLD.length = 0;
  FARMS.length = 0; HILL_SPOTS.length = 0;
  let rand = step(1);
  G.forEach((g) => { if (!ISLANDS[g.id] && g.place.name !== 'Kaer Morhen') planFarms(g, rand, g.place.suit === 'rabbit' ? 5 : g.place.suit === 'fox' ? 3 : 1); });
  ground(b, step(2)); yield;
  waters(b, step(3)); yield;
  bogs(b, step(4)); yield;
  paths(b);
  rand = step(5); G.forEach((g) => settlementGround(b, g, rand));
  river(b); bridges(b);
  rand = step(6); G.forEach((g) => suburbs(b, g, rand));
  rand = step(7); G.forEach((g) => settlement(b, g, rand)); yield;
  const hills = document.createElement('canvas'); hills.width = FW * HI; hills.height = FH * HI;
  const hctx = hills.getContext('2d'); hctx.translate(PADX * HI, PADY * HI);
  drawFarms(hctx); // fields at double detail, under the buildings
  bridgePieces(hctx);
  drawBuildings(hctx);
  mountains(hctx, step(8)); yield;
  const spots = treeSpots(step(9));
  const treeLayer = (f) => {
    const tc = document.createElement('canvas'); tc.width = FW * HI; tc.height = FH * HI;
    const g = tc.getContext('2d'); g.translate(PADX * HI, PADY * HI); drawTrees(g, spots, f);
    return tc;
  };
  const still = document.createElement('canvas'); still.width = FW * HI; still.height = FH * HI;
  const sg = still.getContext('2d'); sg.imageSmoothingEnabled = false;
  sg.drawImage(base, 0, 0, FW * HI, FH * HI); sg.drawImage(hills, 0, 0); sg.drawImage(treeLayer(null), 0, 0, FW * HI, FH * HI); yield;
  const sway = [];
  for (let f = 0; f < 4; f++) { sway.push(treeLayer(f)); if (f % 2) yield; }
  return { name, sea: SEA, still, base, hills, sway, spots, clouds: makeClouds(SEA), mills: MILLS.slice(), smoke: SMOKE.slice(), banners: BANNERS.slice(), mistSpots: BOG_MIST.slice() };
}
// Seasons being painted (at most one at a time, in the background) and ones that are ready.
const JOBS = {};
function runJob(name, all) {
  for (const k of Object.keys(JOBS)) if (k !== name && !JOBS[k].set) delete JOBS[k]; // only one painting at a time
  const j = (JOBS[name] ||= { it: null, set: null });
  if (!j.it && !j.set) j.it = seasonSteps(name);
  const keep = SEA; const keepSnow = SNOWG;
  while (!j.set) {
    SEA = SEASONS[name]; SNOWG = j.snow || SNOWG;
    const r = j.it.next();
    j.snow = SNOWG;
    if (r.done) j.set = r.value;
    if (!all) break;
  }
  SEA = keep; SNOWG = keepSnow;
  return j.set;
}

let CTRL = null; // the map that's mounted now
/** The season the map shows (or is fading to). */
export function getWitcherSeason() { return CTRL ? CTRL.target : null; }
/** Change the map's season: fade over ms (0 for straight away). Resolves once the change is done. */
export function setWitcherSeason(name, ms = 0) {
  if (!CTRL || !SEASONS[name] || CTRL.target === name) return Promise.resolve();
  return CTRL.change(name, ms);
}

// ---------------- Wind in the trees ----------------
// Every tree sways gently on its own (rest, lean, rest, lean the other way) at its own pace, and the wind
// blows over that: a soft field of gusts drifting across the map, its direction and strength wandering
// over the minutes. Where it blows hard the trees bend downwind together; each tree gives way at its
// own point, so a gust has a ragged edge and never a shape.
function windState(sec) {
  const ang = 0.35 * Math.sin(sec / 47) + 0.25 * Math.sin(sec / 19 + 1.3) + (Math.sin(sec / 131) > 0.55 ? Math.PI : 0);
  const speed = 5 + 4 * (0.5 + 0.5 * Math.sin(sec / 23 + 0.7)); // art pixels a second
  const gust = 0.45 + 0.35 * Math.sin(sec / 31) + 0.2 * Math.sin(sec / 11 + 2);
  return { ang, speed, gust };
}
const IDLE_N = 24; // at rest, one tree in this many sways (Matthew, Dec 2026: was 8)
const IDLE_STEP = [0, 1, 0, 3]; // the active tree's sway, as LEAN steps: rest, lean, rest, lean the other way
function treeStep(x, y, tick, ws, off) {
  const h = hash(x, y, 71);
  const gx = x - off[0]; const gy = y - off[1];
  const f = 0.65 * vnoise(gx / 45, gy / 30, 5) + 0.35 * vnoise(gx / 15, gy / 11, 9);
  const strong = f * (0.6 + ws.gust * 0.7) - (0.42 + h * 0.3);
  const down = Math.cos(ws.ang) >= 0 ? 1 : 3;
  if (strong > 0) return (tick + ((h * 7) | 0)) % (strong > 0.12 ? 5 : 3) === 0 ? 0 : down;
  // at rest: in each little cluster one tree in about twenty-four sways for a few seconds, then another takes over
  const cx = (x / 12) | 0; const cy = (y / 10) | 0;
  const ph = (hash(cx, cy, 77) * 16) | 0; const win = Math.floor((tick + ph) / 16);
  if (((h * IDLE_N) | 0) !== ((hash(cx, cy, 300 + win) * IDLE_N) | 0)) return 0;
  return IDLE_STEP[(Math.floor((tick + ph) / 2)) % IDLE_STEP.length];
}

/** Draw the Witcher map into a canvas covering the whole map, and keep it moving. */
export function mountWitcherMap(canvas, season = 'summer') {
  const FW = X1 - X0; const FH = Y1 - Y0; // the whole drawn area, in art pixels
  canvas.width = FW * HI; canvas.height = FH * HI;
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
  if (!SEASONS[season]) season = 'summer';
  let alive = true;
  const get = (name) => runJob(name, true);
  let cur = get(season); let prev = null; let fade = null;
  const use = (set) => { SEA = set.sea; SNOWG = JOBS[set.name] && JOBS[set.name].snow; };
  use(cur);
  // Keep just the season showing and the one after it.
  const tidy = () => { const nx = SEASON_NAMES[(SEASON_NAMES.indexOf(cur.name) + 1) % 4]; for (const k of Object.keys(JOBS)) if (k !== cur.name && k !== nx) delete JOBS[k]; };
  // Paint the next season a step at a time, while nothing else is going on.
  let pumpT = null;
  const idle = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 4000 }) : (fn) => setTimeout(fn, 200);
  const prepNext = (delay) => {
    clearTimeout(pumpT);
    const nx = SEASON_NAMES[(SEASON_NAMES.indexOf(cur.name) + 1) % 4];
    const pump = () => { if (!alive || fade || CTRL?.target !== cur.name) return; if (!runJob(nx, false)) idle(pump); else use(cur); };
    pumpT = setTimeout(() => idle(pump), delay);
  };
  const r = rng(99);
  let flocks = Array.from({ length: cur.sea.birds }, () => makeFlock(r));
  let tick = 0; let swayTick = 0; let swayFor = -1; let swaySet = null; let paths = [null, null, null, null];
  let windClock = 0; const windOff = [0, 0];
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The still picture plus the leaning trees is composed once per pose update (about four times a second)
  // into one canvas, so each frame is a single draw instead of several clipped full-map draws.
  const comp = document.createElement('canvas'); const cctx = comp.getContext('2d'); let compFor = -1; let compSet = null;
  const frame = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!fade && cur.spots) {
      if (compFor !== swayTick || compSet !== cur) {
        compFor = swayTick; compSet = cur;
        if (comp.width !== cur.still.width || comp.height !== cur.still.height) { comp.width = cur.still.width; comp.height = cur.still.height; }
        if (!cur.bh) { // the ground and hills without trees, for cutting leaning trees out of
          const c = document.createElement('canvas'); c.width = cur.still.width; c.height = cur.still.height;
          const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cur.base, 0, 0, FW * HI, FH * HI); g.drawImage(cur.hills, 0, 0); cur.bh = c;
        }
        frameLean(cctx);
      }
      ctx.drawImage(comp, 0, 0);
    } else ctx.drawImage(cur.still, 0, 0);
    finishFrame();
  };
  const frameLean = (ctx) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cur.still, 0, 0);
    {
      // Each leaning tree is cut out of the sway layer that has it in the pose it wants now
      // (layer f draws a tree at step (f + its offset) % 4, see drawTrees).
      if (swayFor !== swayTick || swaySet !== cur) {
        swayFor = swayTick; swaySet = cur;
        const ws = windState(windClock); paths = [null, null, null, null]; const any = [0, 0, 0, 0];
        const owns = (cur.owns ||= Int8Array.from(cur.spots, ([x, y, k]) => (Math.floor(x / 5) + (isConifer(x, y, k) ? 1 : 0)) % 4));
        for (let i = 0; i < cur.spots.length; i++) {
          const [x, y] = cur.spots[i];
          const want = treeStep(x, y, swayTick, ws, windOff); if (!want) continue;
          const own = owns[i];
          const f = (((want - own) % 4) + 4) % 4;
          (paths[f] ||= new Path2D()).rect((x - 7 + PADX) * HI, (y - 15 + PADY) * HI, 15 * HI, 18 * HI); any[f]++;
        }
      }
      for (let f = 0; f < 4; f++) {
        if (!paths[f]) continue;
        ctx.save(); ctx.clip(paths[f]);
        ctx.drawImage(cur.bh, 0, 0); ctx.drawImage(cur.sway[f], 0, 0, FW * HI, FH * HI); ctx.restore();
      }
    }
  };
  const finishFrame = () => {
    if (fade && prev) {
      const k = Math.min(1, (performance.now() - fade.t0) / fade.ms);
      ctx.globalAlpha = 1 - k; ctx.drawImage(prev.still, 0, 0); ctx.globalAlpha = 1;
      if (k >= 1) { fade.done(); fade = null; prev = null; tidy(); prepNext(4000); }
    }
    ctx.setTransform(HI, 0, 0, HI, PADX * HI, PADY * HI);
    water(ctx, tick, r); mist(ctx, tick, cur.mistSpots, cur.sea.mist); smoke(ctx, tick, cur.smoke); windmills(ctx, tick, cur.mills); banners(ctx, tick, cur.banners); drawBirds(ctx, flocks, tick, r); drawClouds(ctx, cur.clouds, tick);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  CTRL = {
    target: cur.name,
    change(name, ms) {
      CTRL.target = name;
      return new Promise((resolve) => {
        const run = () => {
          if (CTRL.target !== name) { resolve(); return; } // changed again before we started: don't paint this one
          const set = get(name);
          if (CTRL.target !== name) { resolve(); return; } // changed again meanwhile
          prev = ms > 0 && !reduce ? cur : null; cur = set; use(cur);
          flocks = Array.from({ length: cur.sea.birds }, () => makeFlock(r));
          if (prev) fade = { t0: performance.now(), ms, done: resolve };
          else { tidy(); prepNext(4000); resolve(); }
          frame();
        };
        setTimeout(run, 30); // let the page paint the banner before the heavy painting starts
      });
    },
  };
  frame();
  prepNext(6000);
  if (reduce) return () => { alive = false; CTRL = null; };
  const timer = setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    tick++;
    // the wind moves on every tick; the trees take a new pose every other tick (about four times a second)
    windClock += 0.13; const ws = windState(windClock);
    windOff[0] += Math.cos(ws.ang) * ws.speed * 0.13; windOff[1] += Math.sin(ws.ang) * ws.speed * 0.6 * 0.13;
    if (tick % 2 === 0) swayTick++;
    void now;
    frame();
  }, 130);
  // A fade runs smoother than the 130 ms tick: step it every animation frame while it lasts.
  const smooth = () => { if (!alive) return; if (fade) frame(); requestAnimationFrame(smooth); };
  requestAnimationFrame(smooth);
  return () => { alive = false; clearInterval(timer); CTRL = null; };
}

/** The winding road between two adjacent clearings on the Witcher map, from a to b, in map units. */
export function witcherPathBetween(a, b) {
  const k = PATHS.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (k < 0) return null;
  const pts = wander(CP(PATHS[k][0]), CP(PATHS[k][1]), 55, 100 + k);
  return PATHS[k][0] === a ? pts : pts.reverse();
}
