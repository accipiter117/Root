// Writes campaign/map-data-v2.js (the current campaign map; campaign/map-data.js picks it or the old v1) from the world map (campaign/build.js), so the game loads a small data
// file instead of the world map's painter. Run after changing world/regions.js or world/world-data.js:
//   node tools/campaign-map.mjs
import { writeFileSync } from 'node:fs';
import * as B from '../campaign/build.js';
import { mtnDist, isSea } from '../world/paint.js';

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
// Each wild's ground, for its lair: mountain near a range, wet with water near its middle, else forest.
// Velen is always a bog with a lair in it.
const artOf = (f) => [f.x / B.K + B.ORIGIN.x, f.y / B.K + B.ORIGIN.y];
const wetNear = (x, y) => { for (let r = 6; r <= 38; r += 4) for (let a = 0; a < 16; a++) if (isSea(x + r * Math.cos(a * Math.PI / 8), y + r * Math.sin(a * Math.PI / 8))) return true; return false; };
const HAB = B.CFORESTS.map((f) => { const [x, y] = artOf(f); return f.id === B.NAMED_WILD_IDS.Velen ? 'wet' : mtnDist(x, y) < 50 ? 'mountain' : wetNear(x, y) ? 'wet' : 'forest'; });
const KEEP = [B.NAMED_WILD_IDS.Velen].filter((i) => i >= 0);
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
export const CFOREST_HAB = ${JSON.stringify(HAB)};
export const CLAIR_KEEP = ${JSON.stringify(KEEP)};
`;
writeFileSync(new URL('../campaign/map-data-v2.js', import.meta.url), out);
console.log('campaign/map-data-v2.js:', B.CPLACES.length, 'settlements,', B.CPATHS.length, 'paths,', B.CFORESTS.length, 'wilds,', WATER.length, 'by water');
