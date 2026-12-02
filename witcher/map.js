import { CLEARINGS, PATHS } from '../js/data.js';

// Witcher map, first build: Temeria and the north on the Autumn map's 12-clearing layout,
// so paths, corners, forests, ruins and building slots all stay exactly as in Root.
// Only names, suits, the river's route and the scenery change.
//
// Suits: internally the engine keeps fox / rabbit / mouse / bird. The Witcher ruleset shows them as:
export const SUIT_NAMES = { fox: 'Town', rabbit: 'Village', mouse: 'City', bird: 'Monsters' };

// One entry per Autumn clearing id (positions come from data.js unless moved below). Four of each suit.
export const PLACES = [
  { id: 0, name: 'Tretogor', region: 'Redania', suit: 'mouse' }, // NW corner, Redania's capital (Eyrie start)
  { id: 1, name: 'Kaer Morhen', region: 'Kaedwen', suit: 'rabbit' }, // NE corner, in the Blue Mountains
  { id: 2, name: 'Vizima', region: 'Temeria', suit: 'mouse' }, // SE corner, Nilfgaard's Keep
  { id: 3, name: "Crow's Perch", region: 'Velen', suit: 'rabbit' }, // SW corner, in the bogs
  { id: 4, name: 'Ard Carraigh', region: 'Kaedwen', suit: 'fox' },
  { id: 5, name: 'Ellander', region: 'Temeria', suit: 'fox' },
  { id: 6, name: 'Maribor', region: 'Temeria', suit: 'fox' },
  { id: 7, name: 'White Orchard', region: 'Temeria', suit: 'rabbit' },
  { id: 8, name: 'Novigrad', region: 'Redania', suit: 'mouse' }, // on the coast at the Pontar's mouth
  { id: 9, name: 'Oxenfurt', region: 'Redania', suit: 'mouse' }, // an island in the Pontar, moved south (see MOVED)
  { id: 10, name: 'La Valette', region: 'Temeria', suit: 'rabbit' }, // a baron's castle and estate on the Pontar's south bank
  { id: 11, name: 'Gors Velen', region: 'Temeria', suit: 'fox' },
];

// Clearings moved on the Witcher map only (base Root keeps the Autumn layout). Oxenfurt sits in the
// Pontar between its Redanian neighbours (Tretogor, Kaer Morhen) and Temeria across the water.
export const MOVED = { 9: [2230, 1640] };
export const WCLEARINGS = CLEARINGS.map((c) => (MOVED[c.id] ? { ...c, x: MOVED[c.id][0], y: MOVED[c.id][1] } : c));

// The Pontar. It comes in from the east between Kaer Morhen and Ellander, runs past La Valette's
// northern edge, splits round Oxenfurt (a thin channel to the north, the wide main channel to the
// south, which is the real border with Temeria), then splits again round Novigrad at its mouth.
// East to west in map units; 'OXENFURT' marks where the island sits.
export const PONTAR = [[5900, 1480], [5187, 1721], [3658, 1800], 'OXENFURT', [1260, 1990]];
export const ISLANDS = { 9: 330, 8: 330 }; // clearing id: channel radius around it (map units)

// How much of each clearing the settlement itself covers (art pixels at 8 map units each).
// Villages are smallest, cities largest; outside this the countryside runs right in.
export const CORE = { rabbit: 22, fox: 26, mouse: 31 };
export const coreOf = (id) => (PLACES[id].name === 'Kaer Morhen' ? 24 : CORE[PLACES[id].suit]);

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
  const roads = PATHS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map((o) => Math.atan2(WCLEARINGS[o].y - c.y, WCLEARINGS[o].x - c.x));
  const gap = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const r = ISLANDS[id] ? ISLANDS[id] + 140 : coreOf(id) * 8 + 120;
  // keep the name's arc over the top and the suit badge on the left clear
  const half = nameSpan(id) / 2 + 0.3;
  const blocked = (a) => gap(a, -Math.PI / 2) < half || gap(a, BADGE_ANGLE) < 0.55;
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
  { name: 'Lake Vizima', x: 4180, y: 4250, rx: 470, ry: 220 },
  { name: 'Lake Vizima', x: 4560, y: 4330, rx: 300, ry: 160 },
  { name: 'Lake Vizima', x: 3850, y: 4330, rx: 260, ry: 150 },
  { name: 'pond', x: 2860, y: 1480, rx: 150, ry: 90 },
  { name: 'pond', x: 1250, y: 1300, rx: 120, ry: 80 },
  { name: 'pond', x: 4500, y: 3150, rx: 140, ry: 90 },
  { name: 'pond', x: 2300, y: 3250, rx: 110, ry: 70 },
];
export const MOUNTAINS = [
  { name: 'Blue Mountains', x1: 3900, y1: -200, x2: 5900, y2: 420 },
  { name: 'Blue Mountains', x1: 5520, y1: 200, x2: 5900, y2: 1350 },
  { name: 'Mahakam', x1: 5450, y1: 2900, x2: 5900, y2: 4500 },
  { name: 'Kestrel Mountains', x1: 3820, y1: 420, x2: 4500, y2: 900 },
];
// Odd hills and crags poking out of the forests (map units).
export const HILLS = [[2736, 960, 3], [1454, 1600, 2], [3304, 2880, 3], [4700, 2860, 2], [1933, 3330, 2], [900, 2560, 2]];
// Bogs. The Velen ones near Crow's Perch are an old battlefield: banners, bones and broken arms.
export const BOGS = [
  { name: 'Velen', x: 1150, y: 3050, r: 640, battle: true },
  { name: 'Velen', x: 1350, y: 3900, r: 440, battle: true },
  { name: 'Velen', x: 300, y: 2980, r: 320, battle: true },
  { name: 'marsh', x: 2700, y: 3950, r: 340 },
  { name: 'marsh', x: 2500, y: 2850, r: 300 },
  { name: 'marsh', x: 4250, y: 2650, r: 280 },
  { name: 'marsh', x: 1750, y: 1050, r: 240 },
  { name: 'marsh', x: 3550, y: 1250, r: 230 },
];
// Snow lies over the far north (map units of y below which the ground whitens).
export const SNOWLINE = 640;
