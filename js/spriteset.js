// One place for the game to get its warrior sprites, whichever theme is on.
// Root: the woodland animals (js/sprites.js), one sprite per faction.
// Witcher: four armies of three soldiers each (witcher/sprites/*.js, made in the Sprite Forge);
// a squad mixes its army's soldiers, so a stack of Nilfgaard shows heavy infantry, archers and an officer.

import * as ROOT from './sprites.js';
import * as NIL from '../witcher/sprites/nilfgaard.js';
import * as RED from '../witcher/sprites/redania.js';
import * as SCO from '../witcher/sprites/scoiatael.js';
import * as WIT from '../witcher/sprites/witchers.js';
import * as MON from '../witcher/sprites/monsters.js';
import * as GUI from '../witcher/sprites/guilds.js';
import * as CHU from '../witcher/sprites/church.js';
import * as MAH from '../witcher/sprites/mahakam.js';
import * as SKE from '../witcher/sprites/skellige.js';
import * as HUNT from '../witcher/sprites/hunt.js';
import { THEME } from './theme.js';

// The Sprite Forge 3D armies (witcher/sprites/voxel-*.js, Dec 2026): the same unit ids as the modules
// above, with bigger frames, a death animation and eight facings. Each army's module (about 150 to 330 KB)
// is fetched with import() only once that army is in a game (loadArmies); until it arrives the old
// sprite stands in. ?oldsprites keeps the old set throughout.
const VOXEL = { monsters: 'monsters', marquise: 'nilfgaard', eyrie: 'redania', alliance: 'scoiatael', vagabond: 'witchers', guilds: 'guilds', church: 'church', mahakam: 'mahakam', skellige: 'skellige', jarl: 'skellige', hunt: 'hunt', wildhunt: 'hunt', eredin: 'hunt', hound: 'hunt', navigator: 'hunt' };
const NEW = {}; const LOADING = {};
let oldOnly = false;
try { oldOnly = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldsprites'); } catch (_) { /* no page */ }
/** Fetch the 3D sprites for these factions (and 'hunt' for the Wild Hunt). Resolves once all have loaded. */
export function loadArmies(fs) {
  if (oldOnly) return Promise.resolve(false);
  const files = [...new Set(fs.map((f) => VOXEL[f]).filter(Boolean))];
  return Promise.all(files.map((n) => {
    if (NEW[n]) return NEW[n];
    LOADING[n] ||= import(`../witcher/sprites/voxel-${n}.js`).then((m) => { NEW[n] = m; if (n === 'monsters' && !oldOnly) { MONSTER_DEATH_MS = m.DEATH_MS; MONSTER_DEATH_LEN = m.DEATH_LEN; } return m; }).catch(() => null);
    return LOADING[n];
  })).then(() => true);
}
const voxelFor = (f, id) => { const m = !oldOnly && NEW[VOXEL[f]]; return m && m.hasSprite(id) ? m : null; };

// Which soldier stands in each place of a squad (index into the army's list): all three in turn,
// so any squad of three shows the whole army, and lone soldiers vary from place to place.
const MIX = [0, 1, 2];
const ARMY = {
  marquise: [NIL, ['heavy', 'archer', 'officer']],
  eyrie: [RED, ['infantry', 'crossbowman', 'knight']],
  alliance: [SCO, ['swordfighter', 'archer', 'skirmisher']],
  vagabond: [WIT, ['veteran']],
  guilds: [GUI, ['sellsword', 'marksman', 'halberdier']],
  church: [CHU, ['zealot', 'knight', 'hunter']],
  mahakam: [MAH, ['axeman', 'arbalest', 'sapper']],
  skellige: [SKE, ['raider', 'shieldmaiden', 'berserker']],
  jarl: [SKE, ['jarl-berserk']],
  // The Wild Hunt faction (js/wildhunt.js): Red Riders, Eredin as his own figure, and the Hounds.
  wildhunt: [HUNT, ['rider', 'navigator', 'brute']],
  eredin: [HUNT, ['king']],
  hound: [HUNT, ['hound']],
  navigator: [HUNT, ['navigator']], // drawn on its own when he opens a Portal
};
// The Witcher's figure matches the chosen witcher: Geralt the veteran, Ciri the young, Vesemir the elder.
const WITCHER_FIG = { ranger: 'veteran', thief: 'young', tinker: 'elder' };
export function setWitcherChar(ch) { ARMY.vagabond[1] = [WITCHER_FIG[ch] || 'veteran']; }
// Three witchers (campaign): unit 0 Geralt, 1 Vesemir, 2 Ciri, matching the team order in vagabond.js.
export function setWitcherTrio() { ARMY.vagabond[1] = ['veteran', 'elder', 'young']; }
const witcher = () => THEME.id === 'witcher';
function pick(f, u = 0) {
  if (!witcher()) return [ROOT, f];
  const [m, ids] = ARMY[f];
  const id = ids[MIX[u % MIX.length] % ids.length];
  return [voxelFor(f, id) || m, id];
}
/** The unit id a figure is drawn as (e.g. 'officer', 'young'). */
export function unitId(f, u = 0) { if (!witcher() || !ARMY[f]) return null; return pick(f, u)[1]; }
const isVoxel = (m) => typeof m.dirHref === 'function';

export function buildSprites() { ROOT.buildSprites(); }
export const hasSprite = (f) => (witcher() ? !!ARMY[f] : ROOT.hasSprite(f));
export function idleHref(f, step, u = 0) { const [m, id] = pick(f, u); return m.idleHref(id, step); }
export function walkHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.walkHref(id, i); }
export function attackHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.attackHref(id, i); }
export function hurtHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.hurtHref(id, i); }

/** Frame and body sizes in map units, and the body's offset inside the frame (in art pixels). The 3D
 * units each have their own box (dwarves are short and wide, the Jarl big), so ask per figure (u). */
export function dims(f, u = 0) {
  const [m, id] = pick(f, u);
  if (isVoxel(m)) { const d = m.dims(id); return { FIG_W: d.w, FIG_H: d.h, BODY_W: d.bodyW * d.px, BODY_H: d.bodyH * d.px, OX: d.ox, OY: d.oy, PX: d.px }; }
  const root = m === ROOT;
  return { FIG_W: m.SPRITE_W, FIG_H: m.SPRITE_H, BODY_W: (root ? 20 : 24) * m.PX, BODY_H: (root ? 24 : 32) * m.PX, OX: m.OX, OY: m.OY, PX: m.PX };
}
// The old sets share Root's timings; the 3D units bring their own.
export const { IDLE_MS, IDLE_LEN, WALK_MS, WALK_LEN, ATTACK_MS, HURT_MS } = ROOT;
const OLD_T = { IDLE_MS, WALK_MS, WALK_LEN, ATTACK_MS, ATTACK_LEN: 8, HURT_MS, HURT_LEN: 4, DEATH_MS: 110, DEATH_LEN: 0 };
/** Frame timings for one figure: ms per frame and frames per animation. */
export function timing(f, u = 0) {
  const [m, id] = pick(f, u);
  if (!isVoxel(m)) return OLD_T;
  return { IDLE_MS: m.IDLE_MS, WALK_MS: m.WALK_MS, WALK_LEN: m.animLen(id, 'walk'), ATTACK_MS: m.ATTACK_MS, ATTACK_LEN: m.animLen(id, 'attack'), HURT_MS: m.HURT_MS, HURT_LEN: m.animLen(id, 'hurt'), DEATH_MS: m.DEATH_MS, DEATH_LEN: m.animLen(id, 'death') };
}
/** A death frame (it holds on the last one, the corpse), or null where the set has no death. */
export function deathHref(f, i, u = 0) { const [m, id] = pick(f, u); return isVoxel(m) ? m.deathHref(id, i) : null; }
/** A frame facing any of 8 ways (0 E, 1 SE, 2 S ... 7 NE), or null where the set has only one facing. */
export function dirHref(f, anim, dir, i, u = 0) { const [m, id] = pick(f, u); return isVoxel(m) && dir >= 0 ? m.dirHref(id, anim, dir, i) : null; }
/** The facing for a step of dx, dy on the (flat, top-down) game map; -1 for no move. */
export function directionFor(dx, dy) { if (!dx && !dy) return -1; return ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8; }

// Monsters (Witcher ruleset): nekker, ghoul, drowner, hag, fleder, plus the lair kinds. Each is its own
// size, so ask monsterDims(t) for the frame size and where the body sits. Death plays once and holds the
// corpse. The 3D set (voxel-monsters.js) takes over once it has loaded; until then the old sprites stand in.
// It also has the new harpy, griffin, sea serpent and siren; a kind with no sprite of its own borrows one.
const monSet = () => (!oldOnly && NEW.monsters) || MON;
export let MONSTER_DEATH_MS = MON.DEATH_MS; export let MONSTER_DEATH_LEN = MON.DEATH_LEN;
// The Wild Hunt rides as monsters: its Red Riders and Eredin come from the hunt pack.
const HUNT_IDS = { rider: 'rider', eredin: 'king' };
const huntSet = () => voxelFor('hunt', 'rider') || HUNT;
const STAND_IN = { griffin: 'fleder', wyvern: 'harpy', harpy: 'fleder', siren: 'hag', serpent: 'drowner' };
const monId = (t) => { const m = monSet(); let id = t; for (let k = 0; k < 3 && !m.hasSprite(id); k++) id = STAND_IN[id] || id; return id; };
export function monsterHref(t, anim, i) { return HUNT_IDS[t] ? huntSet().animHref(HUNT_IDS[t], anim, i) : monSet().animHref(monId(t), anim, i); }
export function monsterDims(t) { return HUNT_IDS[t] ? huntSet().dims(HUNT_IDS[t]) : monSet().dims(monId(t)); }
/** Death frames for a monster kind (the sets differ). */
export function monsterDeath(t) { const m = HUNT_IDS[t] ? huntSet() : monSet(); const id = HUNT_IDS[t] || monId(t); return { ms: m.DEATH_MS, len: m.animLen ? m.animLen(id, 'death') || m.DEATH_LEN : m.DEATH_LEN }; }
/** Sea creatures surface and go back under (3D set only): null where there is no such animation. */
export function monsterRise(t, i) { const m = monSet(); const id = monId(t); return m.riseHref ? m.riseHref(id, i) : null; }
export function monsterDive(t, i) { const m = monSet(); const id = monId(t); return m.diveHref ? m.diveHref(id, i) : null; }
export function monsterAnimLen(t, anim) { const m = monSet(); return m.animLen ? m.animLen(monId(t), anim) : 0; }
/** What the creature is: water (sits on the sea) or flying (hovers over its shadow). */
export function monsterKind(t) { const m = monSet(); const info = m.unitInfo ? m.unitInfo(monId(t)) : null; return (info && info.map) || {}; }
/** The Guild barge and the Skellige longship (3D set), for crossings by water; null until loaded. */
export function boatHref(f, i) { const m = f === 'guilds' ? voxelFor('guilds', 'barge') : f === 'skellige' ? voxelFor('skellige', 'longship') : null; return m ? { href: m.walkHref(f === 'guilds' ? 'barge' : 'longship', i), d: m.dims(f === 'guilds' ? 'barge' : 'longship'), len: m.animLen(f === 'guilds' ? 'barge' : 'longship', 'walk'), ms: m.WALK_MS } : null; }
