// Mahakam (built on Root's Underground Duchy). The dwarves under their Elder, with mines, forges and
// trading halls, and a road network under the map.
//   The Deep Halls: an off-map region only Mahakam may enter (p.ma.halls soldiers). Soldiers rise from
//   the Halls into any region with a shaft, or go down a shaft into the Halls.
//   Shafts (MAHAKAM.shafts) only go in regions in or by the mountains and hills (THEME.start.hills).
//   Dawn: 1 soldier into the Deep Halls, plus 1 for each forge.
//   Day: craft at trading halls, then MAHAKAM.actions assembly actions (move, rise, descend, battle,
//   recruit into the Halls, build, or dig), then each elder's own action once.
//     Build: spend a card of the region's type to put up a forge or a trading hall where Mahakam rules.
//     Dig: spend a card of the region's type to sink a shaft, then up to 4 soldiers rise there.
//   Dusk: win over one elder by revealing cards (as many as the elder's cost) that match regions
//   Mahakam rules (monster cards match anything); one of them is the elder's gift (spent), the rest stay
//   in hand. Each elder gives an action
//   every Day and a crown worth VP when won. Then the Banker and the Elder pay, draw 1 plus 1 for
//   each trading hall, discard down.
//   Price of Failure: losing a forge or trading hall sends the dearest elder home.
import { MAHAKAM } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, openSlots, warriors, battle, moveWarriors, craftActions, doCraft,
  commonDaylightActions, applyCommon, birdsongCommon, draw, discardDown, endAction, suitOf, addVP, fx, step, supplyOf,
  rules, matches, cardLabel, spend, moveActions, countOnMap,
  minor,
} from './engine.js';
import { THEME } from './theme.js';
import { genericAnswer, scoreMove, cardValue, threatNear } from './aiutil.js';
import { goalRally } from './goals.js';
import { battleActs, bestOf, commonScore } from './kit.js';

const shafts = (s) => s.board.filter((c) => c.tok.some((t) => t.f === 'mahakam' && t.t === 'shaft')).map((c) => c.id);
const hilly = (cid) => !!(THEME.start && THEME.start.hills && THEME.start.hills.includes(cid));
const elderOf = (k) => MAHAKAM.elders.find((e) => e.k === k);
// Lean scoring (Matthew, Dec 2026; opts.mahakamLean, new campaign games): Mahakam scores only for its
// forges and trading halls and for council crowns. The Banker pays gold, the Elder gives one more
// assembly action, and Deep Veins musters dwarves, none of them points.
export const lean = (s) => !!(s.opts && s.opts.mahakamLean);
export const crownOf = (s, e) => (lean(s) ? Math.round(e.crown * (minor(s, 'mahakam').crownK ?? MAHAKAM.leanCrownK ?? 1)) : e.crown); // x1.5 when trimmed (opts.minorTrim)
const elderText = (s, e) => (lean(s) && e.lean ? e.lean : e.text);

export async function setup(s) {
  const p = P(s, 'mahakam');
  p.ma = { halls: 2, elders: [] };
  const st = THEME.start || {};
  for (const [cid, n] of Object.entries((st.garrison && st.garrison.mahakam) || {})) C(s, +cid).w.mahakam = n;
  const home = st.mahakamHome;
  if (home !== undefined) { const c = C(s, home); const i = c.b.indexOf(null); if (i >= 0) c.b[i] = { t: 'citadel', f: 'mahakam' }; c.tok.push({ t: 'shaft', f: 'mahakam' }); if (s.opts && s.opts.mahakamHold) c.tok.push({ t: 'hold', f: 'mahakam' }); }
  log(s, `Mahakam opens its gates${home !== undefined ? ` at ${cname(home)}` : ''}.`);
}

function assembly(s, kinds) {
  const p = P(s, 'mahakam'); const ma = p.ma; const acts = []; const want = (k) => !kinds || kinds.includes(k);
  if (want('move')) acts.push(...moveActions(s, 'mahakam', 'Move'));
  if (want('battle')) acts.push(...battleActs(s, 'mahakam'));
  if (want('rise') && ma.halls > 0) for (const cid of shafts(s)) for (let n = Math.min(4, ma.halls); n >= 1; n--) acts.push({ type: 'rise', cid, n, path: [{ v: 'Rise', label: 'Rise from the Deep Halls' }, { v: 'c' + cid, label: cname(cid), clearing: cid }, { v: 'n' + n, label: `${n} soldier${n > 1 ? 's' : ''}` }] });
  if (want('descend')) for (const cid of shafts(s)) if (warriors(s, cid, 'mahakam')) acts.push({ type: 'descend', cid, path: [{ v: 'Descend', label: 'Go down into the Deep Halls' }, { v: 'c' + cid, label: cname(cid), clearing: cid }] });
  if (want('recruit') && supplyOf(s, 'mahakam') > 0) acts.push({ type: 'recruit', path: [{ v: 'Recruit', label: 'Recruit into the Deep Halls' }] });
  if (want('build')) for (const c of s.board) {
    if (!rules(s, c.id, 'mahakam') || openSlots(s, c.id) <= 0) continue;
    for (const t of ['citadel', 'market']) {
      if (countOnMap(s, 'mahakam', t) >= MAHAKAM[t + 's']) continue;
      for (const k of p.hand.filter((x) => matches(x, suitOf(c.id)))) acts.push({ type: 'build', bt: t, cid: c.id, card: k.id, path: [{ v: 'Build', label: 'Build' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: t, label: t === 'citadel' ? 'A forge (more soldiers)' : 'A trading hall (more cards)' }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
    }
  }
  if (want('dig') && shafts(s).length < MAHAKAM.shafts) for (const c of s.board) {
    if (!hilly(c.id) || c.tok.some((t) => t.t === 'shaft')) continue;
    const free = kinds && kinds.includes('dig') && kinds.length === 1 && s.ts.engineer; // the Engineer digs without a card
    const cards = free ? [{ id: -1 }] : p.hand.filter((x) => matches(x, suitOf(c.id)));
    for (const k of cards) acts.push({ type: 'dig', cid: c.id, card: k.id, path: [{ v: 'Dig', label: 'Sink a shaft' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, ...(k.id >= 0 ? [{ v: 'k' + k.id, label: cardLabel(k), card: k.id }] : [])] });
  }
  return acts;
}

async function doAssembly(s, a) {
  const ma = P(s, 'mahakam').ma;
  if (a.type === 'move') await moveWarriors(s, 'mahakam', a.from, a.to, a.n);
  else if (a.type === 'battle') await battle(s, 'mahakam', a.def, a.cid);
  else if (a.type === 'rise') { ma.halls -= a.n; C(s, a.cid).w.mahakam = (C(s, a.cid).w.mahakam || 0) + a.n; log(s, `${a.n} dwarves come up from the Deep Halls in ${cname(a.cid)}.`); await fx(s, { k: 'recruit', f: 'mahakam', cids: [a.cid] }); }
  else if (a.type === 'descend') { const n = warriors(s, a.cid, 'mahakam'); C(s, a.cid).w.mahakam = 0; ma.halls += n; log(s, `${n} dwarves go down into the Deep Halls from ${cname(a.cid)}.`); }
  else if (a.type === 'recruit') { ma.halls++; log(s, 'Mahakam musters a dwarf in the Deep Halls.'); }
  else if (a.type === 'build') {
    spend(s, 'mahakam', a.card); const n = countOnMap(s, 'mahakam', a.bt); const c = C(s, a.cid);
    c.b[c.b.indexOf(null)] = { t: a.bt, f: 'mahakam' };
    log(s, `Mahakam builds a ${a.bt === 'citadel' ? 'forge' : 'trading hall'} in ${cname(a.cid)}.`); await fx(s, { k: 'build', f: 'mahakam', cid: a.cid });
    addVP(s, 'mahakam', (a.bt === 'citadel' ? (lean(s) ? (minor(s, 'mahakam').citadelVP || MAHAKAM.leanCitadelVP) : MAHAKAM.citadelVP) : (lean(s) ? (minor(s, 'mahakam').marketVP || MAHAKAM.leanMarketVP) : MAHAKAM.marketVP))[n], a.bt === 'citadel' ? 'forge' : 'trading hall');
  } else if (a.type === 'dig') {
    if (a.card >= 0) spend(s, 'mahakam', a.card);
    C(s, a.cid).tok.push({ t: 'shaft', f: 'mahakam' }); log(s, `Mahakam sinks a shaft in ${cname(a.cid)}.`);
    const n = Math.min(4, ma.halls); if (n) { ma.halls -= n; C(s, a.cid).w.mahakam = (C(s, a.cid).w.mahakam || 0) + n; log(s, `${n} dwarves come up the new shaft.`); }
    await fx(s, { k: 'build', f: 'mahakam', cid: a.cid });
  }
}

export async function turn(s) {
  const p = P(s, 'mahakam'); const ma = p.ma;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'mahakam');
  const n0 = Math.min(supplyOf(s, 'mahakam'), 1 + countOnMap(s, 'mahakam', 'citadel'));
  if (n0 > 0) { ma.halls += n0; log(s, `${n0} dwarves muster in the Deep Halls.`); }
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  let left = MAHAKAM.actions;
  for (let n = 0; n < 40; n++) {
    const acts = [...craftActions(s, 'mahakam'), ...commonDaylightActions(s, 'mahakam')];
    if (left > 0) acts.push(...assembly(s));
    for (const k of ma.elders) {
      const e = elderOf(k); if ((s.ts.elderUsed || []).includes(k) || ['bank', 'draw'].includes(e.act) || (e.act === 'elder' && !lean(s))) continue;
      s.ts.engineer = e.act === 'dig';
      const kinds = e.act === 'elder' ? null : [e.act]; // the Elder (lean scoring): any assembly action
      for (const a of assembly(s, kinds)) acts.push({ ...a, elder: k, path: [{ v: 'E' + k, label: `${e.name}: ${e.act === 'elder' ? 'any action' : e.act}` }, ...a.path.slice(1)] });
      s.ts.engineer = false;
    }
    acts.push(endAction('End the Day'));
    const a = await chooseAction(s, 'mahakam', acts, `Mahakam Day: ${left} assembly action${left === 1 ? '' : 's'} left`, { daylight: true, left });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'mahakam', a)) continue;
    if (a.type === 'craft') { await doCraft(s, 'mahakam', a.card); continue; }
    if (a.elder) (s.ts.elderUsed ||= []).push(a.elder); else left--;
    await doAssembly(s, a);
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  if (ma.elders.includes('brewmaster')) draw(s, 'mahakam', 1);
  if (ma.elders.includes('banker') && !lean(s)) { const m = Math.floor(countOnMap(s, 'mahakam', 'market') / (MAHAKAM.bankEvery || 2)); if (m) addVP(s, 'mahakam', m, 'the Banker'); }
  // Mahakam's mines: each shaft in a region the dwarves rule yields ore worth MAHAKAM.mineVP at Dusk.
  if (MAHAKAM.mineVP) { const m = Math.floor(shafts(s).filter((cid) => rules(s, cid, 'mahakam')).length * MAHAKAM.mineVP); if (m) addVP(s, 'mahakam', m, 'the mines'); }
  if (ma.elders.includes('elder') && !lean(s)) addVP(s, 'mahakam', MAHAKAM.elderVP || 1, 'the Elder');
  // win over an elder
  const ruled = new Set(s.board.filter((c) => rules(s, c.id, 'mahakam')).map((c) => suitOf(c.id)));
  const usable = p.hand.filter((c) => c.suit === 'bird' || ruled.has(c.suit)).length;
  const can = MAHAKAM.elders.filter((e) => !ma.elders.includes(e.k) && e.cost <= usable);
  if (can.length) {
    const k = await ask(s, 'mahakam', { type: 'elder', text: `Win over an elder of the Council (you can show ${usable} matching card${usable === 1 ? '' : 's'}).`, options: [...can.map((e) => ({ id: e.k, label: `${e.name} (${e.cost} cards, ${crownOf(s, e)} VP): ${elderText(s, e)}` })), { id: 'no', label: 'Not this turn' }] });
    if (k !== 'no') {
      const e = elderOf(k); ma.elders.push(k); log(s, `${e.name} joins the Council of Mahakam.`); if (!(ma.crowned ||= []).includes(k)) { ma.crowned.push(k); addVP(s, 'mahakam', crownOf(s, e), 'council crown'); } // a crown is scored once: an elder sent home and won back brings none
      // one of the cards shown is given as a gift to the elder (the rest go back to hand)
      const gift = p.hand.filter((c) => c.suit === 'bird' || ruled.has(c.suit)).sort((x, y) => cardValue(s, 'mahakam', x) - cardValue(s, 'mahakam', y))[0];
      if (gift) spend(s, 'mahakam', gift.id);
    }
  }
  draw(s, 'mahakam', 1 + countOnMap(s, 'mahakam', 'market'));
  await discardDown(s, 'mahakam');
}

// Price of Failure: a forge or trading hall lost sends the dearest elder home.
export async function buildingLost(s, cid, b, by) {
  if (b.f !== 'mahakam' || !['citadel', 'market'].includes(b.t) || !by || by === 'mahakam') return;
  const ma = P(s, 'mahakam').ma; if (!ma.elders.length) return;
  const k = ma.elders.slice().sort((x, y) => elderOf(y).cost - elderOf(x).cost)[0];
  ma.elders.splice(ma.elders.indexOf(k), 1);
  log(s, `Price of Failure: ${elderOf(k).name} leaves the Council of Mahakam.`);
}

// ---------------- AI ----------------
export const ai = {
  answer(s, prompt) {
    if (prompt.type === 'elder') { const o = prompt.options.filter((x) => x.id !== 'no'); const pick = o.sort((a, b) => elderOf(b.id).cost - elderOf(a.id).cost)[0]; return pick ? pick.id : 'no'; }
    return genericAnswer(s, 'mahakam', prompt);
  },
  pickAction(s, actions) {
    const p = P(s, 'mahakam'); const ma = p.ma;
    return bestOf(actions, (a) => {
      const ck = a.card !== undefined && a.card >= 0 ? p.hand.find((k) => k.id === a.card) : null; const cardCost = ck ? cardValue(s, 'mahakam', ck) * 0.4 : 0;
      if (a.type === 'build') return 3.2 + (a.bt === 'citadel' ? (countOnMap(s, 'mahakam', 'citadel') <= countOnMap(s, 'mahakam', 'market') ? 0.4 : 0) : 0.2) - threatNear(s, a.cid, 'mahakam') * 0.2 - cardCost;
      if (a.type === 'dig') return 2.2 + Math.min(4, ma.halls) * 0.3 - cardCost;
      if (a.type === 'rise') return goalRally(s, 'mahakam', a.cid) + (ma.halls >= 2 ? 1 + a.n * 0.25 + (C(s, a.cid).b.some((b) => b && b.f === 'mahakam') ? 0.4 : 0) - (a.n < Math.min(4, ma.halls) ? 0.3 : 0) : 0.2);
      if (a.type === 'recruit') return 1.1;
      if (a.type === 'descend') return -1;
      if (a.type === 'move') return scoreMove(s, 'mahakam', a);
      return commonScore(s, 'mahakam', a);
    }, 0.4);
  },
};
