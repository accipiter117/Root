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
import { conquestFight, conquestK } from './quests.js';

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

// Biggest army here among those f won't share with.
function rivalMax(s, f, cid, share) {
  let m = 0;
  for (const p of s.players) if (p.f !== f && p.f !== 'vagabond' && !share.includes(p.f)) m = Math.max(m, warriors(s, cid, p.f));
  return m;
}

/** Extra score for a march (added in aiutil scoreMove). */
export function goalMove(s, f, m) {
  if (!goalsOn(s)) return 0;
  let v = 0;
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
  let v = ((HATE[att] && HATE[att][def]) || 0) + (s.opts.quests ? conquestFight(s, att, def, cid) : 0);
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
