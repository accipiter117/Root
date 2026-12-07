// The Novigrad Guilds (built on Root's Riverfolk Company). Merchant princes of the Free City: they
// sell to everyone, and every faction that buys from them makes them richer.
//   Open books: their hand is shown to everyone; it is the shop window.
//   Services, bought by others once per Day (deals.js), paid in soldiers from the buyer's supply,
//   which sit with the Guilds as takings: a card from their hand, Passage (the rivers as roads this
//   turn) and a Vivaldi loan (two cards now, three back within two rounds or 2 VP to the Guilds).
//   Waterborne: their sellswords use the rivers as roads (engine.js neighbours()).
//   Dawn: takings become coin (the soldiers go home); with a trading house, 1 VP for every 2 coin
//   (up to GUILDS.dividendCap); if nobody bought anything, 3 coin from the bank (Protectionism).
//   Day: craft at trading houses, then spend coin: move, battle, recruit two (in a region by water or
//   with a trading house), draw, or open a trading house (sellswords there, a free space, one of each
//   type at most per region).
//   Dusk: set prices, draw 1 plus 1 for every 3 trading houses, discard down.
import { GUILDS } from './data.js';
import {
  P, C, ask, chooseAction, log, cname, fname, openSlots, countOnMap, warriors, battle, moveWarriors, craftActions, doCraft,
  commonDaylightActions, applyCommon, birdsongCommon, draw, discardDown, endAction, suitOf, addVP, fx, step, supplyOf, rules, minor,
} from './engine.js';
import { THEME } from './theme.js';
import { hasUp } from './treasury.js';
import { genericAnswer, scoreMove } from './aiutil.js';
import { battleActs, moveActs, bestOf, commonScore } from './kit.js';

const houses = (s, suit) => s.board.reduce((n, c) => n + c.b.filter((b) => b && b.f === 'guilds' && b.t === 'trade' && (!suit || b.suit === suit)).length, 0);
const byWater = (s, cid) => (THEME.start && THEME.start.water ? THEME.start.water.includes(cid) : false);
// The most dividends a Dawn can pay (test option guildCapHouses: 3 plus one per trading house, up to 8).
export const divCap = (s) => {
  const t = minor(s, 'guilds'); // trimmed (opts.minorTrim): 1 VP per trading house, the Vivaldi Bank adds 1
  if (t.vivaldi !== undefined) return (houses(s) ? (t.divBase || 0) + houses(s) : 0) + (hasUp(s, 'guilds', 'divCap') ? t.vivaldi : 0);
  return (s.opts && s.opts.guildCapHouses ? Math.min(8, 3 + houses(s)) : GUILDS.dividendCap) + (hasUp(s, 'guilds', 'divCap') ? 2 : 0); // the Vivaldi Bank (treasury.js)
};
export const guildsTakings = (p) => Object.values(p.gu.takings).reduce((a, b) => a + b, 0);

export async function setup(s) {
  const p = P(s, 'guilds');
  p.gu = { coin: 2, takings: {}, prices: { ...GUILDS.prices }, sold: 0 };
  const st = THEME.start || {};
  for (const [cid, n] of Object.entries((st.garrison && st.garrison.guilds) || {})) C(s, +cid).w.guilds = n;
  const home = st.guildsHome;
  if (home !== undefined) { const c = C(s, home); const i = c.b.indexOf(null); if (i >= 0) c.b[i] = { t: 'trade', f: 'guilds', suit: suitOf(home) }; }
  log(s, `The Guilds open their books in ${home !== undefined ? cname(home) : 'Novigrad'}.`);
}

export async function turn(s) {
  const p = P(s, 'guilds'); const g = p.gu;
  s.ts.phase = 'Birdsong'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Birdsong' });
  await birdsongCommon(s, 'guilds');
  const took = guildsTakings(p);
  if (took) { g.coin += took; log(s, `The Guilds count ${took} coin in takings.`); g.takings = {}; }
  else { g.coin += GUILDS.protection; log(s, `Protectionism: nobody bought from the Guilds, so the bank gives them ${GUILDS.protection} coin.`); }
  if (houses(s) && g.coin >= 2) addVP(s, 'guilds', Math.min(divCap(s), Math.floor(g.coin / 2)), 'dividends');
  s.ts.phase = 'Daylight'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Daylight' });
  for (let n = 0; n < 40; n++) {
    const acts = [...craftActions(s, 'guilds')];
    if (g.coin > 0) {
      acts.push(...moveActs(s, 'guilds', 'Move (1 coin)'));
      acts.push(...battleActs(s, 'guilds', null, 'Battle (1 coin)'));
      if (supplyOf(s, 'guilds') > 0) for (const c of s.board) if (byWater(s, c.id) || c.b.some((b) => b && b.f === 'guilds' && b.t === 'trade')) acts.push({ type: 'recruit', cid: c.id, path: [{ v: 'Recruit', label: 'Recruit (1 coin)' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
      acts.push({ type: 'draw', path: [{ v: 'Draw', label: 'Draw a card (1 coin)' }] });
    }
    if (g.coin >= GUILDS.houseCost) for (const c of s.board) {
      const su = suitOf(c.id);
      if (!warriors(s, c.id, 'guilds') || openSlots(s, c.id) <= 0 || houses(s, su) >= GUILDS.houses || c.b.some((b) => b && b.f === 'guilds' && b.t === 'trade')) continue;
      if (rules(s, c.id, 'church') && !rules(s, c.id, 'guilds')) continue; // not on holy ground
      acts.push({ type: 'house', cid: c.id, path: [{ v: 'House', label: `Open a trading house (${GUILDS.houseCost} coin)` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
    }
    acts.push(...commonDaylightActions(s, 'guilds'));
    acts.push(endAction('End the Day'));
    const a = await chooseAction(s, 'guilds', acts, `Guilds: spend coin (${g.coin} in the treasury)`, { daylight: true });
    if (!a || a.type === 'end') break;
    if (await applyCommon(s, 'guilds', a)) continue;
    if (a.type === 'craft') { await doCraft(s, 'guilds', a.card); continue; }
    if (a.type === 'house') {
      g.coin -= GUILDS.houseCost;
      const c = C(s, a.cid); const su = suitOf(a.cid); const k = houses(s, su);
      c.b[c.b.indexOf(null)] = { t: 'trade', f: 'guilds', suit: su };
      log(s, `The Guilds open a trading house in ${cname(a.cid)}.`);
      await fx(s, { k: 'build', f: 'guilds', cid: a.cid });
      addVP(s, 'guilds', GUILDS.houseVP[k], 'trading house');
    } else {
      g.coin--;
      if (a.type === 'move') await moveWarriors(s, 'guilds', a.from, a.to, a.n);
      else if (a.type === 'battle') await battle(s, 'guilds', a.def, a.cid);
      else if (a.type === 'recruit') { const k = Math.min(2, supplyOf(s, 'guilds')); C(s, a.cid).w.guilds = (C(s, a.cid).w.guilds || 0) + k; log(s, `The Guilds hire ${k} sellsword${k > 1 ? 's' : ''} in ${cname(a.cid)}.`); await fx(s, { k: 'recruit', f: 'guilds', cids: [a.cid] }); }
      else if (a.type === 'draw') { draw(s, 'guilds', 1); log(s, 'The Guilds buy a card.'); }
    }
    await step(s);
  }
  s.ts.phase = 'Evening'; await fx(s, { k: 'phase', f: s.players[s.cur].f, ph: 'Evening' });
  const pr = await ask(s, 'guilds', { type: 'guildsPrice', text: 'Set the price of a card from your open hand (soldiers the buyer pays).', options: [1, 2, 3, 4].map((n) => ({ id: n, label: `${n} soldier${n > 1 ? 's' : ''}` })) });
  g.prices.card = +pr || 2;
  draw(s, 'guilds', 1 + Math.floor(houses(s) / 3));
  await discardDown(s, 'guilds');
}

// When a trading house is lost, so is coin: one for each house of that type still standing, at least one.
export async function houseLost(s, cid, b, by) {
  if (b.f !== 'guilds' || b.t !== 'trade' || !by || by === 'guilds') return;
  const g = P(s, 'guilds').gu; const n = Math.min(g.coin, Math.max(1, houses(s, b.suit)));
  if (n) { g.coin -= n; log(s, `The Guilds lose ${n} coin with the trading house in ${cname(cid)}.`); }
}

// ---------------- AI ----------------
export const ai = {
  answer(s, prompt) {
    if (prompt.type === 'guildsPrice') { const buyers = s.players.filter((o) => o.f !== 'guilds' && o.f !== 'vagabond' && supplyOf(s, o.f) > 3).length; return buyers >= 3 ? 3 : 2; }
    return genericAnswer(s, 'guilds', prompt);
  },
  pickAction(s, actions, ctx) {
    const p = P(s, 'guilds'); const g = p.gu;
    const keep = houses(s) ? Math.min((s.opts && s.opts.guildKeep) ?? 8, minor(s, 'guilds').vivaldi !== undefined ? 2 * divCap(s) : 99) : 0; // trimmed: no point keeping more than the cap pays // coin left at Dawn pays dividends (1 VP per 2, up to 5): keep 8 for 4 VP a Dawn (keeping 4 won 5% of bot games, 8 won 12%)
    const sc = (a) => {
      if (a.type === 'house') return 4 + GUILDS.houseVP[houses(s, suitOf(a.cid))] - (warriors(s, a.cid, 'guilds') < 2 ? 0.5 : 0);
      if (a.type === 'craft') return commonScore(s, 'guilds', a) + 0.4;
      if (g.coin - 1 < keep && !actions.some((x) => x.type === 'house')) return -1;
      if (a.type === 'recruit') return countOnMap(s, 'guilds', 'warrior') < 8 ? 1.4 : 0.6;
      if (a.type === 'draw') return p.hand.length < 2 ? 1.1 : 0.2;
      if (a.type === 'move') return scoreMove(s, 'guilds', a) + (byWater(s, a.to) && !C(s, a.to).b.some((b) => b && b.f === 'guilds') ? 0.5 : 0);
      return commonScore(s, 'guilds', a);
    };
    void ctx;
    return bestOf(actions, sc, 0.45);
  },
};
