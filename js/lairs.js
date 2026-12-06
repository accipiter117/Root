// Lairs (Witcher ruleset): monsters living in the wilds between the roads (forests, marshes, mountain
// passes) and, on the campaign map, out at sea beside the shipping lanes. They never move and never
// strike: they are scenery, unless the Witcher goes after them for points. Only the Witcher enters the
// wilds. From a settlement next to a lair he can Hunt in the wilds (a boot and a sword: he goes in and
// fights); once there he can fight again (a sword) or leave for one of its settlements (a boot). A sea
// beast is hunted from a port at either end of its lane, and he stays in the port.
// A fight: two d4s (0 to 3); the Witcher deals the high one, capped by his undamaged swords; the lair
// deals the low one, capped by its power, and he dodges one hit as he does with any monster.
// Packs depend on the kind: nekkers 3 or 4, ghouls 2 or 3, drowners 2 or 3; hags, flyers and sea beasts
// alone. Each season one new lair appears in an empty wild while there are fewer than at the start.
// State: s.lairs = [{ id, at: { k: 'f', id } | { k: 'sea', a, b }, t, n, hp }], s.lairNext.
// Options: opts.lairs (true in new Witcher games; off when missing so older saves and replays are
// unchanged), lairShare (0.4 of the wilds), seaLairs (3), lairRespawn (false stops new ones).

import { MONSTERS, monsterHP, monsterVP, monsterPower , witcherCoin } from './monsters.js';
import { hasUp } from './treasury.js';
import { FORESTS } from './data.js';
import { log, cname, forestName, rint, addVP, fx, step, undamaged, damageItems, chron } from './engine.js';
import { SEA_PATHS, CFOREST_HAB, CLAIR_KEEP } from '../campaign/map-data.js';

// What lives where, and how many to a lair [kind, fewest, most].
const KINDS = {
  forest: [['nekker', 3, 4], ['ghoul', 2, 3]],
  wet: [['drowner', 2, 3], ['hag', 1, 1]],
  mountain: [['griffin', 1, 1], ['harpy', 2, 3]],
  sea: [['siren', 1, 2], ['serpent', 1, 1]],
};
// Each wild's ground, by its index: worked out from the world map's mountain outlines (within about
// 50 art pixels of a range is mountain) and, for the wet ones, by hand (lakes, the Pontar and the coast).
const CAMPAIGN_HAB = ['forest', 'forest', 'wet', 'forest', 'wet', 'forest', 'wet', 'forest', 'mountain', 'forest', 'forest', 'forest', 'mountain',
  'mountain', 'mountain', 'forest', 'forest', 'mountain', 'mountain', 'mountain', 'forest', 'wet', 'wet', 'forest', 'forest'];
// The Northern Realms: Pontar Valley, Aedirnian Woods, Dol Angra Marches, Temerian Woods, Valley of
// Flowers, Mahakam, Tretogor Woods, Oxenfurt Forest, Mayena Woods, Velen Marshes, No Man's Land,
// Kaedweni Wilds, Blue Mountains.
const REALMS_HAB = ['wet', 'forest', 'wet', 'forest', 'forest', 'mountain', 'forest', 'forest', 'forest', 'wet', 'forest', 'forest', 'mountain'];

export const lairsOn = (s) => s.opts?.ruleset === 'witcher' && s.opts.lairs === true && s.opts.monsters !== false;
// The second campaign map carries its own grounds (CFOREST_HAB); the first uses the hand list above.
const habitat = (s, fid) => ((s.opts.map === 'continent' ? (CFOREST_HAB.length ? CFOREST_HAB : CAMPAIGN_HAB) : REALMS_HAB)[fid] || 'forest');
export const lairName = (L) => (L.n > 1 ? `${L.n} ${MONSTERS[L.t].plural}` : MONSTERS[L.t].name);
export const lairWhere = (L) => (L.at.k === 'f' ? forestName(L.at.id) : `the sea off ${cname(L.at.a)}`);
export const lairsIn = (s, fid) => (s.lairs || []).filter((L) => L.at.k === 'f' && L.at.id === fid);
/** Sea lairs that can be hunted from this port. */
export const seaLairsAt = (s, cid) => (s.lairs || []).filter((L) => L.at.k === 'sea' && (L.at.a === cid || L.at.b === cid));

// The setup uses a stream of its own (from the seed), so placing lairs never shifts the game's dice.
function stream(seed) { let a = (seed ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function make(s, at, hab, r) {
  const list = KINDS[hab]; const [t, lo, hi] = list[Math.floor(r() * list.length)];
  return { id: s.lairNext = (s.lairNext || 0) + 1, at, t, n: lo + Math.floor(r() * (hi - lo + 1)), hp: monsterHP({ t }) };
}

/** At setup: lairs in a share of the wilds and, on the campaign map, a few out at sea. */
export function placeLairs(s) {
  if (!lairsOn(s)) return;
  const r = stream((s.opts.seed ?? 1) + 7919);
  let ids = FORESTS.map((f) => f.id).sort(() => r() - 0.5);
  // Some wilds always have a lair (Velen's bogs on the second campaign map).
  if (s.opts.map === 'continent' && CLAIR_KEEP.length) ids = [...CLAIR_KEEP, ...ids.filter((i) => !CLAIR_KEEP.includes(i))];
  const n = Math.round(FORESTS.length * (s.opts.lairShare ?? 0.4));
  s.lairs = ids.slice(0, n).map((fid) => make(s, { k: 'f', id: fid }, habitat(s, fid), r));
  if (s.opts.map === 'continent') {
    // Sea beasts prefer the lanes round Skellige (the islands' ports are the last few settlements).
    const lanes = SEA_PATHS.slice().sort((a, b) => Math.max(...b) - Math.max(...a) + (r() - 0.5) * 6);
    for (const [a, b] of lanes.slice(0, s.opts.seaLairs ?? 3)) s.lairs.push(make(s, { k: 'sea', a, b }, 'sea', r));
  }
  s.lairStart = s.lairs.length;
}

/** When the season turns: a new lair in an empty wild while there are fewer than at the start. */
export async function lairsSeasonTurn(s) {
  if (!lairsOn(s) || !s.lairs || s.opts.lairRespawn === false || s.lairs.length >= (s.lairStart || 0)) return;
  const empty = FORESTS.filter((f) => !lairsIn(s, f.id).length).map((f) => f.id);
  if (!empty.length) return;
  const fid = empty[rint(s, empty.length)];
  const L = make(s, { k: 'f', id: fid }, habitat(s, fid), () => rint(s, 1000) / 1000);
  s.lairs.push(L);
  log(s, `${L.n > 1 ? `${lairName(L)} make their lair` : `A ${lairName(L).toLowerCase()} makes its lair`} in ${lairWhere(L)}.`);
  await fx(s, { k: 'lair', id: L.id, new: true });
}

/** The Witcher fights a lair. */
export async function fightLair(s, id) {
  const L = (s.lairs || []).find((x) => x.id === id);
  if (!L) return;
  const name = lairName(L).toLowerCase();
  log(s, `The Witcher hunts the ${name} in ${lairWhere(L)}.`);
  const d1 = rint(s, 4); const d2 = rint(s, 4); const hi = Math.max(d1, d2); const lo = Math.min(d1, d2);
  const aHits = Math.min(hi, undamaged(s, 'sword').length) + (hasUp(s, 'vagabond', 'mon1') ? 1 : 0) + (s.opts.trio && hi > 0 ? 1 : 0); // three witchers: +1 against monsters
  const mHits = Math.max(0, Math.min(lo, monsterPower(L)) - 1); // the Witcher dodges one
  // Work the hits out first, so the fight plays on the lair as it stood, then apply them.
  let left = aHits; let slain = 0; let n = L.n; let hp = L.hp;
  while (left > 0 && n > 0) { const take = Math.min(left, hp); hp -= take; left -= take; if (hp <= 0) { slain++; n -= 1; hp = monsterHP(L); } }
  log(s, `Rolled ${hi} and ${lo}: the Witcher ${aHits} hit${aHits === 1 ? '' : 's'}, the ${name} ${mHits}.`);
  await fx(s, { k: 'lairFight', id, hi, lo, aHits, mHits, slain, gone: n <= 0 });
  L.n = n; L.hp = hp;
  if (slain) {
    s.lairKills = (s.lairKills || 0) + slain; chron(s, 'slay', { f: 'vagabond', t: L.t, n: slain });
    log(s, slain > 1 ? `${slain} ${MONSTERS[L.t].plural.toLowerCase()} are slain.` : `A ${MONSTERS[L.t].name.toLowerCase()} is slain.`);
    if (s.opts.contractOnly) witcherCoin(s, slain); else addVP(s, 'vagabond', monsterVP(L) * slain, 'monster lair');
    if (L.n <= 0) { s.lairs = s.lairs.filter((x) => x !== L); log(s, `The lair in ${lairWhere(L)} is cleared.`); }
  } else if (aHits) log(s, `The ${name} ${L.n > 1 ? 'are' : 'is'} wounded.`);
  if (mHits > 0) await damageItems(s, mHits, null);
  await step(s);
}

/** Bot value of hunting a lair (the same scale as battleValue). */
export function lairValue(s, L) {
  const a = undamaged(s, 'sword').length + (hasUp(s, 'vagabond', 'mon1') ? 1 : 0);
  const need = Math.min(3, L.hp);
  if (a < 1) return -99;
  if (a < need) return 0.3; // only wounds it
  const p = 1 - (need / 4) ** 2; // the high of two d4s (0 to 3) reaches `need`
  const loss = Math.max(0, Math.min(1, (monsterPower(L) - 1) * 0.4));
  return p * monsterVP(L) * 2.2 - loss;
}
