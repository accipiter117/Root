// Campaign start scenarios: what each faction holds on the first turn, laid on top of the regions'
// own start (world/regions.js, read by each faction's setup). A scenario adds soldiers, buildings and
// tokens by hub name, so a story start (the Third Northern War, the Hunt's arrival...) is only data.
//   soldiers: { hub: n }    n more soldiers in that hub's region (up to the faction's supply)
//   each:     n             n more soldiers in every region where the faction starts with soldiers
//   build:    [[hub, type]] buildings placed in free spaces (skipped if the region is full)
//   tokens:   [[hub, type]] tokens placed (wood, symp, raider...)
//   cards:    n             cards drawn on top of the usual three
//   second:   false or [types]  Nilfgaard's second set of buildings round Vengerberg (read by marquise.js setup)
// Test option `opts.scenario` picks one by name, or gives a whole table; `opts.startAdd` merges more on top.
import { CLEARINGS } from './data.js';
import { THEME } from './theme.js';
import { C, P, log, supplyOf, draw } from './engine.js';

export const SCENARIOS = {
  // The default: the regions' own start plus the reinforcements the bigger map asked for (docs/balance.md).
  standard: {
    // Nilfgaard: a wood at the Imperial Palace, so the Empire can build on its first turn (tested in
    // docs/balance.md: one more soldier everywhere tipped it from 11% to 35% of bot games; a wood at
    // every lumber camp to 18%; this one wood to about 15%).
    // Aedirn is held by garrisons alone: no second set of buildings round Vengerberg (with it Nilfgaard
    // won 30% of bot games once its starting barracks stood in Vizima itself, not in Pontaria).
    marquise: { tokens: [['Vizima', 'wood']], second: false },
    // Redania: every garrison is one stronger (with outposts in Oxenfurt and Ard Carraigh as well it
    // won 20% of bot games; this about 15%).
    eyrie: { each: 1 },
  },
  // The regions' start alone (the first playable pass).
  plain: {},
};

// With quests (opts.quests, Matthew 8 Dec 2026) Nilfgaard starts stronger, to match Redania holding most of
// its Conquest from the first turn (Radovid is the defender of the North; the Emperor needs the reach).
export const QUEST_START = { marquise: { soldiers: { Vizima: 2, Pontaria: 2 } } };
/** The scenario's entry for faction f in this game (the named or given scenario, plus opts.startAdd). */
export function scenarioFor(s, f) {
  if (!s.opts || s.opts.map !== 'continent') return {};
  const sc = s.opts.scenario; const base = typeof sc === 'object' && sc ? sc : SCENARIOS[sc || 'standard'] || {};
  const q = s.opts.quests && s.opts.questStart === true ? QUEST_START[f] || {} : {}; // test option questStart: true (off since the Conquest planner: it cost Redania Tretogor)
  const a = { ...(base[f] || {}), ...q, ...((s.opts.startAdd || {})[f] || {}) };
  if (q.soldiers && base[f] && base[f].soldiers) a.soldiers = { ...base[f].soldiers, ...q.soldiers, ...(((s.opts.startAdd || {})[f] || {}).soldiers || {}) };
  if (q.tokens && base[f] && base[f].tokens) a.tokens = [...base[f].tokens, ...q.tokens];
  return a;
}
const hubId = (name) => { const i = (THEME.names || []).indexOf(name); return i >= 0 ? i : CLEARINGS.findIndex((c) => c.hub === name); };

/** Lay the chosen scenario on the board after every faction's own setup (campaign only). */
export function applyScenario(s) {
  if (!s.opts || s.opts.map !== 'continent') return;
  for (const p of s.players) {
    const f = p.f; const a = scenarioFor(s, f);
    if (!Object.keys(a).length) continue;
    const put = (cid, n) => { n = Math.min(n, supplyOf(s, f)); if (cid >= 0 && n > 0) C(s, cid).w[f] = (C(s, cid).w[f] || 0) + n; };
    if (a.each) for (const c of s.board) if (c.w[f] > 0) put(c.id, a.each);
    for (const [hub, n] of Object.entries(a.soldiers || {})) put(hubId(hub), n);
    for (const [hub, t] of a.build || []) {
      const c = C(s, hubId(hub)); if (!c) continue;
      const i = c.b.indexOf(null); if (i < 0) continue;
      c.b[i] = { t, f };
    }
    for (const [hub, t] of a.tokens || []) { const c = C(s, hubId(hub)); if (c) c.tok.push({ t, f }); }
    if (a.wood && f === 'marquise') for (const c of s.board) for (const b of c.b) if (b && b.f === 'marquise' && b.t === 'sawmill') c.tok.push({ t: 'wood', f: 'marquise' });
    if (a.cards) draw(s, f, a.cards);
    if (a.vp) P(s, f).vp += a.vp;
  }
  log(s, 'The armies take the field.');
}
