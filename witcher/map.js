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

// The Pontar, west to east, in map units: out to sea below Novigrad, between Novigrad and
// Gors Velen, between Rinde and Gors Velen, through Oxenfurt, then between Kaer Morhen and Ellander.
export const PONTAR = [[-80, 2330], [1130, 2120], [2084, 1872], [3658, 2175], [5187, 1721], [5900, 1480]];

// Scenery zones, in map units.
export const SEA = [{ x: -260, y: 2420, rx: 520, ry: 560 }]; // the coast below Novigrad
export const MOUNTAINS = [
  { name: 'Blue Mountains', x1: 3900, y1: -200, x2: 5900, y2: 420 },
  { name: 'Blue Mountains', x1: 5520, y1: 200, x2: 5900, y2: 1350 },
  { name: 'Mahakam', x1: 5400, y1: 2850, x2: 5900, y2: 4500 },
  { name: 'Kestrel Mountains', x1: 3820, y1: 420, x2: 4500, y2: 900 },
];
export const BOGS = [
  { name: 'Velen', x: 1150, y: 3050, r: 620 },
  { name: 'Velen', x: 1300, y: 3850, r: 420 },
  { name: 'Velen', x: 300, y: 2950, r: 300 },
  { name: 'Temerian marsh', x: 2700, y: 3900, r: 320 },
];
