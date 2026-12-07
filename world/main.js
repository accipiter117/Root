// The world map viewer: pan and zoom over the painted Continent, with the living layer
// (water, smoke, banners, ships, clouds, birds and dragons) and the names on top.
import { shade, shipSprite, mirror } from './ship.js';
import * as SW from './sprites/water.js';
import * as SV from './sprites/living.js';
import { W, H, D, FW, FH, TILE, TCOLS, SWAY_SEQ, indexTiles, tilePixels, paintSteps, SEASON_NAMES, SEA, LAKE, RIVER_PTS, isSea, hash, rng, WHIRL, MARSH_LIST, seasonOf, placeSize, SMALL_KEEPS } from './paint.js';
import { PLACES, REGION_LABELS, FEATURE_LABELS, HOME, RANGES } from './world-data.js';
import { buildRegions, FACTION_STYLE } from './regions.js';
import { regionAt } from './paint.js';
import { TREES_3D } from './treepref.js';
import { SUIT_ICONS, SUIT_COLOURS } from '../witcher/icons.js';
import * as A_NIL from '../witcher/sprites/nilfgaard.js';
import * as A_RED from '../witcher/sprites/redania.js';
import * as A_SCO from '../witcher/sprites/scoiatael.js';
import * as A_WIT from '../witcher/sprites/witchers.js';
import * as A_GUI from '../witcher/sprites/guilds.js';
import * as A_CHU from '../witcher/sprites/church.js';
import * as A_MAH from '../witcher/sprites/mahakam.js';
import * as A_SKE from '../witcher/sprites/skellige.js';

// The page wiring (input, buttons, the Regions view, names) runs only on the standalone world map.
// The campaign game hosts the same map as its scenery: init({ canvas, view }) with view() giving the
// camera every frame, and none of the page's own controls.
let view = null; let ctx = null; let HOST = null; let raf = 0;
let art = null; // the painted season on screen (a canvas or a decoded image)
let prevArt = null; let fadeT0 = 0; // the season fading out
// A held crossfade (the prologue's winter to spring): the old season stays over the new one at 1 - mixT,
// and mixT eases towards mixTo as the story goes on (seasonHold, seasonMix, seasonMixEnd).
let mixT = null; let mixTo = 0; let mixRate = 0.12; let holdMix = false; let mixLast = 0;
let status = { hidden: true, textContent: '' };
let live = null; // smoke, banners, mills, forges, ships from the painter
let season = 'summer';
if (!SEASON_NAMES.includes(season)) season = 'summer';

// ---------------- Camera ----------------
let sw = 0; let sh = 0; let dpr = 1;
const cam = { x: 0, y: 0, s: 1 }; // top-left in art pixels, s = screen px per art px
let sMin = 0.2; const sMax = 12;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  sw = HOST ? view.clientWidth : window.innerWidth; sh = HOST ? view.clientHeight : window.innerHeight;
  view.width = Math.round(sw * dpr); view.height = Math.round(sh * dpr);
  view.style.width = sw + 'px'; view.style.height = sh + 'px';
  sMin = Math.min(sw / W, sh / H);
}
function frame(x0, y0, x1, y1, fill) { const c = Math.min(sw / (x1 - x0), sh / (y1 - y0)); const s = fill ? Math.min(Math.max(sw / (x1 - x0), sh / (y1 - y0)), c * 1.6) : c; cam.s = s; cam.x = (x0 + x1) / 2 - sw / s / 2; cam.y = (y0 + y1) / 2 - sh / s / 2; clamp(); }
function clamp() {
  cam.s = Math.max(sMin, Math.min(sMax, cam.s));
  const vw = sw / cam.s; const vh = sh / cam.s;
  cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, cam.x));
  cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, cam.y));
}
function zoomAt(f, mx, my) { const ax = cam.x + mx / cam.s; const ay = cam.y + my / cam.s; cam.s *= f; clamp(); cam.x = ax - mx / cam.s; cam.y = ay - my / cam.s; clamp(); }
// ---------------- Seasons: painted once, then kept in the browser ----------------
// A season takes a second or two to paint, so each one is painted once in the background and kept:
// in memory for this visit (laptops keep every season ready to show; phones keep them compressed)
// and in the browser's own storage (IndexedDB) for the next visit, so changing season is instant.
// The stored copies are tied to a fingerprint of the map's source files and repainted when they change.
const KEEP = !matchMedia('(pointer: coarse)').matches;
const SEAS = {}; // name -> { name, ops, refs, live, bitmap?, artBlob?, groundBlob?, ground? }
let shown = null; // the season record on screen
let want = season; // the season asked for
let VER = '';
async function sourceVersion() {
  const files = ['paint.js', 'world-data.js', 'geo-data.js', 'regions-data.js', 'sprites/buildings.js', 'sprites/mountains.js', 'sprites/trees.js', 'sprites/trees-old.js', 'treepref.js', 'sprites/water.js', 'sprites/novigrad.js', 'sprites/landmarks.js'];
  let h = 2166136261;
  for (const f of files) {
    try { const t = await (await fetch(new URL(f, import.meta.url))).text(); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } } catch { return ''; }
  }
  return 'v' + (h >>> 0).toString(36) + (SMALL_KEEPS ? '' : 'b') + (TREES_3D ? 't3' : 'tp'); // ?bigkeeps and each tree look keep their own copies
}
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res) => { try { const r = indexedDB.open('continent-map', 1); r.onupgradeneeded = () => r.result.createObjectStore('seasons'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } });
  return dbp;
}
async function idb(mode, fn) {
  const d = await db(); if (!d) return null;
  return new Promise((res) => { try { const tx = d.transaction('seasons', mode); const q = fn(tx.objectStore('seasons')); tx.oncomplete = () => res(q ? q.result : null); tx.onerror = tx.onabort = () => res(null); } catch { res(null); } });
}
const idbGet = (k) => idb('readonly', (st) => st.get(k));
const idbPut = (k, v) => idb('readwrite', (st) => { st.put(v, k); return null; });
const idbPrune = () => idb('readwrite', (st) => { const q = st.getAllKeys(); q.onsuccess = () => q.result.forEach((k) => { if (!String(k).startsWith(VER + '|')) st.delete(k); }); return null; });
const toBlob = (c) => new Promise((res) => c.toBlob(res));
async function groundBlob(px) { const c = document.createElement('canvas'); c.width = FW; c.height = FH; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer, px.byteOffset, px.length * 4), FW, FH), 0, 0); return toBlob(c); }
async function groundPixels(blob) { const bm = await createImageBitmap(blob); const c = document.createElement('canvas'); c.width = FW; c.height = FH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); bm.close?.(); return new Uint32Array(g.getImageData(0, 0, FW, FH).data.buffer); }

// Painting, one season at a time, a slice at a time so the map keeps moving.
let job = null; const queue = [];
function startJob(name, fg) { const canvas = document.createElement('canvas'); job = { name, gen: paintSteps(name, canvas), canvas, fg }; pump(job); }
function pump(me) {
  if (job !== me) return;
  const t0 = performance.now(); let r;
  do { r = me.gen.next(); } while (!r.done && performance.now() - t0 < (me.fg ? 30 : 8));
  // the season on screen is painted flat out; the others only in the browser's idle moments, so play stays smooth
  if (!r.done) { if (me.fg || typeof requestIdleCallback !== 'function') setTimeout(() => pump(me), me.fg ? 0 : 12); else requestIdleCallback(() => pump(me), { timeout: 2000 }); return; }
  job = null; finished(me.name, me.canvas, r.value);
}
function nextJob() { if (job) return; let n; while ((n = queue.shift())) if (!SEAS[n]) { startJob(n, false); return; } }
async function finished(name, canvas, res) {
  const rec = { name, ops: res.ops, refs: res.refs, live: res.live, bitmap: canvas, ground: res.ground };
  SEAS[name] = rec;
  if (name === want) swapArt(rec);
  rec.artBlob = await toBlob(canvas);
  rec.groundBlob = await groundBlob(res.ground);
  if (VER) idbPut(VER + '|' + name, { art: rec.artBlob, ground: rec.groundBlob, ops: rec.ops.buffer, refs: rec.refs, live: rec.live });
  if (rec !== shown) { rec.ground = null; if (!KEEP) rec.bitmap = null; }
  nextJob();
}
function setButtons(name) { if (HOST) return; document.querySelectorAll('#seasons button').forEach((b) => b.classList.toggle('on', b.dataset.s === name)); }
async function choose(name) {
  want = name; setButtons(name);
  const rec = SEAS[name];
  if (rec) {
    if (!rec.bitmap) { const bm = await createImageBitmap(rec.artBlob); if (want !== name) { bm.close?.(); return; } rec.bitmap = bm; }
    swapArt(rec); return;
  }
  if (job && job.name === name) { job.fg = true; status.hidden = false; return; }
  if (job) { job.gen.return(); queue.unshift(job.name); job = null; }
  status.textContent = 'Painting the Continent…'; status.hidden = false;
  startJob(name, true);
}
function swapArt(rec) {
  const old = shown;
  prevArt = art; fadeT0 = performance.now();
  const held = holdMix && prevArt; holdMix = false; mixT = held ? 0 : null; mixLast = performance.now();
  art = rec.bitmap; shown = rec; if (!held) season = rec.name; live = rec.live; status.hidden = true; // held: the weather turns half way
  if (HOST && HOST.onReady) { const f = HOST.onReady; HOST.onReady = null; f(); } // the game hides its board until the map is there
  if (old && old !== rec) { old.ground = null; if (!KEEP) old.bitmap = null; }
  TILES.clear(); gusts.length = 0;
  if (!rec.tiles) indexTiles(rec);
  if (!rec.ground && rec.groundBlob) groundPixels(rec.groundBlob).then((px) => { if (shown === rec) rec.ground = px; });
  makeClouds();
}
async function start() {
  VER = await sourceVersion();
  if (VER) {
    idbPrune();
    await Promise.all(SEASON_NAMES.map(async (n) => { const v = await idbGet(VER + '|' + n); if (v && v.art && v.ground) SEAS[n] = { name: n, artBlob: v.art, groundBlob: v.ground, ops: new Int32Array(v.ops), refs: v.refs, live: v.live }; }));
  }
  await choose(want);
  for (const n of [...SEASON_NAMES.slice(SEASON_NAMES.indexOf(want) + 1), ...SEASON_NAMES]) if (!SEAS[n] && n !== want && !queue.includes(n)) queue.push(n);
  nextJob();
}

// ---------------- Wind in the trees ----------------
// Every tree has a gentle idle sway of its own (rest, lean, rest, lean the other way), at its own pace
// and out of step with its neighbours. On top of that the wind blows: a soft, ever-changing field of
// gusts drifts across the map, its direction and strength wandering over the minutes, and where it is
// strong the trees lean downwind together. Each tree has its own threshold, so a gust's edge is
// ragged, never a shape. The leaning poses come from tiles redrawn with all their trees leaning
// (TILES); each frame only the boxes of the trees in that pose are cut out of them.
const TILES = new Map(); const TILE_MAX = 420;
const gusts = []; // (kept for __world: the wind is a field now, not a list of gusts)
let swayTick = -1; let swayLast = 0; let windLast = 0; let windClock = 0; let windOff = [0, 0];
let swayPaths = new Map(); let swaySeason = null;
const TA = TILE / D; // a tile's size in art pixels
function tileCanvas(t, pose, make) {
  const key = t * 4 + pose; let c = TILES.get(key);
  if (c) { TILES.delete(key); TILES.set(key, c); return c; }
  if (!make) return null;
  const tp = tilePixels(shown, t, pose);
  c = document.createElement('canvas'); c.width = tp.w; c.height = tp.h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(tp.px.buffer), tp.w, tp.h), 0, 0);
  c.tx = tp.x; c.ty = tp.y;
  TILES.set(key, c); if (TILES.size > TILE_MAX) TILES.delete(TILES.keys().next().value);
  return c;
}
function tilesUnder(x0, y0, x1, y1) {
  const vx0 = Math.max(x0, cam.x); const vx1 = Math.min(x1, cam.x + sw / cam.s); const vy0 = Math.max(y0, cam.y); const vy1 = Math.min(y1, cam.y + sh / cam.s);
  const out = []; if (vx0 >= vx1 || vy0 >= vy1) return out;
  for (let ty = Math.max(0, Math.floor(vy0 / TA)); ty <= Math.floor(vy1 / TA); ty++) for (let tx = Math.max(0, Math.floor(vx0 / TA)); tx <= Math.min(TCOLS - 1, Math.floor(vx1 / TA)); tx++) { const t = ty * TCOLS + tx; if (shown.treeTiles.has(t)) out.push(t); }
  return out;
}
// Smooth value noise (0 to 1) for the gust field.
function vnoise(x, y, s) {
  const ix = Math.floor(x); const iy = Math.floor(y); const fx = x - ix; const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s); const b = hash(ix + 1, iy, s); const c = hash(ix, iy + 1, s); const d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// The wind now: which way it blows (an angle that wanders), how hard, and how far the gusts have travelled.
function windState(sec) {
  const ang = 0.35 * Math.sin(sec / 47) + 0.25 * Math.sin(sec / 19 + 1.3) + (Math.sin(sec / 131) > 0.55 ? Math.PI : 0); // mostly from the west, now and then turning round
  const speed = 7 + 5 * (0.5 + 0.5 * Math.sin(sec / 23 + 0.7)); // art pixels a second
  const gust = 0.45 + 0.35 * Math.sin(sec / 31) + 0.2 * Math.sin(sec / 11 + 2); // blustery spells and calm ones
  return { ang, speed, gust };
}
// At rest most trees stand still: in each little cluster of the wood one tree in about twenty-four sways for
// a few seconds, then another in that cluster takes over (each cluster switching at its own time).
const IDLE_N = 24; // at rest, one tree in this many sways (Matthew, Dec 2026: was 8)
const IDLE = [0, 1, 0, 2]; // the active tree's sway: rest, lean, rest, lean the other way
function idleLean(ax, ay, h, tick, hf, steps = IDLE) {
  const cx = (ax / 12) | 0; const cy = (ay / 10) | 0;
  const ph = (hf(cx, cy, 77) * 16) | 0; const win = Math.floor((tick + ph) / 16); // about four seconds a turn
  if (((h * IDLE_N) | 0) !== ((hf(cx, cy, 300 + win) * IDLE_N) | 0)) return 0;
  return steps[(Math.floor((tick + ph) / 2)) % steps.length];
}
function treePose(x, y, ws) {
  const ax = (x / D) | 0; const ay = (y / D) | 0; const h = hash(ax, ay, 71);
  // the gust field: two layers of soft noise drifting downwind, broken up so no blob has a clean edge
  const gx = ax - windOff[0]; const gy = ay - windOff[1];
  const f = 0.65 * vnoise(gx / 70, gy / 48, 5) + 0.35 * vnoise(gx / 23, gy / 17, 9);
  const strong = f * (0.6 + ws.gust * 0.7) - (0.42 + h * 0.3); // each tree gives way at its own point
  const down = Math.cos(ws.ang) >= 0 ? 1 : 2;
  if (strong > 0) return (swayTick + ((h * 7) | 0)) % (strong > 0.12 ? 5 : 3) === 0 ? 0 : down; // bent over, now and then springing back
  return idleLean(ax, ay, h, swayTick, hash);
}
function wind(g, now) {
  const dt = Math.min(100, now - (windLast || now)); windLast = now;
  if (!shown || !shown.ground || !shown.tiles || !shown.treeBoxes) return;
  const on = cam.s >= 1; // further out a one-pixel lean can't be seen
  if (!on) return;
  windClock += dt / 1000;
  const ws = windState(windClock);
  windOff[0] += Math.cos(ws.ang) * ws.speed * (dt / 1000); windOff[1] += Math.sin(ws.ang) * ws.speed * 0.6 * (dt / 1000);
  const tiles = tilesUnder(cam.x, cam.y, cam.x + sw / cam.s, cam.y + sh / cam.s);
  // fill in the leaning tiles for what's in view, a few at a time
  const t0 = performance.now();
  for (const t of tiles) for (const p of [1, 2]) { if (performance.now() - t0 > 8) break; tileCanvas(t, p, true); }
  // work out every tree's pose a few times a second, as two clip paths per tile
  if (now - swayLast > 230 || swaySeason !== shown) {
    if (swaySeason !== shown) { for (const v of swayOver.values()) OVER_POOL.push(v); swayOver.clear(); }
    swayTick++; swayLast = now; swaySeason = shown; swayPaths = new Map();
    for (const t of tiles) {
      const b = shown.treeBoxes[t]; if (!b || !b.length) continue;
      const p1 = new Path2D(); const p2 = new Path2D(); let n1 = 0; let n2 = 0;
      for (let k = 0; k < b.length; k += 4) {
        const pose = treePose((b[k] + b[k + 2]) / 2, b[k + 3], ws);
        if (pose === 1) { p1.rect(b[k], b[k + 1], b[k + 2] - b[k], b[k + 3] - b[k + 1]); n1++; } else if (pose === 2) { p2.rect(b[k], b[k + 1], b[k + 2] - b[k], b[k + 3] - b[k + 1]); n2++; }
      }
      swayPaths.set(t, [n1 ? p1 : null, n2 ? p2 : null]);
    }
  }
  // The leaning trees of each tile are cut out once per pose update into one overlay (clipping is slow),
  // and the overlay is all that's drawn each frame. A tile whose leaning pictures weren't made yet is
  // composed again once they are.
  for (const t of tiles) {
    const ps = swayPaths.get(t); if (!ps) continue;
    let o = swayOver.get(t);
    if (!o || o.stamp !== swayTick || o.missing) o = composeOver(t, ps, o);
    if (o && o.any) g.drawImage(o, o.tx, o.ty);
  }
}
const swayOver = new Map(); const OVER_POOL = [];
function composeOver(t, ps, o) {
  const cs = [1, 2].map((p) => (ps[p - 1] ? tileCanvas(t, p, false) : null));
  const ref = cs[0] || cs[1] || tileCanvas(t, 1, false) || tileCanvas(t, 2, false);
  if (!ref) { if (o) { o.any = false; o.missing = true; } return o; }
  if (!o) { o = OVER_POOL.pop() || document.createElement('canvas'); swayOver.set(t, o); if (swayOver.size > 48) { const [k, v] = swayOver.entries().next().value; swayOver.delete(k); OVER_POOL.push(v); } }
  if (o.width !== ref.width || o.height !== ref.height) { o.width = ref.width; o.height = ref.height; }
  o.tx = ref.tx; o.ty = ref.ty; o.stamp = swayTick; o.missing = false; o.any = false;
  const x = o.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, o.width, o.height);
  for (const pose of [1, 2]) {
    const path = ps[pose - 1]; if (!path) continue;
    const c = cs[pose - 1]; if (!c) { o.missing = true; continue; }
    x.save(); x.setTransform(1, 0, 0, 1, -o.tx, -o.ty); x.clip(path); x.drawImage(c, c.tx, c.ty); x.restore(); o.any = true;
  }
  return o;
}

// ---------------- The living layer ----------------
const SEA_GLINT = []; const COAST = [];
for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x++) {
  const i = y * W + x; if (!SEA[i]) continue;
  if (!SEA[i - 1] || !SEA[i + 1] || !SEA[i - W] || !SEA[i + W]) COAST.push(x, y);
}
const RIV = RIVER_PTS.filter((_, i) => i % 1 === 0);
let clouds = []; let flocks = []; let gulls = [];
function cloudSprite(seed, dark) {
  const r = rng(seed); const w = 60 + Math.round(r() * 60); const h = 26 + Math.round(r() * 14);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const blobs = []; for (let i = 0; i < 9; i++) blobs.push([10 + r() * (w - 20), h * 0.55 + (r() - 0.5) * h * 0.35, 7 + r() * 9]);
  const disc = (gg, x, y, rr) => { gg.beginPath(); gg.arc(x, y, rr, 0, 7); gg.fill(); };
  g.fillStyle = dark ? '#7f878e' : '#a9b0b6'; for (const [x, y, rr] of blobs) disc(g, x, y + 2, rr);
  g.fillStyle = dark ? '#a3abb2' : '#d3d8dc'; for (const [x, y, rr] of blobs) disc(g, x - 1, y, rr - 1.5);
  const s = document.createElement('canvas'); s.width = w; s.height = h; const sg = s.getContext('2d'); sg.fillStyle = '#10140c'; for (const [x, y, rr] of blobs) disc(sg, x, y, rr);
  return { c, s, w, h };
}
function makeClouds() {
  const S = seasonOf(season); const r = rng(77 + SEASON_NAMES.indexOf(season) * 13);
  const n = { spring: 51, summer: 22, autumn: 57, winter: 30 }[season]; const wet = { spring: 0.7, summer: 0.08, autumn: 0.8, winter: 0.6 }[season];
  clouds = [];
  for (let i = 0; i < n; i++) { const w2 = r() < wet ? (season === 'winter' ? 'snow' : 'rain') : null; clouds.push({ ...cloudSprite(300 + i, !!w2), x: r() * W, y: r() * (H - 60), v: 0.06 + r() * 0.08, wet: w2, seed: i * 31 }); }
  for (let i = 0; i < 6; i++) clouds.push({ ...cloudSprite(400 + i, true), x: r() * W, y: r() * 80, v: 0.04 + r() * 0.05, wet: 'snow', band: [0, 90], seed: 200 + i * 17 });
  if (season === 'winter') clouds.push(...mountainSnow());
  void S;
}
// Winter: snow clouds that hang about the mountain ranges, wandering slowly to and fro over the peaks
// instead of crossing the map (cl.home: centre and how far it strays each way).
function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i]; const [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
function mountainSnow() {
  const out = []; const r = rng(913);
  RANGES.forEach((m, k) => {
    if (m.h < 11) return; // real mountains only, not the hills
    const xs = m.pts.map((p) => p[0]); const ys = m.pts.map((p) => p[1]);
    const bx0 = Math.min(...xs); const bx1 = Math.max(...xs); const by0 = Math.min(...ys); const by1 = Math.max(...ys);
    const n = Math.max(1, Math.min(7, Math.round(((bx1 - bx0) * (by1 - by0)) / 9000)));
    for (let i = 0; i < n; i++) {
      let x; let y; let tries = 0;
      do { x = bx0 + r() * (bx1 - bx0); y = by0 + r() * (by1 - by0); } while (!inPoly(x, y, m.pts) && ++tries < 40);
      const sp = cloudSprite(500 + k * 10 + i, true);
      out.push({ ...sp, x: x - sp.w / 2, y: y - sp.h - 6, v: 0, wet: 'snow', seed: 300 + k * 13 + i * 7, peaks: true,
        home: { x: x - sp.w / 2, y: y - sp.h - 6, ax: 14 + r() * 22, ay: 3 + r() * 5, ph: r() * 6.28, sp: 0.0016 + r() * 0.0016 } });
    }
  });
  return out;
}
function makeFlock(r) {
  const fromLeft = r() < 0.5; const n = 3 + Math.floor(r() * 4);
  return { x: fromLeft ? -20 : W + 20, y: 60 + r() * (H - 120), vx: (fromLeft ? 1 : -1) * (0.35 + r() * 0.2), vy: (r() - 0.5) * 0.12, birds: Array.from({ length: n }, (_, i) => ({ dx: -i * 5 * (fromLeft ? 1 : -1) + (r() - 0.5) * 3, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3, ph: r() * 4 })) };
}
const birdRand = rng(99);
for (let i = 0; i < 9; i++) { const f = makeFlock(birdRand); f.x = birdRand() * W; flocks.push(f); }
for (let i = 0; i < 14; i++) { let x; let y; do { x = birdRand() * W; y = birdRand() * H; } while (!isSea(x, y) || seaDistApprox(x, y) > 30); gulls.push({ cx: x, cy: y, r: 6 + birdRand() * 10, ph: birdRand() * 6, sp: 0.01 + birdRand() * 0.01 }); }
function seaDistApprox(x, y) { for (let r = 2; r < 40; r += 4) for (let a = 0; a < 6.28; a += 0.8) if (!isSea(x + Math.cos(a) * r, y + Math.sin(a) * r)) return r; return 40; }
const DRAGONS = [{ cx: 560, cy: 30, r: 46, ph: 0, sp: 0.004 }, { cx: 1150, cy: 34, r: 60, ph: 2, sp: -0.0035 }];
// Ships ply between the ports.
const LANES = [
  [[526, 530], [470, 600], [330, 760]], [[526, 530], [520, 470], [430, 330], [409, 262]], [[396, 160], [380, 210], [408, 256]],
  [[330, 820], [470, 860], [610, 905]], [[560, 690], [480, 760], [600, 880]], [[505, 610], [470, 560], [528, 522]], [[620, 1000], [560, 1100], [600, 1300]],
];
// Each lane has its own kind of ship: a cog, a two-masted carrack or a Skellige longship.
const SHIP_KIND = ['cog', 'carrack', 'longship', 'cog', 'carrack', 'cog', 'longship'];
const SAILS = ['#d8d0bc', '#a3262b', '#2f4f6a', '#d8d0bc', '#1b1b1d', '#6a3a7a', '#d8d0bc'];
const ships = LANES.map((l, i) => ({ lane: l, t: (i * 0.37) % 1, v: 0.00012 + (i % 3) * 0.00004, dir: 1, kind: SHIP_KIND[i], sail: SAILS[i], spr: null }));

// Ship sprites, drawn once in code at half an art pixel (the map's own detail), lit from the top left.
// Four frames each: facing right or left, pennant up or down.
function shipFrames(s) {
  if (!s.spr) { const a = shipSprite(s.kind, s.sail, true); const b = shipSprite(s.kind, s.sail, false); s.spr = { r: [a, b], l: [mirror(a), mirror(b)] }; }
  return s.spr;
}
function laneAt(l, t) { const n = l.length - 1; const f = Math.max(0, Math.min(0.9999, t)) * n; const k = Math.floor(f); const u = f - k; return [l[k][0] + (l[k + 1][0] - l[k][0]) * u, l[k][1] + (l[k + 1][1] - l[k][1]) * u, Math.sign(l[k + 1][0] - l[k][0]) || 1]; }

// Sprite Forge pieces in the living layer (whirlpool, ships, birds, dragons): each frame's image is
// loaded once, then drawn at half an art pixel with its foot at (x, y). Returns false until it's ready.
const LIVE_IMG = new Map();
function liveImg(href) { if (!href) return null; let im = LIVE_IMG.get(href); if (!im) { im = new Image(); im.src = href; LIVE_IMG.set(href, im); } return im.complete && im.naturalWidth ? im : null; }
function livePiece(g, mod, id, anim, i, x, y, flip = false, team, mid = false) {
  if (!mod.hasSprite(id)) return false;
  const im = liveImg(mod.animHref(id, anim, i, team)); if (!im) return false;
  const d = mod.dims(id); const fw = d.w / d.px; const fh = d.h / d.px;
  const fx = (d.ox + d.bodyW / 2) / 2; const fy = (d.oy + (mid ? d.bodyH / 2 : d.bodyH)) / 2;
  if (flip) { g.save(); g.translate(Math.round(x * 2) / 2, 0); g.scale(-1, 1); g.drawImage(im, -fx, Math.round((y - fy) * 2) / 2, fw / 2, fh / 2); g.restore(); }
  else g.drawImage(im, Math.round((x - fx) * 2) / 2, Math.round((y - fy) * 2) / 2, fw / 2, fh / 2);
  return true;
}

// ---------------- Drawing ----------------
let tick = 0; let lastTick = 0;
function visible(x, y, m = 20) { return x > cam.x - m && y > cam.y - m && x < cam.x + sw / cam.s + m && y < cam.y + sh / cam.s + m; }
function P(x, y, c, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function draw(now) {
  if (!view) return;
  raf = requestAnimationFrame(draw);
  if (now - lastTick > 130) { tick++; lastTick = now; }
  if (HOST) { // the host sets the camera; follow its canvas size too
    if (view.clientWidth !== sw || view.clientHeight !== sh || Math.min(2, window.devicePixelRatio || 1) !== dpr) resize();
    const v = HOST.view(); if (!v) return; cam.x = v.x; cam.y = v.y; cam.s = v.s;
  }
  const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0c1012'; g.fillRect(0, 0, view.width, view.height);
  if (!art) return;
  const k = cam.s * dpr;
  g.imageSmoothingEnabled = cam.s * dpr < D * 0.9;
  g.setTransform(k / D, 0, 0, k / D, -cam.x * k, -cam.y * k);
  g.drawImage(art, 0, 0); wind(g, now);
  if (prevArt && mixT !== null) {
    const dt = Math.min(0.1, (now - mixLast) / 1000); mixLast = now;
    mixT = mixT < mixTo ? Math.min(mixTo, mixT + dt * mixRate) : mixT;
    if (mixT >= 0.5 && shown && season !== shown.name) { season = shown.name; makeClouds(); }
    if (mixT >= 1) { prevArt = null; mixT = null; } else { g.globalAlpha = 1 - mixT; g.drawImage(prevArt, 0, 0); g.globalAlpha = 1; }
  } else if (prevArt) { const f = (now - fadeT0) / 700; if (f >= 1) prevArt = null; else { g.globalAlpha = 1 - f; g.drawImage(prevArt, 0, 0); g.globalAlpha = 1; } }
  frostLayer(g, now);
  edgeFade(g);
  g.imageSmoothingEnabled = false;
  g.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  if (live) livingLayer(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (HOST) return; // the game draws its own pieces and names
  if (showRegions) regionLayer(g, now); else { g.save(); armyLayer(g, now); g.restore(); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  labels(g);
}
// Past the map's edge: a dark fog, and the map's own edge fades into it.
function edges(g) {
  const FWp = W * D; const FHp = H * D; const L = 60 * D; void L;
}
function edgeFade(g) {
  const FWp = W * D; const FHp = H * D; const L = 50 * D;
  const fade = (x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(12,16,18,.9)'); gr.addColorStop(1, 'rgba(12,16,18,0)'); g.fillStyle = gr; };
  fade(FWp, 0, FWp - L, 0); g.fillRect(FWp - L, 0, L, FHp);
  fade(0, FHp, 0, FHp - L); g.fillRect(0, FHp - L, FWp, L);
  fade(0, 0, 0, L * 0.6); g.fillRect(0, 0, FWp, L * 0.6);
  fade(0, 0, L * 0.6, 0); g.fillRect(0, 0, L * 0.6, FHp);
}
function livingLayer(g) {
  const detail = cam.s > 1.1;
  const x0 = cam.x - 10; const y0 = cam.y - 10; const x1 = cam.x + sw / cam.s + 10; const y1 = cam.y + sh / cam.s + 10;
  if (detail) {
    // rivers: light running down the water
    const winter = season === 'winter';
    for (const [x, y, w] of RIV) { if (x < x0 || x > x1 || y < y0 || y > y1) continue; if (winter && y < 700) continue; const p = ((x * 3 + y * 5 - tick * 2) % 29 + 29) % 29; if (p < 1) P(x, y, 'rgba(150,200,215,.55)'); }
    // surf along the coast
    for (let i = 0; i < COAST.length; i += 2) { const x = COAST[i]; const y = COAST[i + 1]; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const p = ((x * 7 + y * 11 + tick) % 23 + 23) % 23; if (p < 2) P(x, y, 'rgba(225,236,236,.7)'); }
    // (no sparkles on the open sea: random white flecks every frame read as falling snow)
    smoke(g); banners(g); mills(g); forges(g);
    marshMist(g);
  }
  whirlpool(g);
  shipsDraw(g);
  birds(g); dragons(g);
  cloudsDraw(g);
}
function smoke(g) {
  live.smoke.forEach(([x, y, kind], i) => {
    if (!visible(x, y)) return;
    for (let k = 0; k < 3; k++) {
      const t = ((tick + i * 7 + k * 9) % 27) / 27;
      g.fillStyle = kind === 'magic' ? `rgba(190,200,255,${(0.7 * (1 - t)).toFixed(2)})` : `rgba(190,188,182,${(0.75 * (1 - t)).toFixed(2)})`;
      const s = t < 0.35 ? 1 : 2; g.fillRect(Math.round(x + t * 5 + Math.sin(t * 6 + i)), Math.round(y - t * 12), s, s);
    }
  });
}
function banners(g) {
  live.banners.forEach(([x, y, [c1, c2]], i) => {
    if (!visible(x, y)) return;
    const f = Math.floor(tick / 3 + i) % 3;
    for (let j = 0; j < 4; j++) { const wave = Math.round(Math.sin(j * 1.3 + f * 2.1) * 0.7); for (let k = 0; k < 3; k++) P(x + j, y + k + wave, k === 1 && j > 0 && j < 3 ? c2 : c1); }
  });
}
function mills(g) {
  for (const [x, y] of live.mills) {
    if (!visible(x, y)) continue;
    const a0 = ((tick % 16) / 16) * (Math.PI / 2); g.fillStyle = '#d6ccb4';
    for (let s = 0; s < 4; s++) { const a = a0 + (s * Math.PI) / 2; for (let r = 1; r <= 5; r++) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); }
    P(x, y, '#3a2a1a');
  }
}
function forges(g) { live.forges.forEach(([x, y], i) => { if (!visible(x, y)) return; const f = (Math.sin(tick * 0.9 + i * 2) + 1) / 2; P(x - 1, y - 2, `rgba(255,${120 + Math.round(f * 80)},40,${(0.6 + f * 0.4).toFixed(2)})`, 3, 2); }); }
function marshMist(g) {
  const a = season === 'autumn' ? 0.16 : 0.1; g.fillStyle = `rgba(200,208,205,${a})`;
  MARSH_LIST.forEach(([x, y, rx, ry], i) => { if (!visible(x, y, rx + 20)) return; for (let k = 0; k < 4; k++) { const mx = x + Math.sin(tick / 40 + i + k * 1.7) * rx * 0.6; const my = y + Math.cos(tick / 55 + k) * ry * 0.4; g.beginPath(); g.ellipse(mx, my, rx * 0.45, ry * 0.3, 0, 0, 7); g.fill(); } });
}
function whirlpool(g) {
  const [cx, cy] = WHIRL; if (!visible(cx, cy, 30)) return;
  if (livePiece(g, SW, 'sedna-whirlpool', 'idle', Math.floor(tick / 1.5) % SW.animLen('sedna-whirlpool', 'idle'), cx, cy, false, undefined, true)) return;
  for (let k = 0; k < 60; k++) { const a = k * 0.35 + tick * 0.25; const r = 1 + k * 0.28; P(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r, k % 3 ? 'rgba(160,200,205,.55)' : 'rgba(230,240,240,.7)'); }
}
function shipsDraw(g) {
  for (const s of ships) {
    s.t += s.v * s.dir; if (s.t > 1 || s.t < 0) { s.dir *= -1; s.t = Math.max(0, Math.min(1, s.t)); }
    const [x, y, d] = laneAt(s.lane, s.t); const facing = d * s.dir;
    if (!visible(x, y, 20)) continue;
    const bob = Math.sin(tick / 4 + s.t * 50) * 0.5;
    // the sprite is at half an art pixel, standing with its waterline on (x, y)
    const bx = Math.round(x * 2) / 2 - 9;
    g.fillStyle = 'rgba(10,25,35,.28)'; g.fillRect(bx + 2.5, y + 0.5, 13, 1); // its shadow on the water
    if (!livePiece(g, SV, `ship-${s.kind}`, 'idle', Math.floor(tick / 3 + s.t * 40) % 2, x, y + bob, facing < 0, s.sail)) {
      const fr = shipFrames(s)[facing > 0 ? 'r' : 'l'][Math.floor(tick / 3 + s.t * 40) % 2];
      g.drawImage(fr, bx, Math.round((y + bob) * 2) / 2 - 12.5, 18, 15);
    }
    // a bow wave and a wake that trails and breaks up behind
    const bow = facing > 0 ? bx + 17 : bx; const stern = facing > 0 ? bx + 2 : bx + 16;
    g.fillStyle = 'rgba(235,242,242,.7)'; g.fillRect(bow - 0.5, y - 0.5 + bob, 1, 0.5); g.fillRect(bow + (facing > 0 ? 0.5 : -1), y + bob, 1, 0.5);
    for (let k = 0; k < 5; k++) {
      const wx = stern - facing * (k * 1.5 + 1); const sp = (k * 0.5 + ((tick + k * 3) % 6) * 0.08);
      g.fillStyle = `rgba(230,240,240,${(0.55 - k * 0.1).toFixed(2)})`;
      g.fillRect(wx, y + 0.5 - sp, 1, 0.5); g.fillRect(wx, y + 1 + sp, 1, 0.5);
    }
  }
}
function birds(g) {
  for (let f = 0; f < flocks.length; f++) {
    const fl = flocks[f]; fl.x += fl.vx; fl.y += fl.vy + Math.sin(tick / 9 + f) * 0.05;
    if (fl.x < -60 || fl.x > W + 60) { flocks[f] = makeFlock(birdRand); continue; }
    if (!visible(fl.x, fl.y, 40)) continue;
    for (const b of fl.birds) { const x = Math.round(fl.x + b.dx); const y = Math.round(fl.y + b.dy); const upw = Math.floor(tick / 2 + b.ph) % 2 === 0; P(x, y + 4, 'rgba(10,12,8,.25)'); if (livePiece(g, SV, 'crow', 'idle', upw ? 0 : 1, x, y + 1, fl.vx < 0)) continue; g.fillStyle = '#141311'; g.fillRect(x, y, 1, 1); if (upw) { g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 1, y - 1, 1, 1); g.fillRect(x - 2, y - 1, 1, 1); g.fillRect(x + 2, y - 1, 1, 1); } else { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x - 2, y + 1, 1, 1); g.fillRect(x + 2, y + 1, 1, 1); } }
  }
  for (const s of gulls) { const a = s.ph + performance.now() * s.sp * 0.06; const x = Math.round(s.cx + Math.cos(a) * s.r); const y = Math.round(s.cy + Math.sin(a) * s.r * 0.5); if (!visible(x, y)) continue; const upw = Math.floor(tick / 2 + s.ph) % 2 === 0; if (livePiece(g, SV, 'gull', 'idle', upw ? 0 : 1, x, y + 1, Math.sin(a) * s.sp > 0)) continue; g.fillStyle = '#e8ecee'; g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y - (upw ? 1 : 0), 1, 1); g.fillRect(x + 1, y - (upw ? 1 : 0), 1, 1); }
}
function dragons(g) {
  for (const d of DRAGONS) {
    const a = d.ph + performance.now() * d.sp * 0.06; const x = d.cx + Math.cos(a) * d.r; const y = d.cy + Math.sin(a) * d.r * 0.35 + 10;
    if (!visible(x, y, 30)) continue;
    const dir = Math.sign(-Math.sin(a) * d.sp) || 1; const flap = Math.floor(tick / 2) % 3;
    P(x + 3, y + 14, 'rgba(10,8,6,.25)', 6, 1);
    const fire = tick % 60 < 4; // now and then a breath of fire
    if (livePiece(g, SV, 'dragon', fire ? 'attack' : 'idle', fire ? tick % 60 : Math.floor(tick / 2) % 4, x, y + 4, dir < 0)) continue;
    g.fillStyle = '#3a1e1a';
    g.fillRect(Math.round(x - 4 * dir), Math.round(y), 9, 2); g.fillRect(Math.round(x + 5 * dir), Math.round(y - 1), 2, 2); // body and head
    g.fillRect(Math.round(x - 7 * dir), Math.round(y + 1), 3, 1); // tail
    const wy = flap === 0 ? -4 : flap === 1 ? -1 : 2;
    g.fillStyle = '#5a2a22'; for (let k = 0; k < 4; k++) { g.fillRect(Math.round(x - 1 - k), Math.round(y + wy * (k / 3) - 1), 1, 1); g.fillRect(Math.round(x + 1 + k), Math.round(y + wy * (k / 3) - 1), 1, 1); }
    if (tick % 40 < 3) { g.fillStyle = 'rgba(255,150,40,.8)'; g.fillRect(Math.round(x + 7 * dir), Math.round(y - 1), 3, 1); }
  }
}
function cloudsDraw(g) {
  for (const cl of clouds) {
    if (cl.home) { const h = cl.home; cl.x = h.x + Math.sin(tick * h.sp * 6 + h.ph) * h.ax; cl.y = h.y + Math.sin(tick * h.sp * 4.3 + h.ph * 1.7) * h.ay; }
    else cl.x += cl.v;
    if (!cl.home && cl.x > W + 20) { cl.x = -cl.w - 20; cl.y = cl.band ? cl.band[0] + Math.random() * (cl.band[1] - cl.band[0]) : Math.random() * (H - 60); }
    if (!visible(cl.x + cl.w / 2, cl.y, cl.w + 60)) continue;
    if (cl.wet) precip(g, cl);
    g.globalAlpha = 0.1; g.drawImage(cl.s, Math.round(cl.x + 18), Math.round(cl.y + 40));
    g.globalAlpha = cl.peaks ? 0.36 : cl.wet ? 0.62 : 0.52; g.drawImage(cl.c, Math.round(cl.x), Math.round(cl.y));
    g.globalAlpha = 1;
  }
}
function precip(g, cl) {
  const n = cl.wet === 'rain' ? 44 : cl.peaks ? 80 : 56; const fall = cl.wet === 'rain' ? 30 : cl.peaks ? 60 : 38; // heavy rain, thick snow (deeper over the peaks)
  for (let i = 0; i < n; i++) {
    const dx = 6 + ((i * 37 + cl.seed) % Math.max(1, cl.w - 12)); const ph = (i * 13 + cl.seed * 7) % fall;
    const d = cl.wet === 'rain' ? (tick * 3.2 + ph) % fall : (tick * 0.8 + ph) % fall; const fade = 1 - d / fall;
    const x = cl.x + dx; const y = cl.y + cl.h * 0.62 + d;
    if (cl.wet === 'rain') { g.fillStyle = `rgba(170,190,205,${(0.55 * fade).toFixed(2)})`; g.fillRect(Math.round(x - d * 0.25), Math.round(y), 1, 2); }
    else {
      const a = Math.min(1, fade * 1.6); const fx = Math.round(x + Math.sin(tick / 6 + i) * 1.6); const fy = Math.round(y);
      if (cl.peaks) { g.fillStyle = `rgba(70,80,96,${(0.55 * a).toFixed(2)})`; g.fillRect(fx + 1, fy + 1, 1, 1); } // a shadow, so the flakes show against snow
      g.fillStyle = `rgba(244,247,250,${(0.9 * a).toFixed(2)})`; g.fillRect(fx, fy, 1, 1);
    }
  }
}

// ---------------- Names ----------------
const RANK = { capital: 0, city: 1, palace: 1, town: 2, dwarftown: 2, witcher: 1, elfcity: 2, prison: 2, castle: 2, skcastle: 2, aretuza: 2, dwarf: 2, elf: 2, tower: 2, temple: 3, fort: 3, village: 3, villa: 3, ruin: 3, longhouse: 3, elftower: 3, hamlet: 4, landmark: 4 };
const MIN_S = [0, 0.9, 1.7, 2.6, 4.2]; // zoom at which each rank of place gets its name
let boxes = [];
function fits(x, y, w, h) { for (const b of boxes) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return false; boxes.push([x, y, w, h]); return true; }
function text(g, str, x, y, size, fill, opts = {}) {
  g.font = `${opts.italic ? 'italic ' : ''}${size}px ${opts.font || "'Fell SC', Georgia, serif"}`;
  if (opts.spacing) g.letterSpacing = opts.spacing + 'px'; else g.letterSpacing = '0px';
  const w = g.measureText(str).width; const h = size;
  if (opts.angle) {
    g.save(); g.translate(x, y); g.rotate((opts.angle * Math.PI) / 180);
    if (!opts.noBox && !fits(x - w / 2, y - h / 2, w, h)) { g.restore(); return; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = opts.stroke ?? 3; g.strokeStyle = opts.strokeColour || 'rgba(20,14,8,.85)'; g.lineJoin = 'round';
    if (g.lineWidth) g.strokeText(str, 0, 0); g.fillStyle = fill; g.fillText(str, 0, 0); g.restore(); return;
  }
  if (!opts.noBox && !fits(x - w / 2 - 2, y - h / 2, w + 4, h)) return;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = opts.stroke ?? 3; g.strokeStyle = opts.strokeColour || 'rgba(20,14,8,.85)'; g.lineJoin = 'round';
  if (g.lineWidth) g.strokeText(str, x, y); g.fillStyle = fill; g.fillText(str, x, y);
}
const toScreen = (x, y) => [(x - cam.x) * cam.s, (y - cam.y) * cam.s];
function labels(g) {
  boxes = [];
  const s = cam.s;
  if (showRegions) regionNames(g);
  // places first (most important first), then kingdoms, then features
  const order = PLACES.map((p) => [p, RANK[p.k] ?? 3]).sort((a, b) => a[1] - b[1]);
  const placeFont = (r) => (r === 0 ? 15 : r === 1 ? 13.5 : r === 2 ? 12 : 11);
  for (const [p, r] of order) {
    if (s < MIN_S[r] + (showRegions ? 1.2 : 0)) continue;
    if (showRegions && HUB_NAMES.has(p.n)) continue;
    const [x, y] = toScreen(p.x, p.y + 3); if (x < -80 || y < -20 || x > sw + 80 || y > sh + 20) continue;
    const off = Math.max(8, placeSize(p) * 0.35 * s);
    text(g, p.n + (p.note === 'approx' ? '?' : ''), x, y + off, placeFont(r), r === 0 ? '#f4e6b8' : '#eadfc4');
  }
  for (const [n, x0, y0, size] of REGION_LABELS) {
    if (size === 1 && s < 1.2) continue; if (size === 2 && s < 0.55) continue; if (size === 3 && s > 4.5) continue;
    const [x, y] = toScreen(x0, y0); if (x < -200 || y < -40 || x > sw + 200 || y > sh + 40) continue;
    const fs = (size === 3 ? 26 : size === 2 ? 19 : 14) * Math.min(1.25, Math.max(0.8, s / 1.4));
    text(g, size === 1 ? n : n.toUpperCase(), x, y, fs, size === 3 ? 'rgba(246,234,200,.92)' : 'rgba(236,224,190,.85)', { spacing: size === 3 ? 4 : 2, stroke: 4 });
  }
  for (const [n, x0, y0, kind, ang] of FEATURE_LABELS) {
    const need = kind === 'sea' ? 0 : kind === 'mountain' ? 0.75 : kind === 'river' ? 1.6 : kind === 'pass' ? 2.4 : kind === 'lake' ? 1.6 : 2.2;
    if (s < need) continue;
    const [x, y] = toScreen(x0, y0); if (x < -150 || y < -40 || x > sw + 150 || y > sh + 40) continue;
    const st = {
      sea: ['rgba(170,210,214,.8)', 18, { italic: true, spacing: 3, stroke: 0 }], mountain: ['#e6dccb', 13, { italic: true, spacing: 1 }], river: ['#a9d6e2', 12, { italic: true }],
      pass: ['#e8d8b0', 11, { italic: true }], lake: ['#a9d6e2', 12, { italic: true }], hill: ['#dcd0b0', 11, { italic: true }], wood: ['#c8dcb0', 11, { italic: true }], bog: ['#c8d0a0', 11, { italic: true }],
    }[kind];
    text(g, n, x, y, st[1] * (kind === 'sea' ? Math.min(1.6, Math.max(1, s)) : 1), st[0], { ...st[2], angle: ang });
  }
}


// ---------------- Campaign regions (the start of a campaign, toggled with the Regions button or R) ----------------
const REGS = buildRegions(PLACES, isSea, regionAt);
const HUB_NAMES = new Set(REGS.map((r) => r.hub));
// The region types use the game's own suit badges: village, town and city.
const SUIT_KEY = { village: 'rabbit', town: 'fox', city: 'mouse' };
const SUIT_IMG = Object.fromEntries(Object.entries(SUIT_KEY).map(([t, k]) => { const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="#f4ecd8">${SUIT_ICONS[k]}</svg>`); return [t, im]; }));
let showRegions = new URLSearchParams(location.search).has('regions');
const styleOf = (r) => FACTION_STYLE[r.owner || 'none'];
// Territory: each land cell (2 x 2 art pixels) goes to the nearest hub within reach, shaded in its
// owner's colour, with a line where two regions meet.
// Bigger places reach further: a capital's land runs wider than a village's.
const TER_W = { capital: 1.3, city: 1.15, palace: 1.15, skcastle: 1.1, town: 1, dwarftown: 1, elfcity: 1, prison: 0.95, castle: 0.95, fort: 0.95, tower: 0.9, witcher: 0.9, dwarf: 1, elf: 1, aretuza: 0.6, village: 0.85, temple: 0.55 };
const TER = (() => {
  const C2 = 2; const cw = Math.ceil(W / C2); const ch = Math.ceil(H / C2);
  const own = new Int16Array(cw * ch).fill(-1);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const x = i * C2 + 1; const y = j * C2 + 1; if (isSea(x, y)) continue;
    let best = -1; let bd = 1;
    for (const r of REGS) { const w = (TER_W[r.k] || 1) * 80; const d = ((r.x - x) ** 2 + (r.y - y) ** 2) / (w * w); if (d < bd) { bd = d; best = r.i; } }
    own[j * cw + i] = best;
  }
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); const img = g.createImageData(cw, ch);
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const k = j * cw + i; const o = own[k]; if (o < 0) continue;
    const r = REGS[o]; const st = styleOf(r);
    const edge = (i + 1 < cw && own[k + 1] !== o) || (j + 1 < ch && own[k + cw] !== o) || (i > 0 && own[k - 1] !== o) || (j > 0 && own[k - cw] !== o);
    const [R, G, B] = rgb(edge ? (r.owner ? st.ring : '#2a2418') : st.fill);
    const a = edge ? (r.owner ? 200 : 110) : r.owner ? (r.owner === 'church' ? 120 : 92) : 26;
    const q = k * 4; img.data[q] = R; img.data[q + 1] = G; img.data[q + 2] = B; img.data[q + 3] = a;
  }
  g.putImageData(img, 0, 0); return { c, C2 };
})();
function regionLayer(g, now) {
  if (!showRegions) return;
  const s = cam.s;
  // shading, in art space
  g.save(); g.setTransform(cam.s * dpr * TER.C2, 0, 0, cam.s * dpr * TER.C2, -cam.x * cam.s * dpr, -cam.y * cam.s * dpr);
  g.imageSmoothingEnabled = false; g.drawImage(TER.c, 0, 0); g.restore();
  g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const P = (r) => toScreen(r.x, r.y);
  // roads and sea lanes
  g.lineCap = 'round';
  for (const r of REGS) for (const o of r.roads) if (o > r.i) {
    const [x1, y1] = P(r); const [x2, y2] = P(REGS[o]);
    g.strokeStyle = 'rgba(20,14,8,.7)'; g.lineWidth = 4.5; g.setLineDash([]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = 'rgba(236,220,180,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  for (const r of REGS) for (const o of r.lanes) if (o > r.i) {
    const [x1, y1] = P(r); const [x2, y2] = P(REGS[o]); const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2; const nx = -(y2 - y1) * 0.12; const ny = (x2 - x1) * 0.12;
    g.strokeStyle = 'rgba(10,30,45,.6)'; g.lineWidth = 4; g.setLineDash([8, 6]); g.lineDashOffset = -tick * 0.6; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx + nx, my + ny, x2, y2); g.stroke();
    g.strokeStyle = 'rgba(150,215,240,.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx + nx, my + ny, x2, y2); g.stroke();
  }
  g.setLineDash([]);
  // build spots: a link to the hub and a slot; a building where one stands at the start
  const sz = Math.max(5, Math.min(11, 4 * Math.sqrt(s)));
  const house = (x, y, st, size) => { g.beginPath(); g.moveTo(x - size, y + size * 0.8); g.lineTo(x - size, y - size * 0.1); g.lineTo(x, y - size); g.lineTo(x + size, y - size * 0.1); g.lineTo(x + size, y + size * 0.8); g.closePath(); g.fillStyle = st.fill; g.fill(); g.lineWidth = 1.6; g.strokeStyle = st.ring; g.stroke(); };
  for (const r of REGS) {
    const st = styleOf(r); const [hx, hy] = P(r);
    const spots = r.spots.length ? r.spots : [];
    for (const sp of spots) {
      const [x, y] = toScreen(sp.x, sp.y);
      g.strokeStyle = r.owner ? st.ring : 'rgba(230,220,190,.7)'; g.globalAlpha = 0.75; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillStyle = 'rgba(20,14,8,.55)'; g.fillRect(x - sz / 2, y - sz / 2, sz, sz); g.strokeStyle = '#efe3c2'; g.lineWidth = 1.2; g.setLineDash([2, 2]); g.strokeRect(x - sz / 2, y - sz / 2, sz, sz); g.setLineDash([]);
      if (r.build && r.build[sp.n]) house(x, y, st, sz * 0.75);
    }
  }
  armyLayer(g, now);
  // hubs: owner disc with soldiers, starting building, pawn and tokens
  const R = Math.max(7, Math.min(15, 6 * Math.sqrt(s)));
  for (const r of REGS) {
    const st = styleOf(r); const [x, y] = P(r); if (x < -40 || y < -40 || x > sw + 40 || y > sh + 40) continue;
    g.beginPath(); g.arc(x, y, R + 2, 0, 7); g.fillStyle = 'rgba(20,14,8,.85)'; g.fill();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = st.fill; g.fill(); g.lineWidth = 2; g.strokeStyle = st.ring; g.stroke();
    if (!r.spots.length) { g.strokeStyle = '#efe3c2'; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.arc(x, y, R + 4.5, 0, 7); g.stroke(); g.setLineDash([]); }
    if (r.troops) { g.font = `bold ${Math.round(R * 1.1)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = r.owner === 'church' ? '#5a2a10' : '#fff8e8'; g.fillText(String(r.troops), x, y + 1); }
    if (r.build && r.build.hub) house(x + R * 0.95, y - R * 0.95, st, R * 0.55);
    if (r.pawn === 'witcher') { const w = FACTION_STYLE.witcher; g.beginPath(); g.arc(x - R * 0.95, y - R * 0.95, R * 0.55, 0, 7); g.fillStyle = w.fill; g.fill(); g.strokeStyle = w.ring; g.lineWidth = 1.5; g.stroke(); g.font = `bold ${Math.round(R * 0.7)}px Georgia, serif`; g.fillStyle = w.text; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('W', x - R * 0.95, y - R * 0.92); }
    if (r.suit) { const bx = x - R * 2.1; const br = R * 0.72; g.beginPath(); g.arc(bx, y, br + 1.5, 0, 7); g.fillStyle = 'rgba(20,14,8,.85)'; g.fill(); g.beginPath(); g.arc(bx, y, br, 0, 7); g.fillStyle = SUIT_COLOURS[SUIT_KEY[r.suit]]; g.fill(); const im = SUIT_IMG[r.suit]; if (im.complete) g.drawImage(im, bx - br * 0.7, y - br * 0.72, br * 1.4, br * 1.4); }
    if (r.start === 'scoiatael') { const st2 = FACTION_STYLE.scoiatael; g.save(); g.setLineDash([4, 3]); g.lineDashOffset = -tick * 0.5; g.beginPath(); g.arc(x, y, R + 7, 0, 7); g.lineWidth = 2.5; g.strokeStyle = st2.ring; g.stroke(); g.restore(); const tx = x + R + 4; const ty = y + R + 2; g.beginPath(); g.moveTo(tx, ty - 6); g.lineTo(tx + 5, ty); g.lineTo(tx, ty + 6); g.lineTo(tx - 5, ty); g.closePath(); g.fillStyle = st2.fill; g.fill(); g.strokeStyle = st2.ring; g.lineWidth = 1.2; g.stroke(); }
    (r.tokens || []).forEach((t, k) => { const tx = x - R * 0.2 + k * 8; const ty = y + R + 5; g.beginPath(); g.moveTo(tx, ty - 5); g.lineTo(tx + 4, ty); g.lineTo(tx, ty + 5); g.lineTo(tx - 4, ty); g.closePath(); g.fillStyle = FACTION_STYLE.scoiatael.fill; g.fill(); g.strokeStyle = FACTION_STYLE.scoiatael.ring; g.lineWidth = 1.2; g.stroke(); });
  }
  g.restore();
}

// ---------------- Armies at their starting regions (always shown) ----------------
// Each faction's soldiers stand under their hub, the three unit types taking turns as in the game,
// plus the special figures: the Witcher at Kaer Morhen, the Jarl and a longship at Kaer Trolde, the
// Fire priest at Temple Isle and a Guild barge in Novigrad's harbour. Sprites are drawn at the same
// size as the map's buildings (one sprite pixel is half an art pixel), playing their idle.
const ARMIES = {
  nilfgaard: [A_NIL, ['heavy', 'archer', 'officer']], redania: [A_RED, ['infantry', 'crossbowman', 'knight']],
  scoiatael: [A_SCO, ['swordfighter', 'archer', 'skirmisher']], guilds: [A_GUI, ['sellsword', 'marksman', 'halberdier']],
  church: [A_CHU, ['zealot', 'knight', 'hunter']], mahakam: [A_MAH, ['axeman', 'arbalest', 'sapper']],
  skellige: [A_SKE, ['raider', 'shieldmaiden', 'berserker']],
};
const SPR_SCALE = 0.5; // art pixels per sprite pixel
const FIG_IMG = new Map();
function figImg(mod, id, step) {
  const n = mod.IDLE_LEN || 16; const k = ((step % n) + n) % n; const key = `${mod.IDLE_MS}|${id}|${k}|${mod === A_CHU ? 'c' : ''}${Object.keys(ARMIES).find((f) => ARMIES[f][0] === mod) || (mod === A_WIT ? 'w' : '')}`;
  let im = FIG_IMG.get(key); if (im) return im;
  im = new Image(); im.src = mod.idleHref(id, k); FIG_IMG.set(key, im); return im;
}
const seaNear = (x, y, r0 = 10, r1 = 40) => { for (let r = r0; r <= r1; r += 2) for (let a = Math.PI; a < Math.PI * 3; a += 0.25) { const sx = x + Math.cos(a) * r; const sy = y + Math.sin(a) * r * 0.8; let ok = true; for (let dx = -12; dx <= 12 && ok; dx += 4) if (!isSea(sx + dx, sy)) ok = false; if (ok) return [sx, sy]; } return null; };
// Where a region's soldiers stand, from its hub, when east of it would cover something (Novigrad's
// guards on the north bank quay, the Church's Faithful on the south bank opposite Temple Isle).
const ARMY_AT = { Novigrad: [-16, 11], 'Temple Isle': [6, 16] };
const FIGS = []; // positions relative to the hub (hx, hy), so they can spread when drawn larger
for (const r of REGS) {
  const army = ARMIES[r.owner]; const add = (f) => FIGS.push({ hx: r.x, hy: r.y, ...f });
  if (army && r.troops) {
    const n = Math.min(4, r.troops);
    const [bx, by] = ARMY_AT[r.hub] || [12, 7];
    for (let i = 0; i < n; i++) add({ mod: army[0], id: army[1][(i + r.i) % 3], dx: bx + i * 6.5, dy: by + (i % 2) * 2, ph: r.i * 5 + i * 3 });
  }
  if (r.pawn === 'witcher') add({ mod: A_WIT, id: 'veteran', dx: 12, dy: 7, ph: 2 });
  if (r.hub === 'Temple Isle') add({ mod: A_CHU, id: 'priest', dx: (ARMY_AT[r.hub] || [12])[0] + Math.min(4, r.troops) * 6.5, dy: (ARMY_AT[r.hub] || [0, 7])[1] - 3, ph: 7 });
  if (r.hub === 'Kaer Trolde') { add({ mod: A_SKE, id: 'jarl-sea', dx: 12 + Math.min(4, r.troops) * 6.5 + 2, dy: 6, ph: 4 }); const w = seaNear(r.x, r.y, 16, 50); if (w) add({ mod: A_SKE, id: 'longship', dx: w[0] - r.x, dy: w[1] + 4 - r.y, ph: 1, ship: true }); }
  if (r.hub === 'Novigrad') add({ mod: A_GUI, id: 'barge', dx: 528 - r.x, dy: 548 - r.y, ph: 3, ship: true });
}
FIGS.sort((a, b) => a.hy + a.dy - (b.hy + b.dy));
function armyLayer(g, now) {
  const k = cam.s * dpr; if (cam.s < 0.5) return;
  g.save(); g.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k); g.imageSmoothingEnabled = false;
  // zoomed out, figures grow so a soldier stays at least about 20 screen pixels tall
  const sc = Math.max(SPR_SCALE, 20 / (32 * cam.s)); const m = sc / SPR_SCALE;
  for (const f of FIGS) {
    const fx0 = f.hx + f.dx * (f.ship ? 1 : m); const fy0 = f.hy + f.dy * (f.ship ? 1 : m);
    if (!visible(fx0, fy0, 40)) continue;
    const d = f.mod.dims(f.id); const step = Math.floor(now / (f.mod.IDLE_MS || 150)) + f.ph;
    const im = figImg(f.mod, f.id, step); if (!im.complete || !im.naturalWidth) continue;
    const px = d.px || 8; const fw = (d.w / px) * sc; const fh = (d.h / px) * sc;
    const footX = (d.ox + d.bodyW / 2) * sc; const footY = (d.oy + d.bodyH) * sc;
    g.drawImage(im, fx0 - footX, fy0 - footY, fw, fh);
  }
  g.restore();
}

function regionNames(g) {
  const s = cam.s; const R = Math.max(7, Math.min(15, 6 * Math.sqrt(s)));
  for (const r of REGS) {
    const st = styleOf(r); const [x, y] = toScreen(r.x, r.y); if (x < -80 || y < -30 || x > sw + 80 || y > sh + 30) continue;
    text(g, r.name, x, y + R + (r.tokens ? 16 : 11), s > 1.6 ? 15 : 13, r.owner ? st.text : '#e6dcc4', { stroke: 4 });
  }
}
// Hover a hub for its details.
let tip = null;
// The standalone page: its own camera controls, season buttons and the Regions view.
function pageControls() {
window.addEventListener('resize', () => { const cx = cam.x + sw / cam.s / 2; const cy = cam.y + sh / cam.s / 2; resize(); cam.x = cx - sw / cam.s / 2; cam.y = cy - sh / cam.s / 2; clamp(); });

// Mouse wheel, drag, pinch and double tap.
view.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
// A double tap zooms in, but only a real tap: one finger, quick, hardly moved, and never the
// fingers lifting at the end of a pinch.
const ptrs = new Map(); let pinch = null; let lastTap = null; let gesturePinched = false;
view.addEventListener('pointerdown', (e) => {
  view.setPointerCapture(e.pointerId);
  if (!ptrs.size) gesturePinched = false;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; gesturePinched = true; lastTap = null; }
});
view.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 1 && !gesturePinched) { cam.x -= (e.clientX - p.x) / cam.s; cam.y -= (e.clientY - p.y) / cam.s; clamp(); }
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch.d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch.d = d; }
});
const up = (e) => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (e.type !== 'pointerup' || !p || gesturePinched || ptrs.size) return;
  const t = performance.now();
  const tap = t - p.t0 < 250 && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 10;
  if (!tap) { lastTap = null; return; }
  if (lastTap && t - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { zoomAt(2, e.clientX, e.clientY); lastTap = null; } else lastTap = { t, x: e.clientX, y: e.clientY };
};
view.addEventListener('pointerup', up);
view.addEventListener('pointercancel', up);
window.addEventListener('keydown', (e) => { if (e.key === '+' || e.key === '=') zoomAt(1.4, sw / 2, sh / 2); if (e.key === '-') zoomAt(1 / 1.4, sw / 2, sh / 2); if (e.key === '0') frame(0, 0, W, H); if (e.key === 'h') frame(HOME.x0, HOME.y0, HOME.x1, HOME.y1, true); });

  document.querySelectorAll('#seasons button').forEach((b) => b.addEventListener('click', () => choose(b.dataset.s)));
tip = document.getElementById('rtip');
view.addEventListener('pointermove', (e) => {
  if (!showRegions || e.pointerType === 'touch') { tip.hidden = true; return; }
  const ax = cam.x + e.clientX / cam.s; const ay = cam.y + e.clientY / cam.s;
  const r = REGS.find((q) => Math.hypot(q.x - ax, q.y - ay) < Math.max(8, 14 / cam.s));
  if (!r) { tip.hidden = true; return; }
  const st = styleOf(r); const nm = (i) => REGS[i].name;
  tip.innerHTML = `<b style="color:${st.text}">${r.name}</b>${r.label ? ` <i>(${r.hub})</i>` : ''}<br>${r.owner ? st.name : 'Unclaimed'}${r.troops ? `, ${r.troops} soldier${r.troops > 1 ? 's' : ''}` : ''}${r.pawn ? ', the Witcher' : ''}${r.tokens ? ', insurgency' : ''}`
    + `<br>Build spots (${r.slots}): ${r.spots.length ? r.spots.map((p) => p.n).join(', ') : 'the hub itself'}`
    + (r.build ? `<br>Starts with: ${Object.entries(r.build).map(([k, v]) => `${v}${k === 'hub' ? '' : ' at ' + k}`).join(', ')}` : '')
    + `<br>Roads: ${r.roads.map(nm).join(', ') || 'none'}` + (r.lanes.length ? `<br>Sea lanes: ${r.lanes.map(nm).join(', ')}` : '') + `<br>Type: ${r.suit[0].toUpperCase() + r.suit.slice(1)}` + (r.start ? "<br><i>Scoia'tael may start here (one insurgency)</i>" : '');
  tip.style.left = Math.min(sw - 270, e.clientX + 14) + 'px'; tip.style.top = Math.min(sh - 140, e.clientY + 14) + 'px'; tip.hidden = false;
});
function legend() {
  const el = document.getElementById('legend'); el.hidden = !showRegions;
  document.getElementById('btnRegions').classList.toggle('on', showRegions);
  if (!showRegions || el.dataset.done) return;
  const rows = Object.entries(FACTION_STYLE).filter(([f]) => f !== 'witcher').map(([f, st]) => {
    const mine = REGS.filter((r) => (r.owner || 'none') === f);
    const troops = mine.reduce((t, r) => t + (r.troops || 0), 0); const slots = mine.reduce((t, r) => t + r.slots, 0);
    return `<tr><td><span class="sw" style="background:${st.fill};border-color:${st.ring}"></span>${st.name}</td><td>${mine.length}</td><td>${f === 'none' ? '' : troops}</td><td>${slots}</td></tr>`;
  }).join('');
  el.innerHTML = `<div class="lg-h">Campaign start (draft)</div><table><tr><th></th><th>Regions</th><th>Soldiers</th><th>Spots</th></tr>${rows}</table>`
    + `<div class="lg-k"><span class="k-road"></span>Road <span class="k-lane"></span>Sea lane (Skellige toll) <span class="k-slot"></span>Build spot</div>`
    + `<div class="lg-k">Badge left of a hub: village, town or city (no two neighbours alike: ${REGS.filter((r) => r.suit === 'village').length} villages, ${REGS.filter((r) => r.suit === 'town').length} towns, ${REGS.filter((r) => r.suit === 'city').length} cities).</div>`
    + `<div class="lg-k">Number on a hub: soldiers. House: starting building. W: the Witcher. Dashed green ring: the Scoia'tael choose one to start in, with one insurgency.</div>`;
  el.dataset.done = '1';
}
function toggleRegions() { showRegions = !showRegions; legend(); if (!showRegions) tip.hidden = true; }
document.getElementById('btnRegions').addEventListener('click', toggleRegions);
window.addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R') toggleRegions(); });
legend();

// ---------------- Start ----------------
}

/** Start the map. cfg: { canvas, status?, season?, view?: () => ({ x, y, s }) }. With view, the map is
 *  hosted (the campaign game): the camera comes from view() each frame and only the scenery is drawn. */
export function init(cfg) {
  view = cfg.canvas; ctx = view.getContext('2d');
  if (cfg.status) status = cfg.status;
  if (cfg.season && SEASON_NAMES.includes(cfg.season)) { season = cfg.season; want = season; }
  HOST = cfg.view ? cfg : null;
  resize();
  if (!HOST) { frame(HOME.x0, HOME.y0, HOME.x1, HOME.y1, true); pageControls(); } // fills the screen, mostly the Northern Kingdoms
  document.fonts.load("16px 'Fell SC'").finally(start);
  raf = requestAnimationFrame(draw);
  window.__world = { cam, frame, choose, get live() { return live; }, get seasons() { return Object.fromEntries(Object.entries(SEAS).map(([k, v]) => [k, { mem: !!v.bitmap, stored: !!v.artBlob }])); }, get job() { return job && job.name; }, get tiles() { return TILES.size; }, get gusts() { return gusts.length; }, regs: REGS };
}
/** Change season (the art crossfades). Returns when the new season is on screen or being painted. */
export const setSeason = (name) => choose(name);
export const currentSeason = () => season;
/** Show season name under the one on screen, held: it only shows through as seasonMix(t) raises it. */
// Local winter round the Wild Hunt (the game sets the spots, in art pixels): wherever its riders stand,
// the winter painting shows through a soft circle, fading in and out over about a second.
const FROST = new Map(); let frostBM = null; let frostLoading = false; let frostLast = 0;
export function frostSpots(list) {
  const keys = new Set();
  for (const p of list) { const k = `${Math.round(p.x)},${Math.round(p.y)}`; keys.add(k); const f = FROST.get(k); if (f) { f.to = 1; f.r = p.r; } else FROST.set(k, { x: p.x, y: p.y, r: p.r, a: 0, to: 1 }); }
  for (const [k, f] of FROST) if (!keys.has(k)) f.to = 0;
}
function frostArt() {
  const rec = SEAS.winter; if (!rec) { if (!queue.includes('winter') && !(job && job.name === 'winter')) { queue.unshift('winter'); nextJob(); } return null; }
  if (rec.bitmap) return rec.bitmap;
  if (frostBM) return frostBM;
  if (!frostLoading && rec.artBlob) { frostLoading = true; createImageBitmap(rec.artBlob).then((bm) => { frostBM = bm; frostLoading = false; }); }
  return null;
}
function frostLayer(g, now) {
  if (!FROST.size) return;
  const dt = Math.min(0.1, (now - frostLast) / 1000); frostLast = now;
  for (const [k, f] of FROST) { f.a += Math.sign(f.to - f.a) * Math.min(Math.abs(f.to - f.a), dt * 1.2); if (f.a <= 0 && f.to === 0) FROST.delete(k); }
  if (season === 'winter') return;
  const bm = frostArt(); if (!bm) return;
  for (const f of FROST.values()) {
    if (f.a <= 0 || !visible(f.x, f.y, f.r + 10)) continue;
    for (const [rk, ak] of [[1, 0.35], [0.82, 0.45], [0.62, 0.6]]) { // soft edge: three rings, thicker towards the middle
      g.save(); g.beginPath(); g.arc(f.x * D, f.y * D, f.r * rk * D, 0, Math.PI * 2); g.clip();
      g.globalAlpha = f.a * ak; g.drawImage(bm, 0, 0); g.restore();
    }
  }
  g.globalAlpha = 1;
}
export const seasonHold = (name) => { holdMix = true; mixTo = 0; mixRate = 0.12; return choose(name); };
/** Ease the held crossfade towards t (0 old season, 1 new), at rate t per second. */
export const seasonMix = (t, rate = 0.12) => { mixTo = Math.max(mixTo, Math.min(1, t)); mixRate = rate; };
/** Finish a held crossfade quickly (or cancel one still waiting for its paint). */
export const seasonMixEnd = () => { holdMix = false; if (mixT !== null) { mixTo = 1; mixRate = 1.4; } };
/** The season the art shows, even before the weather turns in a held crossfade. */
/** The painter's live spots (chimney smoke, forges, banners...) in art pixels, for the game's lit windows. */
export const liveSpots = () => live;
export const artSeason = () => (shown ? shown.name : season);
export function stop() { cancelAnimationFrame(raf); raf = 0; HOST = null; }
export { REGS };
export { isSea }; // for the game: where open water is (art pixels)
export const windBlowsLeft = () => Math.cos(windState(windClock).ang) < 0; // for the game's flags
