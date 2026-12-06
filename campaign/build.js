// The campaign map: the 44 regions of the world map (world/regions.js) as the engine's settlements.
// Each region's hub is a settlement; roads and sea lanes are its paths. Positions are the world
// map's art pixels times 8 map units (the same art scale as the Northern Realms map), measured from
// ORIGIN, so the board is the part of the Continent the regions cover and the rest is scenery.
//
// tools/campaign-map.mjs writes these tables to campaign/map-data.js, which theme.js copies into the
// shared ones for a campaign. Built from the world map's own data, so it runs in Node too.

import { isSea, regionAt, W as ART_W, H as ART_H } from '../world/paint.js';
import { PLACES as WORLD_PLACES } from '../world/world-data.js';
import { buildRegions, ROAD_VIA } from '../world/regions.js';

export const K = 8; // map units per art pixel
export const ORIGIN = { x: 206, y: 71 }; // the board's top left on the world map, in art pixels
export const CMAP_W = 9504; export const CMAP_H = 7128; // (1188 x 891 art pixels)
// The scenery past the board's edges, in art pixels: the rest of the world map.
export const CPAD = { l: ORIGIN.x, t: ORIGIN.y, r: ART_W - ORIGIN.x - CMAP_W / K, b: ART_H - ORIGIN.y - CMAP_H / K };
export const toMap = (ax, ay) => [Math.round((ax - ORIGIN.x) * K), Math.round((ay - ORIGIN.y) * K)];

export const REGS = buildRegions(WORLD_PLACES, isSea, regionAt);
const SUIT = { city: 'mouse', town: 'fox', village: 'rabbit' };
const byHub = Object.fromEntries(REGS.map((r) => [r.hub, r.i]));
export const idOf = (hub) => byHub[hub];

// Ruins: old battlefields, abandoned keeps and wild country, mostly in unclaimed regions. Each takes
// a build space of its own (as on the Northern Realms map) and holds an item for the Witcher.
export const RUINS = ['Daevon', 'Ban Ard', 'Ban Glean', 'Loc Muinne', 'Eysenlaan', 'Lyria', 'Rivia', 'Flotsam', 'Pontaria', 'Bremervoord', 'Thanedd', 'Aldersberg', 'Mayena', 'Nastrog'];

export const CPLACES = REGS.map((r) => {
  const [x, y] = toMap(r.x, r.y);
  const ruins = RUINS.includes(r.hub) ? 1 : 0;
  return { id: r.i, name: r.name, hub: r.hub, kingdom: r.kingdom, suit: SUIT[r.suit], x, y, slots: r.slots + ruins, ruins, coastal: r.coastal, kind: r.k,
    spots: r.spots.map((p) => toMap(p.x, p.y)) };
});

// Paths: every road, then every sea lane (marked, so later rules can treat the sea differently).
const seen = new Set();
export const CPATHS = []; export const SEA_PATHS = [];
for (const r of REGS) for (const [list, sea] of [[r.roads, false], [r.lanes, true]]) for (const o of list) {
  const a = Math.min(r.i, o); const b = Math.max(r.i, o); const k = a + ',' + b;
  if (seen.has(k)) continue; seen.add(k); CPATHS.push([a, b]); if (sea) SEA_PATHS.push([a, b]);
}

// Forests (the wilds between roads, where the Witcher rests): the faces of the road map, found by
// walking round each face keeping to the next road clockwise. Only land roads count, and only small
// faces on land are kept (the outside of the map and the open sea are not wilds).
// Roads that bend round mountains: their bend points in map units, keyed 'a-b' (lower id first,
// points running from a to b). They are left out of the wilds below, so the wilds stay as they were.
export const CROAD_VIA = (() => {
  const out = {};
  for (const [k, pts] of Object.entries(ROAD_VIA)) {
    const [ha, hb] = k.split('|'); const a = idOf(ha); const b = idOf(hb); if (a === undefined || b === undefined) continue;
    const m = pts.map(([x, y]) => toMap(x, y)); out[Math.min(a, b) + '-' + Math.max(a, b)] = a < b ? m : m.reverse();
  }
  return out;
})();
// The first map (map-data-v1.js, frozen) left late and bending roads out of the wilds so old saves kept
// theirs. This builds the second map, so every land road counts, unless its straight line would cross
// another road (a road bending round mountains), which would break the face walk.
const crosses = (e, all) => {
  const P = CPLACES; const [a, b] = [P[e[0]], P[e[1]]];
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return all.some((f) => f !== e && !f.includes(e[0]) && !f.includes(e[1]) && side(a, b, P[f[0]]) * side(a, b, P[f[1]]) < 0 && side(P[f[0]], P[f[1]], a) * side(P[f[0]], P[f[1]], b) < 0);
};
export const CFORESTS = (() => {
  const P = CPLACES; const roads = CPATHS.filter((e) => !SEA_PATHS.some((q) => q[0] === e[0] && q[1] === e[1]));
  const land = roads.filter((e) => !(CROAD_VIA[e[0] + '-' + e[1]] && crosses(e, roads)));
  const nb = P.map((c) => land.filter((e) => e.includes(c.id)).map((e) => (e[0] === c.id ? e[1] : e[0]))
    .sort((a, b) => Math.atan2(P[a].y - c.y, P[a].x - c.x) - Math.atan2(P[b].y - c.y, P[b].x - c.x)));
  const used = new Set(); const faces = [];
  for (const [a0, b0] of land.flatMap(([a, b]) => [[a, b], [b, a]])) {
    if (used.has(a0 + '>' + b0)) continue;
    const face = []; let a = a0; let b = b0; let n = 0;
    while (!used.has(a + '>' + b) && n++ < 40) {
      used.add(a + '>' + b); face.push(a);
      const list = nb[b]; const i = list.indexOf(a);
      const c = list[(i - 1 + list.length) % list.length]; // the next road turning right
      a = b; b = c;
    }
    if (face.length >= 3 && face.length <= 7) faces.push(face);
  }
  const area = (f) => f.reduce((t, id, i) => { const p = P[id]; const q = P[f[(i + 1) % f.length]]; return t + (p.x * q.y - q.x * p.y); }, 0) / 2;
  const out = [];
  for (const f of faces) {
    if (area(f) <= 0) continue; // the outer edge winds the other way
    const cx = f.reduce((t, id) => t + P[id].x, 0) / f.length; const cy = f.reduce((t, id) => t + P[id].y, 0) / f.length;
    if (isSea(cx / K + ORIGIN.x, cy / K + ORIGIN.y)) continue;
    out.push({ id: out.length, x: Math.round(cx), y: Math.round(cy), clearings: [...new Set(f)], ring: f });
  }
  return out;
})();
const RINGS = CFORESTS.map((f) => f.ring); for (const f of CFORESTS) delete f.ring; // kept out of the data file
// Wilds with names of their own, found by a point inside them (art pixels): Velen, the old settlement's
// country, lies between Temple Isle, Gors Velen, Vizima and Pontaria, round Crow's Perch (Dec 2026).
const NAMED_WILDS = [['Velen', 655, 597]];
const inside = (f, x, y) => {
  const pts = RINGS[f.id].map((id) => CPLACES[id]); const X = (x - ORIGIN.x) * K; const Y = (y - ORIGIN.y) * K; let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i]; const b = pts[j]; if ((a.y > Y) !== (b.y > Y) && X < ((b.x - a.x) * (Y - a.y)) / (b.y - a.y) + a.x) c = !c; }
  return c;
};
export const NAMED_WILD_IDS = Object.fromEntries(NAMED_WILDS.map(([n, x, y]) => [n, CFORESTS.findIndex((f) => inside(f, x, y))]));
// Each wild is named for the kingdom it lies in and a settlement on its edge no other wild uses.
export const CFOREST_NAMES = (() => {
  const taken = new Set();
  return CFORESTS.map((f) => {
    const own = Object.entries(NAMED_WILD_IDS).find(([, id]) => id === f.id); if (own) return own[0];
    const by = f.clearings.map((c) => CPLACES[c].name).find((n) => !taken.has(n)) || CPLACES[f.clearings[0]].name; taken.add(by);
    return `${regionAt(f.x / K + ORIGIN.x, f.y / K + ORIGIN.y) || 'Northern'} wilds by ${by}`;
  });
})();

// Who holds what at the start (from world/regions.js). Factions not yet in the game leave their
// regions empty for now.
const OWNER = { marquise: 'nilfgaard', eyrie: 'redania', alliance: 'scoiatael', vagabond: 'witcher' };
const own = (f) => OWNER[f] || f;
export const START = {
  palace: idOf('Vizima'),
  garrison: (f) => Object.fromEntries(REGS.filter((r) => r.owner === own(f) && r.troops).map((r) => [r.i, r.troops])),
  owned: (f) => REGS.filter((r) => r.owner === own(f)).map((r) => r.i),
  roost: idOf('Tretogor'),
  witcher: idOf('Kaer Morhen'),
  scoiatael: REGS.filter((r) => r.start === 'scoiatael').map((r) => r.i), // Dol Blathanna or Brokilon
};

// River links (the Guilds' barges, and anyone buying Passage from them): two settlements are linked
// when a river runs from one to the other without passing a third. Found by flooding along the
// river's pixels from each settlement that stands by a river, stopping at the next ones reached.
import { RIVER_PTS } from '../world/paint.js';
export const RIVER_PATHS = (() => {
  const key = (x, y) => (y << 11) | x; const wet = new Set();
  for (const [x, y, w] of RIVER_PTS) if (w >= 1) { const r = Math.max(1, Math.round(w / 2)); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) wet.add(key(Math.round(x) + dx, Math.round(y) + dy)); }
  const near = new Map(); // river cell -> settlement standing on it
  const R0 = 20;
  for (const r of REGS) {
    let any = false;
    for (let dy = -R0; dy <= R0; dy++) for (let dx = -R0; dx <= R0; dx++) { if (dx * dx + dy * dy > R0 * R0) continue; const k = key(Math.round(r.x) + dx, Math.round(r.y) + dy); if (wet.has(k)) { near.set(k, r.i); any = true; } }
    void any;
  }
  const out = new Set();
  for (const r of REGS) {
    const start = [...near.entries()].filter(([, i]) => i === r.i).map(([k]) => k);
    if (!start.length) continue;
    const seen = new Set(start); let q = start; let d = 0;
    while (q.length && d < 260) {
      const nq = [];
      for (const k of q) {
        const x = k & 2047; const y = k >> 11;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const n = key(x + dx, y + dy); if (seen.has(n) || !wet.has(n)) continue; seen.add(n);
          const o = near.get(n);
          if (o !== undefined && o !== r.i) { out.add(Math.min(o, r.i) + ',' + Math.max(o, r.i)); continue; } // reached the next settlement: stop here
          nq.push(n);
        }
      }
      q = nq; d++;
    }
  }
  // the Pontar's mouth (the river becomes sea there) and its middle reach, which the flood misses
  for (const [a, b] of [['Novigrad', 'Temple Isle'], ['Novigrad', 'Oxenfurt'], ['Pontaria', 'Flotsam']]) { const x = idOf(a); const y = idOf(b); out.add(Math.min(x, y) + ',' + Math.max(x, y)); }
  return [...out].map((k) => k.split(',').map(Number));
})();
