// Diplomacy (campaign with quests, opts.diplomacy; Matthew, 8 Dec 2026). In the manner of Civilization VI:
// once a faction has reached 100 Prestige (the quests' unlock) it may send envoys. A proposal puts
// things on the table both ways and the other side's ruler accepts or refuses:
//   cards from the hand (the giver's least useful), coin from the treasury,
//   a truce (no attacks for TRUCE_ROUNDS rounds), an alliance (deals.js rules),
//   a war pact: the other side marches against a third faction for WAR_ROUNDS rounds (with us, or
//   alone if we only pay them: a bribe), or plain tribute (asking for things and giving nothing).
// Prestige pays for it: the fee (feeOf) is spent when the deal is struck, and a refused envoy costs 1.
// Each faction may send two envoys a Day. Bots weigh a deal by what changes hands, what the treaty is
// worth to them, how they feel about the sender (attitude: sworn ties, alliances, grievances from
// soldiers killed and buildings burned, gifts) and, for tribute, how afraid they are. The empires use
// it to buy wars against each other and anyone about to complete a Conquest; everyone else to buy
// peace from whoever is pressing them. State: s.dip = { grief, gifts, wars, sent }.
import { P, C, log, fname, addVP, takeFromHand, ask, hasPieces, warriors, ruler, fx, cname, supplyOf } from './engine.js';
import { freeCiri } from './wildhunt.js';
import { crusadeTarget, capitalDanger } from './goals.js';
import { ADJ } from './data.js';
import { swornEnemies, swornAllies, allyOf, allied } from './relations.js';
import { pactBetween, wantAlly } from './deals.js';
import { threat, cardValue } from './aiutil.js';
import { questsOn, conquest } from './quests.js';
import { coins, moveCoins } from './treasury.js';

export const TRUCE_ROUNDS = 3; export const WAR_ROUNDS = 3; export const ENVOYS = 2;
export const UNLOCK = 100;
export const dipOn = (s) => questsOn(s) && s.opts.diplomacy !== false;
const EMPIRES = ['marquise', 'eyrie'];
const RIVAL = { marquise: 'eyrie', eyrie: 'marquise' };
export const dip = (s) => { const d = (s.dip ||= { grief: {}, gifts: {}, wars: [], sent: {} }); d.refused ||= {}; d.history ||= []; return d; };
const hash = (...xs) => { let h = 2166136261; for (const c of xs.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const key = (a, b) => `${a}>${b}`;
const others = (s, f) => s.players.filter((p) => p.f !== f && p.f !== 'wildhunt').map((p) => p.f);
export const canTalk = (s, f) => { const p = P(s, f); return dipOn(s) && !!p && f !== 'wildhunt' && (!!p.unlocked || p.vp >= UNLOCK); };

// ---------- Grievances and attitude ----------
/** f was hurt by `by` (soldiers killed, a building or token burned): f remembers it. */
export function noteGrief(s, f, by, n) {
  if (!dipOn(s) || !by || by === f || !P(s, by) || n <= 0) return;
  const g = dip(s).grief; g[key(f, by)] = Math.min(30, (g[key(f, by)] || 0) + n);
}
/** Once a round (game.js): grievances and the warmth of gifts fade; finished wars end. */
export function dipRoundStart(s) {
  if (!dipOn(s)) return;
  const d = dip(s);
  for (const k of Object.keys(d.grief)) { d.grief[k] *= 0.85; if (d.grief[k] < 0.3) delete d.grief[k]; }
  for (const k of Object.keys(d.gifts)) { d.gifts[k] *= 0.8; if (d.gifts[k] < 0.3) delete d.gifts[k]; }
  const ended = d.wars.filter((w) => s.round > w.until);
  for (const w of ended) log(s, `${fname(w.f)} end their war pact against ${fname(w.target)}.`);
  d.wars = d.wars.filter((w) => s.round <= w.until);
  d.sent = {};
}
/** How f feels about o, from -100 to 100. */
export function attitude(s, f, o) {
  if (o === 'wildhunt' || f === 'wildhunt') return -100;
  const d = dip(s); let a = 0;
  if (swornAllies(s, f, o)) a += 40;
  if (swornEnemies(s, f, o)) a -= 60;
  if (allied(s, f, o)) a += 30;
  if (pactBetween(s, f, o)) a += 10;
  if (d.wars.some((w) => w.f === f && w.with === o) || d.wars.some((w) => w.f === o && w.with === f)) a += 15;
  a -= Math.min(50, (d.grief[key(f, o)] || 0) * 6);
  a += Math.min(25, (d.gifts[key(f, o)] || 0) * 5);
  if (d.wars.some((w) => w.f === o && w.target === f)) a -= 25; // they are at war with us
  return Math.max(-100, Math.min(100, Math.round(a)));
}
export const MOOD = [[50, 'Friendly'], [20, 'Cordial'], [-10, 'Neutral'], [-40, 'Wary'], [-101, 'Hostile']];
export const moodOf = (n) => MOOD.find(([t]) => n >= t)[1];

// ---------- Treaties ----------
export const atWar = (s, f, target) => dipOn(s) && dip(s).wars.some((w) => w.f === f && w.target === target);
export const warsOf = (s, f) => (dipOn(s) ? dip(s).wars.filter((w) => w.f === f) : []);
/** Bot pull from a war pact (goals.js goalBattle): keep your word and hit the target. */
export const warBattle = (s, att, def) => (atWar(s, att, def) ? 1.6 : 0);
export const warMarch = (s, f, cid) => (dipOn(s) && dip(s).wars.some((w) => w.f === f && ruler(s, cid) === w.target) ? 0.35 : 0);

// ---------- What a proposal is, and what it costs ----------
// { from, to, give: { cards, coin }, get: { cards, coin }, truce, alliance, war: target|null, join }
//   war: `to` goes to war against `war`; join: `from` goes to war against it too.
export function blank(from, to) { return { from, to, give: { cards: 0, coin: 0 }, get: { cards: 0, coin: 0 }, truce: false, alliance: false, war: null, join: false }; }
export function feeOf(p) {
  let f = 2;
  if (p.truce) f += 2;
  if (p.alliance) f += 3;
  if (p.war) f += 4;
  const giving = p.give.cards + p.give.coin / 3; const taking = p.get.cards + p.get.coin / 3;
  if (taking > giving && !p.truce && !p.alliance && !p.war) f += 2; // a demand for tribute
  return f;
}
/** What's wrong with a proposal, or null if it may be sent. */
export function problem(s, p) {
  const a = P(s, p.from); const b = P(s, p.to); if (!a || !b) return 'Nobody to talk to.';
  if (p.to === 'wildhunt' || p.from === 'wildhunt') return 'The Wild Hunt does not parley.';
  if (!canTalk(s, p.from)) return `Diplomacy opens at ${UNLOCK} Prestige.`;
  if ((dip(s).sent[p.from] || 0) >= ENVOYS) return `You have sent ${ENVOYS} envoys this Day already.`;
  if (a.vp < feeOf(p)) return 'Not enough Prestige for the fee.';
  if (p.give.cards > a.hand.length) return 'You do not hold that many cards.';
  if (p.get.cards > b.hand.length) return 'They do not hold that many cards.';
  if (p.give.coin > coins(s, p.from)) return 'Not enough coin.';
  if (p.get.coin > coins(s, p.to)) return 'They have not that much coin.';
  if ((p.truce || p.alliance) && swornEnemies(s, p.from, p.to)) return 'Sworn enemies will sign nothing.';
  if (p.truce && (pactBetween(s, p.from, p.to) || allied(s, p.from, p.to))) return 'You are already at peace.';
  if (p.alliance && (allyOf(s, p.from) || allyOf(s, p.to))) return 'One of you is already allied.';
  if (p.war && (p.war === p.to || p.war === p.from || !P(s, p.war))) return 'Choose a third faction for the war.';
  if (p.war && (allied(s, p.to, p.war) || swornAllies(s, p.to, p.war))) return `${fname(p.to)} will never march on their allies.`;
  if (p.war && p.join && (allied(s, p.from, p.war) || pactBetween(s, p.from, p.war))) return 'You are at peace with them yourself.';
  if (!(p.give.cards || p.give.coin || p.get.cards || p.get.coin || p.truce || p.alliance || p.war)) return 'Put something on the table.';
  return null;
}

// ---------- How a bot weighs it ----------
const near = (s, f, o) => { // o's soldiers in or next to f's lands, and f's own there
  let them = 0; let us = 0;
  for (const c of s.board) if (hasPieces(s, c.id, f)) { us += warriors(s, c.id, f); for (const n of [c.id, ...ADJ[c.id]]) them += warriors(s, n, o); }
  return { them, us };
};
const contact = (s, f, o) => s.board.some((c) => hasPieces(s, c.id, f) && [c.id, ...ADJ[c.id]].some((n) => hasPieces(s, n, o)));
/** Who looks like winning the war: an empire holding its Conquest, or the biggest threat. */
export function menace(s) {
  if (questsOn(s)) for (const f of EMPIRES) { const p = P(s, f); if (p && p.unlocked && conquest(s, f).places.filter((x) => x[1]).length >= conquest(s, f).places.length - 1) return f; }
  return null;
}
function warValue(s, f, t) {
  if (!t || t === f || allied(s, f, t) || swornAllies(s, f, t) || !P(s, t)) return -99;
  let v = -1.6; // marching costs soldiers
  if (swornEnemies(s, f, t)) v += 2.5;
  v += Math.min(3, (dip(s).grief[key(f, t)] || 0) / 3);
  if (menace(s) === t) v += 2.5;
  const top = s.players.filter((p) => p.f !== f && p.f !== 'wildhunt').sort((a, b) => threat(s, b.f) - threat(s, a.f))[0];
  if (top && top.f === t) v += 1;
  v += contact(s, f, t) ? 0.8 : -1.5;
  if (pactBetween(s, f, t)) v -= 3;
  return v;
}
function truceValue(s, f, o) {
  const n = near(s, f, o);
  let v = n.them * 0.25 - n.us * 0.1 + (threat(s, o) > threat(s, f) ? 0.6 : 0) - 0.4;
  if (EMPIRES.includes(f) && menace(s) === o) v -= 3;
  return v;
}
const CARD = 1; const COIN = 0.35;
/** What `p.to` makes of a proposal (above 0: yes). */
export function dipValue(s, p) {
  const f = p.to; const o = p.from; const P2 = P(s, f); if (!P2) return -99;
  if (f === 'vagabond' && p.war) return -99; // the witchers stay out of wars
  const cv = (n) => { if (!n) return 0; const vals = P2.hand.map((k) => cardValue(s, f, k)).sort((a, b) => a - b); return vals.slice(0, n).reduce((t, x) => t + Math.max(0.6, x), 0); };
  let v = p.give.cards * CARD + p.give.coin * COIN - cv(p.get.cards) * 1.1 - p.get.coin * COIN * 1.15;
  if (p.truce) v += truceValue(s, f, o);
  if (p.alliance) { const w = wantAlly(s, f, o); v += w > 0 ? 1.5 + w : -4; }
  if (p.war) v += warValue(s, f, p.war) + (p.join ? 0.8 : 0);
  v += attitude(s, f, o) / 25;
  const giving = p.give.cards + p.give.coin / 3; const taking = p.get.cards + p.get.coin / 3;
  if (taking > giving && !p.truce && !p.alliance && !p.war) { const n = near(s, f, o); v += Math.max(0, (n.them - n.us) * 0.35) - 1; } // tribute: only out of fear
  return v;
}
/** The reply in words (for the diplomacy screen): how close they are to yes. */
export function verdict(s, p) {
  const bad = problem(s, p); if (bad) return { ok: false, text: bad, v: -99 };
  const v = dipValue(s, p);
  return { ok: v > 0, v, text: v > 1.5 ? 'They would gladly accept.' : v > 0 ? 'They would accept.' : v > -1.5 ? 'They want a little more.' : v > -4 ? 'They want much more.' : 'They will not hear of it.' };
}
/** Sweeten a deal until `to` would take it (the "what would it take?" button, and the bots' offers). */
export function sweeten(s, p0, maxCards = 3, maxCoin = 9) {
  const a = P(s, p0.from);
  for (let c = p0.give.cards; c <= Math.min(maxCards, a.hand.length); c++) for (let k = p0.give.coin; k <= Math.min(maxCoin, coins(s, p0.from)); k += 3) {
    const p = { ...p0, give: { cards: c, coin: k } };
    if (!problem(s, p) && dipValue(s, p) > 0.2) return p;
  }
  return null;
}
export function describe(p) {
  const parts = []; const n = (k, w) => (k ? `${k} ${w}${k === 1 ? '' : 's'}` : null);
  const give = [n(p.give.cards, 'card'), p.give.coin ? `${p.give.coin} coin` : null].filter(Boolean);
  const get = [n(p.get.cards, 'card'), p.get.coin ? `${p.get.coin} coin` : null].filter(Boolean);
  if (p.truce) parts.push(`a truce for ${TRUCE_ROUNDS} rounds`);
  if (p.alliance) parts.push('an alliance');
  if (p.war) parts.push(p.join ? `war together against ${fname(p.war)} for ${WAR_ROUNDS} rounds` : `that ${fname(p.to)} march against ${fname(p.war)} for ${WAR_ROUNDS} rounds`);
  if (give.length) parts.push(`${fname(p.from)} give ${give.join(' and ')}`);
  if (get.length) parts.push(`${fname(p.to)} give ${get.join(' and ')}`);
  return parts.join('; ');
}

// ---------- Making it happen ----------
const lowest = (s, f, n) => { const p = P(s, f); return p.hand.slice().sort((a, b) => cardValue(s, f, a) - cardValue(s, f, b)).slice(0, n).map((k) => k.id); };
function moveCards(s, from, to, n) { for (const id of lowest(s, from, n)) { const c = takeFromHand(s, from, id); if (c) P(s, to).hand.push(c); } }
export function diploActions(s, f) {
  if (!canTalk(s, f) || (dip(s).sent[f] || 0) >= ENVOYS || !others(s, f).length) return [];
  return [{ type: 'diplo', path: [{ v: 'Diplomacy', label: 'Diplomacy' }] }];
}
/** The diplomacy action: a human opens the screen and sends a proposal; a bot's comes with the action. */
export async function applyDiplo(s, f, a) {
  if (a.type !== 'diplo') return false;
  let p = a.prop;
  if (!p) {
    const ans = await ask(s, f, { type: 'diplomacy', text: 'Diplomacy', options: [{ id: 'cancel', label: 'Close' }] });
    if (!ans || ans === 'cancel') return true;
    try { p = JSON.parse(ans); } catch (_) { return true; }
  }
  p.from = f;
  if (problem(s, p)) return true;
  const d = dip(s); d.sent[f] = (d.sent[f] || 0) + 1;
  const ok = P(s, p.to).human
    ? await ask(s, p.to, { type: 'diploOffer', prop: p, text: `${fname(f)} propose ${describe(p)}.`, options: [{ id: 'yes', label: 'Accept' }, { id: 'no', label: 'Refuse' }] })
    : (dipValue(s, p) > 0 ? 'yes' : 'no');
  if (ok !== 'yes') {
    log(s, `${fname(p.to)} refuse ${fname(f)}'s envoy (${describe(p)}).`);
    addVP(s, f, -1, 'diplomacy: a refused envoy');
    d.refused[key(f, p.to)] = s.round; // they won't ask again for a round
    // A counter-offer: what they would have taken (shown to a human sender).
    const c = P(s, p.to).human ? null : sweeten(s, { ...p, give: { ...p.give } }, P(s, f).hand.length, coins(s, f));
    const counter = c && (c.give.cards > p.give.cards || c.give.coin > p.give.coin) ? `They would take it for ${[c.give.cards > p.give.cards ? `${c.give.cards - p.give.cards} more card${c.give.cards - p.give.cards === 1 ? '' : 's'}` : null, c.give.coin > p.give.coin ? `${c.give.coin - p.give.coin} more coin` : null].filter(Boolean).join(' and ')}.` : null;
    if (counter && P(s, f).human) log(s, counter);
    await fx(s, { k: 'diplo', from: f, to: p.to, ok: false, text: describe(p) + (counter && P(s, f).human ? ` ${counter}` : '') });
    return true;
  }
  addVP(s, f, -feeOf(p), 'diplomacy');
  moveCards(s, f, p.to, p.give.cards); moveCards(s, p.to, f, p.get.cards);
  if (p.give.coin) moveCoins(s, f, p.to, p.give.coin);
  if (p.get.coin) moveCoins(s, p.to, f, p.get.coin);
  const D = (s.deals ||= { pacts: [], bounties: [], n: 0 });
  if (p.truce) D.pacts.push({ a: f, b: p.to, by: 'dip', made: s.turn, until: s.round + TRUCE_ROUNDS });
  if (p.alliance) { (D.alliances ||= []).push({ a: f, b: p.to, made: s.round }); D.pacts = D.pacts.filter((x) => !((x.a === f && x.b === p.to) || (x.a === p.to && x.b === f))); }
  if (p.war) {
    d.wars.push({ f: p.to, target: p.war, with: f, until: s.round + WAR_ROUNDS });
    if (p.join) d.wars.push({ f, target: p.war, with: p.to, until: s.round + WAR_ROUNDS });
  }
  const gift = p.give.cards + p.give.coin / 3 - p.get.cards - p.get.coin / 3;
  if (gift > 0) d.gifts[key(p.to, f)] = (d.gifts[key(p.to, f)] || 0) + gift;
  if (gift < 0) d.grief[key(p.to, f)] = (d.grief[key(p.to, f)] || 0) + -gift * 0.7; // tribute rankles
  d.history.push({ r: s.round, from: f, to: p.to, war: p.war || null, join: !!p.join, truce: !!p.truce, alliance: !!p.alliance, gift: Math.round(gift * 10) / 10 }); if (d.history.length > 60) d.history.shift();
  log(s, `${fname(f)} and ${fname(p.to)} strike a deal: ${describe(p)}.`);
  await fx(s, { k: 'diplo', from: f, to: p.to, ok: true, text: describe(p) });
  return true;
}

// ---------- Bots sending envoys ----------
/** A bot's diplomacy for this Day, or null. Chosen before its other actions (engine chooseAction). */
export function dipPick(s, f, actions) {
  const act = actions.find((a) => a.type === 'diplo'); if (!act || P(s, f).human || s.round < 3) return null;
  const me = P(s, f); const best = [];
  const room = me.vp - (questsOn(s) ? 4 : 0); // keep a little Prestige back
  const d = dip(s);
  const consider = (p, worth) => {
    if (d.refused[key(f, p.to)] !== undefined && s.round - d.refused[key(f, p.to)] < 2) return; // refused us lately
    let q = sweeten(s, p, Math.max(0, Math.min(2, me.hand.length - 3)), Math.min(9, coins(s, f)));
    if (!q) return;
    // Haggle: a third of the time open a step lower than they'd surely take, and risk the refusal.
    if (hash(s.seed, s.round, f, p.to) % 3 === 0 && (q.give.cards || q.give.coin)) q = { ...q, give: q.give.coin >= 3 ? { ...q.give, coin: q.give.coin - 3 } : { ...q.give, cards: Math.max(0, q.give.cards - 1) } };
    const cost = feeOf(q) * 0.5 + q.give.cards * 0.9 + q.give.coin * COIN;
    if (feeOf(q) > room) return;
    if (worth - cost > 0.5) best.push([worth - cost, q]);
  };
  const m = menace(s);
  // Stop anyone about to complete a Conquest: buy wars against them.
  if (m && m !== f) for (const o of others(s, f)) if (o !== m && contact(s, o, m)) consider({ ...blank(f, o), war: m, join: !allied(s, f, m) && !pactBetween(s, f, m) }, 4.5 + (RIVAL[f] === m ? 1.5 : 0));
  // The empires buy wars against each other, from whoever stands near the other's heartland.
  if (RIVAL[f] && P(s, RIVAL[f]) && m !== RIVAL[f]) for (const o of others(s, f)) if (o !== RIVAL[f] && o !== 'vagabond' && contact(s, o, RIVAL[f])) consider({ ...blank(f, o), war: RIVAL[f], join: true }, 3);
  // Demand tribute from a weaker neighbour our soldiers stand over.
  for (const o of others(s, f)) {
    if (o === 'vagabond' || allied(s, f, o) || swornAllies(s, f, o) || P(s, o).hand.length < 3) continue;
    const n = near(s, o, f); if (n.them - n.us >= 5) consider({ ...blank(f, o), get: { cards: 1, coin: 0 } }, 1.4);
  }
  // Buy peace from whoever presses hardest on our lands.
  for (const o of others(s, f)) {
    if (swornEnemies(s, f, o) || pactBetween(s, f, o) || allied(s, f, o)) continue;
    const n = near(s, f, o); if (n.them >= 4 && n.them > n.us * 0.6) consider({ ...blank(f, o), truce: true }, 1 + n.them * 0.35);
  }
  if (!best.length) return null;
  best.sort((a, b) => b[0] - a[0]);
  return { ...act, prop: best[0][1] };
}

// ---------- Spending Prestige (from 100, once a Day each) ----------
// Sellswords: 3 soldiers where you rule or have a building. Stir unrest: up to 2 of a rival's soldiers
// desert a settlement it rules next to your own pieces. Ransom: the witchers buy Ciri back from the Hunt.
export const PRESTIGE = { merc: 6, mercN: 3, unrest: 5, unrestN: 2, ransom: 8 };
const pRoot = { v: 'Prestige', label: 'Spend Prestige' };
const ownsHere = (s, f, cid) => ruler(s, cid) === f || s.board[cid].b.some((b) => b && b.f === f);
export function prestigeActions(s, f) {
  if (!canTalk(s, f)) return [];
  const p = P(s, f); const done = (s.ts.pr ||= {}); const acts = [];
  if (!done.merc && p.vp >= PRESTIGE.merc && !['vagabond', 'wildhunt'].includes(f) && supplyOf(s, f) > 0)
    for (const c of s.board) if (ownsHere(s, f, c.id)) acts.push({ type: 'prMerc', cid: c.id, path: [pRoot, { v: 'merc', label: `Hire sellswords (${PRESTIGE.merc} Prestige)` }, { v: 'm' + c.id, label: `${PRESTIGE.mercN} soldiers in ${cname(c.id)}`, cid: c.id }] });
  if (!done.unrest && p.vp >= PRESTIGE.unrest && f !== 'wildhunt')
    for (const c of s.board) {
      const r = ruler(s, c.id); if (!r || r === f || r === 'wildhunt' || allied(s, f, r) || swornAllies(s, f, r) || !(c.w[r] > 0)) continue;
      if (![c.id, ...ADJ[c.id]].some((n) => hasPieces(s, n, f))) continue;
      acts.push({ type: 'prUnrest', cid: c.id, target: r, path: [pRoot, { v: 'unrest', label: `Stir unrest (${PRESTIGE.unrest} Prestige)` }, { v: 'u' + c.id, label: `${fname(r)} in ${cname(c.id)}`, cid: c.id }] });
    }
  const hunt = P(s, 'wildhunt');
  if (f === 'vagabond' && !done.ransom && p.vp >= PRESTIGE.ransom && hunt && hunt.wh && hunt.wh.ciri)
    acts.push({ type: 'prRansom', path: [pRoot, { v: 'ransom', label: `Ransom Ciri from the Hunt (${PRESTIGE.ransom} Prestige)` }] });
  return acts;
}
export async function applyPrestige(s, f, a) {
  if (!a.type || !a.type.startsWith('pr')) return false;
  const done = (s.ts.pr ||= {});
  if (a.type === 'prMerc') {
    done.merc = true; const n = Math.min(PRESTIGE.mercN, supplyOf(s, f)); addVP(s, f, -PRESTIGE.merc, 'diplomacy: sellswords');
    C(s, a.cid).w[f] = (C(s, a.cid).w[f] || 0) + n;
    log(s, `${fname(f)} hire sellswords: ${n} soldiers join them in ${cname(a.cid)}.`);
    await fx(s, { k: 'recruit', f, cid: a.cid, n });
  } else if (a.type === 'prUnrest') {
    done.unrest = true; addVP(s, f, -PRESTIGE.unrest, 'diplomacy: unrest');
    const c = C(s, a.cid); const n = Math.min(PRESTIGE.unrestN, c.w[a.target] || 0); c.w[a.target] -= n;
    noteGrief(s, a.target, f, n + 1);
    log(s, `${fname(f)} stir unrest in ${cname(a.cid)}: ${n} of ${fname(a.target)}'s soldiers desert.`);
    await fx(s, { k: 'hit', f: a.target, cid: a.cid, n, w: n });
  } else if (a.type === 'prRansom') {
    done.ransom = true; addVP(s, f, -PRESTIGE.ransom, 'diplomacy: a ransom');
    log(s, 'The witchers pay the Hunt\'s price, and Ciri is set free.');
    await freeCiri(s);
  } else return false;
  return true;
}
/** A bot's Prestige spending (only well past 100, so the unlock isn't wasted). */
export function prestigePick(s, f, actions) {
  const me = P(s, f); if (me.human || me.vp < UNLOCK + 6) return null;
  const ran = actions.find((a) => a.type === 'prRansom'); if (ran) return ran;
  const cr = crusadeTarget(s, f); const cap = capitalDanger(s, f);
  const merc = actions.filter((a) => a.type === 'prMerc');
  if (cap) { const m = merc.find((a) => a.cid === cap.cid); if (m) return m; }
  if (cr) {
    const u = actions.find((a) => a.type === 'prUnrest' && a.cid === cr.cid && cr.gap <= 3); if (u) return u;
    const m = merc.find((a) => ADJ[cr.cid].includes(a.cid)); if (m && cr.gap <= 4) return m;
  }
  return null;
}
