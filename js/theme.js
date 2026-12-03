// Which skin the game wears: base Root (the Autumn woodland) or the Witcher ruleset.
// The rules engine is the same for both. A theme changes clearing names, their suits and
// (on the Witcher map) one clearing's position, the forests' centres to match, and the
// factions' names and colours. applyTheme() edits the shared data tables in place and can
// switch back, so it must run before a game is created or restored.

import { CLEARINGS, FORESTS, PATHS, ADJ, FACTIONS, CARD_INFO, EYRIE, VAGABOND, QUESTS, MARQUISE, ALLIANCE, RULES } from './data.js';
import { PLACES, WPATHS, WFORESTS, SUIT_NAMES } from '../witcher/map.js';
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

const clone = (o) => JSON.parse(JSON.stringify(o));
const ORIG = {
  clearings: clone(CLEARINGS), forests: clone(FORESTS), paths: clone(PATHS),
  marquise: clone({ ...MARQUISE }), eyrie: clone({ ...EYRIE, leaders: undefined }), alliance: clone(ALLIANCE),
  vagabond: { ruinItems: VAGABOND.ruinItems.slice() }, rules: clone(RULES),
  factions: JSON.parse(JSON.stringify(FACTIONS)),
  cards: Object.fromEntries(Object.entries(CARD_INFO).map(([k, c]) => [k, { name: c.name, text: c.text, vp: c.vp }])),
  leaders: Object.fromEntries(Object.entries(EYRIE.leaders).map(([k, l]) => [k, { name: l.name, text: l.text }])),
  chars: Object.fromEntries(Object.entries(VAGABOND.characters).map(([k, c]) => [k, { name: c.name, special: c.special }])),
  quests: QUESTS.map((q) => q[1]),
};

export function applyTheme(id = 'root') {
  THEME.id = id === 'witcher' ? 'witcher' : 'root';
  setMap(ORIG.clearings, ORIG.paths, ORIG.forests);
  Object.assign(MARQUISE, clone(ORIG.marquise)); Object.assign(ALLIANCE, clone(ORIG.alliance)); Object.assign(RULES, clone(ORIG.rules));
  for (const [k, v] of Object.entries(ORIG.eyrie)) if (k !== 'leaders') EYRIE[k] = clone(v);
  VAGABOND.ruinItems = ORIG.vagabond.ruinItems.slice();
  for (const k of Object.keys(FACTIONS)) Object.assign(FACTIONS[k], ORIG.factions[k]);
  for (const [k, c] of Object.entries(ORIG.cards)) { CARD_INFO[k].name = c.name; if (c.text !== undefined) CARD_INFO[k].text = c.text; if (c.vp !== undefined) CARD_INFO[k].vp = c.vp; }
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
  // The Northern Realms: 20 settlements instead of 12, so every army is about half as big again.
  setMap(PLACES.map(({ id, x, y, suit, slots, ruins, corner, opposite }) => ({ id, x, y, suit, slots, ruins, corner, opposite })), WPATHS, WFORESTS);
  Object.assign(MARQUISE, { actions: 4, warriors: 38, wood: 12, max: 8, cost: [0, 1, 2, 3, 3, 4, 4, 5], drawAt: [3, 5, 7],
    // Flatter tracks were tried (Dec 2026) and sank Nilfgaard and Redania to under 10% of bot wins, so these stay.
    vp: { sawmill: [0, 1, 2, 3, 4, 5, 5, 6], workshop: [0, 2, 2, 3, 4, 5, 5, 6], recruiter: [0, 1, 2, 3, 3, 4, 4, 5] } });
  Object.assign(EYRIE, { decreeMax: 3, maxBirds: 2, warriors: 30, roosts: 10, roostVP: [0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6], drawAt: [3, 6, 9] });
  Object.assign(ALLIANCE, { warriors: 15, tokens: 15, sympCost: [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4], sympVP: [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5] }); // trimmed Dec 2026: the Scoia'tael won 34% of bot games
  // Crafted items are worth 1 VP more in the Northern Realms.
  for (const c of Object.values(CARD_INFO)) if (c.kind === 'item' && c.vp !== undefined) c.vp += 1;
  VAGABOND.ruinItems = ['bag', 'boot', 'hammer', 'sword', 'tea', 'coin'];
  RULES.winVP = 35; RULES.domCount = 4;
  for (const k of Object.keys(FACTIONS)) Object.assign(FACTIONS[k], WITCHER_FACTIONS[k]);
  THEME.names = PLACES.map((p) => p.name);
  THEME.suitNames = { fox: SUIT_NAMES.fox, rabbit: SUIT_NAMES.rabbit, mouse: SUIT_NAMES.mouse, bird: SUIT_NAMES.bird };
}

// Swap the map tables' contents in place, so every module that imported them sees the change.
function setMap(clearings, paths, forests) {
  CLEARINGS.splice(0, CLEARINGS.length, ...clone(clearings));
  PATHS.splice(0, PATHS.length, ...clone(paths));
  FORESTS.splice(0, FORESTS.length, ...clone(forests));
  ADJ.splice(0, ADJ.length, ...CLEARINGS.map((c) => PATHS.filter((p) => p.includes(c.id)).map((p) => (p[0] === c.id ? p[1] : p[0]))));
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
