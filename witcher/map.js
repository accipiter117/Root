// The Witcher map: the Northern Realms at war, 20 settlements. Redania holds the north-west and
// has taken Kaedwen in the north-east; Nilfgaard occupies Temeria and Aedirn south of the Pontar,
// with the Mahakam mountains between them. The engine still calls settlements "clearings".
// theme.js copies these into the shared map tables (data.js) when the Witcher ruleset is chosen;
// everything here, and the scenery in terrain.js, uses these tables directly.
//
// Suits: internally the engine keeps fox / rabbit / mouse / bird. The Witcher ruleset shows them as:
export const SUIT_NAMES = { fox: 'Town', rabbit: 'Village', mouse: 'City', bird: 'Monsters' };

// Ids 0 to 3 are the corners (opposite pairs 0-2 and 1-3), as Root expects for the Monsters
// dominance card. Slots include any ruins. Six cities, seven towns, seven villages.
const R = (id, name, region, suit, x, y, slots, ruins = 0, extra = {}) => ({ id, name, region, suit, x, y, slots, ruins, ...extra });
export const PLACES = [
  R(0, 'Tretogor', 'Redania', 'mouse', 560, 560, 2, 0, { corner: true, opposite: 2 }), // Redania's capital (Redania's start)
  R(1, 'Kaer Morhen', 'Kaedwen', 'rabbit', 5250, 540, 1, 0, { corner: true, opposite: 3 }), // the witchers' keep, Blue Mountains
  R(2, 'Vengerberg', 'Aedirn', 'mouse', 5250, 4050, 2, 0, { corner: true, opposite: 0 }), // Aedirn's capital
  R(3, "Crow's Perch", 'Velen', 'rabbit', 560, 3880, 1, 0, { corner: true, opposite: 1 }), // in the Velen bogs
  R(4, 'Rinde', 'Redania', 'fox', 1650, 560, 2),
  R(5, 'Ban Ard', 'Kaedwen', 'fox', 2780, 520, 2),
  R(6, 'Ard Carraigh', 'Kaedwen', 'mouse', 3900, 540, 3), // Kaedwen's capital
  R(7, 'Daevon', 'Kaedwen', 'rabbit', 4500, 1400, 2, 1, { avoid: [Math.PI / 2, 0.5] }), // keep its buildings out of the Pontar
  R(8, 'Novigrad', 'Redania', 'mouse', 560, 1720, 3), // the free city, an island at the Pontar's mouth
  R(9, 'Oxenfurt', 'Redania', 'mouse', 1800, 1640, 2), // the university, an island in the Pontar
  R(10, 'La Valette', 'Temeria', 'rabbit', 3150, 1960, 2), // a baron's estate on the Pontar's south bank
  R(11, 'Vergen', 'Aedirn', 'fox', 5300, 2050, 2, 1), // the fortress of Upper Aedirn
  R(12, 'Gors Velen', 'Temeria', 'fox', 1050, 2780, 2, 1),
  R(13, 'Ellander', 'Temeria', 'fox', 2150, 2700, 2),
  R(14, 'Vizima', 'Temeria', 'mouse', 3200, 3050, 3, 0, { opposite: 0 }), // Temeria's capital, now Nilfgaard's Imperial Palace
  R(15, 'Aldersberg', 'Aedirn', 'fox', 4300, 2850, 2, 1), // an old battlefield
  R(16, 'White Orchard', 'Temeria', 'rabbit', 1700, 3900, 2, 1),
  R(17, 'Maribor', 'Temeria', 'fox', 2700, 3950, 2),
  R(18, 'Hagge', 'Aedirn', 'rabbit', 4150, 3880, 2),
  R(19, 'Dol Blathanna', 'Aedirn', 'rabbit', 5300, 3050, 2, 1), // the elves' Valley of Flowers
];
export const WCLEARINGS = PLACES;
export const WPATHS = [[7, 11], [11, 19], [2, 19], [16, 17], [15, 19], [14, 17], [15, 18], [0, 4], [4, 9], [10, 14], [12, 13], [13, 14], [2, 18], [14, 15], [5, 6], [4, 5], [6, 7], [3, 16], [0, 8], [8, 12], [3, 12], [1, 7], [8, 9], [10, 13], [11, 15], [13, 16], [1, 6], [9, 10], [18, 19], [7, 10], [17, 18], [5, 10],
  [0, 9], [14, 16]]; // Dec 2026: Tretogor to Oxenfurt and Vizima to White Orchard (the wilds below are as before)
// Forests: the spaces between roads (for the Witcher's travels), with the settlements round each.
export const WFORESTS = [
  [4090, 2282, [7, 10, 11, 14, 15]], [4967, 2650, [11, 15, 19]], [4900, 3660, [2, 18, 19]], [2438, 3400, [13, 14, 16, 17]],
  [4583, 3260, [15, 18, 19]], [3588, 3433, [14, 15, 17, 18]], [1143, 1120, [0, 4, 8, 9]], [2345, 1170, [4, 5, 9, 10]],
  [2833, 2570, [10, 13, 14]], [1365, 3315, [3, 12, 13, 16]], [1742, 2160, [8, 9, 10, 12, 13]], [3583, 1130, [5, 6, 7, 10]], [4550, 860, [1, 6, 7]],
].map(([x, y, clearings], id) => ({ id, x, y, clearings }));
export const FOREST_NAMES = ['Pontar Valley', 'Aedirnian Woods', 'Dol Angra Marches', 'Temerian Woods', 'Valley of Flowers', 'Mahakam', 'Tretogor Woods', 'Oxenfurt Forest', 'Mayena Woods', 'Velen Marshes', "No Man's Land", 'Kaedweni Wilds', 'Blue Mountains'];

// Who holds what at the start. Nilfgaard garrisons everything south of the Pontar; Redania
// holds Rinde, Oxenfurt and Kaedwen's capital (Novigrad stays a free city, and Kaer Morhen belongs to the witchers).
export const PALACE = 14;
export const NILF_START = PLACES.filter((p) => ['Temeria', 'Velen', 'Aedirn'].includes(p.region)).map((p) => p.id);
export const REDANIA_GARRISON = [4, 6, 9]; // Rinde, Ard Carraigh, Oxenfurt

// The Pontar, east to west in map units. It comes in from beyond the east edge between Daevon
// and Vergen, runs past La Valette's northern edge, splits round Oxenfurt (a thin channel to the
// north, the wide main channel to the south), then splits again round Novigrad at its mouth.
export const PONTAR = [[5800, 1790], [4950, 1760], [3950, 1720], [3150, 1610], 'OXENFURT', [1180, 1700]];
export const PONTAR_EAST = 1800; // where it enters past the board's east edge (y)
export const ISLANDS = { 9: 300, 8: 300 }; // clearing id: channel radius around it (map units)

// How much of each clearing the settlement itself covers (art pixels at 8 map units each).
// Villages are smallest, cities largest; outside this the countryside runs right in.
export const CORE = { rabbit: 19, fox: 22, mouse: 26 };
export const coreOf = (id) => (PLACES[id].name === 'Kaer Morhen' ? 21 : CORE[PLACES[id].suit]);

// Every clearing's suit badge sits at the same angle: due west of the settlement.
export const BADGE_ANGLE = Math.PI;
/** The radius (map units) of the arc each clearing's name curves along, over the top. */
export function nameRadius(id) {
  const c = WCLEARINGS[id];
  const Rr = ISLANDS[id] ? ISLANDS[id] + 40 : coreOf(id) * 8;
  return Math.max(260, Math.min(Rr + 120, c.y - 150));
}
/** How much of that arc (radians) the name takes up, roughly: about 72 map units a letter. */
export const nameSpan = (id) => Math.min(Math.PI * 0.95, (PLACES[id].name.length * 72) / (nameRadius(id) + 50));

/** Where faction buildings go: round each settlement's outskirts, away from the roads.
 * Returns map-unit centres, one per building slot. Island cities put them across the water. */
export function slotSpots(id) {
  const c = WCLEARINGS[id];
  const roads = WPATHS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map((o) => Math.atan2(WCLEARINGS[o].y - c.y, WCLEARINGS[o].x - c.x));
  const gap = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const r = ISLANDS[id] ? ISLANDS[id] + 140 : coreOf(id) * 8 + 120;
  // keep the name's arc over the top and the suit badge on the left clear
  const half = nameSpan(id) / 2 + 0.3;
  const blocked = (a) => gap(a, -Math.PI / 2) < half || gap(a, BADGE_ANGLE) < 0.55 || (c.avoid && gap(a, c.avoid[0]) < c.avoid[1]);
  const out = [];
  // if the name and badge leave too little room, squeeze closer to the roads, then give up on them
  for (const [strict, rg, sg] of [[true, 0.42, 0.75], [true, 0.3, 0.62], [false, 0.42, 0.75]]) {
    for (let k = 0; k < 36 && out.length < c.slots; k++) {
      // islands put theirs on the north bank (Oxenfurt and Novigrad are Redanian); others start low on the clearing
      const start = ISLANDS[id] ? -Math.PI / 2 : Math.PI * 0.5 + 0.6;
      const a = start + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 18);
      if (roads.some((v) => gap(a, v) < rg) || out.some((o) => gap(a, o.a) < sg) || (strict && blocked(a))) continue;
      const x = c.x + Math.cos(a) * r; const y = c.y + Math.sin(a) * r * 0.92;
      if (x < 330 || y < 200 || x > 5800 - 200 || y > 4400 - 200) continue; // not off the map or out to sea
      out.push({ a, x, y });
    }
  }
  return out;
}

// Scenery zones, in map units.
// The Great Sea along the west edge round Novigrad: the coast (map units from the left edge)
// at a few heights, joined smoothly and roughened in terrain.js.
export const COAST = [[900, -200], [1250, 40], [1500, 140], [1800, 190], [2150, 150], [2500, 90], [2800, -40], [3200, -200]];
export const LAKES = [
  { name: 'Lake Vizima', x: 3500, y: 3420, rx: 290, ry: 170 },
  { name: 'Lake Vizima', x: 3260, y: 3530, rx: 200, ry: 110 },
  { name: 'pond', x: 2380, y: 1150, rx: 130, ry: 80 },
  { name: 'pond', x: 1150, y: 1150, rx: 120, ry: 80 },
  { name: 'pond', x: 4900, y: 2650, rx: 130, ry: 85 },
  { name: 'pond', x: 1400, y: 3330, rx: 110, ry: 70 },
  { name: 'pond', x: 3600, y: 1150, rx: 120, ry: 75 },
];
export const MOUNTAINS = [
  { name: 'Blue Mountains', x1: 4500, y1: -200, x2: 5900, y2: 300 },
  { name: 'Blue Mountains', x1: 5560, y1: 250, x2: 5900, y2: 1350 },
  { name: 'Mahakam', x1: 3720, y1: 2400, x2: 4000, y2: 4500 },
  { name: 'Mahakam', x1: 3500, y1: 3700, x2: 3900, y2: 4500 },
  { name: 'Kestrel Mountains', x1: 3300, y1: 820, x2: 3800, y2: 1150 },
];
// Odd hills and crags poking out of the forests (map units).
export const HILLS = [[2345, 1350, 3], [1365, 3050, 2], [4583, 3300, 2], [2438, 3350, 3], [4090, 2150, 3], [1742, 2300, 2], [4550, 960, 2]];
// Bogs. The Velen ones near Crow's Perch, and Aldersberg's, are old battlefields: banners, bones and broken arms.
export const BOGS = [
  { name: 'Velen', x: 1100, y: 3360, r: 420, battle: true },
  { name: 'Velen', x: 300, y: 3200, r: 300, battle: true },
  { name: 'Aldersberg', x: 4700, y: 2420, r: 280, battle: true },
  { name: 'marsh', x: 2200, y: 4250, r: 300 },
  { name: 'marsh', x: 2800, y: 2560, r: 240 },
  { name: 'marsh', x: 1700, y: 1150, r: 220 },
  { name: 'marsh', x: 4950, y: 3650, r: 220 },
];
// Snow lies over the far north (map units of y below which the ground whitens).
export const SNOWLINE = 640;
