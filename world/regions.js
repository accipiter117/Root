// Campaign regions on the world map: a first draft of the start of a Northern Realms campaign.
// Each region is named after its main place (the hub). The smaller marked places nearest to it,
// within its own kingdom, are its build spots (one to three). Roads join neighbouring hubs; sea lanes
// join the ports along the coast and out to Skellige. Who holds what at the start follows the lore of
// the war (Nilfgaard occupying the south, Redania holding the north and conquered Kaedwen, Novigrad
// free, the islands to Skellige), sized to each faction's playstyle.
//
// owner: the faction ruling the hub at the start (null = unclaimed). troops: soldiers there.
// start: a faction may choose to begin here (the Scoia'tael pick Dol Blathanna or Brokilon at setup
// and place one insurgency token there).
// build: starting buildings by spot ('hub' or the spot's name). tokens: insurgency and the like.

export const FACTION_STYLE = {
  nilfgaard: { name: 'Nilfgaard', fill: '#1b1b1d', ring: '#c9a43a', text: '#f0d77a' },
  redania: { name: 'Redania', fill: '#a3262b', ring: '#e6e0d4', text: '#ffd9d6' },
  scoiatael: { name: "Scoia'tael", fill: '#3f7a32', ring: '#d8c34a', text: '#e2f2c8' },
  witcher: { name: 'The Witcher', fill: '#4e3520', ring: '#c9ccd2', text: '#ece4d8' },
  guilds: { name: 'Novigrad Guilds', fill: '#5a2d6e', ring: '#c9a24a', text: '#ecd8f4' },
  church: { name: 'Church of the Eternal Fire', fill: '#e9e1cf', ring: '#d2541c', text: '#ffe6c8' },
  mahakam: { name: 'Mahakam', fill: '#5d6670', ring: '#b07d3a', text: '#e8dcc8' },
  skellige: { name: 'Skellige', fill: '#2f5d86', ring: '#e3cda3', text: '#d8ecff' },
  none: { name: 'Unclaimed', fill: '#8a8576', ring: '#cfc8b4', text: '#eee8d8' },
};

// Places added for the campaign that aren't in world-data.js (Temple Isle, the Church's seat
// beside Novigrad, is now there).
export const EXTRA_PLACES = [];

export const REGIONS = [
  // Kovir and Hengfors: rich, neutral, out of the war
  { hub: 'Lan Exeter', owner: null },
  { hub: 'Pont Vanis', owner: null },
  { hub: 'Hengfors', owner: null },
  // Redania
  { hub: 'Tretogor', owner: 'redania', troops: 4, build: { hub: 'outpost' } },
  { hub: 'Oxenfurt', owner: 'redania', troops: 1 },
  { hub: 'Rinde', owner: 'redania', troops: 1 },
  { hub: 'Baldhorn', owner: 'redania', troops: 1 },
  { hub: 'Drakenborg', owner: 'redania', troops: 1 },
  // the Free City and its Church
  { hub: 'Novigrad', owner: 'guilds', troops: 3, build: { hub: 'trading house' }, spots: ['Guamez', 'Denesle'] },
  { hub: 'Temple Isle', owner: 'church', troops: 4, build: { hub: 'temple' }, spots: [] },
  // Kaedwen, held by Redania in the north
  { hub: 'Ard Carraigh', owner: 'redania', troops: 2, spots: ['Vattweir'] },
  { hub: 'Daevon', owner: null, spots: ['Leyda'] },
  { hub: 'Ban Ard', owner: null },
  { hub: 'Ban Glean', owner: null },
  { hub: 'Kaer Morhen', owner: null, pawn: 'witcher' },
  { hub: 'Loc Muinne', owner: null },
  { hub: 'Vergen', owner: 'mahakam', troops: 2 },
  // Aedirn and Lyria
  { hub: 'Vengerberg', owner: 'nilfgaard', troops: 2 },
  { hub: 'Aldersberg', owner: 'nilfgaard', troops: 1 },
  { hub: 'Gulet', owner: 'nilfgaard', troops: 1 },
  { hub: 'Eysenlaan', owner: null },
  { hub: 'Lower Posada', owner: null, label: 'Dol Blathanna', start: 'scoiatael' },
  { hub: 'Lyria', owner: null },
  { hub: 'Rivia', owner: null },
  // Temeria under Nilfgaard, Velen in ruins
  { hub: 'Vizima', owner: 'nilfgaard', troops: 4, build: { hub: 'Imperial Palace' } },
  { hub: 'Maribor', owner: 'nilfgaard', troops: 1 },
  { hub: 'Ellander', owner: 'nilfgaard', troops: 1 },
  { hub: 'Gors Velen', owner: 'nilfgaard', troops: 1 },
  { hub: 'Carreras', owner: 'nilfgaard', troops: 1 },
  { hub: 'Mayena', owner: 'nilfgaard', troops: 1 },
  { hub: 'Brugge', owner: 'nilfgaard', troops: 1 },
  { hub: 'Flotsam', owner: null },
  { hub: 'Pontaria', owner: 'nilfgaard', troops: 3 }, // Dec 2026, Matthew: Nilfgaard's army faces Redania's across the Pontar
  { hub: 'Mount Carbon', owner: 'mahakam', troops: 3, label: 'Mahakam', build: { hub: 'forge' } },
  { hub: 'Thanedd', owner: null },
  // the west coast and the south
  { hub: 'Cidaris', owner: null },
  { hub: 'Kerack', owner: null },
  { hub: 'Bremervoord', owner: null }, // Dec 2026, replacing Velen (now a wild)
  { hub: 'Duén Canell', owner: null, label: 'Brokilon', start: 'scoiatael' },
  { hub: 'Nastrog', owner: 'nilfgaard', troops: 1, label: 'Verden' },
  { hub: 'Cintra', owner: 'nilfgaard', troops: 2 },
  // the Isles
  { hub: 'Kaer Trolde', owner: 'skellige', troops: 3, build: { hub: 'longhall' } },
  { hub: 'Kaer Muire', owner: 'skellige', troops: 2 },
  { hub: 'Spikeroog', owner: 'skellige', troops: 1 },
];

// Roads the automatic layout misses (across river mouths and bays, or through the Kovir hills).
// Roads the layout makes that we don't want: capital straight to capital across the middle of the map,
// Carreras into Mahakam (the mountains are entered from Maribor, Eysenlaan and Rivia), Oxenfurt to
// Novigrad and Temple Isle (Matthew's call: they needn't touch) and Eysenlaan to Ellander over the
// Mahakam range. Without the last two cuts the map can't be split into villages, towns and cities
// with no two neighbours alike while Oxenfurt, Vengerberg, Brokilon and Dol Blathanna are cities.
export const ROADS_CUT = [['Lan Exeter', 'Pont Vanis'], ['Tretogor', 'Vizima'], ['Carreras', 'Mount Carbon'], ['Novigrad', 'Oxenfurt'], ['Temple Isle', 'Oxenfurt'], ['Eysenlaan', 'Ellander'],
  // Dec 2026, with Gors Velen moved inland: it keeps Vizima, Temple Isle, Thanedd, Kerack and Brokilon, not a hub of eight
  ['Gors Velen', 'Pontaria'], ['Gors Velen', 'Maribor'], ['Gors Velen', 'Novigrad'], ['Temple Isle', 'Kerack']];
// Roads that bend round something on the way (art pixels, in order from the first hub to the second).
// Hengfors to Daevon runs north round the mountains through the green pass by the white tower.
export const ROAD_VIA = { 'Hengfors|Daevon': [[833, 121], [924, 115], [973, 136], [1012, 183], [1071, 201]],
  // Vizima south-west to Gors Velen on its new inland site, as Matthew drew it (Dec 2026)
  'Vizima|Gors Velen': [[770, 586], [749, 610], [724, 634], [703, 645], [685, 647]] };
// Roads added after the wilds were settled (Dec 2026: Tretogor and Vizima joined up with their own
// lands, never with each other). campaign/build.js leaves them out of the wilds, so the wilds and lairs
// in saved games stay put. Tretogor to Oxenfurt joins two cities, the one break in the no-neighbours-alike rule.
export const ROADS_LATE = [['Tretogor', 'Oxenfurt'], ['Pontaria', 'Novigrad'], ['Vizima', 'Brugge'], ['Vizima', 'Gors Velen']]; // Vizima to Gors Velen was tried on the first map and dropped (Nilfgaard's bot 14% to 5%); back on the second map, with Gors Velen moved inland
export const ROADS_EXTRA = [['Novigrad', 'Temple Isle'], ['Temple Isle', 'Pontaria'], ['Lan Exeter', 'Hengfors'], ['Cintra', 'Nastrog'], ['Cintra', 'Brugge'], ['Hengfors', 'Daevon'], ['Bremervoord', 'Cidaris'], ...ROADS_LATE];

// Sea lanes: coastal hubs in order down the coast, and out to the Isles. Moving along a lane is fast
// (several steps in one move), but Skellige can stop any ship: pay them a card, or they attack.
export const SEA_LANES = [
  ['Lan Exeter', 'Pont Vanis'], ['Pont Vanis', 'Novigrad'], ['Novigrad', 'Cidaris'], ['Novigrad', 'Gors Velen'],
  ['Gors Velen', 'Thanedd'], ['Cidaris', 'Kerack'], ['Kerack', 'Cintra'],
  ['Kaer Trolde', 'Kaer Muire'], ['Kaer Trolde', 'Spikeroog'], ['Kaer Muire', 'Spikeroog'],
  ['Kaer Trolde', 'Cidaris'], ['Kaer Trolde', 'Pont Vanis'], ['Pont Vanis', 'Baldhorn'], ['Kaer Muire', 'Kerack'], ['Kaer Muire', 'Cintra'],
];

// Work out each region's place, build spots and roads from the map's marked places.
// isSea(x, y) and kingdomAt(x, y) come from the painter.
export function buildRegions(places, isSea, kingdomAt) {
  const all = [...places, ...EXTRA_PLACES];
  const byName = new Map(all.map((p) => [p.n, p]));
  const regs = REGIONS.map((r, i) => { const p = byName.get(r.hub); if (!p) throw new Error('no place ' + r.hub); return { ...r, i, x: p.x, y: p.y, k: p.k, name: r.label || r.hub, kingdom: kingdomAt(p.x, p.y), spots: [], roads: [], lanes: [] }; });
  const hubNames = new Set(REGIONS.map((r) => r.hub));
  const seaShare = (a, b) => { let n = 0; let s = 0; const d = Math.hypot(b.x - a.x, b.y - a.y); for (let t = 0; t <= 1; t += 3 / d) { n++; if (isSea(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) s++; } return s / n; };
  const coastal = (p) => { for (let a = 0; a < 6.28; a += 0.3) for (let r = 4; r <= 22; r += 3) if (isSea(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r)) return true; return false; };
  // build spots: each smaller place goes to the nearest hub of its own kingdom, close enough, by land
  const cand = [];
  for (const p of all) {
    if (hubNames.has(p.n) || p.k === 'landmark') continue;
    let best = null; let bd = 75;
    for (const r of regs) { const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd && (r.kingdom === kingdomAt(p.x, p.y) || d < 30) && seaShare(r, p) < 0.2) { bd = d; best = r; } }
    if (best) cand.push({ p, r: best, d: bd });
  }
  cand.sort((a, b) => a.d - b.d);
  const fixed = new Set(regs.filter((r) => r.spots && Array.isArray(REGIONS[r.i].spots)).flatMap((r) => REGIONS[r.i].spots));
  for (const r of regs) r.spots = Array.isArray(REGIONS[r.i].spots) ? REGIONS[r.i].spots.map((n) => { const p = byName.get(n); return { n, x: p.x, y: p.y, k: p.k }; }) : [];
  for (const c of cand) if (!fixed.has(c.p.n) && !Array.isArray(REGIONS[c.r.i].spots) && c.r.spots.length < 3) c.r.spots.push({ n: c.p.n, x: c.p.x, y: c.p.y, k: c.p.k });
  for (const r of regs) { r.coastal = coastal(r); r.slots = Math.max(1, r.spots.length); r.suit = SUITS[r.hub]; }
  // roads: a Gabriel graph of the hubs (two hubs join when no third hub sits inside the circle on
  // their line), kept only where the way is mostly over land and not too long
  const land = regs.filter((r) => r.kingdom !== 'Skellige' && r.hub !== 'Thanedd');
  for (let a = 0; a < land.length; a++) for (let b = a + 1; b < land.length; b++) {
    const A = land[a]; const B = land[b]; const d = Math.hypot(A.x - B.x, A.y - B.y); if (d > 230) continue;
    const mx = (A.x + B.x) / 2; const my = (A.y + B.y) / 2;
    if (land.some((C) => C !== A && C !== B && Math.hypot(C.x - mx, C.y - my) < d / 2 * 0.98)) continue;
    if (seaShare(A, B) > 0.12) continue;
    A.roads.push(B.i); B.roads.push(A.i);
  }
  const idx = new Map(regs.map((r) => [r.hub, r]));
  for (const [a, b] of ROADS_CUT) { const A = idx.get(a); const B = idx.get(b); if (A && B) { A.roads = A.roads.filter((i) => i !== B.i); B.roads = B.roads.filter((i) => i !== A.i); } }
  for (const [a, b] of ROADS_EXTRA) { const A = idx.get(a); const B = idx.get(b); if (A && B && !A.roads.includes(B.i)) { A.roads.push(B.i); B.roads.push(A.i); } }
  for (const [a, b] of SEA_LANES) { const A = idx.get(a); const B = idx.get(b); if (A && B) { A.lanes.push(B.i); B.lanes.push(A.i); } }
  return regs;
}

// The type of each region (the card suit it counts as). No two regions joined by a road or a sea lane
// share a type, as on Root's boards; within that, big places lean to City and small ones to Village,
// with about a third of the map each (15 villages, 15 towns, 14 cities). Worked out by an exhaustive
// search with Novigrad, Vizima, Tretogor, Oxenfurt, Vengerberg, Brokilon and Dol Blathanna fixed as
// cities (Matthew's picks); edit freely, then check with suitClashes().
export const SUITS = {
  'Lan Exeter': 'city',
  'Pont Vanis': 'town',
  'Hengfors': 'town',
  'Tretogor': 'city',
  'Oxenfurt': 'city',
  'Rinde': 'town',
  'Baldhorn': 'village',
  'Drakenborg': 'village',
  'Novigrad': 'city',
  'Temple Isle': 'village',
  'Ard Carraigh': 'town',
  'Daevon': 'village',
  'Ban Ard': 'city',
  'Ban Glean': 'town',
  'Kaer Morhen': 'village',
  'Loc Muinne': 'village',
  'Vergen': 'city',
  'Vengerberg': 'city',
  'Aldersberg': 'village',
  'Gulet': 'village',
  'Eysenlaan': 'village',
  'Lower Posada': 'city',
  'Lyria': 'town',
  'Rivia': 'city',
  'Vizima': 'city',
  'Maribor': 'village',
  'Ellander': 'village',
  'Gors Velen': 'town',
  'Carreras': 'town',
  'Mayena': 'city',
  'Brugge': 'town',
  'Flotsam': 'town',
  'Pontaria': 'town',
  'Mount Carbon': 'town',
  'Thanedd': 'village',
  'Cidaris': 'town',
  'Kerack': 'village',
  'Bremervoord': 'city',
  'Duén Canell': 'city',
  'Nastrog': 'town',
  'Cintra': 'city',
  'Kaer Trolde': 'city',
  'Kaer Muire': 'town',
  'Spikeroog': 'village',
};
// Pairs of neighbouring regions that share a type (should be none).
export function suitClashes(regs) {
  const out = [];
  for (const r of regs) for (const o of [...r.roads, ...r.lanes]) if (o > r.i && SUITS[r.hub] === SUITS[regs[o].hub]) out.push([r.name, regs[o].name]);
  return out;
}
