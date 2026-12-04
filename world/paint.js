// The world map painter. Everything is drawn into one pixel buffer at two device pixels per art
// pixel (mountains use the extra detail), then copied to a canvas once. Cosmetic only, with its
// own random streams, so the same season always paints the same picture.
import { W, H, SEA_RLE, LAKE_RLE, RIVERS } from './geo-data.js';
import { REGION_NAMES, REGION_RLE } from './regions-data.js';
import { PLACES, RANGES, HILLS, FORESTS, MARSHES, DESERT, LANDUSE, WHIRLPOOL } from './world-data.js';

export { W, H };
export const D = 2; // device pixels per art pixel
const FW = W * D; const FH = H * D;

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
const RW = W >> 1; const RH = H >> 1;
export const REGION = (() => {
  const m = new Uint8Array(RW * RH).fill(255); const rows = REGION_RLE.split(';');
  for (let y = 0; y < RH && y < rows.length; y++) { let x = 0; for (const run of rows[y].split(',')) { const [id, n] = run.split('x').map(Number); m.fill(id, y * RW + x, y * RW + x + n); x += n; } }
  return m;
})();
export const regionAt = (x, y) => { const i = (Math.min(RH - 1, y >> 1)) * RW + Math.min(RW - 1, x >> 1); return REGION_NAMES[REGION[i]] || ''; };
export const RIVER_PTS = (() => { const a = RIVERS.split(',').map(Number); const out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2] / 10]); return out; })();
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
function dpx(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= FW || y >= FH) return; if (a >= 1) BUF[y * FW + x] = C(c); else blend(y * FW + x, C(c), a); }
function drect(x, y, w, h, c, a = 1) { x = Math.round(x); y = Math.round(y); const v = C(c); for (let j = Math.max(0, y); j < Math.min(FH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(FW, x + w); i++) { if (a >= 1) BUF[j * FW + i] = v; else blend(j * FW + i, v, a); } }
// Art-pixel drawing (each art pixel is a D x D block).
const px = (x, y, c, a) => drect(Math.round(x) * D, Math.round(y) * D, D, D, c, a);
const rect = (x, y, w, h, c, a) => drect(Math.round(x) * D, Math.round(y) * D, w * D, h * D, c, a);
function disc(x, y, r, c) { const ri = Math.ceil(r); for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r + 0.3) px(x + dx, y + dy, c); }

// ---------------- Ground ----------------
const SAND = ['#cdbb8c', '#c3b07f', '#d6c697', '#b9a676'];
const ROCKY = ['#77746a', '#6c695f', '#817d72'];
function ground(rand) {
  const grass = SEAS.grass.map(C); const dry = SEAS.dry.map(C);
  const sand = SAND.map(C); const rocky = ROCKY.map(C);
  const deep = [C('#183a48'), C('#1b3f4e'), C('#1a3c4a')]; const mid = [C('#22505c'), C('#245460')]; const shallow = [C('#2f6a72'), C('#33707a')];
  const snowC = [C('#e4e9ec'), C('#d4dbe0'), C('#c6ced4')];
  const marsh = [C('#4a5434'), C('#434d30'), C('#55593a')];
  const lakeC = [C('#2c6273'), C('#2a5d6e')]; const iceC = [C('#c9dbe3'), C('#b8ccd6'), C('#dbe7ec')];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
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
  }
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
  for (const pix of ROADS) for (let k = 0; k < pix.length; k++) { // bridges where a road crosses a river
    const [x, y] = pix[k]; if (!inMap(x, y) || !RIVER[idx(x, y)]) continue;
    const onWater = RIVER_PTS.length && nearRiverCentre(x, y);
    if (onWater) { rect(x, y, 1, 1, '#6a4a2a'); px(x, y - 1, '#3a2a1a'); }
  }
}
const RIVER_CENTRE = new Uint8Array(W * H); for (const [x, y, w] of RIVER_PTS) { const r = Math.ceil(riverR(w)); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inMap(x + dx, y + dy)) RIVER_CENTRE[idx(x + dx, y + dy)] = 1; }
const nearRiverCentre = (x, y) => RIVER_CENTRE[idx(x, y)] === 1;

// ---------------- Mountains (double detail, in device pixels) ----------------
const ROCK = {
  dragon: [['#77707f', '#5b5565', '#3d3846'], ['#6e6878', '#534e5d', '#37333f'], ['#807a86', '#625d69', '#423e48']],
  kestrel: [['#857a68', '#6a604f', '#4a4236'], ['#7c725f', '#625949', '#453e32']],
  blue: [['#7f8a98', '#626c7a', '#434b57'], ['#8a929c', '#6b737e', '#4a515b'], ['#76808c', '#5a636e', '#3e454f']],
  mahakam: [['#8e949b', '#6f757c', '#4c5157'], ['#848a92', '#666c73', '#464b51'], ['#969089', '#77726b', '#524e49']],
  amell: [['#948e80', '#767065', '#55504a'], ['#8e8678', '#716a5f', '#504a43'], ['#9a9488', '#7a756b', '#58544d']],
  gorgon: [['#8c8478', '#6e675d', '#4a453e']],
  tochair: [['#8a847a', '#6c675f', '#4c4843'], ['#827c72', '#655f58', '#47433e']],
  fiery: [['#6e5a52', '#544540', '#38302c'], ['#7a5a4a', '#5a4438', '#3a2c26'], ['#66605a', '#4e4844', '#36322e']],
  skellige: [['#7f8a86', '#646e6a', '#46504c']],
};
function mountain(x, y, h, rand, look, snowy, hill) {
  const w = Math.round(h * (hill ? 2.4 : look === 'gorgon' ? 1.5 : 1.1 + rand() * 0.7));
  const twin = !hill && look !== 'gorgon' && rand() < 0.4;
  const s1 = w * (0.3 + rand() * 0.4); const s2 = twin ? (s1 < w / 2 ? s1 + w * 0.32 : s1 - w * 0.32) : -999;
  const pw = hill ? 0.55 : look === 'dragon' || look === 'tochair' ? 1.15 + rand() * 0.5 : 0.85 + rand() * 0.6; const h2 = h * (0.55 + rand() * 0.3);
  const cols = []; let walk = 0;
  for (let i = 0; i < w; i++) {
    const f1 = Math.max(0, 1 - Math.abs(i - s1) / Math.max(s1, w - s1)) ** pw * h;
    const f2 = twin ? Math.max(0, 1 - Math.abs(i - s2) / (w * 0.4)) ** pw * h2 : 0;
    walk = Math.max(-3, Math.min(3, walk + (rand() - 0.5) * (hill ? 0.8 : look === 'dragon' ? 2.6 : 1.8)));
    cols.push(Math.max(1, Math.round(Math.max(f1, f2) + (hill ? walk * 0.3 : walk))));
  }
  const set = ROCK[look] || ROCK.amell;
  const [lit, mid, dark] = hill ? (SEAS.id === 'winter' ? ['#e2e7eb', '#cfd6dc', '#b4bdc4'] : [shade(SEAS.grass[2], 0.05), SEAS.grass[0], shade(SEAS.grass[3], -0.06)]) : set[Math.floor(rand() * set.length)];
  const peakH = Math.max(...cols);
  const snow = !hill ? Math.min(peakH, Math.round(peakH * snowy)) : 0;
  const x0 = Math.round(x - w / 2);
  drect(x0 + 2, y + 1, w, 2, '#140e0a', 0.3);
  for (let i = 0; i < w; i++) {
    const top = cols[i];
    const slope = (cols[Math.min(w - 1, i + 1)] - cols[Math.max(0, i - 1)]) / 2;
    const face = slope > 0.4 ? lit : slope < -0.4 ? dark : mid;
    const snowEdge = snow - 1 + Math.round(Math.sin(i * 1.3) * 2);
    for (let k = 0; k < top; k++) {
      const fromTop = top - 1 - k;
      let c = face;
      if (snow && k > peakH - snowEdge && fromTop < snowEdge + 2) c = face === dark ? '#b9c1ca' : face === mid ? '#d7dde2' : '#f3f5f7';
      else if (!hill) {
        if ((k * 5 + i * 3) % 11 === 0) c = shade(c, -0.06);
        if (hash(x0 + i, y - k, 3) < 0.05) c = shade(c, 0.06);
        if (look === 'fiery' && hash(x0 + i, y - k, 4) < 0.012) c = '#c2502a';
      }
      dpx(x0 + i, y - k, c);
    }
    dpx(x0 + i, y - top, shade(face, -0.28));
  }
  if (!hill && look !== 'fiery' && look !== 'gorgon') for (let k = 0; k < Math.round(w / 5); k++) { // pines on the lower slopes
    const i = Math.floor(rand() * w); const yy = y - Math.floor(rand() * Math.min(cols[i], h * 0.3));
    drect(x0 + i, yy - 4, 1, 5, '#203d28'); drect(x0 + i - 1, yy - 2, 3, 2, '#264a30'); dpx(x0 + i - 1, yy, '#1b3322');
  }
}

// ---------------- Trees ----------------
function tree(x, y, tint, lean, snow, kind) {
  // x, y in art pixels; kind: 'conifer', 'broad', 'old', 'dead', 'birch'
  if (kind === 'conifer') {
    const col = shade('#22402a', tint); const rows = [1, 3, 3, 5, 5, 7, 7];
    rect(x + 1, y + 1, 4, 1, '#0e0a06', 0.35); px(x, y, '#3a2a1a');
    rows.forEach((w, k) => { const r = y - rows.length + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const h = Math.ceil(w / 2); rect(x0, r, h, 1, snow && k % 2 === 1 ? '#dfe4e8' : shade(col, 0.08)); rect(x0 + h, r, w - h, 1, shade(col, -0.1)); });
    return;
  }
  rect(x + 1, y + 1, 4, 1, '#0e0a06', 0.35);
  if (kind === 'dead' || !SEAS.leaves) {
    const bark = shade(kind === 'dead' ? '#3a3028' : '#4a3b2d', tint); const twig = shade(kind === 'dead' ? '#4a4038' : '#5c4b3a', tint);
    rect(x, y - 4, 1, 5, bark);
    for (const [dx, dy] of [[-1, -3], [-2, -4], [1, -4], [2, -5], [0, -5], [-1, -6], [1, -6], [-3, -5], [2, -3]]) px(x + dx + (dy < -4 ? lean : 0), y + dy, twig);
    if (snow) { px(x - 2 + lean, y - 5, '#e6eaee'); px(x + 2 + lean, y - 6, '#e6eaee'); }
    return;
  }
  const h = hash(x, y, 32);
  let col;
  if (kind === 'birch' && SEAS.id !== 'spring') col = SEAS.id === 'autumn' ? '#d9a830' : '#c9b04a';
  else if (SEAS.id === 'summer') col = h > 0.93 ? '#7d5a2a' : h > 0.88 && SEAS.autumnal ? '#857636' : SEAS.leaves[Math.floor(h * SEAS.leaves.length)];
  else col = SEAS.leaves[Math.floor(h * SEAS.leaves.length)];
  col = shade(col, tint);
  const bloom = SEAS.blossom && hash(x, y, 33) < SEAS.blossom ? (hash(x, y, 34) < 0.5 ? '#cfa9b6' : '#d9d2b8') : null;
  const big = kind === 'old';
  const rows = big ? [3, 5, 7, 7, 7, 5, 3] : [3, 5, 5, 5, 3];
  rect(x, y - 1, 1, 2, kind === 'birch' ? '#d8d4c8' : '#3a2a1a'); if (big) rect(x, y - 2, 1, 3, '#3a2a1a');
  rows.forEach((w, k) => {
    const r = y - rows.length - (big ? 2 : 1) + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const hh = Math.ceil(w / 2);
    const top = snow && k === 0 ? '#dfe4e8' : bloom && k < 2 ? bloom : shade(col, 0.08);
    rect(x0, r, hh, 1, top); rect(x0 + hh, r, w - hh, 1, bloom && k === 0 ? shade(bloom, -0.1) : shade(col, -0.1));
  });
}
const WOODINESS = { Kaedwen: 0.34, Temeria: 0.22, Redania: 0.12, Kovir: 0.14, Hengfors: 0.3, Aedirn: 0.24, Lyria: 0.16, 'Dol Blathanna': 0.12, South: 0.12, Cidaris: 0.16, Kerack: 0.22, Verden: 0.26, Brokilon: 0.6, Skellige: 0.4 };
function treeSpots(rand) {
  const out = [];
  for (let gy = 4; gy < H; gy += 3.4) for (let gx = 2; gx < W; gx += 3.8) {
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
    if (kind === 'wet' && hash(x, y, 36) < 0.25) k = 'dead';
    out.push([x, y, k, (rand() - 0.5) * 0.08]);
  }
  return out;
}

// ---------------- Buildings ----------------
export const SMOKE = []; export const BANNERS = []; export const MILLS = []; export const FORGES = []; export const SHIPS_AT = [];
const INK = '#231d16';
const ROOFS = { thatch: ['#8f7440', '#7a6236'], tile: ['#7a3226', '#66291f'], slate: ['#3e4a5a', '#333d4b'], shingle: ['#5a4434', '#4a382b'], lead: ['#5b5f66', '#4b4f55'], blue: ['#3a5a8a', '#2e4a74'], turf: ['#4f6a3a', '#3f5730'] };
function roofRows(x, y, w, rows, roof, snowy) {
  for (let k = 0; k < rows; k++) {
    const ww = w - 2 * k; if (ww < 1) break; const l = Math.ceil(ww / 2);
    rect(x - Math.floor(ww / 2), y - k, l, 1, snowy ? '#e6eaee' : roof[0]); rect(x - Math.floor(ww / 2) + l, y - k, ww - l, 1, snowy ? '#c9d0d6' : roof[1]);
  }
}
const B = {
  hut: { w: 9, h: 9, draw(x, y, o) { rect(x - 4, y - 4, 9, 5, INK); rect(x - 3, y - 3, 7, 3, '#b8a27a'); rect(x + 1, y - 3, 3, 3, '#9d885f'); rect(x - 1, y - 2, 2, 2, '#4a3220'); roofRows(x, y - 5, 11, 5, o.roof || ROOFS.thatch, o.snow); if (o.smoke) { rect(x + 2, y - 10, 1, 2, '#5a544c'); SMOKE.push([x + 2, y - 11]); } } },
  cottage: { w: 9, h: 10, draw(x, y, o) { rect(x - 4, y - 5, 9, 6, INK); rect(x - 3, y - 4, 7, 4, '#8f8a80'); rect(x + 1, y - 4, 3, 4, '#77726a'); px(x - 2, y - 3, '#d9b860'); rect(x, y - 2, 1, 2, '#3a2a1a'); roofRows(x, y - 6, 11, 4, o.roof, o.snow); if (o.smoke) { rect(x - 3, y - 11, 2, 2, '#5a544c'); SMOKE.push([x - 3, y - 12]); } } },
  house: { w: 9, h: 14, draw(x, y, o) { rect(x - 4, y - 9, 9, 10, INK); rect(x - 3, y - 8, 7, 8, o.wall || '#cdbf9f'); rect(x - 3, y - 5, 7, 1, '#4a3220'); rect(x, y - 8, 1, 8, '#4a3220'); px(x - 2, y - 7, '#d9b860'); px(x + 2, y - 7, '#33495e'); rect(x + 1, y - 3, 2, 3, '#3a2a1a'); roofRows(x, y - 10, 11, 4, o.roof, o.snow); if (o.smoke) { rect(x - 3, y - 15, 2, 3, '#5a544c'); SMOKE.push([x - 3, y - 16]); } } },
  tall: { w: 7, h: 16, draw(x, y, o) { rect(x - 3, y - 11, 7, 12, INK); rect(x - 2, y - 10, 5, 10, o.wall || '#bdb099'); rect(x + 1, y - 10, 2, 10, '#a69a84'); px(x - 1, y - 9, '#33495e'); px(x - 1, y - 6, '#d9b860'); px(x + 1, y - 6, '#33495e'); rect(x - 1, y - 2, 2, 2, '#3a2a1a'); roofRows(x, y - 12, 9, 5, o.roof, o.snow); } },
  long: { w: 15, h: 9, draw(x, y, o) { rect(x - 7, y - 4, 15, 5, INK); rect(x - 6, y - 3, 13, 3, '#a89474'); for (let i = -5; i <= 5; i += 3) rect(x + i, y - 3, 1, 3, '#5a3e26'); rect(x - 8, y - 5, 17, 1, o.roof[1]); rect(x - 7, y - 6, 15, 1, o.roof[0]); rect(x - 6, y - 7, 13, 1, o.snow ? '#e6eaee' : o.roof[1]); if (o.smoke) SMOKE.push([x + 3, y - 8]); } },
  temple: { w: 11, h: 22, draw(x, y, o) { rect(x - 5, y - 7, 11, 8, INK); rect(x - 4, y - 6, 9, 6, '#a7a093'); rect(x + 1, y - 6, 4, 6, '#8c857a'); rect(x - 1, y - 3, 2, 3, '#3a2a1a'); roofRows(x, y - 8, 13, 4, ROOFS.lead, o.snow); rect(x - 2, y - 17, 4, 7, INK); rect(x - 1, y - 16, 2, 6, '#a7a093'); px(x - 1, y - 14, '#2b2520'); for (let k = 0; k < 4; k++) rect(x - 1 + Math.floor(k / 2), y - 18 - k, Math.max(1, 3 - k), 1, '#4b4f55'); px(x, y - 22, '#d9b860'); } },
  windmill: { w: 7, h: 14, draw(x, y) { rect(x - 3, y - 8, 7, 9, INK); rect(x - 2, y - 7, 5, 7, '#b8a27a'); rect(x + 1, y - 7, 2, 7, '#9d885f'); roofRows(x, y - 9, 7, 3, ROOFS.shingle, false); MILLS.push([x, y - 9]); } },
  well: { w: 4, h: 5, draw(x, y) { rect(x - 2, y - 2, 4, 3, '#6e675d'); rect(x - 1, y - 1, 2, 1, '#26392f'); rect(x - 2, y - 5, 1, 3, '#4a3220'); rect(x + 1, y - 5, 1, 3, '#4a3220'); rect(x - 2, y - 5, 4, 1, '#5a3e26'); } },
  hay: { w: 4, h: 3, draw(x, y) { rect(x - 2, y - 1, 4, 2, '#a88f42'); rect(x - 1, y - 2, 2, 1, '#c2a650'); } },
  skhouse: { w: 13, h: 8, draw(x, y, o) { rect(x - 6, y - 3, 13, 4, INK); rect(x - 5, y - 2, 11, 2, '#7a6a52'); rect(x - 7, y - 4, 15, 1, ROOFS.turf[1]); rect(x - 6, y - 5, 13, 1, o.snow ? '#e6eaee' : ROOFS.turf[0]); rect(x - 4, y - 6, 9, 1, o.snow ? '#d6dce0' : ROOFS.turf[1]); px(x - 7, y - 5, '#5a3e26'); px(x + 7, y - 5, '#5a3e26'); if (o.smoke) SMOKE.push([x, y - 7]); } },
};
// Scale-aware building helpers: k (0.6 to 1) shrinks the bigger pieces a little for the world map.
function tower(x, y, h, o) {
  const st = o.stone || ['#9a948a', '#7c766c'];
  rect(x - 2, y - h, 5, h + 1, INK); rect(x - 1, y - h + 1, 3, h, st[0]); px(x + 1, y - h + 1, st[1]);
  for (let k = 0; k < 4; k++) rect(x - 2 + k, y - h - k - 1, Math.max(1, 5 - 2 * k), 1, o.snow && k > 1 ? '#e6eaee' : k % 2 ? (o.cap || '#3e4a5a') : (o.cap2 || '#333d4b'));
  px(x, y - h + 4, '#d9b860');
}
function castle(x, y, o) {
  const st = o.stone || ['#9a948a', '#7c766c']; const big = o.big;
  const hw = big ? 12 : 9;
  rect(x - hw, y + 1, hw * 2 + 1, 2, '#0e0a06', 0.35);
  rect(x - hw + 1, y - 8, hw * 2 - 1, 9, INK); rect(x - hw + 2, y - 7, hw * 2 - 3, 8, st[0]); rect(x + 2, y - 7, hw - 3, 8, st[1]);
  for (let i = -hw + 2; i <= hw - 2; i += 2) rect(x + i, y - 9, 1, 1, st[0]);
  rect(x - 2, y - 4, 5, 5, INK); rect(x - 1, y - 3, 3, 4, '#3a2a1a');
  tower(x - hw + 1, y, 12, o); tower(x + hw - 1, y, 12, o);
  const kh = big ? 20 : 16;
  rect(x - 5, y - kh, 11, kh - 6, INK); rect(x - 4, y - kh + 1, 9, kh - 7, st[0]); rect(x + 1, y - kh + 1, 4, kh - 7, st[1]);
  for (let i = -4; i <= 4; i += 2) rect(x + i, y - kh - 1, 1, 1, st[0]);
  if (o.snow) rect(x - 5, y - kh, 11, 1, '#e6eaee');
  px(x - 2, y - kh + 4, '#d9b860'); px(x + 2, y - kh + 4, '#2b2520'); px(x - 2, y - kh + 8, '#2b2520'); px(x + 2, y - kh + 8, '#d9b860');
  rect(x, y - kh - 7, 1, 6, '#3a2a1a'); BANNERS.push([x + 1, y - kh - 7, o.flag]);
  SMOKE.push([x - 3, y - kh - 1]);
}
function manor(x, y, o) {
  const st = o.stone || ['#9a948a', '#7c766c'];
  rect(x - 9, y + 1, 19, 2, '#0e0a06', 0.35);
  rect(x - 8, y - 6, 17, 7, INK); rect(x - 7, y - 5, 15, 6, st[0]); rect(x + 2, y - 5, 6, 6, st[1]);
  for (let i = -7; i <= 7; i += 2) rect(x + i, y - 7, 1, 1, st[0]);
  rect(x - 1, y - 3, 3, 4, '#3a2a1a');
  const tw = (tx) => { rect(tx - 2, y - 10, 5, 11, INK); rect(tx - 1, y - 9, 3, 10, st[0]); px(tx + 1, y - 9, st[1]); for (let k = 0; k < 3; k++) rect(tx - 1 + k, y - 11 - k, Math.max(1, 3 - 2 * k), 1, k % 2 ? '#7a3226' : '#66291f'); };
  tw(x - 8); tw(x + 8);
  rect(x - 4, y - 16, 9, 11, INK); rect(x - 3, y - 15, 7, 10, st[0]); rect(x + 1, y - 15, 3, 10, st[1]);
  for (let i = -3; i <= 3; i += 2) rect(x + i, y - 17, 1, 1, st[0]);
  px(x - 1, y - 12, '#d9b860'); rect(x, y - 22, 1, 6, '#3a2a1a'); BANNERS.push([x + 1, y - 22, o.flag]); SMOKE.push([x - 2, y - 17]);
}
function keep(x, y, o) { // a fort: a squat tower inside a small wall
  rect(x - 5, y + 1, 11, 1, '#0e0a06', 0.35);
  rect(x - 5, y - 4, 11, 5, INK); rect(x - 4, y - 3, 9, 4, '#8f897f'); for (let i = -4; i <= 4; i += 2) px(x + i, y - 5, '#8f897f');
  rect(x - 2, y - 12, 5, 9, INK); rect(x - 1, y - 11, 3, 8, '#9a948a'); px(x + 1, y - 11, '#7c766c');
  for (let i = -2; i <= 2; i += 2) px(x + i, y - 13, '#9a948a'); if (o.snow) rect(x - 2, y - 12, 5, 1, '#e6eaee');
  px(x, y - 9, '#d9b860'); rect(x, y - 18, 1, 5, '#3a2a1a'); BANNERS.push([x + 1, y - 18, o.flag]);
}
function mageTower(x, y, o) {
  rect(x - 3, y + 1, 7, 1, '#0e0a06', 0.35);
  rect(x - 3, y - 22, 7, 23, INK); rect(x - 2, y - 21, 5, 22, o.stone ? o.stone[0] : '#b7b0a4'); rect(x + 1, y - 21, 2, 22, o.stone ? o.stone[1] : '#958e82');
  for (let k = 0; k < 6; k++) rect(x - 2 + Math.floor(k / 2), y - 23 - k, Math.max(1, 5 - k), 1, k % 2 ? '#3a5a8a' : '#2e4a74');
  px(x - 1, y - 18, '#a8d0ff'); px(x - 1, y - 12, '#d9b860'); px(x + 1, y - 7, '#a8d0ff'); px(x, y - 30, '#e8e4ff');
  SMOKE.push([x, y - 31, 'magic']);
}
function ruins(x, y, o) {
  const st = o.stone || ['#a7a093', '#8c857a'];
  for (const [dx, h] of [[-6, 6], [-3, 9], [1, 4], [4, 7], [7, 3]]) { rect(x + dx, y - h, 2, h + 1, INK); rect(x + dx, y - h + 1, 1, h, st[0]); }
  rect(x - 7, y, 16, 1, st[1]); px(x - 1, y - 1, st[0]); px(x + 3, y - 1, st[1]);
}
function elvenSpires(x, y, o, n = 3) {
  rect(x - 8, y + 1, 17, 1, '#0e0a06', 0.3);
  for (let k = 0; k < n; k++) {
    const tx = x - 6 + k * 6; const h = 12 + ((k * 7) % 3) * 4;
    rect(tx - 1, y - h, 3, h + 1, '#e8e2d4'); px(tx + 1, y - h + 2, '#c9c1b0'); px(tx, y - h - 1, '#e8e2d4'); px(tx, y - h - 2, '#d9b860');
    if (o.broken && k === 1) rect(tx - 1, y - h, 3, 4, SEAS.grass[0]);
  }
  rect(x - 7, y - 3, 15, 4, '#d8d0c0'); rect(x - 7, y - 3, 15, 1, '#efe9dc');
}
function bigTree(x, y) { // Duén Canell: the great tree of the dryads
  rect(x - 1, y - 10, 3, 11, '#5a3e26'); px(x - 2, y, '#5a3e26'); px(x + 2, y, '#5a3e26');
  const col = SEAS.leaves ? SEAS.leaves[1] : '#4a3b2d';
  for (let k = 0; k < 9; k++) { const w = [5, 9, 13, 15, 15, 13, 11, 7, 3][k]; rect(x - Math.floor(w / 2), y - 22 + k + 1, Math.ceil(w / 2), 1, shade(col, 0.1)); rect(x - Math.floor(w / 2) + Math.ceil(w / 2), y - 22 + k + 1, Math.floor(w / 2), 1, shade(col, -0.08)); }
  px(x - 3, y - 16, '#e8e4c8'); px(x + 2, y - 18, '#e8e4c8');
}
function dwarfGate(x, y) { // a great door cut into the mountain, with a forge glowing in it
  rect(x - 7, y - 10, 15, 11, '#5a5f66'); rect(x - 6, y - 9, 13, 10, '#6e737a'); rect(x - 3, y - 7, 7, 8, INK); rect(x - 2, y - 6, 5, 7, '#2a1a10');
  rect(x - 7, y - 11, 15, 1, '#8a8f96'); px(x - 5, y - 6, '#a0a6ad'); px(x + 5, y - 6, '#a0a6ad');
  FORGES.push([x, y - 2]); SMOKE.push([x + 4, y - 12]); SMOKE.push([x - 4, y - 12]);
}
function palisade(x, y, r) { for (let a = 0; a < Math.PI * 2; a += 0.22) { const xx = x + Math.cos(a) * r; const yy = y + Math.sin(a) * r * 0.7; rect(xx, yy - 2, 1, 3, '#5a3e26'); px(xx, yy - 3, '#7a5a36'); } }
function wallRing(x, y, r, col = '#6c665c') { for (let a = 0; a < Math.PI * 2; a += 0.06) { const xx = x + Math.cos(a) * r; const yy = y + Math.sin(a) * r * 0.75 + 2; rect(xx, yy - 1, 1, 2, col); px(xx, yy - 2, '#8a847a'); } }
function boat(x, y, sail) { rect(x - 3, y, 7, 1, '#4a3220'); rect(x - 2, y + 1, 5, 1, '#3a2818'); rect(x, y - 5, 1, 5, '#3a2a1a'); rect(x - 2, y - 4, 2, 3, sail || '#d8d0bc'); }
function docks(p, rand) { // a jetty or two and boats, on the side facing the sea
  let best = null;
  for (let a = 0; a < Math.PI * 2; a += 0.2) for (let r = 4; r < 24; r += 2) { const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r); if (inMap(x, y) && (SEA[idx(x, y)] || RIVER_CENTRE[idx(x, y)])) { if (!best || r < best.r) best = { x, y, a, r }; break; } }
  if (!best) return;
  for (let k = 0; k < 2; k++) { const x = best.x + Math.round(Math.cos(best.a + 1.57) * (k * 6 - 3)); const y = best.y + Math.round(Math.sin(best.a + 1.57) * (k * 6 - 3)); for (let j = 0; j < 5; j++) px(x + Math.round(Math.cos(best.a) * j), y + Math.round(Math.sin(best.a) * j), '#6a4a2a'); }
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
const pickRoof = (rand, set) => ROOFS[set[Math.floor(rand() * set.length)]];
function clusterSpots(p, rand, list, radius, reserved) {
  const placed = reserved.slice(); const out = [];
  const free = (x, y, w, h) => placed.every((q) => Math.abs(q.x - x) * 2 > q.w + w + 1 || Math.abs(q.y - y) * 2 > q.h + h - 2);
  for (const [kind, opts] of list) {
    const b = B[kind];
    for (let t = 0; t < 60; t++) {
      const a = rand() * Math.PI * 2; const r = Math.sqrt(rand()) * radius;
      const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r * 0.8 + 3);
      if (!inMap(x, y) || SEA[idx(x, y)] || LAKE[idx(x, y)] || RIVER_CENTRE[idx(x, y)]) continue;
      if (!free(x, y - b.h / 2, b.w, b.h)) continue;
      const q = { x, y: y - b.h / 2, w: b.w, h: b.h }; placed.push(q); out.push({ x, by: y, draw: (o) => b.draw(x, y, { ...o, ...opts }) });
      break;
    }
  }
  return out;
}
const isCoastal = (p) => { for (let a = 0; a < 6.28; a += 0.4) for (let r = 4; r < 18; r += 3) { const x = Math.round(p.x + Math.cos(a) * r); const y = Math.round(p.y + Math.sin(a) * r); if (inMap(x, y) && SEA[idx(x, y)]) return true; } return false; };
// Every building as a sprite with a base y, so they sort in with the trees and mountains.
function buildingSprites(rand) {
  const out = [];
  for (const p of PLACES) {
    const flag = FLAG[p.r] || FLAG.south; const snow = snowAt(p.x, p.y) > 0.45;
    const o = { flag, snow };
    const houses = (n, set, wall) => { const l = []; for (let i = 0; i < n; i++) l.push([rand() < 0.4 ? 'tall' : rand() < 0.6 ? 'house' : 'cottage', { roof: pickRoof(rand, set), smoke: rand() < 0.4, wall }]); return l; };
    const add = (by, fn) => out.push({ x: p.x, by, draw: fn });
    const coastal = isCoastal(p);
    switch (p.k) {
      case 'capital': case 'city': case 'palace': {
        const big = p.k !== 'city'; const R = big ? 14 : 10;
        const set = p.k === 'palace' ? ['blue', 'tile'] : p.r === 'kovir' ? ['slate', 'blue', 'lead'] : ['tile', 'slate', 'lead', 'tile'];
        const wall = p.k === 'palace' ? '#e8e2d4' : undefined;
        const list = houses(big ? 14 : 9, set, wall); list.push(['temple', {}]);
        out.push(...clusterSpots(p, rand, list, R, [{ x: p.x, y: p.y - 12, w: big ? 27 : 21, h: 28 }]));
        add(p.y + 2.5, () => wallRing(p.x, p.y, R + 2));
        const stone = p.k === 'palace' ? ['#e8e2d4', '#c9c1b0'] : p.r === 'kovir' ? ['#a8a8b4', '#888896'] : undefined;
        add(p.y + 2, () => castle(p.x, p.y + 2, { ...o, big, stone, cap: p.k === 'palace' ? '#3a5a8a' : undefined, cap2: p.k === 'palace' ? '#2e4a74' : undefined }));
        if (coastal || p.n === 'Oxenfurt') add(p.y + 30, () => docks(p, rand));
        if (p.n === 'Lan Exeter') add(p.y + 3, () => { for (let k = -10; k <= 10; k += 5) rect(p.x + k, p.y - 8, 1, 18, '#2f6676'); });
        break;
      }
      case 'town': case 'dwarftown': {
        const set = p.k === 'dwarftown' ? ['slate', 'lead'] : ['tile', 'shingle', 'slate', 'thatch'];
        const list = [['temple', {}], ...houses(6, set)]; list.push(['well', {}]); if (rand() < 0.5 && p.y > 150) list.push(['windmill', {}]);
        out.push(...clusterSpots(p, rand, list, 8, []));
        if (p.k === 'dwarftown') add(p.y + 2, () => { wallRing(p.x, p.y, 9, '#6e737a'); FORGES.push([p.x + 3, p.y]); });
        if (coastal) add(p.y + 30, () => docks(p, rand));
        break;
      }
      case 'village': case 'hamlet': {
        const n = p.k === 'village' ? 4 : 2;
        const list = []; for (let i = 0; i < n; i++) list.push([rand() < 0.7 ? 'hut' : 'cottage', { roof: pickRoof(rand, ['thatch', 'shingle']), smoke: rand() < 0.6 }]);
        if (p.k === 'village') { list.push(['hay', {}]); if (rand() < 0.5 && p.y > 150 && !snow) list.push(['windmill', {}]); }
        out.push(...clusterSpots(p, rand, list, p.k === 'village' ? 6 : 4, []));
        if (coastal && p.k === 'village') add(p.y + 30, () => docks(p, rand));
        break;
      }
      case 'castle': add(p.y, () => manor(p.x, p.y, o)); out.push(...clusterSpots({ x: p.x, y: p.y + 6 }, rand, [['hut', { smoke: true }], ['hut', {}]], 7, [{ x: p.x, y: p.y - 8, w: 19, h: 20 }])); break;
      case 'fort': add(p.y, () => keep(p.x, p.y, o)); break;
      case 'tower': add(p.y, () => mageTower(p.x, p.y, o)); break;
      case 'aretuza': add(p.y, () => { mageTower(p.x, p.y, o); mageTower(p.x + 4, p.y + 2, { stone: ['#a7a093', '#8c857a'] }); }); break;
      case 'temple': add(p.y, () => B.temple.draw(p.x, p.y, o)); out.push(...clusterSpots({ x: p.x, y: p.y + 4 }, rand, [['cottage', { roof: ROOFS.shingle, smoke: true }]], 6, [{ x: p.x, y: p.y - 10, w: 11, h: 22 }])); break;
      case 'ruin': add(p.y, () => ruins(p.x, p.y, o)); break;
      case 'prison': add(p.y, () => { palisade(p.x, p.y, 9); B.long.draw(p.x - 2, p.y, { roof: ROOFS.shingle, snow }); keep(p.x + 7, p.y - 3, o); }); break;
      case 'witcher': add(p.y, () => witcherKeep(p.x, p.y)); break;
      case 'villa': add(p.y, () => { B.house.draw(p.x, p.y, { roof: ROOFS.tile, wall: '#ece4d2', smoke: true }); B.tall.draw(p.x + 6, p.y + 1, { roof: ROOFS.tile, wall: '#ece4d2' }); }); break;
      case 'dwarf': add(p.y, () => dwarfGate(p.x, p.y)); break;
      case 'elf': add(p.y, () => bigTree(p.x, p.y)); break;
      case 'elfcity': add(p.y, () => elvenSpires(p.x, p.y, o, 4)); break;
      case 'elftower': add(p.y, () => { mageTower(p.x, p.y, { stone: ['#e8e2d4', '#c9c1b0'] }); }); break;
      case 'skcastle': add(p.y, () => { manor(p.x, p.y, { ...o, stone: ['#8a8f8c', '#6e7370'] }); }); out.push(...clusterSpots({ x: p.x, y: p.y + 5 }, rand, [['skhouse', { snow, smoke: true }], ['skhouse', { snow }]], 6, [{ x: p.x, y: p.y - 8, w: 19, h: 20 }])); add(p.y + 30, () => docks(p, rand)); break;
      case 'longhouse': out.push(...clusterSpots(p, rand, [['skhouse', { snow, smoke: true }], ['skhouse', { snow }]], 4, [])); add(p.y + 30, () => docks(p, rand)); break;
      case 'landmark': add(p.y, () => landmark(p)); break;
      default: add(p.y, () => B.hut.draw(p.x, p.y, o));
    }
  }
  return out;
}
function witcherKeep(x, y) {
  const st = ['#8f897f', '#6f6a62'];
  rect(x - 13, y + 1, 27, 2, '#0e0a06', 0.35);
  rect(x - 12, y - 6, 25, 7, INK); rect(x - 11, y - 5, 23, 6, st[0]); rect(x + 3, y - 5, 9, 6, st[1]);
  for (let i = -11; i <= 11; i += 2) if (i < -2 || i > 3) rect(x + i, y - 7, 1, 1, st[0]);
  rect(x - 2, y - 6, 5, 3, '#4a4038');
  rect(x - 6, y - 24, 9, 19, INK); rect(x - 5, y - 23, 7, 18, st[0]); rect(x, y - 23, 2, 18, st[1]);
  for (let i = -5; i <= 1; i += 2) rect(x + i, y - 25, 1, 1, st[0]);
  px(x - 3, y - 19, '#2b2520'); px(x - 3, y - 13, '#d9b860'); px(x, y - 16, '#2b2520');
  rect(x + 6, y - 14, 5, 9, INK); rect(x + 7, y - 13, 3, 8, st[1]);
  if (snowAt(x, y) > 0.3) { rect(x - 6, y - 25, 9, 1, '#e6eaee'); rect(x - 12, y - 7, 6, 1, '#e6eaee'); }
  SMOKE.push([x - 3, y - 26]);
}
function landmark(p) {
  if (/Tree/.test(p.n)) { tree(p.x, p.y, -0.05, 0, false, 'dead'); rect(p.x + 2, p.y - 5, 1, 3, '#8a7a5a'); return; }
  if (/Mountain/.test(p.n)) { for (const [dx, dy] of [[-4, 0], [-2, -2], [2, -2], [4, 0], [0, -3]]) { rect(p.x + dx, p.y + dy - 3, 1, 3, '#8a847a'); px(p.x + dx, p.y + dy - 4, '#b0aaa0'); } return; }
  if (/Isle/.test(p.n)) { ruins(p.x, p.y, {}); return; }
  rect(p.x - 1, p.y - 3, 3, 4, '#8a847a');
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
  ground(step(1)); yield 'fields';
  landUse(step(2)); borders(); rivers(); roads(); yield 'woods';
  const sprites = [];
  // mountains and hills
  RANGES.forEach((r, k) => {
    const rand = rng(500 + k * 31); const h = r.h;
    let x0 = W; let y0 = H; let x1 = 0; let y1 = 0; for (const [x, y] of r.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (r.look === 'gorgon') { const cx = (x0 + x1) / 2; sprites.push({ x: cx, by: y1, draw: () => mountain(cx * D, y1 * D, h * D, rand, 'gorgon', 0.32, false) }); return; }
    const sx = h * 0.95; const sy = h * 0.5;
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
      sprites.push({ x: ix, by: iy, draw: () => mountain(ix * D, iy * D, hh * D, rr, r.look, sn, false) });
    }
  });
  HILLS.forEach(([cx, cy, rx, ry], k) => {
    const rand = rng(900 + k);
    const n = Math.max(2, Math.round((rx * ry) / 40));
    for (let i = 0; i < n; i++) { const a = rand() * 6.283; const rr = Math.sqrt(rand()); const x = Math.round(cx + Math.cos(a) * rr * rx); const y = Math.round(cy + Math.sin(a) * rr * ry); if (!inMap(x, y) || SEA[idx(x, y)] || RIVER[idx(x, y)] || CLEAR[idx(x, y)]) continue; const h = 4 + rand() * 4; const r2 = rng(Math.floor(rand() * 1e9)); sprites.push({ x, by: y, draw: () => mountain(x * D, y * D, h * D, r2, 'amell', 0, true) }); }
  });
  const trees = treeSpots(step(9));
  for (const [x, y, k, t] of trees) { const sn = snowAt(x, y) > 0.35; sprites.push({ x, by: y, draw: () => tree(x, y, t, 0, sn, k) }); }
  sprites.push(...buildingSprites(step(7)));
  yield 'building';
  sprites.sort((a, b) => a.by - b.by || a.x - b.x);
  for (let i = 0; i < sprites.length; i++) { sprites[i].draw({}); if (i % 20000 === 19999) yield 'building'; }
  yield 'finishing';
  const ctx = canvas.getContext('2d');
  canvas.width = FW; canvas.height = FH;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(BUF.buffer), FW, FH), 0, 0);
  return { smoke: SMOKE.slice(), banners: BANNERS.slice(), mills: MILLS.slice(), forges: FORGES.slice(), ships: SHIPS_AT.slice() };
}
export const WHIRL = WHIRLPOOL;
export const MARSH_LIST = MARSHES;
export function seasonOf(name) { return SEASONS[name] || SEASONS.summer; }
