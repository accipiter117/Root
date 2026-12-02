// The woodland floor, all in pixels: organic glades where the woodland folk
// live (cottages, burrows and mushroom houses with smoking chimneys, water mills
// with turning wheels where the river runs through), winding dirt paths, a
// meandering river with flowing water and drifting glints (as on Atlas),
// bridges, and trees that sway when a gust passes through.
// The tree shapes, lighting and sway are ported from Atlas
// (src/render/art/terrainProps.js), so the two games share a look.
// Cosmetic only: it has its own random stream and never touches the game state.

import { CLEARINGS, PATHS, RIVERS, MAP_W, MAP_H } from './data.js';

const PX = 8; // map units per art pixel
const W = MAP_W / PX; const H = MAP_H / PX;
export const GLADE_R = 500; // map units
const SHADOW = 'rgba(20, 14, 8, 0.28)';
const CONIFER = [1, 3, 3, 5, 5, 7];
const BROADLEAF = [3, 5, 5, 5, 3];
const LEAN = [0, 1, 0, -1];

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}

function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function tree(ctx, x, y, shape, colour, lean) {
  const lit = shade(colour, 0.11);
  const dark = shade(colour, -0.14);
  const h = shape.length;
  ctx.fillStyle = SHADOW;
  ctx.fillRect(x + 1, y + 1, Math.ceil(shape[h - 1] / 2) + 1, 1);
  ctx.fillStyle = '#4a3420';
  ctx.fillRect(x, y, 1, 1);
  shape.forEach((w, k) => {
    const row = y - h + k;
    const x0 = x - Math.floor(w / 2) + (k < h / 2 ? lean : 0);
    const half = Math.ceil(w / 2);
    ctx.fillStyle = lit;
    ctx.fillRect(x0, row, half, 1);
    ctx.fillStyle = dark;
    ctx.fillRect(x0 + half, row, w - half, 1);
  });
  ctx.fillStyle = shade(colour, 0.2);
  ctx.fillRect(x - Math.floor(shape[1] / 2), y - h + 1, 1, 1);
}

// ---------------- Winding lines ----------------
// A line from a to b that wanders side to side: two sine waves plus a little
// seeded noise, tapered to nothing at both ends so it still meets the clearings.
function wander(a, b, amp, seed, step = 40) {
  const rand = rng(seed);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / step));
  const nx = -(b[1] - a[1]) / len; const ny = (b[0] - a[0]) / len;
  const f1 = 1 + rand() * 1.5; const f2 = 2.5 + rand() * 2; const p1 = rand() * 6.3; const p2 = rand() * 6.3;
  let drift = 0;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    drift = drift * 0.8 + (rand() - 0.5) * 0.5;
    const off = (Math.sin(t * Math.PI * f1 + p1) * 0.65 + Math.sin(t * Math.PI * f2 + p2) * 0.35 + drift * 0.4) * amp * Math.sin(t * Math.PI);
    pts.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off]);
  }
  return pts;
}
const C = (i) => [CLEARINGS[i].x, CLEARINGS[i].y];

const PATH_LINES = PATHS.map(([a, b], k) => wander(C(a), C(b), 55, 100 + k));
// Root's river: from the top edge down through the river clearings and out of the left edge.
const RIVER_STOPS = [[CLEARINGS[RIVERS[0][0]].x + 60, -60], C(RIVERS[0][0]), ...RIVERS.map(([, b]) => C(b)), [-60, CLEARINGS[RIVERS[RIVERS.length - 1][1]].y + 260]];
const RIVER_LINE = (() => {
  let pts = [];
  for (let i = 0; i < RIVER_STOPS.length - 1; i++) {
    const seg = wander(RIVER_STOPS[i], RIVER_STOPS[i + 1], 170, 500 + i, 30);
    pts = pts.concat(i ? seg.slice(1) : seg);
  }
  return pts;
})();
export const RIVER_CLEARINGS = [RIVERS[0][0], ...RIVERS.map(([, b]) => b)];

function disc(ctx, x, y, r) {
  const ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r + 0.3) ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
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
const PATH_PIX = PATH_LINES.map(trace);
const RIVER_PIX = trace(RIVER_LINE);
function brush(ctx, pix, r, colour) { ctx.fillStyle = colour; for (const [x, y] of pix) disc(ctx, x, y, r); }
const px = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------------- Glades ----------------
const SUIT_FLOWER = { fox: '#d65a45', rabbit: '#f0cf4a', mouse: '#ef8a33' };
const ROOF = { fox: '#b8432f', rabbit: '#c9962a', mouse: '#d9702a' };
const INK = '#2e2618';

const GLADES = CLEARINGS.map((c) => {
  const rand = rng(900 + c.id);
  const p = [rand() * 6.3, rand() * 6.3, rand() * 6.3];
  const R = GLADE_R / PX;
  const radius = (a) => R * (1 + 0.07 * Math.sin(3 * a + p[0]) + 0.045 * Math.sin(5 * a + p[1]) + 0.03 * Math.sin(8 * a + p[2]));
  return { c, cx: c.x / PX, cy: c.y / PX, R, radius, rand };
});
function inGlade(g, x, y, k = 1) {
  const dx = x - g.cx; const dy = y - g.cy;
  return Math.hypot(dx, dy) <= g.radius(Math.atan2(dy, dx)) * k;
}

function drawGlade(ctx, g) {
  const rand = rng(1300 + g.c.id);
  const flower = SUIT_FLOWER[g.c.suit];
  const R = Math.ceil(g.R * 1.15);
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) {
      const X = g.cx + x; const Y = g.cy + y;
      const d = Math.hypot(x, y); const rr = g.radius(Math.atan2(y, x));
      if (d > rr) continue;
      const f = d / rr;
      let col = rand() < 0.12 ? '#cdd895' : rand() < 0.1 ? '#b3c37b' : '#c2cf8a';
      if (f > 0.93) col = rand() < 0.5 ? '#86a05a' : '#8fa863';
      else if (f > 0.86) col = rand() < 0.5 ? '#a9bb74' : '#b2c27c';
      // A trodden dirt yard in the middle, where pieces stand.
      const yard = 0.55 + 0.05 * Math.sin(Math.atan2(y, x) * 4 + g.c.id);
      if (f < yard) col = rand() < 0.1 ? '#cdb37d' : rand() < 0.08 ? '#e0cc9a' : '#d6c08c';
      else if (f < yard + 0.05 && rand() < 0.6) col = '#c7b783';
      rect(ctx, X, Y, 1, 1, col);
      // Flowers in the suit's colour, and some white ones, around the meadow ring.
      if (f > yard + 0.08 && f < 0.88 && rand() < 0.05) { px(ctx, X, Y, rand() < 0.65 ? flower : '#fbf6e6'); if (rand() < 0.4) px(ctx, X, Y + 1, '#5f8a3e'); }
    }
  }
  // Bushes on the rim.
  for (let k = 0; k < 14; k++) {
    const a = rand() * Math.PI * 2; const r = g.radius(a) * (0.93 + rand() * 0.06);
    const x = g.cx + Math.cos(a) * r; const y = g.cy + Math.sin(a) * r;
    rect(ctx, x - 1, y - 1, 3, 2, '#5a8740'); px(ctx, x, y - 2, '#6f9c4e'); px(ctx, x - 1, y - 1, '#6f9c4e'); rect(ctx, x - 1, y + 1, 3, 1, 'rgba(20,14,8,0.25)');
  }
}

// Little dwellings, a touch bigger than the units so they read as homes.
// (x, y) is the bottom centre; each returns its chimney top for the smoke.
function tri(ctx, x, top, rows, w0, roof) {
  for (let k = 0; k < rows; k++) {
    const w = w0 + 2 * k;
    rect(ctx, x - Math.floor(w / 2) - 1, top + k, w + 2, 1, INK);
    rect(ctx, x - Math.floor(w / 2), top + k, Math.ceil(w / 2), 1, shade(roof, 0.12));
    rect(ctx, x, top + k, Math.floor(w / 2), 1, shade(roof, -0.1));
    if (k % 2 && k > 1) for (let i = -Math.floor(w / 2) + 1; i < Math.floor(w / 2); i += 3) px(ctx, x + i, top + k, shade(roof, -0.2));
  }
}
function cottage(ctx, x, y, roof) {
  x = Math.round(x); y = Math.round(y);
  rect(ctx, x - 8, y + 1, 18, 1, 'rgba(20,14,8,0.28)');
  rect(ctx, x - 8, y - 9, 17, 10, INK); rect(ctx, x - 7, y - 8, 15, 8, '#efe2c2'); rect(ctx, x + 2, y - 8, 6, 8, '#ddcca6');
  for (let k = 0; k < 3; k++) rect(ctx, x - 7, y - 7 + k * 3, 15, 1, '#d9c79f');
  rect(ctx, x - 2, y - 5, 4, 5, INK); rect(ctx, x - 1, y - 4, 2, 4, '#7a4f2a'); px(ctx, x, y - 2, '#d9b44a');
  rect(ctx, x - 6, y - 7, 3, 3, INK); rect(ctx, x - 5, y - 6, 1, 1, '#fff3bd'); px(ctx, x - 6, y - 7, '#f6d77a'); rect(ctx, x - 6, y - 6, 1, 1, '#f6d77a'); rect(ctx, x - 5, y - 7, 2, 1, '#f6d77a');
  rect(ctx, x + 4, y - 7, 3, 3, INK); rect(ctx, x + 5, y - 6, 1, 1, '#f6d77a');
  rect(ctx, x + 4, y - 18, 3, 6, INK); rect(ctx, x + 5, y - 17, 1, 4, '#9a948a');
  tri(ctx, x, y - 17, 8, 3, roof);
  return [x + 5, y - 19];
}
function burrow(ctx, x, y, roof) {
  x = Math.round(x); y = Math.round(y);
  rect(ctx, x - 10, y + 1, 21, 1, 'rgba(20,14,8,0.28)');
  const rows = [7, 11, 15, 17, 19, 19, 19, 19, 19];
  rows.forEach((w, k) => { rect(ctx, x - Math.floor(w / 2) - 1, y - 8 + k, w + 2, 1, INK); rect(ctx, x - Math.floor(w / 2), y - 8 + k, Math.ceil(w / 2), 1, k < 2 ? '#7aa858' : '#5f8f45'); rect(ctx, x, y - 8 + k, Math.floor(w / 2), 1, k < 2 ? '#6f9c4e' : '#507c3a'); });
  for (const [dx, dy] of [[-6, -5], [5, -6], [-2, -7], [7, -3]]) px(ctx, x + dx, y + dy, '#8bbb68');
  rect(ctx, x - 3, y - 5, 6, 6, INK); rect(ctx, x - 2, y - 4, 4, 5, '#7a4f2a'); rect(ctx, x - 1, y - 5, 2, 1, INK); px(ctx, x + 1, y - 2, '#d9b44a');
  rect(ctx, x + 4, y - 4, 3, 3, INK); px(ctx, x + 5, y - 3, '#f6d77a');
  rect(ctx, x - 7, y - 4, 3, 3, INK); px(ctx, x - 6, y - 3, '#f6d77a');
  px(ctx, x - 5, y - 8, SUIT_FLOWER.rabbit); px(ctx, x + 3, y - 9, '#fbf6e6'); px(ctx, x + 6, y - 7, SUIT_FLOWER.rabbit);
  rect(ctx, x - 5, y - 13, 2, 5, INK); rect(ctx, x - 5, y - 14, 2, 1, '#7a746a');
  return [x - 4, y - 15];
}
function mushroom(ctx, x, y, roof) {
  x = Math.round(x); y = Math.round(y);
  rect(ctx, x - 8, y + 1, 17, 1, 'rgba(20,14,8,0.28)');
  rect(ctx, x - 5, y - 8, 11, 9, INK); rect(ctx, x - 4, y - 7, 9, 7, '#f1e6cc'); rect(ctx, x + 1, y - 7, 3, 7, '#e2d4b4');
  rect(ctx, x - 1, y - 4, 3, 4, INK); rect(ctx, x, y - 3, 1, 3, '#7a4f2a');
  rect(ctx, x - 4, y - 6, 2, 2, INK); px(ctx, x - 3, y - 5, '#f6d77a');
  const cap = [7, 11, 15, 17, 17, 17];
  cap.forEach((w, k) => { rect(ctx, x - Math.floor(w / 2) - 1, y - 14 + k, w + 2, 1, INK); rect(ctx, x - Math.floor(w / 2), y - 14 + k, Math.ceil(w / 2), 1, k === 0 ? shade(roof, 0.15) : shade(roof, 0.05)); rect(ctx, x, y - 14 + k, Math.floor(w / 2), 1, shade(roof, -0.1)); });
  rect(ctx, x - 9, y - 8, 19, 1, INK);
  for (const [dx, dy] of [[-5, -11], [-1, -13], [3, -11], [6, -10], [-3, -9], [1, -10]]) px(ctx, x + dx, y + dy, '#fbf6e6');
  px(ctx, x + 4, y - 12, '#fbf6e6');
  rect(ctx, x + 5, y - 18, 2, 5, INK); rect(ctx, x + 5, y - 19, 2, 1, '#7a746a');
  return [x + 6, y - 20];
}
const DWELL = { fox: cottage, rabbit: burrow, mouse: mushroom };

function millHouse(ctx, x, y) {
  x = Math.round(x); y = Math.round(y);
  rect(ctx, x - 9, y + 1, 19, 1, 'rgba(20,14,8,0.28)');
  rect(ctx, x - 8, y - 11, 17, 12, INK); rect(ctx, x - 7, y - 10, 15, 10, '#b9b2a3'); rect(ctx, x + 2, y - 10, 6, 10, '#a69f90');
  for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) rect(ctx, x - 7 + ((k * 4 + i * 5) % 14), y - 9 + k * 2, 2, 1, '#8f8778');
  rect(ctx, x - 2, y - 5, 4, 5, INK); rect(ctx, x - 1, y - 4, 2, 4, '#7a4f2a');
  rect(ctx, x + 3, y - 9, 3, 3, INK); px(ctx, x + 4, y - 8, '#f6d77a');
  rect(ctx, x - 6, y - 21, 3, 6, INK); rect(ctx, x - 5, y - 20, 1, 4, '#9a948a');
  tri(ctx, x, y - 19, 8, 3, '#8a5a33');
  return [x - 5, y - 22];
}
// Water wheel, drawn every tick so it turns: a rim, 8 spokes and paddles.
function wheel(ctx, x, y, step) {
  const r = 7;
  for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; px(ctx, x + Math.cos(t) * r, y + Math.sin(t) * r, INK); }
  for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; px(ctx, x + Math.cos(t) * (r - 1), y + Math.sin(t) * (r - 1), '#8a5a33'); }
  for (let k = 0; k < 4; k++) {
    const t = ((k + step / 2) / 4) * Math.PI;
    for (let d = -r; d <= r; d++) px(ctx, x + Math.cos(t) * d, y + Math.sin(t) * d, '#6b4423');
  }
  for (let k = 0; k < 8; k++) { const t = ((k + step) / 8) * Math.PI * 2; rect(ctx, x + Math.cos(t) * (r + 1) - 0.5, y + Math.sin(t) * (r + 1) - 0.5, 2, 2, '#5a3a20'); }
  px(ctx, x, y, '#c3c8cf');
}

// Where things sit in each glade: dwellings round the rim away from paths and the river,
// and a mill on the river where it runs through.
function angleDiff(a, b) { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }
const SITES = GLADES.map((g) => {
  const avoid = [];
  for (const pix of PATH_PIX) for (const [x, y] of pix) { const d = Math.hypot(x - g.cx, y - g.cy); if (d > g.R * 0.7 && d < g.R) { avoid.push(Math.atan2(y - g.cy, x - g.cx)); break; } }
  // both ends of each path (a path may leave the glade at its start or end)
  for (const pix of PATH_PIX) for (let i = pix.length - 1; i >= 0; i--) { const [x, y] = pix[i]; const d = Math.hypot(x - g.cx, y - g.cy); if (d > g.R * 0.7 && d < g.R) { avoid.push(Math.atan2(y - g.cy, x - g.cx)); break; } }
  const river = [];
  for (const [x, y] of RIVER_PIX) { const d = Math.hypot(x - g.cx, y - g.cy); if (d > g.R * 0.72 && d < g.R * 0.8) river.push([x, y, Math.atan2(y - g.cy, x - g.cx)]); }
  for (const r of river) avoid.push(r[2]);
  let mill = null;
  if (river.length) {
    // the river point nearest the lower half of the glade looks best for a mill
    const r = river.slice().sort((a, b) => b[1] - a[1])[0];
    const side = Math.cos(r[2]) >= 0 ? 1 : -1;
    mill = { wx: r[0], wy: r[1], hx: r[0] + side * 15, hy: r[1] + 5, a: r[2] };
    avoid.push(Math.atan2(mill.hy - g.cy, mill.hx - g.cx));
  }
  const picks = [];
  const cands = [];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const clear = Math.min(...avoid.map((v) => angleDiff(a, v)), Math.PI);
    const diag = Math.abs(Math.sin(2 * a)); // diagonals leave the middle free for pieces
    cands.push({ a, score: Math.min(clear, 0.9) + diag * 0.5 });
  }
  cands.sort((x, y) => y.score - x.score);
  for (const c of cands) {
    if (picks.length >= (mill ? 2 : 3)) break;
    if (Math.min(...avoid.map((v) => angleDiff(c.a, v)), Math.PI) < 0.42) continue;
    if (picks.some((p) => angleDiff(p, c.a) < 1.0)) continue;
    picks.push(c.a);
  }
  const homes = picks.map((a) => { const r = g.radius(a) * 0.84; return { x: g.cx + Math.cos(a) * r, y: g.cy + Math.sin(a) * r + 5 }; });
  return { homes, mill };
});

// ---------------- Paths, river, bridges ----------------
function drawPaths(ctx) {
  for (const pix of PATH_PIX) brush(ctx, pix, 5.2, '#7d5f35');
  for (const pix of PATH_PIX) brush(ctx, pix, 4.2, '#c9ae78');
  const rand = rng(31);
  ctx.fillStyle = '#b39a6c';
  for (const pix of PATH_PIX) for (let i = 0; i < pix.length; i += 9) if (rand() < 0.5) ctx.fillRect(Math.round(pix[i][0] + (rand() - 0.5) * 6), Math.round(pix[i][1] + (rand() - 0.5) * 6), 1, 1);
  ctx.fillStyle = '#d9c393';
  for (const pix of PATH_PIX) for (let i = 4; i < pix.length; i += 11) if (rand() < 0.5) ctx.fillRect(Math.round(pix[i][0] + (rand() - 0.5) * 5), Math.round(pix[i][1] + (rand() - 0.5) * 5), 1, 1);
}
function drawRiver(ctx) {
  brush(ctx, RIVER_PIX, 5.6, '#6f8f4f');
  brush(ctx, RIVER_PIX, 4.6, '#3f86ad');
  brush(ctx, RIVER_PIX, 2.2, '#5a9fc4');
}
function drawBridges(ctx) {
  const mask = new Set(RIVER_PIX.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`));
  for (const pix of PATH_PIX) {
    let hit = -1;
    for (let i = 0; i < pix.length; i++) if (mask.has(`${Math.round(pix[i][0])},${Math.round(pix[i][1])}`)) { hit = i; break; }
    if (hit < 0) continue;
    const [hx, hy] = pix[hit];
    if (CLEARINGS.some((c) => Math.hypot(hx * PX - c.x, hy * PX - c.y) < GLADE_R)) continue;
    const a = pix[Math.max(0, hit - 8)]; const b = pix[Math.min(pix.length - 1, hit + 8)];
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l; const uy = dy / l;
    for (let t = -8; t <= 8; t += 0.5) { ctx.fillStyle = '#6b4a2b'; disc(ctx, hx + ux * t, hy + uy * t, 4.2); }
    for (let t = -8; t <= 8; t += 0.5) { ctx.fillStyle = Math.round(t) % 2 ? '#9a6a3a' : '#8a5a33'; disc(ctx, hx + ux * t, hy + uy * t, 3.2); }
  }
}

// ---------------- Trees ----------------
function blockedMask() {
  const m = new Uint8Array(W * H);
  const mark = (pix, r) => { for (const [x, y] of pix) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = Math.round(x) + dx; const Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1; } };
  for (const pix of PATH_PIX) mark(pix, 8);
  mark(RIVER_PIX, 8);
  return m;
}
function spots() {
  const rand = rng(4242);
  const mask = blockedMask();
  const out = [];
  for (let gy = 4; gy < H - 2; gy += 4) {
    for (let gx = 3; gx < W - 3; gx += 4.4) {
      const x = gx + (gy % 8 ? 2 : 0) + (rand() - 0.5) * 2.4;
      const y = gy + (rand() - 0.5) * 2;
      if (GLADES.some((g) => inGlade(g, x, y + 2, 1.06))) continue;
      if (mask[Math.round(y) * W + Math.round(x)]) continue;
      const mx = x * PX; const my = y * PX;
      const grove = Math.sin(mx / 520) * Math.cos(my / 430) + Math.sin((mx + my) / 900) * 0.6;
      if (rand() < (grove > 0.25 ? 0.15 : grove > -0.3 ? 0.55 : 0.88)) continue;
      out.push({ x: Math.round(x), y: Math.round(y), kind: rand(), tint: (rand() - 0.5) * 0.08 });
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

const SMOKE = [];
function ground(ctx) {
  const rand = rng(99);
  ctx.fillStyle = '#93ad6a';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H * 0.08; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#9bb572' : '#8aa462';
    ctx.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 1, 1);
  }
  for (const g of GLADES) drawGlade(ctx, g);
  drawPaths(ctx);
  drawRiver(ctx);
  drawBridges(ctx);
  SMOKE.length = 0;
  GLADES.forEach((g, i) => {
    const site = SITES[i];
    if (site.mill) SMOKE.push(millHouse(ctx, site.mill.hx, site.mill.hy));
    for (const h of site.homes.sort((a, b) => a.y - b.y)) SMOKE.push(DWELL[g.c.suit](ctx, h.x, h.y, ROOF[g.c.suit]));
  });
}

function frame(sp, f) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ground(ctx);
  for (const s of sp) {
    const lean = f === null ? 0 : LEAN[(f + Math.floor(s.x / 5) + (s.kind > 0.5 ? 1 : 0)) % 4];
    const base = s.kind < 0.55 ? '#3f6b3a' : '#5a8740';
    tree(ctx, s.x, s.y, s.kind < 0.55 ? CONIFER : BROADLEAF, shade(base, s.tint), lean);
  }
  return c;
}

// ---------------- Animation overlay ----------------
const CENTRE = RIVER_PIX.filter((_, i) => i % 2 === 0).map(([x, y]) => [Math.round(x), Math.round(y)]);
function drawWater(ctx, tick, rand) {
  const n = CENTRE.length;
  for (let i = 0; i < n; i++) {
    const p = (((i - tick * 2) % 14) + 14) % 14;
    if (p < 5) { ctx.fillStyle = p < 2 ? '#8fc8df' : '#76b6d4'; const [x, y] = CENTRE[i]; ctx.fillRect(x, y, 1, 1); }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let g = 0; g < 11; g++) {
    const i = Math.floor((g * n) / 11 + tick * 1.5) % n;
    const [x, y] = CENTRE[i];
    ctx.fillRect(x + ((g % 3) - 1), y + (((g >> 1) % 3) - 1), 1, 1);
  }
  for (let k = 0; k < 4; k++) {
    const [x, y] = CENTRE[Math.floor(rand() * n)];
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(x + Math.round((rand() - 0.5) * 6), y + Math.round((rand() - 0.5) * 6), 1, 1);
  }
}
// Chimney smoke: little puffs that rise, drift with the wind and fade.
function drawSmoke(ctx, tick) {
  SMOKE.forEach(([x, y], i) => {
    for (let k = 0; k < 3; k++) {
      const t = ((tick + i * 7 + k * 9) % 27) / 27;
      const sx = x + Math.round(t * 5 + Math.sin(t * 6 + i) * 1);
      const sy = y - Math.round(t * 12);
      ctx.fillStyle = `rgba(236,232,224,${(0.85 * (1 - t)).toFixed(2)})`;
      const s = t < 0.35 ? 1 : 2;
      ctx.fillRect(sx, sy, s, s);
    }
  });
}
function drawMills(ctx, tick) {
  for (const site of SITES) if (site.mill) wheel(ctx, Math.round(site.mill.wx), Math.round(site.mill.wy), tick % 8);
}

/** Mount the woodland into a canvas covering the whole map. */
export function mountTrees(canvas) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const sp = spots();
  const still = frame(sp, null);
  const sway = [0, 1, 2, 3].map((f) => frame(sp, f));
  ctx.drawImage(still, 0, 0);
  const overlay = (tick, rand) => { drawWater(ctx, tick, rand); drawMills(ctx, tick); drawSmoke(ctx, tick); };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { overlay(0, rng(1)); return; }
  const rand = rng(7);
  let gust = null; let next = performance.now() + 1500; let tick = 0; let swayTick = 0;
  setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    tick++;
    if (!gust && now > next) gust = { x: -60, y: 40 + rand() * (H - 80), r: 70 + rand() * 60, speed: 9 + rand() * 6 };
    ctx.drawImage(still, 0, 0);
    if (gust) {
      swayTick++;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(gust.x, gust.y, gust.r, gust.r * 0.7, 0, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(sway[swayTick % 4], 0, 0);
      ctx.restore();
      gust.x += gust.speed;
      if (gust.x - gust.r > W) { gust = null; next = now + 1800 + rand() * 3500; }
    }
    overlay(tick, rand);
  }, 130);
}

/** The winding path between two adjacent clearings, from a to b, in map units (null if none). */
export function pathBetween(a, b) {
  const k = PATHS.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (k < 0) return null;
  const pts = PATH_LINES[k].map((p) => p.slice());
  return PATHS[k][0] === a ? pts : pts.reverse();
}
