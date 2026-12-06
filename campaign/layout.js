// Where things stand round each settlement on the campaign map (the game's own layer over the
// world map): how far the settlement reaches, its name's arc and its building spaces.
// Building spaces sit on the region's real build spots (the villages and forts round the hub,
// from world/regions.js), nudged apart so the squares never overlap; any spaces beyond those (a
// ruin, or a region with no nearby places) go round the hub, clear of the roads, the suit badge
// (due west) and the name (over the top).
import { CPLACES, CPATHS, onCampaignMap } from './map-data.js';

const CORE = { rabbit: 9, fox: 11, mouse: 14 }; // art pixels (8 map units each)
export const cCoreOf = (id) => CORE[CPLACES[id].suit] || 10;
export const cNameRadius = (id) => cCoreOf(id) * 8 + 110;

const SQ = 190; // a building square plus a gap
const cache = new Map();
// Every settlement's spaces are laid out together, so neighbours' squares never land on each other
// (Ellander and Flotsam used to stack). The biggest settlements choose first.
const taken = [];
let laid = false;
onCampaignMap(() => { laid = false; cache.clear(); taken.length = 0; });
function layAll() {
  laid = true;
  const order = CPLACES.map((c) => c.id).sort((a, b) => cCoreOf(b) - cCoreOf(a) || a - b);
  for (const id of order) { const out = layOut(id); cache.set(id, out); taken.push(...out); }
}
export function cSlotSpots(id) {
  if (!laid) layAll();
  return cache.get(id) || [];
}
function layOut(id) {
  const c = CPLACES[id]; const r0 = cCoreOf(id) * 8 + 120;
  const out = [];
  const clear = (x, y) => Math.hypot(x - c.x, y - c.y) >= r0 - 1 && out.every((p) => Math.hypot(p.x - x, p.y - y) >= SQ) && taken.every((p) => Math.hypot(p.x - x, p.y - y) >= SQ + 40)
    && CPLACES.every((o) => o.id === id || Math.hypot(o.x - x, o.y - y) >= cCoreOf(o.id) * 8 + 140);
  // the real build spots, pushed out from the hub to its rim if they sit on it
  for (const [sx, sy] of c.spots.slice(0, c.slots)) {
    let a = Math.atan2(sy - c.y, sx - c.x); let d = Math.max(r0, Math.min(r0 + 260, Math.hypot(sx - c.x, sy - c.y)));
    let x = c.x + Math.cos(a) * d; let y = c.y + Math.sin(a) * d;
    for (let k = 0; k < 24 && !clear(x, y); k++) { a += (k % 2 ? 1 : -1) * 0.18 * (k + 1); d = r0 + (k % 3) * 60; x = c.x + Math.cos(a) * d; y = c.y + Math.sin(a) * d; }
    out.push({ x: Math.round(x), y: Math.round(y) });
  }
  // the rest round the hub, at the angles furthest from roads, the badge and the name
  const roads = CPATHS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map((o) => Math.atan2(CPLACES[o].y - c.y, CPLACES[o].x - c.x));
  const gap = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  while (out.length < c.slots) {
    let best = null; let bv = -Infinity;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      for (const d of [r0, r0 + 90, r0 + 180]) {
        const x = c.x + Math.cos(a) * d; const y = c.y + Math.sin(a) * d;
        if (!clear(x, y)) continue;
        const v = Math.min(...roads.map((q) => gap(a, q)), 9) + Math.min(gap(a, Math.PI), 1.2) + Math.min(gap(a, -Math.PI / 2), 1) - d / 1000;
        if (v > bv) { bv = v; best = { x: Math.round(x), y: Math.round(y) }; }
      }
    }
    out.push(best || { x: c.x + 60 * out.length, y: c.y + r0 });
  }
  return out;
}
