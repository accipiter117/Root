// The campaign map's layout check (Dec 2026): does anything round the 44 settlements overlap? Run it from
// the console on a campaign board, `await __woodland.layoutCheck()`, or with tools/layout-check.mjs. It
// measures what is really drawn (the names letter by letter, the badges, the roads and sea lanes) against
// the ring of building and token spots (campaign/layout.js), the braziers, the court figures, the monster
// spots, the Great Gate and every settlement's own drawing, and lists each overlap and near miss.
// `{ show: true }` also draws it all over the map (spots in white, what they clashed with in red).
import { CPLACES } from '../campaign/map-data.js';
import { cCoreOf, cRingSpots, cMonsterAt, cGateAt, cGateHome, cCourtSpots, FOOT } from '../campaign/layout.js';

// The room a piece takes, from its spot (the middle of its plot): its foot is FOOT below, and a
// building's body is at most about 190 across and 165 high (js/pieces3d.js dims).
const pieceBox = (p) => ({ x0: p.x - 92, x1: p.x + 92, y0: p.y + FOOT - 165, y1: p.y + FOOT });
const gapBoxes = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1)) - (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1 ? Math.min(a.x1 - b.x0, b.x1 - a.x0, a.y1 - b.y0, b.y1 - a.y0) : 0);
const gapBoxCircle = (a, c) => Math.hypot(Math.max(0, a.x0 - c.x, c.x - a.x1), Math.max(0, a.y0 - c.y, c.y - a.y1)) - c.r;

/** Every overlap round the campaign map's settlements. ctx comes from main.js: { brazierSpots, isSea,
 * monsterRuin(cid), badgeR }. Returns { overlaps, near, water, spots }: each overlap says what met what
 * and how far in (map units), each near miss how close; water lists the spots standing on the shore or
 * the water (small islands and ports with no land close by). */
export function layoutCheck(ctx, { near = 12, show = false } = {}) {
  const things = []; // { kind, cid, box | circle, label }
  const spots = [];
  for (const c of CPLACES) {
    const G = cCoreOf(c.id) * 8;
    things.push({ kind: 'settlement', cid: c.id, circle: { x: c.x, y: c.y, r: G * 1.05 } });
    cRingSpots(c.id).forEach((p, j) => { const s = { kind: j < c.slots ? 'space' : 'token spot', cid: c.id, i: j < c.slots ? j : j - c.slots, box: pieceBox(p), p }; spots.push(s); things.push(s); });
    for (const [x, y] of ctx.brazierSpots(c.id)) things.push({ kind: 'brazier', cid: c.id, box: { x0: x - 24, x1: x + 24, y0: y - 60, y1: y } });
    for (const s of cCourtSpots(c.id)) { const w = s.id.startsWith('bard') ? 110 : 150; things.push({ kind: 'court', cid: c.id, label: s.id, box: { x0: s.x - w / 2, x1: s.x + w / 2, y0: s.y - 250, y1: s.y } }); }
    const m = cMonsterAt(c.id); if (m) things.push({ kind: 'monster spot', cid: c.id, box: { x0: m[0] - 100, x1: m[0] + 100, y0: m[1] - 170, y1: m[1] } });
    for (const m2 of ctx.monsterRuin(c.id)) things.push({ kind: 'monster by a ruin', cid: c.id, box: { x0: m2[0] - 100, x1: m2[0] + 100, y0: m2[1] - 170, y1: m2[1] } });
  }
  const g = cGateHome(); if (g >= 0) { const [x, y] = cGateAt(g); things.push({ kind: 'Great Gate', cid: g, box: { x0: x - 108, x1: x + 108, y0: y - 110, y1: y } }); }
  // the names, letter by letter, as drawn
  for (const t of document.querySelectorAll('#names text.wname')) {
    const cid = +t.dataset.c; const n = t.getNumberOfChars();
    for (let i = 0; i < n; i++) { let r; try { r = t.getExtentOfChar(i); } catch (_) { continue; } if (r.width < 1) continue; things.push({ kind: 'name', cid, box: { x0: r.x + 6, x1: r.x + r.width - 6, y0: r.y + 10, y1: r.y + r.height - 8 } }); }
  }
  for (const s of document.querySelectorAll('#signs .sign')) {
    const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(s.getAttribute('transform')); if (!m) continue;
    things.push({ kind: 'badge', cid: +s.dataset.c, circle: { x: +m[1], y: +m[2], r: ctx.badgeR } });
  }
  // roads and sea lanes, as drawn: a point every 24 units, each about 22 across
  for (const r of document.querySelectorAll('#ground .rd')) {
    const path = r.querySelector('path:last-child'); const L = path.getTotalLength(); const sea = r.classList.contains('sea');
    for (let d = 0; d <= L; d += 24) { const q = path.getPointAtLength(d); things.push({ kind: sea ? 'sea lane' : 'road', cid: +r.dataset.a, cid2: +r.dataset.b, circle: { x: q.x, y: q.y, r: sea ? 6 : 15 } }); }
  }
  const overlaps = []; const nearOnes = []; const water = []; const seen = new Set();
  const gap = (a, b) => (a.box && b.box ? gapBoxes(a.box, b.box) : a.box ? gapBoxCircle(a.box, b.circle) : gapBoxCircle(b.box, a.circle));
  for (const s of spots) {
    if (ctx.isSea) { // standing on the water is an overlap; on the shore (a corner over the water) a near miss
      const fy = s.p.y + FOOT - 6; const wet = [-60, 0, 60].filter((dx) => ctx.isSea(s.p.x + dx, fy)).length;
      if (wet) water.push({ a: `${s.kind} ${s.i} of ${CPLACES[s.cid].name}`, b: ctx.isSea(s.p.x, fy) ? 'on the water' : 'on the shore', depth: 0 });
    }
    for (const o of things) {
      if (o === s) continue;
      if (o.kind === 'settlement' && o.cid === s.cid) continue; // its own drawing: the ring sits just outside it, a corner may touch
      const d = gap(s, o); if (d >= near) continue;
      const key = [s.kind, s.cid, s.i, o.kind, o.cid, o.i, o.cid2].join('|');
      const kb = [o.kind, o.cid, o.i, s.kind, s.cid, s.i, undefined].join('|');
      if (seen.has(kb) || seen.has(key)) continue; seen.add(key);
      const item = { a: `${s.kind} ${s.i} of ${CPLACES[s.cid].name}`, b: `${o.kind}${o.i !== undefined ? ' ' + o.i : ''} of ${CPLACES[o.cid].name}${o.cid2 !== undefined ? '-' + CPLACES[o.cid2].name : ''}${o.label ? ' (' + o.label + ')' : ''}`, depth: Math.round(-d), s, o };
      // a road or lane only grazing a corner of the piece's room (it is drawn under the pieces) is a near miss
      (d < 0 && !((o.kind === 'road' || o.kind === 'sea lane') && d >= -10) ? overlaps : nearOnes).push(item);
    }
  }
  // the monster spots, braziers and court figures among themselves (a monster on a brazier, say)
  const others = things.filter((t) => ['monster spot', 'monster by a ruin', 'Great Gate'].includes(t.kind));
  for (const m of others) for (const o of things) {
    if (o === m || (o.kind.startsWith('monster') && o.cid === m.cid) || o.kind === 'road' || o.kind === 'sea lane' || o.kind === 'space' || o.kind === 'token spot' || (o.kind === 'settlement' && o.cid === m.cid)) continue;
    const d = gap(m, o); if (d < 0 && !(m.kind.startsWith('monster') && o.kind === 'Great Gate') && !seen.has(o.kind + m.cid + o.cid + m.kind)) seen.add(m.kind + o.cid + m.cid + o.kind), overlaps.push({ a: `${m.kind} of ${CPLACES[m.cid].name}`, b: `${o.kind} of ${CPLACES[o.cid].name}`, depth: Math.round(-d), s: m, o });
  }
  // roads: merge the many points of one road into one line per spot
  const merge = (list) => { const out = new Map(); for (const x of list) { const k = x.a + '>' + x.b.replace(/^(road|sea lane)/, '$1'); const was = out.get(k); if (!was || x.depth > was.depth) out.set(k, x); } return [...out.values()]; };
  const res = { overlaps: merge(overlaps), near: merge(nearOnes), water, spots: spots.length };
  if (show) drawCheck(things, res);
  return { overlaps: res.overlaps.map(({ a, b, depth }) => ({ a, b, depth })), near: res.near.map(({ a, b, depth }) => ({ a, b, gap: -depth })), water: water.map(({ a, b }) => ({ a, b })), spots: res.spots };
}

function drawCheck(things, res) {
  let g = document.getElementById('layoutCheck');
  if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'layoutCheck'; g.setAttribute('pointer-events', 'none'); document.getElementById('dyn').after(g); }
  const bad = new Set(res.overlaps.flatMap((x) => [x.s, x.o]));
  const col = (t) => (bad.has(t) ? '#ff3030' : t.kind === 'space' ? '#ffffff' : t.kind === 'token spot' ? '#9fe0ff' : t.kind === 'name' || t.kind === 'badge' ? '#ffd040' : '#c080ff');
  let h = '';
  for (const t of things) {
    if (t.kind === 'road' || t.kind === 'sea lane') continue;
    if (t.box) h += `<rect x="${t.box.x0}" y="${t.box.y0}" width="${t.box.x1 - t.box.x0}" height="${t.box.y1 - t.box.y0}" fill="none" stroke="${col(t)}" stroke-width="5"/>`;
    else h += `<circle cx="${t.circle.x}" cy="${t.circle.y}" r="${t.circle.r}" fill="none" stroke="${col(t)}" stroke-width="5"/>`;
    if (t.kind === 'space' || t.kind === 'token spot') h += `<text x="${t.p.x}" y="${t.p.y + 20}" font-size="46" fill="${col(t)}" text-anchor="middle">${CPLACES[t.cid].name.slice(0, 3)} ${t.kind === 'space' ? 'B' : 'T'}${t.i}</text>`;
  }
  g.innerHTML = h;
}
