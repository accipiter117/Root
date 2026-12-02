// Witcher map, first build: Temeria and the north on the Autumn map's 12-clearing layout,
// so paths, corners, forests, ruins and building slots all stay exactly as in Root.
// Only names, suits, the river's route and the scenery change.
//
// Suits: internally the engine keeps fox / rabbit / mouse / bird. The Witcher ruleset shows them as:
export const SUIT_NAMES = { fox: 'Town', rabbit: 'Village', mouse: 'City', bird: 'Monsters' };

// One entry per Autumn clearing id (positions come from data.js). Four of each suit.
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
  { id: 9, name: 'Rinde', region: 'Redania', suit: 'rabbit' },
  { id: 10, name: 'Oxenfurt', region: 'Redania', suit: 'mouse' }, // the Pontar runs through it
  { id: 11, name: 'Gors Velen', region: 'Temeria', suit: 'fox' },
];

// The Pontar. It comes in from the east, splits around Oxenfurt (an island city), runs west, and
// splits again round Novigrad at its mouth (the city's heart on an island in the delta, as in the lore,
// where Novigrad sits on the north shore with its Temple Isle) before both channels reach the sea.
// Main line, east to the delta, in map units:
export const PONTAR = [[5900, 1480], [5187, 1721], 'OXENFURT', [2084, 1872], [1260, 1990]];
export const ISLANDS = { 10: 600, 8: 610 }; // clearing id: channel radius around it (map units)

// Scenery zones, in map units.
export const SEA = [{ x: -330, y: 1800, rx: 430, ry: 1000 }]; // the Great Sea, west of Novigrad
export const LAKES = [
  { name: 'Lake Vizima', x: 4250, y: 4270, rx: 560, ry: 250 },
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
