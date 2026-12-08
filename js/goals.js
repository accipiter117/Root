// Bot aims in the campaign (Matthew, Dec 2026; opts.goals, new campaign games). Each faction has
// regions it wants to hold, and the factions it will share each with; bots march to them, are slow to
// leave them, and fight harder there against anyone they won't share with. Some grudges hold anywhere.
//   Mahakam: hold the Mahakam Mountains first, then Vergen (sharing both with the Scoia'tael).
//   The Scoia'tael: Brokilon, Dol Blathanna and Vergen (sharing with Mahakam).
//   Redania: Tretogor and Oxenfurt are vital, then Novigrad (they'll fight the Guilds for it, never the
//   Church); Redania's other lands matter a little, and Vergen a little (not shared).
//   Nilfgaard: Novigrad, and Redania wherever they meet. Early on it spreads into the empty south,
//   west of Vizima if the Scoia'tael rose in Dol Blathanna, east if they rose in Brokilon.
// Regions are named as on the campaign map (THEME.names).
import { THEME } from './theme.js';
import { warriors, ruler } from './engine.js';
import { ADJ } from './data.js';
import { conquestFight, conquestK, isNorth, isSouth } from './quests.js';
import { allied, swornAllies } from './relations.js';
const allyPair = (s, a, b) => allied(s, a, b) || swornAllies(s, a, b);
import { warBattle, warMarch } from './diplomacy.js';

export const goalsOn = (s) => !!(s && s.opts && s.opts.goals && s.opts.map === 'continent');

const GOALS = {
  mahakam: [['Mahakam', 2, ['alliance']], ['Vergen', 1, ['alliance']]],
  alliance: [['Brokilon', 1.2, ['mahakam']], ['Dol Blathanna', 1.2, ['mahakam']], ['Vergen', 1, ['mahakam']]],
  eyrie: [['Tretogor', 1, ['church']], ['Oxenfurt', 1, ['church']], ['Novigrad', 1, ['church'], 'vital'], ['Rinde', 0.25, ['church']], ['Baldhorn', 0.25, ['church']], ['Drakenborg', 0.25, ['church']], ['Vergen', 0.3, ['church']]],
  marquise: [['Novigrad', 1, [], 'later']],
};
// Quest places (opts.quests): what each faction's quest asks it to rule.
const QUEST_GOALS = {
  marquise: [['Vizima', 1.3], ['Novigrad', 1.3, 'later'], ['Tretogor', 1.3, 'later']],
  eyrie: [['Tretogor', 1.3], ['Oxenfurt', 1.3], ['Novigrad', 1.3], ['Ard Carraigh', 1.3]],
  alliance: [['Dol Blathanna', 1.4], ['Brokilon', 1.4]],
  church: [['Temple Isle', 1.3]],
  guilds: [['Novigrad', 1.3]],
  mahakam: [['Mahakam', 2], ['Vergen', 1.3]],
  skellige: [['Kaer Trolde', 1.3], ['Kaer Muire', 1.3], ['Spikeroog', 1.3]],
};
// Early spread for Nilfgaard (to round EARLY), only into regions nobody else holds.
const EARLY = 5;
const SOUTH_WEST = ['Gors Velen', 'Velen', 'Brugge', 'Thanedd'];
const SOUTH_WEST2 = ['Gors Velen', 'Temple Isle', 'Brugge', 'Thanedd']; // the second campaign map, where Velen is a wild
const SOUTH_EAST = ['Carreras', 'Maribor', 'Mayena', 'Ellander'];
// Grudges: a little more keen to attack them anywhere.
const HATE = { eyrie: { guilds: 0.8 }, marquise: { eyrie: 0.5 } };
// Redania's outposts pay every turn, so Nilfgaard and the Scoia'tael go after them a little harder
// (Matthew, 7 Dec 2026; opts.redHunt, new campaigns): more for any fight with Redania, more again where an
// outpost stands, and a pull to march on settlements holding one.
const RED_HUNT = { marquise: { fight: 0.7, outpost: 0.9, march: 0.5 }, alliance: { fight: 0.9, outpost: 1.1, march: 0.6 } };
const outpostAt = (s, cid) => s.board[cid].b.some((b) => b && b.f === 'eyrie' && b.t === 'roost');

const idOf = (name) => (THEME.names ? THEME.names.indexOf(name) : -1);
const holds = (s, f, name) => { const id = idOf(name); return id >= 0 && ruler(s, id) === f; };

/** The goals of f as [{ cid, w, share }] for this board. */
export function goalsOf(s, f) {
  if (!goalsOn(s) || (s.opts.goalsOff || []).includes(f)) return []; // test option goalsOff: factions without aims
  const out = [];
  for (const [name, w, share, after] of GOALS[f] || []) {
    const cid = idOf(name); if (cid < 0) continue;
    // Redania only reaches for Novigrad once Tretogor and Oxenfurt are theirs.
    if (after === 'vital' && !(holds(s, f, 'Tretogor') && holds(s, f, 'Oxenfurt'))) continue;
    if (after === 'later' && s.round <= EARLY) continue; // Nilfgaard settles the south first
    out.push({ cid, w, share });
  }
  if (f === 'marquise' && s.round <= EARLY) {
    const home = s.scoiaHome ?? s.opts.scoiaHome; const brok = idOf('Brokilon');
    for (const name of home === brok ? SOUTH_EAST : idOf('Velen') < 0 ? SOUTH_WEST2 : SOUTH_WEST) {
      const cid = idOf(name); if (cid < 0) continue;
      if (s.players.some((p) => p.f !== f && p.f !== 'vagabond' && warriors(s, cid, p.f) > 0)) continue; // uncontested only
      out.push({ cid, w: 0.8, share: [] });
    }
  }
  if (s.opts.quests) for (const [name, w0, after] of QUEST_GOALS[f] || []) { // the quest overlay: a slightly stronger pull than the VP play (quests.js)
    const cid = idOf(name); if (cid < 0) continue;
    if (after === 'later' && s.round <= EARLY) continue;
    const g = out.find((x) => x.cid === cid);
    const w = w0 * conquestK(s, f); // empires press harder for their Conquest once they have the Prestige to win it
    if (g) g.w = Math.max(g.w, w); else out.push({ cid, w, share: (GOALS[f] || []).find((x) => x[0] === name)?.[2] || [] });
  }
  return out;
}
const goalAt = (s, f, cid) => goalsOf(s, f).find((g) => g.cid === cid) || null;

// Biggest army here among those f won't share with (with quests, buildings count too, as they do for rule).
function rivalMax(s, f, cid, share) {
  let m = 0; const q = s.opts.quests; const c = s.board[cid];
  for (const p of s.players) if (p.f !== f && p.f !== 'vagabond' && p.f !== 'wildhunt' && !share.includes(p.f)) m = Math.max(m, warriors(s, cid, p.f) + (q ? c.b.filter((b) => b && b.f === p.f).length : 0));
  return m;
}
// ---- Conquest planner (quests, the two empires) ----
// For each Conquest place an empire doesn't rule: how many more pieces it needs there, and what blocks
// it. A Church temple makes holy ground nobody but the Church (or Redania, its sworn ally, in greater
// strength) can rule, so Nilfgaard must burn it first.
const CONQ_PLACES = { marquise: ['Vizima', 'Novigrad', 'Tretogor'], eyrie: ['Tretogor', 'Oxenfurt', 'Novigrad', 'Ard Carraigh'] };
const templeAt = (s, cid) => s.board[cid].tok.some((t) => t.t === 'temple' && t.f === 'church') || s.board[cid].b.some((b) => b && b.t === 'temple');
const ENEMY = { marquise: 'eyrie', eyrie: 'marquise' };
export function conquestTargets(s, f) {
  if (!s.opts.quests || !CONQ_PLACES[f]) return [];
  const out = CONQ_PLACES[f].map(idOf).filter((cid) => cid >= 0 && ruler(s, cid) !== f).map((cid) => {
    const c = s.board[cid]; const mine = warriors(s, cid, f) + c.b.filter((b) => b && b.f === f).length;
    return { cid, gap: Math.max(1, rivalMax(s, f, cid, []) - mine + 1), temple: f === 'marquise' && templeAt(s, cid) };
  });
  // The enemy empire's soldiers (and, for Redania, its buildings) on our side of the Pontar must go too.
  const e = ENEMY[f];
  for (const c of s.board) if ((f === 'eyrie' ? isNorth(c.id) : isSouth(c.id)) && !out.some((t) => t.cid === c.id)) {
    const n = (c.w[e] || 0) + (f === 'eyrie' ? c.b.filter((b) => b && b.f === e).length : 0);
    if (n > 0) out.push({ cid: c.id, gap: Math.max(1, n - warriors(s, c.id, f) + 1), temple: false, clear: true });
  }
  return out;
}
// The capital: Vizima for Nilfgaard, Tretogor for Redania. When enemies gather beside it, soldiers come home.
const CAPITAL = { marquise: 'Vizima', eyrie: 'Tretogor' };
export function capitalDanger(s, f) {
  const cid = idOf(CAPITAL[f] || ''); if (cid < 0) return null;
  let foe = 0; for (const n of [cid, ...ADJ[cid]]) for (const p of s.players) if (p.f !== f && p.f !== 'vagabond' && p.f !== 'wildhunt' && !allyPair(s, f, p.f)) foe = Math.max(foe, warriors(s, n, p.f));
  const mine = warriors(s, cid, f) + s.board[cid].b.filter((b) => b && b.f === f).length;
  return foe > mine - 1 ? { cid, need: foe - mine + 2 } : null;
}
// The empire's one objective of the moment: the missing Conquest place with the smallest gap (Nilfgaard
// leaves a temple's holy ground till last). From round CRUSADE, or once unlocked, every army marches
// towards it (a step nearer scores), gathers beside it and strikes in strength.
const CRUSADE = 8;
const DIST = new Map();
function distTo(cid) {
  const kk = `${ADJ.length}:${ADJ[0] && ADJ[0].join()}:${cid}`; // the map can change between games
  if (DIST.has(kk)) return DIST.get(kk);
  const d = new Map([[cid, 0]]); const q = [cid];
  while (q.length) { const x = q.shift(); for (const n of ADJ[x]) if (!d.has(n)) { d.set(n, d.get(x) + 1); q.push(n); } }
  DIST.set(kk, d); return d;
}
export function crusadeTarget(s, f) {
  const P0 = s.players.find((p) => p.f === f); if (!P0 || !(P0.unlocked || s.round >= CRUSADE)) return null;
  const ts = conquestTargets(s, f); if (!ts.length) return null;
  return ts.slice().sort((a, b) => (a.temple - b.temple) || (a.gap - b.gap))[0];
}
function conquestMoveBonus(s, f, m) {
  let v = 0; const P0 = s.players.find((p) => p.f === f); const k = P0 && P0.unlocked ? 1.6 : 1;
  const cr = crusadeTarget(s, f);
  const cap = s.opts.quests && CAPITAL[f] ? capitalDanger(s, f) : null;
  if (cap && m.to === cap.cid) v += 1.8 * Math.min(1, m.n / cap.need);
  if (cap && m.from === cap.cid) v -= 2;
  if (cr && m.n >= 2) { const d = distTo(cr.cid); const a = d.get(m.from) ?? 99; const b = d.get(m.to) ?? 99; if (b < a && a <= 5) v += 0.8 * k * Math.min(1, m.n / 3); }
  for (const t of conquestTargets(s, f)) {
    if (m.to === t.cid) v += (m.n >= t.gap ? 2.2 : m.n >= t.gap - 1 ? 1 : 0.2) * k; // strike in strength, or nearly so
    else if (ADJ[t.cid].includes(m.to) && ruler(s, m.to) === f && !ADJ[t.cid].includes(m.from) && m.from !== t.cid) v += 0.5 * k; // gather next door
  }
  return v;
}
function conquestBattleBonus(s, att, def, cid) {
  const t = conquestTargets(s, att).find((x) => x.cid === cid); if (!t) return 0;
  return 1.4 + (t.temple && def === 'church' ? 1.6 : 0);
}

/** Extra score for a march (added in aiutil scoreMove). */
export function goalMove(s, f, m) {
  if (!goalsOn(s)) return 0;
  let v = s.opts.quests ? warMarch(s, f, m.to) + conquestMoveBonus(s, f, m) : 0;
  const rh = s.opts.redHunt && RED_HUNT[f];
  if (rh && outpostAt(s, m.to) && m.n >= Math.max(2, warriors(s, m.to, 'eyrie'))) v += rh.march; // march on an outpost in strength
  const to = goalAt(s, f, m.to);
  if (to) {
    const have = warriors(s, m.to, f); const after = have + m.n; const rival = rivalMax(s, f, m.to, to.share);
    if (ruler(s, m.to) !== f || have <= rival) v += to.w * (after > rival ? 1 : 0.4); // take it, or shore it up
    else if (have < 2) v += to.w * 0.15;
  }
  const from = goalAt(s, f, m.from);
  if (from) {
    const remain = warriors(s, m.from, f) - m.n; const rival = rivalMax(s, f, m.from, from.share);
    if (remain <= rival) v -= from.w * 1.2; // don't give it up
    else if (remain <= rival + 1) v -= from.w * 0.4;
  }
  return v;
}

/** Extra score for a battle (added in aiutil battleValue). */
export function goalBattle(s, att, def, cid) {
  if (!goalsOn(s) || def === 'monster') return 0;
  let v = ((HATE[att] && HATE[att][def]) || 0) + (s.opts.quests ? conquestFight(s, att, def, cid) + warBattle(s, att, def) + conquestBattleBonus(s, att, def, cid) : 0);
  const rh = s.opts.redHunt && def === 'eyrie' && RED_HUNT[att];
  if (rh) v += rh.fight + (outpostAt(s, cid) ? rh.outpost : 0);
  const g = goalAt(s, att, cid);
  if (g) v += g.share.includes(def) ? -3 : g.w * 0.3;
  return v;
}

/** How much f wants more soldiers in cid (Mahakam rising at home, for one). */
export function goalRally(s, f, cid) {
  const g = goalAt(s, f, cid); if (!g) return 0;
  const have = warriors(s, cid, f);
  let near = 0; for (const n of ADJ[cid]) near = Math.max(near, rivalMax(s, f, n, g.share));
  const rival = Math.max(rivalMax(s, f, cid, g.share), Math.ceil(near / 2));
  return have <= rival + 1 ? g.w * 0.5 : 0;
}
