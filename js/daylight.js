// Time of day on the campaign map (Matthew, Dec 2026). Each faction's turn runs dawn, day and dusk
// (Birdsong, Daylight, Evening), on top of the four seasons. Nothing is repainted: three canvases sit
// over the board and recolour it.
//   #todDark  (multiply, under the pieces): the scenery's grade, with a band of low sun from the east at
//             dawn and the last light in the west at dusk, and lighter pools round every fire.
//   #todTint  (multiply, over the pieces): a lighter copy of the same grade, so soldiers and buildings
//             stay readable when the land has gone dark.
//   #todGlow  (normal, over everything on the map): warm haze round fires, flames on braziers and
//             torches, lit windows, and the cold or pale glow some characters carry.
// Lights come from main.js (braziers, buildings, units, set on each render) and from the world map's
// towns (windows). It never touches the game state.
import { PLACES } from '../world/world-data.js';

// The grade for each season and part of the day. D: the multiply colour over the land (white leaves it
// as it is); k: how much of it reaches the pieces; lit: how strongly fires show (0 to 1);
// band: [side, colour, strength], low sun on one side of the map.
const W = [255, 255, 255];
const G = {
  spring: { dawn: { D: [214, 168, 132], k: 0.5, lit: 0.65, band: ['e', [255, 206, 150], 0.6] }, dusk: { D: [128, 132, 176], k: 0.55, lit: 1, band: ['w', [176, 104, 136], 0.45] } },
  summer: { dawn: { D: [222, 176, 128], k: 0.48, lit: 0.6, band: ['e', [255, 214, 150], 0.65] }, dusk: { D: [134, 130, 172], k: 0.55, lit: 1, band: ['w', [190, 108, 118], 0.5] } },
  autumn: { dawn: { D: [206, 152, 112], k: 0.52, lit: 0.7, band: ['e', [250, 188, 128], 0.6] }, dusk: { D: [122, 116, 156], k: 0.58, lit: 1, band: ['w', [150, 82, 104], 0.45] } },
  winter: { dawn: { D: [204, 172, 180], k: 0.5, lit: 0.7, band: ['e', [255, 204, 186], 0.55] }, dusk: { D: [116, 128, 168], k: 0.58, lit: 1, band: ['w', [134, 106, 156], 0.4] } },
};
const DAY = { D: W, k: 0, lit: 0.12, band: ['e', W, 0] };
function gradeOf(part, season) { return part === 'day' || !G[season] ? DAY : G[season][part]; }

// Light kinds: glow colour, radius (map units), how much the darkness lifts there, the haze's strength.
const KIND = {
  brazier: { c: [255, 150, 60], r: 280, lift: 0.75, haze: 0.26 },
  forge: { c: [255, 120, 40], r: 300, lift: 0.7, haze: 0.28 },
  fire: { c: [255, 140, 50], r: 300, lift: 0.75, haze: 0.24 },
  window: { c: [255, 196, 110], r: 170, lift: 0.45, haze: 0.12 },
  keep: { c: [255, 190, 100], r: 400, lift: 0.6, haze: 0.16 },
  town: { c: [255, 184, 100], r: 260, lift: 0.5, haze: 0.16 },
  torch: { c: [255, 150, 60], r: 190, lift: 0.7, haze: 0.34 },
  lantern: { c: [255, 214, 120], r: 160, lift: 0.6, haze: 0.3 },
  hunt: { c: [70, 140, 255], r: 200, lift: 0.35, haze: 0.2 },
  ciri: { c: [120, 255, 190], r: 180, lift: 0.45, haze: 0.24 },
  medal: { c: [220, 230, 255], r: 110, lift: 0.3, haze: 0.22 },
  eyes: { c: [255, 60, 40], r: 26, lift: 0, haze: 0.3 },
  embers: { c: [255, 90, 30], r: 170, lift: 0.4, haze: 0.3 },
};

// Phones: fewer frames and coarser layers (light is soft; nobody sees the difference at that size).
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const STEP = PHONE ? 90 : 45; const Q = PHONE ? 0.33 : 0.5; const DPR = PHONE ? 1 : 2;
let el = null; let view = null; let want = null; let raf = 0; let last = 0; let lastNow = 0;
let cur = { D: W.slice(), k: 0, lit: 0.12, bandE: [W, 0], bandW: [W, 0] };
let wantSeason = 'spring'; let staticLights = []; let windows = null; let ORIG = { x: 0, y: 0 }; let KK = 8; let MAPW = 1; let MAPH = 1;
const sprites = {};

/** A soft round glow in one colour, drawn once and scaled. */
function glowSprite(c) {
  const key = c.join(',');
  if (sprites[key]) return sprites[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${key},1)`); gr.addColorStop(0.35, `rgba(${key},0.55)`); gr.addColorStop(1, `rgba(${key},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (sprites[key] = cv);
}
const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// Lit windows: a few warm specks round every town on the world map, more in cities.
const SPREAD = { village: [4, 5], hamlet: [2, 3], town: [8, 8], city: [16, 12], capital: [22, 14], palace: [10, 9], fort: [4, 4], castle: [5, 5], skcastle: [6, 6], longhouse: [3, 4], dwarftown: [10, 8], elfcity: [8, 9], villa: [3, 4], temple: [3, 4], prison: [4, 4], aretuza: [5, 5], witcher: [3, 4], tower: [2, 2], elftower: [2, 2] };
function makeWindows() {
  const out = [];
  for (const p of PLACES) {
    const s = SPREAD[p.k]; if (!s) continue;
    const [n, rad] = s; const X = (p.x - ORIG.x) * KK; const Y = (p.y - ORIG.y) * KK;
    const dots = [];
    for (let i = 0; i < n; i++) {
      const a = hash(p.x + i, p.y) * Math.PI * 2; const d = Math.sqrt(hash(p.y, p.x + i * 3)) * rad * KK;
      dots.push([X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.7, hash(i, p.x * 0.3 + p.y)]);
    }
    out.push({ x: X, y: Y, r: (rad + 5) * KK * 1.3, dots });
  }
  return out;
}

// Better: a lit window under every chimney the world map drew (its smoke spots), so the light sits on the
// houses themselves. Worked out once per painting; the scattered specks are the fallback until it's ready.
let houseSrc = null; let houseFrom = null; let houseDots = null;
function chimneyDots() {
  const live = houseSrc && houseSrc(); if (!live || !live.smoke) return null;
  if (live === houseFrom) return houseDots;
  houseFrom = live; houseDots = [];
  for (const [ax, ay, kind] of live.smoke) {
    if (kind) continue; // magic smoke isn't a hearth
    const X = (ax - ORIG.x) * KK; const Y = (ay - ORIG.y) * KK; const h = hash(ax, ay);
    houseDots.push([X - KK * 1.2, Y + KK * 3.2, h], [X + KK * 1.4, Y + KK * 3.4, hash(ay, ax)]);
    if (h < 0.35) houseDots.push([X + KK * 0.1, Y + KK * 5.2, h * 2]);
  }
  return houseDots;
}
/** Start the layers. opts: wrap (the map's section), before (the world canvas), after (#cam),
 * view() -> { a, e, f, ox, oy, sc } (the camera and the board's box), want() -> { part, season, on },
 * origin, k, mapW, mapH (the campaign's world-art origin, units per art pixel and board size). */
export function mountDaylight(opts) {
  stopDaylight();
  view = opts.view; want = opts.want; houseSrc = opts.houses || null; ORIG = opts.origin; KK = opts.k; MAPW = opts.mapW; MAPH = opts.mapH;
  windows = makeWindows();
  const mk = (id, blend, z) => { const c = document.createElement('canvas'); c.id = id; c.className = 'tod'; c.style.cssText = `position:absolute;pointer-events:none;z-index:${z};mix-blend-mode:${blend}`; return c; };
  el = { dark: mk('todDark', 'multiply', 0), tint: mk('todTint', 'multiply', 1), glow: mk('todGlow', 'normal', 1) };
  opts.before.after(el.dark); opts.after.after(el.tint, el.glow);
  cur = { ...gradeOf(want().part, want().season), bandE: [W, 0], bandW: [W, 0] }; cur.D = cur.D.slice();
  raf = requestAnimationFrame(frame);
}
export function stopDaylight() {
  cancelAnimationFrame(raf); raf = 0;
  if (el) for (const c of Object.values(el)) c.remove();
  el = null;
}
/** A battle at (x, y), map units: steel strikes sparks there for ms (brighter in the dark). */
const CLASH = [];
export function clash(x, y, ms = 2500) { CLASH.push({ x, y, t0: performance.now(), ms }); }
/** Fires and lit buildings on the board, in map units: [{ x, y, kind }]. */
export function setLights(list) { staticLights = list; }
/** Where the camera is looking from, so the layers line up with the board. */
export function placeLike(box) {
  if (!el) return;
  for (const c of Object.values(el)) { c.style.left = box.left + 'px'; c.style.top = box.top + 'px'; c.style.width = box.width + 'px'; c.style.height = box.height + 'px'; }
}
/** The part of the day being shown, for the ambience. */
export function shownPart() { return cur.D[2] > 240 && cur.lit < 0.3 ? 'day' : cur.band && cur.bandE[1] > cur.bandW[1] ? 'dawn' : 'dusk'; }

function size(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!el || now - last < STEP || document.hidden) return; // about 20 frames a second is plenty for light
  const dt = Math.min(500, now - (lastNow || now)); lastNow = now; last = now;
  const w = want(); wantSeason = w.season;
  // Ease toward the wanted grade (about two thirds of the way in half a second).
  const tg = gradeOf(w.on ? w.part : 'day', w.season);
  const e = 1 - Math.exp(-dt / 450);
  cur.D = mixC(cur.D, tg.D, e); cur.k += (tg.k - cur.k) * e; cur.lit += (tg.lit - cur.lit) * e;
  const [side, bc, bs] = tg.band;
  cur.bandE = [mixC(cur.bandE[0], side === 'e' ? bc : cur.bandE[0], e), cur.bandE[1] + ((side === 'e' ? bs : 0) - cur.bandE[1]) * e];
  cur.bandW = [mixC(cur.bandW[0], side === 'w' ? bc : cur.bandW[0], e), cur.bandW[1] + ((side === 'w' ? bs : 0) - cur.bandW[1]) * e];
  const v = view(); const box = el.glow.getBoundingClientRect();
  if (!v || !box || !box.width) return;
  const dpr = Math.min(DPR, window.devicePixelRatio || 1);
  const W2 = Math.round(box.width); const H2 = Math.round(box.height);
  const dark = cur.D[0] < 250 || cur.D[1] < 250 || cur.D[2] < 250;
  el.dark.style.display = el.tint.style.display = dark ? '' : 'none';
  // Map units to the layers' pixels.
  const s = v.a * v.sc; const X = (x) => v.a * (v.ox + x * v.sc) + v.e; const Y = (y) => v.a * (v.oy + y * v.sc) + v.f;
  const vis = (x, y, r) => x + r > 0 && y + r > 0 && x - r < W2 && y - r < H2;
  const t = now / 1000;
  const lights = staticLights.concat(unitLights(box));
  if (dark) {
    // The land: half resolution is plenty for soft light.
    const q = Q; size(el.dark, Math.ceil(W2 * q), Math.ceil(H2 * q));
    const g = el.dark.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = rgb(cur.D); g.fillRect(0, 0, W2, H2);
    for (const [band, from, to] of [[cur.bandE, X(MAPW), X(MAPW * 0.45)], [cur.bandW, X(0), X(MAPW * 0.5)]]) {
      if (band[1] < 0.02) continue;
      const gr = g.createLinearGradient(from, 0, to, 0); gr.addColorStop(0, rgb(band[0], band[1])); gr.addColorStop(1, rgb(band[0], 0));
      g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
    }
    // Pools of light round every fire and lit town.
    const white = glowSprite([255, 244, 226]);
    const pool = (x, y, r, a) => { if (!vis(x, y, r)) return; g.globalAlpha = Math.min(1, a); g.drawImage(white, x - r, y - r, r * 2, r * 2); };
    for (const wn of windows) pool(X(wn.x), Y(wn.y), wn.r * s, cur.lit * 0.34);
    for (const l of lights) { const K = KIND[l.kind]; if (!K) continue; const fl = flicker(l, t); pool(l.sx ?? X(l.x), l.sy ?? Y(l.y), K.r * s * (l.k || 1) * (0.9 + fl * 0.15), cur.lit * K.lift * (0.85 + fl * 0.15)); }
    g.globalAlpha = 1;
    // The pieces: the same grade, lighter.
    size(el.tint, el.dark.width, el.dark.height);
    const h = el.tint.getContext('2d'); h.globalAlpha = 1; h.fillStyle = '#fff'; h.fillRect(0, 0, el.tint.width, el.tint.height);
    h.globalAlpha = Math.max(0, Math.min(1, cur.k)); h.drawImage(el.dark, 0, 0); h.globalAlpha = 1;
  }
  // Fire, windows and glows.
  size(el.glow, Math.ceil(W2 * dpr), Math.ceil(H2 * dpr));
  const g = el.glow.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W2, H2);
  const L = cur.lit; // glows drawn over each other, not added, so a crowd of fires never burns white
  const hd = L > 0.2 && chimneyDots();
  if (hd) {
    const px = Math.max(1, s * 6);
    for (const [dx, dy, ph] of hd) {
      const x0 = X(dx); const y0 = Y(dy); if (x0 < -4 || y0 < -4 || x0 > W2 + 4 || y0 > H2 + 4) continue;
      if (ph > 0.85) continue; // some houses are dark
      const on = 0.75 + 0.25 * Math.sin(t * (0.5 + ph) + ph * 9);
      g.fillStyle = rgb([255, 200 - ph * 40, 110], L * on * 0.95); g.fillRect(x0 - px / 2, y0 - px / 2, px, px);
    }
  } else if (L > 0.2) {
    for (const wn of windows) {
      const x0 = X(wn.x); const y0 = Y(wn.y); if (!vis(x0, y0, wn.r * s)) continue;
      const px = Math.max(1, s * 6);
      for (const [dx, dy, ph] of wn.dots) {
        const on = 0.75 + 0.25 * Math.sin(t * (0.5 + ph) + ph * 9);
        g.fillStyle = rgb([255, 200 - ph * 40, 110], L * on * 0.9); g.fillRect(X(dx) - px / 2, Y(dy) - px / 2, px, px);
      }
    }
  }
  for (const l of lights) {
    const K = KIND[l.kind]; if (!K) continue;
    const cold = l.kind === 'hunt' && wantSeason === 'winter' ? 1.5 : 1; // the Hunt burns colder and brighter in winter
    const x = l.sx ?? X(l.x); const y = l.sy ?? Y(l.y); const r = K.r * s * (l.k || 1) * cold;
    if (!vis(x, y, r)) continue;
    const fl = flicker(l, t);
    if (L > 0.15 && (l.kind !== 'eyes' || L > 0.35)) { g.globalAlpha = Math.min(1, L * K.haze * cold * (0.8 + fl * 0.3)); g.drawImage(glowSprite(l.kind === 'eyes' ? EYE[l.m] || K.c : K.c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
    if (l.kind === 'brazier' || l.kind === 'torch' || l.kind === 'fire') flame(g, x, y, Math.max(1, s * (l.kind === 'torch' ? 4 : 6)), t, l);
    else if (l.kind === 'eyes') eyes(g, x, y, Math.max(1, s * 4), t, l, L);
    else if (l.kind === 'embers') sparks(g, x, y, Math.max(1, s * 5), t, l);
    else if (l.kind === 'lantern') { const p = Math.max(1, s * 5); g.fillStyle = rgb([255, 220, 130], 0.9); g.fillRect(x - p, y - p, p * 2, p * 2); }
  }
  // Battles: the clash throws sparks and a flicker of light round the fighters.
  for (let i = CLASH.length - 1; i >= 0; i--) {
    const c = CLASH[i]; const age = now - c.t0; if (age > c.ms) { CLASH.splice(i, 1); continue; }
    const x = X(c.x); const y = Y(c.y); if (!vis(x, y, 300 * s)) continue;
    const pulse = Math.max(0, Math.sin(age / 90)) * (1 - age / c.ms);
    g.globalAlpha = Math.min(1, (0.05 + L * 0.35) * pulse); const r = 120 * s; g.drawImage(glowSprite([255, 170, 90]), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
    const p = Math.max(1.5, s * 7); const k = Math.floor(age / 60);
    for (let j = 0; j < 10; j++) {
      const a = hash(k + j * 3.1, c.x) * Math.PI * 2; const d = (0.3 + hash(c.y, k * 1.7 + j)) * 90 * s; const life = (age % 60) / 60;
      g.fillStyle = rgb(j % 3 ? [255, 230, 150] : [255, 255, 240], (1 - life) * (0.6 + L * 0.4));
      g.fillRect(x + Math.cos(a) * d * (0.6 + life), y - 40 * s + Math.sin(a) * d * 0.6 * (0.6 + life), p, p);
    }
  }
  g.globalCompositeOperation = 'source-over';
}
// Each fire flickers on its own (0 to 1).
function flicker(l, t) { const o = (l.x || l.sx || 0) * 0.013 + (l.y || l.sy || 0) * 0.007; return 0.5 + 0.3 * Math.sin(t * 9 + o) + 0.2 * Math.sin(t * 23.7 + o * 3); }
// A pixel flame standing on (x, y): orange outside, yellow then white at the heart.
function flame(g, x, y, p, t, l) {
  const o = (l.x || l.sx || 0) * 0.07 + (l.y || l.sy || 0) * 0.03;
  const hgt = 3 + Math.round(1.4 + Math.sin(t * 11 + o) * 1.1 + Math.sin(t * 27 + o * 2) * 0.6);
  const sway = Math.round(Math.sin(t * 7 + o) * 0.6);
  const cols = [[232, 96, 26], [246, 166, 35], [255, 238, 160]];
  for (let row = 0; row < hgt; row++) {
    const wid = row < hgt * 0.45 ? 3 : row < hgt - 1 ? 2 : 1; const dx = row > 1 ? sway : 0;
    for (let c = 0; c < wid; c++) {
      const core = wid === 3 ? (c === 1 ? (row < 2 ? 2 : 1) : 0) : wid === 2 ? (row < hgt - 2 ? 1 : 0) : 0;
      g.fillStyle = rgb(cols[core], 0.95);
      g.fillRect(x + (c - wid / 2 + dx) * p, y - (row + 1) * p, p, p);
    }
  }
}
// Monsters' eyes catch the light at dusk (and a little at dawn): two pixels in the beast's own colour,
// blinking now and then.
const EYE = { drowner: [170, 255, 120], hag: [190, 255, 90], ghoul: [255, 60, 40], nekker: [255, 210, 60], fleder: [255, 40, 60], griffin: [255, 170, 40], harpy: [255, 220, 80], wyvern: [255, 140, 40], siren: [120, 240, 255], serpent: [90, 230, 255], rider: [140, 200, 255], eredin: [140, 200, 255] };
function eyes(g, x, y, p, t, l, L) {
  if (L < 0.35) return;
  const o = hash(l.x || 0, l.y || 0); if ((t * 0.3 + o * 7) % 4 < 0.12) return; // a blink
  const c = EYE[l.m] || [255, 60, 40];
  g.fillStyle = rgb(c, Math.min(1, (L - 0.3) * 1.6)); g.fillRect(x - p * 1.5, y, p, p); g.fillRect(x + p * 0.5, y, p, p);
}
// Embers on a fallen building: a glowing bed and a few sparks drifting up and fading.
function sparks(g, x, y, p, t, l) {
  const o = (l.x || 0) * 0.011 + (l.y || 0) * 0.017;
  for (let i = 0; i < 5; i++) { const a = (t * 0.6 + i * 0.37 + o) % 1; const dx = Math.sin(o * 7 + i * 2.1 + t * 1.3) * 4 * p; g.fillStyle = rgb([255, 150 - a * 90, 40], 0.9 * (1 - a)); g.fillRect(x + dx + (i - 2) * 3 * p, y - a * 22 * p, p, p); }
  for (let i = -3; i <= 3; i++) { const b = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7 + o * 5); g.fillStyle = rgb([200 + b * 55, 70 + b * 60, 20], 0.55 + b * 0.35); g.fillRect(x + i * p * 1.5, y, p * 1.5, p); }
}
// Units carrying a light: their figures carry data-lt and the light's place in map units (data-lx, data-ly).
function unitLights() {
  const out = [];
  for (const im of document.querySelectorAll('#map [data-lt]')) {
    const r = im.getBoundingClientRect(); if (!r.width) continue; // hidden (walking off, held back)
    out.push({ kind: im.dataset.lt, x: +im.dataset.lx, y: +im.dataset.ly, m: im.dataset.m });
  }
  return out;
}
