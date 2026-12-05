// Shared pieces for the campaign's new factions (guilds.js, church.js, mahakam.js, skellige.js):
// action builders that read the same as the base factions' and a few bot helpers.
import { noteScore, P, C, cname, fname, warriors, enemiesIn, countOnMap, openSlots, rules, suitOf, matches, cardLabel, moveActions } from './engine.js';
import { monsterTarget } from './monsters.js';
import { battleValue, scoreMove, cardValue } from './aiutil.js';

/** Battles where f has soldiers (and, for the Skellige Jarl, where he stands). */
export function battleActs(s, f, where = null, group = 'Battle') {
  const acts = [];
  for (const c of s.board) {
    if (where ? !where(c.id) : !warriors(s, c.id, f)) continue;
    for (const d of enemiesIn(s, c.id, f)) acts.push({ type: 'battle', cid: c.id, def: d, path: [{ v: group, label: group }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: d, label: `Attack ${fname(d)}` }] });
    const mt = monsterTarget(s, c.id); if (mt) acts.push({ type: 'battle', cid: c.id, def: 'monster', path: [{ v: group, label: group }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'monster', label: mt.label }] });
  }
  return acts;
}
export const moveActs = (s, f, group = 'Move') => moveActions(s, f, group);
/** Regions f rules with a free building space. */
export const buildable = (s, f) => s.board.filter((c) => rules(s, c.id, f) && openSlots(s, c.id) > 0).map((c) => c.id);
export const cardsFor = (s, f, suit) => P(s, f).hand.filter((c) => matches(c, suit));
export const cardOpt = (c) => ({ v: 'k' + c.id, label: cardLabel(c), card: c.id, bySuit: true });
export const count = (s, f, t) => countOnMap(s, f, t);
export const onMap = (s, f, t) => s.board.filter((c) => c.b.some((b) => b && b.f === f && b.t === t) || c.tok.some((k) => k.f === f && k.t === t)).map((c) => c.id);

// ---- bots ----
/** The best action by a scoring function; ends the phase when nothing scores above `floor`. */
export function bestOf(actions, score, floor = 0.3) {
  let best = actions.find((a) => a.end); let bv = floor;
  for (const a of actions) { if (a.end) continue; const v = score(a); noteScore(a, v); if (v > bv) { bv = v; best = a; } }
  return best;
}
/** A general score for the actions every faction shares: moves, battles, crafting. */
export function commonScore(s, f, a) {
  if (a.type === 'move') return scoreMove(s, f, a);
  if (a.type === 'battle') return battleValue(s, f, a.def, a.cid);
  if (a.type === 'craft') { const c = P(s, f).hand.find((k) => k.id === a.card); return c ? 0.6 + (cardValue(s, f, c) - 1) * 0.8 : -1; }
  return -1;
}
export const lowestCardAct = (s, f, acts) => acts.map((a) => [a, P(s, f).hand.find((c) => c.id === a.card)]).filter(([, c]) => c).sort((x, y) => cardValue(s, f, x[1]) - cardValue(s, f, y[1]))[0]?.[0];
export { suitOf, warriors, C };
