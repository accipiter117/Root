// Which skin the game wears: base Root (the Autumn woodland) or the Witcher ruleset.
// The rules engine is the same for both. A theme changes clearing names, their suits and
// (on the Witcher map) one clearing's position, the forests' centres to match, and the
// factions' names and colours. applyTheme() edits the shared data tables in place and can
// switch back, so it must run before a game is created or restored.

import { CLEARINGS, FORESTS, FACTIONS } from './data.js';
import { PLACES, MOVED, SUIT_NAMES } from '../witcher/map.js';

const ROOT_SUITS = { fox: 'Fox', rabbit: 'Rabbit', mouse: 'Mouse', bird: 'Bird' };
export const THEME = { id: 'root', names: null, suitNames: ROOT_SUITS };

export const WITCHER_FACTIONS = {
  marquise: { name: 'Nilfgaard', short: 'Nilfgaard', color: '#2e2d35' },
  eyrie: { name: 'Redania', short: 'Redania', color: '#b3262c' },
  alliance: { name: "Scoia'tael", short: "Scoia'tael", color: '#4f7a2e' },
  vagabond: { name: 'Geralt', short: 'Geralt', color: '#8a8f96' },
};
export const RULESETS = { root: 'Root', witcher: 'The Witcher' };

const ORIG = {
  clearings: CLEARINGS.map((c) => ({ x: c.x, y: c.y, suit: c.suit })),
  forests: FORESTS.map((f) => ({ x: f.x, y: f.y })),
  factions: JSON.parse(JSON.stringify(FACTIONS)),
};

export function applyTheme(id = 'root') {
  THEME.id = id === 'witcher' ? 'witcher' : 'root';
  CLEARINGS.forEach((c, i) => Object.assign(c, ORIG.clearings[i]));
  FORESTS.forEach((f, i) => Object.assign(f, ORIG.forests[i]));
  for (const k of Object.keys(FACTIONS)) Object.assign(FACTIONS[k], ORIG.factions[k]);
  THEME.names = null; THEME.suitNames = ROOT_SUITS;
  if (THEME.id !== 'witcher') return;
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
// Card names are left alone (cards keep their Root names for now).
const SWAPS = [
  [/\bMarquise de Cat\b/g, 'Nilfgaard'], [/\bThe Marquise\b/g, 'Nilfgaard'], [/\bthe Marquise\b/g, 'Nilfgaard'], [/\bMarquise\b/g, 'Nilfgaard'], [/\bCats\b/g, 'Nilfgaard'],
  [/\bEyrie Dynasties\b/g, 'Redania'], [/\bThe Eyrie\b/g, 'Redania'], [/\bthe Eyrie\b/g, 'Redania'], [/\bEyrie\b/g, 'Redania'],
  [/\bWoodland Alliance\b/g, "Scoia'tael"], [/\bThe Alliance\b/g, "The Scoia'tael"], [/\bAlliance\b/g, "Scoia'tael"],
  [/\bThe Vagabond's\b/g, "Geralt's"], [/\bthe Vagabond's\b/g, "Geralt's"], [/\bThe Vagabond\b/g, 'Geralt'], [/\bthe Vagabond\b/g, 'Geralt'], [/\bVagabond\b/g, 'Geralt'],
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
  return s.replace(/\u0001(\d+)\u0002/g, (_, i) => kept[+i]);
}
