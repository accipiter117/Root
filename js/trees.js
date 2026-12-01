// The woodland floor, all in pixels: winding dirt paths, meandering rivers
// with flowing water and drifting glints (as on Atlas), bridges, and trees
// that sway when a gust passes through.
// The tree shapes, lighting and sway are ported from Atlas
// (src/render/art/terrainProps.js), so the two games share a look.
// Cosmetic only: it has its own random stream and never touches the game state.

import { CLEARINGS, PATHS, RIVERS } from './data.js';

const PX = 8; // map units per art pixel
const W = 4600 / PX; const H = 4400 / PX;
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

// Paths wander a little; the river wanders a lot and runs off the map at both ends.
const PATH_LINES = PATHS.map(([a, b], k) => wander(C(a), C(b), 45, 100 + k));
const RIVER_LINE = (() => {
  // Root's river: from the top edge down through 4 to 9, 10, 6 and 3, and out to the left edge.
  const stops = [[2700, -40], C(4), C(9), C(10), C(6), C(3), [-40, 3800]];
  const order = [stops[0], ...RIVERS.length ? [C(RIVERS[0][0]), ...RIVERS.map(([, b]) => C(b))] : [], stops[6]];
  let pts = [];
  for (let i = 0; i < order.length - 1; i++) {
    const seg = wander(order[i], order[i + 1], 150, 500 + i, 30);
    pts = pts.concat(i ? seg.slice(1) : seg);
  }
  return pts;
})();

// Pixel brush: a filled disc of radius r at (x, y) in art pixels.
function disc(ctx, x, y, r) {
  const ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r + 0.3) ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
}
// Every art pixel along a line, densely sampled.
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

function drawPaths(ctx) {
  for (const pix of PATH_PIX) brush(ctx, pix, 5.2, '#7d5f35');
  for (const pix of PATH_PIX) brush(ctx, pix, 4.2, '#c9ae78');
  const rand = rng(31);
  ctx.fillStyle = '#b39a6c';
  for (const pix of PATH_PIX) for (let i = 0; i < pix.length; i += 9) if (rand() < 0.5) ctx.fillRect(Math.round(pix[i][0] + (rand() - 0.5) * 6), Math.round(pix[i][1] + (rand() - 0.5) * 6), 1, 1);
  ctx.fillStyle = '#d9c393';
  for (const pix of PATH_PIX) for (let i = 4; i < pix.length; i += 11) if (rand() < 0.5) ctx.fillRect(Math.round(pix[i][0] + (rand() - 0.5) * 5), Math.round(pix[i][1] + (rand() - 0.5) * 5), 1, 1);
}

// The river's still layer: banks and body. Its light centre is drawn each tick, flowing.
function drawRiver(ctx) {
  brush(ctx, RIVER_PIX, 5.6, '#6f8f4f');
  brush(ctx, RIVER_PIX, 4.6, '#3f86ad');
  brush(ctx, RIVER_PIX, 2.2, '#5a9fc4');
}

// Bridges where a path crosses the river: planks across, with rails.
function drawBridges(ctx) {
  const mask = new Set(RIVER_PIX.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`));
  for (const pix of PATH_PIX) {
    let hit = -1;
    for (let i = 0; i < pix.length; i++) if (mask.has(`${Math.round(pix[i][0])},${Math.round(pix[i][1])}`)) { hit = i; break; }
    if (hit < 0) continue;
    // ignore crossings right at a clearing (the river ends there)
    const [hx, hy] = pix[hit];
    if (CLEARINGS.some((c) => Math.hypot(hx * PX - c.x, hy * PX - c.y) < 420)) continue;
    const a = pix[Math.max(0, hit - 8)]; const b = pix[Math.min(pix.length - 1, hit + 8)];
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l; const uy = dy / l;
    for (let t = -8; t <= 8; t += 0.5) {
      const x = hx + ux * t; const y = hy + uy * t;
      ctx.fillStyle = '#6b4a2b'; disc(ctx, x, y, 4.2);
    }
    for (let t = -8; t <= 8; t += 0.5) {
      const x = hx + ux * t; const y = hy + uy * t;
      ctx.fillStyle = Math.round(t) % 2 ? '#9a6a3a' : '#8a5a33'; disc(ctx, x, y, 3.2);
    }
  }
}

// Pixels the trees must keep clear of.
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
      const mx = x * PX; const my = y * PX;
      if (CLEARINGS.some((c) => Math.hypot(mx - c.x, my - c.y) < 410)) continue;
      if (mask[Math.round(y) * W + Math.round(x)]) continue;
      // Thin the wood into groves and glades.
      const grove = Math.sin(mx / 520) * Math.cos(my / 430) + Math.sin((mx + my) / 900) * 0.6;
      if (rand() < (grove > 0.25 ? 0.15 : grove > -0.3 ? 0.55 : 0.88)) continue;
      out.push({ x: Math.round(x), y: Math.round(y), kind: rand(), tint: (rand() - 0.5) * 0.08 });
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

function ground(ctx) {
  const rand = rng(99);
  ctx.fillStyle = '#93ad6a';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H * 0.08; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#9bb572' : '#8aa462';
    ctx.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 1, 1);
  }
  drawPaths(ctx);
  drawRiver(ctx);
  drawBridges(ctx);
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

// Water animation, drawn over the still map each tick: the light centre flows downstream
// in dashes, glints drift along the current, and the odd sparkle winks on the surface.
const CENTRE = RIVER_PIX.filter((_, i) => i % 2 === 0).map(([x, y]) => [Math.round(x), Math.round(y)]);
function drawWater(ctx, tick, rand) {
  const n = CENTRE.length;
  for (let i = 0; i < n; i++) {
    const phase = (i - tick * 2) % 14;
    const p = (phase + 14) % 14;
    if (p < 5) { ctx.fillStyle = p < 2 ? '#8fc8df' : '#76b6d4'; const [x, y] = CENTRE[i]; ctx.fillRect(x, y, 1, 1); }
  }
  // Glints drifting downstream.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let g = 0; g < 9; g++) {
    const i = Math.floor((g * n) / 9 + tick * 1.5) % n;
    const [x, y] = CENTRE[i];
    ctx.fillRect(x + ((g % 3) - 1), y + (((g >> 1) % 3) - 1), 1, 1);
  }
  // Sparkles: a few random pixels on the water each tick.
  for (let k = 0; k < 4; k++) {
    const [x, y] = CENTRE[Math.floor(rand() * n)];
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(x + Math.round((rand() - 0.5) * 6), y + Math.round((rand() - 0.5) * 6), 1, 1);
  }
}

/** Mount the woodland into a canvas that fills the map's 4600 x 4400 space. */
export function mountTrees(canvas) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const sp = spots();
  const still = frame(sp, null);
  const sway = [0, 1, 2, 3].map((f) => frame(sp, f));
  ctx.drawImage(still, 0, 0);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { drawWater(ctx, 0, rng(1)); return; }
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
      // Trees under the gust take their sway frame; they rejoin the still wood once it passes.
      ctx.save();
      ctx.beginPath(); ctx.ellipse(gust.x, gust.y, gust.r, gust.r * 0.7, 0, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(sway[swayTick % 4], 0, 0);
      ctx.restore();
      gust.x += gust.speed;
      if (gust.x - gust.r > W) { gust = null; next = now + 1800 + rand() * 3500; }
    }
    drawWater(ctx, tick, rand);
  }, 130);
}
