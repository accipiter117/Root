// The world map painter. Everything is drawn into one pixel buffer at two device pixels per art
// pixel (mountains use the extra detail), then copied to a canvas once. Cosmetic only, with its
// own random streams, so the same season always paints the same picture.
import { W, H, SEA_RLE, LAKE_RLE, RIVERS } from './geo-data.js';
import { REGION_NAMES, REGION_RLE } from './regions-data.js';
import { PLACES, RANGES, HILLS, FORESTS, MARSHES, DESERT, LANDUSE, WHIRLPOOL, WATER_EDITS, RIVER_EXTRA, BRIDGES_EXTRA } from './world-data.js';
import * as SB from './sprites/buildings.js';
import * as SM from './sprites/mountains.js';
import * as ST3 from './sprites/trees.js';
import * as STO from './sprites/trees-old.js';
import { TREES_3D } from './treepref.js';
export { TREES_3D };
const ST = TREES_3D ? ST3 : STO;
import * as SW from './sprites/water.js';
import * as SN from './sprites/novigrad.js';
import * as SL from './sprites/landmarks.js';

export { W, H };
export const D = 2; // device pixels per art pixel
export const FW = W * D; export const FH = H * D;

// ---------------- Small tools ----------------
export function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(ix, iy, s) { let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const ix = Math.floor(x); const iy = Math.floor(y); const fx = x - ix; const fy = y - iy; const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy); const a = hash(ix, iy, s); const b = hash(ix + 1, iy, s); const c = hash(ix, iy + 1, s); const d = hash(ix + 1, iy + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s = 0, f0 = 1 / 18) { let t = 0; let amp = 0.5; let f = f0; for (let o = 0; o < 4; o++) { t += amp * (vnoise(x * f, y * f, s + o * 17) - 0.5) * 2; amp *= 0.5; f *= 2; } return t; }
const hexCache = new Map();
function C(hex) { // '#rrggbb' to a packed pixel (little-endian ABGR)
  let v = hexCache.get(hex);
  if (v === undefined) { const n = parseInt(hex.slice(1), 16); v = ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0; hexCache.set(hex, v); }
  return v;
}
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
function inPoly(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function decodeRLE(str, w, h) {
  const m = new Uint8Array(w * h); const rows = str.split(';');
  for (let y = 0; y < h && y < rows.length; y++) { if (!rows[y]) continue; const a = rows[y].split(',').map(Number); for (let i = 0; i < a.length; i += 2) m.fill(1, y * w + a[i], y * w + a[i] + a[i + 1]); }
  return m;
}

// ---------------- The fixed geography (decoded once) ----------------
export const SEA = decodeRLE(SEA_RLE, W, H);
for (let y = 806; y < 824; y++) for (let x = 236; x < 282; x++) SEA[y * W + x] = 1; // stray letters of a sea label on the reference
export const LAKE = decodeRLE(LAKE_RLE, W, H);
for (const { sea, e: [cx, cy, rx, ry] } of WATER_EDITS) { // the hand-made Pontar mouth (world-data.js)
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) { SEA[y * W + x] = sea ? 1 : 0; LAKE[y * W + x] = 0; }
}
const RW = W >> 1; const RH = H >> 1;
export const REGION = (() => {
  const m = new Uint8Array(RW * RH).fill(255); const rows = REGION_RLE.split(';');
  for (let y = 0; y < RH && y < rows.length; y++) { let x = 0; for (const run of rows[y].split(',')) { const [id, n] = run.split('x').map(Number); m.fill(id, y * RW + x, y * RW + x + n); x += n; } }
  return m;
})();
export const regionAt = (x, y) => { const i = (Math.min(RH - 1, y >> 1)) * RW + Math.min(RW - 1, x >> 1); return REGION_NAMES[REGION[i]] || ''; };
export const RIVER_PTS = (() => {
  const a = RIVERS.split(',').map(Number); const out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2] / 10]);
  for (const { w, pts } of RIVER_EXTRA) for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1]; const [x1, y1] = pts[k]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let t = 0; t < n; t++) out.push([Math.round(x0 + ((x1 - x0) * t) / n), Math.round(y0 + ((y1 - y0) * t) / n), w]); }
  return out;
})();
const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const isSea = (x, y) => { x |= 0; y |= 0; return !inMap(x, y) || SEA[idx(x, y)] === 1; };
// Distance from the shore: for the sea (how far out) and for the land (how far in), up to 24.
const SEADIST = new Uint8Array(W * H); const LANDDIST = new Uint8Array(W * H);
(() => {
  const bfs = (target, out) => {
    out.fill(255); const q = new Int32Array(W * H); let qh = 0; let qt = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = idx(x, y); if (SEA[i] !== target) continue;
      if ((x > 0 && SEA[i - 1] !== target) || (x < W - 1 && SEA[i + 1] !== target) || (y > 0 && SEA[i - W] !== target) || (y < H - 1 && SEA[i + W] !== target)) { out[i] = 1; q[qt++] = i; }
    }
    while (qh < qt) { const i = q[qh++]; const d = out[i]; if (d >= 24) continue; const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= W * H || SEA[j] !== target || out[j] <= d + 1) continue; out[j] = d + 1; q[qt++] = j; } }
  };
  bfs(1, SEADIST); bfs(0, LANDDIST);
})();
export const seaDist = (x, y) => (inMap(x, y) ? SEADIST[idx(x, y)] : 255);
// Rivers as a mask (with a bank) so trees, roads and buildings keep off them.
const RIVER = new Uint8Array(W * H);
for (const [x, y, w] of RIVER_PTS) { const r = Math.max(1, Math.round(riverR(w) + 1.5)); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r && inMap(x + dx, y + dy)) RIVER[idx(x + dx, y + dy)] = 1; }
function riverR(w) { return Math.max(0.55, Math.min(3.2, w * 0.62)); }
// Mountains: which range covers each pixel (0 = none).
const MTN = new Uint8Array(W * H);
RANGES.forEach((r, k) => {
  let x0 = W; let y0 = H; let x1 = 0; let y1 = 0;
  for (const [x, y] of r.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let y = Math.max(0, y0); y < Math.min(H, y1 + 1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1 + 1); x++) if (!SEA[idx(x, y)] && inPoly(r.pts, x + 0.5, y + 0.5)) MTN[idx(x, y)] = k + 1;
});
const MTNDIST = new Uint8Array(W * H).fill(60);
(() => { // rough distance to the nearest mountain, for conifers and snow
  const q = []; for (let i = 0; i < W * H; i++) if (MTN[i]) { MTNDIST[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h]; const d = MTNDIST[i]; if (d >= 59) continue; const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= W * H || MTNDIST[j] <= d + 1) continue; MTNDIST[j] = d + 1; q.push(j); } }
})();
export const mtnDist = (x, y) => (inMap(x, y) ? MTNDIST[idx(x | 0, y | 0)] : 60);
const ellipse = (e, x, y) => ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2;
const DESERT_BOX = (() => { let x0 = W; let y0 = H; for (const [x, y] of DESERT) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); } return [x0, y0]; })();
function desertAt(x, y) { if (x < DESERT_BOX[0] - 30 || y < DESERT_BOX[1] - 30) return 0; if (inPoly(DESERT, x, y)) return 1; let best = 0; for (let k = 1; k <= 24; k += 4) { if (inPoly(DESERT, x + k, y) || inPoly(DESERT, x, y + k)) { best = 1 - k / 26; break; } } return best; }

// Settlement footprints (so trees and roads keep clear) and their size in art pixels.
const SIZE = { capital: 15, city: 11, town: 8, village: 6, hamlet: 4, castle: 9, fort: 5, tower: 5, temple: 7, ruin: 7, prison: 9, witcher: 10, palace: 13, villa: 7, dwarf: 7, dwarftown: 9, elf: 9, elfcity: 10, elftower: 5, aretuza: 6, skcastle: 8, longhouse: 5, landmark: 4 };
export const placeSize = (p) => SIZE[p.k] || 5;
const CLEAR = new Uint8Array(W * H);
for (const p of PLACES) { const r = placeSize(p) + 2; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r && inMap(p.x + dx, p.y + dy)) CLEAR[idx(p.x + dx, p.y + dy)] = 1; }

// ---------------- Seasons ----------------
export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'];
const SEASONS = {
  spring: { id: 'spring', grass: ['#58693e', '#506238', '#5f7243', '#485a35'], leaves: ['#466c31', '#4f7535', '#41652d', '#547a39'], blossom: 0.04, snowLine: 150, snowK: 0.55, dry: ['#7e7a4a', '#76723f'] },
  summer: { id: 'summer', grass: ['#5b6941', '#53613b', '#626f46', '#4d5a37'], leaves: ['#3a5a32', '#3a5a32', '#355330', '#41632f'], autumnal: 0.12, snowLine: 40, snowK: 0.35, dry: ['#8a8350', '#807a47'] },
  autumn: { id: 'autumn', grass: ['#646440', '#5a5a39', '#6c6b45', '#525233'], leaves: ['#b5822a', '#a0521f', '#8a2e1c', '#6e4a24', '#c79a2e', '#93611f'], snowLine: 110, snowK: 0.45, dry: ['#8e7f4c', '#857645'] },
  winter: { id: 'winter', grass: ['#5c6052', '#53574a', '#63675a', '#4b4f43'], leaves: null, snowLine: 700, snowK: 0.9, dry: ['#80785c', '#786f55'] },
};
let SEAS = SEASONS.summer;
// How much snow lies at a point (0 to 1): the far north always, more by mountains, everywhere in winter.
function snowAt(x, y) {
  const md = mtnDist(x, y); const n = fbm(x, y, 41, 1 / 26) * 0.35;
  const north = (SEAS.snowLine - y) / 120; // above the snow line: snowy
  let s = north + n + (md < 14 ? (14 - md) / 20 : 0) * SEAS.snowK;
  if (SEAS.id === 'winter') s = Math.max(s, 0.55 + n - Math.max(0, y - 900) / 500);
  if (desertAt(x, y) > 0.3) s -= 1;
  return Math.max(0, Math.min(1, s));
}

// ---------------- The pixel buffer ----------------
let BUF = null;
function blend(i, c, a) {
  const d = BUF[i];
  const r = (d & 255) * (1 - a) + (c & 255) * a; const g = ((d >> 8) & 255) * (1 - a) + ((c >> 8) & 255) * a; const b = ((d >> 16) & 255) * (1 - a) + ((c >> 16) & 255) * a;
  BUF[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
// While the scenery sprites go down, every draw is also recorded (REC), so a patch of the map can be
// redrawn later from the bare ground with the trees in another pose of their sway.
let REC = null;
function dpx(x, y, c, a = 1) { if (REC) REC.push({ r: [Math.round(x), Math.round(y), 1, 1, C(c), a] }); x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= FW || y >= FH) return; if (a >= 1) BUF[y * FW + x] = C(c); else blend(y * FW + x, C(c), a); }
function drect(x, y, w, h, c, a = 1) { x = Math.round(x); y = Math.round(y); const v = C(c); if (REC) REC.push({ r: [x, y, w, h, v, a] }); for (let j = Math.max(0, y); j < Math.min(FH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(FW, x + w); i++) { if (a >= 1) BUF[j * FW + i] = v; else blend(j * FW + i, v, a); } }
// Art-pixel drawing (each art pixel is a D x D block).
const px = (x, y, c, a) => drect(Math.round(x) * D, Math.round(y) * D, D, D, c, a);
const rect = (x, y, w, h, c, a) => drect(Math.round(x) * D, Math.round(y) * D, w * D, h * D, c, a);
function disc(x, y, r, c) { const ri = Math.ceil(r); for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r + 0.3) px(x + dx, y + dy, c); }

// ---------------- Ground ----------------
const SAND = ['#cdbb8c', '#c3b07f', '#d6c697', '#b9a676'];
const ROCKY = ['#77746a', '#6c695f', '#817d72'];
function* ground() {
  const grass = SEAS.grass.map(C); const dry = SEAS.dry.map(C);
  const sand = SAND.map(C); const rocky = ROCKY.map(C);
  const deep = [C('#183a48'), C('#1b3f4e'), C('#1a3c4a')]; const mid = [C('#22505c'), C('#245460')]; const shallow = [C('#2f6a72'), C('#33707a')];
  const snowC = [C('#e4e9ec'), C('#d4dbe0'), C('#c6ced4')];
  const marsh = [C('#4a5434'), C('#434d30'), C('#55593a')];
  const lakeC = [C('#2c6273'), C('#2a5d6e')]; const iceC = [C('#c9dbe3'), C('#b8ccd6'), C('#dbe7ec')];
  for (let y = 0; y < H; y++) { if (y % 8 === 7) yield 'ground'; /* small slices: painting runs alongside the game */ for (let x = 0; x < W; x++) {
    const i = idx(x, y); let c;
    const h = hash(x, y, 7);
    if (SEA[i]) {
      const d = SEADIST[i];
      if (d <= 1) c = h < 0.5 ? C('#4a8a8e') : C('#3f7f85');
      else if (d <= 4) c = shallow[h < 0.5 ? 0 : 1];
      else if (d <= 12) c = mid[h < 0.5 ? 0 : 1];
      else c = deep[Math.floor(h * 3)];
      if (d > 4 && fbm(x, y, 9, 1 / 40) > 0.25 && h < 0.3) c = mid[0];
      // in winter the Gulf of Praxeda and the far north freeze along the shore
      if (SEAS.id === 'winter' && y < 420 && d <= 3 + Math.round(fbm(x, y, 12) * 3) && h > 0.1) c = iceC[Math.floor(h * 3)];
      BUF_ART(x, y, c); continue;
    }
    if (LAKE[i]) {
      c = lakeC[h < 0.5 ? 0 : 1];
      if (SEAS.id === 'winter' && y < 760) c = iceC[Math.floor(h * 3)];
      BUF_ART(x, y, c); continue;
    }
    const n = fbm(x, y, 3);
    let gi = Math.floor((n * 0.5 + 0.5) * 4 + (h - 0.5) * 1.2); gi = Math.max(0, Math.min(3, gi));
    c = grass[gi];
    const reg = regionAt(x, y);
    if (reg === 'Kovir' || reg === 'Hengfors' || y < 120) { if (fbm(x, y, 21) > 0.05 && h < 0.6) c = rocky[Math.floor(h * 3)]; }
    if (y > 880 && reg === 'South' && fbm(x, y, 23, 1 / 30) > -0.05) c = dry[h < 0.5 ? 0 : 1];
    if (MTN[i]) { const rk = RANGES[MTN[i] - 1].look; const pal = rk === 'fiery' ? ['#4a3a32', '#55443a', '#3e302a'] : rk === 'dragon' ? ['#5a5662', '#4e4a56', '#64606a'] : ['#6a675f', '#5e5b54', '#757168']; c = C(pal[Math.floor(h * 3)]); }
    const de = desertAt(x, y);
    if (de > 0 && h < de * 1.1) { const dune = Math.sin(x * 0.35 + y * 0.12 + fbm(x, y, 44, 1 / 30) * 4); c = dune > 0.75 ? C('#e2d4a6') : dune < -0.8 ? C('#b09c6c') : sand[Math.floor(hash(x, y, 8) * 4)]; if (hash(x, y, 45) < 0.004) c = C('#6a6a3a'); }
    if (LANDDIST[i] <= 1 && reg !== 'Kovir' && y > 140 && fbm(x, y, 5) > -0.2) c = sand[Math.floor(h * 3)]; // a strip of beach
    for (const m of MARSHES) if (ellipse(m, x, y) < 1 + fbm(x, y, 31) * 0.5) { c = marsh[Math.floor(h * 3)]; if (h < 0.18) c = lakeC[0]; }
    const s = snowAt(x, y);
    if (s > 0.25 && hash(x, y, 16) < s * 1.1) c = snowC[Math.floor(hash(x, y, 17) * 3)];
    BUF_ART(x, y, c);
  } }
}
function BUF_ART(x, y, c) { const b = y * D * FW + x * D; BUF[b] = c; BUF[b + 1] = c; BUF[b + FW] = c; BUF[b + FW + 1] = c; }

// Fields, orchards, flowers, vines and horse plains.
function landUse(rand) {
  const fieldCols = SEAS.id === 'winter' ? [['#6a6052', '#5a5246']] : SEAS.id === 'autumn' ? [['#9a8448', '#7e6c3a'], ['#6b5a3a', '#57482e']] : SEAS.id === 'spring' ? [['#6f8540', '#5e7236'], ['#6b5a3a', '#57482e']] : [['#a68f42', '#8d7a37'], ['#8a7a3c', '#6e6230'], ['#6b5a3a', '#57482e']];
  for (const [cx, cy, rx, ry, kind] of LANDUSE) {
    const n = Math.round((rx * ry) / (kind === 'grain' ? 60 : 110));
    for (let k = 0; k < n; k++) {
      const a = rand() * Math.PI * 2; const r = Math.sqrt(rand());
      const x = Math.round(cx + Math.cos(a) * r * rx); const y = Math.round(cy + Math.sin(a) * r * ry);
      if (!inMap(x, y) || SEA[idx(x, y)] || LAKE[idx(x, y)] || RIVER[idx(x, y)] || MTN[idx(x, y)] || CLEAR[idx(x, y)]) continue;
      if (snowAt(x, y) > 0.5) continue;
      if (kind === 'grain' || kind === 'farms') {
        const w = 6 + Math.floor(rand() * (kind === 'grain' ? 9 : 5)); const h = 4 + Math.floor(rand() * 3); const col = fieldCols[Math.floor(rand() * fieldCols.length)];
        let ok = true; for (let j = 0; j < h && ok; j++) for (let i2 = 0; i2 < w; i2++) { const xx = x + i2; const yy = y + j; if (!inMap(xx, yy) || SEA[idx(xx, yy)] || RIVER[idx(xx, yy)] || MTN[idx(xx, yy)]) { ok = false; break; } }
        if (!ok) continue;
        for (let j = 0; j < h; j++) rect(x, y + j, w, 1, col[j % 2]);
        if (rand() < 0.5) for (let i2 = 0; i2 <= w; i2 += 2) px(x + i2, y + h, '#4a3a28');
      } else if (kind === 'orchard') {
        if (SEAS.id === 'winter') { px(x, y, '#4a3b2d'); continue; }
        px(x, y, SEAS.id === 'spring' && rand() < 0.5 ? '#d9b6c4' : '#3f6630'); px(x, y + 1, '#3a2a1a');
        if (SEAS.id === 'autumn' && rand() < 0.4) px(x + 1, y, '#b8402a');
      } else if (kind === 'flowers') {
        if (SEAS.id === 'winter') continue;
        px(x, y, ['#d8c24a', '#c75a7a', '#e8e4d8', '#8a6ad0', '#e09a3a'][Math.floor(rand() * 5)]);
      } else if (kind === 'vines') {
        const w = 6 + Math.floor(rand() * 5);
        for (let j = 0; j < 4; j += 2) for (let i2 = 0; i2 < w; i2++) if (inMap(x + i2, y + j) && !SEA[idx(x + i2, y + j)]) px(x + i2, y + j, SEAS.id === 'winter' ? '#5a4a3a' : SEAS.id === 'autumn' ? (i2 % 3 ? '#8a3a2a' : '#5a6a2a') : (i2 % 3 ? '#4a6a2a' : '#3a5422'));
      } else if (kind === 'plains') {
        px(x, y, SEAS.id === 'winter' ? '#8a8a7a' : '#8c8a52'); if (rand() < 0.04) { px(x, y - 1, '#5a3e26'); px(x + 1, y - 1, '#5a3e26'); } // grazing horses
      }
    }
  }
}

// Kingdom borders: a faint dotted line where one realm meets another (the rivers already mark most).
function borders() {
  for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) {
    const i = idx(x, y); if (SEA[i] || LAKE[i] || RIVER[i]) continue;
    const a = regionAt(x, y); const b = regionAt(x + 2, y); const c = regionAt(x, y + 2);
    if ((b !== a && !SEA[i + 2] && !RIVER[i + 2]) || (c !== a && !SEA[i + 2 * W] && !RIVER[i + 2 * W])) {
      if ((x + y) % 3 === 0) px(x, y, '#2a2018', 0.55);
    }
  }
}

// ---------------- Rivers ----------------
function rivers() {
  for (const [x, y, w] of RIVER_PTS) { const r = riverR(w); drawWaterDisc(x, y, r + 0.7, '#3d4a34'); }
  const winter = SEAS.id === 'winter';
  for (const [x, y, w] of RIVER_PTS) { const r = riverR(w); drawWaterDisc(x, y, r, winter && y < 700 ? '#a9c2ce' : r > 1.6 ? '#2f6676' : '#33707f'); }
}
function drawWaterDisc(x, y, r, c) { // in device pixels for smooth thin rivers
  const cx = x * D + 1; const cy = y * D + 1; const R = r * D; const ri = Math.ceil(R);
  const v = C(c);
  for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= R * R) { const X = cx + dx; const Y = cy + dy; if (X >= 0 && Y >= 0 && X < FW && Y < FH) BUF[Y * FW + X] = v; }
}

// ---------------- Roads ----------------
const TOWNISH = new Set(['capital', 'city', 'town', 'village', 'castle', 'fort', 'temple', 'prison', 'palace', 'villa', 'dwarftown', 'hamlet', 'skcastle', 'longhouse', 'tower', 'elfcity']);
export const ROADS = [];
function planRoads() {
  ROADS.length = 0;
  const ps = PLACES.filter((p) => TOWNISH.has(p.k) && !(p.x < 460 && p.y > 700));
  const seen = new Set();
  for (const p of ps) {
    const near = ps.filter((q) => q !== p).map((q) => [q, Math.hypot(q.x - p.x, q.y - p.y)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    near.forEach(([q, d], k) => {
      if (d > (k === 0 ? 95 : 70)) return;
      const key = [p.n, q.n].sort().join('|'); if (seen.has(key)) return;
      let wet = 0; let rock = 0; const n = Math.ceil(d);
      for (let t = 0; t <= n; t++) { const x = Math.round(p.x + ((q.x - p.x) * t) / n); const y = Math.round(p.y + ((q.y - p.y) * t) / n); if (!inMap(x, y)) continue; if (SEA[idx(x, y)] || LAKE[idx(x, y)]) wet++; if (MTN[idx(x, y)]) rock++; }
      if (wet > 1 || rock > n * 0.35) return;
      seen.add(key); ROADS.push(wanderLine(p, q, 1000 + ROADS.length));
    });
  }
}
function wanderLine(a, b, seed) {
  const r = rng(seed); const pts = [[a.x, a.y], [b.x, b.y]];
  for (let pass = 0; pass < 4; pass++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const len = Math.hypot(x1 - x0, y1 - y0); const off = (r() - 0.5) * len * 0.25; out.push([(x0 + x1) / 2 - ((y1 - y0) / (len || 1)) * off, (y0 + y1) / 2 + ((x1 - x0) / (len || 1)) * off], pts[i]); }
    pts.splice(0, pts.length, ...out);
  }
  const pix = []; let last = null;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let t = 0; t <= n; t++) { const x = Math.round(x0 + ((x1 - x0) * t) / n); const y = Math.round(y0 + ((y1 - y0) * t) / n); if (last && last[0] === x && last[1] === y) continue; last = [x, y]; pix.push(last); } }
  return pix;
}
const ROADMASK = new Uint8Array(W * H);
function roads() {
  ROADMASK.fill(0);
  const dirt = SEAS.id === 'winter' ? '#8a8070' : '#8c7650'; const edge = SEAS.id === 'winter' ? '#6a6255' : '#5e4e34';
  for (const pix of ROADS) for (const [x, y] of pix) { if (!inMap(x, y)) continue; const i = idx(x, y); ROADMASK[i] = 1; if (SEA[i] || LAKE[i]) continue; if (!RIVER[i]) { drect(x * D, y * D + 1, D, 1, edge); drect(x * D, y * D, D, 1, dirt); } }
  for (const pix of ROADS) for (let k = 0; k < pix.length; k++) { // a bridge where a road crosses a river
    const [x, y] = pix[k]; if (!inMap(x, y) || !RIVER[idx(x, y)]) continue;
    const onWater = RIVER_PTS.length && nearRiverCentre(x, y); if (!onWater) continue;
    let e = k; while (e + 1 < pix.length && inMap(pix[e + 1][0], pix[e + 1][1]) && RIVER[idx(pix[e + 1][0], pix[e + 1][1])]) e++;
    const a = pix[Math.max(0, k - 2)]; const b = pix[Math.min(pix.length - 1, e + 2)]; const m = pix[(k + e) >> 1];
    const br = XP(SW, Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 'bridge-wood-h@h' : 'bridge-wood-v@h', snowAt(m[0], m[1]) > 0.35);
    if (br) blit(br, m[0], m[1] + (br.id.includes('-v') ? 2 : 1)); else for (let q = k; q <= e; q++) { rect(pix[q][0], pix[q][1], 1, 1, '#6a4a2a'); px(pix[q][0], pix[q][1] - 1, '#3a2a1a'); }
    k = e;
  }
  for (const [x0, y0, x1, y1] of BRIDGES_EXTRA.filter((b) => !(SMALL_KEEPS && b[0] === 556 && b[1] === 517))) { // (with the smaller castles, the span to the islet the big keep used to hide is left out) // Novigrad's and Oxenfurt's bridges: stone spans laid end to end
    const vert = Math.abs(y1 - y0) > Math.abs(x1 - x0); const sb = XP(SW, vert ? 'bridge-stone-v' : 'bridge-stone-h', snowAt(x0, y0) > 0.35);
    if (sb) { const L = Math.hypot(x1 - x0, y1 - y0); const step = vert ? 6 : 14; const n2 = Math.max(1, Math.round(L / step)); for (let t = 0; t < n2; t++) { const f = (t + 0.5) / n2; blit(sb, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + (vert ? 3 : 1)); } continue; }
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2;
    for (let t = 0; t <= n; t++) { const x = x0 + ((x1 - x0) * t) / n; const y = y0 + ((y1 - y0) * t) / n; if (vert) { rect(x - 1, y, 3, 1, '#7a5a36'); px(x - 1, y, '#4a3420'); px(x + 1, y, '#4a3420'); } else { rect(x, y - 1, 1, 2, '#7a5a36'); px(x, y + 1, '#4a3420'); } }
  }
}
const RIVER_CENTRE = new Uint8Array(W * H); for (const [x, y, w] of RIVER_PTS) { const r = Math.ceil(riverR(w)); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inMap(x + dx, y + dy)) RIVER_CENTRE[idx(x + dx, y + dy)] = 1; }
const nearRiverCentre = (x, y) => RIVER_CENTRE[idx(x, y)] === 1;

// ---------------- Sprites from the Sprite Forge (world/sprites/, made in accipiter117/Atlas) ----------------
// Each piece is drawn at device resolution (one sprite pixel = half an art pixel), standing on its foot:
// the middle of its lowest row that isn't shadow.
const SPRITES = new Map();
const MOD_KEY = new Map([[SB, 'B'], [SM, 'M'], [ST, 'T'], [SW, 'W'], [SN, 'N'], [SL, 'L']]);
// An extra (water, Novigrad, landmarks) in its snowy version where snow lies, if it has one.
const XP = (mod, id, snow) => { const h = id.endsWith('@h') ? '@h' : ''; const base = h ? id.slice(0, -2) : id; return (snow && spriteOf(mod, `${base}-snow${h}`)) || spriteOf(mod, id); };
function parseCol(c) {
  if (!c) return null;
  if (c[0] === '#') return [C(c), 1];
  const v = c.slice(c.indexOf('(') + 1, -1).split(',').map(Number);
  return [(((255 << 24) | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0), v[3] ?? 1];
}
// pose null is the still picture; a number is that frame of the piece's idle (its sway in the wind).
function spriteOf(mod, id, pose = null) {
  const key = `${id}|${pose}`; let s = SPRITES.get(key); if (s) return s;
  if (id.endsWith('@h')) { const b = spriteOf(mod, id.slice(0, -2), pose); if (!b) return null; s = halve(b, id); SPRITES.set(key, s); return s; }
  const full = id.endsWith('@full'); if (full) id = id.slice(0, -5);
  if (!mod.hasSprite(id)) return null;
  if (!full && keepK(id) < 1 && pose === null) { const b = spriteOf(mod, id + '@full', pose); if (!b) return null; s = scaled(b, keepK(id), id); SPRITES.set(key, s); return s; }
  const rows = pose === null ? mod.framePixels(id, 'walk', 0) : mod.framePixels(id, 'idle', pose); const h = rows.length; const w = rows[0].length;
  const col = new Uint32Array(w * h); const alpha = new Float32Array(w * h);
  let foot = 0; let minX = w; let maxX = 0;
  rows.forEach((r, y) => r.forEach((c, x) => { const pc = parseCol(c); if (!pc) return; col[y * w + x] = pc[0]; alpha[y * w + x] = pc[1]; if (pc[1] >= 1) { foot = Math.max(foot, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); } }));
  const d = mod.dims ? mod.dims(id) : { ox: 2, oy: 10 };
  s = { w, h, col, alpha, fx: Math.round((minX + maxX) / 2), fy: foot, ox: d.ox, oy: d.oy, map: mod.unitInfo(id).map || {}, aw: (maxX - minX + 1) / D, ah: foot / D, id, tree: mod === ST, m: MOD_KEY.get(mod) || 'T' };
  SPRITES.set(key, s); return s;
}
// Smaller castles (Dec 2026, adopted by Matthew): castles and palaces drawn smaller, with more houses packed
// round and in front of them, so a capital reads as a castle in a city rather than one huge castle.
// ?bigkeeps shows the old look.
export const SMALL_KEEPS = !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('bigkeeps'));
const KEEP_K = { capital: 0.7, 'capital-red': 0.7, 'capital-north': 0.7, palace: 0.72, city: 0.8, 'city-red': 0.8, 'sk-castle': 0.8, manor: 0.85, prison: 0.8, 'novigrad-keep': 0.62, 'novigrad-cathedral': 0.8, 'novigrad-harbour': 0.85 };
const keepK = (id) => (SMALL_KEEPS ? KEEP_K[id.replace(/-snow$/, '')] || 1 : 1);
// Any piece at scale k (nearest pixel), its live spots moved with it.
function scaled(b, k, id) {
  const w = Math.max(1, Math.round(b.w * k)); const h = Math.max(1, Math.round(b.h * k)); const col = new Uint32Array(w * h); const alpha = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.min(b.w - 1, Math.floor((i + 0.5) / k)); const y = Math.min(b.h - 1, Math.floor((j + 0.5) / k)); const q = y * b.w + x; col[j * w + i] = b.col[q]; alpha[j * w + i] = b.alpha[q]; }
  const sp = (p) => (p ? [p[0] * k, p[1] * k] : p); const m = b.map || {};
  const map = { ...m, flag: sp(m.flag), mill: sp(m.mill), forge: sp(m.forge), glow: sp(m.glow), smoke: (m.smoke || []).map(sp) };
  return { ...b, w, h, col, alpha, fx: Math.round(b.fx * k), fy: Math.round(b.fy * k), ox: b.ox * k, oy: b.oy * k, map, aw: b.aw * k, ah: b.ah * k, id };
}
// A piece at half size (id ending '@h'): small river bridges and jetties, which would dwarf the water.
function halve(b, id) {
  const w = Math.ceil(b.w / 2); const h = Math.ceil(b.h / 2); const col = new Uint32Array(w * h); const alpha = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let best = -1; let ba = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = i * 2 + dx; const y = j * 2 + dy; if (x >= b.w || y >= b.h) continue; const a = b.alpha[y * b.w + x]; if (a > ba) { ba = a; best = y * b.w + x; } }
    if (best >= 0) { col[j * w + i] = b.col[best]; alpha[j * w + i] = ba; }
  }
  return { ...b, w, h, col, alpha, fx: Math.round(b.fx / 2), fy: Math.floor(b.fy / 2), ox: b.ox / 2, oy: b.oy / 2, map: {}, aw: b.aw / 2, ah: b.ah / 2, id };
}
// Draw a sprite with its foot at art pixel (x, y); returns the top-left corner in device pixels.
function blit(s, x, y) {
  const X0 = Math.round(x * D) - s.fx; const Y0 = Math.round(y * D) - s.fy;
  if (REC) REC.push({ s, X: X0, Y: Y0 });
  for (let j = 0; j < s.h; j++) { const Y = Y0 + j; if (Y < 0 || Y >= FH) continue; for (let i = 0; i < s.w; i++) { const k = j * s.w + i; const a = s.alpha[k]; if (!a) continue; const X = X0 + i; if (X < 0 || X >= FW) continue; if (a >= 1) BUF[Y * FW + X] = s.col[k]; else blend(Y * FW + X, s.col[k], a); } }
  return [X0, Y0];
}
// The piece's own spots (flag, smoke, sails, forge) back in art pixels, for the living layer.
function liveBits(s, X0, Y0, flag) {
  const at = ([mx, my]) => [(X0 + s.ox + mx) / D, (Y0 + s.oy + my) / D];
  const m = s.map;
  if (m.flag) { const [fx, fy] = at(m.flag); BANNERS.push([fx, fy, flag]); }
  for (const sp of m.smoke || []) { const [sx, sy] = at(sp); SMOKE.push(m.magic ? [sx, sy, 'magic'] : [sx, sy]); }
  if (m.mill) MILLS.push(at(m.mill));
  if (m.forge) FORGES.push(at(m.forge));
}

// ---------------- Mountains ----------------
const PEAK_H = [22, 28, 34, 42]; // device pixels, the four sizes in the pack
function drawPeak(x, y, hh, look, snowy, rand) {
  const want = hh * D; let k = 0; for (let i = 1; i < PEAK_H.length; i++) if (Math.abs(PEAK_H[i] - want) < Math.abs(PEAK_H[k] - want)) k = i;
  if (rand() < 0.3) k = Math.max(0, Math.min(3, k + (rand() < 0.5 ? -1 : 1)));
  const sn = snowy < 0.12 ? 'bare' : snowy < 0.42 ? 'cap' : 'snow';
  const s = spriteOf(SM, look === 'gorgon' ? `gorgon-${sn}` : `${look}-${k}-${sn}`); if (s) blit(s, x, y);
}
function drawHill(x, y, rand) { const s = spriteOf(SM, `hill-${Math.floor(rand() * 3)}-${SEAS.id}`); if (s) blit(s, x, y); }

// ---------------- Trees ----------------
// The game map's own hand-made pixel trees (witcher/terrain.js tree()), which Matthew prefers: a
// small conifer or a round broadleaf crown, leaning a pixel when the wind takes it. Winter's bare
// broadleaf trees and every dead tree are Sprite Forge pieces. A pixel tree is recorded as one op
// (kind 2) so a tile can be redrawn with it leaning.
const TREE_KINDS = ['conifer', 'broad', 'old', 'birch', 'willow'];
// Paint one pixel tree into a buffer of device pixels (buf, bw x bh, whose top left is device pixel ox, oy).
function pixelTree(buf, bw, bh, ox, oy, x, y, conifer, tint, lean, snow) {
  const put = (ax, ay, w, h, hex, a = 1) => {
    const v = C(hex); const X0 = Math.round(ax) * D - ox; const Y0 = Math.round(ay) * D - oy;
    for (let j = Math.max(0, Y0); j < Math.min(bh, Y0 + h * D); j++) for (let i = Math.max(0, X0); i < Math.min(bw, X0 + w * D); i++) {
      const k = j * bw + i;
      if (a >= 1) buf[k] = v; else { const d = buf[k]; const r = (d & 255) * (1 - a) + (v & 255) * a; const g = ((d >> 8) & 255) * (1 - a) + ((v >> 8) & 255) * a; const b = ((d >> 16) & 255) * (1 - a) + ((v >> 16) & 255) * a; buf[k] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }
    }
  };
  if (conifer) {
    const col = shade('#22402a', tint); const rows = [1, 3, 3, 5, 5, 7, 7];
    put(x + 1, y + 1, 4, 1, '#0e0a06', 0.35); put(x, y, 1, 1, '#3a2a1a');
    rows.forEach((w, k) => { const r = y - rows.length + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const h = Math.ceil(w / 2); put(x0, r, h, 1, snow && k % 2 === 1 ? '#dfe4e8' : shade(col, 0.08)); put(x0 + h, r, w - h, 1, shade(col, -0.1)); });
    return;
  }
  put(x + 1, y + 1, 4, 1, '#0e0a06', 0.35);
  const hh0 = hash(x, y, 32); const kind = hash(x, y, 35);
  let col = SEAS.id === 'summer' ? (kind > 0.93 ? '#7d5a2a' : kind > 0.86 ? '#857636' : SEAS.leaves[Math.floor(hh0 * SEAS.leaves.length)]) : SEAS.leaves[Math.floor(hh0 * SEAS.leaves.length)];
  col = shade(col, tint);
  const bloom = SEAS.blossom && hash(x, y, 33) < SEAS.blossom ? (hash(x, y, 34) < 0.5 ? '#cfa9b6' : '#d9d2b8') : null;
  const rows = [3, 5, 5, 5, 3];
  put(x, y - 1, 1, 2, '#3a2a1a');
  rows.forEach((w, k) => {
    const r = y - rows.length - 1 + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const hh = Math.ceil(w / 2);
    const top = snow && k === 0 ? '#dfe4e8' : bloom && k < 2 ? bloom : shade(col, 0.08);
    put(x0, r, hh, 1, top); put(x0 + hh, r, w - hh, 1, bloom && k === 0 ? shade(bloom, -0.1) : shade(col, -0.1));
  });
}
// Every tree is a Sprite Forge 3D piece (Dec 2026; the hand-made pixel trees are kept in pixelTree() for the
// wind tiles of old saves only). The id follows the kind, the season and a hash of the spot: two broadleaf
// shapes, autumn spread over three shades, and in summer an odd tree already turning gold.
export function treeId(x, y, kind, snow, sn) {
  if (kind === 'dead') return `dead-${snow ? 'snow' : 'green'}`;
  if (kind === 'conifer') return `pine-${hash(x, y, 52) < 0.5 ? 0 : 1}-${snow ? 'snow' : 'green'}`;
  const base = kind === 'old' ? 'old' : kind === 'birch' ? 'birch' : kind === 'willow' ? 'willow' : `broad-${hash(x, y, 51) < 0.6 ? 0 : 1}`;
  let s = sn;
  if (base.startsWith('broad')) {
    if (sn === 'autumn') { const h = hash(x, y, 53); s = h < 0.4 ? 'autumn' : h < 0.7 ? 'autumn-rust' : 'autumn-late'; }
    else if (sn === 'summer' && hash(x, y, 35) > 0.94) s = 'autumn'; // the odd early-turning tree
  }
  return `${base}-${s}`;
}
function drawTree(x, y, kind, snow, tint = 0) {
  // Pixel trees: only winter's bare broadleaf and the dead trees are pieces; 3D: every tree is.
  const piece = TREES_3D || kind === 'dead' || (SEAS.id === 'winter' && kind !== 'conifer');
  const s = piece && spriteOf(ST, treeId(x, y, kind, snow, SEAS.id)); if (s) { blit(s, x, y); return; }
  // (only if the pack is missing a tree: the old hand-made one)
  const con = kind === 'conifer';
  if (REC) REC.push({ t: [x, y, con ? 1 : 0, Math.round(tint * 1000), snow ? 1 : 0] });
  const rec = REC; REC = null; pixelTree(BUF, FW, FH, 0, 0, x, y, con, tint, 0, snow); REC = rec;
}

const WOODINESS = { Kaedwen: 0.34, Temeria: 0.22, Redania: 0.12, Kovir: 0.14, Hengfors: 0.3, Aedirn: 0.24, Lyria: 0.16, 'Dol Blathanna': 0.12, South: 0.12, Cidaris: 0.16, Kerack: 0.22, Verden: 0.26, Brokilon: 0.6, Skellige: 0.4 };
function* treeSpots(rand) {
  const out = []; let row = 0;
  for (let gy = 4; gy < H; gy += 3.4) { if (++row % 16 === 0) yield 'woods'; for (let gx = 2; gx < W; gx += 3.8) {
    const x = Math.round(gx + (rand() - 0.5) * 3); const y = Math.round(gy + (rand() - 0.5) * 2.4);
    if (!inMap(x, y) || !inMap(x, y - 6)) continue;
    const i = idx(x, y);
    if (SEA[i] || LAKE[i] || RIVER[i] || MTN[i] || CLEAR[i] || ROADMASK[i] || SEA[idx(x, y - 5)] || LANDDIST[i] < 2) continue;
    if (desertAt(x, y) > 0.2) continue;
    let dens = WOODINESS[regionAt(x, y)] ?? 0.15; let kind = null;
    for (const f of FORESTS) { const e = ellipse(f, x, y); if (e < 1 + fbm(x, y, 61) * 0.45) { dens = f[4] === 'dead' ? 0.55 : 0.93; kind = f[4]; break; } }
    for (const m of MARSHES) if (ellipse(m, x, y) < 1) dens = Math.min(dens, 0.12);
    for (const l of LANDUSE) if (ellipse(l, x, y) < 0.9 && l[4] !== 'orchard') dens *= 0.3;
    dens += fbm(x, y, 62, 1 / 22) * 0.35;
    if (rand() > dens) continue;
    const md = MTNDIST[i]; const reg = regionAt(x, y);
    const con = kind === 'pine' ? true : reg === 'Skellige' || md < 18 ? hash(x, y, 31) < 0.85 - md * 0.02 : y < 260 ? hash(x, y, 31) < 0.6 : hash(x, y, 31) < 0.12;
    let k = con ? 'conifer' : 'broad';
    if (kind === 'old') k = hash(x, y, 35) < 0.18 ? 'birch' : 'old';
    if (kind === 'dead') k = 'dead';
    if (kind === 'wet') { const hw = hash(x, y, 36); if (hw < 0.25) k = 'dead'; else if (hw < 0.75) k = 'willow'; }
    out.push([x, y, k, (rand() - 0.5) * 0.08]);
  } }
  return out;
}

// ---------------- Buildings ----------------
export const SMOKE = []; export const BANNERS = []; export const MILLS = []; export const FORGES = []; export const SHIPS_AT = [];
const WATER_CITY = new Set(['Novigrad', 'Oxenfurt']); // their walls are the river
function wallRing(x, y, r, col = '#6c665c') { for (let a = 0; a < Math.PI * 2; a += 0.05) { const xx = x + Math.cos(a) * r; const yy = y + Math.sin(a) * r * 0.75 + 2; rect(xx, yy - 1, 1, 2, col); px(xx, yy - 2, '#8a847a'); } }
function boat(x, y, sail) { const p = spriteOf(SW, sail === '#a3262b' ? 'fishing-boat-red' : 'fishing-boat-white'); if (p) { blit(p, x, y); return; } rect(x - 3, y, 7, 1, '#4a3220'); rect(x - 2, y + 1, 5, 1, '#3a2818'); rect(x, y - 5, 1, 5, '#3a2a1a'); rect(x - 2, y - 4, 2, 3, sail || '#d8d0bc'); }
function docks(p, rand) { // a jetty or two and a boat, on the side facing the water
  let best = null;
  for (let a = 0; a < Math.PI * 2; a += 0.2) for (let r = 4; r < 24; r += 2) { const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r); if (inMap(x, y) && (SEA[idx(x, y)] || RIVER_CENTRE[idx(x, y)])) { if (!best || r < best.r) best = { x, y, a, r }; break; } }
  if (!best) return;
  const jet = XP(SW, Math.abs(Math.cos(best.a)) > Math.abs(Math.sin(best.a)) ? 'jetty-h@h' : 'jetty-v@h', snowAt(best.x, best.y) > 0.35);
  if (jet) blit(jet, best.x + Math.round(Math.cos(best.a) * 2), best.y + Math.round(Math.sin(best.a) * 2) + 1);
  else for (let k = 0; k < 2; k++) { const x = best.x + Math.round(Math.cos(best.a + 1.57) * (k * 6 - 3)); const y = best.y + Math.round(Math.sin(best.a + 1.57) * (k * 6 - 3)); for (let j = 0; j < 5; j++) px(x + Math.round(Math.cos(best.a) * j), y + Math.round(Math.sin(best.a) * j), '#6a4a2a'); }
  if (SEA[idx(best.x, best.y)]) SHIPS_AT.push([best.x + Math.round(Math.cos(best.a) * 8), best.y + Math.round(Math.sin(best.a) * 8)]);
  boat(best.x + Math.round(Math.cos(best.a) * 4), best.y + Math.round(Math.sin(best.a) * 4) + 1, rand() < 0.5 ? '#d8d0bc' : '#a3262b');
}
const FLAG = {
  redania: ['#a3262b', '#e6e0d4'], novigrad: ['#a3262b', '#d9b860'], kaedwen: ['#a3262b', '#e6e0d4'], temeria: ['#1b1b1d', '#c9a43a'], velen: ['#5a4a3a', '#8a2a2a'],
  aedirn: ['#1b1b1d', '#c9a43a'], lyria: ['#1b1b1d', '#c9a43a'], dolb: ['#2f6a3a', '#e8e4c8'], kovir: ['#2f4f94', '#d8dde2'], hengfors: ['#2f6a3a', '#e6e0d4'],
  cidaris: ['#6a3a7a', '#e6e0d4'], kerack: ['#b8742a', '#2a2a2a'], verden: ['#1b1b1d', '#c9a43a'], brugge: ['#1b1b1d', '#c9a43a'], sodden: ['#1b1b1d', '#c9a43a'],
  riverdell: ['#1b1b1d', '#c9a43a'], skellige: ['#2f4f6a', '#d8dde2'], cintra: ['#1b1b1d', '#c9a43a'], toussaint: ['#2f4f94', '#d9b860'], south: ['#1b1b1d', '#c9a43a'],
  angren: ['#1b1b1d', '#c9a43a'], mahakam: ['#6a5a3a', '#d9b860'], brokilon: ['#2f6a3a', '#e8e4c8'],
};
// A building from the pack, in its snowy version where snow lies.
const piece = (id, snow) => spriteOf(SB, snow ? `${id}-snow` : id) || spriteOf(SB, id);
// Pack pieces into a cluster round the centre, keeping clear of water, and draw them back to front.
function clusterSpots(p, rand, list, radius, reserved, snow, flag, notIsles = false, swap = null) {
  const placed = reserved.slice(); const out = [];
  // Pieces in different rows may overlap (the nearer one hides the foot of the one behind);
  // in the same row they need room side by side.
  const free = (x, by, w) => placed.every((q) => Math.abs(q.by - by) >= (q.depth || 5) || Math.abs(q.x - x) * 2 > (q.w + w) * 0.9);
  for (const id of list) {
    const s = piece(id, snow); if (!s) continue; const w = s.aw;
    for (let t = 0; t < 60; t++) {
      const a = rand() * Math.PI * 2; const r = Math.sqrt(rand()) * radius;
      const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r * 0.8 + 3);
      if (!inMap(x, y) || SEA[idx(x, y)] || LAKE[idx(x, y)] || RIVER_CENTRE[idx(x, y)]) continue;
      if (notIsles && NOVI.some(({ e }) => inIsle(e, x, y, -2))) continue;
      if (!free(x, y, w)) continue;
      // swap: a different look at the same spot (drawing only, so no random numbers change)
      const s2 = swap ? piece(swap(id, x, y), snow) || s : s;
      placed.push({ x, by: y, w }); out.push({ x, by: y, w, draw: () => { const [X0, Y0] = blit(s2, x, y); liveBits(s2, X0, Y0, flag); } });
      break;
    }
  }
  return out;
}
const isCoastal = (p) => { for (let a = 0; a < 6.28; a += 0.4) for (let r = 4; r < 18; r += 3) { const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r); if (inMap(x, y) && SEA[idx(x, y)]) return true; } return false; };
const NORTH_STONE = new Set(['kovir', 'hengfors', 'kaedwen']);
// Every building as a sprite with a base y, so they sort in with the trees and mountains.
function buildingSprites(rand) {
  const out = [];
  for (const p of PLACES) {
    const flag = FLAG[p.r] || FLAG.south; const snow = snowAt(p.x, p.y) > 0.45;
    const one = (id, dx = 0, dy = 0) => { const s = piece(id, snow); if (!s) return; const x = p.x + dx; const y = p.y + dy; out.push({ x, by: y, draw: () => { const [X0, Y0] = blit(s, x, y); liveBits(s, X0, Y0, flag); } }); return s; };
    const houses = (n, set) => { const l = []; for (let i = 0; i < n; i++) l.push(set[Math.floor(rand() * set.length)]); return l; };
    const coastal = isCoastal(p);
    const footOf = (id, dy = 0) => { const s = piece(id, snow); return s ? { x: p.x, by: p.y + dy, w: s.aw + 2, depth: 9 } : { x: p.x, by: p.y, w: 1 }; };
    switch (p.k) {
      case 'capital': case 'city': case 'palace': {
        const big = p.k !== 'city';
        const id = p.k === 'palace' ? 'palace' : big ? (NORTH_STONE.has(p.r) ? 'capital-north' : p.r === 'temeria' || p.r === 'novigrad' || p.r === 'cintra' ? 'capital-red' : 'capital') : (hash(p.x, p.y, 3) < 0.5 ? 'city' : 'city-red');
        const set = p.k === 'palace' ? ['townhouse-blue', 'villa'] : NORTH_STONE.has(p.r) ? ['house-slate', 'townhouse', 'house-slate'] : ['house', 'townhouse', 'townhouse-blue', 'house'];
        const R = (big ? 17 : 13) + (p.n === 'Novigrad' ? 12 : p.n === 'Oxenfurt' ? 3 : 0);
        if (p.n === 'Novigrad') { out.push(...novigrad(rand), ...clusterSpots({ x: 575, y: 499 }, rand, houses(10, set), 18, [], snow, flag, true), ...clusterSpots({ x: 606, y: 592 }, rand, houses(6, set), 11, [], snow, flag, true)); break; }
        // with the smaller castles, tall townhouses close to the keep become low houses so the keep stands above them
        const lowNear = SMALL_KEEPS ? (k, x, y) => ((k === 'townhouse' || k === 'townhouse-blue') && Math.hypot(x - p.x, (y - p.y) / 0.8) < R * 1.05 ? (NORTH_STONE.has(p.r) ? 'house-slate' : hash(x, y, 81) < 0.5 ? 'house' : 'house-slate') : k) : null;
        const first = clusterSpots(p, rand, [...houses(big ? 14 : 9, set), 'temple'], R, [footOf(id, 2)], snow, flag, false, lowNear); out.push(...first);
        // low houses packed in round the smaller keep, from its own random numbers so nothing else on the map moves
        if (SMALL_KEEPS) { const lr = rng(p.x * 977 + p.y * 131); const low = NORTH_STONE.has(p.r) ? ['house-slate', 'cottage', 'house-slate'] : ['house', 'cottage', 'house', 'house-slate']; const l = []; for (let i = 0; i < (big ? 16 : 9); i++) l.push(low[Math.floor(lr() * low.length)]); out.push(...clusterSpots(p, lr, l, R, [footOf(id, 2), ...first], snow, flag)); }
        // the wall goes round in short pieces, each drawn at its own depth, so the castle and houses
        // stand in front of the far side and behind the near side
        if (!WATER_CITY.has(p.n)) for (let a = 0; a < Math.PI * 2; a += 0.05) { const xx = p.x + Math.cos(a) * (R + 2); const yy = p.y + Math.sin(a) * (R + 2) * 0.75 + 2; out.push({ x: xx, by: yy, draw: () => { rect(xx, yy - 1, 1, 2, '#6c665c'); px(xx, yy - 2, '#8a847a'); } }); }
        one(id, 0, 2);
        if (coastal || p.n === 'Oxenfurt') out.push({ x: p.x, by: p.y + 30, draw: () => docks(p, rand) });
        if (p.n === 'Lan Exeter') out.push({ x: p.x, by: p.y + 3, draw: () => { for (let k = -12; k <= 12; k += 6) rect(p.x + k, p.y - 9, 1, 20, '#2f6676'); } });
        break;
      }
      case 'town': case 'dwarftown': {
        const set = p.k === 'dwarftown' ? ['house-slate'] : NORTH_STONE.has(p.r) ? ['house-slate', 'cottage', 'house'] : ['house', 'cottage', 'townhouse', 'house-slate'];
        const list = ['temple', ...houses(5, set), 'well']; if (rand() < 0.5 && p.y > 150) list.push('windmill');
        if (p.k === 'dwarftown') list.unshift('fort');
        out.push(...clusterSpots(p, rand, list, 10, [], snow, flag));
        if (coastal) out.push({ x: p.x, by: p.y + 30, draw: () => docks(p, rand) });
        break;
      }
      case 'village': case 'hamlet': {
        const list = houses(p.k === 'village' ? 4 : 2, ['hut', 'hut', 'cottage']);
        if (p.k === 'village') { list.push('hay'); if (rand() < 0.5 && p.y > 150 && !snow) list.push('windmill'); }
        out.push(...clusterSpots(p, rand, list, p.k === 'village' ? 7 : 5, [], snow, flag));
        if (coastal && p.k === 'village') out.push({ x: p.x, by: p.y + 30, draw: () => docks(p, rand) });
        break;
      }
      case 'castle': one('manor'); out.push(...clusterSpots({ x: p.x, y: p.y + 6 }, rand, ['hut', 'hut'], 8, [footOf('manor')], snow, flag)); break;
      case 'fort': one('fort'); break;
      case 'tower': case 'elftower': one('mage-tower'); break;
      case 'aretuza': one('mage-tower'); one('mage-tower', 4, 2); break;
      case 'temple': if (p.n === 'Temple Isle') break; one('temple'); // Temple Isle's temple is the Great Temple on its island (novigrad())
         out.push(...clusterSpots({ x: p.x, y: p.y + 4 }, rand, ['cottage'], 7, [footOf('temple')], snow, flag)); break;
      case 'ruin': one(p.r === 'brokilon' || p.r === 'kaedwen' || p.r === 'magturga' ? 'elven-ruins' : 'ruins'); break;
      case 'prison': one('prison'); break;
      case 'witcher': one('witcher-keep'); break;
      case 'villa': one('villa'); break;
      case 'dwarf': one('dwarf-gate'); break;
      case 'elf': one('great-tree'); break;
      case 'elfcity': one('elven-spires'); break;
      case 'skcastle': one('sk-castle'); out.push(...clusterSpots({ x: p.x, y: p.y + 5 }, rand, ['longhouse'], 6, [footOf('sk-castle')], snow, flag)); out.push({ x: p.x, by: p.y + 30, draw: () => docks(p, rand) }); break;
      case 'longhouse': out.push(...clusterSpots(p, rand, ['longhouse', 'longhouse'], 5, [], snow, flag)); out.push({ x: p.x, by: p.y + 30, draw: () => docks(p, rand) }); break;
      case 'landmark': out.push({ x: p.x, by: p.y, draw: () => landmark(p, snow) }); break;
      default: one('hut');
    }
  }
  return out;
}
function landmark(p, snow) {
  if (/Tree/.test(p.n)) { const t = XP(SL, 'hanged-tree', snow); if (t) { blit(t, p.x, p.y); return; } }
  if (/Mountain/.test(p.n)) { const m = XP(SL, 'bald-mountain', snow); if (m) { const [X0, Y0] = blit(m, p.x, p.y); if (m.map.glow) FORGES.push([(X0 + m.ox + m.map.glow[0]) / D, (Y0 + m.oy + m.map.glow[1]) / D]); return; } }
  if (/Tree/.test(p.n)) { drawTree(p.x, p.y, 'dead', snow); rect(p.x + 2, p.y - 5, 1, 3, '#8a7a5a'); return; }
  if (/Mountain/.test(p.n)) { for (const [dx, dy] of [[-4, 0], [-2, -2], [2, -2], [4, 0], [0, -3]]) { rect(p.x + dx, p.y + dy - 3, 1, 3, '#8a847a'); px(p.x + dx, p.y + dy - 4, '#b0aaa0'); } return; }
  if (/Isle/.test(p.n)) { const s = piece('ruins', snow); if (s) blit(s, p.x, p.y); return; }
  rect(p.x - 1, p.y - 3, 3, 4, '#8a847a');
}


// ---------------- Novigrad, drawn by hand ----------------
// The greatest city of the North gets its own picture instead of a pack castle: each of its three
// islands is walled along the shore and packed with steep roofs, with the Hierarch's keep on the
// castle island, a cathedral spire on the eastern island and cranes and warehouses on the harbour
// island. Drawn in device pixels (half an art pixel) so the roofs can be fine.
const NOVI = WATER_EDITS.filter((w) => w.city);
const inIsle = (e, x, y, inset = 0) => ((x - e[0]) / (e[2] - inset)) ** 2 + ((y - e[1]) / (e[3] - inset)) ** 2 <= 1;
const dr = (x, y, w, h, c, a) => drect(Math.round(x), Math.round(y), w, h, c, a); // device pixels
const NOVI_HOUSES = ['novigrad-house-red', 'novigrad-house-blue', 'novigrad-house-slate', 'novigrad-house-brown'];
const ROOFS = [['#a3423a', '#7e2f2a'], ['#9a4a34', '#743828'], ['#5f6a7a', '#465060'], ['#3f5f8f', '#2f476c'], ['#8a5a3a', '#684228']];
// A narrow city house at the pack's scale (12 device pixels wide): plastered front, two rows of windows,
// a steep roof. X, Y: device pixels of the front's bottom left.
function cityHouse(X, Y, roof, h, snow) {
  const tall = h > 0.55; const wallH = tall ? 13 : 9; const [r1, r2] = snow ? ['#e8ecef', '#c9d0d6'] : roof;
  const plaster = h < 0.2 ? '#d9cfb8' : h < 0.45 ? '#cbbf9f' : h < 0.7 ? '#e2d8c2' : '#b9ad92';
  dr(X - 1, Y - wallH - 1, 14, wallH + 2, '#2a2018'); dr(X, Y - wallH, 12, wallH, plaster); dr(X + 10, Y - wallH, 2, wallH, '#a89a7a');
  if (h > 0.3 && h < 0.75) for (let k = 0; k < 3; k++) dr(X + 1 + k * 4, Y - wallH, 1, wallH, '#7a5a3a'); // timber framing
  for (let row = 0; row < (tall ? 2 : 1); row++) for (const wx of [2, 7]) dr(X + wx, Y - wallH + 2 + row * 5, 2, 3, hash(X + wx, Y + row, 62) < 0.3 ? '#f3d37a' : '#3a3028');
  dr(X + 5, Y - 4, 2, 4, '#4a3220');
  for (let k = 0; k < 7; k++) { const w = 14 - k * 2; if (w <= 0) break; dr(X - 1 + k, Y - wallH - 1 - k, w, 1, k < 2 ? r1 : k % 2 ? r2 : r1); }
  dr(X + 6, Y - wallH - 7, 7 - 1, 1, r2);
  if (h > 0.85) { dr(X + 8, Y - wallH - 9, 2, 4, '#6a5040'); }
}
function novigrad(rand) {
  const out = []; const snow = SEAS.id === 'winter'; const flag = FLAG.novigrad;
  for (const { e, city } of NOVI) {
    const [cx, cy, rx, ry] = e;
    // the landmark's ground, kept clear of houses (art pixels: centre x, base y, half width, depth)
    const keep = city === 'houses' ? [-99, -99, 0, 0] : city === 'castle' ? (SMALL_KEEPS ? [cx + 2, cy + 4, 11, 4] : [cx + 2, cy + 4, 22, 8]) : city === 'cathedral' ? (SMALL_KEEPS ? [cx + 2, cy + 3, 8, 4] : [cx + 2, cy + 3, 11, 6]) : [cx + 9, cy + 2, 13, 4];
    const draw = () => {
      for (let a = 0; a < Math.PI * 2; a += 0.012) { // quay walls all round the shore
        const X = (cx + Math.cos(a) * (rx - 0.7)) * D; const Y = (cy + Math.sin(a) * (ry - 0.7)) * D;
        dr(X, Y, 2, 2, Math.sin(a) > 0 ? '#7f7a70' : '#9a958a'); if (Math.sin(a) > 0.15) dr(X, Y + 2, 2, 2, '#4f4a42');
      }
      const homes = [];
      for (let Y = Math.floor((cy - ry) * D) + 16; Y <= (cy + ry) * D - 2; Y += 8) {
        const off = (Y >> 3) % 2 ? 0 : 6;
        for (let X = Math.floor((cx - rx) * D) + off; X <= (cx + rx) * D - 12; X += 12) {
          const ay = Y / D; if (!inIsle(e, X / D, ay, 1.2) || !inIsle(e, (X + 12) / D, ay, 1.2)) continue;
          if (Math.abs((X + 6) / D - keep[0]) < keep[2] / 2 + 3 && ay > keep[1] - keep[3] && ay < keep[1] + 1) { homes.push(null); continue; }
          homes.push([X, Y]);
        }
      }
      const landmark = () => {
        if (city === 'houses') return; // a district of houses, no landmark
        // the Sprite Forge pieces when they're there (the keep carries Novigrad's banner)
        const lm = XP(SN, city === 'castle' ? 'novigrad-keep' : city === 'cathedral' ? 'novigrad-cathedral' : 'novigrad-harbour', snow);
        if (lm) { const [X0, Y0] = blit(lm, keep[0], keep[1]); liveBits(lm, X0, Y0, flag); return; }
        if (city === 'castle') { // the keep: a great tower with four turrets behind a curtain wall
          const X = (keep[0] - 18) * D + 4; const Y = keep[1] * D; const sw = snow ? '#e8ecef' : '#7e2f2a'; const sd = snow ? '#d4dbe0' : '#5e2420';
          dr(X - 2, Y - 74, 76, 2, '#2a2018');
          for (const tx of [0, 58]) { dr(X + tx - 1, Y - 66, 16, 66, '#2a2018'); dr(X + tx, Y - 65, 14, 65, '#a39d92'); dr(X + tx + 10, Y - 65, 4, 65, '#837d72'); for (let k = 0; k < 9; k++) dr(X + tx - 2 + k, Y - 66 - k * 2, 18 - k * 2, 2, k % 2 ? sd : sw); dr(X + tx + 6, Y - 50, 2, 4, '#3a2a1a'); dr(X + tx + 6, Y - 34, 2, 4, '#f3d37a'); }
          dr(X + 13, Y - 84, 46, 84, '#2a2018'); dr(X + 14, Y - 83, 44, 83, '#aaa499'); dr(X + 50, Y - 83, 8, 83, '#8a8478');
          for (let i = 14; i < 58; i += 5) dr(X + i, Y - 87, 3, 4, '#bcb6aa');
          for (const tx of [10, 52]) { dr(X + tx, Y - 98, 10, 20, '#9a958a'); for (let k = 0; k < 6; k++) dr(X + tx - 1 + k, Y - 100 - k * 2, 12 - k * 2, 2, k % 2 ? sd : sw); }
          for (const wy of [16, 34, 52]) for (const wx of [22, 32, 42]) dr(X + wx, Y - 83 + wy, 3, 5, wy === 34 && wx === 32 ? '#f3d37a' : '#3a2a1a');
          dr(X - 2, Y - 22, 78, 22, '#2a2018'); dr(X - 1, Y - 21, 76, 21, '#958f84'); dr(X + 60, Y - 21, 15, 21, '#7d776d');
          for (let i = -1; i < 75; i += 5) dr(X + i, Y - 25, 3, 4, '#aaa499');
          dr(X + 30, Y - 15, 12, 15, '#3a2a1a'); dr(X + 32, Y - 17, 8, 2, '#3a2a1a');
          BANNERS.push([(X + 36) / D, (Y - 90) / D, flag]); BANNERS.push([(X + 15) / D, (Y - 112) / D, flag]); BANNERS.push([(X + 57) / D, (Y - 112) / D, flag]);
        } else if (city === 'cathedral') { // a cathedral with a tall spire
          const X = (keep[0] - 10) * D; const Y = keep[1] * D; const rf = snow ? '#e8ecef' : '#5f6a7a'; const rd = snow ? '#d4dbe0' : '#465060';
          dr(X - 1, Y - 30, 42, 30, '#2a2018'); dr(X, Y - 29, 40, 29, '#d8d0bf'); dr(X + 32, Y - 29, 8, 29, '#b8ae9a');
          for (let k = 0; k < 8; k++) dr(X - 2 + k, Y - 30 - k * 2, 44 - k * 2, 2, k % 2 ? rd : rf);
          dr(X + 13, Y - 68, 14, 40, '#2a2018'); dr(X + 14, Y - 67, 12, 39, '#d0c8b6'); dr(X + 22, Y - 67, 4, 39, '#b0a690');
          for (let k = 0; k < 30; k++) { const w = Math.max(2, 14 - Math.floor(k / 2.3)); dr(X + 20 - w / 2, Y - 68 - k, w, 1, k % 3 ? rd : rf); }
          dr(X + 19, Y - 104, 2, 6, '#d9b860'); dr(X + 17, Y - 101, 6, 2, '#d9b860');
          dr(X + 18, Y - 56, 4, 6, '#f3d37a'); for (const wx of [4, 10, 28, 34]) dr(X + wx, Y - 22, 3, 9, '#5a7aa8'); dr(X + 17, Y - 12, 6, 12, '#4a3220');
        } else { // the harbour: warehouses and two cranes
          const X = (keep[0] - 12) * D; const Y = keep[1] * D; const rf = snow ? '#e8ecef' : '#5e4630';
          dr(X - 1, Y - 17, 44, 17, '#2a2018'); dr(X, Y - 16, 42, 16, '#8a7458'); dr(X + 34, Y - 16, 8, 16, '#6e5c46');
          for (let k = 0; k < 5; k++) dr(X - 2 + k, Y - 18 - k * 2, 46 - k * 2, 2, rf);
          for (const dx of [6, 18, 30]) dr(X + dx, Y - 10, 5, 10, '#3a2a1a');
          for (const kx of [-16, 50]) { dr(X + kx, Y - 34, 3, 34, '#6a4a2a'); dr(X + kx - 10, Y - 34, 22, 3, '#6a4a2a'); dr(X + kx - 9, Y - 31, 1, 12, '#3a2a1a'); dr(X + kx - 11, Y - 19, 5, 4, '#8a6a3a'); }
        }
      };
      // back rows of houses, then the landmark, then the front rows
      let drawn = false;
      for (const h of homes) { if (!h) continue; const [X, Y] = h; if (!drawn && Y / D > keep[1]) { landmark(); drawn = true; } const v = hash(X, Y, 61); const hp = XP(SN, NOVI_HOUSES[Math.floor(v * NOVI_HOUSES.length)], snow); if (hp) { const [X0, Y0] = blit(hp, (X + 6) / D, Y / D); if (v > 0.85) liveBits(hp, X0, Y0); continue; } cityHouse(X, Y, ROOFS[Math.floor(v * ROOFS.length)], v, snow); if (v > 0.85) SMOKE.push([(X + 9) / D, (Y - 30) / D]); }
      if (!drawn) landmark();
    };
    out.push({ x: cx, by: cy + ry, draw });
  }
  return out;
}

// ---------------- Props from the Sprite Forge: marshes, the desert, land use and roadsides ----------------
// Scattered over the painted ground and drawn with everything else, back to front.
function propSprites(rand) {
  const out = []; const season = SEAS.id;
  const free = (x, y) => inMap(x, y) && !SEA[idx(x, y)] && !LAKE[idx(x, y)] && !RIVER[idx(x, y)] && !MTN[idx(x, y)] && !CLEAR[idx(x, y)] && !ROADMASK[idx(x, y)];
  const put = (mod, id, x, y, snowy = snowAt(x, y) > 0.35) => { const sp = XP(mod, id, snowy); if (sp) out.push({ x, by: y, draw: () => blit(sp, x, y) }); };
  for (const m of MARSHES) { // reeds, bog pools and stumps
    const [cx, cy, rx, ry] = m; const n = Math.round((rx * ry) / 90);
    for (let k = 0; k < n; k++) { const a = rand() * 6.283; const r = Math.sqrt(rand()) * 0.9; const x = Math.round(cx + Math.cos(a) * r * rx); const y = Math.round(cy + Math.sin(a) * r * ry); if (!free(x, y)) continue; const t = rand(); put(SL, t < 0.5 ? 'reeds' : t < 0.75 ? 'bog-pool' : 'stump', x, y); }
  }
  { // the Korath desert: dunes, rocks and dry scrub (never snowy)
    let x0 = W; let y0 = H; let x1 = 0; let y1 = 0; for (const [x, y] of DESERT) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const n = Math.round(((x1 - x0) * (y1 - y0)) / 260);
    for (let k = 0; k < n; k++) { const x = Math.round(x0 + rand() * (x1 - x0)); const y = Math.round(y0 + rand() * (y1 - y0)); if (!inPoly(DESERT, x, y) || !free(x, y)) continue; const t = rand(); put(SL, t < 0.35 ? 'dune' : t < 0.65 ? 'dry-rock' : 'dry-shrub', x, y, false); }
  }
  for (const [cx, cy, rx, ry, kind] of LANDUSE) { // orchards, meadows, vineyards and horse paddocks
    let id = null; let per = 0;
    if (kind === 'orchard') { id = `orchard-${season}`; per = 70; }
    else if (kind === 'flowers' && (season === 'spring' || season === 'summer')) { id = `meadow-${season}`; per = 120; }
    else if (kind === 'vines') { id = `vines-${season}`; per = 110; }
    else if (kind === 'plains') { id = 'paddock'; per = 420; }
    if (!id) continue;
    const n = Math.round((rx * ry) / per);
    for (let k = 0; k < n; k++) { const a = rand() * 6.283; const r = Math.sqrt(rand()) * 0.95; const x = Math.round(cx + Math.cos(a) * r * rx); const y = Math.round(cy + Math.sin(a) * r * ry); if (!free(x, y)) continue; put(SL, id, x, y, id === 'paddock' ? snowAt(x, y) > 0.35 : false); }
  }
  ROADS.forEach((pix, i) => { // a signpost near the start of some roads, a wayside shrine on others
    const h = hash(i, pix.length, 77); if (h > 0.45 || pix.length < 20) return;
    const [x, y] = pix[h < 0.3 ? 8 : pix.length >> 1]; const sx = x + 2; const sy = y + 1;
    if (free(sx, sy)) put(SL, h < 0.3 ? 'signpost' : 'shrine', sx, sy);
  });
  return out;
}

// ---------------- Putting it together ----------------
let ROADS_READY = false;
export function* paintSteps(seasonName, canvas) {
  SEAS = SEASONS[seasonName] || SEASONS.summer;
  if (!BUF) BUF = new Uint32Array(FW * FH);
  const step = (k) => rng(1234 + k * 7919);
  SMOKE.length = 0; BANNERS.length = 0; MILLS.length = 0; FORGES.length = 0; SHIPS_AT.length = 0;
  if (!ROADS_READY) { planRoads(); ROADS_READY = true; }
  yield 'ground';
  yield* ground(); yield 'fields';
  landUse(step(2)); yield 'fields'; borders(); yield 'fields'; rivers(); yield 'fields'; roads();
  const bare = BUF.slice(); yield 'woods';
  const sprites = [];
  // mountains and hills
  for (let k = 0; k < RANGES.length; k++) {
    if (k) yield 'woods';
    const r = RANGES[k]; const rand = rng(500 + k * 31); const h = r.h;
    let x0 = W; let y0 = H; let x1 = 0; let y1 = 0; for (const [x, y] of r.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (r.look === 'gorgon') { const cx = (x0 + x1) / 2; const sn = { spring: 0.3, summer: 0.2, autumn: 0.3, winter: 0.6 }[SEAS.id]; sprites.push({ x: cx, by: y1, draw: () => drawPeak(cx, y1, h, 'gorgon', sn, rand) }); continue; }
    const sx = h * 1.25; const sy = h * 0.62;
    for (let y = y0; y <= y1 + 2; y += sy) for (let x = x0 - sx; x <= x1 + sx; x += sx) {
      const jx = x + (rand() - 0.5) * sx * 0.9; const jy = y + (rand() - 0.5) * sy * 0.8;
      const ix = Math.round(jx); const iy = Math.round(jy);
      if (!inMap(ix, iy) || MTN[idx(ix, iy)] !== k + 1) continue;
      // taller peaks towards the middle of a range, foothills at its edges
      let edge = 99; for (let a = 0; a < 6.28; a += 0.8) for (let d = 2; d < 30; d += 3) { const xx = Math.round(ix + Math.cos(a) * d); const yy = Math.round(iy + Math.sin(a) * d); if (!inMap(xx, yy) || MTN[idx(xx, yy)] !== k + 1) { edge = Math.min(edge, d); break; } }
      const core = Math.min(1, edge / 16);
      const hh = h * (0.45 + core * 0.45 + rand() * 0.45);
      const north = iy < 140 ? 0.34 : iy < 420 ? 0.2 : 0.12;
      const sn = Math.max(0, Math.min(0.85, (north + { spring: 0.1, summer: -0.02, autumn: 0.04, winter: 0.32 }[SEAS.id] + rand() * 0.12) * (0.5 + core * 0.7))) * (r.look === 'fiery' ? 0.15 : 1);
      const rr = rng(Math.floor(rand() * 1e9));
      sprites.push({ x: ix, by: iy, draw: () => drawPeak(ix, iy, hh, r.look, sn, rr) });
    }
  }
  HILLS.forEach(([cx, cy, rx, ry], k) => {
    const rand = rng(900 + k);
    const n = Math.max(2, Math.round((rx * ry) / 40));
    for (let i = 0; i < n; i++) { const a = rand() * 6.283; const rr = Math.sqrt(rand()); const x = Math.round(cx + Math.cos(a) * rr * rx); const y = Math.round(cy + Math.sin(a) * rr * ry); if (!inMap(x, y) || SEA[idx(x, y)] || RIVER[idx(x, y)] || CLEAR[idx(x, y)]) continue; const r2 = rng(Math.floor(rand() * 1e9)); sprites.push({ x, by: y, draw: () => drawHill(x, y, r2) }); }
  });
  yield 'woods';
  const trees = yield* treeSpots(step(9));
  for (const [x, y, k, t] of trees) { const sn = snowAt(x, y) > 0.35; sprites.push({ x, by: y, draw: () => drawTree(x, y, k, sn, t) }); }
  yield 'woods';
  sprites.push(...buildingSprites(step(7))); yield 'building';
  sprites.push(...propSprites(step(11)));
  yield 'building';
  sprites.sort((a, b) => a.by - b.by || a.x - b.x);
  const ops = []; REC = ops;
  try { for (let i = 0; i < sprites.length; i++) { sprites[i].draw({}); if (i % 1500 === 1499) yield 'building'; } } finally { REC = null; }
  yield 'finishing';
  const ctx = canvas.getContext('2d');
  canvas.width = FW; canvas.height = FH;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(BUF.buffer), FW, FH), 0, 0);
  const live = { smoke: SMOKE.slice(), banners: BANNERS.slice(), mills: MILLS.slice(), forges: FORGES.slice(), ships: SHIPS_AT.slice() };
  return { name: seasonName, live, ground: bare, ...packOps(ops) };
}

// ---------------- Wind in the trees ----------------
// Every tree piece shares one idle timeline with three poses: still, leaning one way and leaning the
// other (frames 0, 1 and 3). The still map has every tree at rest; the map is cut into tiles, and a
// tile in a leaning pose is redrawn from the bare ground with all its recorded draws, trees leaning.
export const TILE = 256; // device pixels
export const TCOLS = Math.ceil(FW / TILE); export const TROWS = Math.ceil(FH / TILE);
export const POSE_FRAMES = [1, 3];
export const SWAY_SEQ = [0, 1, 1, 2, 0, 2, 1, 1]; // the pose for each idle frame (0 still, 1 and 2 leaning)
// Ops packed into numbers so a painted season can be kept in the browser's storage:
// per op [kind, a, b, c, d, e, f] with kind 0 a sprite (a = index into refs, b, c = top left) and
// kind 1 a rectangle (a..f = x, y, w, h, colour, alpha x 1000).
function packOps(ops) {
  const refs = []; const refIdx = new Map();
  const n = new Int32Array(ops.length * 7);
  ops.forEach((o, i) => {
    const k = i * 7;
    if (o.t) { n[k] = 2; n.set(o.t, k + 1); return; }
    if (o.s) { const key = `${o.s.m}:${o.s.id}`; let r = refIdx.get(key); if (r === undefined) { r = refs.length; refs.push(key); refIdx.set(key, r); } n[k] = 0; n[k + 1] = r; n[k + 2] = o.X; n[k + 3] = o.Y; }
    else { n[k] = 1; n.set([o.r[0], o.r[1], o.r[2], o.r[3], o.r[4] | 0, Math.round(o.r[5] * 1000)], k + 1); }
  });
  return { ops: n, refs };
}
const MODS = { B: SB, M: SM, T: ST, W: SW, N: SN, L: SL };
// Which ops touch which tile, and which tiles hold trees at all (only those ever sway).
export function indexTiles(season) {
  const tiles = Array.from({ length: TCOLS * TROWS }, () => []); const trees = new Set();
  const boxes = Array.from({ length: TCOLS * TROWS }, () => []); // each tile's trees as boxes, for swaying one tree at a time
  const n = season.ops; const sp = season.refs.map((k) => spriteOf(MODS[k[0]], k.slice(2)));
  for (let i = 0; i < n.length; i += 7) {
    let x0; let y0; let x1; let y1; let tree = false;
    if (n[i] === 2) { x0 = (n[i + 1] - 5) * D; y0 = (n[i + 2] - 9) * D; x1 = (n[i + 1] + 6) * D; y1 = (n[i + 2] + 3) * D; tree = true; } else if (n[i] === 0) { const s = sp[n[i + 1]]; if (!s) continue; x0 = n[i + 2]; y0 = n[i + 3]; x1 = x0 + s.w; y1 = y0 + s.h; tree = s.tree; } else { x0 = n[i + 1]; y0 = n[i + 2]; x1 = x0 + n[i + 3]; y1 = y0 + n[i + 4]; }
    for (let ty = Math.max(0, Math.floor(y0 / TILE)); ty <= Math.min(TROWS - 1, Math.floor((y1 - 1) / TILE)); ty++) for (let tx = Math.max(0, Math.floor(x0 / TILE)); tx <= Math.min(TCOLS - 1, Math.floor((x1 - 1) / TILE)); tx++) { tiles[ty * TCOLS + tx].push(i); if (tree) { trees.add(ty * TCOLS + tx); boxes[ty * TCOLS + tx].push(x0 - D, y0, x1 + D, y1); } }
  }
  season.tiles = tiles; season.treeTiles = trees; season.sp = sp; season.treeBoxes = boxes.map((a) => Int32Array.from(a));
}
// One tile with every tree in pose 1 or 2, as pixels ready for a canvas.
export function tilePixels(season, t, pose) {
  const keep = SEAS; SEAS = SEASONS[season.name] || keep; // pixel trees take their colours from the season
  try { return tileInner(season, t, pose); } finally { SEAS = keep; }
}
function tileInner(season, t, pose) {
  const tx = t % TCOLS; const ty = (t / TCOLS) | 0; const X0 = tx * TILE; const Y0 = ty * TILE;
  const tw = Math.min(TILE, FW - X0); const th = Math.min(TILE, FH - Y0);
  const out = new Uint32Array(tw * th); const g = season.ground;
  for (let j = 0; j < th; j++) out.set(g.subarray((Y0 + j) * FW + X0, (Y0 + j) * FW + X0 + tw), j * tw);
  const mix = (i, c, a) => { const d = out[i]; const r = (d & 255) * (1 - a) + (c & 255) * a; const gg = ((d >> 8) & 255) * (1 - a) + ((c >> 8) & 255) * a; const b = ((d >> 16) & 255) * (1 - a) + ((c >> 16) & 255) * a; out[i] = ((255 << 24) | (b << 16) | (gg << 8) | r) >>> 0; };
  const n = season.ops; const frame = POSE_FRAMES[pose - 1];
  for (const i of season.tiles[t]) {
    if (n[i] === 2) { pixelTree(out, tw, th, X0, Y0, n[i + 1], n[i + 2], n[i + 3] === 1, n[i + 4] / 1000, pose === 1 ? 1 : -1, n[i + 5] === 1); continue; }
    if (n[i] === 0) {
      let s = season.sp[n[i + 1]]; if (s.tree) s = spriteOf(ST, s.id, frame) || s;
      const sx = n[i + 2] - X0; const sy = n[i + 3] - Y0;
      for (let j = Math.max(0, -sy); j < Math.min(s.h, th - sy); j++) for (let k = Math.max(0, -sx); k < Math.min(s.w, tw - sx); k++) { const q = j * s.w + k; const a = s.alpha[q]; if (!a) continue; const o = (sy + j) * tw + sx + k; if (a >= 1) out[o] = s.col[q]; else mix(o, s.col[q], a); }
    } else {
      const rx = n[i + 1] - X0; const ry = n[i + 2] - Y0; const v = n[i + 5] >>> 0; const a = n[i + 6] / 1000;
      for (let j = Math.max(0, ry); j < Math.min(th, ry + n[i + 4]); j++) for (let k = Math.max(0, rx); k < Math.min(tw, rx + n[i + 3]); k++) { if (a >= 1) out[j * tw + k] = v; else mix(j * tw + k, v, a); }
    }
  }
  return { px: out, w: tw, h: th, x: X0, y: Y0 };
}
export const WHIRL = WHIRLPOOL;
export const MARSH_LIST = MARSHES;
export function seasonOf(name) { return SEASONS[name] || SEASONS.summer; }
