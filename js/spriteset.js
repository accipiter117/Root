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
  return [m, ids[MIX[u % MIX.length] % ids.length]];
}

export function buildSprites() { ROOT.buildSprites(); }
export const hasSprite = (f) => (witcher() ? !!ARMY[f] : ROOT.hasSprite(f));
export function idleHref(f, step, u = 0) { const [m, id] = pick(f, u); return m.idleHref(id, step); }
export function walkHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.walkHref(id, i); }
export function attackHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.attackHref(id, i); }
export function hurtHref(f, i, u = 0) { const [m, id] = pick(f, u); return m.hurtHref(id, i); }

/** Frame and body sizes in map units, and the body's offset inside the frame. */
export function dims(f) {
  const [m] = pick(f);
  const root = m === ROOT;
  return { FIG_W: m.SPRITE_W, FIG_H: m.SPRITE_H, BODY_W: (root ? 20 : 24) * m.PX, BODY_H: (root ? 24 : 32) * m.PX, OX: m.OX, OY: m.OY, PX: m.PX };
}
// Both sets share these timings.
export const { IDLE_MS, IDLE_LEN, WALK_MS, WALK_LEN, ATTACK_MS, HURT_MS } = ROOT;

// Monsters (Witcher ruleset): nekker, ghoul, drowner, hag, fleder. Each is its own size, so ask
// monsterDims(t) for the frame size and where the body sits. Death plays once and holds the corpse.
export const MONSTER_DEATH_MS = MON.DEATH_MS; export const MONSTER_DEATH_LEN = MON.DEATH_LEN;
// The Wild Hunt rides as monsters: its Red Riders and Eredin come from the hunt pack.
const HUNT_IDS = { rider: 'rider', eredin: 'king' };
// Lair monsters with no sprite of their own yet borrow one (new sea and flying monsters are on the way):
// once a sprite with the kind's own id exists in the monster set, it is used instead.
const STAND_IN = { griffin: 'fleder', wyvern: 'fleder', harpy: 'fleder', siren: 'hag', serpent: 'drowner' };
const monId = (t) => (MON.hasSprite(t) ? t : STAND_IN[t] || t);
export function monsterHref(t, anim, i) { return HUNT_IDS[t] ? HUNT.animHref(HUNT_IDS[t], anim, i) : MON.animHref(monId(t), anim, i); }
export function monsterDims(t) { return HUNT_IDS[t] ? HUNT.dims(HUNT_IDS[t]) : MON.dims(monId(t)); }
