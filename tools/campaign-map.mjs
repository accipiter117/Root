// Writes campaign/map-data.js from the world map (campaign/build.js), so the game loads a small data
// file instead of the world map's painter. Run after changing world/regions.js or world/world-data.js:
//   node tools/campaign-map.mjs
import { writeFileSync } from 'node:fs';
import * as B from '../campaign/build.js';
import { mtnDist } from '../world/paint.js';

const START = {
  palace: B.START.palace, roost: B.START.roost, witcher: B.START.witcher, scoiatael: B.START.scoiatael,
  garrison: { marquise: B.START.garrison('marquise'), eyrie: B.START.garrison('eyrie'), guilds: B.START.garrison('guilds'), church: B.START.garrison('church'), mahakam: B.START.garrison('mahakam'), skellige: B.START.garrison('skellige') },
  build: Object.fromEntries(B.REGS.filter((r) => r.build).map((r) => [r.i, r.build])),
  // Regions in or by the mountains and hills, where Mahakam may sink a shaft.
  hills: B.REGS.filter((r) => mtnDist(r.x, r.y) < 45).map((r) => r.i),
  owner: Object.fromEntries(B.REGS.filter((r) => r.owner).map((r) => [r.i, r.owner])),
};
// Settlements on rivers or the coast, where drowners and water hags come from.
const RIVER = ['Oxenfurt', 'Pontaria', 'Daevon', 'Flotsam', 'Novigrad', 'Temple Isle'];
const WATER = B.CPLACES.filter((c) => c.coastal || RIVER.includes(c.hub)).map((c) => c.id);
const out = `// Made by tools/campaign-map.mjs from the world map (campaign/build.js). Do not edit by hand.
export const K = ${B.K}; export const ORIGIN = ${JSON.stringify(B.ORIGIN)};
export const CMAP_W = ${B.CMAP_W}; export const CMAP_H = ${B.CMAP_H};
export const CPAD = ${JSON.stringify(B.CPAD)};
export const CPLACES = ${JSON.stringify(B.CPLACES)};
export const CPATHS = ${JSON.stringify(B.CPATHS)};
export const SEA_PATHS = ${JSON.stringify(B.SEA_PATHS)};
export const RIVER_PATHS = ${JSON.stringify(B.RIVER_PATHS)};
export const CFORESTS = ${JSON.stringify(B.CFORESTS)};
export const CFOREST_NAMES = ${JSON.stringify(B.CFOREST_NAMES)};
export const CSTART = ${JSON.stringify(START)};
export const CWATER = ${JSON.stringify(WATER)};
export const CROAD_VIA = ${JSON.stringify(B.CROAD_VIA)};
`;
writeFileSync(new URL('../campaign/map-data.js', import.meta.url), out);
console.log('campaign/map-data.js:', B.CPLACES.length, 'settlements,', B.CPATHS.length, 'paths,', B.CFORESTS.length, 'wilds,', WATER.length, 'by water');
