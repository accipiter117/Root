// Faction sigils: a heraldic shield in the faction's colour with a gold rim and an emblem.
// Original designs drawn on a 32 x 32 grid and set into a 40 x 46 shield.

const GOLD = '#e6c86a';
const DARK = '#1d1710';

// The Nilfgaardian sun: a gold disc with sixteen alternating long and short rays.
function sun() {
  let rays = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 11 : 14.5; const w = 0.2;
    const p = (ang, rad) => `${(16 + Math.cos(ang) * rad).toFixed(2)} ${(16 + Math.sin(ang) * rad).toFixed(2)}`;
    rays += `M${p(a - w, 6)} L${p(a, r)} L${p(a + w, 6)}Z `;
  }
  return `<path d="${rays}" fill="${GOLD}"/><circle cx="16" cy="16" r="6.5" fill="${GOLD}"/><circle cx="16" cy="16" r="4" fill="#f6e3a0"/>`;
}

const WITCHER = {
  marquise: sun,
  // The Wild Hunt: a pale spiked crown over a swirling Portal.
  wildhunt: () => `<circle cx="16" cy="19" r="9" fill="none" stroke="#bfe4ff" stroke-width="2.2"/><path d="M16 12 Q22 14 21 20 Q20 25 15 24 Q11 23 12 19 Q13 16 16 17" fill="none" stroke="#e8f6ff" stroke-width="1.8"/><path d="M6 10 L9 3 L12 8 L16 1 L20 8 L23 3 L26 10Z" fill="#e8f6ff" stroke="#9cc6e6" stroke-width=".8"/>`,
  // Redania: a white eagle, wings raised.
  eyrie: () => `<path d="M16 6 Q18 6 18 8.5 L17.5 10 L21 12 Q24 6 30 3 Q29 10 26 14 Q28 14 29 13 Q27 19 22 19 L19 20 L21 27 L18 25 L16 29 L14 25 L11 27 L13 20 L10 19 Q5 19 3 13 Q4 14 6 14 Q3 10 2 3 Q8 6 11 12 L14.5 10 L14 8.5 Q14 6 16 6Z" fill="#f3efe6"/><path d="M17.5 8 L20 8.6 L17.6 9.6Z" fill="${GOLD}"/>`,
  // The Scoia'tael: a squirrel's tail, curled at the tip.
  alliance: () => `<path d="M11 30 Q6 22 9 15 Q12 7 20 5 Q28 4 29 10 Q30 15 25 16 Q21 16 21 12 Q23 13 24 11 Q24 8 20 9 Q15 11 15 17 Q15 23 19 27 Q15 30 11 30Z" fill="#c9733a"/><path d="M13 27 Q10 21 12 16 Q14 11 19 9" stroke="#f0c48d" stroke-width="1.4" fill="none" opacity=".8"/>`,
  // The Witcher: a wolf's head medallion.
  vagabond: () => `<circle cx="16" cy="16" r="14" fill="#c9ced3"/><circle cx="16" cy="16" r="12" fill="none" stroke="#8d949a" stroke-width="1.2"/><path d="M8 6 L13 13 H19 L24 6 L24.5 17 L20 24 L16 28 L12 24 L7.5 17Z" fill="#4a4f55"/><path d="M10.5 15 L14 17 L11.5 18Z M21.5 15 L18 17 L20.5 18Z" fill="#f3d36a"/><path d="M14 24 L16 26.5 L18 24Z" fill="#c9ced3"/>`,
  // The Guilds: a gold balance.
  guilds: () => `<g fill="${GOLD}"><rect x="15" y="4" width="2" height="22"/><rect x="5" y="7" width="22" height="1.8" rx=".9"/><rect x="10" y="26" width="12" height="2.5" rx="1"/><circle cx="16" cy="4.5" r="2"/><path d="M3 17 H13 Q12 21 8 21 Q4 21 3 17Z M19 17 H29 Q28 21 24 21 Q20 21 19 17Z"/></g><path d="M6 8.5 L3.5 17 M6 8.5 L12.5 17 M26 8.5 L19.5 17 M26 8.5 L28.5 17" stroke="${GOLD}" stroke-width=".9"/>`,
  // The Church of the Eternal Fire: the flame.
  church: () => `<path d="M16 2 Q27 11 24 21 Q22 29 16 29 Q10 29 8 21 Q6 14 12 9 Q12 15 15 16 Q13 9 16 2Z" fill="#f08a2c"/><path d="M16 12 Q21 18 19.5 23 Q18.5 26.5 16 26.5 Q13.5 26.5 12.5 23 Q12 19 16 12Z" fill="#ffd35a"/>`,
  // Mahakam: hammer over an anvil.
  mahakam: () => `<path d="M4 18 H25 Q29 18 29 21 H22 L20 24 V26 H23 V29 H9 V26 H12 V24 L9 21 H4Z" fill="#c9ced3"/><g transform="rotate(-35 16 10)"><rect x="15" y="5" width="2.6" height="14" rx="1" fill="#a47a48"/><rect x="10" y="2.5" width="12.5" height="5" rx="1.2" fill="${GOLD}"/></g>`,
  // Skellige: a longship under a striped sail.
  skellige: () => `<rect x="15.2" y="3" width="1.6" height="20" fill="#d9c9a3"/><path d="M8 6 H24 V18 H8Z" fill="#f3efe6"/><path d="M8 9 H24 V11.5 H8Z M8 14.5 H24 V17 H8Z" fill="#b3282d"/><path d="M3 22 H29 Q27 29 16 29 Q5 29 3 22Z" fill="#8a5a2b"/><path d="M29 22 Q31 18 28 16 Q29 19 27 21Z M3 22 Q1 18 4 16 Q3 19 5 21Z" fill="#8a5a2b"/><g fill="${GOLD}"><circle cx="9" cy="24.5" r="1.4"/><circle cx="13" cy="24.5" r="1.4"/><circle cx="17" cy="24.5" r="1.4"/><circle cx="21" cy="24.5" r="1.4"/></g>`,
};

const ROOT = {
  // A cat's head.
  marquise: () => `<path d="M5 4 L12 11 H20 L27 4 L27.5 18 Q26 28 16 29 Q6 28 4.5 18Z" fill="#fff4e6"/><path d="M11 17 L14 18.5 L11 19.5Z M21 17 L18 18.5 L21 19.5Z" fill="${DARK}"/><path d="M14.5 22.5 L16 24 L17.5 22.5Z" fill="#d96b78"/>`,
  eyrie: WITCHER.eyrie,
  // A sprig of oak leaves.
  alliance: () => `<path d="M16 3 Q25 9 23 18 Q21 25 16 27 Q11 25 9 18 Q7 9 16 3Z" fill="#f3efe6"/><path d="M16 8 V30 M16 15 L20.5 11.5 M16 20 L11.5 16.5 M16 24 L19.5 21" stroke="#2f6b35" stroke-width="1.5" fill="none"/>`,
  // A raccoon's masked face.
  vagabond: () => `<path d="M5 7 L10 10 Q16 7 22 10 L27 7 L27 16 Q26 27 16 29 Q6 27 5 16Z" fill="#e7e2d8"/><path d="M6 15 Q11 11 16 15 Q21 11 26 15 Q24 20 19 19 L16 17 L13 19 Q8 20 6 15Z" fill="#2e2a26"/><circle cx="11.5" cy="15.5" r="1.4" fill="#f3efe6"/><circle cx="20.5" cy="15.5" r="1.4" fill="#f3efe6"/><path d="M14 23 L16 25 L18 23Z" fill="#2e2a26"/>`,
};

const SHIELD = 'M3 3 H37 V20 Q37 35 20 44 Q3 35 3 20Z';

// A sigil as inline SVG. `witcher` picks the Northern Realms emblems.
export function sigil(f, colour, size = 32, witcher = true) {
  const draw = (witcher ? WITCHER : ROOT)[f] || WITCHER[f];
  const w = Math.round(size * 40 / 46);
  return `<svg class="sigil" width="${w}" height="${size}" viewBox="0 0 40 46" aria-hidden="true"><path d="${SHIELD}" fill="${colour}" stroke="${GOLD}" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 6 H34 V20 Q34 33 20 41" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.4"/><g transform="translate(6 6.5) scale(.875)">${draw ? draw() : ''}</g></svg>`;
}
