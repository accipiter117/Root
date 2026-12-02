// Which skin the game wears: base Root (the Autumn woodland) or the Witcher ruleset.
// The rules engine is the same for both. A theme changes clearing names, their suits and
// (on the Witcher map) one clearing's position, the forests' centres to match, and the
// factions' names and colours. applyTheme() edits the shared data tables in place and can
// switch back, so it must run before a game is created or restored.

import { CLEARINGS, FORESTS, FACTIONS, CARD_INFO, EYRIE, VAGABOND, QUESTS } from './data.js';
import { PLACES, MOVED, SUIT_NAMES } from '../witcher/map.js';
import { CARD_NAMES, CARD_TEXT, LEADERS, CHARACTERS, CONTRACTS, TERMS, KINDS, TITLE } from '../witcher/text.js';

const ROOT_SUITS = { fox: 'Fox', rabbit: 'Rabbit', mouse: 'Mouse', bird: 'Bird' };
export const THEME = { id: 'root', names: null, suitNames: ROOT_SUITS, kinds: { Stone: 'Stone', Paper: 'Paper' }, title: 'Woodland' };

export const WITCHER_FACTIONS = {
  marquise: { name: 'Nilfgaard', short: 'Nilfgaard', color: '#2e2d35' },
  eyrie: { name: 'Redania', short: 'Redania', color: '#b3262c' },
  alliance: { name: "Scoia'tael", short: "Scoia'tael", color: '#4f7a2e' },
  vagabond: { name: 'The Witcher', short: 'Witcher', color: '#8a8f96' },
};
export const RULESETS = { root: 'Root', witcher: 'The Witcher' };

const ORIG = {
  clearings: CLEARINGS.map((c) => ({ x: c.x, y: c.y, suit: c.suit })),
  forests: FORESTS.map((f) => ({ x: f.x, y: f.y })),
  factions: JSON.parse(JSON.stringify(FACTIONS)),
  cards: Object.fromEntries(Object.entries(CARD_INFO).map(([k, c]) => [k, { name: c.name, text: c.text }])),
  leaders: Object.fromEntries(Object.entries(EYRIE.leaders).map(([k, l]) => [k, { name: l.name, text: l.text }])),
  chars: Object.fromEntries(Object.entries(VAGABOND.characters).map(([k, c]) => [k, { name: c.name, special: c.special }])),
  quests: QUESTS.map((q) => q[1]),
};

export function applyTheme(id = 'root') {
  THEME.id = id === 'witcher' ? 'witcher' : 'root';
  CLEARINGS.forEach((c, i) => Object.assign(c, ORIG.clearings[i]));
  FORESTS.forEach((f, i) => Object.assign(f, ORIG.forests[i]));
  for (const k of Object.keys(FACTIONS)) Object.assign(FACTIONS[k], ORIG.factions[k]);
  for (const [k, c] of Object.entries(ORIG.cards)) { CARD_INFO[k].name = c.name; if (c.text !== undefined) CARD_INFO[k].text = c.text; }
  for (const [k, l] of Object.entries(ORIG.leaders)) Object.assign(EYRIE.leaders[k], l);
  for (const [k, c] of Object.entries(ORIG.chars)) Object.assign(VAGABOND.characters[k], c);
  QUESTS.forEach((q, i) => { q[1] = ORIG.quests[i]; });
  THEME.names = null; THEME.suitNames = ROOT_SUITS; THEME.kinds = { Stone: 'Stone', Paper: 'Paper' }; THEME.title = 'Woodland';
  if (THEME.id !== 'witcher') return;
  // names and wording for cards, leaders, Geralt's styles and contracts (effects are unchanged)
  for (const [k, n] of Object.entries(CARD_NAMES)) if (CARD_INFO[k]) CARD_INFO[k].name = n;
  for (const [k, t] of Object.entries(CARD_TEXT)) if (CARD_INFO[k]) CARD_INFO[k].text = t;
  for (const [k, l] of Object.entries(LEADERS)) Object.assign(EYRIE.leaders[k], l);
  for (const [k, c] of Object.entries(CHARACTERS)) Object.assign(VAGABOND.characters[k], c);
  QUESTS.forEach((q) => { q[1] = CONTRACTS[q[1]] || q[1]; });
  THEME.kinds = KINDS; THEME.title = TITLE;
  for (const p of PLACES) CLEARINGS[p.id].suit = p.suit;
  for (const [id2, [x, y]] of Object.entries(MOVED)) Object.assign(CLEARINGS[id2], { x, y });
  // a forest next to a moved clearing re-centres on its clearings
  for (const f of FORESTS) {
    if (!f.clearings.some((c) => MOVED[c])) continue;
    f.x = Math.round(f.clearings.reduce((a, c) => a + CLEARINGS[c].x, 0) / f.clearings.length);
    f.y = Math.round(f.clearings.reduce((a, c) => a + CLEARINGS[c].y, 0) / f.clearings.length);
  }
  for (const k of Object.keys(FACTIONS)) Object.assign(FACTIONS[k], WITCHER_FACTIONS[k]);
  THEME.names = PLACES.map((p) => p.name);
  THEME.suitNames = { fox: SUIT_NAMES.fox, rabbit: SUIT_NAMES.rabbit, mouse: SUIT_NAMES.mouse, bird: SUIT_NAMES.bird };
}

// Words in the engine's log and prompts that belong to Root, and their Witcher versions.
// Card names are kept as they are (they're protected while the words are swapped).
const SWAPS = [
  [/\bMarquise de Cat\b/g, 'Nilfgaard'], [/\bThe Marquise\b/g, 'Nilfgaard'], [/\bthe Marquise\b/g, 'Nilfgaard'], [/\bMarquise\b/g, 'Nilfgaard'], [/\bCats\b/g, 'Nilfgaard'],
  [/\bEyrie Dynasties\b/g, 'Redania'], [/\bThe Eyrie\b/g, 'Redania'], [/\bthe Eyrie\b/g, 'Redania'], [/\bEyrie\b/g, 'Redania'],
  [/\bWoodland Alliance\b/g, "Scoia'tael"], [/\bThe Alliance\b/g, "The Scoia'tael"], [/\bAlliance\b/g, "Scoia'tael"],
  [/\bThe Vagabond's\b/g, "The Witcher's"], [/\bthe Vagabond's\b/g, "the Witcher's"], [/\bThe Vagabond\b/g, 'The Witcher'], [/\bthe Vagabond\b/g, 'the Witcher'], [/\bVagabond\b/g, 'The Witcher'],
  [/\bfox\b/g, 'town'], [/\brabbit\b/g, 'village'], [/\bmouse\b/g, 'city'], [/\bbird\b/g, 'monster'],
  [/\bFox\b/g, 'Town'], [/\bRabbit\b/g, 'Village'], [/\bMouse\b/g, 'City'], [/\bBird\b/g, 'Monster'],
];
let cardNames = [];
export function setCardNames(names) { cardNames = names.slice().sort((a, b) => b.length - a.length); }
/** Text shown to the player, in the current theme's words. */
export function tx(t) {
  if (THEME.id !== 'witcher' || t == null) return t;
  let s = String(t);
  const kept = [];
  for (const n of cardNames) if (s.includes(n)) s = s.split(n).join(`\u0001${kept.push(n) - 1}\u0002`);
  for (const [re, w] of SWAPS) s = s.replace(re, w);
  for (const [re, w] of TERMS) s = s.replace(re, w);
  return s.replace(/\u0001(\d+)\u0002/g, (_, i) => kept[+i]);
}
