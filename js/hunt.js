// The Wild Hunt (built on Root's Corvid Conspiracy): a winter-only event in the campaign. Nobody
// plays it and it scores nothing; it acts on its own at the start of each winter round.
//   Omens (the last round of autumn): rifts, face down, appear (three, four if Ciri is the Witcher),
//   favouring ruins, recent battlefields and the Witcher's surroundings. Everyone sees where, not what.
//   Each winter round: the oldest rift opens (two in the first winter round when Ciri is hunted),
//   a new one appears (five at most), then the Red Riders ride one step towards the Witcher.
//     Raid: 3 Red Riders, and 1 in each neighbouring region with no monster.
//     White Frost: the region freezes, no moving in or out, until spring.
//     Abduction: every faction there loses a soldier and a random card.
//     Naglfar: every soldier there takes 2 hits.
//   The last round of winter: Eredin rides out where the Witcher is (or the region nearest him).
//   Spring: the Hunt withdraws; Riders, Eredin and unopened rifts vanish and the frost thaws.
// The Riders and Eredin are monsters (monsters.js): they strike whoever stands with them, anyone can
// attack them, a Red Rider scores 1 VP (the Witcher 2), Eredin 4, and the Hunt withdraws when he falls.
// Expose a rift (a deal, deals.js): spend a card of its region's type and name it; right closes it
// for 1 VP, wrong loses the card.
import { log, cname, fname, rand, rint, fx, applyHits, warriors, P, C, discard, fell, addVP, suitOf, cardLabel, pawns } from './engine.js';
import { ADJ } from './data.js';
import { seasonOf, huntHook, MONSTERS } from './monsters.js';

export const RIFTS = { raid: 'Raid', frost: 'White Frost', abduction: 'Abduction', naglfar: 'Naglfar' };
const KINDS = Object.keys(RIFTS);
export const huntOn = (s) => !!(s.opts && s.opts.ruleset === 'witcher' && s.opts.map === 'continent' && s.opts.hunt !== false && !s.players.some((p) => p.f === 'wildhunt')); // the Wild Hunt faction replaces the event
const ciri = (s) => s.players.some((p) => p.f === 'vagabond' && (p.team ? !p.team[2].dead : p.vb && p.vb.char === 'thief'));
// Who the Hunt rides for: Ciri if she's on the map (three witchers), otherwise the Witcher.
const quarry = (s) => { const w = pawns(s); return w.find((x) => x.char === 'thief') || w[0] || null; };
const witcherAt = (s) => { const q = quarry(s); return q && q.loc.k === 'c' ? q.loc.id : null; };
const len = (s) => s.opts.seasonLen ?? 2;
function dist(from) { const d = new Map([[from, 0]]); const q = [from]; while (q.length) { const x = q.shift(); for (const n of ADJ[x]) if (!d.has(n)) { d.set(n, d.get(x) + 1); q.push(n); } } return d; }

function placeRift(s) {
  const H = s.hunt; if (H.rifts.length >= 5) return;
  const w = witcherAt(s); const dw = w !== null ? dist(w) : null;
  const battle = new Set((s.fallen || []).map((f) => f.c));
  const free = s.board.filter((c) => !H.rifts.some((r) => r.cid === c.id) && !(s.frozen || []).includes(c.id));
  const weight = (c) => 1 + (c.b.some((b) => b && b.t === 'ruin') ? 2 : 0) + (battle.has(c.id) ? 2 : 0) + (dw && dw.has(c.id) ? Math.max(0, 4 - dw.get(c.id)) : 0);
  const tot = free.reduce((t, c) => t + weight(c), 0); let r = rand(s) * tot; let pick = free[0];
  for (const c of free) { r -= weight(c); if (r <= 0) { pick = c; break; } }
  H.rifts.push({ cid: pick.id, kind: KINDS[rint(s, KINDS.length)], at: s.round });
  log(s, `A rift shimmers over ${cname(pick.id)}.`);
}
function riders(s, cid, n) {
  const m = s.monsters && s.monsters[cid];
  if (m && m.t === 'rider') { m.n = Math.min(4, (m.n || 1) + n); return; }
  if (m && MONSTERS[m.t].hunt) return;
  (s.monsters ||= {})[cid] = { t: 'rider', hp: 1, n: Math.min(4, n) };
}
async function openRift(s) {
  const H = s.hunt; const r = H.rifts.shift(); if (!r) return;
  log(s, `The rift over ${cname(r.cid)} tears open: ${RIFTS[r.kind]}!`);
  if (r.kind === 'raid') {
    riders(s, r.cid, 3); await fx(s, { k: 'monster', cid: r.cid });
    for (const n of ADJ[r.cid]) if (!(s.monsters && s.monsters[n])) { riders(s, n, 1); await fx(s, { k: 'monster', cid: n }); }
  } else if (r.kind === 'frost') { (s.frozen ||= []).push(r.cid); log(s, `The White Frost seals ${cname(r.cid)} until spring.`); await fx(s, { k: 'place', cid: r.cid }); }
  else if (r.kind === 'abduction') {
    for (const p of s.players) {
      if (p.f === 'vagabond' || !warriors(s, r.cid, p.f)) continue;
      C(s, r.cid).w[p.f]--; fell(s, r.cid, p.f, 1, undefined, 'hunt');
      if (p.hand.length) discard(s, p.hand.splice(rint(s, p.hand.length), 1)[0]);
      log(s, `The Hunt takes a ${fname(p.f)} soldier and a card.`);
    }
  } else if (r.kind === 'naglfar') {
    for (const p of s.players) if (p.f !== 'vagabond' && warriors(s, r.cid, p.f)) await applyHits(s, p.f, r.cid, 2, null, { cause: 'hunt' });
    await fx(s, { k: 'place', cid: r.cid });
  }
}
async function ride(s) {
  const w = witcherAt(s);
  let target = w;
  if (target === null) { // the Witcher is in the wilds: ride for the biggest army instead
    let best = -1; for (const c of s.board) { const n = s.players.reduce((t, p) => t + (p.f !== 'vagabond' ? warriors(s, c.id, p.f) : 0), 0); if (n > best) { best = n; target = c.id; } }
  }
  if (target === null) return;
  const d = dist(target);
  for (const [k, m] of Object.entries({ ...(s.monsters || {}) })) {
    if (m.t !== 'rider') continue;
    const from = +k; if ((d.get(from) ?? 99) === 0) continue;
    const next = ADJ[from].filter((n) => (d.get(n) ?? 99) < (d.get(from) ?? 99) && !(s.frozen || []).includes(n) && (!s.monsters[n] || s.monsters[n].t === 'rider')).sort((a, b) => d.get(a) - d.get(b))[0];
    if (next === undefined) continue;
    delete s.monsters[from];
    riders(s, next, m.n || 1);
    log(s, `The Red Riders ride from ${cname(from)} to ${cname(next)}.`);
    await fx(s, { k: 'monster', cid: next });
  }
}
async function withdraw(s, why) {
  for (const [k, m] of Object.entries(s.monsters || {})) if (MONSTERS[m.t].hunt) delete s.monsters[+k];
  s.hunt = { rifts: [], opened: 0, eredin: false, over: true }; s.frozen = [];
  log(s, why);
}

/** Once a round, at its start (game.js, after the season turns). */
export async function huntRoundStart(s) {
  if (!huntOn(s) || s.cur !== s.first || s.huntRound === s.round) return;
  huntHook.eredinFalls = (st) => withdraw(st, 'Eredin falls! The Wild Hunt withdraws through the rifts.'); // set here: monsters.js and hunt.js import each other
  s.huntRound = s.round;
  const season = seasonOf(s); const H = (s.hunt ||= { rifts: [], opened: 0, eredin: false });
  const inSeason = (s.round - 1) % len(s); // 0 for a season's first round
  if (season === 'autumn' && inSeason === len(s) - 1) { // Omens
    Object.assign(H, { rifts: [], opened: 0, eredin: false, over: false });
    log(s, 'Omens: the sky over the North darkens. The Wild Hunt is coming.');
    // Three witchers: the first rift tears open over Spikeroog, and Ciri steps out of it.
    const v = P(s, 'vagabond'); const sp = s.board.findIndex((c) => cname(c.id) === 'Spikeroog');
    const ciriIn = v && v.team && !v.team[2].loc && !v.team[2].dead && sp >= 0;
    if (ciriIn) { H.rifts.push({ cid: sp, kind: KINDS[rint(s, KINDS.length)], at: s.round }); log(s, `A rift shimmers over ${cname(sp)}.`); }
    for (let i = ciriIn ? 1 : 0; i < (ciri(s) ? 4 : 3); i++) placeRift(s);
    if (ciriIn) await huntHook.ciri(s, sp);
    return;
  }
  if (season === 'winter' && !H.over) {
    const opens = inSeason === 0 && ciri(s) ? 2 : 1;
    for (let i = 0; i < opens; i++) await openRift(s);
    placeRift(s);
    await ride(s);
    if (inSeason === len(s) - 1 && !H.eredin) {
      H.eredin = true;
      const w = witcherAt(s); const at = w !== null ? w : s.board[rint(s, s.board.length)].id;
      const m = s.monsters && s.monsters[at];
      if (!m || MONSTERS[m.t].hunt) { (s.monsters ||= {})[at] = { t: 'eredin', hp: 3, n: 1 }; log(s, `Eredin, King of the Hunt, rides into ${cname(at)}!`); await fx(s, { k: 'monster', cid: at }); }
    }
    return;
  }
  if (season === 'spring' && H.rifts && (H.rifts.length || Object.values(s.monsters || {}).some((m) => MONSTERS[m.t].hunt) || (s.frozen || []).length)) await withdraw(s, 'Spring comes. The Wild Hunt withdraws and the frost thaws.');
}

/** Expose a rift (a deal): spend a card of its region's type (or a monster card) and name what it is. */
export function exposeActions(s, f) {
  if (!huntOn(s) || !s.hunt || !s.hunt.rifts || !s.hunt.rifts.length) return [];
  const p = P(s, f); const acts = [];
  // A rift named wrongly once shows what it holds (r.known), so the next to try can't miss.
  for (const r of s.hunt.rifts) for (const c of p.hand.filter((k) => k.suit === 'bird' || k.suit === suitOf(r.cid))) for (const kind of (r.known ? [r.kind] : KINDS)) acts.push({ type: 'dealExpose', cid: r.cid, card: c.id, kind, path: [{ v: 'Deal', label: 'Deals' }, { v: 'expose', label: 'Expose a rift' }, { v: 'c' + r.cid, label: cname(r.cid), clearing: r.cid }, { v: 'k' + c.id, label: `Spend ${cardLabel(c)}`, card: c.id }, { v: kind, label: `Name it: ${RIFTS[kind]}` }] });
  return acts;
}
export function applyExpose(s, f, a) {
  const p = P(s, f); const i = p.hand.findIndex((k) => k.id === a.card); if (i < 0) return;
  discard(s, p.hand.splice(i, 1)[0]);
  const r = s.hunt.rifts.find((x) => x.cid === a.cid);
  if (r && r.kind === a.kind) { s.hunt.rifts.splice(s.hunt.rifts.indexOf(r), 1); log(s, `${fname(f)} expose the rift over ${cname(a.cid)} (${RIFTS[a.kind]}) and close it.`); addVP(s, f, 1, 'closed a rift'); }
  else if (r) { r.known = true; log(s, `${fname(f)} name the rift over ${cname(a.cid)} wrongly; the card is lost, but the rift shows what it holds: ${RIFTS[r.kind]}.`); }
}
