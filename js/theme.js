// Which skin the game wears: base Root (the Autumn woodland) or the Witcher ruleset.
// The rules engine is the same for both. A theme changes clearing names, their suits and
// (on the Witcher map) one clearing's position, the forests' centres to match, and the
// factions' names and colours. applyTheme() edits the shared data tables in place and can
// switch back, so it must run before a game is created or restored.

import { CLEARINGS, FORESTS, PATHS, ADJ, FACTIONS, CARD_INFO, EYRIE, VAGABOND, QUESTS, MARQUISE, ALLIANCE, RULES, setMapSize } from './data.js';
import { PLACES, WPATHS, WFORESTS, SUIT_NAMES, FOREST_NAMES, PALACE, NILF_START, REDANIA_GARRISON } from '../witcher/map.js';
import { CPLACES, CPATHS, CFORESTS, CFOREST_NAMES, CMAP_W, CMAP_H, CSTART, CWATER, SEA_PATHS, RIVER_PATHS, useCampaignMap } from '../campaign/map-data.js';
import { CARD_NAMES, CARD_TEXT, LEADERS, CHARACTERS, CONTRACTS, TERMS, KINDS, TITLE } from '../witcher/text.js';

const ROOT_SUITS = { fox: 'Fox', rabbit: 'Rabbit', mouse: 'Mouse', bird: 'Bird' };
// map: 'root' (the Autumn woodland), 'realms' (the 20-settlement Northern Realms) or 'continent'
// (the 44-region campaign on the world map). start: where the factions set up on a Witcher map.
export const THEME = { id: 'root', map: 'root', names: null, suitNames: ROOT_SUITS, kinds: { Stone: 'Stone', Paper: 'Paper' }, title: 'Woodland', start: null };
export const MAPS = { realms: 'Northern Realms', continent: 'The Continent (campaign)' };
const REALMS_FORESTS = FOREST_NAMES.slice();

export const WITCHER_FACTIONS = {
  marquise: { name: 'Nilfgaard', short: 'Nilfgaard', color: '#2e2d35' },
  eyrie: { name: 'Redania', short: 'Redania', color: '#b3262c' },
  alliance: { name: "Scoia'tael", short: "Scoia'tael", color: '#4f7a2e' },
  vagabond: { name: 'The Witcher', short: 'Witcher', color: '#8a8f96' },
  guilds: { name: 'Novigrad Guilds', short: 'Guilds', color: '#5a2d6e' },
  church: { name: 'Church of the Eternal Fire', short: 'Church', color: '#c0471a' },
  mahakam: { name: 'Mahakam', short: 'Mahakam', color: '#5d6670' },
  skellige: { name: 'Skellige', short: 'Skellige', color: '#2f5d86' },
  wildhunt: { name: 'The Wild Hunt', short: 'Wild Hunt', color: '#5d86a8' },
};
export const RULESETS = { root: 'Root', witcher: 'The Witcher', campaign: 'Campaign' };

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

export function applyTheme(id = 'root', map = 'realms', cmap = 2) {
  if (map === 'continent') useCampaignMap(cmap); // the campaign map this game was started on (v1: 44 settlements)
  THEME.id = id === 'witcher' ? 'witcher' : 'root';
  THEME.map = THEME.id === 'witcher' ? (map === 'continent' ? 'continent' : 'realms') : 'root';
  THEME.start = null; THEME.sea = null; THEME.river = null;
  setMap(ORIG.clearings, ORIG.paths, ORIG.forests); setMapSize(5800, 4400);
  FOREST_NAMES.splice(0, FOREST_NAMES.length, ...REALMS_FORESTS);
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
  THEME.start = { palace: PALACE, garrison: { marquise: Object.fromEntries(NILF_START.map((c) => [c, 1])), eyrie: Object.fromEntries(REDANIA_GARRISON.map((c) => [c, 1])) }, roost: 0, witcher: 1, scoiatael: null, water: [3, 7, 8, 9, 10] };
  if (THEME.map === 'continent') useContinent();
}

// The campaign: 44 regions on the world map, played to 100 VP. Every army and track is scaled up
// from the Northern Realms (20 settlements, 35 VP), worked out on paper (docs/campaign.md):
// stocks grow with the map so each faction can still cover its share of it, and scoring tracks run
// longer so 100 VP takes about as many turns per point as 35 does now, instead of every faction
// running off the end of its tracks.
function useContinent() {
  setMap(CPLACES.map(({ id, x, y, suit, slots, ruins }) => ({ id, x, y, suit, slots, ruins })), CPATHS, CFORESTS);
  setMapSize(CMAP_W, CMAP_H);
  FOREST_NAMES.splice(0, FOREST_NAMES.length, ...CFOREST_NAMES);
  // Sea lanes cost a card or a fight to cross (engine.js seaCrossing); rivers are the Guilds' roads.
  THEME.sea = new Set(SEA_PATHS.map(([a, b]) => a + ',' + b)); THEME.river = new Set(RIVER_PATHS.map(([a, b]) => a + ',' + b));
  // Nilfgaard: 12 of each building (half the map's build spaces between them, as in Root), 60 soldiers,
  // and five actions a turn: it runs two occupied kingdoms (Temeria and Aedirn) that lie apart.
  Object.assign(MARQUISE, { actions: 5, warriors: 60, wood: 20, max: 12, cost: [0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6], drawAt: [3, 6, 9],
    vp: { sawmill: [0, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8], workshop: [0, 2, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8], recruiter: [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7] } });
  // Redania: 15 outposts, 45 soldiers. Outposts pay every turn, which counts for more in a long race
  // than one-off building points, so the track tops out at 6 a turn as on the Northern Realms map.
  Object.assign(EYRIE, { warriors: 45, roosts: 15, roostVP: [0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8], drawAt: [3, 6, 9, 12] });
  // Scoia'tael: 25 soldiers and 25 insurgency, the costs stretched to match. Points top out at 4 a
  // token (they place one or two a turn for most of a long game; a 5 top won 41% of bot games).
  Object.assign(ALLIANCE, { warriors: 25, tokens: 25,
    sympCost: [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    sympVP: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4] });
  // The Witcher: fourteen ruins, each with an item.
  VAGABOND.ruinItems = ['bag', 'boot', 'hammer', 'sword', 'tea', 'coin', 'bag', 'boot', 'hammer', 'sword', 'tea', 'coin', 'boot', 'sword'];
  RULES.winVP = 100; RULES.domCount = 8;
  THEME.names = CPLACES.map((p) => p.name);
  const g = CSTART.garrison;
  const home = (hub) => CPLACES.find((p) => p.hub === hub).id;
  THEME.start = { hills: CSTART.hills, guildsHome: home('Novigrad'), churchHome: home('Temple Isle'), mahakamHome: home('Mount Carbon'), skelligeHome: home('Kaer Trolde'), huntHome: home('Spikeroog'), novigrad: home('Novigrad'), palace: CSTART.palace, second: CPLACES.find((p) => p.hub === 'Vengerberg').id, garrison: { guilds: g.guilds, church: g.church, mahakam: g.mahakam, skellige: g.skellige, marquise: g.marquise, eyrie: Object.fromEntries(Object.entries(g.eyrie).filter(([c]) => +c !== CSTART.roost)) }, roost: CSTART.roost, roostN: (CSTART.garrison.eyrie[CSTART.roost] || 6), witcher: CSTART.witcher, scoiatael: CSTART.scoiatael, water: CWATER };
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
