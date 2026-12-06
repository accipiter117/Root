// Clean vector icons, drawn on a 32 x 32 grid. Shapes use currentColor
// so the same symbol works on the map and in the side panel.

const INK = '#2e2618';

const S = {
  tree: `<path d="M16 2 L25 13 H21 L27 22 H5 L11 13 H7Z"/><rect x="14" y="22" width="4" height="7" rx="1" fill="#5a3b20"/>`,
  // ---- suits ----
  fox: `<path d="M3 4 L11 11 H21 L29 4 L28 17 Q22 28 16 29 Q10 28 4 17 Z"/><path d="M9 19 Q16 26 23 19 Q20 25 16 26 Q12 25 9 19Z" fill="#fff"/><circle cx="11.5" cy="16" r="1.6" fill="${INK}"/><circle cx="20.5" cy="16" r="1.6" fill="${INK}"/><circle cx="16" cy="23.5" r="1.5" fill="${INK}"/>`,
  rabbit: `<ellipse cx="11" cy="9" rx="3.2" ry="8.5" transform="rotate(-10 11 9)"/><ellipse cx="21" cy="9" rx="3.2" ry="8.5" transform="rotate(10 21 9)"/><ellipse cx="11" cy="9.5" rx="1.3" ry="5.5" transform="rotate(-10 11 9)" fill="#fff" opacity=".55"/><ellipse cx="21" cy="9.5" rx="1.3" ry="5.5" transform="rotate(10 21 9)" fill="#fff" opacity=".55"/><circle cx="16" cy="21" r="9"/><circle cx="12.5" cy="20" r="1.5" fill="${INK}"/><circle cx="19.5" cy="20" r="1.5" fill="${INK}"/><path d="M14.5 24 Q16 26 17.5 24" stroke="${INK}" stroke-width="1.3" fill="none"/>`,
  mouse: `<circle cx="7.5" cy="10" r="6.5"/><circle cx="24.5" cy="10" r="6.5"/><circle cx="7.5" cy="10" r="3.5" fill="#fff" opacity=".5"/><circle cx="24.5" cy="10" r="3.5" fill="#fff" opacity=".5"/><ellipse cx="16" cy="19" rx="10" ry="9"/><circle cx="12.5" cy="18" r="1.5" fill="${INK}"/><circle cx="19.5" cy="18" r="1.5" fill="${INK}"/><circle cx="16" cy="23" r="1.8" fill="${INK}"/>`,
  bird: `<path d="M2 14 Q9 6 16 13 Q20 5 30 4 Q25 12 22 15 Q26 17 29 17 Q24 21 18 20 Q14 27 6 27 Q11 22 11 18 Q6 18 2 14Z"/><circle cx="21.5" cy="9.5" r="1.3" fill="${INK}"/>`,
  any: `<path d="M16 3 L19.5 12 L29 12.5 L21.5 18.5 L24 28 L16 22.5 L8 28 L10.5 18.5 L3 12.5 L12.5 12Z"/>`,
  // ---- buildings and tokens ----
  sawmill: `<path d="M16 2 L19 6 L24 4 L24 9 L29 10 L26 14 L30 17 L25 19 L27 24 L22 24 L21 29 L17 26 L13 30 L12 25 L7 26 L8 21 L3 19 L7 15 L3 11 L8 10 L8 5 L13 6Z"/><circle cx="16" cy="16" r="4.5" fill="${INK}" opacity=".55"/>`,
  workshop: `<rect x="5" y="20" width="22" height="5" rx="1.5"/><path d="M9 20 L11 15 H21 L23 20Z"/><rect x="14.5" y="3" width="3.2" height="12" rx="1" transform="rotate(30 16 9)"/><rect x="9" y="3" width="11" height="5" rx="1.5" transform="rotate(30 16 9)"/>`,
  recruiter: `<path d="M4 28 L16 5 L28 28Z"/><path d="M16 14 L11 28 H21Z" fill="${INK}" opacity=".45"/><path d="M16 5 V1 L22 3 L16 5" />`,
  roost: `<path d="M3 16 Q16 30 29 16 Q27 13 25 15 Q16 20 7 15 Q5 13 3 16Z"/><ellipse cx="12" cy="13" rx="4" ry="5"  fill="#fff"/><ellipse cx="19.5" cy="12" rx="4" ry="5.5" fill="#fff"/><path d="M5 19 L27 18 M6 22 L26 21" stroke="${INK}" stroke-width="1.2" opacity=".5"/>`,
  base: `<path d="M16 2 L28 6 V15 Q28 25 16 30 Q4 25 4 15 V6Z"/><path d="M16 6 L24 9 V15 Q24 22 16 26Z" fill="#fff" opacity=".35"/>`,
  ruin: `<path d="M5 28 V12 L9 10 V28Z"/><path d="M13 28 V7 L15 5 L17 8 L19 6 V28Z"/><path d="M23 28 V16 L27 14 V28Z"/><rect x="3" y="27" width="26" height="3" rx="1"/>`,
  keep: `<path d="M6 29 V10 H9 V6 H13 V10 H19 V6 H23 V10 H26 V29Z"/><path d="M13 29 V21 Q16 17 19 21 V29Z" fill="${INK}" opacity=".6"/>`,
  wood: `<rect x="3" y="9" width="24" height="14" rx="7"/><ellipse cx="25" cy="16" rx="4.5" ry="7" fill="#e8c48a"/><ellipse cx="25" cy="16" rx="2" ry="3.5" fill="none" stroke="${INK}" stroke-width="1" opacity=".5"/>`,
  symp: `<path d="M16 2 Q26 10 24 20 Q22 28 16 30 Q10 28 8 20 Q6 10 16 2Z"/><path d="M16 8 V27 M16 15 L21 11 M16 20 L11 16" stroke="#fff" stroke-width="1.6" opacity=".7" fill="none"/>`,
  meeple: `<circle cx="16" cy="7" r="5.5"/><path d="M16 12 Q9 12 3 15 Q2 18 5 19 L10 18 L6 29 H13 L16 23 L19 29 H26 L22 18 L27 19 Q30 18 29 15 Q23 12 16 12Z"/>`,
  vagabond: `<path d="M16 2 Q24 4 24 13 L27 29 H5 L8 13 Q8 4 16 2Z"/><path d="M11 12 Q16 8 21 12 Q20 17 16 17 Q12 17 11 12Z" fill="${INK}" opacity=".7"/><path d="M27 4 L30 30" stroke="#8a5a2b" stroke-width="2.4"/>`,
  crown: `<path d="M3 24 L5 9 L11 16 L16 6 L21 16 L27 9 L29 24Z"/><rect x="3" y="25" width="26" height="4" rx="1"/>`,
  cards: `<rect x="5" y="4" width="16" height="22" rx="2.5" transform="rotate(-8 13 15)" opacity=".55"/><rect x="11" y="6" width="16" height="22" rx="2.5"/>`,
  question: `<circle cx="16" cy="16" r="13"/><path d="M12 12 Q12 8 16 8 Q20 8 20 12 Q20 15 16 16 V19" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="16" cy="23.5" r="1.7" fill="#fff"/>`,
  battle: `<path d="M5 4 L19 18 L17 20 L3 6Z"/><path d="M27 4 L13 18 L15 20 L29 6Z"/><path d="M8 19 L13 24 L10 27 L5 22Z M24 19 L19 24 L22 27 L27 22Z"/>`,
  birdsong: `<path d="M4 18 Q9 10 16 15 Q19 8 28 7 Q24 13 22 16 Q25 18 28 18 Q23 22 17 21 Q13 27 6 27 Q10 22 10 19Z"/><path d="M24 2 Q27 4 26 7 M28 3 Q31 6 29 10" stroke="currentColor" stroke-width="1.8" fill="none"/>`,
  sound: `<path d="M4 12 H10 L17 6 V26 L10 20 H4Z"/><path d="M21 11 Q24 16 21 21 M24 8 Q29 16 24 24" stroke="currentColor" stroke-width="2.2" fill="none"/>`,
  mute: `<path d="M4 12 H10 L17 6 V26 L10 20 H4Z"/><path d="M21 12 L28 20 M28 12 L21 20" stroke="currentColor" stroke-width="2.4"/>`,
  // ---- items ----
  bag: `<path d="M10 9 Q16 4 22 9 L26 25 Q16 31 6 25Z"/><path d="M11 9 Q16 12 21 9" stroke="${INK}" stroke-width="1.6" fill="none"/><path d="M13 6 L16 2 L19 6" stroke="${INK}" stroke-width="1.6" fill="none"/>`,
  boot: `<path d="M9 3 H19 V18 L27 21 Q29 23 28 27 H5 V20 Q9 18 9 12Z"/><rect x="5" y="25" width="23" height="3" rx="1" fill="${INK}" opacity=".5"/>`,
  crossbow: `<path d="M4 9 Q16 2 28 9" stroke="currentColor" stroke-width="2.6" fill="none"/><rect x="14.5" y="5" width="3" height="24" rx="1"/><path d="M4 9 L16 18 L28 9" stroke="${INK}" stroke-width="1" fill="none"/><path d="M16 1 L19 6 H13Z"/>`,
  hammer: `<rect x="14.5" y="10" width="3.2" height="20" rx="1"/><rect x="6" y="3" width="20" height="8" rx="2"/>`,
  sword: `<path d="M16 1 L19 5 V20 H13 V5Z"/><rect x="8" y="20" width="16" height="3" rx="1.2"/><rect x="14.5" y="23" width="3" height="6" rx="1"/><circle cx="16" cy="30" r="1.8"/>`,
  tea: `<path d="M5 12 H23 V20 Q23 28 14 28 Q5 28 5 20Z"/><path d="M23 14 Q29 14 28 19 Q27 23 22.5 22" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M10 9 Q8 6 10 3 M15 9 Q13 6 15 3" stroke="currentColor" stroke-width="1.6" fill="none" opacity=".6"/>`,
  coin: `<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="8" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".4"/><path d="M16 10 V22" stroke="${INK}" stroke-width="2" opacity=".45"/>`,
  // The campaign's new pieces.
  trade: `<path d="M5 14 L16 6 L27 14Z"/><rect x="7" y="14" width="18" height="12"/><rect x="13" y="18" width="6" height="8" fill="${INK}" opacity=".45"/><circle cx="24" cy="25" r="5"/><path d="M24 22 V28" stroke="${INK}" stroke-width="1.6" opacity=".5"/>`,
  temple: `<path d="M8 28 H24 V24 H8Z"/><path d="M11 24 V15 H21 V24"/><path d="M16 3 Q22 8 20 12 Q18.5 14 16 14 Q13.5 14 12 12 Q10 8 16 3Z" fill="#f0902c"/><path d="M16 7 Q18.5 9.5 17.3 12 H14.7 Q13.5 9.5 16 7Z" fill="#ffd35a"/>`,
  citadel: `<path d="M5 13 H22 Q27 13 27 17 H20 V20 H24 V24 H8 V20 H12 V17 H5Z"/><path d="M11 27 H21 V24 H11Z"/>`,
  market: `<path d="M4 12 L16 5 L28 12Z"/><rect x="6" y="12" width="20" height="15"/><path d="M10 27 V18 H14 V27 M18 27 V18 H22 V27" fill="${INK}" opacity=".4"/>`,
  longhall: `<path d="M3 17 L16 6 L29 17 L26 17 L26 27 H6 V17Z"/><path d="M3 17 L8 12 M29 17 L24 12" stroke="currentColor" stroke-width="2.4"/><rect x="13" y="19" width="6" height="8" fill="${INK}" opacity=".45"/>`,
  shaft: `<path d="M6 26 L22 10" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M16 5 Q25 5 28 13 Q23 9 17 10Z"/><path d="M4 28 H28" stroke="currentColor" stroke-width="2"/>`,
  fire: `<path d="M16 2 Q27 11 24 21 Q22 29 16 29 Q10 29 8 21 Q6 14 12 9 Q12 15 15 16 Q13 9 16 2Z" fill="#e8622a"/><path d="M16 13 Q21 18 19.5 23 Q18.5 26 16 26 Q13.5 26 12.5 23 Q12 19 16 13Z" fill="#ffd35a"/>`,
  portal: `<circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 8 Q24 10 23 17 Q22 23 16 22 Q11 21 12 16 Q13 13 16 14" fill="none" stroke="currentColor" stroke-width="2"/>`,
  eredin: `<path d="M5 12 L9 4 L13 10 L16 2 L19 10 L23 4 L27 12 V16 H5Z"/><path d="M7 18 H25 L23 29 H9Z"/>`,
  raider: `<path d="M3 20 H29 L25 27 H7Z"/><path d="M16 4 V20" stroke="currentColor" stroke-width="2"/><path d="M16 5 L26 12 L16 17Z"/><path d="M3 20 Q1 15 4 13 M29 20 Q31 15 28 13" stroke="currentColor" stroke-width="2" fill="none"/>`,
  jarl: `<path d="M7 18 Q7 9 16 9 Q25 9 25 18 V22 H7Z"/><path d="M7 15 Q2 13 3 5 Q6 11 9 12Z M25 15 Q30 13 29 5 Q26 11 23 12Z"/><rect x="14" y="18" width="4" height="9"/>`,
  play: `<path d="M10 6 L26 16 L10 26Z"/>`,
  pause: `<rect x="8" y="6" width="6" height="20" rx="1.5"/><rect x="18" y="6" width="6" height="20" rx="1.5"/>`,
  next: `<path d="M6 6 L19 16 L6 26Z"/><rect x="21" y="6" width="5" height="20" rx="1.5"/>`,
  music: `<path d="M12 6 L26 3 V21" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 6 V24" stroke="currentColor" stroke-width="2.6"/><ellipse cx="8.5" cy="24" rx="4.5" ry="3.4"/><ellipse cx="22.5" cy="21" rx="4.5" ry="3.4"/>`,
  fort: `<path d="M6 28 V11 H10 V14 H13 V11 H19 V14 H22 V11 H26 V28Z"/><rect x="13" y="19" width="6" height="9" rx="3" fill="${INK}" opacity=".45"/>`,
  torch: `<path d="M13 14 H19 L17.5 30 H14.5Z"/><path d="M16 2 Q23 8 20 13 Q18 15 16 15 Q14 15 12 13 Q9 8 16 2Z" fill="#f0902c"/><path d="M16 7 Q19 10 17.5 13 H14.5 Q13 10 16 7Z" fill="#ffd35a"/>`,
};

export const ICON_SYMBOLS = Object.entries(S).map(([id, body]) => `<symbol id="i-${id}" viewBox="0 0 32 32">${body}</symbol>`).join('');

/** An icon placed inside the map SVG. */
export function useIcon(id, x, y, size, color = 'currentColor', extra = '') {
  return `<use href="#i-${id}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" style="color:${color};fill:currentColor" ${extra}/>`;
}

/** An inline icon for HTML. */
export function ic(id, color = 'currentColor', size = 16, title = '') {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 32 32" style="color:${color};fill:currentColor" aria-hidden="${title ? 'false' : 'true'}">${title ? `<title>${title}</title>` : ''}<use href="#i-${id}"/></svg>`;
}
