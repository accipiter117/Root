// Little 8-bit scenes for the card art panels, one per suit, in the same pixel
// style as the map: a sky, rolling hills in the suit's colour, a meadow, a few
// swaying-style trees and the suit's home (cottage, burrow or mushroom house).
// Bird cards get a sky full of birds instead. Rendered once and cached.

const W = 64; const H = 36;
const INK = '#2e2618';
const cache = {};

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const SUIT = { fox: '#d65a45', rabbit: '#d9a92c', mouse: '#e07f2e', bird: '#4f8fcf' };

function tree(ctx, x, y, big) {
  const shape = big ? [1, 3, 3, 5, 5, 7] : [1, 3, 3, 5];
  const h = shape.length;
  ctx.fillStyle = 'rgba(20,14,8,.28)'; ctx.fillRect(x + 1, y + 1, 4, 1);
  ctx.fillStyle = '#4a3420'; ctx.fillRect(x, y, 1, 1);
  shape.forEach((w, k) => {
    const x0 = x - Math.floor(w / 2); const half = Math.ceil(w / 2);
    ctx.fillStyle = '#4f7d45'; ctx.fillRect(x0, y - h + k, half, 1);
    ctx.fillStyle = '#365e33'; ctx.fillRect(x0 + half, y - h + k, w - half, 1);
  });
}

function home(ctx, suit, x, y) {
  const r = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
  if (suit === 'fox') {
    r(-5, -6, 11, 7, INK); r(-4, -5, 9, 5, '#efe2c2'); r(-1, -3, 2, 3, '#7a4f2a'); r(-3, -4, 2, 2, '#f6d77a');
    for (let k = 0; k < 5; k++) { r(-1 - k - 1, -11 + k, 2 * k + 3 + 2, 1, INK); r(-1 - k, -11 + k, 2 * k + 3, 1, k % 2 ? '#b8432f' : '#cc5a44'); }
    r(3, -12, 2, 4, INK);
  } else if (suit === 'rabbit') {
    [5, 9, 11, 11].forEach((w, k) => { r(-Math.floor(w / 2) - 1, -4 + k, w + 2, 1, INK); r(-Math.floor(w / 2), -4 + k, w, 1, '#5f8f45'); });
    r(-1, -2, 3, 3, INK); r(0, -1, 1, 2, '#7a4f2a'); r(-4, -7, 1, 3, INK);
  } else if (suit === 'mouse') {
    r(-2, -4, 5, 5, INK); r(-1, -3, 3, 3, '#f1e6cc'); r(0, -2, 1, 2, '#7a4f2a');
    [5, 9, 9].forEach((w, k) => { r(-Math.floor(w / 2) - 1, -8 + k, w + 2, 1, INK); r(-Math.floor(w / 2), -8 + k, w, 1, '#e07f2e'); });
    r(-2, -7, 1, 1, '#fbf6e6'); r(2, -6, 1, 1, '#fbf6e6');
  }
}

function bird(ctx, x, y) {
  ctx.fillStyle = INK;
  ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + 2, y, 1, 1);
}

/** A data URL for the suit's card scene. */
export function cardScene(suit) {
  if (cache[suit]) return cache[suit];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rand = rng({ fox: 3, rabbit: 5, mouse: 7, bird: 11 }[suit]);
  const col = SUIT[suit];
  // Sky in bands, warm near the horizon.
  const sky = [shade(col, 0.42), shade(col, 0.36), shade(col, 0.3), '#f6ecd0'];
  for (let y = 0; y < 22; y++) { ctx.fillStyle = sky[Math.min(3, Math.floor(y / 6))]; ctx.fillRect(0, y, W, 1); }
  // A sun, and a cloud.
  ctx.fillStyle = '#fff4c4'; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 10) ctx.fillRect(50 + dx, 7 + dy, 1, 1);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(9, 6, 9, 2); ctx.fillRect(11, 5, 5, 1); ctx.fillRect(7, 7, 13, 1);
  // Two ranges of hills in the suit's colour.
  for (let x = 0; x < W; x++) {
    const h1 = 18 + Math.round(Math.sin(x / 7 + 1) * 3 + Math.sin(x / 3.1) * 1);
    ctx.fillStyle = shade(col, 0.12); ctx.fillRect(x, h1, 1, H - h1);
    const h2 = 23 + Math.round(Math.sin(x / 9 + 4) * 2.5);
    ctx.fillStyle = shade(col, -0.05); ctx.fillRect(x, h2, 1, H - h2);
  }
  // Meadow.
  for (let y = 27; y < H; y++) for (let x = 0; x < W; x++) { ctx.fillStyle = rand() < 0.1 ? '#a9bb74' : rand() < 0.08 ? '#cdd895' : '#b8c682'; ctx.fillRect(x, y, 1, 1); }
  ctx.fillStyle = '#8fa863'; ctx.fillRect(0, 27, W, 1);
  for (let k = 0; k < 14; k++) { ctx.fillStyle = rand() < 0.6 ? col : '#fbf6e6'; ctx.fillRect(Math.floor(rand() * W), 29 + Math.floor(rand() * 6), 1, 1); }
  for (const [x, y, b] of [[5, 30, true], [11, 29, false], [56, 31, true], [61, 29, false], [16, 32, false]]) tree(ctx, x, y, b);
  if (suit === 'bird') { for (const [x, y] of [[22, 9], [30, 5], [37, 11], [44, 15], [27, 14]]) bird(ctx, x, y); tree(ctx, 46, 31, true); }
  else home(ctx, suit, 47, 32);
  cache[suit] = c.toDataURL();
  return cache[suit];
}

/** A pixel-noise data URL for the parchment text box. */
let paper = null;
export function paperTexture() {
  if (paper) return paper;
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const ctx = c.getContext('2d'); const rand = rng(77);
  ctx.fillStyle = '#fbf4e2'; ctx.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = rand() < 0.5 ? '#f3e9d0' : '#fffaf0'; ctx.fillRect(Math.floor(rand() * 32), Math.floor(rand() * 32), 1, 1); }
  paper = c.toDataURL();
  return paper;
}
