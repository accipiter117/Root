// Suit symbols for the Witcher ruleset, so clearings and cards can be told apart at a glance.
// Drawn on a 32 x 32 grid in a single colour (currentColor), like js/icons.js.
// Village: a thatched cottage. Town: a row of gabled houses. City: a castle tower.
// Monsters (the wild suit): three claw marks.
export const SUIT_ICONS = {
  rabbit: '<path d="M3 17 L16 5 L29 17 L26 17 L26 28 L6 28 L6 17 Z"/><path d="M13 28 V21 H19 V28 Z" fill="#1d1710" opacity=".55"/><path d="M5 15 L16 6 L27 15" fill="none" stroke="#1d1710" stroke-width="1.4" opacity=".45"/>',
  fox: '<path d="M2 28 V15 L7 9 L12 15 V12 L17 6 L22 12 V14 L26 10 L30 14 V28 Z"/><path d="M5 28 V22 H9 V28 M15 28 V20 H19 V28 M24 28 V22 H27 V28" fill="#1d1710" opacity=".5"/>',
  mouse: '<path d="M5 29 V11 H8 V7 H12 V11 H14 V7 H18 V11 H20 V7 H24 V11 H27 V29 Z"/><path d="M13 29 V22 Q16 18 19 22 V29 Z M10 15 H12 V18 H10 Z M20 15 H22 V18 H20 Z" fill="#1d1710" opacity=".55"/><path d="M16 7 V1 L22 3 L16 5" />',
  bird: '<path d="M6 3 Q9 14 5 29 Q12 18 10 3 Z"/><path d="M14 2 Q18 15 13 30 Q21 17 18 2 Z"/><path d="M22 4 Q25 14 22 28 Q29 17 26 4 Z"/>',
};
export const SUIT_COLOURS = { rabbit: '#7f8c4a', fox: '#b27a35', mouse: '#7d5a8c', bird: '#6b1014' };
export const WITCHER_ICON_SYMBOLS = Object.entries(SUIT_ICONS).map(([k, body]) => `<symbol id="w-${k}" viewBox="0 0 32 32">${body}</symbol>`).join('');

// Other icons the Witcher ruleset draws differently: Geralt's horse (a horseshoe), potions,
// a coin purse, and Redania's outposts (a watchtower) in place of Root's boot, teapot, coin and roost.
const D = '#1d1710';
export const ITEM_ICONS = {
  boot: `<path d="M8 27 Q4 20 5 13 Q7 4 16 4 Q25 4 27 13 Q28 20 24 27 L19 27 Q22 20 21 14 Q20 9 16 9 Q12 9 11 14 Q10 20 13 27 Z"/><circle cx="8.5" cy="16" r="1.2" fill="${D}" opacity=".5"/><circle cx="23.5" cy="16" r="1.2" fill="${D}" opacity=".5"/><circle cx="11" cy="8.5" r="1.2" fill="${D}" opacity=".5"/><circle cx="21" cy="8.5" r="1.2" fill="${D}" opacity=".5"/>`,
  tea: `<path d="M13 3 H19 V6 H18 V11 Q26 14 26 21 Q26 29 16 29 Q6 29 6 21 Q6 14 14 11 V6 H13 Z"/><path d="M8.5 20 Q16 23 23.5 20 Q24 27 16 27 Q8 27 8.5 20 Z" fill="${D}" opacity=".35"/><path d="M12 15 Q11 17 12 19" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>`,
  coin: `<path d="M10 8 Q16 11 22 8 L20 12 Q28 16 27 23 Q26 29 16 29 Q6 29 5 23 Q4 16 12 12 Z"/><path d="M10 8 Q16 5 22 8" stroke="currentColor" stroke-width="2" fill="none"/><path d="M11 12 H21" stroke="${D}" stroke-width="1.6" opacity=".5"/><circle cx="16" cy="21" r="3.2" fill="none" stroke="${D}" stroke-width="1.4" opacity=".45"/>`,
  roost: `<path d="M9 29 L11 12 H8 V6 H11 V8 H14 V6 H18 V8 H21 V6 H24 V12 H21 L23 29 Z"/><path d="M14 29 V23 Q16 20 18 23 V29 Z M15 14 H17 V18 H15 Z" fill="${D}" opacity=".55"/><path d="M16 6 V1 L21 3 L16 5" />`,
};
