// Shared heuristics for the bots.
import { proposed, fortAt } from './proposals.js';
import { tretogorWalls } from './quests.js';
import { monsterBattleValue, monsterAt, monsterPower } from './monsters.js';
import { CARD_INFO, ADJ, EYRIE, RULES, CLEARINGS, GUILDS } from './data.js';
import { THEME } from './theme.js';
import { battleBonus } from './treasury.js';
import { pactBetween, commissionBonus } from './deals.js';
import { P, C, warriors, hasPieces, rules, ruler, undamaged, suitOf, enemiesIn, crafted, vbAt, pawns, countOnMap, seaPath, sailsFree, seaCards, palaceFixed } from './engine.js';
import { goalMove, goalBattle } from './goals.js';
import { allied } from './relations.js';

export function cardValue(s, f, c) {
  const info = CARD_INFO[c.key];
  let v = 1;
  if (c.key === 'ambush') v = 3;
  else if (c.key === 'dominance') v = 1.5;
  else if (info.kind === 'item') v = 1 + info.vp * 0.6;
  else if (info.kind === 'favor') v = 2.5;
  else if (info.kind === 'persistent') v = 1.5;
  if (c.suit === 'bird') v += 1;
  if (f === 'marquise' && c.suit === 'bird') v += 0.5;
  if (f === 'eyrie' && c.suit === 'bird') v += 1;
  return v;
}

export function lowestCard(s, f, cards) {
  return cards.slice().sort((a, b) => cardValue(s, f, a) - cardValue(s, f, b))[0];
}

export function strength(s, cid, f) {
  if (f === 'vagabond') { const w = pawns(s).find((x) => x.loc.k === 'c' && x.loc.id === cid); return w ? w.items.filter((i) => i.t === 'sword' && !i.d).length : 0; }
  return warriors(s, cid, f);
}

// Expected value of attacking `def` in cid as `att` (rough).
// The newer threat sense is Witcher-only for now, so Root's bot balance stays as it was (test option oldThreat).
const oldThreat = (s) => !!(s.opts && (s.opts.oldThreat ?? s.opts.ruleset !== 'witcher'));
// Points a faction scores every turn without doing anything (Redania's outposts each Dusk).
export function income(s, f) { return f === 'eyrie' ? (EYRIE.roostVP[countOnMap(s, 'eyrie', 'roost')] || 0) : 0; }
// How dangerous a faction looks: its score plus a couple of turns of income.
export function threat(s, f) { const p = P(s, f); if (oldThreat(s)) return p.vp; return p.vp + 2.5 * income(s, f); }
export function battleValue(s, att, def, cid) {
  if (allied(s, att, def)) return -99; // allies never fight
  return battleValueRaw(s, att, def, cid) - (pactBetween(s, att, def) ? 4 : 0) + goalBattle(s, att, def, cid) + commissionBonus(s, att, def, cid) - quasiAlly(s, att, def); // keep your word unless it's really worth it; campaign aims (goals.js)
}
// Campaign: the Scoia'tael (armed by the Emperor) and Mahakam (trading with the South) hold back from
// Nilfgaard unless it runs away with the game (opts.nilFriends, new campaigns).
const NIL_FRIENDS = ['alliance', 'mahakam'];
function quasiAlly(s, att, def) {
  if (!s.opts.nilFriends || def !== 'marquise' || !NIL_FRIENDS.includes(att)) return 0;
  const nil = P(s, 'marquise').vp; const top = Math.max(...s.players.filter((p) => p.f !== 'marquise').map((p) => p.vp));
  return nil > top + 10 ? 0 : 2;
}
function battleValueRaw(s, att, def, cid) {
  if (def === 'monster') return monsterBattleValue(s, att, cid);
  const a = strength(s, cid, att); const d = strength(s, cid, def);
  if (att !== 'vagabond' && a === 0) return -99;
  let eHi = 2.125; let eLo = 0.875;
  let aHits = def === 'alliance' ? Math.min(eLo, a) : Math.min(eHi, a);
  let dHits = def === 'alliance' ? Math.min(eHi, d) : Math.min(eLo, d);
  if (d === 0) aHits += 1;
  if (att === 'eyrie' && P(s, 'eyrie').ey.leader === 'commander') aHits += 1;
  if (P(s, def).hand.length >= 3 && def !== 'vagabond') dHits += 0.4; // ambush risk
  if (def === 'marquise' && d > 0 && fortAt(s, cid) && proposed(s, 'nilForts')) dHits += 1; // a fort's crossbowmen
  if (def === 'eyrie' && d > 0 && tretogorWalls(s, cid)) dHits += 1; // Tretogor's walls (quests)
  { const tb = battleBonus(s, att, def, cid, true); aHits += tb.a; dHits += tb.d; } // forts and upgrades (treasury.js)
  if (def === 'guilds' && d > 0 && GUILDS.walls && THEME.start && cid === THEME.start.guildsHome) dHits += GUILDS.walls; // Novigrad's walls
  const c = C(s, cid);
  const blds = c.b.filter((b) => b && b.f === def).length + c.tok.filter((t) => t.f === def && !palaceFixed(s, t)).length;
  let gain = 0;
  if (def === 'vagabond') gain = Math.min(aHits, undamaged(s).length) * 0.9;
  else {
    const killW = Math.min(aHits, d);
    const left = Math.max(0, aHits - d);
    // Sympathy tokens are worth less to knock out: each one triggers Outrage and
    // hands the Alliance a supporter, which is exactly what fuels their revolts.
    const symp = def === 'alliance' ? c.tok.filter((t) => t.t === 'symp').length : 0;
    const hard = blds - symp;
    const hitHard = Math.min(left, hard); const hitSymp = Math.min(left - hitHard, symp);
    gain = killW * 1.0 + hitHard * 2.8 + hitSymp * 1.7;
    if (hitSymp && !hard && s.round <= 2) gain -= 0.6;
    // When the Alliance lead, every sympathy token cleared slows them (Witcher; with campHunt).
    if (hitSymp && campHunt(s) && allianceLead(s) > 0) gain += hitSymp * 0.8;
  }
  const loss = att === 'vagabond' ? dHits * 1.2 : dHits * 1.0;
  let v = gain - loss;
  // Pile on whoever is running away with the game, counting points they score every turn without
  // lifting a finger (Redania's outposts) and how close they are to winning.
  if (gain > 0) {
    const others = s.players.filter((p) => p.f !== def);
    const avg = others.reduce((t, p) => t + threat(s, p.f), 0) / Math.max(1, others.length);
    const lead = threat(s, def) - avg;
    if (lead > 2) v += Math.min(oldThreat(s) ? 2.5 : 3.5, lead * (oldThreat(s) ? 0.15 : 0.2));
    const goal = (s.opts && s.opts.winVP) || RULES.winVP;
    if (!(oldThreat(s)) && P(s, def).vp >= goal * 0.7) v += 1;
    // Knocking out an outpost cuts Redania's income for every turn to come.
    if (def === 'eyrie' && !(oldThreat(s)) && c.b.some((b) => b && b.f === 'eyrie' && b.t === 'roost') && aHits > d) v += 0.4 * income(s, 'eyrie');
  }
  if (def === 'marquise' && woodDeny(s) && aHits > d) {
    // Wood lying in a clearing with no Marquise warriors is easy pickings; sawmills are the source.
    const wood = c.tok.filter((k) => k.f === 'marquise' && k.t === 'wood').length;
    const mills = c.b.filter((b) => b && b.f === 'marquise' && b.t === 'sawmill').length;
    if (d === 0 && wood) v += denyK(s) * Math.min(wood, aHits) * 0.6;
    if (mills && aHits > d) v += denyK(s) * 0.5;
  }
  if (def === 'alliance' && att !== 'alliance' && aHits > d) {
    const sympHere = c.tok.some((t) => t.f === 'alliance' && t.t === 'symp');
    // An insurgency token beside your own buildings is a revolt waiting to happen: it would wipe out
    // every piece you have there. Clearing it is worth the Outrage card (test option revoltGuard: false).
    const mine = att === 'vagabond' ? 0 : c.b.filter((b) => b && b.f === att).length;
    if (sympHere && mine && revoltRisk(s) && !(s.opts && s.opts.revoltGuard === false)) v += 1.5 + mine * 1.2 + Math.min(warriors(s, cid, att), 4) * 0.2;
    // When the Alliance lead, their bases are the target: each one also costs them points (campLoss).
    if (campHunt(s) && c.b.some((b) => b && b.f === 'alliance' && b.t === 'base') && allianceLead(s) > 0) v += 1.5 + ((s.opts.campLoss ?? s.opts.ruleset === 'witcher') ? 0.5 * sympOfSuit(s, cid) : 0);
  }
  if (att === 'vagabond' && P(s, 'vagabond').vb.rel[def] !== 'hostile' && d > 0) v -= 1.5;
  return v;
}
// ---- Denying the Marquise wood (option woodDeny) ----
export function woodDeny(s) { return !!(s.opts && (s.opts.woodDeny ?? (s.opts.ruleset === 'witcher' && s.opts.map !== 'continent'))) && s.players.some((p) => p.f === 'marquise'); } // not in the campaign: seven bots denying wood buried Nilfgaard // Root keeps the old bots for now
const openSlotsAt = (s, cid) => C(s, cid).b.filter((b) => b === null).length;
// The most wood the Marquise could bring to one place they could build, if clearing `cut` were no longer theirs.
function woodPower(s, cut) {
  const ok = (id) => id !== cut && ruler(s, id) === 'marquise';
  const seen = new Set(); let best = 0;
  for (const c of s.board) {
    if (seen.has(c.id) || !ok(c.id)) continue;
    const q = [c.id]; seen.add(c.id); let wood = 0; let slot = false;
    while (q.length) {
      const x = q.shift(); const cx = C(s, x);
      wood += cx.tok.filter((k) => k.f === 'marquise' && k.t === 'wood').length;
      if (cx.b.some((b) => b === null)) slot = true;
      for (const y of ADJ[x]) if (!seen.has(y) && ok(y)) { seen.add(y); q.push(y); }
    }
    if (slot) best = Math.max(best, wood);
  }
  return best;
}
// How much the others care: more when the Marquise lead, less when they trail.
function denyK(s) {
  const others = s.players.filter((p) => p.f !== 'marquise');
  const avg = others.reduce((a, p) => a + threat(s, p.f), 0) / Math.max(1, others.length);
  const lead = threat(s, 'marquise') - avg;
  if (lead < -2) return 0; // they're behind: leave them be
  return Math.max(0.4, Math.min(1.8, 0.9 + lead * 0.12));
}
// Can the Alliance revolt soon? Two supporters (matching suit, unseen to others) is the price; count any two.
function revoltRisk(s) { const a = s.players.find((p) => p.f === 'alliance'); return !!(a && a.al && a.al.supporters.length >= 2); }
// Bots go after bases when the Alliance lead (Witcher ruleset; test option campHunt).
export function campHunt(s) { return !!(s.opts && (s.opts.campHunt ?? s.opts.ruleset === 'witcher')); }
export function allianceLead(s) {
  if (!s.players.some((p) => p.f === 'alliance')) return -99;
  const others = s.players.filter((p) => p.f !== 'alliance');
  return threat(s, 'alliance') - Math.max(...others.map((p) => threat(s, p.f)));
}
function sympOfSuit(s, cid) { const su = C(s, cid).b.find((b) => b && b.f === 'alliance' && b.t === 'base')?.suit; return s.board.filter((x) => CLEARINGS_SUIT(x.id) === su && x.tok.some((k) => k.f === 'alliance' && k.t === 'symp')).length; }
const CLEARINGS_SUIT = (id) => CLEARINGS[id].suit;

export function bestBattle(s, f, actions) {
  let best = null; let bv = -Infinity;
  for (const a of actions) {
    const v = battleValue(s, f, a.def, a.cid);
    if (v > bv) { bv = v; best = a; }
  }
  return { best, value: bv };
}

export function threatNear(s, cid, f) {
  let t = 0;
  for (const n of [cid, ...ADJ[cid]]) for (const p of s.players) if (p.f !== f && p.f !== 'vagabond') t = Math.max(t, warriors(s, n, p.f));
  return t;
}

export function scoreMove(s, f, m) {
  const from = m.from; const to = m.to; const n = m.n;
  const cur = warriors(s, from, f);
  const remain = cur - n;
  const tc = C(s, to);
  let v = 0;
  // Cut the Marquise's wood: taking rule of a clearing in their network (you can share it without a fight;
  // most warriors plus buildings rules) splits the wood from the places they could build.
  if (woodDeny(s) && f !== 'marquise' && f !== 'vagabond' && rules(s, to, 'marquise')) {
    const theirs = (tc.w.marquise || 0) + tc.b.filter((b) => b && b.f === 'marquise').length;
    const mine = warriors(s, to, f) + n + tc.b.filter((b) => b && b.f === f).length;
    if (mine > theirs || (mine === theirs && f === 'eyrie')) {
      const cut = woodPower(s, null) - woodPower(s, to);
      v += denyK(s) * (cut * 0.7 + (openSlotsAt(s, to) ? 0.3 : 0));
    }
  }
  // Marching into a sympathetic clearing costs a card to the Alliance (Outrage).
  const sympTo = f !== 'alliance' && tc.tok.some((t) => t.t === 'symp');
  if (sympTo) v -= campHunt(s) && allianceLead(s) > 0 ? 0.6 : 1.3; // a card to the leader matters less than stopping them
  if (sympTo && f !== 'vagabond') {
    // ...unless it's beside your own buildings, where a revolt would wipe them out: get warriors there to clear it.
    const mineTo = tc.b.filter((b) => b && b.f === f).length;
    if (mineTo && revoltRisk(s) && !(s.opts && s.opts.revoltGuard === false) && warriors(s, to, f) === 0) v += 1.6 + mineTo * 0.6;
    // ...or a base, when the Alliance lead.
    if (campHunt(s) && tc.b.some((b) => b && b.f === 'alliance' && b.t === 'base') && allianceLead(s) > 0 && warriors(s, to, f) + n > warriors(s, to, 'alliance')) v += 1.8;
  }
  // A monster bites whoever walks in, unless they come to kill it.
  const mon = monsterAt(s, to);
  if (mon) v -= n >= 2 ? 0.2 : 0.4 * monsterPower(mon);
  let enemyMax = 0; let enemyBld = 0;
  for (const p of s.players) {
    if (p.f === f || p.f === 'vagabond') continue;
    enemyMax = Math.max(enemyMax, warriors(s, to, p.f));
    enemyBld += tc.b.filter((b) => b && b.f === p.f).length + tc.tok.filter((t) => t.f === p.f).length;
  }
  const after = warriors(s, to, f) + n;
  if (enemyBld && after > enemyMax) v += 1.2 + enemyBld * 0.6;
  if (ruler(s, to) !== f && after > enemyMax) v += 0.9;
  if (warriors(s, to, f) === 0 && enemyMax === 0) v += 0.4;
  const ownB = C(s, from).b.filter((b) => b && b.f === f).length + C(s, from).tok.filter((t) => t.f === f).length;
  if (ownB) {
    const threat = threatNear(s, from, f);
    if (remain <= threat) v -= 1.0 + ownB * 0.5;
    if (remain === 0) v -= 2;
  }
  if (remain === 0 && !ownB) v -= 0.2;
  // Crossing the sea costs a card or soldiers, unless you're Skellige or in a pact with them.
  if (seaPath(from, to) && !sailsFree(s, f)) v -= seaCards(s, f, from, to).length ? 0.5 : 0.4 + n * 0.25;
  // On the big campaign map, empty land is everywhere: don't trade rule of one region for another
  // (bots walked one soldier back and forth), and builders look for room to build.
  if (s.opts && s.opts.map === 'continent') {
    if (remain === 0 && ruler(s, from) === f) v -= 1.0;
    if (['marquise', 'eyrie', 'church', 'guilds', 'mahakam', 'skellige'].includes(f) && ruler(s, to) !== f && after > enemyMax) v += openSlotsAt(s, to) * (f === 'church' ? 0.6 : 0.25);
  }
  if (n === 1 && after <= enemyMax) v -= 0.5;
  // Never undo a move made earlier this turn: bots used to march a soldier there and back (test option oldMarch).
  if (!(s.opts && s.opts.oldMarch) && s.ts && s.ts.moved && s.ts.moved.includes(`${f}:${to}>${from}`)) v -= 3;
  // Prefer moving surplus, not everything.
  v -= Math.abs(n - Math.max(1, cur - 1)) * 0.05;
  v += goalMove(s, f, m); // campaign aims (goals.js)
  return v;
}

export function bestMove(s, f, moves) {
  let best = null; let bv = -Infinity;
  for (const m of moves) { const v = scoreMove(s, f, m); if (v > bv) { bv = v; best = m; } }
  return { best, value: bv };
}

// Default answers to prompts posed to a bot.
export function genericAnswer(s, f, prompt) {
  const o = prompt.options;
  switch (prompt.type) {
    case 'ambush': case 'counterAmbush': return o.find((x) => x.id !== 'no')?.id;
    case 'sappers': return 'yes';
    case 'brutal': return 'yes';
    case 'armorers': return prompt.incoming >= 2 || f === 'vagabond' ? 'yes' : 'no';
    case 'royalClaim': return prompt.n >= 4 ? 'yes' : 'no';
    case 'fieldHospital': {
      if (prompt.n < 2) return 'no';
      const cards = o.filter((x) => x.id !== 'no').map((x) => P(s, f).hand.find((c) => c.id === x.id));
      const low = lowestCard(s, f, cards);
      return cardValue(s, f, low) <= 1.6 || prompt.n >= 3 ? low.id : 'no';
    }
    case 'seaCrossing': { // pay with the card worth least, if it's worth less than the soldiers at risk
      const cs = o.filter((x) => x.card !== undefined).map((x) => [x, P(s, f).hand.find((c) => c.id === x.card)]).filter(([, c]) => c);
      cs.sort((a, b) => cardValue(s, f, a[1]) - cardValue(s, f, b[1]));
      if (cs.length && (prompt.n >= 2 || f === 'vagabond' || cardValue(s, f, cs[0][1]) < 1.5)) return cs[0][0].id;
      return 'run';
    }
    case 'outrage': case 'discard': {
      const cards = o.map((x) => P(s, f).hand.find((c) => c.id === x.id)).filter(Boolean);
      return lowestCard(s, f, cards)?.id;
    }
    case 'standDeliver': {
      const pl = o.filter((x) => x.id !== 'no');
      return pl.sort((a, b) => P(s, b.id).vp - P(s, a.id).vp)[0].id;
    }
    case 'burrowBank': return o.slice().sort((a, b) => P(s, a.id).vp - P(s, b.id).vp)[0].id;
    case 'hitChoice': {
      const order = ['wood', 'symp', 'sawmill', 'recruiter', 'workshop', 'roost', 'base', 'keep'];
      return o.slice().sort((a, b) => order.findIndex((k) => a.label.includes(k)) - order.findIndex((k) => b.label.includes(k)))[0].id;
    }
    case 'commandWarren': {
      let best = 'no'; let bv = 0.5;
      for (const x of o) { if (x.id === 'no') continue; const [cid, d] = x.id.split(':'); const v = battleValue(s, f, d, +cid); if (v > bv) { bv = v; best = x.id; } }
      return best;
    }
    default: return undefined;
  }
}

export { rules, hasPieces, enemiesIn, crafted, suitOf };
