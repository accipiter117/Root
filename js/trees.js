// The woodland floor: pixel-art trees that sway when a gust passes through.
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

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

function spots() {
  const rand = rng(4242);
  const out = [];
  for (let gy = 4; gy < H - 2; gy += 4) {
    for (let gx = 3; gx < W - 3; gx += 4.4) {
      const x = gx + (gy % 8 ? 2 : 0) + (rand() - 0.5) * 2.4;
      const y = gy + (rand() - 0.5) * 2;
      const mx = x * PX; const my = y * PX;
      if (CLEARINGS.some((c) => Math.hypot(mx - c.x, my - c.y) < 410)) continue;
      if (PATHS.some(([a, b]) => segDist(mx, my, CLEARINGS[a].x, CLEARINGS[a].y, CLEARINGS[b].x, CLEARINGS[b].y) < 105)) continue;
      if (RIVERS.some(([a, b]) => segDist(mx, my, CLEARINGS[a].x, CLEARINGS[a].y, CLEARINGS[b].x, CLEARINGS[b].y) < 60)) continue;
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

/** Mount the swaying wood into a canvas that fills the map's 4600 x 4400 space. */
export function mountTrees(canvas) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const sp = spots();
  const still = frame(sp, null);
  const sway = [0, 1, 2, 3].map((f) => frame(sp, f));
  ctx.drawImage(still, 0, 0);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const rand = rng(7);
  let gust = null; let next = performance.now() + 1500; let tick = 0;
  setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    if (!gust && now > next) gust = { x: -60, y: 40 + rand() * (H - 80), r: 70 + rand() * 60, speed: 9 + rand() * 6 };
    ctx.drawImage(still, 0, 0);
    if (gust) {
      tick++;
      // Trees under the gust take their sway frame; they rejoin the still wood once it passes.
      const f = sway[tick % 4];
      ctx.save();
      ctx.beginPath(); ctx.ellipse(gust.x, gust.y, gust.r, gust.r * 0.7, 0, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(f, 0, 0);
      ctx.restore();
      gust.x += gust.speed;
      if (gust.x - gust.r > W) { gust = null; next = now + 1800 + rand() * 3500; }
    }
  }, 130);
}
