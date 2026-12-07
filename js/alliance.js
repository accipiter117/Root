import { monsterTarget, monsterAt, monsterPower } from './monsters.js';
import { ALLIANCE, ADJ } from './data.js';
import { THEME } from './theme.js';
import { swornAllies, allied } from './relations.js';
import {
  P, C, ask, chooseAction, log, cname, fname, openSlots, countOnMap, warriors, enemiesIn, battle, moveActions, moveWarriors,
  refugeeCap, ruler, craftActions, doCraft, commonDaylightActions, applyCommon, birdsongCommon, commandWarren, cobbler, draw, discardDown,
  endAction, cardLabel, matches, suitOf, step, takeFromHand, discard, addVP, tokensOf, drawTop, removePieceAt, afterRemoval,
  spend, addSupporter, has, keepBlocks, fx, fell,
  supplyOf, palaceFixed, noteScore, TRACE,
} from './engine.js';
import { commissionAt } from './deals.js';
import { genericAnswer, battleValue, scoreMove, cardValue, threatNear } from './aiutil.js';

const symp = (s, cid) => tokensOf(s, cid, 'alliance', 'symp').length > 0;
const sympCount = (s) => countOnMap(s, 'alliance', 'symp');
const supply = (s) => supplyOf(s, 'alliance'); // stock less the map, officers and soldiers paid to the Guilds
const basePlaced = (s, suit) => s.board.some((c) => c.b.some((b) => b && b.f === 'alliance' && b.t === 'base' && b.suit === suit));
const baseSuits = (s) => s.board.flatMap((c) => c.b.filter((b) => b && b.f === 'alliance' && b.t === 'base').map((b) => b.suit));
const baseClearings = (s) => s.board.filter((c) => c.b.some((b) => b && b.f === 'alliance' && b.t === 'base')).map((c) => c.id);

export async function setup(s) {
  const p = P(s, 'alliance');
  p.al = { supporters: [], officers: 0 };
  for (let i = 0; i < 3; i++) { const c = drawTop(s); if (c) p.al.supporters.push(c); }
  log(s, 'The Woodland Alliance gather 3 supporters.');
  // The campaign: the Scoia'tael choose Dol Blathanna or Brokilon and begin with one insurgency there.
  const homes0 = s.opts && s.opts.ruleset === 'witcher' && THEME.start && THEME.start.scoiatael;
  const homes = homes0 && riseHomes(s, homes0);
  if (homes && homes.length) {
    // The setup screen can fix it (opts.scoiaHome); otherwise the player or bot chooses here.
    const fixed = homes.includes(s.opts.scoiaHome) ? s.opts.scoiaHome : null;
    const cid = fixed ?? await ask(s, 'alliance', { type: 'allianceHome', text: 'Choose where the uprising begins (one insurgency token).', options: homes.map((c) => ({ id: c, label: cname(c), clearing: c })) });
    s.scoiaHome = cid; // other bots plan round it (goals.js)
    if (s.opts.elfRise) await elvesRise(s, cid);
    else { C(s, cid).tok.push({ t: 'symp', f: 'alliance' }); log(s, `The Woodland Alliance raise their first sympathy in ${cname(cid)}.`); }
  }
}

// The campaign's rising (opts.elfRise, Matthew, Dec 2026): elves all over the North from the start.
// Two at home and two at the other refuge, two in Free Vergen beside the dwarves with the first
// insurgency, one each at Loc Muinne, Flotsam and Novigrad, and one Commando.
// Second pass (Matthew, same day): 1 elf in each refuge, and the first insurgency goes wherever they
// chose to rise: Vergen, Brokilon or Dol Blathanna (the setup screen's choice, opts.scoiaHome).
export const ELF_START = [['Dol Blathanna', 1], ['Brokilon', 1], ['Vergen', 2], ['Loc Muinne', 1], ['Flotsam', 1], ['Novigrad', 1]];
export const ELF_EXTRA = ELF_START.reduce((n, [, k]) => n + k, 0) + 1; // the soldiers set out plus the first Commando
const byName = (n) => (THEME.names || []).indexOf(n);
// Insurgency points in the rising: the first two tokens score nothing and the track tops out at 3.
export const ELF_SYMP_VP = [0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3];
export const sympVPAt = (s, n) => ((s.opts && s.opts.elfRise ? ELF_SYMP_VP : ALLIANCE.sympVP)[n] ?? 0);
export const riseHomes = (s, homes) => { const v = byName('Vergen'); return s.opts && s.opts.elfRise && v >= 0 && !homes.includes(v) ? [...homes, v] : homes; };
async function elvesRise(s, at) {
  const put = (cid, n) => { if (cid >= 0 && C(s, cid)) C(s, cid).w.alliance = (C(s, cid).w.alliance || 0) + n; };
  for (const [name, n] of ELF_START) put(byName(name), n);
  C(s, at).tok.push({ t: 'symp', f: 'alliance' });
  P(s, 'alliance').al.officers = s.opts.elfOfficer ?? 1;
  log(s, `The Scoia'tael rise across the North, their first insurgency in ${cname(at)}, with one Commando.`);
}

// The monster camp (opts.elfRise): a fourth camp, of no settlement's type, raised in any insurgent
// settlement once that settlement's own camp stands. It brings 3 soldiers and trains on monster cards.
export const MONSTER_CAMP_SOLDIERS = 3;
const campSuit = (s, cid) => { const su = suitOf(cid); if (!basePlaced(s, su)) return su; return s.opts && s.opts.elfRise && s.opts.elfCamp !== false && !basePlaced(s, 'bird') ? 'bird' : null; };

// The monster camp is paid with two monster cards, nothing else.
function birdsFrom(cards, n) { const b = cards.filter((c) => c.suit === 'bird').slice(0, n); return b.length === n ? b : null; }

function payFrom(cards, suit, n) {
  // choose n supporters matching suit, exact suit first, birds last
  const exact = cards.filter((c) => c.suit === suit);
  const birds = cards.filter((c) => c.suit === 'bird');
  const pick = [...exact, ...birds].slice(0, n);
  return pick.length === n ? pick : null;
}

// Test option sympLost: sympathy destroyed by an enemy is gone for good, so the supply shrinks over a long game.
// sympLost: true (every one) or n (one in every n); sympLostMax caps how many go.
function tokCap(s) {
  const o = s.opts || {}; const lost = o.sympLost ?? (o.ruleset === 'witcher' ? 2 : 0); if (!lost) return ALLIANCE.tokens;
  const k = lost === true ? 1 : lost;
  return ALLIANCE.tokens - Math.min(o.sympLostMax ?? 99, Math.floor((P(s, 'alliance').al.lost || 0) / k));
}
function spreadCost(s, cid) {
  const n = sympCount(s);
  if (n >= tokCap(s)) return null;
  let cost = ALLIANCE.sympCost[n];
  if (s.players.some((p) => p.f !== 'alliance' && warriors(s, cid, p.f) >= 3)) cost++;
  return cost;
}

function spreadTargets(s) {
  const any = sympCount(s) === 0;
  return s.board.filter((c) => !symp(s, c.id) && !keepBlocks(s, c.id, 'alliance') && (any || ADJ[c.id].some((n) => symp(s, n)))).map((c) => c.id);
}

function birdsongActions(s) {
  const al = P(s, 'alliance').al;
  const acts = [];
  for (const c of s.board) {
    const suit = suitOf(c.id);
    if (!symp(s, c.id) || !campSuit(s, c.id)) continue;
    const enemyB = c.b.filter((b) => b && b.f !== 'alliance' && b.t !== 'ruin').length;
    if (openSlots(s, c.id) + enemyB <= 0) continue;
    const mc = campSuit(s, c.id) === 'bird';
    if (!(mc ? birdsFrom(al.supporters, 2) : payFrom(al.supporters, suit, 2))) continue;
    acts.push({ type: 'revolt', cid: c.id, monster: mc, path: [{ v: 'Revolt', label: 'Revolt' }, { v: 'c' + c.id, label: mc ? `${cname(c.id)} (monster camp)` : cname(c.id), clearing: c.id }] });
  }
  for (const cid of spreadTargets(s)) {
    const cost = spreadCost(s, cid);
    if (cost === null || !payFrom(al.supporters, suitOf(cid), cost)) continue;
    acts.push({ type: 'spread', cid, cost, path: [{ v: 'Spread', label: 'Spread sympathy' }, { v: 'c' + cid, label: `${cname(cid)} (${cost} supporter${cost > 1 ? 's' : ''})`, clearing: cid }] });
  }
  acts.push(endAction('End Birdsong'));
  return acts;
}

async function placeSymp(s, cid) {
  const n = sympCount(s);
  C(s, cid).tok.push({ t: 'symp', f: 'alliance' });
  log(s, `Alliance spread sympathy to ${cname(cid)}.`);
  await fx(s, { k: 'place', f: 'alliance', cid });
  addVP(s, 'alliance', sympVPAt(s, n), 'sympathy');
}

async function revolt(s, cid) {
  const al = P(s, 'alliance').al;
  const suit = suitOf(cid); const camp = campSuit(s, cid) || suit;
  for (const c of (camp === 'bird' ? birdsFrom(al.supporters, 2) : payFrom(al.supporters, suit, 2))) { al.supporters.splice(al.supporters.indexOf(c), 1); discard(s, c); }
  log(s, `The Alliance revolt in ${cname(cid)}!`);
  await fx(s, { k: 'ambush', cid, f: 'alliance' });
  const cl = C(s, cid);
  const vp0 = P(s, 'alliance').vp;
  for (const p of s.players) {
    const g = p.f;
    if (g === 'alliance' || g === 'vagabond' || swornAllies(s, 'alliance', g) || allied(s, 'alliance', g)) continue; // Mahakam's dwarves and any ally stand aside
    const w = cl.w[g] || 0; cl.w[g] = 0; fell(s, cid, g, w, undefined, 'alliance');
    let other = 0;
    for (let i = 0; i < cl.b.length; i++) if (cl.b[i] && cl.b[i].f === g) { await removePieceAt(s, cid, 'b', i, 'alliance'); other++; }
    for (let i = cl.tok.length - 1; i >= 0; i--) if (cl.tok[i].f === g && !palaceFixed(s, cl.tok[i])) { await removePieceAt(s, cid, 't', i, 'alliance'); other++; }
    s.revoltLoss = (s.revoltLoss || 0) + other; // stat: enemy buildings and tokens lost to revolts
    if (w || other) await afterRemoval(s, g, cid, w, other, 'alliance', {});
  }
  // The campaign: an Uprising scores 2 VP at most however much it burns (crowded regions paid 20 a game).
  const got = P(s, 'alliance').vp - vp0; if (s.opts && s.opts.map === 'continent' && got > 2) addVP(s, 'alliance', 2 - got, 'removed pieces (an Uprising scores 2 at most)');
  const slot = cl.b.indexOf(null);
  if (slot >= 0) cl.b[slot] = { t: 'base', f: 'alliance', suit: camp };
  const n = Math.min(camp === 'bird' ? MONSTER_CAMP_SOLDIERS : s.board.filter((c) => suitOf(c.id) === suit && symp(s, c.id)).length, supply(s));
  cl.w.alliance = (cl.w.alliance || 0) + n;
  if (supply(s) > 0) al.officers++;
  await fx(s, { k: 'build', f: 'alliance', cid });
  log(s, `Alliance place a ${camp} base, ${n} warrior${n === 1 ? '' : 's'} and gain an officer.`);
  // The rising: Mahakam's dwarves stand with an Uprising, and one more joins it from Mahakam's own stock.
  if (s.opts && s.opts.elfRise && P(s, 'mahakam') && supplyOf(s, 'mahakam') > 0) {
    cl.w.mahakam = (cl.w.mahakam || 0) + 1;
    log(s, `A Mahakam dwarf joins the Uprising in ${cname(cid)}.`);
    await fx(s, { k: 'recruit', f: 'mahakam', cid, n: 1 });
  }
}

export async function turn(s) {
  const p = P(s, 'alliance'); const al = p.al;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'alliance');
  for (let g = 0; g < 30; g++) {
    const a = await chooseAction(s, 'alliance', birdsongActions(s), 'Alliance Birdsong: revolt or spread sympathy', { birdsong: true });
    if (!a || a.type === 'end') break;
    if (a.type === 'revolt') await revolt(s, a.cid);
    else if (a.type === 'spread') {
      for (const c of payFrom(al.supporters, suitOf(a.cid), a.cost)) { al.supporters.splice(al.supporters.indexOf(c), 1); discard(s, c); }
      await placeSymp(s, a.cid);
    }
    await step(s);
  }
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  await commandWarren(s, 'alliance');
  for (let g = 0; g < 40; g++) {
    const acts = [...craftActions(s, 'alliance')];
    for (const c of p.hand) acts.push({ type: 'mobilize', card: c.id, path: [{ v: 'Mobilize', label: 'Mobilize (add supporter)' }, { v: 'k' + c.id, label: cardLabel(c), card: c.id, bySuit: true }] });
    if (supply(s) > 0) {
      for (const c of p.hand) if (baseSuits(s).some((su) => matches(c, su))) acts.push({ type: 'train', card: c.id, path: [{ v: 'Train', label: 'Train (gain officer)' }, { v: 'k' + c.id, label: cardLabel(c), card: c.id, bySuit: true }] });
    }
    acts.push(...commonDaylightActions(s, 'alliance'));
    acts.push(endAction('End Daylight'));
    const a = await chooseAction(s, 'alliance', acts, 'Alliance Daylight', { daylight: true });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'alliance', a)) continue;
    if (a.type === 'craft') await doCraft(s, 'alliance', a.card);
    else if (a.type === 'mobilize') { const c = takeFromHand(s, 'alliance', a.card); addSupporter(s, c); log(s, 'Alliance mobilize a supporter.'); }
    else if (a.type === 'train') { spend(s, 'alliance', a.card); al.officers++; s.ts.trained = true; log(s, 'Alliance train an officer.'); }
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  await cobbler(s, 'alliance');
  let ops = al.officers;
  while (ops > 0) {
    const acts = [];
    acts.push(...moveActions(s, 'alliance', 'Move'));
    for (const c of s.board) {
      if (!warriors(s, c.id, 'alliance')) continue;
      for (const d of enemiesIn(s, c.id, 'alliance')) acts.push({ type: 'battle', cid: c.id, def: d, path: [{ v: 'Battle', label: 'Battle' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: d, label: `Attack ${fname(d)}` }] });
      const mt = monsterTarget(s, c.id); if (mt) acts.push({ type: 'battle', cid: c.id, def: 'monster', path: [{ v: 'Battle', label: 'Battle' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'monster', label: mt.label }] });
      if (!(s.opts && s.opts.elfRise && s.ts.organized) && !symp(s, c.id) && sympCount(s) < tokCap(s) && !keepBlocks(s, c.id, 'alliance')) acts.push({ type: 'organize', cid: c.id, path: [{ v: 'Organize', label: 'Organize' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
    }
    if (supply(s) > 0) for (const b of baseClearings(s)) acts.push({ type: 'recruit', cid: b, path: [{ v: 'Recruit', label: 'Recruit' }, { v: 'c' + b, label: cname(b), clearing: b }] });
    acts.push(endAction('End operations'));
    const a = await chooseAction(s, 'alliance', acts, `Alliance Evening: ${ops} military operation${ops > 1 ? 's' : ''}`, { ops: true });
    if (!a || a.type === 'end') break;
    ops--;
    if (a.type === 'move') await moveWarriors(s, 'alliance', a.from, a.to, a.n);
    else if (a.type === 'battle') await battle(s, 'alliance', a.def, a.cid);
    else if (a.type === 'recruit') { C(s, a.cid).w.alliance = (C(s, a.cid).w.alliance || 0) + 1; log(s, `Alliance recruit in ${cname(a.cid)}.`); await fx(s, { k: 'recruit', f: 'alliance', cids: [a.cid] }); }
    else if (a.type === 'organize') { C(s, a.cid).w.alliance--; s.ts.organized = true; await placeSymp(s, a.cid); }
    await step(s);
  }
  const n = 1 + countOnMap(s, 'alliance', 'base');
  draw(s, 'alliance', n);
  await discardDown(s, 'alliance');
}

// ---------------- AI ----------------
export const ai = {
  answer(s, prompt) { return genericAnswer(s, 'alliance', prompt); },
  pickAction(s, actions, ctx) {
    const p = P(s, 'alliance'); const al = p.al;
    if (ctx.birdsong) {
      const revolts = actions.filter((a) => a.type === 'revolt');
      if (revolts.length) {
        // revolt where it removes most / gives most warriors
        // The rising (opts.elfRise): an Uprising spares sworn allies (Mahakam) and allies, so their pieces
        // count for nothing; Redania's outposts count extra, and the Church's temples a little.
        const spared = (f) => s.opts && s.opts.elfRise && (swornAllies(s, 'alliance', f) || allied(s, 'alliance', f) || f === 'vagabond');
        const val = (a) => { const c = C(s, a.cid); return c.b.filter((b) => b && b.f !== 'alliance' && b.t !== 'ruin' && !spared(b.f)).reduce((n, b) => n + 2 + (s.opts && s.opts.elfRise ? (b.f === 'eyrie' ? 3 : b.f === 'church' ? 1 : 0) : 0), 0) + s.players.reduce((t, q) => t + (q.f !== 'alliance' && !spared(q.f) ? warriors(s, a.cid, q.f) : 0), 0) + (a.monster ? MONSTER_CAMP_SOLDIERS : s.board.filter((x) => suitOf(x.id) === suitOf(a.cid) && symp(s, x.id)).length); };
        revolts.forEach((x) => noteScore(x, val(x)));
        const r = revolts.sort((a, b) => val(b) - val(a))[0];
        if (val(r) >= 2 || countOnMap(s, 'alliance', 'base') === 0) return r;
      }
      const spreads = actions.filter((a) => a.type === 'spread');
      if (spreads.length) {
        // The rising: spread towards the North's oppressors, into Redania's and the Church's ground and
        // beside Redanian outposts, so later Uprisings land where they hurt.
        const north = (cid) => { if (!(s.opts && s.opts.elfRise)) return 0; const r = ruler(s, cid); const roost = (x) => C(s, x).b.some((b) => b && b.f === 'eyrie');
          return (r === 'eyrie' ? 1.2 : r === 'church' ? 0.6 : 0) + (roost(cid) ? 1.2 : ADJ[cid].some(roost) ? 0.6 : 0); };
        const sc = (a) => -a.cost * 1.2 - threatNear(s, a.cid, 'alliance') * 0.2 + ADJ[a.cid].filter((n) => !symp(s, n)).length * 0.2 + north(a.cid);
        spreads.forEach((x) => noteScore(x, sc(x)));
        const best = spreads.sort((a, b) => sc(b) - sc(a))[0];
        // keep a pair for revolt if no base yet
        const reserve = countOnMap(s, 'alliance', 'base') === 0 && al.supporters.length - best.cost < 2 && sympCount(s) >= 3;
        if (!reserve) return best;
      }
      return actions.find((a) => a.end);
    }
    if (ctx.daylight) {
      const craft = actions.find((a) => a.type === 'craft' && cardValue(s, 'alliance', p.hand.find((c) => c.id === a.card)) >= 1.5);
      if (craft) return craft;
      const limit = refugeeCap(s);
      // Train at most once a turn, up to one officer more than bases, keeping cards for supporters.
      if (!s.ts.trained && al.officers < 1 + countOnMap(s, 'alliance', 'base') && p.hand.length > 2) {
        const tr = actions.filter((a) => a.type === 'train').sort((a, b) => cardValue(s, 'alliance', p.hand.find((c) => c.id === a.card)) - cardValue(s, 'alliance', p.hand.find((c) => c.id === b.card)))[0];
        if (tr) return tr;
      }
      if (al.supporters.length < limit && p.hand.length > 1) {
        const mob = actions.filter((a) => a.type === 'mobilize').map((a) => [a, p.hand.find((c) => c.id === a.card)]).filter(([, c]) => c.key !== 'ambush' && c.key !== 'dominance').sort((x, y) => cardValue(s, 'alliance', x[1]) - cardValue(s, 'alliance', y[1]))[0];
        if (mob) return mob[0];
      }
      return actions.find((a) => a.end);
    }
    if (ctx.cobbler) {
      let best = null; let bv = 0.5;
      for (const m of actions.filter((a) => a.type === 'move')) { const v = scoreMove(s, 'alliance', m); if (v > bv) { bv = v; best = m; } }
      return best || actions.find((a) => a.end);
    }
    // Evening ops
    let best = actions.find((a) => a.end); let bv = 0.3;
    for (const a of actions) {
      let v = -1;
      if (a.type === 'organize') v = 2 + sympVPAt(s, sympCount(s)) - (warriors(s, a.cid, 'alliance') === 1 && C(s, a.cid).b.some((b) => b && b.f === 'alliance') ? 3 : 0);
      else if (a.type === 'recruit') v = 1.6;
      else if (a.type === 'battle') v = battleValue(s, 'alliance', a.def, a.cid);
      else if (a.type === 'move') v = scoreMove(s, 'alliance', a) * 0.7 + (!symp(s, a.to) && warriors(s, a.from, 'alliance') - a.n >= 1 ? 0.6 : 0) + (commissionAt(s, a.to) && a.n >= 2 ? 1.2 : 0); // march on a target Nilfgaard paid for
      if (v > bv) { bv = v; best = a; }
    }
    return best;
  },
};
void has;
