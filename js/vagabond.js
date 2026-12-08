import { monsterTarget, monsterAt, monsterPower, huntHook, witcherCoin } from './monsters.js';
import { setWorkedFor, bountiesAt, pactBetween, openJobs, claimJob, jobName, settleRuinContract } from './deals.js';
import { VAGABOND, ADJ, FORESTS, QUESTS, CARD_INFO } from './data.js';
import { THEME } from './theme.js';
import { hasUp } from './treasury.js';
import { inFlight, kaerMorhen, questsOn, vesemirFalls, newRealm } from './quests.js';
import { lairsOn, lairsIn, seaLairsAt, lairName, fightLair, lairValue } from './lairs.js';
import {
  P, C, ask, chooseAction, log, cname, fname, warriors, enemiesIn, battle, craftActions, doCraft, commonDaylightActions,
  applyCommon, birdsongCommon, commandWarren, draw, discardDown, endAction, cardLabel, matches, suitOf, step, takeFromHand,
  addVP, shuffle, rint, ready, undamaged, pawns, usePawn, trio, vbItems, applyHits, hasPieces, forestName, outrage, tokensOf, has, fx, vbAllies, seaPath, seaCrossing, noteScore, TRACE,
} from './engine.js';
import { genericAnswer, battleValue, cardValue, lowestCard } from './aiutil.js';
import { K as CK, ORIGIN as CO } from '../campaign/map-data.js';

const TRACK = VAGABOND.trackItems;
const loc = (s) => P(s, 'vagabond').vb.loc;
const here = (s) => (loc(s).k === 'c' ? loc(s).id : null);

export async function setup(s, opts = {}) {
  const p = P(s, 'vagabond');
  const ch = opts.vbChar || 'thief';
  p.vb = { char: ch, items: VAGABOND.characters[ch].items.map((t) => ({ t, x: false, d: false })), loc: null, rel: {}, aid: {}, quests: [], done: [] };
  for (const o of s.players) if (o.f !== 'vagabond') { p.vb.rel[o.f] = 0; p.vb.aid[o.f] = 0; }
  // ruins
  const items = shuffle(s, VAGABOND.ruinItems.slice());
  const ruins = s.board.filter((c) => c.b.some((b) => b && b.t === 'ruin')).map((c) => c.id);
  ruins.forEach((cid, i) => { s.ruinItems[cid] = [items[i]]; });
  // quests
  s.questDeck = shuffle(s, QUESTS.map((q, i) => ({ id: i, suit: q[0], name: q[1], req: q[2] })));
  p.vb.quests = s.opts && s.opts.noQuests ? [] : s.questDeck.splice(0, 3); // noQuests (new campaigns): the witchers live by contracts, not the old Root quests
  if (s.opts && s.opts.trio && s.opts.map === 'continent') { trioSetup(s, p); return; }
  if (s.opts && s.opts.ruleset === 'witcher') { // the Witcher sets out from Kaer Morhen
    const home = THEME.start ? THEME.start.witcher : 1;
    p.vb.loc = { k: 'c', id: home };
    log(s, `The ${VAGABOND.characters[ch].name} sets out from ${cname(home)}.`);
    return;
  }
  const f = await ask(s, 'vagabond', { type: 'vbForest', text: 'Vagabond: choose a forest to start in.', options: FORESTS.map((x) => ({ id: x.id, label: forestName(x.id), forest: x.id })) });
  p.vb.loc = { k: 'f', id: f };
  log(s, `The ${VAGABOND.characters[ch].name} enters the woods in ${forestName(f)}.`);
}

const relLabel = (r) => (r === 'hostile' ? 'Hostile' : r === 'allied' ? 'Allied' : ['Indifferent', 'Friendly', 'Trusted'][r]);
export { relLabel };
const AIDS_NEEDED = [1, 2, 3];
const ADV_VP = [1, 2, 2];
// Aiding a faction (or, in the Witcher ruleset, buying from them) moves him along their track.
function advanceRelationship(s, f) {
  const v = P(s, 'vagabond').vb;
  const r = v.rel[f];
  if (r === 'allied') addVP(s, 'vagabond', 2, 'aiding an ally');
  else if (r !== 'hostile') {
    v.aid[f]++;
    if (v.aid[f] >= AIDS_NEEDED[r]) {
      v.aid[f] = 0;
      v.rel[f] = r === 2 ? 'allied' : r + 1;
      log(s, `The ${fname(f)} are now ${relLabel(v.rel[f])} with the Vagabond.`);
      addVP(s, 'vagabond', ADV_VP[r], 'relationship');
    }
  }
}
setWorkedFor(async (s, f) => advanceRelationship(s, f));

function forestNeighbours(fid) {
  const f = FORESTS[fid];
  return FORESTS.filter((g) => g.id !== fid && g.clearings.filter((c) => f.clearings.includes(c)).length >= 2).map((g) => g.id);
}
function slipTargets(s) {
  const l = loc(s);
  if (l.k === 'c') return [...ADJ[l.id].map((c) => ({ k: 'c', id: c })), ...FORESTS.filter((f) => f.clearings.includes(l.id)).map((f) => ({ k: 'f', id: f.id }))];
  return [...FORESTS[l.id].clearings.map((c) => ({ k: 'c', id: c })), ...forestNeighbours(l.id).map((f) => ({ k: 'f', id: f }))];
}
const locLabel = (l) => (l.k === 'c' ? cname(l.id) : forestName(l.id));

function hostileWarriorsAt(s, cid) {
  const v = P(s, 'vagabond').vb;
  return s.players.some((o) => o.f !== 'vagabond' && v.rel[o.f] === 'hostile' && warriors(s, cid, o.f) > 0);
}

function exhaust(s, t, n = 1) {
  for (const it of ready(s, t)) { if (n <= 0) break; it.x = true; n--; }
}

function capacity(s) { return 6 + 2 * undamaged(s, 'bag').length; }
function satchel(s) { return vbItems(s).filter((i) => !TRACK.includes(i.t)); }

function daylightActions(s) {
  const p = P(s, 'vagabond'); const v = p.vb;
  const acts = [];
  const cid = here(s);
  if (cid !== null) {
    const suit = suitOf(cid);
    // Move
    const boots = ready(s, 'boot').length;
    for (const to of ADJ[cid]) {
      const cost = 1 + (hostileWarriorsAt(s, to) ? 1 : 0);
      if (boots >= cost) acts.push({ type: 'move', to, cost, path: [{ v: 'Move', label: 'Move (boot)' }, { v: 't' + to, label: `${cname(to)}${cost > 1 ? ' (2 boots)' : ''}`, clearing: to }] });
      // The Witcher ruleset: Roach carries him one step a turn for free.
      // Three witchers: Geralt rides Roach and Ciri Blinks, one free move each; Vesemir walks.
      const free = !p.team ? 'Ride Roach (a free move)' : v.char === 'ranger' ? 'Ride Roach (a free move)' : v.char === 'thief' ? 'Blink (a free move)' : null;
      if (free && s.opts && s.opts.ruleset === 'witcher' && (s.ts[roachKey(s)] || 0) < (s.opts.roachMoves ?? 1) + (hasUp(s, 'vagabond', 'roach') ? 1 : 0) && boots >= cost - 1) acts.push({ type: 'move', to, cost: cost - 1, roach: true, path: [{ v: 'Roach', label: free }, { v: 't' + to, label: `${cname(to)}${cost > 1 ? ' (1 boot)' : ''}`, clearing: to }] });
    }
    // Battle
    if (ready(s, 'sword').length) for (const d of enemiesIn(s, cid, 'vagabond')) acts.push({ type: 'battle', cid, def: d, path: [{ v: 'Battle', label: 'Battle (sword)' }, { v: d, label: `Attack ${fname(d)}` }] });
    const mt = monsterTarget(s, cid); if (mt && ready(s, 'sword').length) acts.push({ type: 'battle', cid, def: 'monster', path: [{ v: 'Battle', label: 'Battle (sword)' }, { v: 'monster', label: mt.label }] });
    // Lairs (lairs.js): into a wild next door to hunt (a boot and a sword), or a sea beast off this port (a sword).
    if (lairsOn(s) && ready(s, 'sword').length) {
      if (ready(s, 'boot').length) for (const f of FORESTS) if (f.clearings.includes(cid)) for (const L of lairsIn(s, f.id)) acts.push({ type: 'lair', id: L.id, fid: f.id, path: [{ v: 'Hunt', label: 'Hunt a lair' }, { v: 'L' + L.id, label: `${lairName(L)} in ${forestName(f.id)} (boot, sword)`, forest: f.id }] });
      for (const L of seaLairsAt(s, cid)) acts.push({ type: 'lair', id: L.id, path: [{ v: 'Hunt', label: 'Hunt a lair' }, { v: 'L' + L.id, label: `${lairName(L)} at sea (sword)` }] });
    }
    // Strike
    if (ready(s, 'crossbow').length) for (const d of enemiesIn(s, cid, 'vagabond')) acts.push({ type: 'strike', cid, def: d, path: [{ v: 'Strike', label: 'Strike (crossbow)' }, { v: d, label: `Strike ${fname(d)}` }] });
    // Explore
    // Three witchers: any ruin can be cleared (opening the building space) once no monster lurks there;
    // Vesemir needs no torch.
    if (p.team) { if (C(s, cid).b.some((b) => b && b.t === 'ruin') && !monsterAt(s, cid) && (v.char === 'tinker' || ready(s, 'torch').length)) acts.push({ type: 'explore', cid, path: [{ v: 'Explore', label: v.char === 'tinker' ? 'Clear the ruin' : 'Clear the ruin (torch)' }] }); }
    else if (ready(s, 'torch').length && s.ruinItems[cid]?.length) acts.push({ type: 'explore', cid, path: [{ v: 'Explore', label: 'Explore the ruin (torch)' }] });
    // Aid
    if (ready(s).length) {
      for (const d of enemiesIn(s, cid, 'vagabond')) {
        for (const c of p.hand.filter((k) => matches(k, suit))) acts.push({ type: 'aid', def: d, card: c.id, path: [{ v: 'Aid', label: 'Aid' }, { v: d, label: `${fname(d)} (${relLabel(v.rel[d])})` }, { v: 'k' + c.id, label: `Give ${cardLabel(c)}`, card: c.id }] });
      }
    }
    // Quest
    for (const q of (s.opts && s.opts.noQuests ? [] : v.quests)) {
      if (q.suit !== suit) continue;
      const need = {}; for (const t of q.req) need[t] = (need[t] || 0) + 1;
      if (Object.entries(need).every(([t, n]) => ready(s, t).length >= n)) acts.push({ type: 'quest', q: q.id, path: [{ v: 'Quest', label: 'Quest' }, { v: 'q' + q.id, label: `${q.name} (${q.req.join(' + ')})` }] });
    }
    // Special
    if (ready(s, 'torch').length) {
      if (v.char === 'thief') for (const d of enemiesIn(s, cid, 'vagabond')) if (P(s, d).hand.length) acts.push({ type: 'steal', def: d, path: [{ v: 'Special', label: 'Steal (torch)' }, { v: d, label: `From ${fname(d)}` }] });
      if (v.char === 'tinker') for (const c of s.discard.filter((k) => matches(k, suit) && k.key !== 'dominance')) acts.push({ type: 'labor', card: c.id, path: [{ v: 'Special', label: 'Day Labor (torch)' }, { v: 'k' + c.id, label: cardLabel(c) }] });
    }
    acts.push(...craftActions(s, 'vagabond', 'Craft (hammer)'));
  }
  // In the wilds: hunt the lair here again (a sword), or walk out to one of its settlements (a boot).
  if (cid === null && lairsOn(s) && loc(s).k === 'f') {
    const fid = loc(s).id;
    if (ready(s, 'sword').length) for (const L of lairsIn(s, fid)) acts.push({ type: 'lair', id: L.id, path: [{ v: 'Hunt', label: 'Hunt a lair' }, { v: 'L' + L.id, label: `${lairName(L)} (sword)` }] });
    if (ready(s, 'boot').length) for (const c of FORESTS[fid].clearings) acts.push({ type: 'leave', to: c, path: [{ v: 'Leave', label: 'Leave the wilds (boot)' }, { v: 't' + c, label: cname(c), clearing: c }] });
  }
  if (v.char === 'ranger' && ready(s, 'torch').length && vbItems(s).some((i) => i.d)) acts.push({ type: 'hideout', path: [{ v: 'Special', label: 'Hideout: repair 3, end Daylight (torch)' }] });
  if (ready(s, 'hammer').length) {
    const dmg = [...new Set(vbItems(s).filter((i) => i.d).map((i) => i.t))];
    for (const t of dmg) acts.push({ type: 'repair', t, path: [{ v: 'Repair', label: 'Repair (hammer)' }, { v: t, label: t }] });
  }
  if (cid !== null) for (const a of acts) if (a.at === undefined && a.type !== 'move') a.at = [cid];
  acts.push(...commonDaylightActions(s, 'vagabond'));
  acts.push(endAction('End Daylight'));
  return acts;
}

async function moveTo(s, l) {
  const from = P(s, 'vagabond').vb.loc;
  P(s, 'vagabond').vb.loc = l;
  await fx(s, { k: 'vbmove', from, to: l, w: P(s, 'vagabond').vb.who });
  log(s, `The Vagabond moves to ${locLabel(l)}.`);
  // Outrage is only for warriors moving in; the Vagabond's pawn isn't a warrior (Law 8.2.6).
  await crowdCheck(s);
}

async function aid(s, a) {
  const p = P(s, 'vagabond'); const v = p.vb;
  const card = takeFromHand(s, 'vagabond', a.card);
  P(s, a.def).hand.push(card);
  // exhaust least useful ready item
  const order = ['coin', 'tea', 'bag', 'hammer', 'crossbow', 'boot', 'sword', 'torch'];
  let it = ready(s).sort((x, y) => order.indexOf(x.t) - order.indexOf(y.t))[0];
  if (p.human) {
    const types = [...new Set(ready(s).map((i) => i.t))];
    if (types.length > 1) { const t = await ask(s, 'vagabond', { type: 'aidExhaust', text: 'Aid: which item will you exhaust?', options: types.map((x) => ({ id: x, label: `Exhaust a ${x}` })) }); it = ready(s).find((i) => i.t === t); }
  }
  it.x = true;
  log(s, `The Vagabond aids the ${fname(a.def)}.`);
  advanceRelationship(s, a.def);
  const items = P(s, a.def).items;
  if (items.length) {
    const t = await ask(s, 'vagabond', { type: 'aidItem', text: `Take an item crafted by the ${fname(a.def)}?`, options: [...[...new Set(items)].map((x) => ({ id: x, label: `Take ${x}` })), { id: 'no', label: 'No' }] });
    if (t !== 'no') { items.splice(items.indexOf(t), 1); v.items.push({ t, x: false, d: false }); log(s, `The Vagabond takes a ${t}.`); }
  }
}

export async function turn(s) {
  if (P(s, 'vagabond').team) return trioTurn(s);
  const p = P(s, 'vagabond');
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'vagabond');
  await refreshItems(s, 3);
  await slipStep(s, 'Vagabond Birdsong: slip to an adjacent clearing or forest?');
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  await commandWarren(s, 'vagabond');
  for (let g = 0; g < 40; g++) {
    const acts = daylightActions(s);
    const a = await chooseAction(s, 'vagabond', acts, 'Vagabond Daylight', {});
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'vagabond', a)) continue;
    await doAction(s, a);
    await step(s);
    if (a.type === 'hideout') break;
  }
  await evening(s);
}

async function refreshItems(s, base) {
  const p = P(s, 'vagabond');
  let n = base + 2 * undamaged(s, 'tea').length;
  const order = ['torch', 'sword', 'boot', 'crossbow', 'hammer', 'bag', 'tea', 'coin'];
  const ex = vbItems(s).filter((i) => i.x).sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t));
  if (p.human && ex.length > n) {
    // You choose which exhausted items to refresh, one at a time.
    while (n > 0 && vbItems(s).some((i) => i.x)) {
      const left = vbItems(s).filter((i) => i.x);
      const types = [...new Set(left.map((i) => i.t))];
      const t = await ask(s, 'vagabond', { type: 'refresh', text: `Refresh: choose an item to ready (${n} left).`, options: types.map((x) => ({ id: x, label: `${x}${left.filter((i) => i.t === x).length > 1 ? ` (${left.filter((i) => i.t === x).length} exhausted)` : ''}${left.some((i) => i.t === x && i.d) ? ', damaged' : ''}` })) });
      left.find((i) => i.t === t).x = false; n--;
    }
  } else for (const it of ex) { if (n-- <= 0) break; it.x = false; }
}

async function slipStep(s, text) {
  // Three witchers: a bot never slips into the other two; you're warned.
  const human = P(s, 'vagabond').human;
  const targets = slipTargets(s).filter((l) => human || !crowds(s, l));
  const opts = targets.map((l) => ({ id: `${l.k}${l.id}`, label: `Slip to ${locLabel(l)}${crowds(s, l) ? ' (Vesemir would fall)' : ''}`, clearing: l.k === 'c' ? l.id : undefined, forest: l.k === 'f' ? l.id : undefined }));
  opts.push({ id: 'stay', label: 'Stay' });
  const sl = await ask(s, 'vagabond', { type: 'slip', text: text, options: opts });
  if (sl !== 'stay') await moveTo(s, { k: sl[0], id: +sl.slice(1) });
  await step(s);
}

async function doAction(s, a) {
  const p = P(s, 'vagabond'); const v = p.vb;
    const cid = here(s);
    switch (a.type) {
      case 'move': {
        exhaust(s, 'boot', a.cost);
        if (a.roach) { s.ts[roachKey(s)] = (s.ts[roachKey(s)] || 0) + 1; log(s, p.team && v.char === 'thief' ? 'Ciri blinks.' : p.team ? 'Geralt rides Roach.' : 'The Vagabond rides Roach.'); }
        // Allied warriors may march with him.
        const from = cid; const bring = [];
        for (const g of vbAllies(s, from)) {
          const n = warriors(s, from, g);
          const opts = Array.from({ length: n + 1 }, (_, i) => ({ id: n - i, label: n - i ? `Bring ${n - i} allied ${fname(g)} warrior${n - i > 1 ? 's' : ''}` : 'Bring none' }));
          const k = await ask(s, 'vagabond', { type: 'allyMove', ally: g, from, to: a.to, text: `Bring allied ${fname(g)} warriors with you?`, options: opts });
          if (k) bring.push([g, k]);
        }
        if (seaPath(from, a.to)) await seaCrossing(s, 'vagabond', from, a.to, 1);
        await moveTo(s, { k: 'c', id: a.to });
        for (const [g, k] of bring) { C(s, from).w[g] -= k; C(s, a.to).w[g] = (C(s, a.to).w[g] || 0) + k; log(s, `${k} allied ${fname(g)} warrior${k > 1 ? 's' : ''} march with the Vagabond.`); }
        break;
      }
      case 'battle': exhaust(s, 'sword'); await battle(s, 'vagabond', a.def, a.cid); break;
      case 'lair':
        exhaust(s, 'sword');
        if (a.fid !== undefined && loc(s).k === 'c') { exhaust(s, 'boot'); await moveTo(s, { k: 'f', id: a.fid }); }
        await fightLair(s, a.id);
        break;
      case 'leave': exhaust(s, 'boot'); await moveTo(s, { k: 'c', id: a.to }); break;
      case 'strike': {
        exhaust(s, 'crossbow');
        log(s, `The Vagabond strikes at the ${fname(a.def)}.`);
        const hostileBefore = v.rel[a.def] === 'hostile';
        await applyHits(s, a.def, a.cid, 1, 'vagabond', { hostileBefore });
        break;
      }
      case 'explore': {
        if (!(p.team && v.char === 'tinker')) exhaust(s, 'torch');
        const it = s.ruinItems[cid] && s.ruinItems[cid].length ? s.ruinItems[cid].pop() : null;
        const c = C(s, cid); c.b[c.b.findIndex((b) => b && b.t === 'ruin')] = null;
        if (it) v.items.push({ t: it, x: false, d: false });
        log(s, p.team ? `${pawnName(v.char)} clears the ruin in ${cname(cid)}${it ? ` and finds a ${it}` : ''}.` : `The Vagabond explores the ruin in ${cname(cid)} and finds a ${it}.`);
        await fx(s, { k: 'place', f: 'vagabond', cid });
        if (p.team && s.opts.trioExploreVP !== true) { witcherCoin(s, 1); settleRuinContract(s, cid); } else addVP(s, 'vagabond', 1, 'exploring'); // three witchers: ruins pay coin, not points, or a contract
        break;
      }
      case 'aid': await aid(s, a); break;
      case 'quest': {
        const q = v.quests.find((x) => x.id === a.q);
        for (const t of q.req) exhaust(s, t);
        v.quests.splice(v.quests.indexOf(q), 1);
        v.done.push(q);
        if (s.questDeck.length) v.quests.push(s.questDeck.shift());
        const pts = v.done.filter((x) => x.suit === q.suit).length;
        log(s, `The Vagabond completes the quest ${q.name}.`);
        const r = await ask(s, 'vagabond', { type: 'questReward', pts, text: 'Quest reward:', options: [{ id: 'draw', label: 'Draw 2 cards' }, { id: 'vp', label: `Score ${pts} VP` }] });
        if (r === 'draw') draw(s, 'vagabond', 2); else addVP(s, 'vagabond', pts, 'quest');
        // The Witcher ruleset: a contract also pays the witcher's fee.
        const fee = s.opts && s.opts.ruleset === 'witcher' ? (s.opts.contractFee ?? 1) : 0;
        if (fee) addVP(s, 'vagabond', fee, 'quest fee');
        break;
      }
      case 'steal': {
        exhaust(s, 'torch');
        const h = P(s, a.def).hand;
        p.hand.push(h.splice(rint(s, h.length), 1)[0]);
        log(s, `The Vagabond steals a card from the ${fname(a.def)}.`);
        break;
      }
      case 'labor': {
        exhaust(s, 'torch');
        const i = s.discard.findIndex((k) => k.id === a.card);
        p.hand.push(s.discard.splice(i, 1)[0]);
        log(s, 'The Vagabond takes a card from the discard pile.');
        break;
      }
      case 'hideout': {
        exhaust(s, 'torch');
        let k = 3; for (const it of vbItems(s)) if (it.d && k-- > 0) it.d = false;
        log(s, 'The Ranger hides out and repairs.');
        break;
      }
      case 'repair': { exhaust(s, 'hammer'); const it = vbItems(s).find((i) => i.d && i.t === a.t); it.d = false; log(s, `The Vagabond repairs a ${a.t}.`); break; }
      case 'craft': await doCraft(s, 'vagabond', a.card); break;
      default: break;
    }
}

async function evening(s) {
  const p = P(s, 'vagabond');
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  if (loc(s).k === 'f') { for (const it of vbItems(s)) it.d = false; log(s, 'The Vagabond rests in the forest and repairs everything.'); }
  draw(s, 'vagabond', 1 + undamaged(s, 'coin').length);
  await discardDown(s, 'vagabond');
  while (satchel(s).length > capacity(s)) {
    const items = satchel(s);
    const t = await ask(s, 'vagabond', { type: 'dropItem', text: 'Too many items: remove one.', options: [...new Set(items.map((i) => i.t))].map((x) => ({ id: x, label: x })) });
    const i = vbItems(s).findIndex((x) => x.t === t && !TRACK.includes(x.t));
    vbItems(s).splice(i, 1);
  }
}

// ---------------- Three witchers (campaign, opts.trio; docs/three-witchers.md) ----------------
// Geralt (the Ranger) and Vesemir (the Tinker) set out together; Ciri (the Thief) steps out of the first
// rift. Team order is fixed: 0 Geralt, 1 Vesemir, 2 Ciri (spriteset.js draws them in that order).
const roachKey = (s) => { const v = P(s, 'vagabond'); return v.team ? 'roach' + v.vb.who : 'roach'; };
export const TRIO = [
  { char: 'ranger', items: ['sword', 'sword', 'boot', 'torch'] },
  { char: 'tinker', items: ['hammer', 'torch', 'sword', 'bag'] },
  { char: 'thief', items: ['sword', 'boot', 'torch'] },
];
export const pawnName = (ch) => (VAGABOND.characters[ch] && VAGABOND.characters[ch].name) || ch;
const WHITE_ORCHARD = [835, 587]; // art pixels on the world map (world/world-data.js)
function trioSetup(s, p) {
  let start;
  if (s.opts.witcherStart === 'orchard') { // the wild nearest White Orchard
    const x = (WHITE_ORCHARD[0] - CO.x) * CK; const y = (WHITE_ORCHARD[1] - CO.y) * CK;
    const f = FORESTS.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    start = { k: 'f', id: f.id };
  } else start = { k: 'c', id: THEME.start ? THEME.start.witcher : 1 };
  p.team = TRIO.map((t, i) => ({ char: t.char, items: t.items.map((x) => ({ t: x, x: false, d: false })), loc: i < 2 ? { ...start } : (s.players.some((x) => x.f === 'wildhunt') && THEME.start && THEME.start.novigrad !== undefined ? { k: 'c', id: THEME.start.novigrad } : null), dead: false }));
  Object.assign(p.vb, { char: p.team[0].char, items: p.team[0].items, loc: p.team[0].loc, who: 0 });
  log(s, `Geralt and Vesemir set out from ${start.k === 'c' ? cname(start.id) : forestName(start.id)}.`);
}
/** Ciri steps out of the first rift (called by hunt.js). */
export async function ciriArrives(s, cid) {
  const p = P(s, 'vagabond'); if (!p || !p.team || p.team[2].loc || p.team[2].dead) return;
  p.team[2].loc = { k: 'c', id: cid };
  log(s, `Ciri steps out of the rift over ${cname(cid)}. The Wild Hunt will follow.`);
  await fx(s, { k: 'vbmove', from: null, to: p.team[2].loc, w: 2 });
  await crowdCheck(s);
}
huntHook.ciri = (s, cid) => ciriArrives(s, cid);
/** No more than two witchers in one place: if all three stand together, Vesemir dies (for good). */
export async function crowdCheck(s) {
  const p = P(s, 'vagabond'); if (!p || !p.team) return;
  const live = pawns(s); if (live.length < 3) return;
  const key = (l) => l.k + l.id;
  if (!live.every((w) => key(w.loc) === key(live[0].loc))) return;
  const ves = live.find((w) => w.char === 'tinker'); if (!ves) return;
  const at = ves.loc;
  if (questsOn(s) && at.k === 'c' && at.id === kaerMorhen()) return; // all three may gather at Kaer Morhen (quests)
  await vesemirFalls(s, `Three witchers crowd ${at.k === 'c' ? cname(at.id) : forestName(at.id)}, and in the press Vesemir falls. The old wolf will not return.`);
}
/** Where a move would leave all three witchers together. */
function crowds(s, to) {
  if (!P(s, 'vagabond').team) return false;
  const others = pawns(s).filter((w) => w.i !== P(s, 'vagabond').vb.who);
  return others.length === 2 && others.every((w) => w.loc.k === to.k && w.loc.id === to.id);
}
async function trioTurn(s) {
  const p = P(s, 'vagabond'); const v = p.vb;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'vagabond');
  const live = () => pawns(s).map((w) => w.i);
  const alive = (i) => pawns(s).some((w) => w.i === i); // Vesemir may fall mid-turn
  for (const i of live()) { if (!alive(i)) continue; usePawn(s, i); await refreshItems(s, 2); }
  for (const i of live()) { if (!alive(i)) continue; usePawn(s, i); await slipStep(s, `${pawnName(v.char)}: slip to a neighbouring settlement or wild?`); }
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  const order = live(); if (!order.length) { await evening(s); return; }
  usePawn(s, order[0]);
  await commandWarren(s, 'vagabond');
  const done = new Set();
  for (let g = 0; g < 150; g++) {
    if (!pawns(s).some((w) => w.i === v.who)) { const nx = live().find((i) => !done.has(i)); if (nx === undefined) break; usePawn(s, nx); }
    let acts = daylightActions(s);
    for (const a of acts) if (a.type === 'move' || a.type === 'leave' || (a.type === 'lair' && a.fid !== undefined && loc(s).k === 'c')) { const to = a.type === 'lair' ? { k: 'f', id: a.fid } : { k: 'c', id: a.to }; if (crowds(s, to)) { a.crowd = true; a.path[a.path.length - 1].label += ' (Vesemir would fall)'; } }
    // Contracts posted by the factions (monsters and ruins): take one on, and it must be done in 3 turns.
    for (const b of openJobs(s)) if (!b.claimed) acts.splice(acts.length - 1, 0, { type: 'claim', id: b.id, cid: b.cid, path: [{ v: 'Claim', label: 'Take a contract' }, { v: 'j' + b.id, label: `${jobName(b)} in ${cname(b.cid)} (${fname(b.by)})`, clearing: b.cid }] });
    if (p.human) {
      for (const w of pawns(s)) if (w.i !== v.who) acts.splice(acts.length - 1, 0, { type: 'pawn', i: w.i, at: w.loc.k === 'c' ? [w.loc.id] : undefined, path: [{ v: 'W' + w.i, label: pawnName(w.char), clearing: w.loc.k === 'c' ? w.loc.id : undefined }] });
    } else acts = acts.filter((a) => !a.crowd);
    const a = await chooseAction(s, 'vagabond', acts, `${pawnName(v.char)}'s Daylight`, {});
    if (a && a.type === 'pawn') { usePawn(s, a.i); continue; }
    if (a && a.type === 'claim') { claimJob(s, a.id); continue; }
    if (!a || a.type === 'end' || a.type === 'hideout') {
      if (a && a.type === 'hideout') { await doAction(s, a); await step(s); }
      if (p.human && (!a || a.type === 'end')) break;
      done.add(v.who);
      const nx = live().find((i) => !done.has(i)); if (nx === undefined) break;
      usePawn(s, nx); continue;
    }
    if (await applyCommon(s, 'vagabond', a)) continue;
    await doAction(s, a);
    await step(s);
  }
  // Evening: each witcher in the wilds rests; the faction draws once (coins on any witcher count).
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  for (const i of live()) { if (!alive(i)) continue; usePawn(s, i); if (loc(s).k === 'f' && vbItems(s).some((it) => it.d)) { for (const it of vbItems(s)) it.d = false; log(s, `${pawnName(v.char)} rests in the wilds and mends his kit.`); } }
  const coins = pawns(s).reduce((t, w) => t + w.items.filter((it) => it.t === 'coin' && !it.d).length, 0);
  draw(s, 'vagabond', 1 + coins);
  await discardDown(s, 'vagabond');
  for (const i of live()) {
    if (!alive(i)) continue; usePawn(s, i);
    while (satchel(s).length > capacity(s)) {
      const t = await ask(s, 'vagabond', { type: 'dropItem', text: `${pawnName(v.char)} carries too much: remove one.`, options: [...new Set(satchel(s).map((x) => x.t))].map((x) => ({ id: x, label: x })) });
      vbItems(s).splice(vbItems(s).findIndex((x) => x.t === t && !TRACK.includes(x.t)), 1);
    }
  }
}

// ---------------- AI ----------------
// Three witchers: take on a contract when a witcher is within two steps of it and can do the job, and
// no more than three at once (a broken contract costs a point).
function stepsFrom(from) { const d = new Map([[from, 0]]); const q = [from]; while (q.length) { const x = q.shift(); if (d.get(x) >= 3) continue; for (const n of ADJ[x]) if (!d.has(n)) { d.set(n, d.get(x) + 1); q.push(n); } } return d; }
function jobValue(s, a) {
  const jobs = openJobs(s); if (jobs.filter((b) => b.claimed).length >= 3) return -1;
  const b = jobs.find((x) => x.id === a.id); if (!b) return -1;
  let best = 9;
  for (const w of pawns(s)) {
    if (w.loc.k !== 'c') continue;
    const d = stepsFrom(w.loc.id).get(b.cid); if (d === undefined) continue;
    const swords = w.items.filter((i) => i.t === 'sword' && !i.d).length; const m = monsterAt(s, b.cid);
    const able = b.target === 'ruin' ? (w.char === 'tinker' || w.items.some((i) => i.t === 'torch' && !i.d)) && (!m || swords >= 2) : swords >= Math.min(3, (m ? m.hp : 1));
    if (able) best = Math.min(best, d);
  }
  return best <= 2 ? 3.6 - best * 0.6 + b.cards.length * 0.3 + (newRealm(s, b.cid) ? 0.8 : 0) : -1;
}
function goalScore(s, cid) {
  const v = P(s, 'vagabond').vb;
  let g = 0;
  const focus = s.opts && s.opts.witcherFocus; // new campaigns: leave Redania's buildings to the armies; ruins and contracts come first
  if (inFlight(s) && cid === kaerMorhen()) g += 12; // the Doom chain: every witcher makes for Kaer Morhen and holds it (quests.js)
  if (s.ruinItems[cid]?.length && undamaged(s, 'torch').length) g += 3;
  for (const b of openJobs(s)) if (b.claimed && b.cid === cid) g += b.target === 'ruin' ? 4 : 3; // three witchers: a job we took on
  for (const b of bountiesAt(s, cid)) if (b.target === 'ruin') continue; else if (b.target === 'monster' ? undamaged(s, 'sword').length >= (monsterAt(s, cid)?.hp || 9) : warriors(s, cid, b.target) <= 2) g += (focus && b.target === 'eyrie' ? 0.6 : 2) + b.cards.length * 0.5;
  if (v.quests.some((q) => q.suit === suitOf(cid))) g += 1.2;
  for (const o of s.players) {
    if (o.f === 'vagabond' || !hasPieces(s, cid, o.f)) continue;
    if (v.rel[o.f] !== 'hostile') g += 0.5;
    if (warriors(s, cid, o.f) === 0) g += focus && o.f === 'eyrie' ? 0 : 0.8;
  }
  const mon = monsterAt(s, cid);
  if (mon && undamaged(s, 'sword').length >= mon.hp) {
    g += 1.5 + monsterPower(mon);
    // Campaign: a monster sitting on soldiers costs the Witcher points every turn it feeds (witcherLoss), so go for those first (test option oldWitcherBot).
    if (s.opts && s.opts.map === 'continent' && !s.opts.oldWitcherBot && s.players.some((o) => o.f !== 'vagabond' && warriors(s, cid, o.f) > 0)) g += 1 + monsterPower(mon) * 0.5;
  }
  // Lairs in the wilds next door, or at sea off this port: worth a detour when nothing better is near.
  if (lairsOn(s) && undamaged(s, 'sword').length) {
    for (const f of FORESTS) if (f.clearings.includes(cid)) for (const L of lairsIn(s, f.id)) g = Math.max(g, lairValue(s, L) * 0.7);
    for (const L of seaLairsAt(s, cid)) g = Math.max(g, lairValue(s, L) * 0.8);
  }
  if (hostileWarriorsAt(s, cid)) g -= 1.5;
  return g;
}
function distGoal(s, from) {
  // best goal within 2 steps
  let best = goalScore(s, from);
  const far = s.opts && s.opts.map === 'continent' && !s.opts.oldWitcherBot; // the campaign's map is wide: look three steps out
  for (const n of ADJ[from]) { best = Math.max(best, goalScore(s, n) * 0.8); for (const m of ADJ[n]) { best = Math.max(best, goalScore(s, m) * 0.6); if (far) for (const q of ADJ[m]) best = Math.max(best, goalScore(s, q) * 0.45); } }
  return best;
}

export const ai = {
  answer(s, prompt) {
    const v = P(s, 'vagabond').vb;
    switch (prompt.type) {
      case 'vbForest': return prompt.options[rint(s, prompt.options.length)].id;
      case 'slip': {
        const dmg = vbItems(s).filter((i) => i.d).length;
        const fo = prompt.options.filter((o) => o.forest !== undefined);
        if (dmg >= 3 && loc(s).k === 'c' && fo.length) return fo[0].id;
        if (dmg >= 3 && loc(s).k === 'f') return 'stay';
        let best = 'stay'; let bv = loc(s).k === 'c' ? distGoal(s, loc(s).id) + 0.3 : -5;
        for (const o of prompt.options) if (o.clearing !== undefined) { const g = distGoal(s, o.clearing); if (g > bv) { bv = g; best = o.id; } }
        return best;
      }
      case 'questReward': return prompt.pts >= 2 ? 'vp' : 'draw';
      case 'allyMove': { const enemies = s.players.some((o) => o.f !== 'vagabond' && o.f !== prompt.ally && hasPieces(s, prompt.to, o.f)); return enemies ? prompt.options[0].id : 0; }
      case 'aidItem': return prompt.options[0].id;
      case 'damage': {
        const ally = prompt.options.find((o) => String(o.id).startsWith('ally:'));
        if (ally && undamaged(s).length <= 4) return ally.id;
        const pref = ['coin', 'bag', 'tea', 'hammer', 'crossbow', 'boot', 'torch', 'sword'];
        const o = prompt.options.slice().sort((a, b) => (b.id.endsWith('x') - a.id.endsWith('x')) || pref.indexOf(a.id.replace('x', '')) - pref.indexOf(b.id.replace('x', '')));
        return o[0].id;
      }
      case 'dropItem': return prompt.options[0].id;
      default: return genericAnswer(s, 'vagabond', prompt);
    }
    void v;
  },
  pickAction(s, actions) {
    const p = P(s, 'vagabond'); const v = p.vb;
    let best = actions.find((a) => a.end); let bv = 0.2;
    const cid = here(s); const focus = s.opts && s.opts.witcherFocus;
    for (const a of actions) {
      let val = -1;
      switch (a.type) {
        case 'explore': val = 4 + (openJobs(s).some((b) => b.target === 'ruin' && b.cid === a.cid && b.claimed) ? 2 : 0); break;
        case 'claim': val = jobValue(s, a); break;
        case 'quest': val = 3.2; break;
        case 'craft': { const c = p.hand.find((k) => k.id === a.card); const info = CARD_INFO[c.key]; val = info.kind === 'item' ? 1.5 + info.vp : 1; break; }
        case 'repair': val = ['sword', 'boot', 'torch'].includes(a.t) ? 2.2 : 1; break;
        case 'aid': {
          const c = p.hand.find((k) => k.id === a.card);
          const r = v.rel[a.def];
          if (r === 'hostile') { val = -1; break; }
          val = (r === 'allied' ? 2.2 : 1.4 + (v.aid[a.def] + 1 >= AIDS_NEEDED[r] ? 1 : 0)) - cardValue(s, 'vagabond', c) * 0.4;
          if (P(s, a.def).items.length) val += 0.8;
          if (p.hand.length <= 1) val -= 0.8;
          break;
        }
        case 'battle': val = battleValue(s, 'vagabond', a.def, a.cid) - 0.3 + (bountiesAt(s, a.cid).some((b) => b.target === a.def) ? (focus && a.def === 'eyrie' ? 0.8 : 2.5) : 0) - (pactBetween(s, 'vagabond', a.def) ? 4 : 0) - (focus && a.def === 'eyrie' ? 1 : 0); break;
        case 'strike': {
          const w = warriors(s, a.cid, a.def);
          if (w === 0) val = 2.4; else if (v.rel[a.def] === 'hostile') val = 1.1; else val = -1;
          if (bountiesAt(s, a.cid).some((b) => b.target === a.def)) val = Math.max(val, focus && a.def === 'eyrie' ? 1.5 : 3);
          if (focus && a.def === 'eyrie') val -= 1;
          if (pactBetween(s, 'vagabond', a.def)) val = -1;
          break;
        }
        case 'steal': val = P(s, a.def).hand.length >= 2 ? 1.6 : 0.5; break;
        case 'labor': { const c = s.discard.find((k) => k.id === a.card); val = cardValue(s, 'vagabond', c) - 0.2; break; }
        case 'lair': { const L = (s.lairs || []).find((x) => x.id === a.id); val = L ? lairValue(s, L) - (a.fid !== undefined ? 0.4 : 0) : -1; break; }
        case 'leave': val = distGoal(s, a.to) * 0.9 - 0.1; break;
        case 'hideout': val = vbItems(s).filter((i) => i.d).length >= 2 ? 2.5 : 0.1; break;
        case 'move': val = (distGoal(s, a.to) - (cid !== null ? goalScore(s, cid) : 0)) * 0.9 - 0.2 * a.cost; break;
        case 'coalition': { const lead = Math.max(...s.players.filter((o) => o.f !== 'vagabond').map((o) => o.vp)); val = p.vp < lead - 8 ? 3 : -1; break; }
        default: val = -1;
      }
      noteScore(a, val);
      if (val > bv) { bv = val; best = a; }
    }
    return best;
  },
};
void lowestCard; void has;
