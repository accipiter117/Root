import { proposed } from './proposals.js';
import { hasUp } from './treasury.js';
import { THEME } from './theme.js';
import { monsterTarget, monsterAt, monsterPower } from './monsters.js';
import { EYRIE, ADJ, CLEARINGS } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, rules, openSlots, countOnMap, warriors, enemiesIn, battle, moveWarriors,
  craftActions, doCraft, commonDaylightActions, applyCommon, birdsongCommon, commandWarren, cobbler, draw, discardDown,
  endAction, cardLabel, matches, suitOf, step, takeFromHand, discard, addVP, buildingsOf, canMoveWarriors, has, rint, keepBlocks, fx, note,
  supplyOf, noteScore, TRACE, chron,
} from './engine.js';
import { genericAnswer, battleValue, scoreMove, cardValue, threatNear } from './aiutil.js';

const COLS = EYRIE.columns;
const supply = (s) => supplyOf(s, 'eyrie'); // stock less the map, officers and soldiers paid to the Guilds
const roosts = (s) => countOnMap(s, 'eyrie', 'roost');
// Where a Decree card lets you act, said plainly: "Recruit in a fox clearing", "Move from anywhere".
export function decreeWhere(col, su) {
  const C1 = col[0].toUpperCase() + col.slice(1); const prep = col === 'move' ? 'from' : 'in';
  return su === 'bird' ? `${C1} ${col === 'move' ? 'from anywhere' : 'anywhere'}` : `${C1} ${prep} a ${su}${THEME.id === 'witcher' ? '' : ' clearing'}`; // "Recruit in a village" in the Witcher ruleset
}
const hasRoost = (s, cid) => buildingsOf(s, cid, 'eyrie').some((b) => b.t === 'roost');
const roostsIn = (s, cid) => buildingsOf(s, cid, 'eyrie').filter((b) => b.t === 'roost').length;
// Test option multiRoost: several roosts (outposts) may share a clearing, and a recruit there places warriors at each.
const multi = (s) => !!(s.opts && s.opts.multiRoost);
const canRoost = (s, cid) => (multi(s) ? roostsIn(s, cid) < (s.opts.multiRoost === true ? 99 : s.opts.multiRoost) : !hasRoost(s, cid));
const recruitN = (s, cid) => (P(s, 'eyrie').ey.leader === 'charismatic' ? 2 : 1) * (multi(s) ? Math.max(1, roostsIn(s, cid)) : 1);

function placeViziers(s) {
  const e = P(s, 'eyrie').ey;
  for (const col of EYRIE.leaders[e.leader].viziers) e.decree[col].push({ vizier: true, suit: 'bird' });
}

async function chooseLeader(s) {
  const e = P(s, 'eyrie').ey;
  let avail = Object.keys(EYRIE.leaders).filter((l) => !e.usedLeaders.includes(l));
  if (!avail.length) { e.usedLeaders = e.leader ? [e.leader] : []; avail = Object.keys(EYRIE.leaders).filter((l) => !e.usedLeaders.includes(l)); }
  const l = await ask(s, 'eyrie', { type: 'leader', text: 'Eyrie: choose a new leader.', options: avail.map((k) => ({ id: k, label: `${EYRIE.leaders[k].name}: ${EYRIE.leaders[k].text}` })) });
  e.leader = l; e.usedLeaders.push(l);
  placeViziers(s);
  log(s, `Eyrie crown the ${EYRIE.leaders[l].name}.`);
}

export async function setup(s) {
  const p = P(s, 'eyrie');
  p.ey = { leader: null, usedLeaders: [], decree: { recruit: [], move: [], battle: [], build: [] } };
  let corner;
  const keep = s.board.findIndex((c) => c.tok.some((t) => t.t === 'keep'));
  if (s.opts && s.opts.ruleset === 'witcher' && THEME.start) corner = THEME.start.roost; // Redania's capital, Tretogor
  else if (keep >= 0) corner = CLEARINGS[keep].opposite;
  else corner = await ask(s, 'eyrie', { type: 'eyrieCorner', text: 'Eyrie: choose a corner to start.', options: [0, 1, 2, 3].map((c) => ({ id: c, label: cname(c), clearing: c })) });
  const c = C(s, corner);
  c.b[c.b.indexOf(null)] = { t: 'roost', f: 'eyrie' };
  c.w.eyrie = (s.opts && s.opts.ruleset === 'witcher' && THEME.start && THEME.start.roostN) || 6;
  // The Witcher: Redania also garrisons its northern towns and the Kaedwen it has taken.
  if (s.opts && s.opts.ruleset === 'witcher' && s.opts.redGarrison !== false) for (const [id, n] of (Array.isArray(s.opts.redGarrison) ? s.opts.redGarrison.map((c) => [c, 1]) : Object.entries(THEME.start.garrison.eyrie))) C(s, +id).w.eyrie = (C(s, +id).w.eyrie || 0) + n;
  log(s, `Eyrie take roost in ${cname(corner)}.`);
  await chooseLeader(s);
}

export function decreeCards(s) { const d = P(s, 'eyrie').ey.decree; return COLS.flatMap((k) => d[k]); }

// ---- options for resolving a decree card ----
function optionsFor(s, col, suit) {
  const ok = (cid) => suit === 'bird' || suitOf(cid) === suit;
  const out = [];
  if (col === 'recruit') {
    if (supply(s) <= 0) return out;
    for (const c of s.board) if (ok(c.id) && hasRoost(s, c.id)) out.push({ type: 'recruit', cid: c.id, path: [{ v: 'c' + c.id, label: `Recruit in ${cname(c.id)}`, clearing: c.id }] });
  } else if (col === 'move') {
    for (const c of s.board) {
      if (!ok(c.id) || !warriors(s, c.id, 'eyrie')) continue;
      for (const to of ADJ[c.id]) {
        if (!canMoveWarriors(s, 'eyrie', c.id, to)) continue;
        for (let n = warriors(s, c.id, 'eyrie'); n >= 1; n--) out.push({ type: 'move', from: c.id, to, n, path: [{ v: 'f' + c.id, label: `From ${cname(c.id)}`, clearing: c.id }, { v: 't' + to, label: `To ${cname(to)}`, clearing: to }, { v: 'n' + n, label: `${n} warrior${n > 1 ? 's' : ''}` }] });
      }
    }
  } else if (col === 'battle') {
    for (const c of s.board) {
      if (!ok(c.id) || !warriors(s, c.id, 'eyrie')) continue;
      for (const d of enemiesIn(s, c.id, 'eyrie')) out.push({ type: 'battle', cid: c.id, def: d, path: [{ v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: d, label: `Attack ${fname(d)}` }] });
      const mt = monsterTarget(s, c.id); if (mt) out.push({ type: 'battle', cid: c.id, def: 'monster', path: [{ v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'monster', label: mt.label }] });
    }
  } else if (col === 'build') {
    if (roosts(s) >= EYRIE.roosts) return out;
    for (const c of s.board) if (ok(c.id) && rules(s, c.id, 'eyrie') && canRoost(s, c.id) && openSlots(s, c.id) > 0 && !keepBlocks(s, c.id, 'eyrie')) out.push({ type: 'build', cid: c.id, path: [{ v: 'c' + c.id, label: `Build roost in ${cname(c.id)}`, clearing: c.id }] });
  }
  return out;
}

async function turmoil(s) {
  const p = P(s, 'eyrie'); const e = p.ey;
  const birds = decreeCards(s).filter((c) => c.suit === 'bird').length;
  log(s, 'The Eyrie fall into Turmoil!'); chron(s, 'coup');
  const cap = (s.opts && s.opts.unrestCap) || (proposed(s, 'coupCap') ? 3 : 0); // test option unrestCap; proposal coupCap (js/proposals.js)
  const loss = hasUp(s, 'eyrie', 'coupFree') ? 0 : cap ? Math.min(birds, cap) : birds; // the Royal Treasury (treasury.js)
  if (loss) addVP(s, 'eyrie', -loss, 'Turmoil');
  for (const k of COLS) { for (const c of e.decree[k]) if (!c.vizier) discard(s, c); e.decree[k] = []; }
  await chooseLeader(s);
}

export async function turn(s) {
  const p = P(s, 'eyrie'); const e = p.ey;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'eyrie');
  if (!p.hand.length) { draw(s, 'eyrie', 1); log(s, 'Eyrie issue emergency orders (draw a card).'); }
  // Add to decree
  let added = 0; let birds = 0; let suited = 0;
  const placed = []; // { card, col } added this Birdsong, so a human can take the last one back
  for (;;) {
    // At most EYRIE.maxBirds bird cards; a second one only once a suited card is in too.
    const birdOk = birds < EYRIE.maxBirds && (birds === 0 || suited > 0);
    const cards = added < EYRIE.decreeMax ? p.hand.filter((c) => birdOk || c.suit !== 'bird') : [];
    // Full (or nothing left to add): a human still gets to confirm or take the last card back.
    if (!cards.length && !(p.human && placed.length)) break;
    const opts = cards.map((c) => ({ id: c.id, label: cardLabel(c), card: c.id }));
    if (added >= 1) opts.push({ id: 'done', label: 'Done adding' });
    if (p.human && placed.length) opts.push({ id: '__back', label: 'Take back the last card', tone: 'back' });
    const cid = await ask(s, 'eyrie', { type: 'decreeCard', bySuit: true, n: added, text: cards.length ? `Eyrie: add a card to the Decree (${added + 1} of up to ${EYRIE.decreeMax}).` : 'Eyrie: the Decree is set. Done, or take the last card back?', options: opts });
    if (cid === 'done') break;
    if (cid === '__back') { // a human takes the last card back into hand
      const last = placed.pop(); const d = e.decree[last.col]; d.splice(d.lastIndexOf(last.card), 1); p.hand.push(last.card);
      if (last.card.suit === 'bird') birds--; else suited--; added--;
      log(s, 'Eyrie take a card back from the Decree.'); continue;
    }
    const card = p.hand.find((c) => c.id === cid);
    const colOpts = COLS.map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1) }));
    if (p.human) colOpts.push({ id: '__back', label: 'Back', tone: 'back' });
    const col = await ask(s, 'eyrie', { type: 'decreeCol', card, text: `Add the ${card.vizier ? 'vizier' : card.suit} card to which column?`, options: colOpts });
    if (col === '__back') continue; // pick a different card
    takeFromHand(s, 'eyrie', cid);
    note(s, { k: 'play', f: 'eyrie', card: { id: card.id, key: card.key, suit: card.suit, cost: card.cost }, verb: 'decree', col });
    e.decree[col].push(card); placed.push({ card, col });
    if (card.suit === 'bird') birds++; else suited++;
    added++;
    log(s, `Eyrie add a ${card.suit} card to ${col}.`);
  }
  if (!roosts(s)) {
    let min = Infinity; let cands = [];
    for (const c of s.board) {
      if (openSlots(s, c.id) <= 0 || keepBlocks(s, c.id, 'eyrie')) continue;
      const n = s.players.reduce((t, q) => t + warriors(s, c.id, q.f), 0);
      if (n < min) { min = n; cands = [c.id]; } else if (n === min) cands.push(c.id);
    }
    if (cands.length) {
      const cid = await ask(s, 'eyrie', { type: 'newRoost', text: 'Eyrie: place a new roost and 3 warriors.', options: cands.map((c) => ({ id: c, label: cname(c), clearing: c })) });
      const c = C(s, cid); c.b[c.b.indexOf(null)] = { t: 'roost', f: 'eyrie' };
      c.w.eyrie = (c.w.eyrie || 0) + Math.min(3, supply(s));
      log(s, `Eyrie found a new roost in ${cname(cid)}.`);
      await fx(s, { k: 'build', f: 'eyrie', cid });
    }
  }
  await step(s);
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  await commandWarren(s, 'eyrie');
  // Craft phase
  for (let g = 0; g < 20; g++) {
    const acts = [...craftActions(s, 'eyrie'), ...commonDaylightActions(s, 'eyrie'), endAction('Resolve the Decree')];
    const a = await chooseAction(s, 'eyrie', acts, 'Eyrie Daylight: craft, then resolve the Decree', { craftPhase: true });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'eyrie', a)) continue;
    if (a.type === 'craft') await doCraft(s, 'eyrie', a.card);
  }
  // Resolve decree
  let failed = false;
  outer: for (const col of COLS) {
    const pending = e.decree[col].slice();
    s.ts.decree = { col, done: [] }; // for the UI: the column being carried out and the cards already used
    while (pending.length) {
      // Bots resolve specific suits before birds. A human just picks a settlement: every card left in
      // the column offers its settlements at once, and the one picked spends the card of its own suit
      // (a bird only when no suited card matches).
      pending.sort((a, b) => (a.suit === 'bird') - (b.suit === 'bird'));
      let card = pending[0]; let opts;
      if (p.human && new Set(pending.map((c) => c.suit)).size > 1) {
        const seen = new Set(); opts = [];
        for (const su of new Set(pending.map((c) => c.suit))) for (const o of optionsFor(s, col, su)) { const k = o.path.map((x) => x.v).join('|'); if (!seen.has(k)) { seen.add(k); opts.push(o); } }
      } else opts = optionsFor(s, col, card.suit);
      if (!opts.length) { failed = true; log(s, `Eyrie cannot ${col} in a ${card.suit === 'bird' ? 'any' : card.suit} clearing.`); break outer; }
      const left = pending.length > 1 ? ` (${pending.length} cards left)` : '';
      // What is still to come this turn, so the bot can keep it possible (ai.pickAction).
      const rest = Object.fromEntries(COLS.map((k) => [k, COLS.indexOf(k) < COLS.indexOf(col) ? [] : k === col ? pending.slice(1) : e.decree[k].slice()]));
      const a = await chooseAction(s, 'eyrie', opts, p.human ? `Decree: ${col}${left}.` : `Decree: ${col} (${card.suit})`, { decree: col, rest });
      if (p.human) { const at = a.type === 'move' ? a.from : a.cid; card = pending.find((c) => c.suit !== 'bird' && c.suit === suitOf(at)) || pending.find((c) => c.suit === 'bird') || card; }
      pending.splice(pending.indexOf(card), 1);
      s.ts.decree.done.push(e.decree[col].indexOf(card));
      if (a.type === 'recruit') {
        const n = Math.min(recruitN(s, a.cid), supply(s));
        C(s, a.cid).w.eyrie = (C(s, a.cid).w.eyrie || 0) + n;
        log(s, `Eyrie recruit ${n} in ${cname(a.cid)}.`);
        await fx(s, { k: 'recruit', f: 'eyrie', cids: [a.cid] });
      } else if (a.type === 'move') await moveWarriors(s, 'eyrie', a.from, a.to, a.n);
      else if (a.type === 'battle') await battle(s, 'eyrie', a.def, a.cid);
      else if (a.type === 'build') {
        const c = C(s, a.cid); c.b[c.b.indexOf(null)] = { t: 'roost', f: 'eyrie' };
        log(s, `Eyrie build a roost in ${cname(a.cid)}.`);
        await fx(s, { k: 'build', f: 'eyrie', cid: a.cid });
      }
      await step(s);
    }
  }
  delete s.ts.decree;
  if (failed) await turmoil(s);
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  await cobbler(s, 'eyrie');
  const r = roosts(s);
  if (EYRIE.roostVP[r]) addVP(s, 'eyrie', EYRIE.roostVP[r], 'roosts');
  const n = 1 + EYRIE.drawAt.filter((k) => r >= k).length;
  draw(s, 'eyrie', n);
  await discardDown(s, 'eyrie');
}

// ---------------- AI ----------------
// Conservative feasibility test for a decree on the current board.
function feasible(s, decree) {
  const need = {};
  for (const col of COLS) for (const c of decree[col]) { const k = col + ':' + c.suit; need[k] = (need[k] || 0) + 1; }
  const sup = supply(s);
  let recruits = 0;
  for (const [k, n] of Object.entries(need)) {
    const [col, suit] = k.split(':');
    const ok = (cid) => suit === 'bird' || suitOf(cid) === suit;
    if (col === 'recruit') { recruits += n; if (!s.board.some((c) => ok(c.id) && hasRoost(s, c.id))) return false; }
    if (col === 'move') {
      const w = s.board.filter((c) => ok(c.id)).reduce((t, c) => t + (ADJ[c.id].some((to) => canMoveWarriors(s, 'eyrie', c.id, to)) ? warriors(s, c.id, 'eyrie') : 0), 0);
      if (w < n) return false;
    }
    if (col === 'battle') {
      const spots = s.board.filter((c) => ok(c.id) && warriors(s, c.id, 'eyrie') >= 1 && enemiesIn(s, c.id, 'eyrie').length);
      const tot = spots.reduce((t, c) => t + warriors(s, c.id, 'eyrie'), 0);
      if (!spots.length || tot < n + 1) return false;
    }
    if (col === 'build') {
      const canMove = decree.move.length > 0;
      const spots = s.board.filter((c) => ok(c.id) && canRoost(s, c.id) && openSlots(s, c.id) > 0 && !keepBlocks(s, c.id, 'eyrie') && (rules(s, c.id, 'eyrie')
        || (canMove && enemyWar(s, c.id) <= 1 && ADJ[c.id].some((a) => warriors(s, a, 'eyrie') >= 3 + enemyWar(s, c.id)))));
      if (spots.length < n || roosts(s) + n > EYRIE.roosts) return false;
    }
  }
  if (recruits > sup) return false;
  return true;
}

// A dry run of the whole Decree on a copy of the board, resolving each card the way the bot
// would and assuming battles go badly, so the bot only commits to orders it can carry out.
// With turns > 1 it carries the same Decree out again on the board it leaves behind, and returns how
// many turns in a row it holds (test option eyrieLook, default 3), so the bot plans a Decree it can keep up.
function simulate(s, decree, turns = 1, out) {
  const sim = JSON.parse(JSON.stringify(s));
  for (let t = 0; t < turns; t++) { const ok = simOnce(sim, decree); if (t === 0 && out) out.fragile = sim.fragile || 0; if (!ok) return turns === 1 ? false : t; }
  return turns === 1 ? true : turns;
}
// One action's rough effect on a copy of the board (the same guesses the dry run makes).
function simApply(sim, a) {
  const c = C(sim, a.cid ?? a.from);
  if (a.type === 'recruit') c.w.eyrie = (c.w.eyrie || 0) + Math.min(recruitN(sim, a.cid), supply(sim));
  else if (a.type === 'move') { c.w.eyrie -= a.n; C(sim, a.to).w.eyrie = (C(sim, a.to).w.eyrie || 0) + a.n; }
  else if (a.type === 'battle') { c.w.eyrie = Math.max(0, (c.w.eyrie || 0) - 2); if (a.def !== 'vagabond' && a.def !== 'monster') c.w[a.def] = Math.max(0, (c.w[a.def] || 0) - 1); }
  else if (a.type === 'build') c.b[c.b.indexOf(null)] = { t: 'roost', f: 'eyrie' };
}
function simOnce(sim, decree) {
  const keep = TRACE.cur; TRACE.cur = null; // a dry run's choices aren't the bot's real ones
  try { return simRun(sim, decree); } finally { TRACE.cur = keep; }
}
function simRun(sim, decree) {
  for (const col of COLS) {
    const cards = decree[col].slice().sort((a, b) => (a.suit === 'bird') - (b.suit === 'bird'));
    for (const card of cards) {
      const opts = optionsFor(sim, col, card.suit);
      if (!opts.length) return false;
      // With seven other armies on the campaign map the board shifts a lot between turns, so a card with
      // only one place to go is fragile (counted for planDecree; test option eyrieMargin: 0 to ignore).
      if (opts.length === 1 || (col === 'battle' && new Set(opts.map((o) => o.cid)).size === 1)) sim.fragile = (sim.fragile || 0) + 1;
      const a = ai.pickAction(sim, opts, { decree: col });
      if (a.type === 'recruit' && supply(sim) <= 0) return false;
      simApply(sim, a);
    }
  }
  return true;
}

function enemyWar(s, cid) { return s.players.reduce((t, q) => (q.f === 'eyrie' || q.f === 'vagabond' ? t : t + warriors(s, cid, q.f) + C(s, cid).b.filter((b) => b && b.f === q.f).length), 0); }

function cloneDecree(d) { return Object.fromEntries(COLS.map((k) => [k, d[k].slice()])); }

function planDecree(s) {
  const p = P(s, 'eyrie'); const e = p.ey;
  let best = null; let bv = -Infinity;
  const r = roosts(s);
  // Recruit cards fire every turn, so don't let them outrun the warrior supply.
  const per = e.leader === 'charismatic' ? 2 : 1;
  const recruitLoad = (e.decree.recruit.length + 1) * per;
  const spare = supply(s) - recruitLoad;
  const colWant = { recruit: spare < 2 ? -6 : r <= 4 ? 1.6 : 0.8, move: 1.3, battle: supply(s) < 5 ? 2.2 : 1.0, build: r < 7 ? 2.0 : -5 };
  for (const card of p.hand) {
    for (const col of COLS) {
      const d = cloneDecree(e.decree); d[col].push(card);
      const fr = {};
      if (!feasible(s, d) || !simulate(s, d, 1, fr)) continue;
      // Look ahead: a Decree that only works this turn is a trap.
      const look = (s.opts && s.opts.eyrieLook) ?? 3;
      const held = look > 1 ? simulate(s, d, look) : look;
      let v = colWant[col] - (look > 1 ? (held < 2 ? 1.6 : held < 3 ? 0.6 : 0) : 0) + (d[col].length > 3 ? -0.6 * (d[col].length - 3) : 0);
      v -= cardValue(s, 'eyrie', card) * 0.4;
      v -= fr.fragile * ((s.opts && s.opts.eyrieMargin) ?? (s.opts && s.opts.map === 'continent' ? 0.7 : 0));
      if (card.suit === 'bird') v += col === 'build' || col === 'battle' ? 0.8 : 0.2;
      if (card.key === 'ambush') v -= 1;
      if (v > bv) { bv = v; best = { card: card.id, col }; }
    }
  }
  return best;
}

export const ai = {
  plan: null,
  answer(s, prompt) {
    const p = P(s, 'eyrie');
    if (prompt.type === 'eyrieCorner') return prompt.options[rint(s, 4)].id;
    if (prompt.type === 'leader') {
      // A recruit vizier fires every turn, so with few warriors left pick a leader without one.
      const pref = supply(s) < 8 ? ['despot', 'commander', 'builder', 'charismatic'] : ['builder', 'despot', 'charismatic', 'commander'];
      const ids = prompt.options.map((o) => o.id);
      return pref.find((x) => ids.includes(x));
    }
    if (prompt.type === 'decreeCard') {
      const plan = planDecree(s);
      if (!plan) {
        if (prompt.n === 0) {
          // must add: pick bird if any else lowest risk card into move
          // Nothing is safe: pick the order least likely to fail. Recruiting at a roost almost
          // always works, so try every card there first, then moves.
          let pick = null;
          for (const col of ['recruit', 'move', 'battle']) {
            for (const c of p.hand.slice().sort((a, b) => cardValue(s, 'eyrie', a) - cardValue(s, 'eyrie', b))) {
              const d = cloneDecree(P(s, 'eyrie').ey.decree); d[col].push(c);
              if (simulate(s, d)) { pick = { card: c.id, col }; break; }
            }
            if (pick) break;
          }
          const bird = p.hand.find((c) => c.suit === 'bird');
          this.plan = pick || { card: (bird || p.hand[0]).id, col: 'recruit' };
          return this.plan.card;
        }
        return 'done';
      }
      if (prompt.n >= 1 && p.hand.length <= 1) return 'done';
      if (prompt.n >= 1 && !prompt.options.some((o) => o.id === plan.card)) return 'done';
      this.plan = plan;
      return plan.card;
    }
    if (prompt.type === 'decreeCol') return this.plan && this.plan.card === prompt.card.id ? this.plan.col : 'move';
    if (prompt.type === 'newRoost') return prompt.options[0].id;
    return genericAnswer(s, 'eyrie', prompt);
  },
  pickAction(s, actions, ctx) {
    const p = P(s, 'eyrie');
    if (ctx.craftPhase) {
      const crafts = actions.filter((a) => a.type === 'craft');
      if (crafts.length) {
        // Prefer crafting cards not otherwise needed
        const c = crafts.map((a) => [a, p.hand.find((k) => k.id === a.card)]).sort((x, y) => cardValue(s, 'eyrie', y[1]) - cardValue(s, 'eyrie', x[1]))[0];
        const info = c[1].key;
        if (!['ambush'].includes(info) && (c[1].key.startsWith('favor') || cardValue(s, 'eyrie', c[1]) >= 1.5)) return c[0];
      }
      return actions.find((a) => a.end);
    }
    if (ctx.cobbler) {
      const moves = actions.filter((a) => a.type === 'move');
      let best = null; let bv = 0.4;
      for (const m of moves) { const v = scoreMove(s, 'eyrie', m); noteScore(m, v); if (v > bv) { bv = v; best = m; } }
      return best || actions.find((a) => a.end);
    }
    // Carrying out the Decree: prefer a choice that leaves the rest of it possible (a Coup costs points
    // and the leader). Test option eyrieKeep: false for the old bot.
    const keepUp = ctx.rest && !(s.opts && s.opts.eyrieKeep === false) && Object.values(ctx.rest).some((x) => x.length) && actions.length > 1;
    const restOK = (a) => { const sim = JSON.parse(JSON.stringify(s)); simApply(sim, a); return simOnce(sim, ctx.rest); };
    let best = actions[0]; let bv = -Infinity;
    for (const a of actions) {
      let v = keepUp && !restOK(a) ? -20 : 0;
      if (a.type === 'recruit') v += threatNear(s, a.cid, 'eyrie') - warriors(s, a.cid, 'eyrie') * 0.3;
      else if (a.type === 'move') {
        v += scoreMove(s, 'eyrie', a);
        const e = P(s, 'eyrie').ey;
        const wantBuild = e.decree.build.some((c) => c.suit === 'bird' || c.suit === suitOf(a.to));
        if (wantBuild && canRoost(s, a.to) && openSlots(s, a.to) > 0 && warriors(s, a.to, 'eyrie') + a.n > enemyWar(s, a.to)) v += 3;
      }
      else if (a.type === 'battle') v += battleValue(s, 'eyrie', a.def, a.cid);
      else if (a.type === 'build') v += 5 - threatNear(s, a.cid, 'eyrie') + warriors(s, a.cid, 'eyrie');
      noteScore(a, v); if (v > bv) { bv = v; best = a; }
    }
    return best;
  },
};
void has; void matches;
