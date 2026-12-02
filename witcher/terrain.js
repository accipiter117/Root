// The Witcher map floor, all in pixels (1 art pixel = 8 map units, like the woodland map):
// muddy countryside and dark forests, the Velen bogs, the Blue Mountains and Mahakam,
// a strip of sea at Novigrad, the Pontar with bridges, and settlements that grow from
// village to town to walled city. On top, an animated layer: flowing water, chimney
// smoke, crows wheeling across and clouds drifting over with their shadows.
// Cosmetic only: it has its own random stream and never touches the game state.

import { CLEARINGS, PATHS, MAP_W, MAP_H, FORESTS } from '../js/data.js';
import { PLACES, PONTAR, SEA, MOUNTAINS, BOGS } from './map.js';

const PX = 8;
const W = MAP_W / PX; const H = MAP_H / PX;
const GR = 500 / PX; // glade radius in art pixels
const INK = '#2a2219';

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
const CP = (i) => [CLEARINGS[i].x, CLEARINGS[i].y];
const PATH_PIX = PATHS.map(([a, b], k) => trace(wander(CP(a), CP(b), 55, 100 + k)));
const RIVER_PIX = (() => {
  let pts = [];
  for (let i = 0; i < PONTAR.length - 1; i++) { const seg = wander(PONTAR[i], PONTAR[i + 1], 150, 700 + i, 30); pts = pts.concat(i ? seg.slice(1) : seg); }
  return trace(pts);
})();
function brush(ctx, pix, r, colour) { ctx.fillStyle = colour; for (const [x, y] of pix) disc(ctx, x, y, r); }

// ---------------- Masks ----------------
const G = CLEARINGS.map((c) => ({ x: c.x / PX, y: c.y / PX, place: PLACES[c.id] }));
const inSea = (x, y) => SEA.some((s) => ((x * PX - s.x) / s.rx) ** 2 + ((y * PX - s.y) / s.ry) ** 2 < 1);
const bogAt = (x, y) => { let v = 0; for (const b of BOGS) { const d = Math.hypot(x * PX - b.x, y * PX - b.y) / b.r; if (d < 1) v = Math.max(v, 1 - d); } return v; };
const inMountains = (x, y) => MOUNTAINS.some((m) => x * PX > m.x1 && x * PX < m.x2 && y * PX > m.y1 && y * PX < m.y2);
const nearGlade = (x, y, k = 1) => G.some((g) => Math.hypot(x - g.x, y - g.y) < GR * k);
function lineMask(r) {
  const m = new Uint8Array(W * H);
  const mark = (pix) => { for (const [x, y] of pix) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = Math.round(x) + dx; const Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1; } };
  PATH_PIX.forEach(mark); mark(RIVER_PIX);
  return m;
}

// ---------------- Ground, sea, bogs ----------------
function ground(ctx, rand) {
  ctx.fillStyle = '#7d9358'; ctx.fillRect(0, 0, W, H);
  // broad patches of darker and paler grass so it isn't flat
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const n = Math.sin(x / 23) * Math.cos(y / 17) + Math.sin((x + y) / 41) * 0.7;
    if (n > 0.8) rect(ctx, x, y, 2, 2, '#738a50'); else if (n < -0.9) rect(ctx, x, y, 2, 2, '#879d60');
  }
  for (let i = 0; i < W * H * 0.07; i++) px(ctx, rand() * W, rand() * H, rand() < 0.5 ? '#869c5f' : '#6f864c');
}
function sea(ctx, rand) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inSea(x, y)) continue;
    const edge = !inSea(x - 2, y) || !inSea(x + 2, y) || !inSea(x, y - 2) || !inSea(x, y + 2);
    const sand = !inSea(x - 4, y) || !inSea(x + 4, y) || !inSea(x, y - 4) || !inSea(x, y + 4);
    px(ctx, x, y, edge ? '#d8c690' : sand ? '#4f8fae' : '#3a7194');
  }
  for (let i = 0; i < 160; i++) { const x = rand() * W; const y = rand() * H; if (inSea(x, y) && inSea(x + 6, y)) px(ctx, x, y, '#5d9dbc'); }
}
function bogs(ctx, rand) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = bogAt(x, y);
    if (v <= 0 || nearGlade(x, y, 0.9)) continue;
    const n = Math.sin(x / 5.3 + y / 7.1) * Math.cos(y / 4.7 - x / 9.3);
    if (v > 0.12 && n + v > 0.9) px(ctx, x, y, n > 0.6 ? '#3e5752' : '#47615a'); // standing water
    else if (rand() < v * 1.6) px(ctx, x, y, rand() < 0.5 ? '#626b40' : '#5a6139'); // sodden ground
  }
  // reeds and dead trees
  for (let i = 0; i < 900; i++) {
    const x = Math.round(rand() * W); const y = Math.round(rand() * H);
    const v = bogAt(x, y);
    if (v < 0.15 || nearGlade(x, y, 0.95)) continue;
    if (rand() < 0.86) { px(ctx, x, y, '#8c8a4a'); px(ctx, x, y - 1, '#a9a35a'); if (rand() < 0.5) px(ctx, x + 1, y - 2, '#a9a35a'); }
    else { rect(ctx, x, y - 6, 1, 6, '#4b3d2e'); px(ctx, x - 1, y - 4, '#4b3d2e'); px(ctx, x - 2, y - 5, '#4b3d2e'); px(ctx, x + 1, y - 3, '#4b3d2e'); px(ctx, x + 2, y - 4, '#4b3d2e'); }
  }
}

// ---------------- Mountains ----------------
// Each mountain gets its own skyline: one or two summits, a ragged ridge, its own rock
// colour and a snowline that depends on its height. Low ones near the edges of a range
// are green foothills, and pines climb the lower slopes.
const ROCK = [['#a39a8b', '#71695e'], ['#9a8670', '#6b5a48'], ['#8f97a0', '#626a74'], ['#a8a294', '#7a7468']];
function mountain(ctx, x, y, h, rand, hill) {
  const w = Math.round(h * (hill ? 2.2 : 1.2 + rand() * 0.7));
  const twin = !hill && rand() < 0.35;
  const s1 = w * (0.3 + rand() * 0.4); const s2 = twin ? (s1 < w / 2 ? s1 + w * 0.3 : s1 - w * 0.3) : -99;
  const pw = hill ? 0.6 : 0.8 + rand() * 0.6; const h2 = h * (0.6 + rand() * 0.25);
  const cols = []; let walk = 0;
  for (let i = 0; i < w; i++) {
    const f1 = Math.max(0, 1 - Math.abs(i - s1) / Math.max(s1, w - s1)) ** pw * h;
    const f2 = twin ? Math.max(0, 1 - Math.abs(i - s2) / (w * 0.4)) ** pw * h2 : 0;
    walk = Math.max(-2, Math.min(2, walk + (rand() - 0.5) * (hill ? 0.6 : 1.4)));
    cols.push(Math.max(1, Math.round(Math.max(f1, f2) + (hill ? 0 : walk))));
  }
  const [lit, dark] = hill ? ['#7f8f55', '#5f6e40'] : ROCK[Math.floor(rand() * ROCK.length)];
  const snow = !hill && h > 12 ? Math.round(h * (0.2 + rand() * 0.2)) : 0;
  const x0 = Math.round(x - w / 2);
  rect(ctx, x0, y + 1, w, 1, 'rgba(30,24,16,.3)');
  for (let i = 0; i < w; i++) {
    const top = cols[i]; const rising = i === 0 || cols[i] >= cols[i - 1] || (i < w - 1 && cols[i + 1] > cols[i]);
    const peakH = Math.max(...cols);
    for (let k = 0; k < top; k++) {
      const yy = y - k; const fromTop = top - 1 - k;
      let c = rising ? lit : dark;
      if (snow && k > peakH - snow - (i % 3 === 0 ? 1 : 0) && fromTop < snow + 1) c = rising ? '#f1f3f5' : '#c3cad2';
      else if (!hill && (k + i * 3) % 7 === 0) c = shade(c, -0.05); // strata
      px(ctx, x0 + i, yy, c);
    }
    px(ctx, x0 + i, y - top, shade(rising ? lit : dark, -0.25)); // dark ridge line
  }
  // pines on the lower slopes
  if (!hill) for (let k = 0; k < Math.round(w / 5); k++) {
    const i = Math.floor(rand() * w); const yy = y - Math.floor(rand() * Math.min(cols[i], h * 0.35));
    rect(ctx, x0 + i, yy - 2, 1, 3, '#2f5a35'); px(ctx, x0 + i - 1, yy, '#284d2d'); px(ctx, x0 + i + 1, yy, '#3c6a40');
  }
}
function mountains(ctx, rand) {
  const peaks = [];
  for (const m of MOUNTAINS) {
    for (let y = m.y1 / PX; y < m.y2 / PX; y += 6) for (let x = m.x1 / PX; x < m.x2 / PX; x += 8) {
      const jx = x + (rand() - 0.5) * 8; const jy = y + (rand() - 0.5) * 5;
      if (jx < -6 || jy < 4 || jx > W + 6 || jy > H + 12 || nearGlade(jx, jy, 1.05) || rand() < 0.22) continue;
      // nearer the edge of the range: lower, and often green foothills
      const edge = Math.min(jx - m.x1 / PX, m.x2 / PX - jx, jy - m.y1 / PX, m.y2 / PX - jy) / 20;
      const hill = edge < 0.6 && rand() < 0.65;
      const h = hill ? 4 + Math.round(rand() * 4) : Math.round(8 + rand() * 8 + Math.min(1, edge) * rand() * 10);
      peaks.push([jx, jy, h, hill]);
    }
  }
  peaks.sort((a, b) => a[1] - b[1]).forEach(([x, y, h, hill]) => mountain(ctx, Math.round(x), Math.round(y), h, rand, hill));
}

// ---------------- Paths, river, bridges ----------------
function paths(ctx) { for (const p of PATH_PIX) brush(ctx, p, 2.6, '#6e5634'); for (const p of PATH_PIX) brush(ctx, p, 1.8, '#b59b6a'); }
function river(ctx) { brush(ctx, RIVER_PIX, 6, '#5d7746'); brush(ctx, RIVER_PIX, 5, '#3c7799'); brush(ctx, RIVER_PIX, 2.4, '#5291b4'); }
const BRIDGES = (() => {
  const wet = new Uint8Array(W * H);
  for (const [x, y] of RIVER_PIX) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { if (dx * dx + dy * dy > 26) continue; const X = Math.round(x) + dx; const Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) wet[Y * W + X] = 1; }
  const isWet = ([x, y]) => wet[Math.round(y) * W + Math.round(x)] === 1;
  const out = [];
  for (const pix of PATH_PIX) {
    for (let i = 0; i < pix.length; i++) {
      if (!isWet(pix[i])) continue;
      let j = i; while (j + 1 < pix.length && isWet(pix[j + 1])) j++;
      const m = pix[(i + j) >> 1];
      if (j - i < 60 && !out.some((q) => Math.hypot(q.x - m[0], q.y - m[1]) < 24)) {
        const a = pix[Math.max(0, i - 6)]; const b = pix[Math.min(pix.length - 1, j + 6)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        out.push({ x: m[0], y: m[1], ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, half: Math.max(8, (j - i) / 4 + 3) });
      }
      i = j;
    }
  }
  return out;
})();
function bridges(ctx) {
  for (const { x, y, ux, uy, half } of BRIDGES) {
    const vx = -uy; const vy = ux; const R = Math.ceil(half + 5);
    const shadow = []; const deck = [];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const t = dx * ux + dy * uy; const s2 = dx * vx + dy * vy;
      if (Math.abs(t) > half) continue;
      const as = Math.abs(s2);
      if (as <= 3.6) deck.push([Math.round(x + dx), Math.round(y + dy), t, s2]);
      const ts = (dx - 1) * ux + (dy - 2) * uy; const ss = (dx - 1) * vx + (dy - 2) * vy;
      if (Math.abs(ts) <= half && Math.abs(ss) <= 3.6) shadow.push([Math.round(x + dx), Math.round(y + dy)]);
    }
    for (const [X, Y] of shadow) px(ctx, X, Y, 'rgba(18,28,36,.35)');
    for (const [X, Y, t, s2] of deck) {
      const as = Math.abs(s2);
      let c;
      if (as > 2.6) c = s2 < 0 ? '#b4ab9c' : '#6d645a'; // parapets, lit on one side
      else c = Math.floor(t + half) % 3 === 0 ? '#8c8273' : '#a09686'; // flagstones
      px(ctx, X, Y, c);
    }
    // a post at each corner
    for (const e of [-half, half]) for (const sd of [-3.2, 3.2]) { const X = x + ux * e + vx * sd; const Y = y + uy * e + vy * sd; rect(ctx, X - 1, Y - 1, 2, 2, '#5a5249'); px(ctx, X - 1, Y - 1, '#c2b9aa'); }
  }
}

// ---------------- Settlements ----------------
const SMOKE = [];
function hut(ctx, x, y, roof) { // thatched cottage
  rect(ctx, x - 5, y + 1, 11, 1, 'rgba(20,14,8,.3)');
  rect(ctx, x - 4, y - 5, 9, 6, INK); rect(ctx, x - 3, y - 4, 7, 4, '#cdb68a'); rect(ctx, x + 1, y - 4, 3, 4, '#b39d73');
  rect(ctx, x - 1, y - 3, 2, 3, '#5a3b20');
  for (let k = 0; k < 5; k++) rect(ctx, x - 5 + k, y - 6 - k, 11 - 2 * k, 1, k % 2 ? roof : shade(roof, -0.08));
  rect(ctx, x + 2, y - 11, 2, 3, '#6e665c');
  SMOKE.push([x + 2, y - 12]);
}
function house(ctx, x, y, roof) { // timber-framed two-storey house
  rect(ctx, x - 5, y + 1, 11, 1, 'rgba(20,14,8,.3)');
  rect(ctx, x - 4, y - 9, 9, 10, INK); rect(ctx, x - 3, y - 8, 7, 8, '#e3d6b8');
  rect(ctx, x - 3, y - 5, 7, 1, '#5a3b20'); rect(ctx, x, y - 8, 1, 8, '#5a3b20');
  px(ctx, x - 2, y - 7, '#3f5f7a'); px(ctx, x + 2, y - 7, '#3f5f7a'); rect(ctx, x + 1, y - 3, 2, 3, '#5a3b20');
  for (let k = 0; k < 4; k++) rect(ctx, x - 5 + k, y - 10 - k, 11 - 2 * k, 1, k % 2 ? roof : shade(roof, -0.1));
  rect(ctx, x - 3, y - 15, 2, 3, '#6e665c');
  SMOKE.push([x - 3, y - 16]);
}
function tower(ctx, x, y, h = 12) {
  rect(ctx, x - 3, y + 1, 7, 1, 'rgba(20,14,8,.3)');
  rect(ctx, x - 3, y - h, 7, h + 1, INK); rect(ctx, x - 2, y - h + 1, 5, h, '#a8a196'); rect(ctx, x + 1, y - h + 1, 2, h, '#8d867b');
  for (let k = -2; k <= 2; k += 2) rect(ctx, x + k, y - h - 1, 1, 1, '#a8a196');
  px(ctx, x, y - h + 4, INK);
}
function fields(ctx, g, rand, n) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2; const r = GR * (0.95 + rand() * 0.25);
    const x = Math.round(g.x + Math.cos(a) * r); const y = Math.round(g.y + Math.sin(a) * r * 0.8);
    const w = 8 + Math.round(rand() * 8); const h = 5 + Math.round(rand() * 4);
    const c = rand() < 0.5 ? ['#c9b25a', '#b89f4a'] : ['#8fa055', '#7f9149'];
    for (let k = 0; k < h; k++) rect(ctx, x - w / 2, y - h / 2 + k, w, 1, c[k % 2]);
  }
}
function pathAngles(id) {
  return PATHS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map((o) => Math.atan2(CLEARINGS[o].y - CLEARINGS[id].y, CLEARINGS[o].x - CLEARINGS[id].x));
}
const clear = (a, avoid, gap) => avoid.every((v) => { let d = Math.abs(a - v) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d > gap; });
// The cleared ground of a settlement: a ragged edge, meadow, then trodden earth where pieces stand.
function settlementGround(ctx, g, id, rand) {
  const p1 = rand() * 6.3; const p2 = rand() * 6.3;
  const edge = (a, k) => GR * k * (1 + 0.09 * Math.sin(3 * a + p1) + 0.05 * Math.sin(7 * a + p2));
  const R = Math.ceil(GR);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy); const a = Math.atan2(dy, dx);
    if (d < edge(a, 0.5)) px(ctx, g.x + dx, g.y + dy, rand() < 0.12 ? (rand() < 0.5 ? '#b8a372' : '#9a8558') : '#a99464');
    else if (d < edge(a, 0.88)) px(ctx, g.x + dx, g.y + dy, rand() < 0.1 ? '#86985b' : d > edge(a, 0.8) && rand() < 0.5 ? '#88995d' : '#93a466');
  }
  if (g.place.suit !== 'mouse' && g.place.name !== 'Kaer Morhen') fields(ctx, g, rand, g.place.suit === 'rabbit' ? 5 : 3);
}
function settlement(ctx, g, id, rand) {
  const kind = g.place.name === 'Kaer Morhen' ? 'keep' : g.place.suit; // rabbit = village, fox = town, mouse = city
  const avoid = pathAngles(id);
  const ring = [];
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; if (clear(a, avoid, 0.42)) ring.push(a); }
  const pick = (n, gap) => { const out = []; for (const a of ring.sort(() => rand() - 0.5)) { if (out.length >= n) break; if (out.every((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > gap)) out.push(a); } return out.sort((a, b) => Math.sin(a) - Math.sin(b)); };
  const at = (a, k) => [Math.round(g.x + Math.cos(a) * GR * k), Math.round(g.y + Math.sin(a) * GR * k * 0.9)];
  if (kind === 'rabbit') for (const a of pick(3, 1.1)) hut(ctx, ...at(a, 0.74), '#b38b45');
  if (kind === 'fox') for (const a of pick(5, 0.8)) house(ctx, ...at(a, 0.76), rand() < 0.5 ? '#8a3b2c' : '#6e4a3a');
  if (kind === 'keep') {
    // the old witcher fortress: a broken curtain wall and a tall keep on the mountainside
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2; if (!clear(a, avoid, 0.25) || (k > 70 && k < 84)) continue; // a breach
      const [x, y] = at(a, 0.9); rect(ctx, x, y - 3, 2, 4, '#7d776d'); px(ctx, x, y - 3, '#9d968a');
    }
    const [kx, ky] = at(-Math.PI / 2, 0.72);
    rect(ctx, kx - 7, ky + 1, 15, 1, 'rgba(20,14,8,.3)');
    rect(ctx, kx - 6, ky - 20, 13, 21, INK); rect(ctx, kx - 5, ky - 19, 11, 19, '#9d968a'); rect(ctx, kx + 1, ky - 19, 5, 19, '#7d776d');
    for (let i = -5; i <= 5; i += 2) rect(ctx, kx + i, ky - 22, 1, 2, '#9d968a');
    px(ctx, kx - 2, ky - 14, INK); px(ctx, kx + 2, ky - 14, INK); rect(ctx, kx - 1, ky - 5, 3, 5, '#3a2a1a');
    for (const a of pick(2, 1.4)) tower(ctx, ...at(a, 0.9), 13);
    SMOKE.push([kx + 4, ky - 23]);
  }
  if (kind === 'mouse') {
    // a stone wall with towers, broken where the roads come in, houses packed inside
    for (let k = 0; k < 160; k++) {
      const a = (k / 160) * Math.PI * 2; if (!clear(a, avoid, 0.2)) continue;
      const [x, y] = at(a, 0.93); rect(ctx, x, y - 2, 2, 3, '#8d867b'); px(ctx, x, y - 2, '#a8a196');
    }
    for (const a of pick(6, 0.7)) house(ctx, ...at(a, 0.7), rand() < 0.5 ? '#3f5a7a' : '#7a3b2c');
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; if (clear(a, avoid, 0.3)) tower(ctx, ...at(a, 0.93), 9 + (k % 3) * 2); }
  }
}

// ---------------- Trees ----------------
function tree(ctx, x, y, kind, tint, lean = 0) {
  if (kind < 0.62) { // pine
    const col = shade('#2f5a35', tint);
    const rows = [1, 3, 3, 5, 5, 7, 7];
    rect(ctx, x + 1, y + 1, 4, 1, 'rgba(20,14,8,.3)'); px(ctx, x, y, '#4a3420');
    rows.forEach((w, k) => { const r = y - rows.length + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const h = Math.ceil(w / 2); rect(ctx, x0, r, h, 1, shade(col, 0.1)); rect(ctx, x0 + h, r, w - h, 1, shade(col, -0.12)); });
  } else { // oak or birch, some turning yellow
    const col = shade(kind > 0.9 ? '#9a8a3a' : '#4e7a3c', tint);
    const rows = [3, 5, 5, 5, 3];
    rect(ctx, x + 1, y + 1, 4, 1, 'rgba(20,14,8,.3)'); rect(ctx, x, y - 1, 1, 2, '#4a3420');
    rows.forEach((w, k) => { const r = y - rows.length - 1 + k; const x0 = x - Math.floor(w / 2) + (k < rows.length / 2 ? lean : 0); const h = Math.ceil(w / 2); rect(ctx, x0, r, h, 1, shade(col, 0.1)); rect(ctx, x0 + h, r, w - h, 1, shade(col, -0.12)); });
  }
}
function treeSpots(rand) {
  const lines = lineMask(4);
  const spots = [];
  for (let gy = 4; gy < H; gy += 3.6) for (let gx = 2; gx < W; gx += 4) {
    const x = gx + (rand() - 0.5) * 3; const y = gy + (rand() - 0.5) * 2;
    if (x < 1 || y < 8 || x > W - 2 || y > H - 1) continue;
    if (nearGlade(x, y + 2, 1.08) || inSea(x, y) || inSea(x, y - 4) || inMountains(x, y) || bogAt(x, y) > 0.1) continue;
    if (lines[Math.round(y) * W + Math.round(x)]) continue;
    // thick woods around each of Root's forests, thinner farmland in between
    const near = Math.min(...FORESTS.map((f) => Math.hypot(x * PX - f.x, y * PX - f.y))) / 900;
    const wild = Math.sin(x / 13) * Math.cos(y / 11) * 0.3;
    if (rand() > 0.92 - near * 0.42 + wild) continue;
    spots.push([Math.round(x), Math.round(y), rand(), (rand() - 0.5) * 0.08]);
  }
  return spots.sort((a, b) => a[1] - b[1]);
}
const LEAN = [0, 1, 0, -1];
function drawTrees(ctx, spots, f) {
  for (const [x, y, k, t] of spots) tree(ctx, x, y, k, t, f === null ? 0 : LEAN[(f + Math.floor(x / 5) + (k > 0.62 ? 1 : 0)) % 4]);
}

// ---------------- Borders ----------------
// Each pixel belongs to a nation. North of the Pontar it's Redania or (annexed) Kaedwen,
// whichever clearing is nearer; south of it, Temeria, except Mahakam's mountains in the
// south-east. Where the river is the border, the river itself shows it.
export const NATIONS = { Redania: '#b3262c', Kaedwen: '#c9a92e', Temeria: '#3b62b0', Mahakam: '#8a7a66' };
const RIVER_Y = (() => {
  const ys = new Array(W).fill(null);
  for (const [x, y] of RIVER_PIX) { const X = Math.round(x); if (X >= 0 && X < W) ys[X] = ys[X] === null ? y : (ys[X] + y) / 2; }
  let last = ys.find((v) => v !== null);
  for (let i = 0; i < W; i++) { if (ys[i] === null) ys[i] = last; else last = ys[i]; }
  return ys;
})();
const NORTH = G.filter((g) => g.place.region === 'Redania' || g.place.region === 'Kaedwen');
// a little lumpy noise so borders wander like real ones instead of running ruler-straight
const wob = (x, y, k) => Math.sin(x / 9 + y / 13 + k) * 5 + Math.sin(y / 7 - x / 11 + k * 2) * 3.5 + Math.sin((x + y) / 4.5 + k) * 1.5;
function nationAt(x, y) {
  if (y < RIVER_Y[Math.max(0, Math.min(W - 1, x))]) {
    let best = null; let bd = Infinity;
    for (const g of NORTH) { const d = Math.hypot(x - g.x, y - g.y) + wob(x, y, g.place.region === 'Kaedwen' ? 1 : 4); if (d < bd) { bd = d; best = g; } }
    return best.place.region;
  }
  if ((x + wob(x, y, 7)) * PX > 5250 && (y + wob(x, y, 9)) * PX > 2850) return 'Mahakam';
  return 'Temeria';
}
const NATION_MAP = (() => {
  const m = new Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = nationAt(x, y);
  return m;
})();
function borders(ctx) {
  const at = (x, y) => NATION_MAP[y * W + x];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const n = at(x, y);
    const edge = at(x + 1, y) !== n || at(x, y + 1) !== n;
    if (!edge) continue;
    if (inSea(x, y)) continue;
    if (Math.abs(y - RIVER_Y[x]) < 9) continue; // the river is the border there
    if (nearGlade(x, y, 0.55)) continue; // keep the yards clear for pieces
    const other = at(x + 1, y) !== n ? at(x + 1, y) : at(x, y + 1);
    // a dotted line with a band of each nation's colour either side, like an old map
    ctx.fillStyle = NATIONS[n]; ctx.globalAlpha = 0.35; ctx.fillRect(x - 2, y - 2, 2, 2);
    ctx.fillStyle = NATIONS[other]; ctx.fillRect(x + 1, y + 1, 2, 2); ctx.globalAlpha = 1;
    if ((x + y) % 3 !== 0) px(ctx, x, y, '#3a1f17');
  }
}

// ---------------- Moving things ----------------
const CENTRE = RIVER_PIX.filter((_, i) => i % 2 === 0).map(([x, y]) => [Math.round(x), Math.round(y)]);
const UNDER = CENTRE.map(([x, y]) => BRIDGES.some((b) => Math.hypot(b.x - x, b.y - y) < b.half + 2));
function water(ctx, tick, rand) {
  const n = CENTRE.length;
  for (let i = 0; i < n; i++) { if (UNDER[i]) continue; const p = (((i - tick * 2) % 14) + 14) % 14; if (p < 5) px(ctx, CENTRE[i][0], CENTRE[i][1], p < 2 ? '#86bdd6' : '#6aa8c8'); }
  for (let g = 0; g < 9; g++) { const i = Math.floor((g * n) / 9 + tick * 1.5) % n; if (!UNDER[i]) px(ctx, CENTRE[i][0] + (g % 3) - 1, CENTRE[i][1], 'rgba(255,255,255,.8)'); }
  for (let k = 0; k < 6; k++) { const x = rand() * W; const y = rand() * H; if (inSea(x, y) && inSea(x + 3, y)) { px(ctx, x, y, 'rgba(255,255,255,.7)'); px(ctx, x + 1, y, 'rgba(255,255,255,.5)'); } }
}
function smoke(ctx, tick) {
  SMOKE.forEach(([x, y], i) => {
    for (let k = 0; k < 3; k++) {
      const t = ((tick + i * 7 + k * 9) % 27) / 27;
      ctx.fillStyle = `rgba(222,218,210,${(0.8 * (1 - t)).toFixed(2)})`;
      const s = t < 0.35 ? 1 : 2;
      ctx.fillRect(Math.round(x + t * 5 + Math.sin(t * 6 + i)), Math.round(y - t * 12), s, s);
    }
  });
}
// Clouds: soft pixel blobs drifting west to east, each with a shadow on the ground below.
function cloudSprite(seed) {
  const r = rng(seed); const w = 70 + Math.round(r() * 50); const h = 30 + Math.round(r() * 14);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const blobs = [];
  for (let i = 0; i < 9; i++) blobs.push([10 + r() * (w - 20), h * 0.55 + (r() - 0.5) * h * 0.35, 7 + r() * 9]);
  g.fillStyle = '#d8dde3'; for (const [x, y, rr] of blobs) disc(g, x, y + 2, rr);
  g.fillStyle = '#ffffff'; for (const [x, y, rr] of blobs) disc(g, x - 1, y, rr - 1.5);
  const s = document.createElement('canvas'); s.width = w; s.height = h;
  const sg = s.getContext('2d'); sg.fillStyle = '#1d2418'; for (const [x, y, rr] of blobs) disc(sg, x, y, rr);
  return { c, s, w, h };
}
function makeClouds() {
  const r = rng(77);
  return [0, 1, 2, 3].map((i) => ({ ...cloudSprite(300 + i), x: r() * W, y: 20 + r() * (H - 90), v: 0.18 + r() * 0.14 }));
}
function drawClouds(ctx, clouds) {
  for (const cl of clouds) {
    cl.x += cl.v; if (cl.x > W + 10) { cl.x = -cl.w - 10; cl.y = 20 + Math.random() * (H - 90); }
    ctx.globalAlpha = 0.16; ctx.drawImage(cl.s, Math.round(cl.x + 22), Math.round(cl.y + 46));
    ctx.globalAlpha = 0.62; ctx.drawImage(cl.c, Math.round(cl.x), Math.round(cl.y));
  }
  ctx.globalAlpha = 1;
}
// Crows: small flocks that wheel across the map now and then.
function makeFlock(r) {
  const fromLeft = r() < 0.5;
  const n = 3 + Math.floor(r() * 4);
  return { x: fromLeft ? -20 : W + 20, y: 30 + r() * (H - 60), vx: (fromLeft ? 1 : -1) * (0.9 + r() * 0.5), vy: (r() - 0.5) * 0.3, birds: Array.from({ length: n }, (_, i) => ({ dx: -i * 5 * (fromLeft ? 1 : -1) + (r() - 0.5) * 3, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3 + (r() - 0.5) * 2, ph: r() * 4 })) };
}
function drawBirds(ctx, flocks, tick, r) {
  for (let f = 0; f < flocks.length; f++) {
    const fl = flocks[f];
    fl.x += fl.vx; fl.y += fl.vy + Math.sin(tick / 9 + f) * 0.15;
    if (fl.x < -60 || fl.x > W + 60) { flocks[f] = makeFlock(r); continue; }
    for (const b of fl.birds) {
      const x = Math.round(fl.x + b.dx); const y = Math.round(fl.y + b.dy); const up = Math.floor(tick / 2 + b.ph) % 2 === 0;
      px(ctx, x, y + 4, 'rgba(20,24,16,.25)'); // a speck of shadow
      ctx.fillStyle = '#1e1c1a';
      ctx.fillRect(x, y, 1, 1);
      if (up) { ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1); }
      else { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x - 2, y + 1, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }
    }
  }
}

/** Draw the Witcher map into a canvas covering the whole map, and keep it moving. */
export function mountWitcherMap(canvas) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const b = base.getContext('2d');
  const rand = rng(1234);
  SMOKE.length = 0;
  ground(b, rand); sea(b, rand); bogs(b, rand);
  paths(b);
  G.forEach((g, i) => settlementGround(b, g, i, rand));
  river(b); bridges(b);
  G.forEach((g, i) => settlement(b, g, i, rand));
  mountains(b, rand);
  const spots = treeSpots(rand);
  const frameFor = (f) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(base, 0, 0); drawTrees(g, spots, f); borders(g);
    return c;
  };
  const still = frameFor(null);
  const sway = [0, 1, 2, 3].map(frameFor);
  const clouds = makeClouds();
  const r = rng(99);
  const flocks = [makeFlock(r), makeFlock(r)];
  let tick = 0; let gust = null; let next = performance.now() + 1500; let swayTick = 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = () => {
    ctx.drawImage(still, 0, 0);
    // a gust of wind rolls across and the trees under it sway, as on the woodland map and Atlas
    if (gust) {
      swayTick++;
      ctx.save(); ctx.beginPath(); ctx.ellipse(gust.x, gust.y, gust.r, gust.r * 0.7, 0, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(sway[swayTick % 4], 0, 0); ctx.restore();
    }
    water(ctx, tick, r); smoke(ctx, tick); drawBirds(ctx, flocks, tick, r); drawClouds(ctx, clouds);
  };
  frame();
  if (reduce) return;
  setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    tick++;
    if (!gust && now > next) gust = { x: -60, y: 40 + r() * (H - 80), r: 70 + r() * 60, speed: 9 + r() * 6 };
    if (gust) { gust.x += gust.speed; if (gust.x - gust.r > W) { gust = null; next = now + 1500 + r() * 3000; } }
    frame();
  }, 130);
}
