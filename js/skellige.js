// Skellige (built on Root's Lords of the Hundreds). The clans of the Isles under their Jarl, with
// longships, berserkers and the sagas; they hold coastline nobody else dares stand on.
//   The Jarl: a single great piece (a 'jarl' token) that counts as two soldiers for rule and fights as
//   two more (engine.js ruler(), battle()). He can't be killed: if he is left alone with an enemy
//   after a battle, he goes home to Kaer Trolde.
//   Plunder: when the Jarl's battle removes an enemy building, Skellige take an item (1 VP); weapons
//   (sword, crossbow, hammer) add to his Prowess (moves and battles on his own each Day), the rest to
//   Command (clan actions each Day).
//   Clan mood, chosen each Dawn (SKELLIGE.moods).
//   Raiding fires: each Dawn every fire may spread to a neighbouring region of a rolled type, burning
//   an enemy building there.
//   Longships: Skellige sail free (engine.js seaCrossing). Raiders: tokens on coastal regions; anyone
//   else setting sail from one pays Skellige a card or fights the Raiders.
//   Dawn: mood, fires spread, recruit at each longhall.
//   Day: craft at longhalls; clan actions up to Command: move, battle, build a longhall (a card of the
//   region's type, where Skellige rule), recruit at a longhall, light a fire, set Raiders; then the
//   Jarl's advance, up to Prowess times: move him (with clansmen if he likes) and battle.
//   Dusk: Tribute, VP for regions Skellige rule with no enemy pieces (SKELLIGE.tribute, 6 at most);
//   draw 1 plus 1 for every 3 longhalls, discard down.
import { SKELLIGE } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, openSlots, warriors, battle, moveWarriors, craftActions, doCraft,
  commonDaylightActions, applyCommon, birdsongCommon, draw, discardDown, endAction, suitOf, addVP, fx, step, supplyOf,
  rules, matches, cardLabel, spend, moveActions, countOnMap, enemiesIn, neighbours, removePieceAt, rint, hasPieces,
} from './engine.js';
import { THEME } from './theme.js';
import { genericAnswer, scoreMove, cardValue, battleValue, threatNear } from './aiutil.js';
import { battleActs, bestOf, commonScore } from './kit.js';

const WEAPONS = ['sword', 'crossbow', 'hammer'];
const jarlAt = (s) => { const c = s.board.find((x) => x.tok.some((t) => t.t === 'jarl')); return c ? c.id : null; };
const prowess = (p) => 1 + p.sk.plunder.filter((i) => WEAPONS.includes(i)).length;
const command = (p) => SKELLIGE.command + Math.min(3, p.sk.plunder.filter((i) => !WEAPONS.includes(i)).length) + (p.sk.mood === 'wanderlust' ? 1 : 0);
const coastal = (cid) => !!(THEME.start && THEME.start.water && THEME.start.water.includes(cid));
const fireAt = (s, cid) => C(s, cid).tok.some((t) => t.f === 'skellige' && t.t === 'fire');
const raiderAt = (s, cid) => C(s, cid).tok.some((t) => t.f === 'skellige' && t.t === 'raider');

export async function setup(s) {
  const p = P(s, 'skellige');
  p.sk = { plunder: [], mood: null };
  const st = THEME.start || {};
  for (const [cid, n] of Object.entries((st.garrison && st.garrison.skellige) || {})) C(s, +cid).w.skellige = n;
  const home = st.skelligeHome;
  if (home !== undefined) { const c = C(s, home); const i = c.b.indexOf(null); if (i >= 0) c.b[i] = { t: 'longhall', f: 'skellige' }; c.tok.push({ t: 'jarl', f: 'skellige' }); }
  log(s, `The Jarl of Skellige calls the clans to ${home !== undefined ? cname(home) : 'the Isles'}.`);
}

// The Jarl fights as two more; a Berserker mood adds a hit when Skellige attack.
export function skelligeExtra(s, att, cid) { if (att !== 'skellige') return 0; const p = P(s, 'skellige'); return (p.sk && p.sk.mood === 'berserker' ? 1 : 0) + (jarlAt(s) === cid ? 1 : 0); }
// After a battle: plunder, and the Jarl goes home if his clansmen are gone and an enemy holds the field.
export async function skelligeAfter(s, att, def, cid) {
  if (!s.players.some((p) => p.f === 'skellige')) return;
  const j = jarlAt(s);
  if (j === cid && !warriors(s, cid, 'skellige') && enemiesIn(s, cid, 'skellige').some((g) => warriors(s, cid, g))) {
    const home = THEME.start && THEME.start.skelligeHome !== undefined ? THEME.start.skelligeHome : cid;
    if (home !== cid) { const c = C(s, cid); c.tok.splice(c.tok.findIndex((t) => t.t === 'jarl'), 1); C(s, home).tok.push({ t: 'jarl', f: 'skellige' }); log(s, `The Jarl falls back to ${cname(home)}.`); }
  }
}
export async function skelligeRemoved(s, cid, b, by) {
  if (by !== 'skellige' || !b.f || b.f === 'skellige' || b.t === 'ruin' || b.t === 'wood') return;
  const p = P(s, 'skellige');
  if (p.sk.mood === 'saga') addVP(s, 'skellige', 1, 'a saga of the raid');
  if (jarlAt(s) === cid && s.ts.f === 'skellige') {
    const pool = Object.entries(s.items).filter(([, n]) => n > 0).map(([k]) => k);
    if (pool.length) { const it = pool[rint(s, pool.length)]; s.items[it]--; p.sk.plunder.push(it); addVP(s, 'skellige', 1, `plunder (${it})`); }
  }
}

async function spreadFires(s) {
  for (const c of s.board.filter((x) => fireAt(s, x.id))) {
    if (countOnMap(s, 'skellige', 'fire') >= SKELLIGE.fires) break;
    const suit = ['fox', 'rabbit', 'mouse'][rint(s, 3)];
    const to = neighbours(s, 'skellige', c.id).filter((n) => suitOf(n) === suit && !fireAt(s, n));
    if (!to.length) continue;
    const t = to[rint(s, to.length)];
    C(s, t).tok.push({ t: 'fire', f: 'skellige' });
    log(s, `The raiding fire spreads to ${cname(t)}.`);
    const i = C(s, t).b.findIndex((b) => b && b.f && b.f !== 'skellige' && b.t !== 'ruin');
    if (i >= 0) await removePieceAt(s, t, 'b', i, 'skellige');
    await fx(s, { k: 'place', f: 'skellige', cid: t });
  }
}

export async function turn(s) {
  const p = P(s, 'skellige'); const sk = p.sk;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'skellige');
  sk.mood = await ask(s, 'skellige', { type: 'mood', text: 'Choose the clans\' mood for this round.', options: Object.entries(SKELLIGE.moods).map(([k, t]) => ({ id: k, label: t })) });
  log(s, `The clans are ${({ berserker: 'berserk', feasting: 'feasting', saga: 'saga-proud', wanderlust: 'restless' })[sk.mood]}.`);
  await spreadFires(s);
  for (const c of s.board) for (let k = 0; k < c.b.filter((b) => b && b.f === 'skellige' && b.t === 'longhall').length * (sk.mood === 'feasting' ? 2 : 1); k++) if (supplyOf(s, 'skellige') > 0) c.w.skellige = (c.w.skellige || 0) + 1;
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  let left = command(p);
  for (let n = 0; n < 40; n++) {
    const acts = [...craftActions(s, 'skellige'), ...commonDaylightActions(s, 'skellige')];
    if (left > 0) {
      acts.push(...moveActions(s, 'skellige', 'Move'), ...battleActs(s, 'skellige'));
      for (const c of s.board) {
        const ruled = rules(s, c.id, 'skellige');
        if (ruled && openSlots(s, c.id) > 0 && countOnMap(s, 'skellige', 'longhall') < SKELLIGE.longhalls && !C(s, c.id).b.some((b) => b && b.t === 'longhall')) for (const k of p.hand.filter((x) => matches(x, suitOf(c.id)))) acts.push({ type: 'longhall', cid: c.id, card: k.id, path: [{ v: 'Longhall', label: 'Build a longhall' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
        if (supplyOf(s, 'skellige') > 0 && C(s, c.id).b.some((b) => b && b.f === 'skellige' && b.t === 'longhall')) acts.push({ type: 'recruit', cid: c.id, path: [{ v: 'Recruit', label: 'Recruit' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
        if (ruled && !fireAt(s, c.id) && countOnMap(s, 'skellige', 'fire') < SKELLIGE.fires) for (const k of p.hand.filter((x) => matches(x, suitOf(c.id)))) acts.push({ type: 'fire', cid: c.id, card: k.id, path: [{ v: 'Fire', label: 'Light a raiding fire' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
        if (coastal(c.id) && warriors(s, c.id, 'skellige') && !raiderAt(s, c.id) && countOnMap(s, 'skellige', 'raider') < SKELLIGE.raiders) acts.push({ type: 'raider', cid: c.id, path: [{ v: 'Raiders', label: 'Set Raiders in a port' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
      }
    }
    acts.push(endAction('End clan actions'));
    const a = await chooseAction(s, 'skellige', acts, `Skellige Day: ${left} clan action${left === 1 ? '' : 's'} left`, { daylight: true });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'skellige', a)) continue;
    if (a.type === 'craft') { await doCraft(s, 'skellige', a.card); continue; }
    left--;
    if (a.type === 'move') await moveWarriors(s, 'skellige', a.from, a.to, a.n);
    else if (a.type === 'battle') await battle(s, 'skellige', a.def, a.cid);
    else if (a.type === 'longhall') {
      spend(s, 'skellige', a.card); const n = countOnMap(s, 'skellige', 'longhall'); const c = C(s, a.cid); c.b[c.b.indexOf(null)] = { t: 'longhall', f: 'skellige' }; log(s, `Skellige raise a longhall in ${cname(a.cid)}.`); await fx(s, { k: 'build', f: 'skellige', cid: a.cid });
      const v = (SKELLIGE.longhallVP || [])[n]; if (v) addVP(s, 'skellige', v, 'a new longhall');
    }
    else if (a.type === 'recruit') { C(s, a.cid).w.skellige = (C(s, a.cid).w.skellige || 0) + 1; log(s, `Clansmen gather in ${cname(a.cid)}.`); await fx(s, { k: 'recruit', f: 'skellige', cids: [a.cid] }); }
    else if (a.type === 'fire') { spend(s, 'skellige', a.card); C(s, a.cid).tok.push({ t: 'fire', f: 'skellige' }); log(s, `Skellige light a raiding fire in ${cname(a.cid)}.`); await fx(s, { k: 'place', f: 'skellige', cid: a.cid }); }
    else if (a.type === 'raider') { C(s, a.cid).tok.push({ t: 'raider', f: 'skellige' }); log(s, `Skellige Raiders take the port of ${cname(a.cid)}.`); await fx(s, { k: 'place', f: 'skellige', cid: a.cid }); }
    await step(s);
  }
  // The Jarl's advance
  for (let k = 0; k < prowess(p); k++) {
    const j = jarlAt(s); if (j === null) break;
    const acts = [];
    for (const to of neighbours(s, 'skellige', j)) {
      acts.push({ type: 'jarl', to, n: 0, path: [{ v: 'Jarl', label: 'The Jarl advances' }, { v: 't' + to, label: `To ${cname(to)}`, clearing: to }, { v: 'n0', label: 'Alone' }] });
      for (let m = warriors(s, j, 'skellige'); m >= 1; m--) acts.push({ type: 'jarl', to, n: m, path: [{ v: 'Jarl', label: 'The Jarl advances' }, { v: 't' + to, label: `To ${cname(to)}`, clearing: to }, { v: 'n' + m, label: `With ${m} clansm${m > 1 ? 'en' : 'an'}` }] });
    }
    for (const d of enemiesIn(s, j, 'skellige')) acts.push({ type: 'battle', cid: j, def: d, path: [{ v: 'JarlB', label: 'The Jarl attacks' }, { v: d, label: `Attack ${fname(d)}` }] });
    acts.push(endAction('The Jarl rests'));
    const a = await chooseAction(s, 'skellige', acts, `The Jarl's advance (${prowess(p) - k} left)`, { jarl: true });
    if (!a || a.type === 'end') break;
    if (a.type === 'jarl') {
      const c = C(s, j); c.tok.splice(c.tok.findIndex((t) => t.t === 'jarl'), 1);
      if (a.n) await moveWarriors(s, 'skellige', j, a.to, a.n);
      C(s, a.to).tok.push({ t: 'jarl', f: 'skellige' }); log(s, `The Jarl strides into ${cname(a.to)}.`);
      await fx(s, { k: 'move', f: 'skellige', from: j, to: a.to, n: 1 });
      const foe = enemiesIn(s, a.to, 'skellige').sort((x, y) => (C(s, a.to).b.filter((b) => b && b.f === y).length) - (C(s, a.to).b.filter((b) => b && b.f === x).length))[0];
      if (foe && (p.human ? (await ask(s, 'skellige', { type: 'jarlFight', text: `Attack the ${fname(foe)} in ${cname(a.to)}?`, options: [{ id: 'yes', label: 'Attack' }, { id: 'no', label: 'Hold' }] })) === 'yes' : battleValue(s, 'skellige', foe, a.to) > 0.2)) await battle(s, 'skellige', foe, a.to);
    } else if (a.type === 'battle') await battle(s, 'skellige', a.def, a.cid);
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  // Tribute: regions held alone; with SKELLIGE.tributeRuled, every region Skellige rule counts, and those held alone count twice.
  const held = s.board.filter((c) => rules(s, c.id, 'skellige')); const lone = held.filter((c) => !s.players.some((o) => o.f !== 'skellige' && hasPieces(s, c.id, o.f))).length;
  const alone = SKELLIGE.tributeRuled ? held.length + lone : lone;
  const t = SKELLIGE.tribute[Math.min(alone, SKELLIGE.tribute.length - 1)];
  if (t) addVP(s, 'skellige', t, `tribute from ${alone} region${alone === 1 ? '' : 's'}`);
  draw(s, 'skellige', 1 + Math.floor(countOnMap(s, 'skellige', 'longhall') / 3));
  await discardDown(s, 'skellige');
}

// ---------------- AI ----------------
export const ai = {
  answer(s, prompt) {
    if (prompt.type === 'mood') {
      const p = P(s, 'skellige'); const near = s.board.some((c) => warriors(s, c.id, 'skellige') >= 2 && enemiesIn(s, c.id, 'skellige').length);
      return near ? 'berserker' : countOnMap(s, 'skellige', 'longhall') >= 2 && supplyOf(s, 'skellige') > 4 ? 'feasting' : p.sk.plunder.length ? 'saga' : 'wanderlust';
    }
    if (prompt.type === 'jarlFight') return 'yes';
    return genericAnswer(s, 'skellige', prompt);
  },
  pickAction(s, actions, ctx) {
    const p = P(s, 'skellige');
    if (ctx.jarl) {
      return bestOf(actions, (a) => {
        if (a.type === 'battle') return battleValue(s, 'skellige', a.def, a.cid) + 0.6;
        if (a.type === 'jarl') { const prize = C(s, a.to).b.filter((b) => b && b.f && b.f !== 'skellige' && b.t !== 'ruin').length; const foes = s.players.reduce((t, o) => t + (o.f !== 'skellige' ? warriors(s, a.to, o.f) : 0), 0); return prize * 1.2 - Math.max(0, foes - a.n - 2) * 0.5 + (a.n ? 0.2 : 0) - (a.n > 0 && a.n === warriors(s, jarlAt(s), 'skellige') && C(s, jarlAt(s)).b.some((b) => b && b.f === 'skellige') ? 1 : 0); }
        return -1;
      }, 0.6);
    }
    return bestOf(actions, (a) => {
      const ck = a.card !== undefined ? p.hand.find((k) => k.id === a.card) : null; const cc = ck ? cardValue(s, 'skellige', ck) * 0.4 : 0;
      if (a.type === 'longhall') return 3 - cc - threatNear(s, a.cid, 'skellige') * 0.2;
      if (a.type === 'recruit') return 1.3;
      if (a.type === 'raider') return 1.6;
      if (a.type === 'fire') return 1 + ADJ_ENEMY_BLD(s, a.cid) * 0.6 - cc;
      if (a.type === 'move') return scoreMove(s, 'skellige', a);
      return commonScore(s, 'skellige', a);
    }, 0.4);
  },
};
function ADJ_ENEMY_BLD(s, cid) { return neighbours(s, 'skellige', cid).reduce((t, n) => t + C(s, n).b.filter((b) => b && b.f && b.f !== 'skellige' && b.t !== 'ruin').length, 0); }
