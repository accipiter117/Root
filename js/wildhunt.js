// The Wild Hunt (Matthew, Dec 2026; the campaign's ninth faction). Few but deadly riders from another
// world: Naglfar is their one moving base, their Navigator opens Portals to send riders anywhere, they take
// the soldiers they kill as Slaves, and Eredin hunts Ciri. They hold no land and are not built to win yet.
//   Pieces: Red Riders (WILDHUNT.riders; each counts as 2 in battle), Eredin (an 'eredin' token: counts as 3,
//   takes the last 3 hits and routes to Naglfar, never dies), Hounds (born when a Rider dies, 1 each),
//   Slaves (enemy soldiers they kill, up to 5 per faction, held hidden aboard Naglfar; in winter the
//   Navigator can send them out to fight as Riders, 1 each) and Naglfar (p.wh.nag, a ship that can't be destroyed).
//   On the map a settlement's Hunt units are c.w.wildhunt; p.wh.mix[cid] says how many of them are Hounds
//   and Slaves (by faction). The rest are true Red Riders.
//   Dawn: Naglfar takes a captive from every faction where it lies; Ciri escapes after 2 rounds; when winter
//   ends every Slave goes home.
//   Day: 4 actions (6 in winter): deploy 2 Riders at Naglfar (ashore, or aboard at sea or in the wilds),
//   march (one step, rule never matters), Hounds run (two steps), battle, fly Naglfar (once, free, over land
//   or sea to a neighbouring settlement or wild), or the
//   Navigator's Portal: one card of the destination's type sends a group from a settlement or from Naglfar
//   (its crew, Eredin, and in winter its slaves) to any settlement.
//   Dusk: draw 1 (2 in winter), then discard down to 5.
//   They never rule, never deal, and monsters and the Hunt ignore each other. Portal tokens from games saved
//   before the Navigator are still drawn and can be hit, but score nothing and open no more.
import { WILDHUNT, FORESTS, ADJ } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, warriors, battle, draw, discardDown, endAction, suitOf, addVP, fx, step,
  matches, cardLabel, spend, enemiesIn, removePieceAt, rand, fell, afterRemoval, pawns, usePawn, forestName, has, applyHits, attackable,
} from './engine.js';
import { seasonOf } from './monsters.js';
import { THEME } from './theme.js';
import { cardValue, battleValue, threat } from './aiutil.js';
import { bestOf } from './kit.js';
import { noteCiriCaught, noteCiriFree, inFlight, kaerMorhen, doom, qs, vesemirFalls } from './quests.js';

const F = 'wildhunt';
export const whOn = (s) => has(s, F);
const W = (s) => P(s, F).wh;
const winter = (s) => seasonOf(s) === 'winter';
const mixAt = (s, cid) => (W(s).mix[cid] ||= { h: 0, sl: {}, ciri: false });
const slaveN = (m) => Object.values(m.sl).reduce((t, n) => t + n, 0) + (m.ciri ? 1 : 0);
/** True Red Riders in a settlement (Hunt units less Hounds, Slaves and Ciri). */
export const ridersAt = (s, cid) => { const m = W(s).mix[cid]; return warriors(s, cid, F) - (m ? m.h + slaveN(m) : 0); };
export const houndsAt = (s, cid) => (W(s).mix[cid] || { h: 0 }).h;
export const slavesAt = (s, cid) => { const m = W(s).mix[cid]; return m ? slaveN(m) : 0; };
export const eredinAt = (s) => { const c = s.board.find((x) => x.tok.some((t) => t.t === 'eredin')); return c ? c.id : null; };
export const portalAt = (s, cid) => C(s, cid).tok.some((t) => t.f === F && t.t === 'portal');
export const portals = (s) => s.board.filter((c) => portalAt(s, c.id)).map((c) => c.id);
const nag = (s) => W(s).nag;
export const nagAt = (s, cid) => { const n = s.players.some((p) => p.f === F) && nag(s); return !!(n && n.k === 'c' && n.id === cid); };
/** Where Riders can be deployed: Portals, and Naglfar when it lies in a settlement. */
const crewN = (cr) => (cr ? cr.r + cr.h + Object.values(cr.sl).reduce((t, x) => t + x, 0) : 0);
const reserveN = (s) => Object.values(W(s).reserve).reduce((t, x) => t + x, 0);
const ridersOnMap = (s) => s.board.reduce((t, c) => t + ridersAt(s, c.id), 0) + (nag(s).crew ? nag(s).crew.r : 0);
const houndsOnMap = (s) => s.board.reduce((t, c) => t + houndsAt(s, c.id), 0) + (nag(s).crew ? nag(s).crew.h : 0);
export const riderSupply = (s) => WILDHUNT.riders - ridersOnMap(s);
/** Slaves taken from f, in reserve and riding for the Hunt (they're out of f's supply until freed). */
export function slavesOf(s, f) {
  const h = s.players.find((p) => p.f === F); if (!h || !h.wh) return 0;
  let n = h.wh.reserve[f] || 0;
  for (const m of Object.values(h.wh.mix)) n += m.sl[f] || 0;
  if (h.wh.nag.crew) n += h.wh.nag.crew.sl[f] || 0;
  return n;
}
/** Battle strength for the dice cap: Riders count 2, Eredin 3, Hounds and Slaves 1. */
export const huntStrength = (s, cid) => ridersAt(s, cid) * 2 + houndsAt(s, cid) + slavesAt(s, cid) + (eredinAt(s) === cid ? 3 : 0);
/** Anything of the Hunt's in a settlement a battle could hit (units, Portal, Eredin, Naglfar). */
export const huntHere = (s, cid) => warriors(s, cid, F) > 0 || portalAt(s, cid) || eredinAt(s) === cid || nagAt(s, cid);
export const wildLabel = (l) => (l.k === 'c' ? cname(l.id) : l.k === 'f' ? forestName(l.id) : `the sea between ${cname(l.a)} and ${cname(l.b)}`);
const lanes = () => [...(THEME.sea || [])].map((k) => k.split(',').map(Number));
/** The wilds touching a settlement: its forests and the sea lanes from its port. */
function wildsBy(cid) {
  return [...FORESTS.filter((f) => f.clearings.includes(cid)).map((f) => ({ k: 'f', id: f.id })),
    ...lanes().filter(([a, b]) => a === cid || b === cid).map(([a, b]) => ({ k: 'sea', a: cid, b: a === cid ? b : a }))]; // a: the port it lies off
}
const wildClearings = (l) => (l.k === 'f' ? FORESTS[l.id].clearings : [l.a, l.b]);
const sameLoc = (x, y) => x.k === y.k && (x.k === 'sea' ? (x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a) : x.id === y.id);

// ---------------- Setup ----------------
export async function setup(s) {
  const p = P(s, F);
  const st = THEME.start || {};
  const home = st.huntHome ?? 0;
  const lane = lanes().find(([a, b]) => a === home || b === home);
  p.wh = { mix: {}, reserve: {}, ciri: null, ehp: 3, nag: lane ? { k: 'sea', a: home, b: lane[0] === home ? lane[1] : lane[0], crew: null } : { k: 'c', id: home, crew: null }, wasWinter: false, sailed: -1 };
  const c = C(s, home);
  c.tok.push({ t: 'eredin', f: F });
  c.w[F] = (c.w[F] || 0) + 2;
  log(s, `Naglfar comes out of the frost off ${cname(home)}. Eredin and his Red Riders ride ashore after Ciri.`);
}

// ---------------- Hits on the Hunt (from applyHits) ----------------
/** n hits on the Hunt in cid dealt by `by`: Hounds, Slaves, Riders, the Portal, Naglfar, then Eredin. */
export async function hitHunt(s, cid, n, by) {
  const p = P(s, F); const c = C(s, cid); const m = mixAt(s, cid);
  let left = n; let w = 0; let other = 0;
  const lose = (k) => { c.w[F] -= k; w += k; left -= k; };
  // Hounds
  let k = Math.min(left, m.h); if (k) { m.h -= k; lose(k); fell(s, cid, F, k, undefined, by); log(s, `${k} Hound${k > 1 ? 's' : ''} of the Hunt fall in ${cname(cid)}.`); }
  // Slaves go home to their own side; Ciri goes back to the witchers.
  for (const f of Object.keys(m.sl)) { k = Math.min(left, m.sl[f]); if (!k) continue; m.sl[f] -= k; if (!m.sl[f]) delete m.sl[f]; lose(k); log(s, `${k} slave${k > 1 ? 's' : ''} cut down in ${cname(cid)} go${k > 1 ? '' : 'es'} home to ${fname(f)}.`); }
  if (left > 0 && m.ciri) { m.ciri = false; lose(1); log(s, 'Ciri is struck free of the Hunt\'s grip.'); await freeCiri(s); }
  // Red Riders: each fallen Rider may leave a Hound behind.
  k = Math.min(left, ridersAt(s, cid));
  if (k) {
    lose(k); fell(s, cid, F, k, undefined, by); log(s, `${k} Red Rider${k > 1 ? 's' : ''} fall in ${cname(cid)}.`);
    for (let i = 0; i < k; i++) if (houndsOnMap(s) < WILDHUNT.hounds && rand(s) < WILDHUNT.houndChance) { m.h++; c.w[F]++; log(s, 'A Hound of the Hunt bursts from the fallen Rider\'s shadow.'); }
  }
  if (left > 0 && portalAt(s, cid)) { const i = c.tok.findIndex((t) => t.f === F && t.t === 'portal'); await removePieceAt(s, cid, 't', i, null); left--; } // an old Portal token: gone, for no points
  if (left > 0 && nagAt(s, cid)) { left--; await routNaglfar(s, cid, by); }
  if (left > 0 && eredinAt(s) === cid) {
    const d = Math.min(left, p.wh.ehp); p.wh.ehp -= d; left -= d;
    if (p.wh.ehp <= 0) await routEredin(s, cid, by);
  }
  if (w || other) await fx(s, { k: 'hit', cid, f: F, w });
  if (other && by) await afterRemoval(s, F, cid, 0, other, by, {});
  return { w: 0, other }; // Hunt deaths never draw monsters (they ignore each other)
}
async function routNaglfar(s, cid, by) {
  const ws = wildsBy(cid); const n = nag(s); const from = { k: 'c', id: cid };
  const to = ws.length ? ws[Math.floor(rand(s) * ws.length)] : null;
  if (!to) return;
  Object.assign(n, to, to.k === 'f' ? { a: undefined, b: undefined } : { id: undefined }, { crew: null });
  log(s, `Naglfar is driven out of ${cname(cid)} into ${wildLabel(n)}.`);
  if (by) addVP(s, by, 1, 'routed Naglfar');
  await fx(s, { k: 'naglfar', from, to: { ...n }, rout: true });
}
async function routEredin(s, cid, by) {
  const p = P(s, F); const c = C(s, cid);
  c.tok.splice(c.tok.findIndex((t) => t.t === 'eredin'), 1);
  p.wh.ehp = 3;
  const n = nag(s);
  if (n.k === 'c' && n.id !== cid) C(s, n.id).tok.push({ t: 'eredin', f: F });
  else (n.crew ||= newCrew()).e = true; // aboard, until Naglfar next makes land
  log(s, `Eredin is driven back to Naglfar.`);
  if (inFlight(s) && cid === kaerMorhen() && by === 'vagabond') { // the witchers win the Battle of Kaer Morhen
    const here = pawns(s).filter((t) => t.loc.k === 'c' && t.loc.id === cid).map((t) => t.char);
    if (here.includes('thief') && here.includes('ranger')) { qs(s).kmWin = true; qs(s).doom = 'driven'; log(s, 'Geralt and Ciri stand together at Kaer Morhen, and the Wild Hunt breaks against them.'); await fx(s, { k: 'questBanner', cid, title: 'The Battle of Kaer Morhen', sub: 'Geralt and Ciri stand together, and the Wild Hunt breaks against them.' }); }
  }
  if (by) addVP(s, by, 1, 'routed Eredin');
}
/** removePieceAt on Eredin (an Uprising, a fire...): he routes to Naglfar instead. */
export async function eredinRemoved(s, cid, by) { await routEredin(s, cid, by); }
const newCrew = () => ({ r: 0, h: 0, sl: {}, ciri: false, e: false });

// ---------------- Slaves and Ciri ----------------
/** Enemy soldiers killed by the Hunt become Slaves (up to WILDHUNT.slaveCap from any one faction).
 * Returns how many were taken (the rest die as usual). */
export async function takeSlaves(s, f, n) {
  if (!whOn(s) || f === F || f === 'vagabond' || n <= 0) return 0;
  const k = Math.max(0, Math.min(n, WILDHUNT.slaveCap - slavesOf(s, f)));
  if (!k) return 0;
  if (await ransom(s, f, k)) return 0; // bought off: they die as soldiers, not slaves
  const r = W(s).reserve; r[f] = (r[f] || 0) + k; log(s, `The Hunt drags ${k} ${fname(f)} soldier${k > 1 ? 's' : ''} away as slaves.`);
  return k;
}
/** A faction about to lose soldiers to the Hunt as slaves may pay it a card instead. True if it paid. */
export async function ransom(s, f, n) {
  const p = P(s, f); const h = P(s, F); if (!p || !p.hand.length || !h) return false;
  let id;
  if (p.human) {
    id = await ask(s, f, { type: 'ransom', bySuit: true, text: `The Wild Hunt will drag ${n} of your soldiers away as slave${n > 1 ? 's' : ''}. Pay them a card to spare ${n > 1 ? 'them' : 'it'}?`, options: [...p.hand.map((k) => ({ id: k.id, label: `Pay ${cardLabel(k)}`, card: k.id })), { id: 'no', label: 'Let them be taken' }] });
  } else { // bots buy off two or more, or one when the hand can spare a card
    const k = [...p.hand].sort((a, b) => cardValue(s, f, a) - cardValue(s, f, b))[0];
    id = n >= 2 || p.hand.length >= 4 ? k.id : 'no';
  }
  if (!id || id === 'no') return false;
  const i = p.hand.findIndex((k) => k.id === id); if (i < 0) return false;
  h.hand.push(p.hand.splice(i, 1)[0]);
  log(s, `${fname(f)} pay the Wild Hunt a card, and their fallen are spared the chains.`);
  return true;
}
/** Eredin takes Ciri (from applyHits on the Witcher when he fights where she stands). Returns true if taken. */
export async function takeCiri(s, cid) {
  const v = P(s, 'vagabond'); if (!whOn(s) || !v || !v.team || eredinAt(s) !== cid) return false;
  const ci = pawns(s).find((t) => t.char === 'thief' && t.loc.k === 'c' && t.loc.id === cid); if (!ci) return false;
  if (W(s).ciriFree !== undefined && s.round < W(s).ciriFree + WILDHUNT.ciriCool) return false; // she has just escaped: too wary to be caught again yet
  if (inFlight(s) && cid === kaerMorhen()) { // the Battle of Kaer Morhen (quests.js): the Hunt has the better of the witchers; caught anywhere else she is only taken again
    const ves = pawns(s).find((t) => t.char === 'tinker' && t.loc.k === 'c' && t.loc.id === cid);
    if (ves && !qs(s).failsafe) { // once only: Vesemir dies in her place and Eredin is thrown back
      qs(s).failsafe = true;
      await vesemirFalls(s, 'At Kaer Morhen Vesemir throws himself between Eredin and Ciri. The old wolf dies, and the King of the Hunt is driven back to Naglfar.');
      if (eredinAt(s) === cid) await routEredin(s, cid, null);
      return true;
    }
    await fx(s, { k: 'questBanner', cid, title: 'The Doom', sub: 'Eredin takes Ciri at Kaer Morhen. The White Frost is coming.', winter: true });
    doom(s); // throws GameOver
  }
  if (v.vb.who === ci.i) { const o = pawns(s).find((t) => t.i !== ci.i); if (o) usePawn(s, o.i); else v.vb.loc = null; }
  if (v.vb.who !== ci.i) v.team[ci.i].loc = null;
  v.team[ci.i].taken = true;
  W(s).ciri = { r: s.round, out: false }; noteCiriCaught(s);
  log(s, 'Eredin seizes Ciri! The Wild Hunt drags her through the Portal.');
  await fx(s, { k: 'ciriTaken', cid });
  const season = Math.floor((s.round - 1) / ((s.opts && s.opts.seasonLen) || 2));
  if (W(s).ciriScored !== season) { W(s).ciriScored = season; addVP(s, F, WILDHUNT.ciriVP, 'captured Ciri'); } // only the first capture each season scores
  return true;
}
export async function freeCiri(s) {
  const v = P(s, 'vagabond'); const h = W(s); h.ciri = null; h.ciriFree = s.round;
  if (!v || !v.team) return;
  const i = v.team.findIndex((t) => t.char === 'thief'); if (i < 0 || v.team[i].dead) return;
  const km = THEME.start && THEME.start.witcher !== undefined ? THEME.start.witcher : 0;
  const crowd = (cid) => pawns(s).filter((t) => t.loc.k === 'c' && t.loc.id === cid).length >= 2;
  let spot = km;
  if (crowd(km)) { const seen = new Set([km]); const q = [km]; while (q.length) { const x = q.shift(); if (!crowd(x)) { spot = x; break; } for (const nb of ADJ[x]) if (!seen.has(nb)) { seen.add(nb); q.push(nb); } } }
  const t = v.vb.who === i ? v.vb : v.team[i];
  t.loc = { k: 'c', id: spot }; v.team[i].taken = false;
  if (v.vb.who === i) v.team[i].loc = t.loc;
  log(s, `Ciri breaks free of the Hunt and reappears in ${cname(spot)}.`);
  if (noteCiriFree(s)) { await fx(s, { k: 'vbmove', from: null, to: { k: 'c', id: spot }, w: i }); await fx(s, { k: 'questBanner', cid: spot, title: 'Ciri flees for Kaer Morhen', sub: 'Marked by the Hunt, she runs for the witchers\' keep. Eredin will follow: gather the witchers there.', winter: true }); return; }
  await fx(s, { k: 'vbmove', from: null, to: { k: 'c', id: spot }, w: i });
}
/** Winter is over: every Slave goes home and Ciri is freed. */
async function releaseAll(s) {
  const h = W(s); let n = 0;
  for (const [k, m] of Object.entries(h.mix)) { const cid = +k; const sl = slaveN(m) - (m.ciri ? 1 : 0); C(s, cid).w[F] -= slaveN(m); n += sl; m.sl = {}; if (m.ciri) m.ciri = false; }
  if (h.nag.crew) { n += Object.values(h.nag.crew.sl).reduce((t, x) => t + x, 0); h.nag.crew.sl = {}; h.nag.crew.ciri = false; }
  n += Object.values(h.reserve).reduce((t, x) => t + x, 0); h.reserve = {};
  if (n) log(s, `Winter ends. ${n} slave${n > 1 ? 's' : ''} of the Hunt wake from the frost and go home.`);
  if (h.ciri) await freeCiri(s);
}

// ---------------- Moving the Hunt's units ----------------
/** Move n units (Riders first, then Slaves, then Hounds) and Eredin if `e`, from one settlement to another. */
async function moveUnits(s, from, to, n, e, k = 'move') {
  const a = mixAt(s, from); const b = mixAt(s, to); const ca = C(s, from); const cb = C(s, to);
  let left = n;
  const r = Math.min(left, ridersAt(s, from)); left -= r;
  for (const f of Object.keys(a.sl)) { const x = Math.min(left, a.sl[f]); if (!x) continue; a.sl[f] -= x; if (!a.sl[f]) delete a.sl[f]; b.sl[f] = (b.sl[f] || 0) + x; left -= x; }
  if (left > 0 && a.ciri) { a.ciri = false; b.ciri = true; left--; }
  const hh = Math.min(left, a.h); a.h -= hh; b.h += hh; left -= hh;
  const moved = n - left;
  ca.w[F] -= moved; cb.w[F] = (cb.w[F] || 0) + moved;
  if (e && eredinAt(s) === from) { ca.tok.splice(ca.tok.findIndex((t) => t.t === 'eredin'), 1); cb.tok.push({ t: 'eredin', f: F }); }
  log(s, k === 'jump' ? `The Navigator opens a Portal: the Wild Hunt step from ${cname(from)} into ${cname(to)}${e ? ', Eredin at their head' : ''}.` : `The Wild Hunt ride from ${cname(from)} to ${cname(to)}${e ? ', Eredin at their head' : ''}.`);
  if (s.ts) (s.ts.moved ||= []).push(`${F}:${from}>${to}`);
  if (k === 'jump') await fx(s, { k: 'jump', f: F, from, to, n: moved, e });
  else if (moved) await fx(s, { k: 'move', f: F, from, to, n: moved, ...(k === 'portal' ? { portal: true } : {}) });
}
function distFrom(from, max) { const d = new Map([[from, 0]]); const q = [from]; while (q.length) { const x = q.shift(); if (d.get(x) >= max) continue; for (const n of ADJ[x]) if (!d.has(n)) { d.set(n, d.get(x) + 1); q.push(n); } } return d; }

// ---------------- The turn ----------------
export async function turn(s) {
  const p = P(s, F); const h = p.wh;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  h.ehp = 3;
  const wnt = winter(s);
  // Winter ends: the frost lets its slaves go.
  if (h.wasWinter && !wnt) await releaseAll(s);
  h.wasWinter = wnt;
  // Ciri slips the Hunt's grip after two rounds.
  if (h.ciri && s.round >= h.ciri.r + WILDHUNT.ciriHold) {
    for (const m of Object.values(h.mix)) if (m.ciri) { m.ciri = false; const cid = +Object.keys(h.mix).find((k) => h.mix[k] === m); C(s, cid).w[F]--; }
    if (h.nag.crew) h.nag.crew.ciri = false;
    await freeCiri(s);
  }
  // Naglfar's chains: one captive from every faction with soldiers where it lies (up to the slave cap).
  if (h.nag.k === 'c') {
    const cid = h.nag.id;
    for (const vic of s.players.filter((o) => o.f !== F && o.f !== 'vagabond' && warriors(s, cid, o.f) > 0 && slavesOf(s, o.f) < WILDHUNT.slaveCap)) {
      if (await ransom(s, vic.f, 1)) continue; // bought off: the soldier stays
      C(s, cid).w[vic.f]--; const r = W(s).reserve; r[vic.f] = (r[vic.f] || 0) + 1;
      log(s, `Naglfar's chains take a ${fname(vic.f)} soldier in ${cname(cid)}.`);
      await fx(s, { k: 'hit', cid, f: vic.f, w: 1 });
    }
  }
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  let left = wnt ? WILDHUNT.winterActions : WILDHUNT.actions;
  for (let k = 0; k < 40 && left > 0; k++) {
    const acts = dayActions(s);
    acts.push(endAction('End the hunt'));
    const a = await chooseAction(s, F, acts, `Wild Hunt Day: ${left} action${left === 1 ? '' : 's'} left`, { daylight: true });
    if (!a || a.type === 'end') break;
    left--;
    await doAction(s, a);
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  draw(s, F, huntDraw(s)); // 1 (2 in winter)
  await discardDown(s, F, 5);
}

/** Cards the Hunt draws at Dusk: 1, or 2 in winter. */
export const huntDraw = (s) => (winter(s) ? WILDHUNT.winterDraw : WILDHUNT.draw);

function dayActions(s) {
  const p = P(s, F); const h = p.wh; const acts = [];
  const pa = (v, label) => ({ v, label });
  const cl = (cid, lbl) => ({ v: 'c' + cid, label: lbl || cname(cid), clearing: cid });
  // Deploy two Riders at Naglfar: ashore where it lies in a settlement, otherwise aboard (up to its crew of 3).
  const n0 = nag(s);
  if (riderSupply(s) > 0) {
    if (n0.k === 'c') acts.push({ type: 'deploy', cid: n0.id, path: [pa('Deploy', 'Deploy Riders'), cl(n0.id, `At Naglfar in ${cname(n0.id)}`)] });
    else if (crewN(n0.crew) < WILDHUNT.crewMax) acts.push({ type: 'deploy', cid: null, path: [pa('Deploy', 'Deploy Riders'), { v: 'ship', label: 'Aboard Naglfar' }] });
  }
  // The Navigator's Portal: one card of the destination's type sends a group anywhere.
  const suitsHeld = (cid) => p.hand.some((k) => matches(k, suitOf(cid)));
  const ciriCid = (pawns(s).find((t) => t.char === 'thief' && t.loc.k === 'c') || { loc: {} }).loc.id;
  const jumps = (from, n, e0, label, at) => {
    for (const t of s.board) {
      const e = e0 && t.id !== ciriCid; // the Navigator won't open a Portal for Eredin onto Ciri herself: he must ride to her (at Kaer Morhen too, so the witchers can gather)
      if (t.id === from || !suitsHeld(t.id)) continue;
      for (let k = n; k >= 0; k--) for (const withE of e ? [true, false] : [false]) {
        if (!k && !withE) continue;
        acts.push({ type: 'jump', from, to: t.id, n: k, e: withE, path: [pa('Portal', 'Portal'), { v: 'f' + from, label, ...(at !== null ? { clearing: at } : {}) }, { v: 't' + t.id, label: `To ${cname(t.id)}`, clearing: t.id }, { v: `n${k}${withE ? 'e' : ''}`, label: `${k ? `${k} unit${k > 1 ? 's' : ''}` : 'Eredin alone'}${withE && k ? ' with Eredin' : ''}` }] });
      }
    }
  };
  { const cr = n0.crew; const aboard = crewN(cr) + (winter(s) ? reserveN(s) : 0); const e = !!(cr && cr.e);
    if (aboard || e) jumps('ship', aboard, e, winter(s) && reserveN(s) ? 'From Naglfar (crew and slaves)' : 'From Naglfar', n0.k === 'c' ? n0.id : null); }
  for (const c of s.board) {
    const n = warriors(s, c.id, F); const e = eredinAt(s) === c.id;
    if (!n && !e) continue;
    // March: one step by road or sea lane, or from Portal to Portal.
    const dest = ADJ[c.id].map((t) => ({ t, k: 'move' }));
    for (const d of dest) {
      for (let k = n; k >= 0; k--) for (const withE of e ? [true, false] : [false]) {
        if (!k && !withE) continue;
        acts.push({ type: 'march', from: c.id, to: d.t, n: k, e: withE, via: d.k, path: [pa('March', 'March'), { v: 'f' + c.id, label: `From ${cname(c.id)}`, clearing: c.id }, { v: 't' + d.t, label: `To ${cname(d.t)}${d.k === 'portal' ? ' (through the Portals)' : ''}`, clearing: d.t }, { v: `n${k}${withE ? 'e' : ''}`, label: `${k ? `${k} unit${k > 1 ? 's' : ''}` : 'Eredin alone'}${withE && k ? ' with Eredin' : ''}` }] });
      }
    }
    // Hounds run two steps.
    const hh = houndsAt(s, c.id);
    if (hh) for (const [t, d] of distFrom(c.id, 2)) if (d > 0) acts.push({ type: 'hounds', from: c.id, to: t, n: hh, path: [pa('Hounds', 'Hounds run'), { v: 'f' + c.id, label: `From ${cname(c.id)}`, clearing: c.id }, { v: 't' + t, label: `To ${cname(t)}`, clearing: t }] });
    // Battle anyone here (never monsters: they ignore each other).
    jumps(c.id, n, e, `From ${cname(c.id)}`, c.id);
    for (const d of enemiesIn(s, c.id, F)) acts.push({ type: 'battle', cid: c.id, def: d, path: [pa('Battle', 'Battle'), cl(c.id), { v: d, label: `Attack ${fname(d)}` }] });
  }
  // Sail Naglfar, once a Day.
  if (h.sailed !== s.turn) for (const o of sailOptions(s)) acts.push(o);
  return acts;
}

/** Naglfar flies (Matthew, 6 Dec 2026): once a Day, for nothing, to any settlement next to it by road or
 * sea lane or across a wild they share, or into a neighbouring wild or sea lane. */
function sailOptions(s) {
  const n = nag(s); const out = [];
  const add = (to, carry) => out.push({ type: 'sail', to, card: null, carry, path: [{ v: 'Sail', label: 'Naglfar' }, { v: 'w' + JSON.stringify(to), label: `To ${wildLabel(to)}`, ...(to.k === 'c' ? { clearing: to.id } : {}) }, ...(carry !== null ? [{ v: 'm' + carry, label: carry ? `Carry ${carry === 4 ? 'Eredin and 3' : carry}` : 'Carry no one' }] : [])] });
  if (n.k === 'c') {
    const units = warriors(s, n.id, F) + (eredinAt(s) === n.id ? 1 : 0);
    const carries = [...new Set([0, Math.min(3, units)])];
    const near = new Set([...ADJ[n.id], ...FORESTS.filter((f) => f.clearings.includes(n.id)).flatMap((f) => f.clearings)]); near.delete(n.id);
    for (const t of near) for (const c of carries) add({ k: 'c', id: t }, c);
    for (const w of wildsBy(n.id)) for (const c of carries) add(w, c);
  } else {
    for (const cid of wildClearings(n)) add({ k: 'c', id: cid }, null);
    const mine = wildClearings(n);
    const near = [...FORESTS.filter((f) => f.clearings.some((c) => mine.includes(c))).map((f) => ({ k: 'f', id: f.id })), ...lanes().filter(([a, b]) => mine.includes(a) || mine.includes(b)).map(([a, b]) => (mine.includes(a) ? { k: 'sea', a, b } : { k: 'sea', a: b, b: a }))]; // off the port it shares
    for (const w of near) if (!sameLoc(w, n)) add(w, null);
  }
  return out;
}

async function doAction(s, a) {
  const p = P(s, F); const h = p.wh;
  if (a.type === 'jump') await jump(s, a);
  else if (a.type === 'deploy') {
    if (a.cid === null) { // aboard, at sea or in the wilds
      const cr = (h.nag.crew ||= newCrew()); const k = Math.min(WILDHUNT.deploy, riderSupply(s), WILDHUNT.crewMax - crewN(cr));
      cr.r += k; log(s, `${k} Red Rider${k > 1 ? 's' : ''} muster aboard Naglfar.`);
      await fx(s, { k: 'nagDeploy', f: F });
    } else {
      const k = Math.min(WILDHUNT.deploy, riderSupply(s));
      C(s, a.cid).w[F] = (C(s, a.cid).w[F] || 0) + k;
      log(s, `${k} Red Rider${k > 1 ? 's' : ''} ride out of Naglfar at ${cname(a.cid)}.`);
      await fx(s, { k: 'recruit', f: F, cids: [a.cid], nag: true }); // the gangway comes down
    }
  } else if (a.type === 'march') await moveUnits(s, a.from, a.to, a.n, a.e, a.via);
  else if (a.type === 'hounds') {
    const m = mixAt(s, a.from); const b = mixAt(s, a.to); const k = Math.min(a.n, m.h);
    m.h -= k; b.h += k; C(s, a.from).w[F] -= k; C(s, a.to).w[F] = (C(s, a.to).w[F] || 0) + k;
    log(s, `The Hounds of the Hunt run from ${cname(a.from)} to ${cname(a.to)}.`);
    await fx(s, { k: 'move', f: F, from: a.from, to: a.to, n: k });
  } else if (a.type === 'battle') await battle(s, F, a.def, a.cid);
  else if (a.type === 'sail') await sail(s, a);
}

/** The Navigator's Portal: pay a card of the destination's type, then send the group through. */
async function jump(s, a) {
  const p = P(s, F); const h = p.wh;
  const opts = p.hand.filter((k) => matches(k, suitOf(a.to)));
  if (!opts.length) return;
  const id = opts.length === 1 ? opts[0].id : await ask(s, F, { type: 'whJumpCard', bySuit: true, text: `The Navigator opens a Portal to ${cname(a.to)}: pay a card.`, options: opts.map((k) => ({ id: k.id, label: cardLabel(k), card: k.id })) });
  spend(s, F, id);
  if (a.from !== 'ship') { await moveUnits(s, a.from, a.to, a.n, a.e, 'jump'); return; }
  // From Naglfar: its crew first, then (in winter) the slaves held below.
  const cr = h.nag.crew || newCrew(); const m = mixAt(s, a.to); const c = C(s, a.to);
  let left = a.n; const before = left;
  let x = Math.min(left, cr.r); cr.r -= x; left -= x;
  for (const f of Object.keys(cr.sl)) { x = Math.min(left, cr.sl[f]); if (!x) continue; cr.sl[f] -= x; if (!cr.sl[f]) delete cr.sl[f]; m.sl[f] = (m.sl[f] || 0) + x; left -= x; }
  const hh = Math.min(left, cr.h); cr.h -= hh; m.h += hh; left -= hh;
  let freed = 0;
  if (winter(s)) for (const f of Object.keys(h.reserve)) { x = Math.min(left, h.reserve[f]); if (!x) continue; h.reserve[f] -= x; if (!h.reserve[f]) delete h.reserve[f]; m.sl[f] = (m.sl[f] || 0) + x; left -= x; freed += x; }
  const moved = before - left;
  c.w[F] = (c.w[F] || 0) + moved;
  if (a.e && cr.e) { cr.e = false; c.tok.push({ t: 'eredin', f: F }); }
  if (!crewN(cr) && !cr.e && !cr.ciri) h.nag.crew = null;
  log(s, `The Navigator opens a Portal from Naglfar into ${cname(a.to)}${freed ? `, and ${freed} slave${freed > 1 ? 's' : ''} ride out as Red Riders` : ''}${a.e ? ', Eredin at their head' : ''}.`);
  await fx(s, { k: 'jump', f: F, from: null, to: a.to, n: moved, e: !!a.e });
}

async function sail(s, a) {
  const p = P(s, F); const h = p.wh; const n = h.nag; const from = { ...n };
  if (a.card) spend(s, F, a.card);
  // Board: Eredin first, then up to three units.
  if (n.k === 'c' && a.carry) {
    const cr = (n.crew ||= newCrew()); let left = Math.min(3, a.carry);
    if (eredinAt(s) === n.id) { const c = C(s, n.id); c.tok.splice(c.tok.findIndex((t) => t.t === 'eredin'), 1); cr.e = true; left = Math.min(left, a.carry === 4 ? 3 : left); }
    const m = mixAt(s, n.id); const c = C(s, n.id);
    const r = Math.min(left, ridersAt(s, n.id)); cr.r += r; c.w[F] -= r; left -= r;
    for (const f of Object.keys(m.sl)) { const x = Math.min(left, m.sl[f]); if (!x) continue; m.sl[f] -= x; if (!m.sl[f]) delete m.sl[f]; cr.sl[f] = (cr.sl[f] || 0) + x; c.w[F] -= x; left -= x; }
    if (left > 0 && m.ciri) { m.ciri = false; cr.ciri = true; c.w[F]--; left--; }
    const hh = Math.min(left, m.h); m.h -= hh; cr.h += hh; c.w[F] -= hh;
  }
  for (const k of ['id', 'a', 'b']) delete n[k];
  Object.assign(n, a.to);
  h.sailed = s.turn;
  log(s, `Naglfar sails from ${wildLabel(from)} to ${wildLabel(n)}.`);
  await fx(s, { k: 'naglfar', from, to: { k: n.k, id: n.id, a: n.a, b: n.b } });
  // Dread arrival: sailing into a settlement, Naglfar lands 1 hit on every enemy there (2 in winter).
  // Soldiers it kills are dragged aboard as slaves, like any the Hunt kills.
  if (n.k === 'c') {
    const k = winter(s) ? WILDHUNT.dreadWinter : WILDHUNT.dread;
    const foes = s.players.filter((o) => o.f !== F && attackable(s, n.id, o.f)).map((o) => o.f);
    if (foes.length) { log(s, `Naglfar looms out of the frost over ${cname(n.id)}, and its arrows fall on everyone there.`); await fx(s, { k: 'dread', cid: n.id }); }
    for (const f of foes) await applyHits(s, f, n.id, k, F);
  }
  // Making land: the crew goes ashore.
  if (n.k === 'c' && n.crew) {
    const cr = n.crew; const m = mixAt(s, n.id); const c = C(s, n.id);
    const all = cr.r + cr.h + Object.values(cr.sl).reduce((t, x) => t + x, 0) + (cr.ciri ? 1 : 0);
    c.w[F] = (c.w[F] || 0) + all; m.h += cr.h; for (const [f, x] of Object.entries(cr.sl)) m.sl[f] = (m.sl[f] || 0) + x; if (cr.ciri) m.ciri = true;
    if (cr.e) c.tok.push({ t: 'eredin', f: F });
    n.crew = null;
    if (all || cr.e) { log(s, `The Hunt comes ashore at ${cname(n.id)}.`); await fx(s, { k: 'recruit', f: F, cids: [n.id] }); }
  }
}

// ---------------- Bot ----------------
function huntValue(s, a) {
  const p = P(s, F); const h = p.wh;
  const ciriAt = () => { const c = pawns(s).find((t) => t.char === 'thief' && t.loc.k === 'c'); return c ? c.loc.id : null; };
  const ci = ciriAt();
  const enemyMax = (cid) => Math.max(0, ...s.players.filter((o) => o.f !== F).map((o) => (o.f === 'vagabond' ? 0 : warriors(s, cid, o.f))));
  const enemyNear = (cid) => [cid, ...ADJ[cid]].reduce((t, n) => t + s.players.filter((o) => o.f !== F && o.f !== 'vagabond').reduce((u, o) => u + warriors(s, n, o.f), 0), 0);
  if (a.type === 'jump') {
    const str = a.from === 'ship' ? a.n : ridersAt(s, a.from) * 2 + (a.e ? 3 : 0); // from the ship: crew and slaves, about 1 each
    let v = -0.9; // the card
    if (ci !== null && a.e && a.to === ci) v += 4;
    const em = enemyMax(a.to);
    if (em && a.n) v += em <= str + a.n ? 0.9 + Math.min(em, 4) * 0.3 : -1.5;
    else if (!em) v -= 0.6;
    if (a.from === 'ship' && winter(s)) v += Math.min(a.n, 4) * 0.35; // slaves only fight in winter: get them out
    if (a.from !== 'ship' && enemyMax(a.from) && !a.e) v -= 0.4; // don't run from a fight already joined
    return v + a.n * 0.05;
  }
  if (a.type === 'deploy') return a.cid === null ? 1.2 : 1.6 + (winter(s) ? 0.5 : 0) + Math.min(4, enemyNear(a.cid)) * 0.1;
  if (a.type === 'battle') {
    let v = battleValue(s, F, a.def, a.cid);
    if (a.def === 'vagabond') v = ci === a.cid && eredinAt(s) === a.cid ? 6 : -1;
    v += Math.min(huntStrength(s, a.cid), 4) * 0.2;
    return v;
  }
  if (a.type === 'march') {
    let v = -0.2;
    const str = ridersAt(s, a.from) * 2 + (a.e ? 3 : 0);
    if (ci !== null) { const d0 = distFrom(ci, 9).get(a.from) ?? 9; const d1 = distFrom(ci, 9).get(a.to) ?? 9; if (a.e && d1 < d0) v += 2.2 + (d1 === 0 ? 1.5 : 0) + (inFlight(s) ? 1.5 : 0); }
    const em = enemyMax(a.to);
    if (em && a.n) v += em <= str ? 0.8 + Math.min(em, 4) * 0.25 : -1;
    if (a.n < warriors(s, a.from, F) && !a.e && eredinAt(s) === a.from) v -= 0.3; // don't strip Eredin bare
    if ((s.ts.moved || []).includes(`${F}:${a.to}>${a.from}`)) v -= 2;
    return v + a.n * 0.05;
  }
  if (a.type === 'hounds') return enemyMax(a.to) ? 0.6 + Math.min(2, enemyMax(a.to)) * 0.2 - (enemyMax(a.to) > a.n + 1 ? 1.5 : 0) : -0.5;
  if (a.type === 'sail') {
    if (a.to.k !== 'c') return h.nag.k === 'c' && ridersAt(s, h.nag.id) === 0 ? 0.2 : -0.4;
    const em = enemyMax(a.to.id);
    const foes = s.players.filter((o) => o.f !== F && o.f !== 'vagabond' && warriors(s, a.to.id, o.f) > 0).length; // dread arrival and the chains hit each of them
    return 0.4 + foes * 1.1 + Math.min(em, 5) * 0.3 + (a.carry || 0) * 0.15 - (a.card ? 0.5 : 0) + (ci === a.to.id && a.carry === 4 ? 3 : 0);
  }
  return -1;
}
export const ai = {
  pickAction(s, acts) { return bestOf(acts, (a) => huntValue(s, a), 0.3); },
  answer(s, prompt) {
    const f = F;
    const opts = prompt.options || [];
    if (prompt.type === 'whJumpCard' || prompt.bySuit) { const p = P(s, f); const c = opts.map((o) => [o, p.hand.find((k) => k.id === (o.card ?? o.id))]).filter(([, k]) => k).sort((x, y) => cardValue(s, f, x[1]) - cardValue(s, f, y[1]))[0]; if (c) return c[0].id; }
    if (prompt.type === 'whSlaves') { const best = opts.map((o) => [o, (+o.id >= 0 ? [+o.id, ...ADJ[+o.id]] : []).reduce((t, n) => t + s.players.filter((x) => x.f !== F && x.f !== 'vagabond').reduce((u, x) => u + warriors(s, n, x.f), 0), 0)]).sort((x, y) => y[1] - x[1])[0]; return best ? best[0].id : opts[0].id; }
    if (prompt.type === 'ambush') return opts.find((o) => o.id !== 'no') ? opts.find((o) => o.id !== 'no').id : 'no';
    if (prompt.type === 'discard') { const p = P(s, f); const c = opts.map((o) => [o, p.hand.find((k) => k.id === (o.card ?? o.id))]).filter(([, k]) => k).sort((x, y) => cardValue(s, f, x[1]) - cardValue(s, f, y[1]))[0]; return c ? c[0].id : opts[0].id; }
    return opts[0] ? opts[0].id : null;
  },
};
void threat;
