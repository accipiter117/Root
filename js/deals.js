// Deals between factions (Witcher ruleset). Four kinds, all kept as rules so bots can judge
// them and keep to them:
//  - Sell to the Witcher: a faction offers one of its crafted items to the Witcher in one of its
//    settlements. If he buys, he pays a card of his choice and it counts as working for them.
//  - Bounties: a faction pays a card to post a contract on an enemy building or token in a
//    settlement. If the Witcher destroys one of their buildings or tokens there before his next
//    turn ends, he takes the cards and 1 VP, and the contract means they don't turn Hostile.
//    Unclaimed bounties go back to the poster. A faction with a bounty on it can pay him off
//    with a truce (breaking it to claim the bounty is oathbreaking).
//  - Monster contracts: a faction pays a card to post a contract on a monster. If the Witcher
//    slays it before his next turn ends, he takes the card, the monster's VP and 1 VP more.
//    If anyone else kills it first, or he doesn't come, the card goes back.
//  - Safe conduct: the Witcher gives a faction a card for a pact until his next turn.
//  - Truces: one faction gives another a card for a pact until its own next turn.
//  - Emperor's gold (opts.commissions, new Witcher games): Nilfgaard alone may pay the Scoia'tael a
//    card to strike a building or token of a Northern power (Redania, the Church, the Guilds) in a
//    settlement, as Emhyr's agents armed the commandos to bleed the North. If the Scoia'tael destroy
//    one there before their next turn ends (battle or Uprising), they take the card and 1 VP. Kept
//    with the bounties, marked for: 'alliance', so the Witcher neither sees nor claims them.
// Attacking while a pact stands is oathbreaking: -2 VP, and the Witcher's side turns Hostile.
// State lives in s.deals = { pacts: [{ a, b, by, made }], bounties: [{ id, by, target, cid, cards, seen }] }.

import {
  P, C, pawns, ask, log, fname, cname, addVP, takeFromHand, cardLabel, warriors, hasPieces, note, cardCopy, supplyOf, draw, riverPath, palaceFixed, discard, chron,
} from './engine.js';
import { THEME } from './theme.js';
import { exposeActions, applyExpose } from './hunt.js';
import { ADJ } from './data.js';
import { noteContract } from './quests.js';
import { scoreMove, threat } from './aiutil.js';
import { monsterAt, monsterName, monstersOn } from './monsters.js';
import { swornEnemies, swornAllies, alliesOn, allyOf, allied, ALLY_BREAK, ALLY_SHARE } from './relations.js';
const tname = (s, b) => (b.target === 'monster' ? `the ${b.what || 'monster'}` : b.target === 'ruin' ? 'the ruin' : fname(b.target));

export const dealsOn = (s) => !!(s.opts && s.opts.ruleset === 'witcher' && s.opts.deals !== false);
const D = (s) => (s.deals ||= { pacts: [], bounties: [], n: 0 });
// A witcher's job: a contract on a monster or (three witchers) on a ruin.
export const isJob = (b) => b.target === 'monster' || b.target === 'ruin';
export const jobName = (b) => (b.target === 'ruin' ? 'the ruin' : `the ${b.what || 'monster'}`);
/** Jobs open to the witchers (three witchers): unclaimed contracts, and the ones they've claimed. */
export const openJobs = (s) => (dealsOn(s) ? D(s).bounties.filter((b) => isJob(b)) : []);
/** Claim a job (three witchers): it must be done within 3 Witcher turns. */
export function claimJob(s, id) { const b = D(s).bounties.find((x) => x.id === id); if (!b || b.claimed) return; b.claimed = { turns: 0 }; log(s, `The witchers take ${fname(b.by)}'s contract on ${jobName(b)} in ${cname(b.cid)}.`); }
/** A ruin cleared by a witcher: a claimed contract on it pays the card and 1 VP. */
export function settleRuinContract(s, cid) {
  if (!dealsOn(s)) return;
  const d = D(s); const hit = d.bounties.filter((b) => b.target === 'ruin' && b.cid === cid);
  for (const b of hit) {
    d.bounties.splice(d.bounties.indexOf(b), 1);
    if (b.claimed) { noteContract(s, cid); P(s, 'vagabond').hand.push(...b.cards); addVP(s, 'vagabond', s.opts.contractBonus ?? 1, 'bounty'); log(s, `The witchers collect ${fname(b.by)}'s contract on the ruin in ${cname(cid)}.`); }
    else { P(s, b.by).hand.push(...b.cards); log(s, `The ruin in ${cname(cid)} is cleared before anyone took the contract; ${fname(b.by)} take back the payment.`); }
  }
}
const vbHere = (s) => { const v = P(s, 'vagabond'); return v && v.vb && v.vb.loc && v.vb.loc.k === 'c' ? v.vb.loc.id : null; };
const piecesAt = (s, cid, f) => hasPieces(s, cid, f);

export const pactBetween = (s, a, b) => dealsOn(s) && D(s).pacts.some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
export const bountiesAt = (s, cid, all) => (dealsOn(s) ? D(s).bounties.filter((b) => b.cid === cid && (all || !b.for)) : []);
// Emperor's gold: who may be struck (the Northern powers) and whether it's on in this game.
export const NORTH = ['eyrie', 'church', 'guilds'];
export const commOn = (s) => dealsOn(s) && !!s.opts.commissions && !!P(s, 'marquise') && !!P(s, 'alliance');
const isComm = (b) => b.for === 'alliance';

/** Start of each turn: pacts end when the faction that made them starts its next turn, and
 *  bounties end once the Witcher has had a full turn to claim them. */
export function dealsTurnStart(s, f) {
  if (!dealsOn(s)) return;
  const d = D(s);
  // A Vivaldi loan falls due: three cards back to the Guilds, or 2 VP to them instead.
  for (const l of (s.loans || []).filter((x) => x.f === f && s.round >= x.due)) {
    const p = P(s, f); const g = P(s, 'guilds');
    if (g && p.hand.length >= 3) { const back = p.hand.splice(0, 3); g.hand.push(...back); log(s, `${fname(f)} repay the Vivaldi loan with three cards.`); }
    else if (g) { addVP(s, f, -2, 'lost: an unpaid loan'); addVP(s, 'guilds', 2, 'dividend on an unpaid loan'); }
    s.loans.splice(s.loans.indexOf(l), 1);
  }
  d.pacts = d.pacts.filter((p) => {
    if (p.until !== undefined) { if (s.round > p.until) { log(s, `The truce between ${fname(p.a)} and ${fname(p.b)} ends.`); return false; } return true; } // diplomacy's truces last whole rounds
    if (p.by === f && p.made < s.turn) { log(s, `The pact between ${fname(p.a)} and ${fname(p.b)} ends.`); return false; }
    return true;
  });
  // Three witchers (campaign, opts.trio): contracts on monsters and ruins stay posted until a witcher
  // claims one; a claimed contract must be done within 3 of the Witcher's turns, or the Witcher loses 1 VP
  // and the payment goes back.
  if (s.opts.trio && f === 'vagabond') d.bounties = d.bounties.filter((b) => {
    if (!isJob(b) || !b.claimed) return true;
    if (++b.claimed.turns <= 3) return true;
    P(s, b.by).hand.push(...b.cards); addVP(s, 'vagabond', -1, 'lost: a broken contract');
    log(s, `The witchers fail ${fname(b.by)}'s contract on ${jobName(b)} in ${cname(b.cid)}; the payment goes back.`);
    return false;
  });
  d.bounties = d.bounties.filter((b) => {
    if (s.opts.trio && isJob(b)) return true; // jobs wait to be claimed (above)
    if (b.seen >= 1) {
      P(s, b.by).hand.push(...b.cards);
      log(s, `The ${isComm(b) ? "Emperor's gold" : b.target === 'monster' ? 'contract' : 'bounty'} on ${tname(s, b)} in ${cname(b.cid)} goes unclaimed; ${fname(b.by)} take back the payment.`);
      return false;
    }
    return true;
  });
  if (f === 'vagabond') for (const b of d.bounties) if (!isComm(b)) b.seen++;
  if (f === 'alliance') for (const b of d.bounties) if (isComm(b)) b.seen++;
}

/** Deal actions open to faction f this Day. */
export function dealActions(s, f) {
  if (!dealsOn(s)) return [];
  const p = P(s, f); const acts = [];
  const v = P(s, 'vagabond');
  const done = (s.ts.deals ||= {});
  const vc = vbHere(s);
  // The Guilds' services: a card from their open hand, Passage on the rivers this turn, or a Vivaldi
  // loan, each once per Day, paid in soldiers from the buyer's supply (they sit with the Guilds).
  const gu = P(s, 'guilds');
  if (gu && gu.gu && f !== 'guilds' && f !== 'vagabond') {
    const sup = supplyOf(s, f); const pr = gu.gu.prices;
    if (!done.buyCard && sup >= pr.card) for (const c of gu.hand) acts.push({ type: 'guildBuy', card: c.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'guild', label: 'Buy from the Guilds' }, { v: 'gk' + c.id, label: `${cardLabel(c)} for ${pr.card} soldier${pr.card > 1 ? 's' : ''}` }] });
    if (!done.passage && sup >= pr.passage && THEME.river && !(s.passage && s.passage[f] === s.turn)) acts.push({ type: 'guildPassage', path: [{ v: 'Deal', label: 'Deals' }, { v: 'guild', label: 'Buy from the Guilds' }, { v: 'passage', label: `Passage on the rivers this turn (${pr.passage} soldier${pr.passage > 1 ? 's' : ''})` }] });
    if (!done.loan && !(s.loans || []).some((l) => l.f === f)) acts.push({ type: 'guildLoan', path: [{ v: 'Deal', label: 'Deals' }, { v: 'guild', label: 'Buy from the Guilds' }, { v: 'loan', label: 'A Vivaldi loan: two cards now, three back within two rounds' }] });
  }
  if (!done.expose) acts.push(...exposeActions(s, f));
  // Alliances (relations.js): offer one to any faction that isn't a sworn enemy, when neither side has
  // one, each paying a card; or break your own (ALLY_BREAK VP). Once a Day either way.
  if (alliesOn(s) && !done.ally) {
    const mine = allyOf(s, f);
    if (mine) acts.push({ type: 'dealBreak', with: mine, path: [{ v: 'Deal', label: 'Deals' }, { v: 'break', label: `Break the alliance with ${fname(mine)} (-${ALLY_BREAK} VP)` }] });
    else if (p.hand.length) for (const o of s.players) {
      if (o.f === f || swornEnemies(s, f, o.f) || allyOf(s, o.f) || !o.hand.length) continue;
      for (const k of p.hand) acts.push({ type: 'dealAlly', with: o.f, card: k.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'ally', label: 'Offer an alliance' }, { v: o.f, label: `To ${fname(o.f)}` }, { v: 'k' + k.id, label: `Pay ${cardLabel(k)}`, card: k.id }] });
    }
  }
  if (f !== 'vagabond') {
    // Sell a crafted item to the Witcher.
    if (!s.opts.noSell && v && !done.sell && p.items.length && v.hand.length && v.vb.rel[f] !== 'hostile') { // anywhere on the map: a rider carries it to him
      for (const t of [...new Set(p.items)]) acts.push({ type: 'dealSell', item: t, cid: vc, path: [{ v: 'Deal', label: 'Deals' }, { v: 'sell', label: 'Sell an item to the Witcher' }, { v: t, label: `Offer your ${t}` }] });
    }
    // Post a bounty.
    // Post a contract on a monster: one open at a time, once per Day.
    const mine = D(s).bounties.filter((b) => b.by === f && isJob(b)).length;
    if (!s.opts.noContract && v && s.opts.trio && !done.contract && p.hand.length && mine < 2) { // three witchers: a ruin can be contracted too
      for (const c0 of s.board) {
        if (!c0.b.some((b) => b && b.t === 'ruin') || D(s).bounties.some((b) => b.target === 'ruin' && b.cid === c0.id)) continue;
        for (const c of p.hand) acts.push({ type: 'dealContract', target: 'ruin', cid: c0.id, card: c.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'contract', label: 'Post a contract' }, { v: 'r' + c0.id, label: `The ruin in ${cname(c0.id)}`, clearing: c0.id }, { v: 'k' + c.id, label: `Pay ${cardLabel(c)}`, card: c.id }] });
      }
    }
    if (!s.opts.noContract && v && monstersOn(s) && !done.contract && p.hand.length && (s.opts.trio ? mine < 2 : !D(s).bounties.some((b) => b.by === f && b.target === 'monster'))) {
      for (const [k, m] of Object.entries(s.monsters || {})) {
        const cid = +k;
        if (D(s).bounties.some((b) => b.target === 'monster' && b.cid === cid)) continue;
        for (const c of p.hand) acts.push({ type: 'dealContract', target: 'monster', cid, card: c.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'contract', label: 'Post a monster contract' }, { v: 'c' + cid, label: `The ${monsterName(m).toLowerCase()} in ${cname(cid)}`, clearing: cid }, { v: 'k' + c.id, label: `Pay ${cardLabel(c)}`, card: c.id }] });
      }
    }
    if (!s.opts.noBounty && v && !done.bounty && p.hand.length && !D(s).bounties.some((b) => b.by === f && b.target !== 'monster' && !isComm(b))) {
      for (const o of s.players) {
        if (o.f === f || o.f === 'vagabond') continue;
        for (const c of s.board) {
          // A contract is on something worth a witcher's while: a building or token, not a lone patrol.
          const prize = C(s, c.id).b.some((x) => x && x.f === o.f) || C(s, c.id).tok.some((t) => t.f === o.f && t.t !== 'wood' && !palaceFixed(s, t));
          if (!(s.opts.bountyAny ? piecesAt(s, c.id, o.f) : prize)) continue;
          for (const k of p.hand) acts.push({ type: 'dealBounty', target: o.f, cid: c.id, card: k.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'bounty', label: 'Post a bounty for the Witcher' }, { v: o.f, label: `On ${fname(o.f)}` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: `Pay ${cardLabel(k)}`, card: k.id }] });
        }
      }
    }
    // Emperor's gold: Nilfgaard pays the Scoia'tael to strike a Northern power, one open at a time.
    if (f === 'marquise' && commOn(s) && !done.commission && p.hand.length && !D(s).bounties.some((b) => isComm(b))) {
      for (const o of s.players) {
        if (!NORTH.includes(o.f) || allied(s, 'alliance', o.f) || swornAllies(s, 'alliance', o.f)) continue;
        for (const c of s.board) {
          const prize = C(s, c.id).b.some((x) => x && x.f === o.f) || C(s, c.id).tok.some((t) => t.f === o.f && !palaceFixed(s, t));
          if (!prize) continue;
          for (const k of p.hand) acts.push({ type: 'dealCommission', target: o.f, cid: c.id, card: k.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'commission', label: "Pay the Scoia'tael (Emperor's gold)" }, { v: o.f, label: `Against ${fname(o.f)}` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }, { v: 'k' + k.id, label: `Pay ${cardLabel(k)}`, card: k.id }] });
        }
      }
    }
    // Offer a truce to a neighbouring faction.
    if (!s.opts.noTruce && !done.truce && p.hand.length) {
      for (const o of s.players) {
        if (o.f === f || pactBetween(s, f, o.f) || swornEnemies(s, f, o.f) || swornAllies(s, f, o.f) || allied(s, f, o.f)) continue; // sworn enemies never deal; sworn allies need no truce
        // You can also pay the Witcher off, if he's in or next to one of your settlements.
        const near = o.f === 'vagabond' ? vc !== null && [vc, ...ADJ[vc]].some((n) => piecesAt(s, n, f))
          : s.board.some((c) => piecesAt(s, c.id, f) && [c.id, ...ADJ[c.id]].some((n) => piecesAt(s, n, o.f)));
        if (!near) continue;
        for (const k of p.hand) acts.push({ type: 'dealTruce', with: o.f, card: k.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'truce', label: 'Offer a truce' }, { v: o.f, label: `To ${fname(o.f)}` }, { v: 'k' + k.id, label: `Give ${cardLabel(k)}`, card: k.id }] });
      }
    }
  } else if (!s.opts.noSafe && vc !== null && !done.safe && p.hand.length) {
    // The Witcher buys safe conduct from a faction in his settlement.
    for (const o of s.players) {
      if (o.f === 'vagabond' || !piecesAt(s, vc, o.f) || pactBetween(s, 'vagabond', o.f)) continue;
      for (const k of p.hand) acts.push({ type: 'dealSafe', with: o.f, card: k.id, path: [{ v: 'Deal', label: 'Deals' }, { v: 'safe', label: 'Buy safe conduct' }, { v: o.f, label: `From ${fname(o.f)}` }, { v: 'k' + k.id, label: `Give ${cardLabel(k)}`, card: k.id }] });
    }
  }
  return acts;
}

const yesNo = [{ id: 'yes', label: 'Accept' }, { id: 'no', label: 'Decline' }];

/** Carry out a deal action. Returns true if it was one. */
export async function applyDeal(s, f, a) {
  if (!a.type || !(a.type.startsWith('deal') || a.type.startsWith('guild'))) return false;
  const done = (s.ts.deals ||= {});
  const d = D(s);
  if (a.type === 'dealSell') {
    done.sell = true;
    const v = P(s, 'vagabond');
    const ok = await ask(s, 'vagabond', { type: 'dealBuy', item: a.item, from: f, text: `${fname(f)} offer to sell you their ${a.item}. You pay a card, and it counts as working for them.`, options: yesNo });
    if (ok !== 'yes') { log(s, `The Witcher turns down ${fname(f)}'s ${a.item}.`); return true; }
    const pay = await ask(s, 'vagabond', { type: 'dealPay', text: `Pay ${fname(f)} which card?`, options: v.hand.map((k) => ({ id: k.id, label: cardLabel(k), card: k.id })) });
    const card = takeFromHand(s, 'vagabond', pay);
    P(s, f).hand.push(card);
    const items = P(s, f).items; items.splice(items.indexOf(a.item), 1);
    v.vb.items.push({ t: a.item, x: false, d: false });
    log(s, `The Witcher buys ${fname(f)}'s ${a.item} for a card.`);
    await workedFor(s, f);
    return true;
  }
  if (a.type === 'dealBounty') {
    done.bounty = true;
    const card = takeFromHand(s, f, a.card);
    d.bounties.push({ id: ++d.n, by: f, target: a.target, cid: a.cid, cards: [card], seen: 0 });
    note(s, { k: 'play', f, card: cardCopy(card), verb: 'bounty' });
    log(s, `${fname(f)} post a bounty on ${fname(a.target)} in ${cname(a.cid)}.`);
    return true;
  }
  if (a.type === 'dealCommission') {
    done.commission = true;
    const card = takeFromHand(s, f, a.card);
    d.bounties.push({ id: ++d.n, by: f, for: 'alliance', target: a.target, cid: a.cid, cards: [card], seen: 0 });
    note(s, { k: 'play', f, card: cardCopy(card), verb: 'commission' });
    log(s, `${fname(f)} send the Scoia'tael gold to strike ${fname(a.target)} in ${cname(a.cid)}.`);
    return true;
  }
  if (a.type === 'dealContract') {
    done.contract = true;
    const m = monsterAt(s, a.cid);
    const card = takeFromHand(s, f, a.card);
    const ruin = a.target === 'ruin';
    d.bounties.push({ id: ++d.n, by: f, target: ruin ? 'ruin' : 'monster', what: ruin ? 'ruin' : m ? monsterName(m).toLowerCase() : 'monster', cid: a.cid, cards: [card], seen: 0 });
    note(s, { k: 'play', f, card: cardCopy(card), verb: 'contract' });
    log(s, `${fname(f)} post a contract on the ${ruin ? 'ruin' : m ? monsterName(m).toLowerCase() : 'monster'} in ${cname(a.cid)}.`);
    return true;
  }
  if (a.type === 'dealExpose') { done.expose = true; applyExpose(s, f, a); return true; }
  if (a.type === 'guildBuy' || a.type === 'guildPassage') {
    const g = P(s, 'guilds'); const price = a.type === 'guildBuy' ? g.gu.prices.card : g.gu.prices.passage;
    g.gu.takings[f] = (g.gu.takings[f] || 0) + price; g.gu.sold = (g.gu.sold || 0) + 1;
    if (a.type === 'guildBuy') {
      done.buyCard = true; const i = g.hand.findIndex((c) => c.id === a.card); const c = g.hand.splice(i, 1)[0];
      P(s, f).hand.push(c); log(s, `${fname(f)} buy ${cardLabel(c)} from the Guilds for ${price} soldier${price > 1 ? 's' : ''}.`);
    } else { done.passage = true; (s.passage ||= {})[f] = s.turn; log(s, `${fname(f)} buy Passage on the rivers from the Guilds.`); }
    return true;
  }
  if (a.type === 'guildLoan') {
    done.loan = true; draw(s, f, 2); (s.loans ||= []).push({ f, due: s.round + 2 });
    log(s, `${fname(f)} take a Vivaldi loan: two cards now, three to repay within two rounds.`);
    return true;
  }
  if (a.type === 'dealAlly') {
    done.ally = true;
    const o = a.with;
    const ok = await ask(s, o, { type: 'dealAlly', from: f, text: `${fname(f)} offer you an alliance. Neither of you may attack the other, each may march through the other's lands, and if one of you wins, the other shares the victory when within ${ALLY_SHARE} VP. It lasts until one side breaks it, which costs ${ALLY_BREAK} VP. Each side pays a card.`, options: yesNo });
    if (ok !== 'yes' || allyOf(s, o) || allyOf(s, f)) { (d.allyNo ||= {})[f + '>' + o] = s.round; log(s, `${fname(o)} turn down ${fname(f)}'s offer of an alliance.`); return true; }
    const theirs = await ask(s, o, { type: 'dealPay', text: `Seal the alliance with ${fname(f)}: pay which card?`, options: P(s, o).hand.map((k) => ({ id: k.id, label: cardLabel(k), card: k.id })) });
    discard(s, takeFromHand(s, f, a.card)); discard(s, takeFromHand(s, o, theirs));
    (d.alliances ||= []).push({ a: f, b: o, made: s.round });
    d.pacts = d.pacts.filter((p) => !((p.a === f && p.b === o) || (p.a === o && p.b === f))); // the alliance replaces any truce
    log(s, `${fname(f)} and ${fname(o)} sign an alliance.`); chron(s, 'ally', { a: f, b: o });
    return true;
  }
  if (a.type === 'dealBreak') {
    done.ally = true;
    d.alliances = (d.alliances || []).filter((x) => !(x.a === f || x.b === f));
    log(s, `${fname(f)} break their alliance with ${fname(a.with)}!`); chron(s, 'break', { f, w: a.with });
    addVP(s, f, -ALLY_BREAK, 'breaking an alliance');
    return true;
  }
  if (a.type === 'dealTruce' || a.type === 'dealSafe') {
    if (a.type === 'dealTruce') done.truce = true; else done.safe = true;
    const what = a.type === 'dealSafe' ? 'safe conduct' : 'a truce';
    const ok = await ask(s, a.with, { type: 'dealPact', from: f, text: `${fname(f)} offer you ${what} until their next turn, and a card to seal it. Neither side may attack the other.`, options: yesNo });
    if (ok !== 'yes') { log(s, `${fname(a.with)} refuse ${fname(f)}'s offer of ${what}.`); return true; }
    const card = takeFromHand(s, f, a.card);
    P(s, a.with).hand.push(card);
    d.pacts.push({ a: f, b: a.with, by: f, made: s.turn });
    log(s, `${fname(f)} and ${fname(a.with)} agree ${what} until ${fname(f)}'s next turn.`);
    return true;
  }
  return false;
}

// Selling counts as working for the faction: it moves the Witcher along their reputation track.
let workedForHook = null;
export function setWorkedFor(fn) { workedForHook = fn; }
async function workedFor(s, f) { if (workedForHook) await workedForHook(s, f); }

/** Called as a battle starts. Breaking a pact costs the attacker 2 VP, ends the pact, and
 *  (if the Witcher is involved) turns his side Hostile. */
export function oathCheck(s, att, def) {
  if (!pactBetween(s, att, def)) return;
  const d = D(s);
  d.pacts = d.pacts.filter((p) => !((p.a === att && p.b === def) || (p.a === def && p.b === att)));
  log(s, `${fname(att)} break their oath to ${fname(def)}!`);
  const v = P(s, 'vagabond');
  if (v && (att === 'vagabond' || def === 'vagabond')) { const o = att === 'vagabond' ? def : att; v.vb.rel[o] = 'hostile'; }
  addVP(s, att, -2, 'oathbreaking');
}

/** The Witcher removed pieces of f in cid: any bounty there pays out. Returns true if one did
 *  (the contract means f doesn't turn Hostile over it). */
export function claimBounty(s, f, cid) {
  if (!dealsOn(s)) return false;
  const d = D(s);
  const hit = d.bounties.filter((b) => b.target === f && b.cid === cid && !isComm(b));
  if (!hit.length) return false;
  d.bounties = d.bounties.filter((b) => !hit.includes(b));
  for (const b of hit) {
    P(s, 'vagabond').hand.push(...b.cards);
    log(s, `The Witcher claims ${fname(b.by)}'s bounty on ${fname(f)} in ${cname(cid)}.`);
    if (s.opts.bountyVP !== 0) addVP(s, 'vagabond', s.opts.bountyVP ?? 2, 'bounty');
  }
  return true;
}

/** The Scoia'tael destroyed a piece of f in cid: Emperor's gold posted there pays out (the cards and 1 VP). */
export function claimCommission(s, f, cid) {
  if (!commOn(s)) return;
  const d = D(s);
  const hit = d.bounties.filter((b) => isComm(b) && b.target === f && b.cid === cid);
  if (!hit.length) return;
  d.bounties = d.bounties.filter((b) => !hit.includes(b));
  for (const b of hit) {
    P(s, 'alliance').hand.push(...b.cards);
    log(s, `The Scoia'tael earn Nilfgaard's gold for the blow against ${fname(f)} in ${cname(cid)}.`);
    addVP(s, 'alliance', s.opts.commissionVP ?? 1, "Emperor's gold");
  }
}
export const commissionAt = (s, cid) => commOn(s) && D(s).bounties.some((b) => isComm(b) && b.cid === cid);
/** Bots: what an open commission adds to a Scoia'tael attack on def in cid. */
export const commissionBonus = (s, att, def, cid) => (att === 'alliance' && commOn(s) && D(s).bounties.some((b) => isComm(b) && b.target === def && b.cid === cid) ? 2.5 : 0);

/** A monster in cid has died. If the Witcher killed it, any contract on it pays: the cards and
 *  1 VP on top of the kill. If someone else did, the payment goes back to whoever posted it. */
export function settleMonsterContract(s, cid, killer, vp = 0) {
  if (!dealsOn(s)) return false;
  const d = D(s);
  const hit = d.bounties.filter((b) => b.target === 'monster' && b.cid === cid);
  if (!hit.length) return false;
  d.bounties = d.bounties.filter((b) => !hit.includes(b)); let paid = false;
  for (const b of hit) {
    if (s.opts.trio && killer === 'vagabond' && !b.claimed) { // an unclaimed job pays nothing; it stays up while the pack lives
      if (monsterAt(s, cid)) { d.bounties.push(b); continue; }
      P(s, b.by).hand.push(...b.cards); log(s, `The ${b.what} is slain, though no witcher had taken the contract; ${fname(b.by)} take back the payment.`); continue;
    }
    if (killer === 'vagabond') {
      P(s, 'vagabond').hand.push(...b.cards); noteContract(s, cid);
      log(s, `The Witcher collects ${fname(b.by)}'s contract on the ${b.what}.`);
      addVP(s, 'vagabond', (s.opts.trio ? (s.opts.trioBonus ?? 0) : (s.opts.contractBonus ?? 1)) + (paid ? 0 : vp), 'bounty'); paid = true; // three witchers: the monster's worth, no bonus
    } else {
      P(s, b.by).hand.push(...b.cards);
      log(s, `The ${b.what} is dead before the Witcher came; ${fname(b.by)} take back the payment.`);
    }
  }
  return paid;
}

// ---------- Bots ----------
const lead = (s, except) => Math.max(...s.players.filter((o) => o.f !== except).map((o) => o.vp));
function cheapest(s, f, acts, cv) {
  const p = P(s, f);
  return acts.slice().sort((x, y) => cv(s, f, p.hand.find((k) => k.id === x.card)) - cv(s, f, p.hand.find((k) => k.id === y.card)))[0];
}

/** A bot's choice of deal this Day, or null. cv is the card value function. */
export function dealPick(s, f, actions, cv) {
  const acts = actions.filter((a) => a.type && (a.type.startsWith('deal') || a.type.startsWith('guild')));
  if (!acts.length) return null;
  const p = P(s, f); const v = P(s, 'vagabond');
  const top = Math.max(...s.players.map((o) => o.vp));
  if (f === 'vagabond') {
    // Safe conduct where a strong, non-hostile faction could hurt him, if he can spare a card.
    if (p.hand.length < 2) return null;
    const cands = acts.filter((a) => a.type === 'dealSafe' && warriors(s, vbHere(s), a.with) >= 2 && p.vb.rel[a.with] !== 'hostile');
    if (!cands.length) return null;
    const strongest = cands.sort((a, b) => warriors(s, vbHere(s), b.with) - warriors(s, vbHere(s), a.with))[0].with;
    return cheapest(s, f, cands.filter((a) => a.with === strongest), cv);
  }
  // Expose a rift: a known one near our pieces for the sure point (and to spare our soldiers); an unknown
  // one beside our buildings when cards are plentiful (a guess: one in four is right, and a wrong guess
  // shows everyone what it holds). Test option oldExpose for the old bot.
  const near1 = (cid) => [cid, ...ADJ[cid]].some((n) => piecesAt(s, n, f));
  const known = acts.filter((a) => a.type === 'dealExpose' && !s.opts.oldExpose && s.hunt.rifts.some((r) => r.cid === a.cid && r.known) && near1(a.cid));
  if (known.length && p.hand.length >= 2) return cheapest(s, f, known, cv);
  const bldNear = (cid) => [cid, ...ADJ[cid]].some((n) => C(s, n).b.some((b) => b && b.f === f));
  const ex = acts.filter((a) => a.type === 'dealExpose' && (s.opts.oldExpose ? C(s, a.cid).b.some((b) => b && b.f === f) : bldNear(a.cid)));
  if (ex.length && p.hand.length >= (s.opts.oldExpose ? 5 : 4)) { const k = ['raid', 'frost', 'abduction', 'naglfar'][(s.turn + ex[0].cid) % 4]; const pick = ex.filter((a) => a.kind === k); if (pick.length) return cheapest(s, f, pick, cv); }
  // Buy from the Guilds: a card when the hand is nearly empty and soldiers are to spare, or a loan
  // when it's empty and the bot can pay it back (2 VP to the Guilds otherwise).
  if (P(s, 'guilds') && f !== 'guilds') {
    const buys = acts.filter((a) => a.type === 'guildBuy');
    if (buys.length && p.hand.length <= 2 && supplyOf(s, f) >= P(s, 'guilds').gu.prices.card + 3) {
      const g = P(s, 'guilds'); return buys.map((a) => [a, g.hand.find((c) => c.id === a.card)]).filter(([, c]) => c).sort((x, y) => cv(s, f, y[1]) - cv(s, f, x[1]))[0][0];
    }
    // Passage on the rivers when a river crossing the roads can't make is worth a march (oldPassage: never).
    const pass = acts.find((a) => a.type === 'guildPassage');
    if (pass && !s.opts.oldPassage && supplyOf(s, f) >= 4) {
      let best = 0;
      for (const c of s.board) { const w = warriors(s, c.id, f); if (w < 2) continue; for (const o of s.board) if (o.id !== c.id && riverPath(c.id, o.id) && !ADJ[c.id].includes(o.id)) best = Math.max(best, scoreMove(s, f, { from: c.id, to: o.id, n: w - 1 })); }
      if (best >= 3) return pass;
    }
    const loan = acts.find((a) => a.type === 'guildLoan');
    if (loan && p.hand.length === 0 && s.round > 2) return loan;
  }
  // Three witchers: hire them for a monster on or next to our soldiers or buildings, or to clear a ruin
  // where we hold ground, when a witcher is within three steps of it.
  if (s.opts.trio && v && p.hand.length >= 2) {
    const near = (cid) => pawns(s).some((w) => w.loc.k === 'c' && (w.loc.id === cid || ADJ[w.loc.id].includes(cid) || ADJ[w.loc.id].some((n) => ADJ[n].includes(cid) || ADJ[n].some((m) => ADJ[m].includes(cid)))));
    const ours = (cid) => warriors(s, cid, f) > 0 || C(s, cid).b.some((b) => b && b.f === f);
    const cs = acts.filter((a) => a.type === 'dealContract' && near(a.cid) && (a.target === 'ruin' ? ours(a.cid) : ours(a.cid) || ADJ[a.cid].some((n) => C(s, n).b.some((b) => b && b.f === f))));
    if (cs.length) return cheapest(s, f, cs, cv);
  }
  // Hire the Witcher for a monster sitting on our soldiers that we'd rather not fight ourselves.
  const vcm = vbHere(s);
  if (v && vcm !== null && p.hand.length >= 2) {
    const near2 = (cid) => cid === vcm || ADJ[vcm].includes(cid) || ADJ[vcm].some((n) => ADJ[n].includes(cid));
    const cs = acts.filter((a) => a.type === 'dealContract' && near2(a.cid) && warriors(s, a.cid, f) > 0 && (monsterAt(s, a.cid).hp > 1 || warriors(s, a.cid, f) <= 1));
    if (cs.length) return cheapest(s, f, cs, cv);
  }
  // Sell to the Witcher while he isn't a threat.
  const sell = acts.find((a) => a.type === 'dealSell');
  // (Bots still only sell when he's in a settlement with their pieces, as before: selling from anywhere
  // pushed the Witcher to 31% of short bot games. You can sell to him from anywhere.)
  const vcb = vbHere(s);
  if (sell && v && vcb !== null && piecesAt(s, vcb, f) && v.vp < top - 2 && v.vp < p.vp + 4) return sell;
  // Emperor's gold: Nilfgaard pays the Scoia'tael to hit the strongest Northern power where a commando
  // band stands in or beside the target, unless the Scoia'tael are already the ones to beat.
  if (f === 'marquise' && p.hand.length >= 3) {
    const al = P(s, 'alliance');
    const cs = acts.filter((a) => a.type === 'dealCommission');
    if (cs.length && al && al.vp < top) {
      const strike = (cid) => [cid, ...ADJ[cid]].reduce((t, n) => t + warriors(s, n, 'alliance'), 0);
      const ok = cs.filter((a) => strike(a.cid) >= 2 && strike(a.cid) > warriors(s, a.cid, a.target));
      if (ok.length) { const tgt = ok.map((a) => a.target).sort((x, y) => threat(s, y) - threat(s, x))[0]; return cheapest(s, f, ok.filter((a) => a.target === tgt), cv); }
    }
  }
  // Bounty on the leader (not us), where the Witcher can reach it soon.
  if (v && p.hand.length >= 3) {
    const leader = s.players.filter((o) => o.f !== f && o.f !== 'vagabond').sort((a, b) => b.vp - a.vp)[0];
    if (leader && leader.vp >= p.vp + (s.opts.bountyLead ?? 3)) {
      const vc = vbHere(s);
      const near = (cid) => vc !== null && (cid === vc || ADJ[vc].includes(cid));
      const bs = acts.filter((a) => a.type === 'dealBounty' && a.target === leader.f && near(a.cid) && warriors(s, a.cid, leader.f) <= 2);
      if (bs.length) return cheapest(s, f, bs, cv);
    }
  }
  // Alliances: break one with an ally running away with it (too far ahead to share the win), or offer
  // one to a neighbour of about our size we don't mean to fight (test option noAllyBot: never).
  if (alliesOn(s) && !s.opts.noAllyBot) {
    const goal = s.opts.winVP || 30;
    const brk = acts.find((a) => a.type === 'dealBreak');
    if (brk) { const o = P(s, brk.with); const reach = s.board.some((c) => warriors(s, c.id, f) >= 3 && [c.id, ...ADJ[c.id]].some((n) => C(s, n).b.some((b) => b && b.f === o.f))); if (o.vp >= p.vp + ALLY_SHARE + 3 && o.vp >= goal * 0.6 && reach) return brk; }
    const offers = acts.filter((a) => a.type === 'dealAlly' && wantAlly(s, f, a.with) > 0 && !recentlyRefused(s, f, a.with));
    if (offers.length && p.hand.length >= 3 && s.round >= 2) {
      const best = offers.map((a) => a.with).sort((x, y) => wantAlly(s, f, y) - wantAlly(s, f, x))[0];
      return cheapest(s, f, offers.filter((a) => a.with === best), cv);
    }
  }
  // Pay off the Witcher if there's a bounty on us he can reach.
  const vc = vbHere(s);
  if (vc !== null && p.hand.length >= 2 && D(s).bounties.some((b) => !isComm(b) && b.target === f && (b.cid === vc || ADJ[vc].includes(b.cid)))) {
    const off = acts.filter((a) => a.type === 'dealTruce' && a.with === 'vagabond');
    if (off.length) return cheapest(s, f, off, cv);
  }
  // Truce with the biggest neighbour threat, when neither side is running away with it.
  if (p.hand.length >= 4 && p.vp < top) {
    const threat = (o) => s.board.reduce((t, c) => t + (C(s, c.id).b.some((b) => b && b.f === f) ? ADJ[c.id].reduce((u, n) => u + warriors(s, n, o), 0) : 0), 0);
    const ts = acts.filter((a) => a.type === 'dealTruce' && a.with !== 'vagabond' && P(s, a.with).vp < top);
    if (ts.length) {
      const o = ts.map((a) => a.with).sort((a, b) => threat(b) - threat(a))[0];
      if (threat(o) >= 4) return cheapest(s, f, ts.filter((a) => a.with === o), cv);
    }
  }
  void lead;
  return null;
}

// How much a bot wants an alliance with o: neighbours of about the same score whose aims don't clash.
// Lore: the Scoia'tael and Mahakam, and Redania and the Church, look for each other; Redania never
// allies with the Merchants' Guild (it means to take Novigrad from them). Below 0: not at all.
const ALLY_LIKE = { 'alliance|mahakam': 3, 'church|eyrie': 3 };
const ALLY_NEVER = new Set(['eyrie|guilds']);
const pk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const recentlyRefused = (s, f, o) => { const r = (s.deals && s.deals.allyNo) || {}; return r[f + '>' + o] !== undefined && s.round - r[f + '>' + o] < 3; };
export function wantAlly(s, f, o) {
  if (ALLY_NEVER.has(pk(f, o))) return -1;
  const p = P(s, f); const q = P(s, o); if (!q) return -1;
  // Never the faction most likely to win (points plus what they score each turn, aiutil threat()).
  const topT = Math.max(...s.players.filter((x) => x.f !== f).map((x) => threat(s, x.f)));
  if (threat(s, o) >= topT && threat(s, o) > threat(s, f) && !ALLY_LIKE[pk(f, o)]) return -1;
  if (Math.abs(q.vp - p.vp) > 8) return -1; // too far apart for a shared win to mean much
  let contact = 0; // our pieces next to theirs
  for (const c of s.board) if (hasPieces(s, c.id, f)) for (const n of [c.id, ...ADJ[c.id]]) if (hasPieces(s, n, o)) contact++;
  if (!contact && !ALLY_LIKE[pk(f, o)]) return -1;
  return (ALLY_LIKE[pk(f, o)] || 0) + Math.min(contact, 6) * 0.5 - Math.abs(q.vp - p.vp) * 0.2;
}

/** A bot's answer to a deal offer, or undefined if the prompt isn't one. */
export function dealAnswer(s, f, prompt, cv) {
  const top = (except) => Math.max(...s.players.filter((o) => o.f !== except).map((o) => o.vp));
  if (prompt.type === 'dealBuy') {
    const v = P(s, 'vagabond');
    const room = v.vb.items.filter((i) => !['coin', 'tea', 'bag'].includes(i.t)).length < 6 + 2 * v.vb.items.filter((i) => i.t === 'bag' && !i.d).length;
    return room && v.hand.length >= 1 ? 'yes' : 'no';
  }
  if (prompt.type === 'dealPay') {
    const p = P(s, f);
    return prompt.options.slice().sort((a, b) => cv(s, f, p.hand.find((k) => k.id === a.id)) - cv(s, f, p.hand.find((k) => k.id === b.id)))[0].id;
  }
  if (prompt.type === 'dealPact' && f === 'vagabond') {
    // The Witcher takes a bribe unless a bigger bounty on the same faction is waiting.
    const owed = D(s).bounties.filter((b) => !isComm(b) && b.target === prompt.from).reduce((t, b) => t + b.cards.length, 0);
    return owed > 1 ? 'no' : 'yes';
  }
  if (prompt.type === 'dealAlly') return wantAlly(s, f, prompt.from) >= 0 && P(s, f).hand.length >= 1 ? 'yes' : 'no';
  if (prompt.type === 'dealPact') {
    // Accept unless the offerer is out in front.
    return P(s, prompt.from).vp >= top(prompt.from) + 2 ? 'no' : 'yes';
  }
  return undefined;
}
