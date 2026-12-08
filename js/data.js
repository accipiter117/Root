// Static game data: map, cards, faction tables.

export const SUITS = ['fox', 'rabbit', 'mouse'];
export const SUIT_ICON = { fox: '🦊', rabbit: '🐰', mouse: '🐭', bird: '🐦' };

// Autumn map, laid out landscape on a MAP_W x MAP_H canvas. The raw positions
// below come from the square board and are stretched to fit by fitMap().
export let MAP_W = 5800; export let MAP_H = 4400; // the campaign map is bigger (theme.js)
export function setMapSize(w, h) { MAP_W = w; MAP_H = h; }
const fitX = (x) => Math.round(520 + ((x - 508) / (4364 - 508)) * (MAP_W - 1040));
const fitY = (y) => Math.round(520 + ((y - 446) / (3926 - 446)) * (MAP_H - 1040));
export const CLEARINGS = [
  { id: 0, x: 547, y: 619, suit: 'fox', slots: 1, ruins: 0, corner: true, opposite: 2 },
  { id: 1, x: 4213, y: 1044, suit: 'mouse', slots: 2, ruins: 0, corner: true, opposite: 3 },
  { id: 2, x: 4008, y: 3863, suit: 'rabbit', slots: 1, ruins: 0, corner: true, opposite: 0 },
  { id: 3, x: 548, y: 3622, suit: 'rabbit', slots: 1, ruins: 0, corner: true, opposite: 1 },
  { id: 4, x: 2635, y: 446, suit: 'rabbit', slots: 2, ruins: 0 },
  { id: 5, x: 4364, y: 2336, suit: 'fox', slots: 2, ruins: 1 },
  { id: 6, x: 2818, y: 3424, suit: 'mouse', slots: 2, ruins: 0 },
  { id: 7, x: 1732, y: 3926, suit: 'fox', slots: 2, ruins: 0 },
  { id: 8, x: 508, y: 1762, suit: 'mouse', slots: 2, ruins: 0 },
  { id: 9, x: 2054, y: 1250, suit: 'rabbit', slots: 2, ruins: 1 },
  { id: 10, x: 3050, y: 2160, suit: 'mouse', slots: 3, ruins: 1 },
  { id: 11, x: 1496, y: 2444, suit: 'fox', slots: 2, ruins: 1 },
].map((c) => ({ ...c, x: fitX(c.x), y: fitY(c.y) }));

export const PATHS = [
  [0, 4], [0, 9], [0, 8], [1, 4], [1, 5], [1, 9], [2, 5], [2, 6], [2, 10],
  [3, 7], [3, 8], [3, 11], [5, 10], [6, 7], [6, 11], [8, 11], [9, 11], [10, 11],
];

export const RIVERS = [[4, 9], [9, 10], [10, 6], [6, 3]];

// Forests: centre and bordering clearings (Vagabond only).
export const FORESTS = [
  { id: 0, x: 2303, y: 867, clearings: [0, 1, 4, 9] },
  { id: 1, x: 1265, y: 1526, clearings: [0, 8, 9, 11] },
  { id: 2, x: 3003, y: 1689, clearings: [1, 5, 9, 10, 11] },
  { id: 3, x: 826, y: 2629, clearings: [3, 8, 11] },
  { id: 4, x: 1653, y: 3342, clearings: [3, 6, 7, 11] },
  { id: 5, x: 2763, y: 2862, clearings: [2, 6, 10, 11] },
  { id: 6, x: 3865, y: 2812, clearings: [2, 5, 10] },
].map((f) => ({ ...f, x: fitX(f.x), y: fitY(f.y) }));

export const ADJ = CLEARINGS.map((c) =>
  PATHS.filter((p) => p.includes(c.id)).map((p) => (p[0] === c.id ? p[1] : p[0])),
);

// ---- Cards ----
// cost uses 'any' for bird (wild) crafting cost.
export const CARD_INFO = {
  ambush: { name: 'Ambush!', kind: 'ambush', text: 'Play as defender: deal 2 hits to the attacker before rolling. Can be cancelled by an attacker ambush.' },
  dominance: { name: 'Dominance', kind: 'dominance', text: 'At 10+ VP, play in Daylight to stop scoring points: win by ruling 3 clearings of this suit (bird: two opposite corners) at the start of your Birdsong.' },
  birdy_bindle: { name: 'Birdy Bindle', kind: 'item', item: 'bag', vp: 1 },
  woodland_runners: { name: 'Woodland Runners', kind: 'item', item: 'boot', vp: 1 },
  arms_trader: { name: 'Arms Trader', kind: 'item', item: 'sword', vp: 2 },
  crossbow: { name: 'Crossbow', kind: 'item', item: 'crossbow', vp: 1 },
  gently_used_knapsack: { name: 'Gently Used Knapsack', kind: 'item', item: 'bag', vp: 1 },
  root_tea: { name: 'Root Tea', kind: 'item', item: 'tea', vp: 2 },
  travel_gear: { name: 'Travel Gear', kind: 'item', item: 'boot', vp: 1 },
  protection_racket: { name: 'Protection Racket', kind: 'item', item: 'coin', vp: 3 },
  foxfolk_steel: { name: 'Foxfolk Steel', kind: 'item', item: 'sword', vp: 2 },
  anvil: { name: 'Anvil', kind: 'item', item: 'hammer', vp: 2 },
  smugglers_trail: { name: "Smuggler's Trail", kind: 'item', item: 'bag', vp: 1 },
  a_visit_to_friends: { name: 'A Visit to Friends', kind: 'item', item: 'boot', vp: 1 },
  bake_sale: { name: 'Bake Sale', kind: 'item', item: 'coin', vp: 3 },
  mouse_in_a_sack: { name: 'Mouse-in-a-Sack', kind: 'item', item: 'bag', vp: 1 },
  investments: { name: 'Investments', kind: 'item', item: 'coin', vp: 3 },
  sword: { name: 'Sword', kind: 'item', item: 'sword', vp: 2 },
  armorers: { name: 'Armorers', kind: 'persistent', text: 'In battle, discard to ignore all rolled hits you take.' },
  sappers: { name: 'Sappers', kind: 'persistent', text: 'As defender in battle, discard to deal an extra hit.' },
  brutal_tactics: { name: 'Brutal Tactics', kind: 'persistent', text: 'As attacker in battle, may deal an extra hit; the defender scores 1 VP.' },
  royal_claim: { name: 'Royal Claim', kind: 'persistent', text: 'In Birdsong, may discard to score 1 VP per clearing you rule.' },
  stand_and_deliver: { name: 'Stand and Deliver!', kind: 'persistent', text: 'In Birdsong, may take a random card from another player. They score 1 VP.' },
  tax_collector: { name: 'Tax Collector', kind: 'persistent', text: 'Once in Daylight, may remove one of your warriors to draw a card.' },
  command_warren: { name: 'Command Warren', kind: 'persistent', text: 'At the start of Daylight, may initiate a battle.' },
  better_burrow_bank: { name: 'Better Burrow Bank', kind: 'persistent', text: 'At the start of Birdsong, you and another player each draw a card.' },
  cobbler: { name: 'Cobbler', kind: 'persistent', text: 'At the start of Evening, may take a move.' },
  scouting_party: { name: 'Scouting Party', kind: 'persistent', text: 'As attacker, you are not affected by ambush cards.' },
  codebreakers: { name: 'Codebreakers', kind: 'persistent', text: "Once in Daylight, may look at another player's hand." },
  favor_of_the_foxes: { name: 'Favor of the Foxes', kind: 'favor', suit: 'fox', text: 'Remove all enemy pieces in fox clearings.' },
  favor_of_the_rabbits: { name: 'Favor of the Rabbits', kind: 'favor', suit: 'rabbit', text: 'Remove all enemy pieces in rabbit clearings.' },
  favor_of_the_mice: { name: 'Favor of the Mice', kind: 'favor', suit: 'mouse', text: 'Remove all enemy pieces in mouse clearings.' },
};

const F = 'fox', R = 'rabbit', M = 'mouse', B = 'bird', A = 'any';
// [suit, key, cost]
export const DECK_LIST = [
  [B, 'ambush', null], [B, 'ambush', null], [B, 'birdy_bindle', [M]], [B, 'armorers', [F]], [B, 'armorers', [F]],
  [B, 'woodland_runners', [R]], [B, 'arms_trader', [F, F]], [B, 'crossbow', [F]], [B, 'sappers', [M]], [B, 'sappers', [M]],
  [B, 'brutal_tactics', [F, F]], [B, 'brutal_tactics', [F, F]], [B, 'royal_claim', [A, A, A, A]],
  [F, 'ambush', null], [F, 'gently_used_knapsack', [M]], [F, 'root_tea', [M]], [F, 'travel_gear', [R]],
  [F, 'protection_racket', [R, R]], [F, 'foxfolk_steel', [F, F]], [F, 'anvil', [F]], [F, 'stand_and_deliver', [M, M, M]],
  [F, 'stand_and_deliver', [M, M, M]], [F, 'tax_collector', [F, R, M]], [F, 'tax_collector', [F, R, M]],
  [F, 'tax_collector', [F, R, M]], [F, 'favor_of_the_foxes', [F, F, F]],
  [R, 'ambush', null], [R, 'smugglers_trail', [M]], [R, 'root_tea', [M]], [R, 'a_visit_to_friends', [R]],
  [R, 'bake_sale', [R, R]], [R, 'command_warren', [R, R]], [R, 'command_warren', [R, R]], [R, 'better_burrow_bank', [R, R]],
  [R, 'better_burrow_bank', [R, R]], [R, 'cobbler', [R, R]], [R, 'cobbler', [R, R]], [R, 'favor_of_the_rabbits', [R, R, R]],
  [M, 'ambush', null], [M, 'mouse_in_a_sack', [M]], [M, 'root_tea', [M]], [M, 'travel_gear', [R]],
  [M, 'investments', [R, R]], [M, 'sword', [F, F]], [M, 'crossbow', [F]], [M, 'scouting_party', [M, M]],
  [M, 'scouting_party', [M, M]], [M, 'codebreakers', [M]], [M, 'codebreakers', [M]], [M, 'favor_of_the_mice', [M, M, M]],
  // Dominance cards were taken out of the deck (Dec 2026, Matthew's call): little used and wordy. The rules for them remain in engine.js.
];

export const ITEM_SUPPLY = { bag: 2, boot: 2, crossbow: 1, hammer: 1, sword: 2, tea: 2, coin: 2 };
export const ITEM_ICON = { bag: '🎒', boot: '👢', crossbow: '🏹', hammer: '🔨', sword: '🗡️', tea: '🍵', coin: '🪙', torch: '🔥' };

// Game-wide numbers a ruleset can change.
export const RULES = { winVP: 30, domCount: 3 };

// ---- Factions ----
export const FACTIONS = {
  marquise: { name: 'Marquise de Cat', short: 'Cats', color: '#e0782f', ink: '#fff' },
  eyrie: { name: 'Eyrie Dynasties', short: 'Eyrie', color: '#3b6fc4', ink: '#fff' },
  alliance: { name: 'Woodland Alliance', short: 'Alliance', color: '#3fa34d', ink: '#fff' },
  vagabond: { name: 'Vagabond', short: 'Vagabond', color: '#7a7a7a', ink: '#fff' },
  // The campaign's four new factions (Witcher only; named in theme.js).
  guilds: { name: 'Riverfolk', short: 'Riverfolk', color: '#5a2d6e', ink: '#fff' },
  church: { name: 'Lizard Cult', short: 'Cult', color: '#d2541c', ink: '#fff' },
  mahakam: { name: 'Underground Duchy', short: 'Duchy', color: '#5d6670', ink: '#fff' },
  skellige: { name: 'Lords of the Hundreds', short: 'Hundreds', color: '#2f5d86', ink: '#fff' },
  wildhunt: { name: 'The Wild Hunt', short: 'Wild Hunt', color: '#5d86a8', ink: '#fff' },
};

// The campaign's new factions (docs/campaign.md). Stocks are sized for the 44-region map.
// Novigrad Guilds (Riverfolk Company): sellswords, trading houses (4 of each type), coin.
export const GUILDS = { warriors: 20, houses: 4, houseVP: [2, 3, 3, 4], houseCost: 2, dividendCap: 5, protection: 3, walls: 1, prices: { card: 2, passage: 1 } }; // walls: hits more for sellswords defending Novigrad
// Church of the Eternal Fire (Lizard Cult): the Faithful, temples (5 of each type), witch hunters.
export const CHURCH = { warriors: 30, temples: 5, conspiracy: 2, scoreCap: 4, templeVP: [1, 1, 2, 2, 2] }; // a rite scores its temples, up to 4; a new temple scores templeVP; recruiting brings two
// Mahakam (Underground Duchy): the Deep Halls, 4 shafts, 4 forges (more soldiers) and 4 trading halls (more cards).
export const MAHAKAM = { leanCitadelVP: [2, 4, 5, 6], leanMarketVP: [3, 4, 5, 6], leanCrownK: 2, // lean scoring (opts.mahakamLean): bigger tracks and crowns make up for the Banker, Elder and Deep Veins
  warriors: 25, shafts: 4, citadels: 4, markets: 4, citadelVP: [1, 2, 3, 4], marketVP: [2, 2, 3, 3], actions: 2, bankEvery: 1, mineVP: 0, elderVP: 2, // the Banker pays 1 VP per trading hall each Dusk, the Elder 2 VP
  elders: [
    { k: 'foreman', name: 'Foreman', cost: 2, crown: 1, act: 'build', text: 'Build once more each Day.' },
    { k: 'brewmaster', name: 'Brewmaster', cost: 2, crown: 1, act: 'draw', text: 'Draw a card each Day.' },
    { k: 'ranger', name: 'Ranger', cost: 2, crown: 1, act: 'move', text: 'Move once more each Day.' },
    { k: 'captain', name: 'Captain', cost: 3, crown: 2, act: 'battle', text: 'Battle once more each Day.' },
    { k: 'smith', name: 'Smith', cost: 3, crown: 2, act: 'recruit', text: 'Recruit once more each Day.' },
    { k: 'engineer', name: 'Engineer', cost: 3, crown: 2, act: 'dig', text: 'Sink a shaft each Day without a card.' },
    { k: 'banker', name: 'Banker', cost: 4, crown: 3, act: 'bank', text: '1 VP for every trading hall at Dusk.', lean: '1 gold for every trading hall each Dawn.' },
    { k: 'envoy', name: 'Envoy', cost: 4, crown: 3, act: 'rise', text: 'Rise from the Deep Halls once more each Day.' },
    { k: 'elder', name: 'The Elder', cost: 4, crown: 3, act: 'elder', text: '2 VP at Dusk.', lean: 'One more action of any kind each Day.' },
  ] };
// The smaller factions trimmed (Matthew, Dec 2026; opts.minorTrim, new campaigns): smaller armies and
// lower scoring for the Guilds, the Church and Mahakam (read through minor() in engine.js). `army` is a
// further 30% cut to their armies (Matthew, 6 Dec 2026; opts.minorArmy, new campaigns).
export const MINOR = {
  guilds: { warriors: 18, army: 13, divBase: 2, vivaldi: 1 }, // dividends: up to 2 VP plus 1 per trading house each Dawn (was 3, before that 5; Vivaldi Bank +2)
  church: { warriors: 26, army: 18, small: 14 }, // smaller army only (was 30); its bot already wins little
  mahakam: { warriors: 22, army: 15, citadelVP: [1, 3, 4, 5], marketVP: [2, 3, 4, 5] }, // tracks a point lower
};
// Skellige (Lords of the Hundreds): clansmen, the Jarl, 8 longhalls, 6 raiding fires, 6 Raider tokens.
export const SKELLIGE = { warriors: 25, longhalls: 8, fires: 6, raiders: 6, command: 2, tribute: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6], longhallVP: [1, 1, 2, 2, 3, 3, 4, 4], // a new longhall scores like any builder's building
  // tribute: VP by regions held alone (two regions alone pay 1)
  moods: { berserker: 'Berserker: +1 hit when you attack.', feasting: 'Feasting: recruit one more at each longhall.', saga: 'Saga-proud: +1 VP for each enemy building you remove.', wanderlust: 'Wanderlust: one more clan action.' } };

// The Wild Hunt (campaign, js/wildhunt.js, docs/wild-hunt.md): few but deadly riders through Portals.
export const WILDHUNT = { riders: 8, hounds: 6, portals: 5, slaveCap: 5, houndChance: 0.3, actions: 4, winterActions: 6, crewMax: 3, draw: 1, winterDraw: 2, deploy: 2, ciriVP: 3, ciriHold: 2, ciriCool: 2, dread: 1, dreadWinter: 1 };

export const MARQUISE = {
  // Indexed by the number of that building already on the map.
  cost: [0, 1, 2, 3, 3, 4],
  vp: { sawmill: [0, 1, 2, 3, 4, 5], workshop: [0, 2, 2, 3, 4, 5], recruiter: [0, 1, 2, 3, 3, 4] },
  warriors: 25, wood: 8, max: 6, // max of each building; draw a card more at these many recruiters
  drawAt: [3, 5],
  actions: 3, // Daylight actions before spending birds for more
};

export const EYRIE = {
  roostVP: [0, 0, 1, 2, 3, 4, 4, 5], // index = roosts on map
  warriors: 20, roosts: 7, drawAt: [3, 6],
  decreeMax: 2, // cards added to the Decree each Birdsong (at least one)
  maxBirds: 1, // bird cards among them (Witcher: 2, and a second only alongside a suited card)
  leaders: {
    builder: { name: 'Builder', viziers: ['recruit', 'move'], text: 'Crafted items score their full VP.' },
    charismatic: { name: 'Charismatic', viziers: ['recruit', 'battle'], text: 'Recruit places two warriors.' },
    commander: { name: 'Commander', viziers: ['move', 'battle'], text: 'Deal an extra hit as attacker.' },
    despot: { name: 'Despot', viziers: ['move', 'build'], text: '+1 VP when you remove a building or token in battle.' },
  },
  columns: ['recruit', 'move', 'battle', 'build'],
};

export const ALLIANCE = {
  sympCost: [1, 1, 1, 2, 2, 2, 3, 3, 3, 3],
  sympVP: [0, 1, 1, 1, 2, 2, 3, 4, 4, 4],
  warriors: 10, tokens: 10,
};

export const VAGABOND = {
  characters: {
    thief: { name: 'Thief', items: ['boot', 'torch', 'tea', 'sword'], special: 'Steal: take a random card from a player in your clearing.' },
    tinker: { name: 'Tinker', items: ['boot', 'torch', 'bag', 'hammer'], special: 'Day Labor: take a card matching your clearing from the discard pile.' },
    ranger: { name: 'Ranger', items: ['boot', 'torch', 'crossbow', 'sword'], special: 'Hideout: repair 3 items, then end Daylight.' },
  },
  ruinItems: ['bag', 'boot', 'hammer', 'sword'],
  trackItems: ['tea', 'coin', 'bag'],
};

export const QUESTS = [
  ['fox', 'Errand', ['tea', 'boot']], ['fox', 'Fundraising', ['tea', 'coin']], ['fox', 'Give a Speech', ['torch', 'tea']],
  ['fox', 'Logistics Help', ['boot', 'bag']], ['fox', 'Repair a Shed', ['torch', 'hammer']],
  ['mouse', 'Escort', ['boot', 'boot']], ['mouse', 'Expel Bandits', ['sword', 'sword']], ['mouse', 'Fend off a Bear', ['torch', 'crossbow']],
  ['mouse', 'Guard Duty', ['torch', 'sword']], ['mouse', 'Logistics Help', ['boot', 'bag']],
  ['rabbit', 'Errand', ['tea', 'boot']], ['rabbit', 'Expel Bandits', ['sword', 'sword']], ['rabbit', 'Fend off a Bear', ['torch', 'crossbow']],
  ['rabbit', 'Give a Speech', ['torch', 'tea']], ['rabbit', 'Guard Duty', ['torch', 'sword']],
];
