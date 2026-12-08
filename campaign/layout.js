// Where things stand round each settlement on the campaign map (the game's own layer over the
// world map): how far the settlement reaches, its name's arc, and one close ring of spots round the
// front and sides of the hub for its building spaces and its tokens (Dec 2026).
//
// The ring sits just outside the settlement's own drawing (cities a little wider than villages), from
// due east round the south to due west, so the name arching over the top and the type badge before its
// first letter stay clear. Building spaces take the spots nearest the front, token spots the next ones
// along. Nothing may sit on a name, a badge, a road or sea lane, a ruler of the courts, the sea, or a
// neighbouring settlement's drawing or spots: a spot that can't fit on the first ring moves to a second,
// slightly wider one, and only then further out. All 44 settlements are laid out together, biggest
// first (building spaces everywhere, then token spots, then monster spots). Each settlement also keeps a
// spot for a monster (out past the ring, to the east if it can), and the dwarves' home its Great Gate.
import { CPLACES, CPATHS, SEA_PATHS, CROAD_VIA, CSTART, onCampaignMap } from './map-data.js';
import { COURT } from '../js/court.js';

const CORE = { rabbit: 9, fox: 11, mouse: 14 }; // art pixels (8 map units each)
export const cCoreOf = (id) => CORE[CPLACES[id].suit] || 10;
export const cNameRadius = (id) => cCoreOf(id) * 8 + 110;

// A spot is the middle of a piece's plot: the piece stands with its foot FOOT below it (main.js
// draws buildings at spot.y + 95), its body reaching about 170 up from there.
export const FOOT = 95;
const PW = 100; const PH = 88; // half the room a piece takes (across, and up and down round y + 8)
// Token spots kept for every settlement: three round a city, two elsewhere (more are found when needed).
export const tokReserve = (id) => (CPLACES[id].suit === 'mouse' ? 3 : 2);
const DEG = Math.PI / 180;
const NAME_FS = 62; // the name's font size on the campaign map (css: body.cont .wname)

// The courts (js/court.js), where main.js courtHTML() stands them: rulers a little west of the
// middle, young Jaskier east.
export function cCourtSpots(id) {
  const c = CPLACES[id]; const G = cCoreOf(id) * 8;
  return COURT.filter((r) => r.seat === c.name).map((r) => ({ id: r.id, x: c.x + G * (r.id.startsWith('bard') ? 0.55 : -0.5), y: c.y - G * 0.12 }));
}
// How long a name runs along its arc, in map units (Fell SC at 62 with 3 letter spacing: a close,
// slightly generous estimate; tools/layout-check.mjs measures the real text).
export function cNameLen(id) {
  let L = 0;
  for (const ch of CPLACES[id].name) L += ch === ' ' ? 0.3 : /[A-Z]/.test(ch) ? 0.74 : /[ilI'.]/.test(ch) ? 0.36 : 0.6;
  return (L * NAME_FS + CPLACES[id].name.length * 3) * 0.92; // measured: the real names run 0.79 to 0.95 of the sum
}
// The type badge, just before the name's first letter (main.js drawSigns()).
export function cBadgeAt(id) {
  const c = CPLACES[id]; const rr = cNameRadius(id); const L = cNameLen(id);
  const r = rr + NAME_FS * 0.34; const a = -Math.PI / 2 - L / 2 / rr - (NAME_FS * 0.95) / r;
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}
// The Great Gate of Mahakam (the 'hold' token) stands at the dwarves' home, east of the middle and a
// little up, where the token icons used to go: its foot.
export const cGateHome = () => { const b = CSTART.build || {}; const k = Object.keys(b).find((id) => b[id].hub === 'forge'); return k === undefined ? CPLACES.findIndex((c) => c.name === 'Mahakam') : +k; };
export function cGateAt(id) { const c = CPLACES[id]; const G = cCoreOf(id) * 8; return [Math.round(c.x + G * 0.75 + 90), Math.round(c.y - G * 0.55 + 70)]; }

// Open water (the world map's sea mask, in map units), handed over once the world map has loaded;
// until then everywhere counts as land. Setting it lays the map out again.
let seaAt = null;
export function cUseSea(fn) { seaAt = fn; reset(); }

// ---------- what a spot must keep clear of ----------
// The roads and sea lanes, each as a list of points along its course, worked out exactly as main.js
// roadD() and viaD() draw them (a gentle wave either side of the straight line; a sea lane bows out in
// one arc; a road with bends, CROAD_VIA, through its bends).
function courses() {
  const sea = new Set(SEA_PATHS.map(([a, b]) => a + ',' + b)); const out = [];
  for (const [a, b] of CPATHS) {
    const A = CPLACES[a]; const B = CPLACES[b]; const isSea = sea.has(a + ',' + b);
    const lo = Math.min(a, b); const hi = Math.max(a, b); const via = !isSea && CROAD_VIA[lo + '-' + hi];
    if (via) {
      const mid = lo === a ? via : [...via].reverse();
      const edge = (C, id, [px, py]) => { const dx = px - C.x; const dy = py - C.y; const l = Math.hypot(dx, dy) || 1; const e = Math.min(l * 0.3, cCoreOf(id) * 8 * 0.7); return [C.x + dx / l * e, C.y + dy / l * e]; };
      out.push({ a, b, pts: [edge(A, a, mid[0]), ...mid, edge(B, b, mid[mid.length - 1])] });
      continue;
    }
    const dx = B.x - A.x; const dy = B.y - A.y; const len = Math.hypot(dx, dy) || 1; const ux = dx / len; const uy = dy / len;
    const ea = Math.min(len * 0.3, cCoreOf(a) * 8 * 0.7); const eb = Math.min(len * 0.3, cCoreOf(b) * 8 * 0.7);
    const sx = A.x + ux * ea; const sy = A.y + uy * ea; const tx = B.x - ux * eb; const ty = B.y - uy * eb;
    const L = Math.hypot(tx - sx, ty - sy); const nx = -uy; const ny = ux;
    let seed = (Math.min(a, b) * 73856093) ^ (Math.max(a, b) * 19349663); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const pts = [];
    if (isSea) {
      const bow = (rnd() - 0.5) * L * 0.25; const mx = (sx + tx) / 2 + nx * bow; const my = (sy + ty) / 2 + ny * bow;
      for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([(1 - t) * (1 - t) * sx + 2 * t * (1 - t) * mx + t * t * tx, (1 - t) * (1 - t) * sy + 2 * t * (1 - t) * my + t * t * ty]); }
    } else {
      const amp = Math.min(L * 0.07, 150); const f1 = 1 + Math.floor(rnd() * 2); const f2 = 2 + Math.floor(rnd() * 3); const p1 = rnd() * 6.28; const p2 = rnd() * 6.28;
      const N = Math.max(6, Math.round(L / 160)) * 3;
      for (let i = 0; i <= N; i++) {
        const t = i / N; const off = amp * Math.sin(Math.PI * t) * (0.65 * Math.sin(2 * Math.PI * f1 * t + p1) + 0.35 * Math.sin(2 * Math.PI * f2 * t + p2));
        pts.push([sx + (tx - sx) * t + nx * off, sy + (ty - sy) * t + ny * off]);
      }
    }
    out.push({ a, b, sea: isSea, pts });
  }
  return out;
}
export const segDist = (px, py, [ax, ay], [bx, by]) => {
  const dx = bx - ax; const dy = by - ay; const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
// How far the point (px, py) lies outside the room a piece at spot (x, y) takes (0 inside it).
const pieceGap = (x, y, px, py) => Math.hypot(Math.max(0, Math.abs(px - x) - PW), Math.max(0, Math.abs(py - (y + 8)) - PH));
// Two pieces' rooms overlap, keeping a gap between them.
const piecesMeet = (p, q, gap) => Math.abs(p.x - q.x) < 2 * PW + gap && Math.abs(p.y - q.y) < 2 * PH + gap - 40;

let OBST = null;
function obstacles() {
  const circles = []; const boxes = []; // { x, y, r, what, id }, { x0, x1, y0, y1, what, id }
  for (const c of CPLACES) {
    const G = cCoreOf(c.id) * 8;
    circles.push({ x: c.x, y: c.y, r: G * 1.1, what: 'settlement', id: c.id });
    // the name: a run of circles along its arc, over the letters
    const rr = cNameRadius(c.id); const half = cNameLen(c.id) / 2 / rr; const rm = rr + NAME_FS * 0.36;
    for (let a = -Math.PI / 2 - half; a <= -Math.PI / 2 + half + 1e-6; a += 0.05) circles.push({ x: c.x + Math.cos(a) * rm, y: c.y + Math.sin(a) * rm, r: NAME_FS * 0.5, what: 'name', id: c.id });
    const b = cBadgeAt(c.id); circles.push({ x: b.x, y: b.y, r: 52, what: 'badge', id: c.id });
    // a court figure: at most 155 across and 260 tall (measured, court.js courtDims at 1.3 x figK)
    for (const s of cCourtSpots(c.id)) boxes.push({ x0: s.x - 80, x1: s.x + 80, y0: s.y - 262, y1: s.y + 4, what: 'court', id: c.id });
  }
  const g = cGateHome(); if (g >= 0) { const [x, y] = cGateAt(g); boxes.push({ x0: x - 110, x1: x + 110, y0: y - 112, y1: y + 4, what: 'gate', id: g }); }
  const roads = courses();
  for (const r of roads) { // a point every 16 units, and the box round it all
    r.fine = []; for (let i = 0; i < r.pts.length - 1; i++) { const [ax, ay] = r.pts[i]; const [bx, by] = r.pts[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 16)); for (let k = 0; k < n; k++) r.fine.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); }
    r.fine.push(r.pts[r.pts.length - 1]);
    r.x0 = Math.min(...r.fine.map((p) => p[0])); r.x1 = Math.max(...r.fine.map((p) => p[0])); r.y0 = Math.min(...r.fine.map((p) => p[1])); r.y1 = Math.max(...r.fine.map((p) => p[1]));
  }
  return { circles, boxes, roads };
}

// ---------- the layout ----------
const cache = new Map(); const taken = []; let laid = false; const BY_RUIN = new Map(); const NEAR = new Map();
function reset() { laid = false; cache.clear(); taken.length = 0; OBST = null; BY_RUIN.clear(); NEAR.clear(); }
onCampaignMap(reset);

// Why a piece can't stand at spot (x, y) of settlement id; null when it can. `water` 1 lets it stand on
// the shore (its foot's middle on land), 2 on open water; `roads` lets it stand on a road (last resorts,
// so a crowded place or a small island still gets all its spots, close by).
// What lies near settlement id (within its outermost ring), to test spots against.
function nearOf(id) {
  if (NEAR.has(id)) return NEAR.get(id);
  const O = OBST || (OBST = obstacles()); const c = CPLACES[id]; const reach = ringR(id, 6) + PW + PH + 60;
  const n = { hubs: CPLACES.filter((o) => o.id !== id && Math.hypot(o.x - c.x, o.y - c.y) < reach * 2), circles: O.circles.filter((o) => !(o.what === 'settlement' && o.id === id) && Math.hypot(o.x - c.x, o.y - c.y) < reach + o.r), boxes: O.boxes.filter((b) => b.x1 > c.x - reach && b.x0 < c.x + reach && b.y1 > c.y - reach && b.y0 < c.y + reach), roads: O.roads.filter((r) => r.x1 > c.x - reach && r.x0 < c.x + reach && r.y1 > c.y - reach && r.y0 < c.y + reach) };
  NEAR.set(id, n); return n;
}
function blocked(id, x, y, mine, { water = 0, roads = false, names = true, mineOnly = false } = {}) {
  const O = nearOf(id);
  const c = CPLACES[id]; const own = Math.hypot(x - c.x, y + 8 - c.y);
  if (own < cCoreOf(id) * 8 * 1.1 + 72) return 'settlement'; // just outside its own drawing
  // clearly nearer its own settlement than any other (measured from the drawings' edges), so it reads as its
  if (!mineOnly) for (const o of O.hubs) if (Math.hypot(x - o.x, y + 8 - o.y) - cCoreOf(o.id) * 8 < (own - cCoreOf(id) * 8) * 1.15 + 20) return 'nearer another';
  for (const o of O.circles) if ((names || o.id === id || o.what !== 'name') && pieceGap(x, y, o.x, o.y) < o.r) return o.what;
  for (const b of O.boxes) if (x + PW > b.x0 && x - PW < b.x1 && y + 8 + PH > b.y0 && y + 8 - PH < b.y1) return b.what;
  for (const p of mine) if (piecesMeet(p, { x, y }, 10)) return 'own spot';
  for (const p of taken) if (piecesMeet(p, { x, y }, 40)) return 'neighbour spot';
  if (!roads) {
    for (const r of O.roads) { // the road's edge (15 either side of its line; a lane 6) keeps 8 clear of the piece's room
      if (x < r.x0 - PW - 40 || x > r.x1 + PW + 40 || y < r.y0 - PH - 60 || y > r.y1 + PH + 40) continue;
      for (const [px, py] of r.fine) if (pieceGap(x, y, px, py) < (r.sea ? 14 : 23)) return 'road';
    }
  }
  if (water < 2 && seaAt) for (const dx of water ? [0] : [-60, 0, 60]) if (seaAt(x + dx, y + FOOT - 6)) return 'sea';
  return null;
}
// Ring k round settlement id: the first just outside the settlement's drawing, each next 150 wider.
const ringR = (id, k) => cCoreOf(id) * 8 + 112 + k * 150;
const FROM = -32 * DEG; const TO = 212 * DEG; // the front arc: east (a little up) round the south to west (a little up)
const ANG_FRONT = []; for (let a = FROM; a <= TO + 1e-6; a += 3 * DEG) ANG_FRONT.push(a);
const ANG_ALL = []; for (let a = -Math.PI; a < Math.PI - 1e-6; a += 3 * DEG) ANG_ALL.push(a);
const turn = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
// Where to look, in order: the front arc on the first two rings, on land, then on the shore (its foot's
// middle on land), then the third ring; only then round the back (a port with the sea in front, still
// clear of the name, out to the third ring), then out on the water close by (a small island's pieces stay by it rather than go
// to the next island), then further out. A spot is always clearly nearer its own settlement than any
// other. Last resorts, for the tightest corners (Temple Isle between Novigrad, Oxenfurt and Thanedd):
// as close as it gets, over a road or the very end of a neighbour's name.
const STAGES = [
  { arc: 'front', rings: [0, 1] }, { arc: 'front', rings: [0, 1], water: 1 }, { arc: 'front', rings: [2] },
  { arc: 'all', rings: [0, 1] }, { arc: 'all', rings: [0, 1], water: 1 }, { arc: 'all', rings: [2], water: 1 },
  { arc: 'front', rings: [0, 1], water: 2 }, { arc: 'all', rings: [0, 1], water: 2 },
  { arc: 'all', rings: [2, 3], water: 2 },
  { arc: 'all', rings: [0, 1, 2], water: 2, roads: true },
  { arc: 'all', rings: [0, 1, 2], water: 2, roads: true, names: false },
  { arc: 'all', rings: [0, 1, 2, 3, 4, 5, 6], water: 2, roads: true, names: false, mineOnly: true },
];
// A monster keeps clear of names come what may: it can wander further out instead.
const MONSTER_STAGES = [...STAGES.slice(0, 9), { arc: 'all', rings: [1, 2, 3, 4, 5, 6], water: 2, roads: true, mineOnly: true }];
function findSpot(id, want, mine, from = 0, ok = null, stages = STAGES) {
  const c = CPLACES[id];
  for (const st of stages) {
    for (const k of st.rings) {
      if (k < from) continue;
      const R = ringR(id, k);
      const list = (st.arc === 'front' ? ANG_FRONT : ANG_ALL).map((a) => [a, turn(a, want)]).sort((p, q) => p[1] - q[1]);
      for (const [a] of list) {
        const x = Math.round(c.x + Math.cos(a) * R); const y = Math.round(c.y + Math.sin(a) * R);
        if (!blocked(id, x, y, mine, st) && (!ok || ok(x, y))) return { x, y, ring: k };
      }
    }
  }
  return null;
}
// The angles a settlement's n spots aim for, most central first: spread evenly either side of due
// south, a piece's width apart on the first ring.
function aims(id, n) {
  const step = 2 * Math.asin(Math.min(1, (PW + 6) / ringR(id, 0)));
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step).sort((p, q) => Math.abs(p) - Math.abs(q) || q - p).map((o) => Math.PI / 2 + o);
}
function layOut(id, part) {
  const c = CPLACES[id]; const L = cache.get(id) || { b: [], t: [], monster: null };
  const mine = [...L.b, ...L.t];
  if (part === 'm') {
    // a monster stands past the ring, to the east if it can (it takes about a piece's room)
    const s = findSpot(id, 12 * DEG, mine, 1, (x, y) => mine.every((q) => Math.abs(q.x - x) >= 205 || Math.abs(q.y - y) >= 180), MONSTER_STAGES);
    L.monster = s ? [s.x, s.y + FOOT] : [c.x + cCoreOf(id) * 8 + 250, c.y + 90];
    if (s) taken.push({ x: s.x, y: s.y });
  } else {
    const all = aims(id, c.slots + tokReserve(id)); const want = part === 'b' ? all.slice(0, c.slots) : all.slice(c.slots);
    for (const w of want) {
      const s = findSpot(id, w, mine) || { x: c.x, y: c.y + ringR(id, 7), ring: 7 };
      mine.push(s); L[part].push(s); taken.push(s);
    }
  }
  cache.set(id, L);
}
function layAll() {
  laid = true;
  const order = CPLACES.map((c) => c.id).sort((a, b) => cCoreOf(b) - cCoreOf(a) || a - b);
  for (const part of ['b', 't', 'm']) for (const id of order) layOut(id, part);
}
/** The building spaces round settlement id: the middle of each plot (the piece's foot is FOOT below). */
export function cSlotSpots(id) {
  if (!laid) layAll();
  return (cache.get(id) || { b: [] }).b;
}
/** Token spot i round settlement id (the same form as a building space); more are found as needed. */
export function cTokSpot(id, i) {
  if (!laid) layAll();
  const L = cache.get(id); if (!L) return null;
  while (L.t.length <= i) {
    const c = CPLACES[id]; const mine = [...L.b, ...L.t];
    const s = findSpot(id, L.t.length % 2 ? 10 * DEG : 170 * DEG, mine) || { x: c.x + (L.t.length - 3) * 210, y: c.y + ringR(id, 7), ring: 7 };
    L.t.push(s); taken.push(s);
  }
  return L.t[i];
}
/** Every spot kept for settlement id: its building spaces, then its token spots. */
export function cRingSpots(id) { if (!laid) layAll(); const L = cache.get(id); return L ? [...L.b, ...L.t] : []; }
/** Where a monster stands at settlement id (its feet), clear of the ring. */
export function cMonsterAt(id) { if (!laid) layAll(); const L = cache.get(id); return L && L.monster; }
/** Where a monster that crawled out of the ruin on building space i stands (its feet): out beside
 * the ruin if there is room, else at the settlement's monster spot. */
export function cMonsterByRuin(id, i) {
  if (!laid) layAll();
  const key = id + ':' + i; if (BY_RUIN.has(key)) return BY_RUIN.get(key);
  const L = cache.get(id); const p = L && L.b[i]; let out = cMonsterAt(id);
  if (p) {
    const c = CPLACES[id]; const a0 = Math.atan2(p.y - c.y, p.x - c.x); const mine = [...L.b, ...L.t];
    const others = mine.filter((q) => q !== p); // the ruin itself it may stand next to
    const ti = taken.indexOf(p); if (ti >= 0) taken.splice(ti, 1); // it may stand right by its own ruin
    search: for (const d of [205, 260, 320]) for (const da of [0, 0.5, -0.5, 0.9, -0.9]) {
      const x = Math.round(p.x + Math.cos(a0 + da) * d); const y = Math.round(p.y + Math.sin(a0 + da) * d * 0.9);
      if (!blocked(id, x, y, others) && others.every((q) => Math.abs(q.x - x) >= 210 || Math.abs(q.y - y) >= 185)) { out = [x, y + FOOT]; break search; }
    }
    if (ti >= 0) taken.splice(ti, 0, p);
  }
  BY_RUIN.set(key, out); return out;
}
/** The model behind the layout, for tools/layout-check.mjs. */
export function cLayoutDebug() { if (!laid) layAll(); return { obst: OBST || obstacles(), gate: cGateHome(), blocked, ringR, taken }; }
