// Card art for the Witcher ruleset: one small 8-bit scene per suit, in the dark Velen palette of
// the map. A cottage for villages, timber-framed houses for towns, a walled castle for cities,
// and a moonlit wood with something watching for monsters. 64 x 36 pixels, cached.

const W = 64; const H = 36;
const INK = '#1d1710';
const cache = {};
function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}
const TINT = { rabbit: '#7f8c4a', fox: '#b27a35', mouse: '#7d5a8c', bird: '#a3332b' };

function pine(ctx, x, y, h, snow) {
  ctx.fillStyle = 'rgba(10,8,6,.3)'; ctx.fillRect(x - 1, y + 1, 4, 1);
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x, y - 1, 1, 2);
  for (let k = 0; k < h; k++) {
    const w = 1 + Math.floor(((k + 1) / h) * 5) - (k % 2);
    const x0 = x - Math.floor(w / 2);
    ctx.fillStyle = '#2f4a30'; ctx.fillRect(x0, y - h - 1 + k, Math.ceil(w / 2), 1);
    ctx.fillStyle = '#223a26'; ctx.fillRect(x0 + Math.ceil(w / 2), y - h - 1 + k, w - Math.ceil(w / 2), 1);
    if (snow && k % 3 === 0) { ctx.fillStyle = '#c5ccd1'; ctx.fillRect(x0, y - h - 1 + k, 1, 1); }
  }
}

function cottage(r) { // a thatched village cottage with a fence and a haystack
  r(-6, -6, 13, 7, INK); r(-5, -5, 11, 5, '#b9aa8a'); r(-1, -3, 2, 3, '#4a3424'); r(-4, -4, 2, 2, '#e8c46a'); r(3, -4, 2, 2, '#e8c46a');
  for (let k = 0; k < 5; k++) { r(-2 - k - 1, -11 + k, 2 * k + 7, 1, INK); r(-2 - k, -11 + k, 2 * k + 5, 1, k % 2 ? '#8f7440' : '#a3884e'); }
  r(4, -12, 2, 3, '#5a4a3a');
  for (let k = 0; k < 4; k++) r(-14 + k * 3, -2, 1, 3, '#5a4632'); r(-14, -1, 10, 1, '#6b5338');
  r(10, -3, 5, 3, '#a3884e'); r(11, -4, 3, 1, '#b39958');
}
function townhouses(r) { // two timber-framed houses with tiled roofs and a well
  const house = (dx, wd, roof) => {
    r(dx - 1, -9, wd + 2, 10, INK); r(dx, -8, wd, 8, '#d8ccb0');
    for (let y = -8; y < 0; y += 3) r(dx, y, wd, 1, '#4a3424');
    r(dx, -8, 1, 8, '#4a3424'); r(dx + wd - 1, -8, 1, 8, '#4a3424'); r(dx + Math.floor(wd / 2), -8, 1, 8, '#4a3424');
    r(dx + 1, -6, 2, 2, '#e8c46a'); r(dx + wd - 3, -6, 2, 2, '#e8c46a');
    for (let k = 0; k < 4; k++) { r(dx - 1 + k, -13 + k, wd + 2 - 2 * k, 1, roof); }
    r(dx - 2, -10, wd + 4, 1, INK);
  };
  house(-12, 9, '#7a3226'); house(0, 8, '#66291f');
  r(11, -3, 5, 3, '#6f6a60'); r(11, -7, 1, 4, '#4a3424'); r(15, -7, 1, 4, '#4a3424'); r(10, -8, 7, 1, '#7a3226');
}
function castle(r) { // a walled city: curtain wall, two towers, a keep and a banner
  r(-17, -6, 34, 7, INK); r(-16, -5, 32, 5, '#8f8a80');
  for (let x = -16; x < 16; x += 3) r(x, -7, 2, 2, '#8f8a80');
  r(-15, -14, 7, 14, INK); r(-14, -13, 5, 13, '#a09a8c'); r(8, -14, 7, 14, INK); r(9, -13, 5, 13, '#a09a8c');
  r(-4, -19, 9, 19, INK); r(-3, -18, 7, 18, '#b0aa9c');
  for (const x of [-14, -12, -10, 9, 11, 13]) r(x, -15, 1, 1, '#a09a8c');
  r(-1, -4, 3, 4, '#3a2a1c'); r(-2, -14, 1, 2, '#2a2420'); r(2, -14, 1, 2, '#2a2420');
  r(0, -25, 1, 7, '#4a3424'); r(1, -25, 5, 3, '#a3262b'); r(1, -24, 4, 1, '#e6e0d4');
  for (let x = -16; x < 16; x += 4) r(x, -3, 1, 1, '#6f6a60');
}

/** A data URL for the suit's card scene on the Witcher cards. */
export function witcherScene(suit) {
  if (cache[suit]) return cache[suit];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rand = rng({ fox: 13, rabbit: 15, mouse: 17, bird: 19 }[suit]);
  const night = suit === 'bird';
  const tint = TINT[suit];
  // An overcast northern sky (night for monsters), in bands.
  const sky = night ? ['#151a26', '#1b2130', '#222a3a', '#2c3446'] : ['#5d6670', '#6c747c', '#7c838a', '#9a9a92'];
  for (let y = 0; y < 22; y++) { ctx.fillStyle = sky[Math.min(3, Math.floor(y / 6))]; ctx.fillRect(0, y, W, 1); }
  if (night) { // a moon with a ring of haze
    ctx.fillStyle = 'rgba(220,224,210,.18)'; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 34) ctx.fillRect(50 + dx, 8 + dy, 1, 1);
    ctx.fillStyle = '#e6e4d2'; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 10) ctx.fillRect(50 + dx, 8 + dy, 1, 1);
    ctx.fillStyle = '#c9c6b2'; ctx.fillRect(49, 7, 2, 1); ctx.fillRect(51, 9, 1, 1);
  } else { // low clouds
    ctx.fillStyle = 'rgba(200,204,206,.55)';
    for (const [x, y, w] of [[6, 5, 14], [10, 4, 7], [30, 8, 18], [34, 7, 9], [50, 4, 10]]) ctx.fillRect(x, y, w, 2);
  }
  // Two ranges of hills, tinted towards the suit's colour.
  for (let x = 0; x < W; x++) {
    const h1 = 17 + Math.round(Math.sin(x / 6 + 1) * 3 + Math.sin(x / 2.7) * 1);
    ctx.fillStyle = night ? '#232c2a' : shade(tint, -0.08); ctx.fillRect(x, h1, 1, H - h1);
    const h2 = 22 + Math.round(Math.sin(x / 8 + 4) * 2.5);
    ctx.fillStyle = night ? '#1c2420' : shade(tint, -0.2); ctx.fillRect(x, h2, 1, H - h2);
  }
  // Rough ground: dark grass and mud.
  for (let y = 27; y < H; y++) for (let x = 0; x < W; x++) {
    const k = rand();
    ctx.fillStyle = night ? (k < 0.1 ? '#2a3424' : '#222b1e') : k < 0.1 ? '#4d5a37' : k < 0.16 ? '#6b5a3e' : '#53613b';
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = night ? '#1a2018' : '#45512f'; ctx.fillRect(0, 27, W, 1);
  for (const [x, y, h] of [[4, 30, 8], [9, 29, 6], [58, 31, 8], [62, 29, 6], [15, 32, 5]]) pine(ctx, x, y, h, suit === 'mouse');
  const r = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(38 + dx, 32 + dy, w, h); };
  if (suit === 'rabbit') cottage(r);
  else if (suit === 'fox') townhouses(r);
  else if (suit === 'mouse') castle(r);
  else {
    // a dead tree, crows overhead and a pair of eyes in the dark wood
    const t = (dx, dy, w, h) => { ctx.fillStyle = '#2a221a'; ctx.fillRect(dx, dy, w, h); };
    t(40, 14, 2, 18); t(36, 16, 4, 1); t(35, 15, 1, 1); t(42, 12, 1, 3); t(43, 11, 3, 1); t(41, 20, 5, 1); t(46, 19, 1, 1);
    for (const [x, y] of [[22, 8], [28, 5], [33, 10], [18, 12]]) { ctx.fillStyle = '#0d0c0b'; ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + 2, y, 1, 1); }
    for (const [x, h] of [[24, 12], [28, 14], [31, 11], [50, 13], [54, 12]]) pine(ctx, x, 31, h, false);
    ctx.fillStyle = '#e0402c'; ctx.fillRect(27, 25, 1, 1); ctx.fillRect(30, 25, 1, 1);
    ctx.fillStyle = 'rgba(224,64,44,.35)'; ctx.fillRect(26, 25, 1, 1); ctx.fillRect(31, 25, 1, 1);
  }
  // a little mist along the ground
  ctx.fillStyle = 'rgba(200,205,200,.12)'; ctx.fillRect(0, 26, W, 2); ctx.fillRect(10, 24, 20, 1);
  cache[suit] = c.toDataURL();
  return cache[suit];
}
