// The treasury (campaign only): each faction earns its own coin every Dawn and spends it during the Day
// on reinforcements, a fort, or one of three upgrades of its own. Victory points still decide the game.
//   Income at Dawn: 2, plus 1 for every two regions you rule (up to 3 more). The Witcher earns 3, the Guilds'
//   coin is their own crowns (so it also pays their dividends). A hoard holds at most 15.
//   Reinforce (3): two soldiers from your supply where you rule or have a building or fort. The Witcher
//   pays a blacksmith instead: repair and refresh two items.
//   Fort (5): a fort token in a region you rule, at most 3 on the map. Your soldiers defending there deal
//   one hit more. A fort is a token: it falls like any other when its defenders are gone.
//   Upgrades (6, then 9, then 12): three per faction, each bought once (UPGRADES below).
// State: p.tr = { c: coin, ups: [keys], levy } (the Guilds keep their coin in p.gu.coin).
// opts.treasury: false turns it off; bots choose in treasuryPick().
import { P, C, log, fname, cname, warriors, supplyOf, ruler, draw, hasPieces, addVP, countOnMap, pawns } from './engine.js';
import { THEME } from './theme.js';
import { divCap } from './guilds.js';

// On in every campaign, and in Northern Realms games started from Dec 2026 (opts.treasury: true, set for
// new games so older saves play as before), with smaller numbers to suit the 20-settlement map.
export const treasuryOn = (s) => !!(s.opts && (s.opts.map === 'continent' ? s.opts.treasury !== false : s.opts.ruleset === 'witcher' && s.opts.treasury === true));
export const T_CAMPAIGN = { income: 2, perRegion: 0.5, regionCap: 3, witcher: 3, cap: 15, reinforce: 3, reinforceN: 2, fort: 5, forts: 3, ups: [6, 9, 12] };
export const T_REALMS = { income: 1, perRegion: 0.5, regionCap: 2, witcher: 2, cap: 10, reinforce: 3, reinforceN: 2, fort: 4, forts: 2, ups: [5, 8, 11] };
/** The treasury's numbers for this game's map (or, with no game, for a map name). */
export const TT = (s) => ((s && s.opts ? s.opts.map : s) === 'continent' ? T_CAMPAIGN : T_REALMS);
export const T = T_CAMPAIGN; // (kept for old imports)

// Coin by faction, from the Witcher's world: Nilfgaard's florens, Redania's and Novigrad's crowns,
// Aedirnian marks for the Scoia'tael of Dol Blathanna, Temerian orens for the Witcher in Velen, the
// Church's tithes, Mahakam's gold and Skellige's hack silver.
export const COIN = { marquise: 'florens', eyrie: 'crowns', alliance: 'marks', vagabond: 'orens', guilds: 'crowns', church: 'tithes', mahakam: 'gold', skellige: 'silver' };
export const FORT = { marquise: 'Stronghold', eyrie: 'Bastion', alliance: 'Hideout', guilds: 'Strongroom', church: 'Chapterhouse', mahakam: 'Bulwark', skellige: 'Hillfort' };
export const LEVY = { marquise: 'Levy', eyrie: 'Muster', alliance: 'Volunteers', guilds: 'Sellswords', church: 'Zealots', mahakam: 'Call the clans', skellige: 'Raise a crew', vagabond: 'Blacksmith' };

// Each upgrade: [key, name, effect, text]. Effects: atk1 (one hit more in your first battle each turn),
// defB (defenders in a region with your building deal one more), defTok (defenders where you have a
// building or token), draw1 (a card more each Dawn), inc2 (2 coin more each Dawn), mon1 (one hit more
// against monsters), sail (cross the sea free), river (rivers are roads), levy (10 more soldiers, 3 now),
// action (one more Day action), coupFree (a Coup costs no points), divCap (dividends up to 2 more),
// roach (a second free ride), atkAll (one hit more in every battle you start), campVP, mines and trib1
// (points at Dawn: per camp, per two shafts ruled, per two regions held alone), rite1 (rites score 1 more).
export const UPGRADES = {
  marquise: [['impera', 'The Impera Brigade', 'atk1', 'Your first battle each turn: you deal one hit more.'], ['conscription', 'Conscription', 'levy', 'Ten more soldiers in your supply, three of them at the Palace at once.'], ['post', 'The Imperial Post', 'draw1', 'Draw a card more every Dawn.']],
  eyrie: [['spies', "Dijkstra's Spies", 'draw1', 'Draw a card more every Dawn.'], ['guard', 'The Crown Guard', 'defB', 'Your soldiers defending a region with your outpost deal one hit more.'], ['treasury', 'The Royal Treasury', 'coupFree', 'A Political Coup costs you no points.']],
  alliance: [['francesca', "Francesca's Gold", 'campVP', 'Every Dawn, 1 VP for each of your camps on the map.'], ['bows', 'Elven Bows', 'defTok', 'Your soldiers defending a region with your camp or insurgency deal one hit more.'], ['blood', 'Aen Seidhe Blood', 'draw1', 'Draw a card more every Dawn.']],
  vagabond: [['signs', 'Witcher Signs', 'atkAll', 'Every battle you start: you deal one hit more.'], ['mutagens', 'Mutagens', 'mon1', 'You deal one hit more to monsters.'], ['roach', "Roach's Stamina", 'roach', 'A second free ride on Roach every turn.']],
  guilds: [['vivaldi', 'The Vivaldi Bank', 'divCap', 'Dividends pay up to 1 VP more.'], ['fleet', 'The Merchant Fleet', 'sail', 'Your soldiers cross the sea free.'], ['company', 'The Free Company', 'atk1', 'Your first battle each turn: you deal one hit more.']],
  church: [['relics', 'Holy Relics', 'rite1', 'Every rite you hold scores 1 VP more.'], ['hunters', 'Witch Hunters', 'atk1', 'Your first battle each turn: you deal one hit more.'], ['sermons', 'Sermons', 'draw1', 'Draw a card more every Dawn.']],
  mahakam: [['veins', 'Deep Veins', 'mines', 'Every Dawn, 1 dwarf into the Deep Halls for every two shafts in regions you rule.'], ['steel', 'Mahakam Steel', 'defB', 'Your soldiers defending a region with your building deal one hit more.'], ['council', "Brouver Hoog's Council", 'draw1', 'Draw a card more every Dawn.']],
  skellige: [['sagas', "The Skalds' Sagas", 'trib1', 'Every Dawn, 1 VP for every two regions you hold alone.'], ['berserkers', 'Berserkers', 'atkAll', 'Every battle you start: you deal one hit more.'], ['upriver', 'Longships Upriver', 'river', 'Your soldiers use the rivers as roads.']],
};

const TR = (s, f) => { const p = P(s, f); return p ? (p.tr ||= { c: 0, ups: [], levy: 0 }) : null; };
export function coins(s, f) { const p = P(s, f); if (!p) return 0; return f === 'guilds' && p.gu ? p.gu.coin : TR(s, f).c; }
/** Coin changing hands (diplomacy.js). */
export function moveCoins(s, from, to, n) { n = Math.min(n, coins(s, from)); if (n <= 0) return; setCoins(s, from, coins(s, from) - n); setCoins(s, to, coins(s, to) + n); }
function setCoins(s, f, n) { const p = P(s, f); if (f === 'guilds' && p.gu) p.gu.coin = n; else TR(s, f).c = n; }
export const coinWord = (f, n) => `${n} ${COIN[f] || 'coin'}`;
/** Has faction f bought an upgrade with effect `eff`? */
export function hasUp(s, f, eff) {
  if (!treasuryOn(s)) return false; const p = P(s, f); if (!p || !p.tr) return false;
  return p.tr.ups.some((k) => (UPGRADES[f] || []).some((u) => u[0] === k && u[2] === eff));
}
export const levyOf = (s, f) => { const p = P(s, f); return (p && p.tr && p.tr.levy) || 0; };
export const fortsOf = (s, f) => s.board.reduce((t, c) => t + c.tok.filter((k) => k.t === 'fort' && k.f === f).length, 0);
export const fortAtFor = (s, cid, f) => C(s, cid).tok.some((k) => k.t === 'fort' && k.f === f);
const rules = (s, cid, f) => ruler(s, cid) === f;
const regionsRuled = (s, f) => s.board.filter((c) => rules(s, c.id, f)).length;
export function incomeOf(s, f) {
  if (f === 'vagabond') return TT(s).witcher + (hasUp(s, f, 'inc2') ? 2 : 0);
  return TT(s).income + Math.min(TT(s).regionCap, Math.floor(regionsRuled(s, f) * TT(s).perRegion)) + (hasUp(s, f, 'inc2') ? 2 : 0);
}

/** Dawn: income, and the extra card of a draw1 upgrade. */
export function treasuryTurnStart(s, f) {
  if (!treasuryOn(s) || !P(s, f) || f === 'wildhunt') return;
  const n = incomeOf(s, f); const have = coins(s, f);
  setCoins(s, f, f === 'guilds' ? have + n : Math.min(TT(s).cap, have + n));
  if (hasUp(s, f, 'draw1')) draw(s, f, 1);
  // Upgrades that pay points at Dawn.
  if (hasUp(s, f, 'campVP')) { const n = s.board.reduce((t, c) => t + c.b.filter((b) => b && b.f === f && b.t === 'base').length, 0); if (n) addVP(s, f, n, "Francesca's gold"); }
  if (hasUp(s, f, 'mines')) {
    const n = Math.floor(s.board.filter((c) => c.tok.some((t) => t.f === f && t.t === 'shaft') && rules(s, c.id, f)).length / 2);
    // Lean Mahakam (opts.mahakamLean): the veins muster dwarves in the Deep Halls instead of scoring.
    if (n && s.opts && s.opts.mahakamLean) { const k = Math.min(n, supplyOf(s, f)); if (k > 0 && P(s, f).ma) { P(s, f).ma.halls += k; log(s, `The deep veins: ${k} dwarf${k > 1 ? 's' : ''} muster in the Deep Halls.`); } }
    else if (n) addVP(s, f, n, 'the deep veins');
  }
  // Lean Mahakam: the Banker pays 1 gold for every trading hall.
  if (f === 'mahakam' && s.opts && s.opts.mahakamLean && P(s, f).ma && (P(s, f).ma.elders || []).includes('banker')) { const k = countOnMap(s, f, 'market'); if (k) setCoins(s, f, Math.min(TT(s).cap, coins(s, f) + k)); }
  if (hasUp(s, f, 'trib1')) { const n = s.board.filter((c) => rules(s, c.id, f) && !s.players.some((o) => o.f !== f && hasPieces(s, c.id, o.f))).length; if (n >= 2) addVP(s, f, Math.floor(n / 2), "the skalds' sagas"); }
}

/** The extra hits a battle's sides get from forts and upgrades. Marks a first-battle bonus as used. */
export function battleBonus(s, att, def, cid, dry = false) {
  if (!treasuryOn(s)) return { a: 0, d: 0, why: [] };
  const c = C(s, cid); let a = 0; let d = 0; const why = [];
  // Bonuses only count for a side with soldiers in the fight (Matthew, 15 Dec 2026); the witchers fight with swords.
  const here = att === 'vagabond' || warriors(s, cid, att) > 0;
  if (here && hasUp(s, att, 'atkAll')) { a++; why.push(upName(att, 'atkAll')); }
  else if (here && hasUp(s, att, 'atk1') && !(s.ts && s.ts.atk1)) { a++; why.push(upName(att, 'atk1')); if (!dry && s.ts) s.ts.atk1 = true; }
  if (def !== 'vagabond' && warriors(s, cid, def) > 0) {
    if (fortAtFor(s, cid, def)) { d++; why.push(`the ${FORT[def] || 'fort'}`); }
    if (hasUp(s, def, 'defB') && c.b.some((b) => b && b.f === def)) { d++; why.push(upName(def, 'defB')); }
    else if (hasUp(s, def, 'defTok') && (c.b.some((b) => b && b.f === def) || c.tok.some((t) => t.f === def && t.t !== 'fort'))) { d++; why.push(upName(def, 'defTok')); }
  }
  return { a, d, why };
}
const upName = (f, eff) => ((UPGRADES[f] || []).find((u) => u[2] === eff) || [])[1];

// ---------- Actions ----------
const root = (f) => ({ v: 'Treasury', label: `Treasury (${COIN[f] || 'coin'})` });
const canBase = (s, f, cid) => rules(s, cid, f) || C(s, cid).b.some((b) => b && b.f === f) || fortAtFor(s, cid, f);
export function treasuryActions(s, f) {
  if (!treasuryOn(s)) return [];
  const p = P(s, f); if (!p) return [];
  const have = coins(s, f); const done = (s.ts.tr ||= {}); const acts = []; const cw = COIN[f];
  // Upgrades, one a turn.
  const owned = TR(s, f).ups; const cost = TT(s).ups[owned.length];
  if (!done.up && cost !== undefined && have >= cost) for (const [k, name, , text] of UPGRADES[f] || []) if (!owned.includes(k)) acts.push({ type: 'trUp', up: k, cost, path: [root(f), { v: 'up', label: 'Buy an upgrade' }, { v: k, label: `${name} (${cost} ${cw}): ${text}` }] });
  if (f === 'vagabond') {
    const worn = p.vb.items.filter((i) => i.d || i.x).length;
    if (!done.re && have >= TT(s).reinforce && worn) acts.push({ type: 'trRepair', cost: TT(s).reinforce, path: [root(f), { v: 'repair', label: `Blacksmith: repair and refresh two items (${TT(s).reinforce} ${cw})` }] });
    return acts;
  }
  if (!done.re && have >= TT(s).reinforce && supplyOf(s, f) > 0) for (const c of s.board) if (canBase(s, f, c.id)) acts.push({ type: 'trReinforce', cid: c.id, cost: TT(s).reinforce, path: [root(f), { v: 're', label: `${LEVY[f]}: ${TT(s).reinforceN} soldiers (${TT(s).reinforce} ${cw})` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
  if (!done.fort && have >= TT(s).fort && fortsOf(s, f) < TT(s).forts) for (const c of s.board) if (rules(s, c.id, f) && !fortAtFor(s, c.id, f)) acts.push({ type: 'trFort', cid: c.id, cost: TT(s).fort, path: [root(f), { v: 'fort', label: `Build a ${FORT[f]} (${TT(s).fort} ${cw})` }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
  return acts;
}

export async function applyTreasury(s, f, a) {
  if (!a.type || !a.type.startsWith('tr') || a.type === 'tax') return false;
  if (!['trUp', 'trReinforce', 'trFort', 'trRepair'].includes(a.type)) return false;
  const done = (s.ts.tr ||= {}); const p = P(s, f);
  setCoins(s, f, coins(s, f) - a.cost);
  if (a.type === 'trUp') {
    done.up = true; TR(s, f).ups.push(a.up); const u = UPGRADES[f].find((x) => x[0] === a.up);
    log(s, `${fname(f)} pay for ${u[1]} (${a.cost} ${COIN[f]}).`);
    if (u[2] === 'levy') { TR(s, f).levy += 10; const k = THEME.start && THEME.start.palace !== undefined ? THEME.start.palace : null; const at = k !== null && hasPieces(s, k, f) ? k : s.board.find((c) => c.b.some((b) => b && b.f === f))?.id; if (at !== undefined) { const n = Math.min(3, supplyOf(s, f)); C(s, at).w[f] = (C(s, at).w[f] || 0) + n; log(s, `${n} conscripts march into ${cname(at)}.`); } }
  } else if (a.type === 'trReinforce') {
    done.re = true; const n = Math.min(TT(s).reinforceN, supplyOf(s, f)); C(s, a.cid).w[f] = (C(s, a.cid).w[f] || 0) + n;
    log(s, `${fname(f)} pay ${a.cost} ${COIN[f]}: ${n} soldiers join them in ${cname(a.cid)}.`);
  } else if (a.type === 'trFort') {
    done.fort = true; C(s, a.cid).tok.push({ t: 'fort', f });
    log(s, `${fname(f)} build a ${FORT[f]} in ${cname(a.cid)} (${a.cost} ${COIN[f]}).`);
  } else if (a.type === 'trRepair') {
    done.re = true; const kit = pawns(s).flatMap((w) => w.items); let k = 2; for (const i of kit) if (k && i.d) { i.d = false; k--; } k = 2; for (const i of kit) if (k && i.x) { i.x = false; k--; } // three witchers: any of them
    log(s, `The Witcher pays a blacksmith ${a.cost} ${COIN[f]} to mend his gear.`);
  }
  return true;
}

// ---------- Bots ----------
// Upgrades first, in each faction's list order (the first is the one that suits its bot best); then a
// fort where its buildings are threatened, then soldiers where they're short. An emergency (enemies
// massing beside a building with one defender) comes before saving up.
export function treasuryPick(s, f, actions, threatNear) {
  const acts = actions.filter((a) => a.type && ['trUp', 'trReinforce', 'trFort', 'trRepair'].includes(a.type));
  if (!acts.length) return null;
  // The Guilds' coin also pays their dividends, so they only spend what's above 10 (5 VP a Dawn).
  const have = coins(s, f) - (f === 'guilds' ? (s.opts && s.opts.minorTrim ? 2 * divCap(s) : 10) : 0); const owned = TR(s, f).ups; const next = TT(s).ups[owned.length];
  if (have < 0 || (f === 'guilds' && acts.every((a) => a.cost > have))) return null;
  const up = acts.filter((a) => a.type === 'trUp');
  if (up.length && up[0].cost <= have) { const order = (UPGRADES[f] || []).map((u) => u[0]); return up.sort((x, y) => order.indexOf(x.up) - order.indexOf(y.up))[0]; }
  const spare = next === undefined ? have : have - next;
  const bld = (cid) => C(s, cid).b.filter((b) => b && b.f === f).length + C(s, cid).tok.filter((t) => t.f === f && t.t !== 'wood' && t.t !== 'fort').length;
  const danger = (cid) => threatNear(s, cid, f) - warriors(s, cid, f);
  const re = acts.filter((a) => a.type === 'trReinforce' && bld(a.cid) > 0).sort((x, y) => danger(y.cid) * (1 + bld(y.cid)) - danger(x.cid) * (1 + bld(x.cid)));
  if (re.length && danger(re[0].cid) >= 2 && warriors(s, re[0].cid, f) <= 1) return re[0];
  const fo = acts.filter((a) => a.type === 'trFort' && bld(a.cid) > 0).sort((x, y) => bld(y.cid) * 2 + threatNear(s, y.cid, f) - bld(x.cid) * 2 - threatNear(s, x.cid, f));
  if (fo.length && spare >= TT(s).fort && threatNear(s, fo[0].cid, f) >= 2) return fo[0];
  if (re.length && spare >= TT(s).reinforce && danger(re[0].cid) > 0) return re[0];
  const rp = acts.find((a) => a.type === 'trRepair');
  if (rp && (spare >= TT(s).reinforce || P(s, f).vb.items.filter((i) => i.d).length >= 2)) return rp;
  return null;
}
