import { monsterTarget, monsterAt, monsterPower } from './monsters.js';
import { THEME } from './theme.js';
import { scenarioFor } from './scenario.js';
import { hasUp } from './treasury.js';
import { MARQUISE, ADJ, CLEARINGS, CARD_INFO } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, rules, openSlots, countOnMap, warriors, enemiesIn, battle, moveActions,
  moveWarriors, craftActions, doCraft, commonDaylightActions, applyCommon, birdsongCommon, commandWarren, cobbler, draw,
  discardDown, endAction, cardLabel, matches, spend, suitOf, step, rint, tokensOf, addVP, buildingsOf, fx, ctl,
  supplyOf, noteScore, TRACE,
} from './engine.js';
import { genericAnswer, bestBattle, bestMove, scoreMove, cardValue, lowestCard, threatNear, battleValue } from './aiutil.js';

const TYPES = ['sawmill', 'workshop', 'recruiter'];
const supply = (s) => supplyOf(s, 'marquise'); // stock less the map, officers and soldiers paid to the Guilds
const woodSupply = (s) => MARQUISE.wood - countOnMap(s, 'marquise', 'wood');
export const keepClearing = (s) => s.board.findIndex((c) => c.tok.some((t) => t.t === 'keep'));

export async function setup(s) {
  const corners = [0, 1, 2, 3];
  // The Witcher: Nilfgaard always holds Vizima.
  const W = s.opts && s.opts.ruleset === 'witcher' && THEME.start; // the map says where Nilfgaard starts
  const k = W ? W.palace : await ask(s, 'marquise', { type: 'keepCorner', text: 'Marquise: choose a corner clearing for your Keep.', options: corners.map((c) => ({ id: c, label: cname(c), clearing: c })) });
  C(s, k).tok.push({ t: 'keep', f: 'marquise' });
  const opp = CLEARINGS[k].opposite;
  // The Witcher: Nilfgaard garrisons Temeria and Aedirn, south of the Pontar.
  if (W) for (const [c, n] of Object.entries(W.garrison.marquise)) C(s, +c).w.marquise = n;
  else for (const c of s.board) if (c.id !== opp) c.w.marquise = 1;
  // The campaign: a second set of buildings runs the other occupied kingdom (Aedirn, from Vengerberg).
  // The second set's buildings: all three, or those listed in opts.nilSecond (an array of types; false for none).
  // The campaign's start scenario (js/scenario.js) may leave it out.
  const sec = (s.opts && s.opts.nilSecond) ?? scenarioFor(s, 'marquise').second;
  const second = Array.isArray(sec) ? sec : TYPES;
  for (const at of [k, ...(W && W.second !== undefined && sec !== false ? [W.second] : [])]) for (const t of at === k ? TYPES : second) {
    // Only where Nilfgaard has soldiers (in the campaign the Palace borders Pontaria, which it doesn't hold).
    const opts = [at, ...ADJ[at]].filter((c) => openSlots(s, c) > 0 && (!W || c === k || W.garrison.marquise[c]));
    const cid = await ask(s, 'marquise', { type: 'setupBuilding', bt: t, text: `Marquise: place your starting ${t}${at === k ? '' : ` near ${cname(at)}`}.`, options: opts.map((c) => ({ id: c, label: cname(c), clearing: c })) });
    placeBuilding(s, cid, t);
  }
  log(s, `Marquise set up the Keep in ${cname(k)}.`);
}

function placeBuilding(s, cid, t) {
  const c = C(s, cid);
  const i = c.b.indexOf(null);
  c.b[i] = { t, f: 'marquise' };
}

function woodGroup(s, cid) {
  // ruled clearings connected to cid through ruled clearings
  const seen = new Set([cid]); const q = [cid];
  while (q.length) { const x = q.shift(); for (const n of ADJ[x]) if (!seen.has(n) && rules(s, n, 'marquise')) { seen.add(n); q.push(n); } }
  return [...seen];
}
function woodIn(s, cids) { return cids.reduce((n, c) => n + tokensOf(s, c, 'marquise', 'wood').length, 0); }

// With nilTotal (new campaigns) a building scores by how many buildings Nilfgaard has in all, not of that kind:
// its kind's track at a third of the total (rounded), so a balanced build pays the same as stacking one kind.
// Timber for the next building of a kind (n already built). Short Witcher games use dearer buildings (nilCost);
// new campaigns cap it (nilCap, 5).
export function buildCost(s, n) {
  const c = (s.opts && s.opts.nilCost ? s.opts.nilCost : MARQUISE.cost)[n];
  return s.opts && s.opts.nilCap != null ? Math.min(c, s.opts.nilCap) : c;
}

export function buildVP(s, t, n) {
  const tr = MARQUISE.vp[t];
  if (!(s.opts && s.opts.nilTotal)) return tr[n];
  const all = TYPES.reduce((k, x) => k + countOnMap(s, 'marquise', x), 0);
  const i = Math.min(tr.length - 1, Math.round(all / 3));
  return s.opts.nilTotal === 'own' ? tr[i] : Math.max(...TYPES.map((x) => MARQUISE.vp[x][i])); // one track for all three kinds: the best step
}

function buildOptions(s) {
  const out = [];
  for (const t of TYPES) {
    const n = countOnMap(s, 'marquise', t);
    if (n >= MARQUISE.max) continue;
    const cost = buildCost(s, n);
    for (const c of s.board) {
      if (!rules(s, c.id, 'marquise') || openSlots(s, c.id) <= 0) continue;
      if (woodIn(s, woodGroup(s, c.id)) < cost) continue;
      out.push({ t, cid: c.id, cost, vp: buildVP(s, t, n) });
    }
  }
  return out;
}

function payWood(s, cid, cost) {
  const group = woodGroup(s, cid);
  // nearest first (BFS order)
  for (const c of group) {
    if (cost <= 0) break;
    const cl = C(s, c);
    for (let i = cl.tok.length - 1; i >= 0 && cost > 0; i--) if (cl.tok[i].t === 'wood') { cl.tok.splice(i, 1); cost--; }
  }
}

function daylightActions(s, st) {
  const p = P(s, 'marquise');
  const acts = [];
  if (!st.acted) acts.push(...craftActions(s, 'marquise'));
  if (st.left > 0) {
    for (const c of s.board) {
      if (!warriors(s, c.id, 'marquise')) continue;
      for (const d of enemiesIn(s, c.id, 'marquise')) acts.push({ type: 'battle', cid: c.id, def: d, path: [{ v: 'Battle', label: 'Battle' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: d, label: `Attack ${fname(d)}` }] });
      const mt = monsterTarget(s, c.id); if (mt) acts.push({ type: 'battle', cid: c.id, def: 'monster', path: [{ v: 'Battle', label: 'Battle' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'monster', label: mt.label }] });
    }
    const mv = moveActions(s, 'marquise');
    if (mv.length) acts.push({ type: 'march', at: [...new Set(mv.flatMap((m) => [m.from, m.to]))], path: [{ v: 'March', label: 'March (2 moves)' }] });
    if (!st.recruited && countOnMap(s, 'marquise', 'recruiter') && supply(s) > 0) acts.push({ type: 'recruit', at: s.board.filter((c) => c.b.some((b) => b && b.f === 'marquise' && b.t === 'recruiter')).map((c) => c.id), path: [{ v: 'Recruit', label: 'Recruit' }] });
    for (const b of buildOptions(s)) acts.push({ type: 'build', bt: b.t, cid: b.cid, cost: b.cost, vp: b.vp, path: [{ v: 'Build', label: 'Build' }, { v: b.t, label: `${b.t} (${b.cost} wood, ${b.vp} VP)` }, { v: 'c' + b.cid, label: cname(b.cid), clearing: b.cid }] });
    if (woodSupply(s) > 0) {
      for (const c of s.board) {
        if (!buildingsOf(s, c.id, 'marquise').some((b) => b.t === 'sawmill')) continue;
        for (const card of p.hand.filter((k) => matches(k, suitOf(c.id)))) acts.push({ type: 'overwork', cid: c.id, card: card.id, path: [{ v: 'Overwork', label: 'Overwork' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + card.id, label: `Spend ${cardLabel(card)}`, card: card.id, bySuit: true }] });
      }
    }
  }
  for (const card of p.hand.filter((k) => k.suit === 'bird')) acts.push({ type: 'extra', card: card.id, path: [{ v: 'Extra', label: 'Spend a bird for +1 action' }, { v: 'k' + card.id, label: cardLabel(card), card: card.id }] });
  acts.push(...commonDaylightActions(s, 'marquise'));
  acts.push(endAction('End Daylight'));
  return acts;
}

export async function turn(s) {
  const p = P(s, 'marquise');
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'marquise');
  let placed = 0;
  for (const c of s.board) for (const b of c.b) if (b && b.f === 'marquise' && b.t === 'sawmill' && woodSupply(s) > 0) { c.tok.push({ t: 'wood', f: 'marquise' }); placed++; }
  if (placed) log(s, `Marquise produce ${placed} wood.`);
  await step(s);
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  await commandWarren(s, 'marquise');
  const st = { left: MARQUISE.actions + (hasUp(s, 'marquise', 'action') ? 1 : 0), acted: false, recruited: false }; // Imperial Roads (treasury.js)
  s.ts.mq = st;
  for (let guard = 0; guard < 60; guard++) {
    const acts = daylightActions(s, st);
    const a = await chooseAction(s, 'marquise', acts, `Marquise Daylight: ${st.left} action${st.left === 1 ? '' : 's'} left`, { st });
    if (a) a.tap = ctl.lastTap;
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'marquise', a)) { await step(s); continue; }
    if (a.type === 'craft') { await doCraft(s, 'marquise', a.card); continue; }
    if (a.type === 'extra') { spend(s, 'marquise', a.card); st.left++; log(s, 'Marquise spend a bird for an extra action.'); continue; }
    st.acted = true; st.left--;
    if (a.type === 'battle') await battle(s, 'marquise', a.def, a.cid);
    else if (a.type === 'recruit') {
      st.recruited = true;
      let n = 0;
      for (const c of s.board) for (const b of c.b) if (b && b.f === 'marquise' && b.t === 'recruiter' && supply(s) > 0) { c.w.marquise = (c.w.marquise || 0) + 1; n++; }
      log(s, `Marquise recruit ${n} warrior${n === 1 ? '' : 's'}.`);
      await fx(s, { k: 'recruit', f: 'marquise', cids: s.board.filter((c) => c.b.some((b) => b && b.f === 'marquise' && b.t === 'recruiter')).map((c) => c.id) });
    } else if (a.type === 'build') {
      payWood(s, a.cid, a.cost);
      placeBuilding(s, a.cid, a.bt);
      log(s, `Marquise build a ${a.bt} in ${cname(a.cid)}.`);
      await fx(s, { k: 'build', f: 'marquise', cid: a.cid });
      addVP(s, 'marquise', a.vp, a.bt);
    } else if (a.type === 'overwork') {
      spend(s, 'marquise', a.card);
      C(s, a.cid).tok.push({ t: 'wood', f: 'marquise' });
      log(s, `Marquise overwork the sawmill in ${cname(a.cid)}.`);
      await fx(s, { k: 'place', f: 'marquise', cid: a.cid });
    } else if (a.type === 'march') {
      for (let m = 0; m < 2; m++) {
        const ma = moveActions(s, 'marquise', `Move ${m + 1} of 2`);
        if (!ma.length) break;
        ma.push(endAction('Stop marching'));
        const mv = await chooseAction(s, 'marquise', ma, `March: move ${m + 1} of 2. Tap your warriors, then where they go.`, { march: true, preFrom: m === 0 ? a.tap : undefined });
        if (!mv || mv.type === 'end') break;
        await moveWarriors(s, 'marquise', mv.from, mv.to, mv.n);
        await step(s);
      }
    }
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  await cobbler(s, 'marquise');
  const rec = countOnMap(s, 'marquise', 'recruiter');
  const n = 1 + MARQUISE.drawAt.filter((k) => rec >= k).length;
  draw(s, 'marquise', n);
  log(s, `Marquise draw ${n}.`);
  await discardDown(s, 'marquise');
  void p;
}

// ---------------- AI ----------------
function buildScore(s, a) {
  const threat = threatNear(s, a.cid, 'marquise');
  const own = warriors(s, a.cid, 'marquise');
  let v = a.vp + 1.5;
  if (s.opts.nilBuild && s.opts.nilBalance !== false) {
    // New campaigns: barracks (troops every turn) and forges (cards to craft) are the point; lumber
    // camps are only the means to the timber. Build the three at about the same rate, sawmills first
    // while there are too few to keep the timber coming.
    const n = { sawmill: countOnMap(s, 'marquise', 'sawmill'), workshop: countOnMap(s, 'marquise', 'workshop'), recruiter: countOnMap(s, 'marquise', 'recruiter') };
    const others = Object.keys(n).filter((k) => k !== a.bt);
    v += (others.reduce((t, k) => t + n[k], 0) / 2 - n[a.bt]) * (s.opts.nilBal ?? 0.35);
    // Timber feeds everything: keep enough lumber camps to pay for the rest (`nilMills`, 4 by default).
    if (a.bt === 'sawmill' && n.sawmill < (s.opts.nilMills ?? 4)) v += 1.5;
    if (a.bt !== 'sawmill') v += 0.5;
  } else {
    if (a.bt === 'sawmill') v += countOnMap(s, 'marquise', 'sawmill') < 3 ? 1.5 : 0.3;
    if (a.bt === 'recruiter') v += countOnMap(s, 'marquise', 'recruiter') < 3 ? 1 : 0;
    if (a.bt === 'workshop') v += 0.3;
  }
  if (threat >= own + 2) v -= 1.5;
  v -= a.cost * 0.3;
  return v;
}

export const ai = {
  answer(s, prompt) {
    if (prompt.type === 'keepCorner') {
      const o = prompt.options;
      return o[rint(s, o.length)].id;
    }
    if (prompt.type === 'setupBuilding') {
      const k = keepClearing(s);
      const o = prompt.options;
      const pref = prompt.bt === 'sawmill' ? o.filter((x) => x.id !== k) : o;
      const pick = (pref.length ? pref : o).sort((a, b) => openSlots(s, b.id) - openSlots(s, a.id));
      return pick[0].id;
    }
    return genericAnswer(s, 'marquise', prompt);
  },
  pickAction(s, actions, ctx) {
    const p = P(s, 'marquise');
    if (ctx.march || ctx.cobbler) {
      const moves = actions.filter((a) => a.type === 'move');
      if (TRACE.cur) for (const m of moves) noteScore(m, scoreMove(s, 'marquise', m));
      const { best, value } = bestMove(s, 'marquise', moves);
      return value > 0.3 ? best : actions.find((a) => a.end);
    }
    // Crafting comes before the first action and doesn't use one, so it's free points: craft every
    // item first (most VP first), and Stone or favour cards worth having (test option oldCraft).
    if (!(s.opts && s.opts.oldCraft)) {
      const crafts = actions.filter((a) => a.type === 'craft').map((a) => [a, p.hand.find((k) => k.id === a.card)]).filter(([, c]) => c);
      const worth = (c) => { const info = CARD_INFO[c.key]; return info.kind === 'item' ? 10 + info.vp : info.kind === 'favor' ? 2 : info.kind === 'persistent' ? 1.5 : 0; };
      const keep = (c) => c.suit === 'bird' && p.hand.filter((k) => k.suit === 'bird').length === 1 && CARD_INFO[c.key].kind !== 'item'; // a lone bird is an extra action
      const best = crafts.filter(([, c]) => worth(c) >= 1.5 && !keep(c)).sort((x, y) => worth(y[1]) - worth(x[1]))[0];
      if (best) return best[0];
    }
    const scored = [];
    for (const a of actions) {
      let v = 0;
      switch (a.type) {
        case 'craft': { const c = p.hand.find((k) => k.id === a.card); v = c.key.startsWith('favor') ? 2 : 1 + (cardValue(s, 'marquise', c) - 1) * 0.8; break; }
        case 'build': v = buildScore(s, a); break;
        case 'recruit': {
          const n = Math.min(countOnMap(s, 'marquise', 'recruiter'), (MARQUISE.warriors - countOnMap(s, 'marquise', 'warrior')));
          v = n * 0.9;
          if (s.opts.nilBuild && s.opts.nilRecruit !== false && n > 0 && s.round > 1) v = Math.max(v, 6); // the biggest army recruits every turn after the first
          break;
        }
        case 'battle': v = battleValue(s, 'marquise', a.def, a.cid) + (a.def === 'vagabond' ? -0.5 : 0); break;
        case 'march': { const { value } = bestMove(s, 'marquise', moveActions(s, 'marquise')); v = value > 0.5 ? 1 + value * 0.4 : 0.2; break; }
        case 'overwork': { const c = p.hand.find((k) => k.id === a.card); v = 1.6 - cardValue(s, 'marquise', c) * 0.5; break; }
        case 'extra': {
          const c = p.hand.find((k) => k.id === a.card);
          v = ctx.st.left === 0 && buildOptions(s).length ? 1.2 - cardValue(s, 'marquise', c) * 0.25 : -1;
          break;
        }
        case 'domPlay': v = -1; break;
        case 'end': v = 0.15; break;
        default: v = -1;
      }
      scored.push([v, a]); noteScore(a, v);
    }
    scored.sort((x, y) => y[0] - x[0]);
    // Avoid overworking cards needed: only pick overwork if no better use
    return scored[0][1];
  },
};
void lowestCard; void bestBattle; void rint;
