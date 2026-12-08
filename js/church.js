// The Church of the Eternal Fire (built on Root's Lizard Cult). The Hierarch's church, witch hunters
// and the pyres: it grows by holding ground nobody can shift.
//   Holy ground: a temple rules its region, whoever has more soldiers there (engine.js ruler()).
//   Martyrs: the Faithful killed defending become witch hunters (engine.js applyHits).
//   The Heresy: every card discarded goes to the Church's ashes; at Dawn the most common type there
//   is the Heresy (ties keep the old one). The same Heresy two Dawns running is a Great Heresy, and
//   conspiracies cost one witch hunter less.
//   Dawn: set the Heresy, then conspiracies in Heresy regions, paid in witch hunters (2 each):
//     Crusade: battle in a Heresy region with the Faithful, or march them out of one and battle there.
//     Convert: swap an enemy soldier for one of the Faithful where the Church already stands.
//     Purge: burn an enemy building where the Church stands and raise a temple in its place.
//   Day: craft at temples, then rituals with the cards in hand. Revealing a card builds a temple in a
//   region of its type the Church rules (or where the Faithful stand and nobody else has a building), or recruits two of the Faithful at a temple of its type; the
//   card stays in hand but can't be used again this turn; a new temple scores CHURCH.templeVP. Spending a card scores 1 VP for each temple
//   of its type (up to CHURCH.scoreCap); spending a monster card makes a witch hunter. Twice a Day,
//   a Pilgrimage moves the Faithful (the campaign's map is big, and the Church starts on an island).
//   Dusk: the revealed cards are free again; draw 1 plus 1 for every 3 temples, discard down.
//   Pyres: 1 VP whenever the Church burns insurgency or damages the Witcher's things (engine.js).
import { CHURCH } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, openSlots, warriors, battle, moveWarriors, craftActions, doCraft,
  commonDaylightActions, applyCommon, birdsongCommon, draw, discardDown, endAction, suitOf, addVP, fx, step, supplyOf,
  rules, enemiesIn, removePieceAt, cardLabel, spend, matches, fell, neighbours, canMoveWarriors, minor,
} from './engine.js';
import { THEME } from './theme.js';
import { hasUp } from './treasury.js';
import { genericAnswer, battleValue, scoreMove, cardValue } from './aiutil.js';
import { battleActs, bestOf, commonScore } from './kit.js';

const SUIT3 = ['fox', 'rabbit', 'mouse'];
export const riteCap = (s) => minor(s, 'church').scoreCap ?? CHURCH.scoreCap; // 3 when trimmed (opts.minorTrim)
// Temples as tokens (Matthew, 8 Dec 2026; opts.templeToken, new campaigns): a temple takes no building
// space, so the Church no longer fills the plots Redania needs for outposts. One temple a region.
const tokTemple = (s) => !!(s.opts && s.opts.templeToken);
const isTemple = (x) => x && x.f === 'church' && x.t === 'temple';
const temples = (s, suit) => s.board.reduce((n, c) => n + (!suit || suitOf(c.id) === suit ? c.b.filter(isTemple).length + c.tok.filter(isTemple).length : 0), 0);
const hasTemple = (s, cid) => C(s, cid).b.some(isTemple) || C(s, cid).tok.some(isTemple);
const churchHere = (s, cid) => warriors(s, cid, 'church') > 0 || hasTemple(s, cid);
const conspiracyCost = (ch) => Math.max(1, CHURCH.conspiracy - (ch.great ? 1 : 0));
function placeTemple(s, cid) {
  const c = C(s, cid);
  if (tokTemple(s)) { if (hasTemple(s, cid)) return false; c.tok.push({ t: 'temple', f: 'church' }); return true; }
  const i = c.b.indexOf(null); if (i < 0) return false; c.b[i] = { t: 'temple', f: 'church' }; return true;
}

export async function setup(s) {
  const p = P(s, 'church');
  p.ch = { hunters: 0, heresy: null, great: false, used: [], ashes: { fox: 0, rabbit: 0, mouse: 0 } };
  const st = THEME.start || {};
  for (const [cid, n] of Object.entries((st.garrison && st.garrison.church) || {})) C(s, +cid).w.church = n + 2; // the Hierarch's guard: two more than the regions draft, as the Church starts on an island
  if (st.churchHome !== undefined) placeTemple(s, st.churchHome);
  log(s, `The Church of the Eternal Fire lights its pyres in ${st.churchHome !== undefined ? cname(st.churchHome) : 'Novigrad'}.`);
}

// Cards anyone discards feed the ashes (engine.js discard calls this).
export function toAshes(s, card) {
  const p = s.players && s.players.find((x) => x.f === 'church');
  if (!(p && p.ch && SUIT3.includes(card.suit))) return;
  // New campaigns (opts.ashCap, Matthew, 8 Dec 2026): each other faction's turn adds at most one card to
  // the ashes; the Church's own discards all count.
  if (s.opts && s.opts.ashCap && s.ts) {
    const who = s.players[s.cur] && s.players[s.cur].f;
    if (who !== 'church') { if (s.ts.ashed) return; s.ts.ashed = true; }
  }
  p.ch.ashes[card.suit]++;
}

export async function turn(s) {
  const p = P(s, 'church'); const ch = p.ch;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'church');
  const top = SUIT3.slice().sort((a, b) => ch.ashes[b] - ch.ashes[a])[0];
  const was = ch.heresy;
  if (ch.ashes[top] > 0 && (!was || ch.ashes[top] > ch.ashes[was])) ch.heresy = top;
  ch.great = !!was && ch.heresy === was;
  ch.ashes = { fox: 0, rabbit: 0, mouse: 0 };
  if (ch.heresy) log(s, `The Church names the ${ch.heresy} the ${ch.great ? 'Great ' : ''}Heresy.`);
  for (let n = 0; n < 12 && ch.heresy && ch.hunters >= conspiracyCost(ch); n++) {
    const cost = conspiracyCost(ch); const acts = [];
    for (const c of s.board) {
      if (suitOf(c.id) !== ch.heresy) continue;
      if (warriors(s, c.id, 'church')) for (const d of enemiesIn(s, c.id, 'church')) acts.push({ type: 'crusade', cid: c.id, def: d, path: [{ v: 'Crusade', label: `Crusade (${cost} hunters)` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: d, label: `Attack ${fname(d)}` }] });
      if (warriors(s, c.id, 'church')) for (const to of neighbours(s, 'church', c.id)) if (canMoveWarriors(s, 'church', c.id, to) && enemiesIn(s, to, 'church').length) for (const d of enemiesIn(s, to, 'church')) acts.push({ type: 'crusadeMarch', from: c.id, cid: to, def: d, path: [{ v: 'Crusade', label: `Crusade (${cost} hunters)` }, { v: 'f' + c.id, label: `March from ${cname(c.id)}`, clearing: c.id }, { v: 't' + to, label: `On ${cname(to)}`, clearing: to }, { v: d, label: `Attack ${fname(d)}` }] });
      if (!churchHere(s, c.id)) continue;
      if (supplyOf(s, 'church') > 0) for (const o of s.players) if (o.f !== 'church' && o.f !== 'vagabond' && warriors(s, c.id, o.f) && enemiesIn(s, c.id, 'church').includes(o.f)) acts.push({ type: 'convert', cid: c.id, def: o.f, path: [{ v: 'Convert', label: `Convert (${cost} hunters)` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: o.f, label: `A ${fname(o.f)} soldier` }] });
      c.b.forEach((b, i) => { if (b && b.f && b.f !== 'church' && b.t !== 'ruin' && enemiesIn(s, c.id, 'church').includes(b.f)) acts.push({ type: 'purge', cid: c.id, i, path: [{ v: 'Purge', label: `Purge (${cost} hunters)` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'b' + i, label: `Burn the ${fname(b.f)} ${b.t}` }] }); });
    }
    if (!acts.length) break;
    acts.push(endAction('No more conspiracies'));
    const a = await chooseAction(s, 'church', acts, `Church Dawn: conspiracies in ${ch.heresy} regions (${ch.hunters} witch hunters)`, { conspiracy: true });
    if (!a || a.type === 'end') break;
    ch.hunters -= cost;
    if (a.type === 'crusade') await battle(s, 'church', a.def, a.cid);
    else if (a.type === 'crusadeMarch') { const n2 = warriors(s, a.from, 'church'); await moveWarriors(s, 'church', a.from, a.cid, n2); if (warriors(s, a.cid, 'church') && enemiesIn(s, a.cid, 'church').includes(a.def)) await battle(s, 'church', a.def, a.cid); }
    else if (a.type === 'convert') { C(s, a.cid).w[a.def]--; fell(s, a.cid, a.def, 1, undefined, 'church'); C(s, a.cid).w.church = (C(s, a.cid).w.church || 0) + 1; log(s, `A ${fname(a.def)} soldier in ${cname(a.cid)} takes up the Fire.`); await fx(s, { k: 'recruit', f: 'church', cids: [a.cid] }); }
    else if (a.type === 'purge') { const b = await removePieceAt(s, a.cid, 'b', a.i, 'church'); log(s, `The Church burns the ${b.t} in ${cname(a.cid)}.`); if (temples(s, suitOf(a.cid)) < CHURCH.temples && !hasTemple(s, a.cid)) { placeTemple(s, a.cid); await fx(s, { k: 'build', f: 'church', cid: a.cid }); } addVP(s, 'church', 1, 'pyres'); }
    await step(s);
  }
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  ch.used = [];
  let pilgrim = 0;
  for (let n = 0; n < 40; n++) {
    const acts = [...craftActions(s, 'church')];
    for (const k of p.hand) {
      if (ch.used.includes(k.id)) continue;
      if (k.suit !== 'bird') {
        if (temples(s, k.suit) < CHURCH.temples) for (const c of s.board) if (matches(k, suitOf(c.id)) && (rules(s, c.id, 'church') || (warriors(s, c.id, 'church') && !c.b.some((b) => b && b.f && b.f !== 'church'))) && (tokTemple(s) || openSlots(s, c.id) > 0) && !hasTemple(s, c.id)) acts.push({ type: 'temple', cid: c.id, card: k.id, path: [{ v: 'Temple', label: 'Build a temple (reveal a card)' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
        if (supplyOf(s, 'church') > 0) for (const c of s.board) if (hasTemple(s, c.id) && suitOf(c.id) === k.suit) acts.push({ type: 'recruit', cid: c.id, card: k.id, path: [{ v: 'Recruit', label: 'Recruit two of the Faithful (reveal a card)' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
        if (temples(s, k.suit)) acts.push({ type: 'score', card: k.id, path: [{ v: 'Score', label: 'Hold a rite (spend a card to score)' }, { v: 'k' + k.id, label: `${cardLabel(k)}: ${Math.min(riteCap(s), temples(s, k.suit))} VP`, card: k.id }] });
      } else acts.push({ type: 'sacrifice', card: k.id, path: [{ v: 'Sacrifice', label: 'Ordain a witch hunter (spend a monster card)' }, { v: 'k' + k.id, label: cardLabel(k), card: k.id }] });
    }
    if (pilgrim < 2) for (const c of s.board) if (warriors(s, c.id, 'church')) for (const to of neighbours(s, 'church', c.id)) if (canMoveWarriors(s, 'church', c.id, to)) for (let m = warriors(s, c.id, 'church'); m >= 1; m--) acts.push({ type: 'move', from: c.id, to, n: m, path: [{ v: 'Pilgrimage', label: `Pilgrimage (${2 - pilgrim} left)` }, { v: 'f' + c.id, label: `From ${cname(c.id)}`, clearing: c.id }, { v: 't' + to, label: `To ${cname(to)}`, clearing: to }, { v: 'n' + m, label: `${m} of the Faithful` }] });
    acts.push(...commonDaylightActions(s, 'church'));
    acts.push(endAction('End the Day'));
    const a = await chooseAction(s, 'church', acts, 'Church Day: rituals', { daylight: true });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'church', a)) continue;
    if (a.type === 'craft') { await doCraft(s, 'church', a.card); continue; }
    if (a.type === 'temple') { ch.used.push(a.card); const k0 = temples(s, suitOf(a.cid)); placeTemple(s, a.cid); log(s, `The Church raises a temple in ${cname(a.cid)}.`); await fx(s, { k: 'build', f: 'church', cid: a.cid }); addVP(s, 'church', CHURCH.templeVP[k0] || 0, 'a new temple'); }
    else if (a.type === 'recruit') { ch.used.push(a.card); C(s, a.cid).w.church = (C(s, a.cid).w.church || 0) + Math.min(2, supplyOf(s, 'church')); log(s, `The Faithful gather in ${cname(a.cid)}.`); await fx(s, { k: 'recruit', f: 'church', cids: [a.cid] }); }
    else if (a.type === 'score') { const c = spend(s, 'church', a.card); addVP(s, 'church', Math.min(riteCap(s), temples(s, c.suit)) + (hasUp(s, 'church', 'rite1') ? 1 : 0), 'temple rites'); } // Holy Relics (treasury.js)
    else if (a.type === 'sacrifice') { spend(s, 'church', a.card); ch.hunters++; log(s, 'The Church ordains a witch hunter.'); }
    else if (a.type === 'move') { pilgrim++; await moveWarriors(s, 'church', a.from, a.to, a.n); }
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  ch.used = [];
  draw(s, 'church', 1 + Math.floor(temples(s) / 3));
  await discardDown(s, 'church');
}

// ---------------- AI ----------------
export const ai = {
  answer(s, prompt) { return genericAnswer(s, 'church', prompt); },
  pickAction(s, actions, ctx) {
    const p = P(s, 'church');
    if (ctx.conspiracy) {
      return bestOf(actions, (a) => {
        if (a.type === 'purge') return 4;
        if (a.type === 'convert') return 2.2;
        if (a.type === 'crusade' || a.type === 'crusadeMarch') return battleValue(s, 'church', a.def, a.cid) + 0.3;
        return -1;
      }, 0.8);
    }
    const handLeft = p.hand.length;
    return bestOf(actions, (a) => {
      if (a.type === 'temple') return 3.5 - temples(s, suitOf(a.cid)) * 0.3;
      if (a.type === 'recruit') return 1.2 + (enemiesIn(s, a.cid, 'church').length ? 0.8 : 0) - warriors(s, a.cid, 'church') * 0.15;
      if (a.type === 'score') { const c = p.hand.find((k) => k.id === a.card); const v = Math.min(riteCap(s), temples(s, c.suit)); return v >= 2 && handLeft > 2 ? v * 0.9 - cardValue(s, 'church', c) * 0.4 : -1; }
      if (a.type === 'sacrifice') return p.ch.hunters < 4 ? 1.6 : 0.2;
      if (a.type === 'move') return scoreMove(s, 'church', a);
      return commonScore(s, 'church', a);
    }, 0.4);
  },
};
