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
const VOXEL = { marquise: 'nilfgaard', eyrie: 'redania', alliance: 'scoiatael', vagabond: 'witchers', guilds: 'guilds', church: 'church', mahakam: 'mahakam', skellige: 'skellige', jarl: 'skellige', hunt: 'hunt' };
const NEW = {}; const LOADING = {};
let oldOnly = false;
try { oldOnly = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldsprites'); } catch (_) { /* no page */ }
/** Fetch the 3D sprites for these factions (and 'hunt' for the Wild Hunt). Resolves once all have loaded. */
export function loadArmies(fs) {
  if (oldOnly) return Promise.resolve(false);
  const files = [...new Set(fs.map((f) => VOXEL[f]).filter(Boolean))];
  return Promise.all(files.map((n) => {
    if (NEW[n]) return NEW[n];
    LOADING[n] ||= import(`../witcher/sprites/voxel-${n}.js`).then((m) => { NEW[n] = m; return m; }).catch(() => null);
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
};
// The Witcher's figure matches the chosen witcher: Geralt the veteran, Ciri the young, Vesemir the elder.
const WITCHER_FIG = { ranger: 'veteran', thief: 'young', tinker: 'elder' };
export function setWitcherChar(ch) { ARMY.vagabond[1] = [WITCHER_FIG[ch] || 'veteran']; }
const witcher = () => THEME.id === 'witcher';
function pick(f, u = 0) {
  if (!witcher()) return [ROOT, f];
  const [m, ids] = ARMY[f];
  const id = ids[MIX[u % MIX.length] % ids.length];
  return [voxelFor(f, id) || m, id];
}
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

// Monsters (Witcher ruleset): nekker, ghoul, drowner, hag, fleder. Each is its own size, so ask
// monsterDims(t) for the frame size and where the body sits. Death plays once and holds the corpse.
export const MONSTER_DEATH_MS = MON.DEATH_MS; export const MONSTER_DEATH_LEN = MON.DEATH_LEN;
// The Wild Hunt rides as monsters: its Red Riders and Eredin come from the hunt pack.
const HUNT_IDS = { rider: 'rider', eredin: 'king' };
// The Hunt's riders and King come from the 3D set once it has loaded; hounds, steeds and the five
// monsters keep their old sprites for now. Lair monsters with no sprite of their own yet borrow one (new
// sea and flying monsters are on the way): once a sprite with the kind's own id exists, it is used instead.
const huntSet = () => voxelFor('hunt', 'rider') || HUNT;
const STAND_IN = { griffin: 'fleder', wyvern: 'fleder', siren: 'hag', serpent: 'drowner' };
const monId = (t) => (MON.hasSprite(t) ? t : STAND_IN[t] || t);
export function monsterHref(t, anim, i) { return HUNT_IDS[t] ? huntSet().animHref(HUNT_IDS[t], anim, i) : MON.animHref(monId(t), anim, i); }
export function monsterDims(t) { return HUNT_IDS[t] ? huntSet().dims(HUNT_IDS[t]) : MON.dims(monId(t)); }
