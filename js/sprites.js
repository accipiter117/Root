// Upright warrior sprites, armed and armoured: Marquise cats (kettle helm,
// breastplate, sword), Eyrie birds (crested helm, kite shield, spear) and squat
// Alliance woodlanders (hood, leather jerkin, buckler, spear).
// Drawn facing right on a 40 x 48 grid in an outlined vector style.
//   s-<faction>-a / -b   two walk frames (stride and passing)
//   s-<faction>-i0..i2   standing idle, gently animated (breathing, weapon sway,
//                        tail or wing, blinking). Three variants with offset
//                        timings so a stack never moves in lockstep.

const INK = '#2e2618';
const O = `stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"`;
const STEEL = '#c3c8cf'; const STEEL_D = '#8d949e';

// An idle animation: rotate a part around (x, y) between -deg and +deg.
function sway(x, y, deg, dur, off, inner) {
  return `<g>${inner}<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};${deg} ${x} ${y};0 ${x} ${y};${-deg} ${x} ${y};0 ${x} ${y}" dur="${dur}s" begin="${-off}s" repeatCount="indefinite"/></g>`;
}
function swayIf(v, x, y, deg, dur, inner) { return v === null ? inner : sway(x, y, deg, dur + v * 0.37, v * 0.83 + 0.2, inner); }
// Blink: the eyes vanish behind a lid line for a moment every few seconds.
function eyes(v, inner, lid) {
  if (v === null) return inner;
  const d = (3.6 + v * 0.9).toFixed(2); const b = (-v * 1.3).toFixed(2);
  return `<g>${inner}<animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.93;0.96;1" dur="${d}s" begin="${b}s" repeatCount="indefinite"/></g>`
    + `<g opacity="0"><path d="${lid}" stroke="${INK}" stroke-width="1" stroke-linecap="round"/><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.93;0.96;1" dur="${d}s" begin="${b}s" repeatCount="indefinite"/></g>`;
}
function breathe(v, cx, cy, inner) { void cx; void cy;
  if (v === null) return inner;
  return `<g>${inner}<animateTransform attributeName="transform" type="translate" values="0 0;0 -0.6;0 0" dur="${2.4 + v * 0.3}s" begin="${-v * 0.7}s" repeatCount="indefinite"/></g>`;
}
function legs(path, outer, inner, w = 5.6) {
  return `<g stroke="${INK}" stroke-width="${w}" stroke-linecap="round" fill="none"><path d="${path}"/></g><g stroke="${outer}" stroke-width="${w - 2.2}" stroke-linecap="round" fill="none"><path d="${path}"/></g>${inner || ''}`;
}

// ---------------- Cat ----------------
function cat(f, v) {
  const L = f === 'a' ? 'M17 36 L13 45 M23 36 L27 45' : 'M18 36 L18.5 45.5 M22 36 L22 45.5';
  const feet = f === 'a'
    ? `<ellipse cx="12.5" cy="45.6" rx="2.8" ry="1.5" fill="#5b3a22" ${O}/><ellipse cx="28" cy="45.6" rx="2.8" ry="1.5" fill="#5b3a22" ${O}/>`
    : `<ellipse cx="19" cy="46" rx="2.8" ry="1.5" fill="#5b3a22" ${O}/><ellipse cx="22.8" cy="46" rx="2.8" ry="1.5" fill="#5b3a22" ${O}/>`;
  const hand = f === 'a' ? [29, 32] : [26, 33.5];
  const tail = `<path d="M13 31 Q4 29 5 19 Q5 15 8 15" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/><path d="M13 31 Q4 29 5 19 Q5 15 8 15" fill="none" stroke="#e0782f" stroke-width="3" stroke-linecap="round"/>`;
  const sword = `<path d="M${hand[0]} ${hand[1]} L${hand[0] + 6} ${hand[1] - 19}" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/><path d="M${hand[0]} ${hand[1]} L${hand[0] + 6} ${hand[1] - 19}" stroke="${STEEL}" stroke-width="2" stroke-linecap="round"/>
    <path d="M${hand[0] - 2.6} ${hand[1] - 2.2} L${hand[0] + 3.4} ${hand[1] + 0.2}" stroke="#7a5a2a" stroke-width="2.4" stroke-linecap="round"/>`;
  const arm = `<path d="M24 26 Q${(24 + hand[0]) / 2 + 2} ${(26 + hand[1]) / 2} ${hand[0]} ${hand[1]}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M24 26 Q${(24 + hand[0]) / 2 + 2} ${(26 + hand[1]) / 2} ${hand[0]} ${hand[1]}" fill="none" stroke="#e0782f" stroke-width="3" stroke-linecap="round"/><circle cx="${hand[0]}" cy="${hand[1]}" r="1.9" fill="#f8d2a8" ${O}/>`;
  const head = `
    <path d="M13.5 12 L14.5 3 L20.5 8.5Z" fill="#e0782f" ${O}/><path d="M21.5 8 L28.5 3 L28.5 12Z" fill="#e0782f" ${O}/>
    <path d="M15.5 10 L16 6 L18.6 8.6Z M24 8.2 L27 6 L27 10Z" fill="#f2a6a0"/>
    <circle cx="21.5" cy="15" r="8" fill="#e0782f" ${O}/>
    <ellipse cx="24.5" cy="18" rx="4.5" ry="3.2" fill="#f8d2a8"/>
    ${eyes(v, `<circle cx="20.5" cy="15" r="1.25" fill="${INK}"/><circle cx="26" cy="15" r="1.25" fill="${INK}"/>`, 'M19.2 15 H21.8 M24.7 15 H27.3')}
    <path d="M27.6 17.3 L29.4 17.1 L28.4 18.5Z" fill="#d9607a"/>
    <path d="M29 19 L33 18.6 M29 20 L33 21" stroke="${INK}" stroke-width=".6"/>
    <path d="M13.2 12.8 Q21.5 3.5 29.8 12.8 Z" fill="${STEEL}" ${O}/>
    <path d="M11.5 13 L31.5 13" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M11.5 13 L31.5 13" stroke="${STEEL_D}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M16 10 Q21.5 6.5 26 9" stroke="#fff" stroke-width=".9" fill="none" opacity=".7"/>`;
  const body = `
    <ellipse cx="20" cy="29" rx="8.5" ry="9" fill="#e0782f" ${O}/>
    <path d="M14 23.5 Q20 21 27 23.5 L27.5 31 Q21 35 13.5 31Z" fill="${STEEL}" ${O}/>
    <path d="M20.5 22.5 L20.5 33" stroke="${STEEL_D}" stroke-width="1"/><circle cx="16" cy="25.5" r=".7" fill="${STEEL_D}"/><circle cx="25" cy="25.5" r=".7" fill="${STEEL_D}"/>
    <path d="M13.5 32.5 Q20.5 35.5 27.5 32.5" stroke="#6b4423" stroke-width="2.2" fill="none"/><rect x="19.4" y="32.4" width="2.6" height="2.2" fill="#d9b44a" ${O}/>`;
  return swayIf(v, 13, 31, 9, 2.6, tail)
    + legs(L, '#c9611f', feet)
    + breathe(v, 20, 29, body + swayIf(v, 24, 26, 5, 2.2, sword + arm) + swayIf(v, 21.5, 20, 3, 3.1, head));
}

// ---------------- Bird ----------------
function bird(f, v) {
  const L = f === 'a'
    ? 'M17 37 L14 45 L11.5 46 M14 45 L16 46.5 M23 37 L26 45 L28.5 46 M26 45 L24.5 46.6'
    : 'M19 37 L19 45.5 L16.5 46.5 M19 45.5 L21 46.6 M21.5 37 L22 45.5 L24.5 46.5';
  const legG = `<g stroke="#e9a23b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${L}"/></g>`;
  const sp = f === 'a' ? [30.5, 41, 35, 5] : [29.5, 42, 32.5, 5];
  const spear = `<path d="M${sp[0]} ${sp[1]} L${sp[2]} ${sp[3]}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M${sp[0]} ${sp[1]} L${sp[2]} ${sp[3]}" stroke="#8a5a2b" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M${sp[2]} ${sp[3]} L${sp[2] - 1.6} ${sp[3] + 0.5} L${sp[2] + 0.3} ${sp[3] - 6} L${sp[2] + 2} ${sp[3] + 0.8}Z" fill="${STEEL}" ${O}/>
    <path d="M${sp[2] - 0.3} ${sp[3] + 2.5} l-2.2 2.4 M${sp[2] - 0.3} ${sp[3] + 2.5} l2.4 1.6" stroke="#c0392b" stroke-width="1.2"/>`;
  const hand = `<ellipse cx="${(sp[0] * 0.55 + sp[2] * 0.45)}" cy="${(sp[1] * 0.55 + sp[3] * 0.45)}" rx="2.6" ry="2" fill="#2c5599" ${O}/>`;
  const shield = `<path d="M10.5 22 L22.5 22 Q22.5 33 16.5 39.5 Q10.5 33 10.5 22Z" fill="#f3efe4" ${O}/><path d="M16.5 22 V39 M10.8 27.5 H22.2" stroke="#3b6fc4" stroke-width="2.4"/><path d="M10.5 22 L22.5 22 Q22.5 33 16.5 39.5 Q10.5 33 10.5 22Z" fill="none" ${O}/>`;
  const head = `
    <path d="M18 7 Q17 2 20.5 1 Q20 4 22 6 Q23 2 26.5 2.5 Q24 5 24.5 8Z" fill="#2c5599" ${O}/>
    <circle cx="22" cy="13" r="7.2" fill="#3b6fc4" ${O}/>
    <path d="M28.5 11.5 L35.5 14 L28.5 16.5Z" fill="#f2b33d" ${O}/>
    <circle cx="24.5" cy="12.4" r="2.4" fill="#fff" ${O}/>${eyes(v, `<circle cx="25.2" cy="12.4" r="1.1" fill="${INK}"/>`, 'M22.6 12.4 H26.6')}
    <path d="M14.6 11.5 Q16 5.2 22 5.2 Q28 5.2 29.4 11.5 Z" fill="${STEEL}" ${O}/>
    <path d="M14 11.6 H30" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><path d="M14 11.6 H30" stroke="${STEEL_D}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M22 11.5 V15.5" stroke="${STEEL_D}" stroke-width="1.6"/>
    <path d="M18 7.5 Q20 5.8 23 6.5" stroke="#fff" stroke-width=".8" fill="none" opacity=".7"/>`;
  const body = `
    <path d="M12 33 L4 38 L6 33 L2 32 L11 29Z" fill="#2c5599" ${O}/>
    <ellipse cx="20" cy="28" rx="9.5" ry="10.5" fill="#3b6fc4" ${O}/>
    <ellipse cx="23" cy="30" rx="5" ry="7" fill="#cfe0f6"/>
    <path d="M13 21.5 Q20 19 27.5 22 L28 27 Q20 29.5 12.6 26.5Z" fill="${STEEL}" ${O}/>`;
  return legG + breathe(v, 20, 28, body + swayIf(v, 30, 24, 4, 2.4, spear + hand) + swayIf(v, 16.5, 22, 3, 2.9, shield) + swayIf(v, 22, 19, 4, 2.7, head));
}

// ---------------- Alliance woodlander (squat) ----------------
function ally(f, v) {
  const L = f === 'a' ? 'M16 39 L13.5 45.5 M24 39 L26.5 45.5' : 'M18 39 L18.5 46 M22 39 L21.5 46';
  const sp = f === 'a' ? [28, 46, 32, 16] : [29.5, 46, 31, 16];
  const spear = `<path d="M${sp[0]} ${sp[1]} L${sp[2]} ${sp[3]}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M${sp[0]} ${sp[1]} L${sp[2]} ${sp[3]}" stroke="#8a5a2b" stroke-width="2" stroke-linecap="round"/>
    <path d="M${sp[2]} ${sp[3]} L${sp[2] - 1.8} ${sp[3] + 0.6} L${sp[2] + 0.2} ${sp[3] - 6.5} L${sp[2] + 2} ${sp[3] + 0.8}Z" fill="${STEEL}" ${O}/>
    <circle cx="${(sp[0] + sp[2]) / 2 + 0.2}" cy="${(sp[1] + sp[3]) / 2 - 2}" r="2.2" fill="#d9b98c" ${O}/>`;
  const buckler = `<circle cx="12.5" cy="33" r="6.2" fill="#9a6a3a" ${O}/><circle cx="12.5" cy="33" r="4.3" fill="none" stroke="#6b4a2b" stroke-width="1"/><circle cx="12.5" cy="33" r="1.8" fill="${STEEL}" ${O}/><path d="M9 30 L16 36 M16 30 L9 36" stroke="#3fa34d" stroke-width="1.2" opacity=".85"/>`;
  const head = `
    <circle cx="12.5" cy="12.5" r="3.6" fill="#a8835a" ${O}/><circle cx="27.5" cy="12.5" r="3.6" fill="#a8835a" ${O}/>
    <circle cx="12.5" cy="12.5" r="1.7" fill="#e4b9a0"/><circle cx="27.5" cy="12.5" r="1.7" fill="#e4b9a0"/>
    <path d="M10 25 Q9 12 20 11 Q31 12 30 25 Q20 29 10 25Z" fill="#2e7d3a" ${O}/>
    <ellipse cx="21.5" cy="20" rx="6.2" ry="5" fill="#d9b98c" ${O}/>
    ${eyes(v, `<circle cx="19.5" cy="19.2" r="1.15" fill="${INK}"/><circle cx="24" cy="19.2" r="1.15" fill="${INK}"/>`, 'M18.3 19.2 H20.7 M22.8 19.2 H25.2')}
    <circle cx="22.3" cy="21.8" r="1" fill="#6b4a2b"/>`;
  const body = `
    <path d="M8 40 Q7 27 20 26 Q33 27 32 40 Q20 44 8 40Z" fill="#3fa34d" ${O}/>
    <path d="M12 29.5 Q20 27 28 29.5 L28.5 38.5 Q20 41.5 11.5 38.5Z" fill="#8a5a33" ${O}/>
    <path d="M13 29 L27 39 M27 29 L13 39" stroke="#5a3a20" stroke-width="1.3" opacity=".7"/>
    <path d="M10 36.5 Q20 40.5 30 36.5" stroke="#5a3a20" stroke-width="2" fill="none"/>`;
  return legs(L, '#6b4a2b', '', 5.8) + breathe(v, 20, 33, body + swayIf(v, 29.5, 31, 5, 2.3, spear) + swayIf(v, 12.5, 33, 4, 2.8, buckler) + swayIf(v, 20, 24, 3, 3.3, head));
}

const DRAW = { marquise: cat, eyrie: bird, alliance: ally };
const sym = (id, body) => `<symbol id="${id}" viewBox="0 0 40 48" overflow="visible">${body}</symbol>`;
export const SPRITE_SYMBOLS = Object.entries(DRAW).map(([f, fn]) =>
  sym(`s-${f}-a`, fn('a', null)) + sym(`s-${f}-b`, fn('b', null)) + [0, 1, 2].map((v) => sym(`s-${f}-i${v}`, fn('b', v))).join(''),
).join('');
export const hasSprite = (f) => !!DRAW[f];
