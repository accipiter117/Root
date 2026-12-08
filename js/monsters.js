// Monsters (Witcher ruleset). Soldiers who fall in battles between armies sometimes leave a
// monster behind, and unexplored ruins breed them from round 3. A monster strikes every faction
// with soldiers in its settlement at the start of that faction's turn, and anyone can fight it
// for VP. State: s.monsters = { [cid]: { t, hp } }, at most one per settlement.
// Options: opts.monsters (false turns them off), monsterChance (0.35 per fallen soldier),
// ruinSpawn (0.2 per ruin per round), monsterFrom (round 3), monsterMax (10 on the map), monsterPack (3 in one
// settlement), monsterRare (0.2),
// monsterSpread (false stops soldiers killed by monsters drawing new ones next door).

import { proposed } from './proposals.js';
import { hasUp } from './treasury.js';
import { settleMonsterContract } from './deals.js';
import { noteMonsterSlain } from './quests.js';
import { THEME } from './theme.js';
import { ADJ } from './data.js';
import { SEA_PATHS } from '../campaign/map-data.js';
import { log, cname, fname, rand, rint, addVP, applyHits, fx, step, warriors, vbAt, undamaged, fell, chron, usePawnAt, C } from './engine.js';

export const MONSTERS = {
  nekker: { plural: 'Nekkers', name: 'Nekker', rare: false },
  ghoul: { plural: 'Ghouls', name: 'Ghoul', rare: false },
  drowner: { plural: 'Drowners', name: 'Drowner', rare: false },
  hag: { plural: 'Water hags', name: 'Water hag', rare: true, solitary: true },
  fleder: { plural: 'Fleders', name: 'Fleder', rare: true, solitary: true },
  // Lair monsters (lairs.js): they live in the wilds and at sea and only the Witcher hunts them.
  griffin: { plural: 'Griffins', name: 'Griffin', rare: true, lair: true, solitary: true, hp: 3, power: 2, vp: 3 },
  harpy: { plural: 'Harpies', name: 'Harpy', rare: false, lair: true, hp: 1, power: 1, vp: 1 },
  wyvern: { plural: 'Wyverns', name: 'Wyvern', rare: true, lair: true, hp: 2, power: 2, vp: 2 }, // only in games from before harpies took the mountains
  siren: { plural: 'Sirens', name: 'Siren', rare: false, lair: true, hp: 2, power: 1, vp: 2 },
  // The sea serpent also surfaces in ports (newBeasts): armies need 3 hits to kill it, the Witcher 2.
  serpent: { plural: 'Sea serpents', name: 'Sea serpent', rare: true, lair: true, solitary: true, hp: 3, power: 2, vp: 4, witcherHits: 1 },
  // The Wild Hunt (campaign winters, hunt.js): its Red Riders, and Eredin himself.
  rider: { plural: 'Red Riders', name: 'Red Rider', rare: false, hunt: true, vp: 1 },
  eredin: { plural: 'Eredins', name: 'Eredin', rare: true, hunt: true, hp: 3, power: 3, vp: 4 },
};
// Settlements on the Pontar or in the Velen bogs, where drowners and water hags turn up:
// Crow's Perch, Daevon, Novigrad, Oxenfurt, La Valette.
// The newer monster rules (Dec 2026) come with lairs, so games from before them play on unchanged.
const newBeasts = (s) => s.opts && s.opts.lairs === true;
// Campaign ports: settlements at either end of a sea lane, where a sea serpent can surface.
export const isPort = (cid) => THEME.map === 'continent' && SEA_PATHS.some(([a, b]) => a === cid || b === cid);
const isWater = (cid) => (THEME.start?.water || [3, 7, 8, 9, 10]).includes(cid); // settlements by a river, lake or the sea

// Seasons (Witcher ruleset): spring, summer, autumn, winter, each lasting opts.seasonLen rounds
// (2), starting in spring. Monsters come twice as often in autumn and winter.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export function seasonOf(s) {
  if (s.opts?.ruleset !== 'witcher' || s.opts.seasons === false) return null;
  const len = s.opts.seasonLen ?? 2;
  return SEASONS[Math.floor((Math.max(1, s.round) - 1) / len) % 4];
}
const seasonK = (s) => (['autumn', 'winter'].includes(seasonOf(s)) ? (s.opts.monsterSeasonK ?? 2) : 1);
/** Once a round, before anything else: turn the season if it's time. */
export async function seasonRoundStart(s) {
  const now = seasonOf(s);
  if (!now || s.season === now) return;
  const first = !s.season;
  s.season = now;
  if (!first) s.fallen = []; // the dead are cleared away (or picked clean) when the season turns
  if (!first) { log(s, `${now[0].toUpperCase() + now.slice(1)} comes to the North.`); await fx(s, { k: 'season', season: now }); }
}

export const monstersOn = (s) => s.opts?.ruleset === 'witcher' && s.opts.monsters !== false;
export const monsterAt = (s, cid) => (s.monsters && s.monsters[cid]) || null;
// A settlement holds a pack of one kind: m.n monsters (1 if unset), the front one with m.hp hits left.
export const monsterN = (m) => m.n ?? 1; // (?? not ||: a pack down to 0 is gone)
export const monsterHP = (m) => MONSTERS[m.t].hp ?? (MONSTERS[m.t].rare ? 2 : 1); // hits to kill one
export const monsterPower = (m) => (MONSTERS[m.t].power ?? (MONSTERS[m.t].rare ? 2 : 1)) * monsterN(m) + (m.fury || 0); // hits the whole pack deals (a solitary one grows fiercer instead of breeding)
/** Coin for a witcher's kill with no contract (campaign treasury only). */
export function witcherCoin(s, n) { const p = s.players.find((x) => x.f === 'vagabond'); if (!p || s.opts.treasury === false || s.opts.map !== 'continent') return; (p.tr ||= { c: 0, ups: [], levy: 0 }).c += n; log(s, `The Witcher is paid ${n} coin by grateful folk.`); }
export const monsterVP = (m) => MONSTERS[m.t].vp ?? (MONSTERS[m.t].rare ? 2 : 1); // per monster slain
export const monsterName = (m) => (monsterN(m) > 1 ? `${monsterN(m)} ${MONSTERS[m.t].plural}` : MONSTERS[m.t].name);
export const monsterCount = (s) => Object.values(s.monsters || {}).reduce((t, m) => t + monsterN(m), 0);
// The Witcher knows how to fight them: every monster hit on him is one fewer.
const shield = (f) => (f === 'vagabond' ? 1 : 0);

function spawn(s, cid, why) {
  if (!monstersOn(s)) return null;
  if (monsterCount(s) >= (s.opts.monsterMax ?? 10)) return null;
  const here = monsterAt(s, cid);
  if (here && MONSTERS[here.t].hunt) return null; // the Hunt's riders keep their own company
  if (here && newBeasts(s) && MONSTERS[here.t].solitary) { // a hag, fleder, griffin or serpent never shares: it grows fiercer instead
    if ((here.fury || 0) >= 2) return null;
    here.fury = (here.fury || 0) + 1;
    s.monsterSpawns = (s.monsterSpawns || 0) + 1;
    log(s, `The ${MONSTERS[here.t].name.toLowerCase()} in ${cname(cid)} grows fiercer: it now deals ${monsterPower(here)} hits.`);
    return here;
  }
  if (here) { // another joins the pack, up to monsterPack (3) in one settlement
    if (monsterN(here) >= (s.opts.monsterPack ?? 3)) return null;
    here.n = monsterN(here) + 1;
    s.monsterSpawns = (s.monsterSpawns || 0) + 1;
    log(s, `Another ${MONSTERS[here.t].name.toLowerCase()} joins the pack in ${cname(cid)}: ${monsterName(here).toLowerCase()} now.`);
    return here;
  }
  const water = isWater(cid);
  let t;
  if (rand(s) < (s.opts.monsterRare ?? 0.2)) t = water ? (newBeasts(s) && isPort(cid) && rand(s) < 0.5 ? 'serpent' : 'hag') : 'fleder';
  else t = water ? 'drowner' : why === 'battle' ? 'ghoul' : 'nekker';
  const m = { t, hp: monsterHP({ t }), n: 1 };
  (s.monsters ||= {})[cid] = m;
  s.monsterSpawns = (s.monsterSpawns || 0) + 1;
  log(s, why === 'battle' ? `Drawn by the dead, a ${monsterName(m).toLowerCase()} comes to ${cname(cid)}.` : why === 'spread' ? `Drawn by the monster's kills, a ${monsterName(m).toLowerCase()} comes to ${cname(cid)}.` : `A ${monsterName(m).toLowerCase()} crawls out of the ruins in ${cname(cid)}.`);
  return m;
}

/** After a battle between two armies: each fallen soldier may leave a monster behind. */
export async function spawnFromBattle(s, cid, fallen) {
  if (!monstersOn(s) || fallen <= 0) return;
  const ch = Math.min(0.9, (s.opts.monsterChance ?? 0.35) * seasonK(s));
  for (let i = 0; i < fallen; i++) {
    if (rand(s) < ch) { if (spawn(s, cid, 'battle')) await fx(s, { k: 'monster', cid }); return; }
  }
}

/** Soldiers killed by a monster may draw another (same chance as a battle death): it joins the pack
 *  there, or, if that pack is full, settles in a neighbouring settlement. */
async function spawnFromMonsterKills(s, cid, fallen) {
  if (!monstersOn(s) || fallen <= 0 || s.opts.monsterSpread === false) return;
  if (s.monsters && s.monsters[cid] && MONSTERS[s.monsters[cid].t].hunt) return; // the Hunt's dead don't draw monsters
  const ch = Math.min(0.9, (s.opts.monsterChance ?? 0.35) * seasonK(s));
  for (let i = 0; i < fallen; i++) {
    if (rand(s) >= ch) continue;
    const m = monsterAt(s, cid);
    let to = cid;
    if (m && monsterN(m) >= (s.opts.monsterPack ?? 3)) { const free = ADJ[cid].filter((n) => !monsterAt(s, n)); if (!free.length) return; to = free[Math.floor(rand(s) * free.length)]; }
    if (spawn(s, to, 'spread')) { s.monsterSpreads = (s.monsterSpreads || 0) + 1; await fx(s, { k: 'monster', cid: to }); }
    return;
  }
}

/** Once a round, from round 3: each unexplored ruin may breed a monster. */
export async function monstersRoundStart(s) {
  if (!monstersOn(s) || s.cur !== s.first || s.monsterRound === s.round) return;
  s.monsterRound = s.round;
  for (const [k, m] of Object.entries(s.monsters || {})) if (monsterN(m) <= 0) delete s.monsters[k]; // packs emptied before the ?? fix (old saves)
  // Packs are three at most (Matthew, 7 Dec 2026): bigger ones in older saves, and lair packs, shrink to three.
  const cap = s.opts.monsterPack ?? 3;
  for (const m of Object.values(s.monsters || {})) if (m.n > cap) m.n = cap;
  for (const l of s.lairs || []) if (l.n > cap) l.n = cap;
  if (s.round < (s.opts.monsterFrom ?? 3)) return;
  const ch = Math.min(0.9, (s.opts.ruinSpawn ?? 0.2) * seasonK(s));
  for (const c of s.board) {
    if (!c.b.some((b) => b && b.t === 'ruin')) continue;
    if (rand(s) < ch && spawn(s, c.id, 'ruin')) await fx(s, { k: 'monster', cid: c.id });
  }
}

/** At the start of a faction's turn, every monster where it has soldiers (or the Witcher) strikes. */
export async function monstersTurnStart(s, f) {
  if (!monstersOn(s) || !s.monsters || f === 'wildhunt') return; // monsters and the Wild Hunt ignore each other
  for (const [k, m] of Object.entries(s.monsters)) {
    const cid = +k;
    const here = f === 'vagabond' ? vbAt(s, cid) : warriors(s, cid, f) > 0;
    if (!here) continue;
    if (f === 'vagabond') usePawnAt(s, cid);
    let n = monsterPower(m) - shield(f);
    if (f !== 'vagabond') n = Math.min(n, warriors(s, cid, f)); // monsters kill soldiers, not buildings
    if (f === 'vagabond') n = Math.min(n, undamaged(s).length);
    await fx(s, { k: 'monsterStrike', cid, f });
    if (n <= 0) { log(s, `The ${monsterName(m).toLowerCase()} in ${cname(cid)} lunge${monsterN(m) > 1 ? '' : 's'} at ${fname(f)}, who fend ${monsterN(m) > 1 ? 'them' : 'it'} off.`); continue; }
    log(s, `The ${monsterName(m).toLowerCase()} in ${cname(cid)} attack${monsterN(m) > 1 ? '' : 's'} ${fname(f)}.`);
    const before = f === 'vagabond' ? 0 : warriors(s, cid, f);
    await applyHits(s, f, cid, n, null);
    // Every soldier a monster kills costs its army 1 VP (test option monsterLoss: 0 to turn it off).
    const lost = f === 'vagabond' ? 0 : before - warriors(s, cid, f);
    const per = s.opts?.monsterLoss ?? 1;
    if (lost > 0 && per) addVP(s, f, -lost * per, `lost ${lost} soldier${lost > 1 ? 's' : ''} to a monster`);
    // The Witcher answers (test option witcherLoss: 0 to turn it off) for every soldier the realm loses to monsters.
    const wl = s.opts?.witcherLoss ?? (proposed(s, 'witcherNoLoss') ? 0 : s.opts?.map === 'continent' ? 0.5 : 1); // monsters only exist in the Witcher ruleset; the campaign's many armies halve it
    if (lost > 0 && wl && !MONSTERS[m.t].hunt && s.players.some((x) => x.f === 'vagabond' && !x.coalition)) { s.wlCarry = (s.wlCarry || 0) + lost * wl; const k = Math.floor(s.wlCarry); s.wlCarry -= k; if (k) addVP(s, 'vagabond', -k, `lost ${k} VP: the realm suffers monsters`); }
    await spawnFromMonsterKills(s, cid, lost);
    await step(s);
  }
}

// hunt.js fills this in (monsters.js can't import it: hunt.js imports monsters.js).
export const huntHook = { eredinFalls: async () => {}, ciri: async () => {} }; // ciri: set by vagabond.js

/** A faction attacks the monster in a settlement, through its normal battle action. */
export async function fightMonster(s, att, cid) {
  const m = monsterAt(s, cid);
  if (!m) return;
  const name = monsterName(m).toLowerCase();
  log(s, `${fname(att)} attack the ${name} in ${cname(cid)}.`);
  const d1 = rint(s, 4); const d2 = rint(s, 4);
  const hi = Math.max(d1, d2); const lo = Math.min(d1, d2);
  const str = att === 'vagabond' ? undamaged(s, 'sword').length : warriors(s, cid, att);
  const aHits = Math.min(hi, str) + (hasUp(s, att, 'mon1') ? 1 : 0) + (att === 'vagabond' && hi > 0 ? (MONSTERS[m.t].witcherHits || 0) + (s.opts.trio ? 1 : 0) : 0); // three witchers: +1 against monsters and the Hunt. Mutagens (treasury.js); the Witcher knows how to kill a sea serpent
  const power = monsterPower(m);
  let mHits = Math.min(lo, power);
  const blocked = Math.min(mHits, shield(att));
  mHits -= blocked;
  if (att !== 'vagabond') mHits = Math.min(mHits, warriors(s, cid, att));
  await fx(s, { k: 'battle', cid, att, def: 'monster', mt: m.t, hi, lo, attHigh: true, aHits, dHits: mHits, aDie: hi, dDie: lo, aRolled: aHits, dRolled: mHits, aExtra: 0 });
  log(s, `Rolled ${hi} and ${lo}: ${fname(att)} ${aHits} hit${aHits === 1 ? '' : 's'}, the ${name} ${mHits}${blocked ? ' (the Witcher dodges one)' : ''}.`);
  let left = aHits; let slain = 0;
  while (left > 0 && monsterN(m) > 0) { const take = Math.min(left, m.hp); m.hp -= take; left -= take; if (m.hp <= 0) { slain++; m.n = monsterN(m) - 1; m.hp = monsterHP(m); } }
  if (slain) {
    s.monsterKills = (s.monsterKills || 0) + slain; noteMonsterSlain(s, att, slain); fell(s, cid, 'monster', slain, m.t); chron(s, 'slay', { f: att, t: m.t, n: slain, cid });
    const gone = monsterN(m) <= 0;
    if (gone) delete s.monsters[cid];
    log(s, slain > 1 ? `${slain} ${MONSTERS[m.t].plural.toLowerCase()} in ${cname(cid)} are slain.` : `A ${MONSTERS[m.t].name.toLowerCase()} in ${cname(cid)} is slain.`);
    await fx(s, { k: 'monsterDie', cid, t: m.t });
    if (s.opts.contractOnly && !MONSTERS[m.t].hunt) {
      // New campaigns (Dec 2026): a monster scores only for a witcher under contract; without one he takes coin.
      if (!settleMonsterContract(s, cid, att, monsterVP(m) * slain) && att === 'vagabond') witcherCoin(s, slain);
    } else {
      addVP(s, att, (monsterVP(m) + (MONSTERS[m.t].hunt && att === 'vagabond' && m.t === 'rider' ? 1 : 0)) * slain, MONSTERS[m.t].hunt ? 'the Wild Hunt' : 'monster slain'); // the Witcher takes 2 for a Red Rider
      settleMonsterContract(s, cid, att);
    }
    if (m.t === 'eredin' && gone) await huntHook.eredinFalls(s);
  } else if (aHits) log(s, `The ${name} ${monsterN(m) > 1 ? 'are' : 'is'} wounded.`);
  if (mHits > 0) { const before = att === 'vagabond' ? 0 : warriors(s, cid, att); await applyHits(s, att, cid, mHits, null); if (att !== 'vagabond') await spawnFromMonsterKills(s, cid, before - warriors(s, cid, att)); }
  await step(s);
}

/** A battle option against the monster in a settlement, if there is one, for an action list. */
export function monsterTarget(s, cid) {
  if (!monstersOn(s)) return null;
  const m = monsterAt(s, cid);
  return m ? { def: 'monster', label: `Attack the ${monsterName(m).toLowerCase()}` } : null;
}

/** Bot value of attacking the monster (same scale as battleValue in aiutil.js). */
export function monsterBattleValue(s, att, cid) {
  const m = monsterAt(s, cid);
  if (!m) return -99;
  const a = att === 'vagabond' ? undamaged(s, 'sword').length : warriors(s, cid, att);
  if (a === 0) return -99;
  // Chance the higher of two d4s (0 to 3) is enough: at least 1 is 15/16, at least 2 is 12/16.
  const pKill = m.hp <= 1 ? 15 / 16 : a >= 2 ? 12 / 16 : 0;
  const wound = m.hp > 1 && a < 2 ? 0.8 : 0;
  const power = monsterPower(m);
  const loss = Math.max(0, Math.min(0.875, power) - shield(att)) * (att === 'vagabond' ? 1.2 : 1);
  const relief = att === 'vagabond' ? 0 : power * 0.7; // it stops eating your soldiers
  // New campaigns: a kill scores nothing outside a witcher's contract. What it's worth to an army is
  // its soldiers, and the buildings they guard: a pack that will strike down the last defenders leaves
  // those buildings open to anyone who walks in.
  const vp = s.opts.contractOnly && att !== 'vagabond' ? 0 : monsterVP(m);
  let guard = 0;
  if (s.opts.contractOnly && att !== 'vagabond') {
    const mine = C(s, cid).b.filter((b) => b && b.f === att).length + C(s, cid).tok.filter((t) => t && t.f === att).length;
    if (mine) guard = (a <= power ? 1.6 : 0.6) + mine * 0.3;
  }
  return pKill * (vp * 2.2 + relief + guard) + wound - loss;
}

