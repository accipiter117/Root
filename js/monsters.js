// Monsters (Witcher ruleset). Soldiers who fall in battles between armies sometimes leave a
// monster behind, and unexplored ruins breed them from round 3. A monster strikes every faction
// with soldiers in its settlement at the start of that faction's turn, and anyone can fight it
// for VP. State: s.monsters = { [cid]: { t, hp } }, at most one per settlement.
// Options: opts.monsters (false turns them off), monsterChance (0.35 per fallen soldier),
// ruinSpawn (0.2 per ruin per round), monsterFrom (round 3), monsterMax (5), monsterRare (0.2),
// monsterSpread (false stops soldiers killed by monsters drawing new ones next door).

import { settleMonsterContract } from './deals.js';
import { ADJ } from './data.js';
import { log, cname, fname, rand, rint, addVP, applyHits, fx, step, warriors, vbAt, undamaged } from './engine.js';

export const MONSTERS = {
  nekker: { name: 'Nekker', rare: false },
  ghoul: { name: 'Ghoul', rare: false },
  drowner: { name: 'Drowner', rare: false },
  hag: { name: 'Water hag', rare: true },
  fleder: { name: 'Fleder', rare: true },
};
// Settlements on the Pontar or in the Velen bogs, where drowners and water hags turn up:
// Crow's Perch, Daevon, Novigrad, Oxenfurt, La Valette.
const WATER = new Set([3, 7, 8, 9, 10]);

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
  if (!first) { log(s, `${now[0].toUpperCase() + now.slice(1)} comes to the North.`); await fx(s, { k: 'season', season: now }); }
}

export const monstersOn = (s) => s.opts?.ruleset === 'witcher' && s.opts.monsters !== false;
export const monsterAt = (s, cid) => (s.monsters && s.monsters[cid]) || null;
export const monsterPower = (m) => (MONSTERS[m.t].rare ? 2 : 1);
export const monsterVP = (m) => (MONSTERS[m.t].rare ? 2 : 1);
export const monsterName = (m) => MONSTERS[m.t].name;
export const monsterCount = (s) => Object.keys(s.monsters || {}).length;
// The Witcher knows how to fight them: every monster hit on him is one fewer.
const shield = (f) => (f === 'vagabond' ? 1 : 0);

function spawn(s, cid, why) {
  if (!monstersOn(s) || monsterAt(s, cid)) return null;
  if (monsterCount(s) >= (s.opts.monsterMax ?? 5)) return null;
  const water = WATER.has(cid);
  let t;
  if (rand(s) < (s.opts.monsterRare ?? 0.2)) t = water ? 'hag' : 'fleder';
  else t = water ? 'drowner' : why === 'battle' ? 'ghoul' : 'nekker';
  const m = { t, hp: MONSTERS[t].rare ? 2 : 1 };
  (s.monsters ||= {})[cid] = m;
  s.monsterSpawns = (s.monsterSpawns || 0) + 1;
  log(s, why === 'battle' ? `Drawn by the dead, a ${monsterName(m).toLowerCase()} comes to ${cname(cid)}.` : why === 'spread' ? `Drawn by the monster's kills, a ${monsterName(m).toLowerCase()} comes to ${cname(cid)}.` : `A ${monsterName(m).toLowerCase()} crawls out of the ruins in ${cname(cid)}.`);
  return m;
}

/** After a battle between two armies: each fallen soldier may leave a monster behind. */
export async function spawnFromBattle(s, cid, fallen) {
  if (!monstersOn(s) || fallen <= 0 || monsterAt(s, cid)) return;
  const ch = Math.min(0.9, (s.opts.monsterChance ?? 0.35) * seasonK(s));
  for (let i = 0; i < fallen; i++) {
    if (rand(s) < ch) { if (spawn(s, cid, 'battle')) await fx(s, { k: 'monster', cid }); return; }
  }
}

/** Soldiers killed by a monster may draw another (same chance as a battle death). Its own settlement
 *  already has one, so the newcomer settles in a neighbouring settlement that has none. */
async function spawnFromMonsterKills(s, cid, fallen) {
  if (!monstersOn(s) || fallen <= 0 || s.opts.monsterSpread === false) return;
  const ch = Math.min(0.9, (s.opts.monsterChance ?? 0.35) * seasonK(s));
  for (let i = 0; i < fallen; i++) {
    if (rand(s) >= ch) continue;
    const free = ADJ[cid].filter((n) => !monsterAt(s, n));
    if (!free.length) return;
    const to = free[Math.floor(rand(s) * free.length)];
    if (spawn(s, to, 'spread')) { s.monsterSpreads = (s.monsterSpreads || 0) + 1; await fx(s, { k: 'monster', cid: to }); }
    return;
  }
}

/** Once a round, from round 3: each unexplored ruin may breed a monster. */
export async function monstersRoundStart(s) {
  if (!monstersOn(s) || s.cur !== s.first || s.monsterRound === s.round) return;
  s.monsterRound = s.round;
  if (s.round < (s.opts.monsterFrom ?? 3)) return;
  const ch = Math.min(0.9, (s.opts.ruinSpawn ?? 0.2) * seasonK(s));
  for (const c of s.board) {
    if (!c.b.some((b) => b && b.t === 'ruin') || monsterAt(s, c.id)) continue;
    if (rand(s) < ch && spawn(s, c.id, 'ruin')) await fx(s, { k: 'monster', cid: c.id });
  }
}

/** At the start of a faction's turn, every monster where it has soldiers (or the Witcher) strikes. */
export async function monstersTurnStart(s, f) {
  if (!monstersOn(s) || !s.monsters) return;
  for (const [k, m] of Object.entries(s.monsters)) {
    const cid = +k;
    const here = f === 'vagabond' ? vbAt(s, cid) : warriors(s, cid, f) > 0;
    if (!here) continue;
    let n = monsterPower(m) - shield(f);
    if (f !== 'vagabond') n = Math.min(n, warriors(s, cid, f)); // monsters kill soldiers, not buildings
    if (f === 'vagabond') n = Math.min(n, undamaged(s).length);
    await fx(s, { k: 'monsterStrike', cid, f });
    if (n <= 0) { log(s, `The ${monsterName(m).toLowerCase()} in ${cname(cid)} lunges at ${fname(f)}, who fend it off.`); continue; }
    log(s, `The ${monsterName(m).toLowerCase()} in ${cname(cid)} attacks ${fname(f)}.`);
    const before = f === 'vagabond' ? 0 : warriors(s, cid, f);
    await applyHits(s, f, cid, n, null);
    // Every soldier a monster kills costs its army 1 VP (test option monsterLoss: 0 to turn it off).
    const lost = f === 'vagabond' ? 0 : before - warriors(s, cid, f);
    const per = s.opts?.monsterLoss ?? 1;
    if (lost > 0 && per) addVP(s, f, -lost * per, `lost ${lost} soldier${lost > 1 ? 's' : ''} to a monster`);
    // The Witcher answers (test option witcherLoss: 0 to turn it off) for every soldier the realm loses to monsters.
    const wl = s.opts?.witcherLoss ?? 1; // monsters only exist in the Witcher ruleset
    if (lost > 0 && wl && s.players.some((x) => x.f === 'vagabond' && !x.coalition)) addVP(s, 'vagabond', -lost * wl, `lost ${lost * wl} VP: the realm suffers monsters`);
    await spawnFromMonsterKills(s, cid, lost);
    await step(s);
  }
}

/** A faction attacks the monster in a settlement, through its normal battle action. */
export async function fightMonster(s, att, cid) {
  const m = monsterAt(s, cid);
  if (!m) return;
  const name = monsterName(m).toLowerCase();
  log(s, `${fname(att)} attack the ${name} in ${cname(cid)}.`);
  const d1 = rint(s, 4); const d2 = rint(s, 4);
  const hi = Math.max(d1, d2); const lo = Math.min(d1, d2);
  const str = att === 'vagabond' ? undamaged(s, 'sword').length : warriors(s, cid, att);
  const aHits = Math.min(hi, str);
  const power = monsterPower(m);
  let mHits = Math.min(lo, power);
  const blocked = Math.min(mHits, shield(att));
  mHits -= blocked;
  if (att !== 'vagabond') mHits = Math.min(mHits, warriors(s, cid, att));
  await fx(s, { k: 'battle', cid, att, def: 'monster', mt: m.t, hi, lo, attHigh: true, aHits, dHits: mHits, aDie: hi, dDie: lo, aRolled: aHits, dRolled: mHits, aExtra: 0 });
  log(s, `Rolled ${hi} and ${lo}: ${fname(att)} ${aHits} hit${aHits === 1 ? '' : 's'}, the ${name} ${mHits}${blocked ? ' (the Witcher dodges one)' : ''}.`);
  m.hp -= aHits;
  if (m.hp <= 0) {
    delete s.monsters[cid];
    s.monsterKills = (s.monsterKills || 0) + 1;
    log(s, `The ${name} in ${cname(cid)} is slain.`);
    await fx(s, { k: 'monsterDie', cid, t: m.t });
    addVP(s, att, monsterVP(m), 'monster slain');
    settleMonsterContract(s, cid, att);
  } else if (aHits) log(s, `The ${name} is wounded.`);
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
  return pKill * (monsterVP(m) * 2.2 + relief) + wound - loss;
}

