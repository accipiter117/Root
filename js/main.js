import { applyCursors } from './cursor.js';
import { questsOn, quest, QT, questGuide } from './quests.js';
import { openDiplomacy, dipShowing } from './dipui.js';
import { attitude, moodOf, warsOf, dipOn } from './diplomacy.js';
import { COURT, courtOf, loadCourt, courtReady, courtHas, courtLen, courtDims, courtFrame } from './court.js';
import { RIFTS } from './hunt.js';
import { initMusic, victoryMusic, gameMusic, musicOn, setMusic, nowPlaying, onMusicChange, togglePause, isPaused, nextSong, musicVolume, setMusicVolume } from './music.js';
import { treasuryOn, coins, coinWord, incomeOf, fortsOf, FORT, UPGRADES, COIN, LEVY, TT, battleBonus } from './treasury.js';
const treasT = () => TT(S && S.opts ? S : THEME.map); // the treasury's numbers for this game's map
import { DECK_LIST, MAP_W, MAP_H, CLEARINGS, PATHS, RIVERS, FORESTS, FACTIONS, CARD_INFO, EYRIE, MARQUISE, VAGABOND, ALLIANCE, RULES, GUILDS, CHURCH, MAHAKAM, SKELLIGE, WILDHUNT } from './data.js';
import { sympVPAt } from './alliance.js';
import { startOffline, onOffline, offlineText, offlineState } from './offline.js';
import { ctl, Restart, refugeeCap, warriors, vbAt, pawns, trio, countOnMap, cardName, forestName, canCraft, ruler, crafted, cname, fogView, visibleTo, seaPath, palaceFixed } from './engine.js';
import { shipSprite, mirror } from '../world/ship.js';
import { huntDraw, houndsAt, riderSupply as riderSupplyOf } from './wildhunt.js';
// The Wild Hunt's slaves by faction, in reserve and riding (js/wildhunt.js).
function slaveTally(p) { const t = { ...p.wh.reserve }; for (const m of Object.values(p.wh.mix)) for (const [f, k] of Object.entries(m.sl)) t[f] = (t[f] || 0) + k; if (p.wh.nag.crew) for (const [f, k] of Object.entries(p.wh.nag.crew.sl)) t[f] = (t[f] || 0) + k; for (const f of Object.keys(t)) if (!t[f]) delete t[f]; return t; }
const whSlaves = (p) => Object.values(slaveTally(p)).reduce((a, b) => a + b, 0);
import { loadPieces, loadNaglfar, nagReady, nagFrame, nagLen, nagDims, nagDir, piecesReady, pieceFor, seasonal, pieceSVG, pieceFrame, pieceLen, pieceDims, pieceMs, pieceInfo, effectSVG, fxSize, isWaterPiece } from './pieces3d.js';
import { createGame, runSetup, playLoop, snapshot, restore, ORDER, BASE } from './game.js';
import { relLabel } from './vagabond.js';
import { buildVP, buildCost } from './marquise.js';
import { mountDaylight, stopDaylight, setLights, placeLike, clash } from './daylight.js';
import { ICON_SYMBOLS, useIcon, ic } from './icons.js';
import { sigil } from './sigils.js';
import { mountTrees, GLADE_R, pathBetween as rootPath } from './trees.js';
import { mountWitcherMap, witcherPathBetween, WPAD, setWitcherSeason, getWitcherSeason } from '../witcher/terrain.js';
import { coreOf as wCoreOf, slotSpots as wSlotSpots, ISLANDS as W_ISLANDS, nameRadius as wNameRadius, BADGE_ANGLE } from '../witcher/map.js';
import { CPLACES, CPAD, ORIGIN as C_ORIGIN, K as C_K, SEA_PATHS, CROAD_VIA, onCampaignMap } from '../campaign/map-data.js';
import { cCoreOf, cSlotSpots, cNameRadius, cTokSpot, cRingSpots, cMonsterAt, cMonsterByRuin, cGateAt, cGateHome, cCourtSpots, cUseSea, FOOT as C_FOOT } from '../campaign/layout.js';
import { SUIT_ICONS as W_SUIT_ICONS, SUIT_COLOURS as W_SUIT_COLOURS, ITEM_ICONS as W_ITEM_ICONS } from '../witcher/icons.js';
import { witcherScene } from '../witcher/cardart.js';
import { pieceHref } from '../witcher/pieces.js';
import { GUIDES, GUIDE_ORDER, DEALS_GUIDE, WIN_GUIDE, MONSTER_GUIDE, HUNT_GUIDE, ALLIANCE_GUIDE } from '../witcher/guides.js';
import { bountiesAt, pactBetween } from './deals.js';
import { allyOf, ALLY_SHARE, ALLY_BREAK } from './relations.js';
import { THEME, applyTheme, tx, setCardNames, RULESETS } from './theme.js';
import { cardScene, paperTexture } from './cardart.js';
import { decreeWhere } from './eyrie.js';
import { getBackend, newCode, stateHash } from './net.js';
import { setDayPart, play, playDice, isMuted, setMuted, startAmbience, ambienceOn, setAmbience, setSoundTheme, sfxVolume, setSfxVolume, audioCtx } from './audio.js';
import { say, selectVoice, voiceVolume, setVoiceVolume, beast, narrate } from './voices.js';
import { unitId, buildSprites, setWitcherChar, setWitcherTrio, hasSprite, walkHref, idleHref, attackHref, hurtHref, dims, timing, deathHref, dirHref, directionFor, loadArmies, IDLE_MS, IDLE_LEN, WALK_MS, WALK_LEN, ATTACK_MS, HURT_MS, monsterHref, monsterDims, MONSTER_DEATH_MS, MONSTER_DEATH_LEN, monsterRise, monsterDive, monsterAnimLen, boatHref, monsterDeath as monsterDeathLen } from './spriteset.js';
import { monsterAt, monsterName, monsterPower, monsterN, monsterHP, MONSTERS, seasonOf } from './monsters.js';
import { lairName, lairWhere } from './lairs.js';
import { prologueScenes, playPrologue } from './prologue.js';
import { epilogueScenes } from './epilogue.js';
import { record as reportRecord, markReport, cutReport, saveReport, resetReport, reportHTML, reportText } from './report.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'woodland-save-v1';
let S = null;
let pending = null;
// Online play (js/net.js): ONLINE holds the backend, the game row, seats, the move counter and incoming moves.
// MINE is the set of factions this browser plays; offline it's null and every human seat is yours.
let ONLINE = null;
let MINE = null;
const mine = (p) => !!p && p.human && (!MINE || MINE.has(p.f));
// Catching up on an online game's earlier moves plays them instantly, like an Undo replay.
let uiOn = 0; // the HUD's scale on tablets (applyLayout)
const quiet = () => !!replaying || !!(ONLINE && ONLINE.seq < ONLINE.known);
let turnSnap = null;
let delay = +($('speed').value);
// Follow (Matthew, 18 Dec 2026): each faction's turns can be shown at their own speed (Watch, Fast or Instant),
// set on its faction screen or in the menu and remembered in this browser (woodland-follow). Unset follows the
// AI speed, except that in a campaign the smaller factions default to Fast (never slower than the AI speed).
// Anything a bot does to a human player's pieces plays at Watch whatever the setting (fxNear).
const FOLLOW_MS = { watch: 450, fast: 120, instant: 0 };
const MAJOR = ['marquise', 'eyrie', 'alliance', 'vagabond'];
let follow = {}; try { follow = JSON.parse(localStorage.getItem('woodland-follow') || '{}') || {}; } catch (_) { follow = {}; }
function followOf(f) { return follow[f] in FOLLOW_MS ? follow[f] : ''; }
function setFollow(f, v) { if (v in FOLLOW_MS) follow[f] = v; else delete follow[f]; try { localStorage.setItem('woodland-follow', JSON.stringify(follow)); } catch (_) { /* private mode */ } }
function delayFor(p) {
  if (!p) return delay;
  const v = followOf(p.f); if (v) return FOLLOW_MS[v];
  if (S && S.opts && S.opts.map === 'continent' && !MAJOR.includes(p.f)) return Math.min(delay, FOLLOW_MS.fast);
  return delay;
}
let fxNear = false; // the event being shown touches a human player's pieces
function touchesHuman(s, e) {
  const hum = s.players.filter((p) => mine(p) || p.human).map((p) => p.f); if (!hum.length) return false;
  if ([e.f, e.att, e.def, e.by, e.target].some((f) => f && hum.includes(f))) return true;
  if (!['move', 'battle', 'ambush', 'hit', 'jump', 'naglfar', 'dread', 'monsterStrike', 'vbmove', 'place'].includes(e.k)) return false;
  return [e.to, e.cid].some((cid) => {
    const c = typeof cid === 'number' && s.board[cid]; if (!c) return false;
    return hum.some((f) => (c.w[f] || 0) > 0 || c.b.some((b) => b && b.f === f) || c.tok.some((t) => t.f === f));
  });
}
let lastVP = {};

const ROOT_SUITC = { fox: '#d65a45', rabbit: '#d9a92c', mouse: '#e07f2e', bird: '#4f8fcf' };
const SUITC = { ...ROOT_SUITC };
const SUITFILL = { fox: '#f3d2c6', rabbit: '#f5e6b8', mouse: '#f6d6b6' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap1 = (t) => { t = String(t); return t ? t[0].toUpperCase() + t.slice(1) : t; };
const suitIc = (suit, size = 15) => ic(suit === 'any' ? 'any' : suit, SUITC[suit === 'any' ? 'bird' : suit], size);

// Suit symbols swap with the theme: the Witcher ruleset has its own Village, Town, City and Monsters.
function drawIconDefs() {
  const w = THEME.id === 'witcher';
  const swap = { ...W_SUIT_ICONS, ...W_ITEM_ICONS };
  document.querySelector('#iconDefs defs').innerHTML = w ? ICON_SYMBOLS.replace(/<symbol id="i-([a-z]+)"[^>]*>.*?<\/symbol>/g, (m, k) => (swap[k] ? `<symbol id="i-${k}" viewBox="0 0 32 32">${swap[k]}</symbol>` : m)) : ICON_SYMBOLS;
  document.querySelectorAll('.brand, #setup h1').forEach((el) => { const t = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (t) t.textContent = ` ${THEME.title}`; });
  document.title = w ? THEME.title : 'Woodland: a fast digital Root';
  Object.assign(SUITC, w ? W_SUIT_COLOURS : ROOT_SUITC);
  for (const k of Object.keys(SUITNAME)) SUITNAME[k] = THEME.suitNames[k];
  for (const k of Object.keys(SUITD)) SUITD[k] = w ? shadeHex(SUITC[k], -0.22) : ROOT_SUITD[k];
}
function shadeHex(hex, a) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * a))); return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`; }
const escT = (t) => esc(tx(t)); // engine text, in the theme's words
const sceneFor = (suit) => (THEME.id === 'witcher' ? witcherScene(suit) : cardScene(suit));
// The same for a whole piece of HTML: only its text and titles change, never tags, classes or icon ids.
const txH = (h) => (THEME.id !== 'witcher' ? h : String(h).replace(/(^|>)([^<>]+)(?=<|$)/g, (m, a, t) => a + tx(t)).replace(/title="([^"]*)"/g, (m, t) => `title="${tx(t)}"`));
setCardNames(Object.values(CARD_INFO).map((c) => c.name));
buildSprites();
// Figure animation: every figure steps through the idle timeline from its own offset,
// unless a battle has it attacking or flinching (`acting`, keyed by clearing and faction).
let idleTick = 0;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; // a sea creature under the waves
const acting = {}; // `${cid}:${f}` -> { kind: 'attack' | 'hurt', t0 }
const fightAt = {}; // cid -> { a, d }: a battle under way there, so the two sides face each other
function frameFor(f, cid, o, now, u = 0) {
  const a = acting[`${cid}:${f}`];
  if (f === 'monster') {
    if (a) {
      const el = now - a.t0;
      if (a.kind === 'attack') { const i = Math.floor(el / ATTACK_MS); if (i <= Math.max(8, monsterAnimLen(u, 'attack'))) return monsterHref(u, 'attack', Math.max(0, i)); }
      else { const i = Math.floor(el / HURT_MS); if (i < 5) return monsterHref(u, 'hurt', Math.max(0, i)); }
      if (el > 2000) delete acting[`${cid}:${f}`];
    }
    // Sea creatures in their lairs go under now and then and burst back up (3D set): about every 24 s.
    if (typeof cid === 'string' && monsterRise(u, 0)) {
      const P = 24000; const t = (now + o * 1777) % P; const f = 110; const rl = monsterAnimLen(u, 'rise') || 8; const dl = monsterAnimLen(u, 'dive') || 8;
      if (t < 2600) return BLANK;
      if (t < 2600 + rl * f) return monsterRise(u, Math.floor((t - 2600) / f));
      if (t > P - dl * f) return monsterDive(u, Math.floor((t - (P - dl * f)) / f));
    }
    return monsterHref(u, 'idle', idleTick + o);
  }
  if (a) {
    const el = now - a.t0; const T = timing(f, u);
    if (a.kind === 'attack') { const i = Math.floor(el / T.ATTACK_MS); if (i <= T.ATTACK_LEN) return attackHref(f, Math.max(0, i), u); }
    else { const i = Math.floor(el / T.HURT_MS); if (i <= T.HURT_LEN) return hurtHref(f, Math.max(0, i), u); }
    if (now - a.t0 > 2000) delete acting[`${cid}:${f}`];
  }
  return idleHref(f, idleTick + o, u);
}
function animateFigures(now) {
  idleTick = Math.floor(now / IDLE_MS);
  if (!document.hidden) {
    for (const im of document.querySelectorAll('#dyn image.pc3')) { // campaign 3D pieces and their flags
      const ms = +(im.dataset.ms || 150); const len = +im.dataset.len || 1; const i = (Math.floor(now / ms) + +im.dataset.o) % len;
      if (+im.dataset.f3 !== i) { im.dataset.f3 = i; im.setAttribute('href', pieceFrame(im.dataset.pid, 'idle', i)); }
    }
    for (const im of document.querySelectorAll('#dyn image.nag3')) { // Naglfar riding at anchor
      const i = Math.floor(now / 150) % (nagLen('idle') || 1); if (+im.dataset.f3 !== i) { im.dataset.f3 = i; im.setAttribute('href', nagFrame('idle', +im.dataset.dir, i)); }
    }
    for (const im of document.querySelectorAll('#dyn image.court3')) { // the rulers and young Jaskier (js/court.js)
      const id = im.dataset.id; const o = +im.dataset.o; const t = Math.floor(now / 150) + o;
      let anim = 'idle'; let i = t % 16;
      if (id === 'bard-young') { const c = t % 64; if (c >= 40) { anim = 'dance'; i = c - 40; } } // a jig now and then
      else if (id.endsWith('-snow')) i = t % (courtLen(id, 'idle') || 1);
      const key = anim + i; if (im.dataset.f3 !== key) { im.dataset.f3 = key; im.setAttribute('href', courtFrame(id, anim, i)); }
    }
    for (const im of document.querySelectorAll('#dyn image.spr')) {
      const c = im.dataset.c; const href = frameFor(im.dataset.f, c[0] === 'L' ? c : +c, +im.dataset.o, now, im.dataset.f === 'monster' ? im.dataset.u : +(im.dataset.u || 0)); // lairs are keyed L<id>
      if (im.getAttribute('href') !== href) im.setAttribute('href', href);
    }
  }
  placeRing();
  requestAnimationFrame(animateFigures);
}
requestAnimationFrame(animateFigures);
function act(cid, f, kind, delay = 0) { acting[`${cid}:${f}`] = { kind, t0: performance.now() + delay }; }

// ---------------- Map layout (Northern Realms or the campaign's Continent) ----------------
const CONT = () => THEME.map === 'continent';
const BIG_KEEPS = new URLSearchParams(location.search).has('bigkeeps'); // the old big castles (world/paint.js SMALL_KEEPS)
const coreOf = (id) => (CONT() ? cCoreOf(id) : wCoreOf(id));
const slotSpots = (id) => (CONT() ? cSlotSpots(id) : wSlotSpots(id));
const nameRadius = (id) => (CONT() ? cNameRadius(id) : wNameRadius(id));
const ISLANDS = new Proxy({}, { get: (_, k) => (CONT() ? undefined : W_ISLANDS[k]) });
// The scenery past the board's edges, in map units (left, top, right, bottom).
function scenePad() {
  if (CONT()) return { l: CPAD.l * C_K, t: CPAD.t * C_K, r: CPAD.r * C_K, b: CPAD.b * C_K };
  if (THEME.id === 'witcher') return { l: WPAD.x, t: WPAD.y, r: WPAD.x, b: WPAD.y };
  return { l: 0, t: 0, r: 0, b: 0 };
}
const MAX_ZOOM = () => (CONT() ? 4.5 : 3.2); const FOLLOW_ZOOM = () => (CONT() ? 2.8 : 1.9);

// ---------------- Static map layers ----------------
const R = 330;
// Paths and the river are drawn in pixels with the woods (trees.js).
// On the Witcher map the clearing names are drawn here too, curving over each settlement.
function drawGround() {
  $('ground').innerHTML = '';
  if (THEME.id !== 'witcher') { $('names').innerHTML = ''; return; }
  // The campaign's roads and sea lanes (the world map's painted roads are not the game's paths).
  if (CONT()) {
    const sea = new Set(SEA_PATHS.map(([a, b]) => a + ',' + b)); let g = '';
    for (const [a, b] of PATHS) {
      const w = sea.has(a + ',' + b); const d = roadD(a, b, w);
      g += w ? `<g class="rd sea" data-a="${a}" data-b="${b}"><path class="lane" d="${d}"/></g>` : `<g class="rd" data-a="${a}" data-b="${b}"><path class="road-e" d="${d}"/><path class="road" d="${d}"/></g>`;
    }
    $('ground').innerHTML = g;
  }
  let h = '';
  for (const c of CLEARINGS) {
    const rr = nameRadius(c.id);
    h += `<path id="arc${c.id}" d="M ${c.x - rr} ${c.y} A ${rr} ${rr} 0 0 1 ${c.x + rr} ${c.y}" fill="none"/><text class="wname" data-c="${c.id}"><textPath href="#arc${c.id}" startOffset="50%" text-anchor="middle">${esc(THEME.names[c.id])}</textPath></text>`;
  }
  $('names').innerHTML = h; // above the pieces, so nothing hides a name
  drawSigns();
  if (document.fonts && !drawGround.waited) { drawGround.waited = true; document.fonts.ready.then(() => drawSigns()); } // the name font changes the widths
}
// A road that winds a little between two settlements: it leaves each from its edge and bends gently
// either side of the straight line (a smooth wave, the same every time for the same pair). Sea lanes
// bow in one gentle arc.
// A smooth curve through a list of points (Catmull-Rom as cubic Beziers).
function smoothD(pts) {
  let d = `M${pts[0][0].toFixed(0)} ${pts[0][1].toFixed(0)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]; const q1 = pts[i]; const q2 = pts[i + 1]; const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(q1[0] + (q2[0] - p0[0]) / 6).toFixed(0)} ${(q1[1] + (q2[1] - p0[1]) / 6).toFixed(0)} ${(q2[0] - (p3[0] - q1[0]) / 6).toFixed(0)} ${(q2[1] - (p3[1] - q1[1]) / 6).toFixed(0)} ${q2[0].toFixed(0)} ${q2[1].toFixed(0)}`;
  }
  return d;
}
// A road that bends round mountains (campaign/map-data.js CROAD_VIA): out of each settlement's edge
// towards the nearest bend, then through the bends.
function viaD(a, b) {
  const lo = Math.min(a, b); const hi = Math.max(a, b); const via = CROAD_VIA && CROAD_VIA[lo + '-' + hi];
  if (!via) return null;
  const mid = lo === a ? via : [...via].reverse();
  const edge = (id, [px, py]) => { const C = CLEARINGS[id]; const dx = px - C.x; const dy = py - C.y; const l = Math.hypot(dx, dy) || 1; const e = Math.min(l * 0.3, coreOf(id) * 8 * 0.7); return [C.x + dx / l * e, C.y + dy / l * e]; };
  return smoothD([edge(a, mid[0]), ...mid, edge(b, mid[mid.length - 1])]);
}
function roadD(a, b, sea) {
  if (!sea && CONT()) { const v = viaD(a, b); if (v) return v; }
  const A = CLEARINGS[a]; const B = CLEARINGS[b];
  const dx = B.x - A.x; const dy = B.y - A.y; const len = Math.hypot(dx, dy) || 1; const ux = dx / len; const uy = dy / len;
  const ea = Math.min(len * 0.3, coreOf(a) * 8 * 0.7); const eb = Math.min(len * 0.3, coreOf(b) * 8 * 0.7);
  const sx = A.x + ux * ea; const sy = A.y + uy * ea; const tx = B.x - ux * eb; const ty = B.y - uy * eb;
  const L = Math.hypot(tx - sx, ty - sy); const nx = -uy; const ny = ux;
  let seed = (Math.min(a, b) * 73856093) ^ (Math.max(a, b) * 19349663); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  if (sea) { const bow = (rnd() - 0.5) * L * 0.25; const mx = (sx + tx) / 2 + nx * bow; const my = (sy + ty) / 2 + ny * bow; return `M${sx.toFixed(0)} ${sy.toFixed(0)} Q${mx.toFixed(0)} ${my.toFixed(0)} ${tx.toFixed(0)} ${ty.toFixed(0)}`; }
  const amp = Math.min(L * 0.07, 150); const f1 = 1 + Math.floor(rnd() * 2); const f2 = 2 + Math.floor(rnd() * 3); const p1 = rnd() * 6.28; const p2 = rnd() * 6.28;
  const N = Math.max(6, Math.round(L / 160)); const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N; const env = Math.sin(Math.PI * t);
    const off = amp * env * (0.65 * Math.sin(2 * Math.PI * f1 * t + p1) + 0.35 * Math.sin(2 * Math.PI * f2 * t + p2));
    pts.push([sx + (tx - sx) * t + nx * off, sy + (ty - sy) * t + ny * off]);
  }
  // A smooth curve through the points (Catmull-Rom as cubic Beziers).
  let d = `M${pts[0][0].toFixed(0)} ${pts[0][1].toFixed(0)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]; const q1 = pts[i]; const q2 = pts[i + 1]; const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(q1[0] + (q2[0] - p0[0]) / 6).toFixed(0)} ${(q1[1] + (q2[1] - p0[1]) / 6).toFixed(0)} ${(q2[0] - (p3[0] - q1[0]) / 6).toFixed(0)} ${(q2[1] - (p3[1] - q1[1]) / 6).toFixed(0)} ${q2[0].toFixed(0)} ${q2[1].toFixed(0)}`;
  }
  return d;
}
// Roads in full when a settlement is highlighted (hovered, picked or ringed); faint otherwise.
let roadHover = null;
// The region you've clicked (or that a choice is about) shows its open building spaces.
let viewPick = null;
function syncPicked() {
  const sel = new Set([viewPick, ringAt, ...((pending && pending.prompt.focus) || [])].filter((x) => x !== null && x !== undefined));
  for (const g of document.querySelectorAll('#dyn .clr')) g.classList.toggle('sel', sel.has(+g.dataset.clearing));
}
// What each building and token does, for its tooltip (Root words: txH turns them into the Witcher's).
const PIECE_HELP = {
  sawmill: ['Sawmill', 'Makes one wood here every Birdsong. Wood pays for new buildings, carried through connected clearings the Marquise rule.'],
  workshop: ['Workshop', 'Gives the Marquise one crafting pip of this clearing\'s suit each turn, and scores when built.'],
  recruiter: ['Recruiter', 'Recruit puts a warrior here. More recruiters mean more cards each Evening.'],
  keep: ['The Keep', 'The Marquise\'s seat. Warriors removed elsewhere can return here by spending a matching card (Field Hospitals), and nobody else can place pieces in this clearing.'],
  wood: ['Wood', 'Waiting to be spent on Marquise buildings.'],
  roost: ['Roost', 'The Eyrie score for their roosts every Evening, recruit here and craft here. Lose them all and the Decree falls apart.'],
  symp: ['Sympathy', 'Scores when placed and gives the Alliance a crafting pip. Revolts start from sympathy. Removing it costs the remover a card (Outrage).'],
  base: ['Base', 'Where the Alliance recruit and train officers. Losing one costs supporters of its suit.'],
  trade: ['Trading house', 'The Guilds score for each one they open, pay dividends once they have one, and recruit and craft here.'],
  temple: ['Temple', 'Holy ground: the Church rule this region whoever has more soldiers. They craft and recruit here, and a rite scores 1 VP for each temple of its type.'],
  citadel: ['Forge', 'Mahakam score when they build one, and each forge sends another dwarf into the Deep Halls every Dawn. Losing one sends their dearest elder home.'],
  market: ['Trading hall', 'Mahakam score when they build one, craft here and draw a card more each Dusk for each; the Banker pays out for every hall.'],
  shaft: ['Shaft', 'A way in and out of Mahakam\'s Deep Halls: dwarves rise here or go down here.'],
  longhall: ['Longhall', 'Skellige score for each new one, recruit here every Dawn and craft here.'],
  fire: ['Raiding fire', 'Every Dawn it may spread to a neighbouring region and burn an enemy building there.'],
  raider: ['Raiders', 'Anyone but Skellige setting sail from this port pays Skellige a card or fights the Raiders.'],
  hold: ['The Great Gate of Mahakam', 'Mahakam\'s home under the mountains. It can never be destroyed and gives no points, but the dwarves will always fight to hold this region.'],
  jarl: ['The Jarl', 'Counts as two soldiers for rule and fights as two more. He can\'t be killed: left alone with enemies he goes home to Kaer Trolde.'],
};
function pieceTip(spec, cid) {
  const [k, t, f] = spec.split(':'); const W2 = THEME.id === 'witcher';
  if (k === 'lair') {
    const L = S && (S.lairs || []).find((x) => x.id === +t); if (!L) return '';
    const per = MONSTERS[L.t].vp ?? (MONSTERS[L.t].rare ? 2 : 1);
    const how = L.at.k === 'f' ? 'The Witcher can go into the wilds after them (a boot and a sword from a settlement next door).' : `The Witcher can hunt it from ${esc(cname(L.at.a))} or ${esc(cname(L.at.b))} (a sword).`;
    return `<div class="tip-h">${esc(lairName(L))} · ${esc(lairWhere(L))}</div><div>A lair: they never leave it or attack anyone. ${how} ${per} VP for each one slain${L.hp < monsterHP(L) ? ' (the front one is wounded)' : ''}.</div>`;
  }
  if (k === 'court') { const r = courtOf(t); return r ? `<div class="tip-h">${esc(r.title)} · ${esc(r.seat)}</div><div>${esc(r.note)}</div>` : ''; }
  if (k === 'space') return `<div class="tip-h">Open building space</div><div>A building can go here.</div>`;
  if (t === 'ruin') return txH(`<div class="tip-h">Ruin</div><div>${W2 ? 'The Witcher can search it for an item. From round 3, monsters may crawl out of ruins nobody has searched.' : 'An item lies hidden in it for the Vagabond to find.'}</div>`);
  if (t === 'fort') return `<div class="tip-h">${esc(FORT[f] || 'Fort')}${f && FACTIONS[f] ? ` · ${esc(FACTIONS[f].short)}` : ''}</div><div>Bought from the treasury: its defenders deal one hit more. It falls like any token once they are gone.</div>`;
  let [name, text] = PIECE_HELP[t] || [];
  if (!name) return '';
  if (t === 'keep' && W2) { name = 'The Imperial Palace'; text = 'Nilfgaard\'s seat. Soldiers lost elsewhere can return here by spending a matching card, and nobody else can place pieces in this region.' + (S && S.opts && S.opts.palaceFixed ? ' Part of the city itself: it can never be destroyed.' : ''); }
  if (S && S.opts && S.opts.map === 'continent' && f === 'marquise' && (t === 'recruiter' || t === 'keep')) text += ' A fort: soldiers defending here deal one hit more.';
  void cid;
  return txH(`<div class="tip-h">${esc(name)}${f && FACTIONS[f] ? ` · ${esc(FACTIONS[f].short)}` : ''}</div><div>${esc(text)}</div>`);
}
// The hammer over a building space: your faction's colour (a pale one when watching).
function myColour() { const p = S && S.players.find(mine); return p ? FACTIONS[p.f].color : '#f3ead7'; }
function syncRoads() {
  if (!CONT()) { syncPicked(); return; }
  const on = new Set([roadHover, ringAt, ...((pending && pending.prompt.focus) || [])].filter((x) => x !== null && x !== undefined));
  for (const g of document.querySelectorAll('#ground .rd')) g.classList.toggle('on', on.has(+g.dataset.a) || on.has(+g.dataset.b));
  syncPicked();
}
// Suit badges, on top of everything: at the start of each settlement's name, on the name's curve.
function drawSigns() {
  if (THEME.id !== 'witcher') { $('signs').innerHTML = ''; return; }
  let h = '';
  for (const c of CLEARINGS) {
    const rr = nameRadius(c.id); const t = document.querySelector(`#names textPath[href="#arc${c.id}"]`);
    const txt = t && t.parentNode; const fs = txt ? parseFloat(getComputedStyle(txt).fontSize) || 80 : 80;
    let L = 0; try { L = txt ? txt.getComputedTextLength() : 0; } catch (_) { L = 0; }
    if (!L) L = (THEME.names[c.id] || '').length * fs * 0.62;
    const r = rr + fs * 0.34; const a = -Math.PI / 2 - L / 2 / rr - (fs * 0.95) / r; // just before the first letter
    const bx = c.x + Math.cos(a) * r; const by = c.y + Math.sin(a) * r; const k = CONT() ? 1.05 : 1;
    h += `<g class="sign" data-c="${c.id}" transform="translate(${bx.toFixed(0)},${by.toFixed(0)})"><g class="bsc"><circle cx="0" cy="0" r="${66 * k}" fill="${SUITC[c.suit]}" stroke="#1a140d" stroke-width="${12 * k}"/>${useIcon(c.suit, 0, 0, 84 * k, '#efe4c6')}</g></g>`;
  }
  $('signs').innerHTML = h;
}
let stopScenery = null; let sceneryFor = null;
function mountScenery() {
  if (sceneryFor === THEME.map) { drawGround(); fitWoods(); return; }
  if (stopScenery) stopScenery();
  const old = $('woods'); const fresh = old.cloneNode(false); old.replaceWith(fresh); // a clean canvas
  $('worldbg').classList.toggle('hidden', !CONT()); fresh.classList.toggle('hidden', CONT());
  stopScenery = (CONT() ? mountContinent : THEME.id === 'witcher' ? (cv) => mountWitcherMap(cv, curSeason() || 'summer') : mountTrees)(fresh) || null;
  sceneryFor = THEME.map;
  drawGround(); fitWoods();
}
// The campaign's scenery is the world map itself, drawn by its own renderer (world/main.js) on a
// canvas behind the board, following the camera every frame (read from #cam's live transform, so
// it keeps step through camera glides too). Loaded only when a campaign is played.
let WORLD = null; let worldBox = null;
function worldView() {
  if (!worldBox) return null;
  const t = getComputedStyle($('cam')).transform; const m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : { a: 1, e: 0, f: 0 };
  const { sc, ox, oy } = worldBox;
  return { x: C_ORIGIN.x + (-m.e / m.a - ox) / sc / C_K, y: C_ORIGIN.y + (-m.f / m.a - oy) / sc / C_K, s: m.a * sc * C_K };
}
function mountContinent() {
  let alive = true;
  // Until the first season is painted (about 2 s on a first visit, half a second from the cache) the board
  // would float over black as bare roads and badges, so it waits under a "Drawing the Continent" slip.
  document.body.classList.add('mapwait');
  const ready = () => document.body.classList.remove('mapwait');
  import('../world/main.js').then((w) => {
    if (!alive) return; WORLD = w;
    // the ring of spots round each settlement keeps its pieces off the sea (campaign/layout.js)
    if (w.isSea) { cUseSea((x, y) => w.isSea(x / C_K + C_ORIGIN.x, y / C_K + C_ORIGIN.y)); BRZ.clear(); if (S && CONT()) render(); }
    w.init({ canvas: $('worldbg'), view: worldView, season: curSeason() || 'spring', onReady: ready }); }).catch(ready);
  setTimeout(ready, 15000); // never leave the board hidden for good
  mountDaylight({ before: $('worldbg'), after: $('cam'), view: daylightView, want: dayWanted, houses: () => (WORLD && WORLD.liveSpots ? WORLD.liveSpots() : null), origin: C_ORIGIN, k: C_K, mapW: MAP_W, mapH: MAP_H });
  fitWoods();
  return () => { alive = false; ready(); stopDaylight(); if (WORLD) WORLD.stop(); WORLD = null; };
}
// ---------- Time of day (campaign): dawn, day and dusk follow each turn's Birdsong, Daylight and Evening ----------
// Shown for every faction on Watch and Fast, for human players only on Instant (and always online and in
// replays, as those turns play in full). The intro plays at dawn and the outro at dusk.
const PART = { Birdsong: 'dawn', Daylight: 'day', Evening: 'dusk' };
let dayForce = null; // 'dawn' or 'dusk' through the intro and outro
function dayShown(p) { return !!p && (mine(p) || !!REPLAY || (ONLINE && p.human) || (delayFor(p) > 0 && !skipping)); } // Watch and Fast: every faction; Instant: yours only
function dayWanted() {
  const season = curSeason() || 'spring';
  let w;
  if (dayForce) w = { part: dayForce, season, on: true };
  else if (!S || S.phase !== 'play' || !S.ts) w = { part: 'day', season, on: false };
  else w = { part: PART[S.ts.phase] || 'day', season, on: dayShown(S.players[S.cur]) };
  setDayPart(w.on ? w.part : 'day', season);
  return w;
}
function daylightView() {
  if (!worldBox) return null;
  const t = getComputedStyle($('cam')).transform; const m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : { a: 1, e: 0, f: 0 };
  return { a: m.a, e: m.e, f: m.f, ...worldBox };
}
const setSeasonArt = (name, ms) => (CONT() ? (WORLD ? WORLD.setSeason(name) : Promise.resolve()) : setWitcherSeason(name, ms));
const seasonArt = () => (CONT() ? (WORLD ? WORLD.currentSeason() : null) : getWitcherSeason());
function useTheme(id, map, cmap) { applyTheme(id, map, cmap); applyCursors(id === 'witcher' ? 'witcher' : 'root'); setCardNames(Object.values(CARD_INFO).map((c) => c.name)); drawIconDefs(); mountScenery(); document.body.classList.toggle('witcher', THEME.id === 'witcher'); document.body.classList.toggle('cont', CONT()); setSoundTheme(THEME.id);
  $('btnAmb').title = THEME.id === 'witcher' ? 'Ambience (crows and distant bells) on or off' : 'Woodland ambience (birdsong) on or off';
  for (const b of ['btnGuide', 'btnGuideSetup']) $(b).classList.toggle('hidden', !(THEME.id === 'witcher')); }

// ---------- Faction guides ----------
const DIP_GUIDE = ['Once you reach 100 Prestige you can send envoys, two a Day: the Diplomacy action opens the leader screen, with your ruler and theirs face to face.', 'Put anything on the table both ways: cards (the least useful in hand), coin, a truce for 3 rounds, an alliance, or a war pact that sends them against a third faction for 3 rounds (march with them, or just pay them: a bribe).', 'Their mood counts: sworn ties, alliances, soldiers you have killed and buildings you have burned (grievances fade each round), and gifts. Asking for something for nothing is a demand for tribute, which only fear will win.', 'The deal costs Prestige when it is struck: 2, plus 2 for a truce, 3 for an alliance, 4 for a war pact and 2 for tribute. A refused envoy costs 1. "What would it take?" adds what they want.', 'The bots use it too: anyone close to completing a Conquest will find others paid to march against them. They haggle, may refuse you, and if they do will say what would change their mind.', 'Spend Prestige (once a Day each): hire sellswords (6, three soldiers where you rule or have a building), stir unrest (5, up to two of a rival\'s soldiers desert a settlement it rules beside your pieces), or, for the witchers, ransom Ciri from the Hunt (8).'];
function guideHTML(f) {
  const g = GUIDES[f];
  const li = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const rules = (a) => a.map(([n, t]) => `<p class="gd-rule"><b>${esc(n)}.</b> ${esc(t)}</p>`).join('');
  let h = `<h2 style="color:${FACTIONS[f].color === '#2e2d35' ? '#2a2830' : FACTIONS[f].color}">${esc(g.title)}</h2><p class="gd-tag">${esc(g.tag)}. ${esc(g.who)}</p>`;
  const qOn = CONT() && (S && S.phase !== 'setup' ? questsOn(S) : pick.quests);
  if (!qOn) h += `<p class="gd-rule"><b>Winning.</b> ${esc(WIN_GUIDE.replace('35 VP', CONT() ? `${RULES.winVP} VP (the campaign)` : `${(S && S.phase !== 'setup' && S.opts && S.opts.winVP) || pick.len || RULES.winVP} VP (set by the game length)`))}</p>`;
  if (qOn) h += `<h4>Your goal (quests)</h4>${li(questGuide(f))}<h4>Diplomacy</h4>${li(DIP_GUIDE)}`;
  const cg = CONT() && g.campaign; // the campaign's own setup and scoring, where they differ
  h += `<h4>Setup${cg && cg.setup ? ' (campaign)' : ''}</h4>${li((cg && cg.setup) || g.setup)}`;
  if (g.witchers) h += `<h4>Witchers</h4>${rules(g.witchers)}`;
  h += `<h4>How you score</h4>${li((cg && cg.score) || g.score)}<h4>Special rules</h4>${rules(CONT() ? g.rules.filter(([n]) => n !== 'Short wars') : g.rules)}`;
  h += `<h4>Your turn</h4><div class="gd-ph">${Object.entries(g.turn).map(([k, v]) => `<div>${k}</div><div>${li(v)}</div>`).join('')}</div>`;
  if (cg && cg.turn) h += `<h4>In the campaign</h4>${li(cg.turn)}`;
  const CHOME = { mahakam: ['The Great Gate of Mahakam stands in the Mahakam Mountains: it marks your home, can never be destroyed and gives no points.', 'A small faction: 22 dwarves in all.'], alliance: ['Where you rise, Dol Blathanna or Brokilon, is picked on the setup screen.'], eyrie: ['A road runs from Tretogor to Oxenfurt.'], marquise: ['A road runs south from Vizima to Brugge.'], guilds: ['A small faction: 18 sellswords in all.'], church: ['A small faction: 26 of the Faithful in all.'] };
  if (CONT() && CHOME[f]) h += `<h4>${cg && cg.turn ? 'Also in the campaign' : 'In the campaign'}</h4>${li(CHOME[f])}`;
  // The campaign's three approved rules also hold on the Northern Realms map (new games from Dec 2026).
  const rr = !CONT() && THEME.id === 'witcher' && (S && S.opts && S.phase !== 'setup' ? !!S.opts.realmsRules : true);
  const RRULES = { marquise: 'Imperial forts: your soldiers defending a settlement with barracks or the Imperial Palace deal one hit more.', eyrie: 'A Political Coup costs you at most 3 VP.' };
  if (rr && RRULES[f]) h += `<h4>Also on this map</h4>${li([RRULES[f]])}`;
  if (g.unrest) h += `<h4>${THEME.id === 'witcher' ? 'Political Coup' : 'Unrest'}</h4><p class="gd-rule">${esc(g.unrest)}</p>`;
  if (g.leaders) h += `<h4>Leaders</h4>${rules(g.leaders)}`;
  h += `<div class="gd-two"><div><h4>Playing as them</h4>${li(g.as)}</div><div><h4>Playing against them</h4>${li(g.against)}</div></div>`;
  h += `<h4>Deals (any faction, once per Day each)</h4>${rules(DEALS_GUIDE)}`;
  if (CONT() || (S && S.opts && S.opts.alliances)) h += `<h4>Alliances (campaign)</h4>${rules(ALLIANCE_GUIDE)}`;
  // In the campaign the Witcher doesn't answer for others' losses to monsters (js/proposals.js, witcherNoLoss).
  h += `<h4>Monsters</h4>${rules(CONT() ? MONSTER_GUIDE.map(([n, t]) => [n, t.replace(/ But the realm holds him to account:[^.]*\./, '')]) : MONSTER_GUIDE)}`;
  if (CONT()) h += `<h4>The Wild Hunt (campaign winters)</h4>${rules(HUNT_GUIDE)}`;
  if (CONT() || (S && treasuryOn(S))) h += treasuryGuide(f);
  return h;
}
// The treasury section of a campaign guide: the faction's coin, what it buys, and its three upgrades.
function treasuryGuide(f) {
  const rules = (a) => a.map(([n, t]) => `<p class="gd-rule"><b>${esc(n)}.</b> ${esc(t)}</p>`).join('');
  const cw = COIN[f]; const W = f === 'vagabond';
  const rows = [['Income', W ? `${treasT().witcher} ${cw} every Dawn.` : `${treasT().income} ${cw} every Dawn, plus 1 for every two ${CONT() ? 'regions' : 'settlements'} you rule (up to ${treasT().regionCap} more).${f === 'guilds' ? ' Your crowns are your trading coin, so spending them lowers your dividends.' : ` You can hold up to ${treasT().cap}.`}`],
    W ? ['Blacksmith', `${treasT().reinforce} ${cw}: repair and refresh two items.`] : [LEVY[f], `${treasT().reinforce} ${cw}: ${treasT().reinforceN} soldiers from your supply in a region you rule, or where you have a building or fort.`]];
  if (!W) rows.push([`${FORT[f]} (a fort)`, `${treasT().fort} ${cw}: a fort token in a region you rule, up to ${treasT().forts} on the map. Your soldiers defending there deal one hit more. It falls like any token once its defenders are gone.`]);
  rows.push(['Upgrades', `${treasT().ups.join(', then ')} ${cw}, each bought once, one a turn:`]);
  for (const [, name, , text] of UPGRADES[f] || []) rows.push([name, text]);
  return `<h4>Treasury (${cw})</h4><p class="gd-rule">Each kind of purchase once a Day, under Treasury in your actions.</p>${rules(rows)}`;
}
function openGuide(f) {
  if (!GUIDES[f]) f = 'marquise';
  const tabs = GUIDE_ORDER.filter((k) => CONT() || BASE.includes(k)).map((k) => `<button data-g="${k}" class="${k === f ? 'on' : ''}" style="${k === f ? `color:${FACTIONS[k].color === '#2e2d35' ? '#2a2830' : FACTIONS[k].color}` : ''}">${esc(GUIDES[k].title)}</button>`).join('');
  $('guideBody').innerHTML = `<div class="gd-tabs">${tabs}<button class="gd-x" data-g="x" title="Close">✕</button></div><div class="gd-body">${guideHTML(f)}</div>`;
  $('guideBody').scrollTop = 0;
  $('guide').classList.remove('hidden');
}
$('guide').addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]');
  if (b) { if (b.dataset.g === 'x') $('guide').classList.add('hidden'); else openGuide(b.dataset.g); }
  else if (e.target.id === 'guide') $('guide').classList.add('hidden');
});
$('btnGuide').addEventListener('click', () => { const me = S && S.players && S.players.find(mine); menuOpen(false); openGuide(me ? me.f : 'marquise'); });
$('btnGuideSetup').addEventListener('click', () => openGuide(pick.me && pick.me !== 'spectate' ? pick.me : 'marquise'));
const pathBetween = (a, b) => (CONT() ? roadPoints(a, b) : THEME.id === 'witcher' ? witcherPathBetween(a, b) : rootPath(a, b));
// The campaign: the points along the drawn road (or sea lane) from a to b, centre to centre, so
// soldiers walk the same winding road you see. Sampled from the road's curve once and kept.
const ROUTES = new Map();
onCampaignMap(() => ROUTES.clear());
function roadPoints(a, b) {
  const key = Math.min(a, b) + ',' + Math.max(a, b);
  if (!ROUTES.has(key)) {
    const pr = PATHS.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const A = CLEARINGS[a]; const B = CLEARINGS[b];
    if (!pr) ROUTES.set(key, { from: Math.min(a, b), pts: [] });
    else {
      const sea = seaPath(pr[0], pr[1]);
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', roadD(pr[0], pr[1], sea));
      const L = el.getTotalLength(); const n = Math.max(8, Math.round(L / 60)); const pts = [];
      for (let i = 0; i <= n; i++) { const q = el.getPointAtLength((L * i) / n); pts.push([q.x, q.y]); }
      ROUTES.set(key, { from: pr[0], pts });
    }
    void A; void B;
  }
  const r = ROUTES.get(key); const A = CLEARINGS[a]; const B = CLEARINGS[b];
  const mid = r.from === a ? r.pts : r.pts.slice().reverse();
  return [[A.x, A.y], ...mid, [B.x, B.y]];
}

// Keep the tree canvas exactly under the SVG's drawing area. Both sit in #cam, so layout
// sizes (not screen rects, which include the camera zoom) decide where the canvas goes.
// The board fits between the two HUD columns (vl..vl+vw across), so no settlement sits under them;
// the scenery canvas runs on behind the columns.
function sideInsets() {
  const L = $('bbar'); const R = $('rbar'); const W = $('mapWrap').getBoundingClientRect();
  if (!L || !R || !S || !W.width) return { l: 0, r: 0 };
  return { l: Math.max(0, L.getBoundingClientRect().right - W.left + 8), r: Math.max(0, W.right - R.getBoundingClientRect().left + 8) };
}
// The Witcher map fills the screen: the scenery (board plus the sea, mountains and snow round it) covers the
// frame and the HUD columns sit over the coast and the mountains, with the whole board still in view.
// Root has no such margin, so its board is fitted between the columns instead.
function mapBox() {
  const cam = $('cam'); const cw = cam.clientWidth; const ch = cam.clientHeight;
  const { l, r } = sideInsets(); const vw = Math.max(100, cw - l - r);
  if (THEME.id === 'witcher') {
    const P = scenePad(); const WW = MAP_W + P.l + P.r; const WH = MAP_H + P.t + P.b;
    const sc = Math.min(Math.max(cw / WW, ch / WH), Math.min(cw / MAP_W, ch / MAP_H) * 1.03); // may trim a sliver of the board's top and bottom on very wide screens
    return { cw, ch, sc, ox: (cw - MAP_W * sc) / 2, oy: (ch - MAP_H * sc) / 2, vl: l, vw, pad: P };
  }
  const sc = Math.min(vw / MAP_W, ch / MAP_H);
  return { cw, ch, sc, ox: l + (vw - MAP_W * sc) / 2, oy: (ch - MAP_H * sc) / 2, vl: l, vw, pad: scenePad() };
}
function fitWoods() {
  const { sc, ox, oy } = mapBox();
  const c = $('woods');
  // The Witcher scenery runs on past the board, so it fills the screen whatever its shape.
  const P = scenePad();
  c.style.width = `${(MAP_W + P.l + P.r) * sc}px`; c.style.height = `${(MAP_H + P.t + P.b) * sc}px`;
  c.style.left = `${ox - P.l * sc}px`; c.style.top = `${oy - P.t * sc}px`;
  const cm = $('cam'); const wb = $('worldbg'); worldBox = { sc, ox, oy };
  wb.style.left = cm.offsetLeft + 'px'; wb.style.top = cm.offsetTop + 'px'; wb.style.width = cm.clientWidth + 'px'; wb.style.height = cm.clientHeight + 'px';
  placeLike({ left: cm.offsetLeft, top: cm.offsetTop, width: cm.clientWidth, height: cm.clientHeight });
  const m = $('map'); m.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`); m.style.width = `${MAP_W * sc}px`; m.style.height = `${MAP_H * sc}px`; m.style.left = `${ox}px`; m.style.top = `${oy}px`;
  camApply(false);
}
new ResizeObserver(fitWoods).observe($('mapWrap'));
// Keep the prompt just above the bottom bar, however tall the bar grows.
// The board is framed between the HUD columns, so refit when either changes width.
{ let lw = 0; let rw = 0; new ResizeObserver(() => { const a = $('bbar').offsetWidth; const b = $('rbar').offsetWidth; if (a !== lw || b !== rw) { lw = a; rw = b; fitWoods(); } }).observe($('bbar')); new ResizeObserver(() => fitWoods()).observe($('rbar')); }
window.addEventListener('resize', fitWoods);

// ---------------- Camera ----------------
// On bot turns the camera glides and zooms to whatever is happening (a march, a battle,
// a new building), then pulls back to the whole map when it's your turn. Off for Instant.
let camOn = true;
try { camOn = localStorage.getItem('woodland-cam') !== '0'; } catch (_) { /* ignore */ }
let cam = { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 }; // zoom and the map point at the centre of the view
let camAuto = false; // true when the bots moved the camera, false when you did
function camTransform(v) {
  const { cw, ch, sc, ox, oy, vl, vw, pad } = mapBox();
  const z = v.z;
  // Aim at the middle of the strip between the columns, but only keep the edge of the world (the scenery,
  // or Root's board) from coming into the frame, so the camera can bring any settlement out from under the HUD.
  const fit = (v0, view, aim, off, len, c, pa, pb) => {
    const wOff = off - pa * sc; const wLen = len + pa + pb; const lo = z * wOff; const span = z * wLen * sc;
    if (span <= view) return v0 + (view - span) / 2 - lo; // smaller than the frame: keep it centred
    const t = aim - z * (off + c * sc);
    return Math.min(v0 - lo, Math.max(v0 + view - lo - span, t));
  };
  return { tx: fit(0, cw, vl + vw / 2, ox, MAP_W, v.cx, pad.l, pad.r), ty: fit(0, ch, ch / 2, oy, MAP_H, v.cy, pad.t, pad.b), z };
}
function camApply(glideMs) {
  const el = $('cam');
  const { tx, ty, z } = camTransform(cam);
  if (glideMs) { el.style.setProperty('--camt', `${glideMs}ms`); el.classList.add('glide'); } else el.classList.remove('glide');
  // Keep the centre on what's actually shown, so a drag past the edge doesn't build up slack.
  const { ch, sc, ox, oy, vl, vw } = mapBox();
  if (sc > 0 && z > 1) { cam.cx = (vl + vw / 2 - tx) / (z * sc) - ox / sc; cam.cy = (ch / 2 - ty) / (z * sc) - oy / sc; }
  $('camReset').classList.toggle('hidden', z <= 1.01);
  el.style.transform = z === 1 && Math.abs(tx) < 0.5 && Math.abs(ty) < 0.5 ? '' : `translate(${tx}px,${ty}px) scale(${z})`;
  el.style.setProperty('--bz', (1 / Math.pow(z, 0.75)).toFixed(3)); // suit badges stay about the same size on screen
  { const fk = CONT() ? 2.6 : 1.3; el.style.setProperty('--fz', Math.min(fk, Math.max(1, fk / z)).toFixed(3)); } // campaign flags grow as you zoom out, so who owns what still reads
  el.classList.toggle('far', CONT() && z < 1.6); // the campaign's names only show once you zoom in (too small to read further out)
}
// Frame a set of map points (clearings, forests) with room around them.
async function camTo(pts, glide) {
  if (!camOn || !pts.length) return;
  const pad = 620;
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const x1 = Math.min(...xs) - pad; const x2 = Math.max(...xs) + pad;
  const y1 = Math.min(...ys) - pad; const y2 = Math.max(...ys) + pad;
  const { ch, sc, vl, vw } = mapBox();
  const z = Math.max(1, Math.min(FOLLOW_ZOOM(), vw / ((x2 - x1) * sc), ch / ((y2 - y1) * sc)));
  const next = { z, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
  // Already showing all of it at a similar zoom? Then hold still rather than nudge.
  const cur = camTransform(cam); const { ox, oy } = mapBox();
  const inView = (x, y) => { const px = cur.tx + cur.z * (ox + x * sc); const py = cur.ty + cur.z * (oy + y * sc); return px > vl && py > 0 && px < vl + vw && py < ch; };
  camAuto = true;
  if (cam.z > 1.05 && Math.abs(cam.z - z) < 0.45 && inView(x1, y1) && inView(x2, y2)) return;
  cam = next;
  camApply(glide);
  await sleep(glide);
}
// Your own choices: once you've picked a clearing (or the choice is a set of clearings), frame it and
// where it can go. Back at the action menu, or after a tap on empty map, the camera pulls back out.
function promptPoints(prompt) {
  if (!prompt || isTop(prompt)) return [];
  const ids = new Set(prompt.focus || []);
  if (prompt.cid !== undefined && prompt.cid !== null && CLEARINGS[prompt.cid]) ids.add(prompt.cid); // e.g. an ambush: where the attack is
  const withHidden = !!(prompt.focus && prompt.focus.length); // after tapping your warriors, every glowing glade counts
  for (const o of prompt.options) if ((withHidden || !o.hidden) && o.clearing !== undefined && o.clearing !== null) ids.add(o.clearing);
  if (!ids.size) return [];
  const pts = [...ids].map((id) => [CLEARINGS[id].x, CLEARINGS[id].y]);
  for (const o of prompt.options) if (o.forest !== undefined && o.forest !== null && FORESTS[o.forest]) pts.push([FORESTS[o.forest].x, FORESTS[o.forest].y]);
  return pts;
}
async function humanCam(prompt) {
  // Already zoomed in and you pick another settlement: just pan across to centre it, keeping the zoom.
  const pick = prompt && !isTop(prompt) && prompt.focus && prompt.focus.length ? prompt.focus[prompt.focus.length - 1] : null;
  if (pick !== null && CLEARINGS[pick] && camOn && !quiet() && cam.z > 1.05) {
    const c = CLEARINGS[pick];
    if (Math.hypot(c.x - cam.cx, c.y - cam.cy) > 40) { cam = { z: cam.z, cx: c.x, cy: c.y }; camAuto = true; camApply(420); await sleep(420); }
    return;
  }
  const pts = promptPoints(prompt);
  if (pts.length && camOn && !quiet()) { await camTo(pts, 450); return; }
  // Picking a card from your hand (a battle card, an ambush, a cost) is part of what's happening where the
  // camera already is: keep the view, so the action carries on there afterwards.
  if (prompt && !isTop(prompt) && prompt.options.some((o) => o.card !== undefined && o.card !== null)) return;
  if (camAuto) await camHome();
}
async function camHome(glide = 500) {
  camAuto = false;
  if (cam.z === 1) return;
  cam = { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
  camApply(glide);
  if (glide) await sleep(glide);
}
function drawCam() {
  $('btnCam').innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${camOn ? '#f3ead7' : '#6f7d70'}" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 5V1.5H5M11 1.5h3.5V5M14.5 11v3.5H11M5 14.5H1.5V11"/><circle cx="8" cy="8" r="2.6"/></svg>`;
  $('btnCam').classList.toggle('off', !camOn);
}
$('btnCam').addEventListener('click', () => {
  camOn = !camOn;
  try { localStorage.setItem('woodland-cam', camOn ? '1' : '0'); } catch (_) { /* ignore */ }
  if (!camOn) camHome(400);
  drawCam();
});
drawCam();
$('camReset').innerHTML = '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="#f3ead7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2H2v4M10 2h4v4M14 10v4h-4M2 10v4h4"/></svg>';
$('camReset').addEventListener('click', (e) => { e.stopPropagation(); camHome(300); });

// Pinch or scroll to zoom the map yourself, drag to look around. A drag never counts as a tap.
{
  const wrap = $('mapWrap'); const ptrs = new Map(); let g = null; let swallow = false;
  const local = (x, y) => { const r = wrap.getBoundingClientRect(); const c = $('cam'); return [x - r.left - c.offsetLeft, y - r.top - c.offsetTop]; };
  const mapAt = ([px, py]) => { const { sc, ox, oy } = mapBox(); const t = camTransform(cam); return [((px - t.tx) / t.z - ox) / sc, ((py - t.ty) / t.z - oy) / sc]; };
  const zoomAbout = (z, anchor, at) => {
    const { ch, sc, vl, vw } = mapBox();
    z = Math.max(1, Math.min(MAX_ZOOM(), z));
    cam = { z, cx: anchor[0] - (at[0] - (vl + vw / 2)) / (z * sc), cy: anchor[1] - (at[1] - ch / 2) / (z * sc) };
    camAuto = false; camApply(0);
  };
  const mid = () => { const [a, b] = [...ptrs.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  wrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#camReset') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    ptrs.set(e.pointerId, local(e.clientX, e.clientY));
    if (ptrs.size === 2) { const m = mid(); g = { k: 'pinch', d0: dist(), z0: cam.z, anchor: mapAt(m) }; }
    else if (ptrs.size === 1) g = { k: 'pan', start: ptrs.get(e.pointerId), cx: cam.cx, cy: cam.cy, moved: false };
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !g) return;
    ptrs.set(e.pointerId, local(e.clientX, e.clientY));
    if (g.k === 'pinch' && ptrs.size === 2) { zoomAbout(g.z0 * dist() / g.d0, g.anchor, mid()); swallow = true; return; }
    if (g.k === 'pan') {
      const p = ptrs.get(e.pointerId); const dx = p[0] - g.start[0]; const dy = p[1] - g.start[1];
      if (!g.moved && Math.hypot(dx, dy) < 9) return;
      if (cam.z <= 1) return;
      g.moved = true; swallow = true; document.body.classList.add('panning');
      const { sc } = mapBox();
      cam = { z: cam.z, cx: g.cx - dx / (cam.z * sc), cy: g.cy - dy / (cam.z * sc) };
      camAuto = false; camApply(0);
    }
  });
  const up = (e) => {
    if (!ptrs.delete(e.pointerId)) return;
    if (ptrs.size === 1 && g && g.k === 'pinch') { const p = [...ptrs.values()][0]; g = { k: 'pan', start: p, cx: cam.cx, cy: cam.cy, moved: true }; }
    else if (!ptrs.size) { g = null; document.body.classList.remove('panning'); setTimeout(() => { swallow = false; }, 0); }
  };
  wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up); wrap.addEventListener('pointerleave', up);
  wrap.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);
  wrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    const at = local(e.clientX, e.clientY);
    zoomAbout(cam.z * Math.exp(-e.deltaY * 0.0015), mapAt(at), at);
  }, { passive: false });
}

// ---------------- Rendering ----------------
function hotSets() {
  const hc = new Map(); const hf = new Map(); const hk = new Map();
  if (!pending) return { hc, hf, hk };
  for (const o of pending.prompt.options) {
    if (o.clearing !== undefined && o.clearing !== null) { if (!hc.has(o.clearing)) hc.set(o.clearing, []); hc.get(o.clearing).push(o.id); }
    if (o.forest !== undefined && o.forest !== null) hf.set(o.forest, o.id);
    if (o.card !== undefined && o.card !== null) hk.set(o.card, o.id);
  }
  return { hc, hf, hk };
}
// Card choices that are cards in your hand (so the fan shows them).
function handHot() {
  const { hk } = hotSets(); const me = S && S.players.find(mine);
  return new Map([...hk].filter(([id]) => me && me.hand.some((c) => c.id === id)));
}

function meeple(x, y, f, n, size = 190) {
  return `<g class="pc">${useIcon('meeple', x, y, size + 26, '#fff')}${useIcon('meeple', x, y, size, FACTIONS[f].color)}${n > 1 ? `<text x="${x}" y="${y + 40}" class="cnt">${n}</text>` : ''}</g>`;
}
// A group of walking warrior sprites. Up to 6 figures are drawn; bigger stacks get a count badge.
const BODY_W = 160; const MAX_FIGS = 6; const GAP = 96; // spacing is the same for both sprite sets
// Witcher figures are drawn smaller (Matthew, Dec 2026) so they don't hide the settlements: each
// sprite pixel is 5 map units instead of 8, still at least a screen pixel on a laptop at full view.
const figK = () => (THEME.id === 'witcher' ? 0.62 : 1);
function figSpots(n) {
  const k = Math.min(n, MAX_FIGS);
  const back = k > 3 ? k - 3 : 0; const front = k - back;
  const spots = [];
  for (let i = 0; i < back; i++) spots.push([(i - (back - 1) / 2) * GAP + GAP / 2, -62]);
  for (let i = 0; i < front; i++) spots.push([(i - (front - 1) / 2) * GAP, 0]);
  return spots;
}
// Lights some figures carry on the campaign map at dawn and dusk (js/daylight.js): a torch or lantern held
// out in front, or a glow round the body. Returns the figure's data attributes (where, in map units).
const LIT_UNITS = { 'marquise:officer': 'lantern', church: 'torch', skellige: 'torch', jarl: 'torch', wildhunt: 'hunt', eredin: 'hunt', hound: 'hunt', navigator: 'hunt', 'vagabond:young': 'ciri', 'vagabond:veteran': 'medal', 'vagabond:elder': 'medal' };
function unitLight(f, U, D, dx, dy, x, y, sc, flip) {
  if (!CONT()) return '';
  const id = unitId(f, U); const lt = LIT_UNITS[`${f}:${id}`] || LIT_UNITS[f]; if (!lt) return '';
  const [lx, hy] = lt === 'torch' ? [dx + D.BODY_W * 0.34, 0.72] : lt === 'lantern' ? [dx + D.BODY_W * 0.3, 0.42] : lt === 'medal' ? [dx + D.BODY_W * 0.05, 0.62] : [dx, 0.5];
  return ` data-lt="${lt}" data-lx="${Math.round(x + sc * flip * lx)}" data-ly="${Math.round(y + sc * (dy + 70 - D.BODY_H * hy))}"`;
}
function squadWidth(n) { return (Math.min(n, 3) - 1) * GAP + BODY_W * 0.8 + 20; }
function squad(x, y, f, n, opts = {}) {
  if (!hasSprite(f)) return meeple(x, y, f, n);
  const frame = opts.frame || 0; const flip = opts.flip ? -1 : 1; const sc = opts.scale || 1;
  let h = `<g transform="translate(${x},${y}) scale(${sc * flip},${sc})">`;
  // Which unit type each figure is: offset per clearing, so even lone warriors show the army's whole range.
  const u0 = opts.u0 ?? (opts.cid >= 0 ? opts.cid * 5 : 0);
  figSpots(n).forEach(([dx, dy], i) => {
    // The art canvas has room round the body for swings and jabs; line the body up where it always stood,
    // so the feet land in the same spot whatever the unit's size (the 3D units each have their own box).
    const U = opts.us ? opts.us[i] : i + u0; // opts.us: each figure's unit (the three witchers)
    const D = dims(f, U);
    const pos = `x="${dx - D.BODY_W / 2 - D.OX * D.PX}" y="${dy - D.BODY_H + 70 - D.OY * D.PX}" width="${D.FIG_W}" height="${D.FIG_H}"`;
    if (opts.walking) h += `<image href="${(opts.dir >= 0 && dirHref(f, 'walk', opts.dir, frame + (i % 2) * 2, U)) || walkHref(f, frame + (i % 2) * 2, U)}"${unitLight(f, U, D, dx, dy, x, y, sc, flip)} ${pos} class="px"/>`; // marching columns carry their torches too
    else { const o = (i * 5 + Math.round(x / 41)) % IDLE_LEN; h += `<image class="spr px" data-f="${f}" data-c="${opts.cid ?? -1}" data-o="${o}" data-u="${U}"${unitLight(f, U, D, dx, dy, x, y, sc, flip)} href="${frameFor(f, opts.cid ?? -1, o, performance.now(), U)}" ${pos}/>`; }
  });
  h += '</g>';
  if ((n > MAX_FIGS || opts.badge) && !inCutscene()) h += `<g class="pc"><circle cx="${x + 150 * sc}" cy="${y - 150 * sc}" r="56" fill="${(FACTIONS[f] || FACTIONS.wildhunt).color}" stroke="#fff" stroke-width="10"/><text x="${x + 150 * sc}" y="${y - 148 * sc}" class="cnt" font-size="72">${typeof opts.badge === 'number' ? opts.badge : n}</text></g>`;
  return h;
}
// A monster pack standing in a settlement: the front one's feet at (x, y), the rest behind it to the
// right. A wounded rare one shows red pips.
function monsterFig(x, y, cid, m, face = 1) {
  const D = monsterDims(m.t);
  const k = 0.95 * figK(); // 30% smaller than they were (Matthew, 7 Dec 2026)
  const n = Math.min(3, monsterN(m));
  let h = `<g class="mon${monHov === cid ? ' hov' : ''}" data-cid="${cid}">`;
  for (let i = n - 1; i >= 0; i--) { // back ones first, so the front one is drawn last
    const xi = x + i * 84; const yi = y - i * 39; // the pack steps back to the right
    const fx0 = xi - (D.ox + D.bodyW / 2) * D.px; const fy0 = yi - (D.oy + D.bodyH) * D.px;
    const o = ((typeof cid === 'number' ? cid : 3 * (parseInt(String(cid).slice(1), 10) || 0)) * 7 + i * 5) % IDLE_LEN; // lairs are keyed L<id>
    h += `<g transform="translate(${xi},${yi}) scale(${k * face},${k}) translate(${-xi},${-yi})"${i === 0 ? ' class="mfront"' : ''}><image class="spr px mfig" data-f="monster" data-c="${cid}" data-o="${o}" data-u="${m.t}"${CONT() ? ` data-lt="eyes" data-m="${m.t}" data-lx="${Math.round(xi + face * k * D.bodyW * D.px * 0.2)}" data-ly="${Math.round(yi - k * D.bodyH * D.px * 0.8)}"` : ''} href="${frameFor('monster', cid, o, performance.now(), m.t)}" x="${fx0}" y="${fy0}" width="${D.w}" height="${D.h}"/></g>`;
  }
  const max = monsterHP(m); const fy0 = y - (D.oy + D.bodyH) * D.px;
  if (max > 1) h += `<g class="mhp" transform="translate(${x},${y}) scale(${k}) translate(${-x},${-y})">` + Array.from({ length: max }, (_, i) => `<rect x="${x - 50 + i * 56}" y="${fy0 + D.oy * D.px - 50}" width="44" height="22" rx="6" fill="${i < m.hp ? '#c0392b' : '#3a2a20'}" stroke="#1a120c" stroke-width="5"/>`).join('') + '</g>';
  // (no count badge: the figures show how many there are, and packs are small; the tooltip gives the number)
  return h + '</g>';
}
// ---------- The fallen (Witcher, looks only) ----------
// Soldiers and monsters killed lie where they fell, with the splash from the ketchup bottles they all
// carry (it breaks when they go down) on them and on the ground round them, until the season turns
// (S.fallen, engine.js fell()). The bodies fade: grey the round they fall, brown the next, then
// bleached white.
const FALL_FILTERS = '<defs><filter id="fGrey" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .5 .1 0 0  .3 .5 .1 0 0  .3 .5 .1 0 0  0 0 0 1 0"/></filter>'
  + '<filter id="fBrown" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".34 .36 .08 0 .03  .24 .27 .06 0 .01  .14 .17 .04 0 0  0 0 0 1 0"/></filter>'
  + '<filter id="fWhite" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".25 .35 .1 0 .5  .25 .35 .1 0 .48  .22 .32 .1 0 .42  0 0 0 1 0"/></filter></defs>';
{ const m = $('map'); if (m && !m.querySelector('#fGrey')) m.insertAdjacentHTML('afterbegin', FALL_FILTERS); }
const hashF = (a, b) => { let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Sanguine red, darker where it pools, a few wet highlights.
const SPLASH = ['#5c0508', '#730a0e', '#8a0f14', '#a8161d', '#c4222a'];
// Blood is drawn as one small pixel image per splash, not hundreds of SVG rects (those slowed every
// redraw of the map once a season's battles had piled up). Cached, since the same splash is drawn on
// every render until the season turns.
const RECT_IMG = new Map();
function rectsImg(list, key) {
  if (!list.length) return '';
  let img = RECT_IMG.get(key);
  if (!img) {
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let u = Infinity;
    for (const [x, y, w, h] of list) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); u = Math.min(u, w, h); }
    u = Math.max(1, u / 2); // a canvas pixel is half the smallest drop
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((x1 - x0) / u)); cv.height = Math.max(1, Math.ceil((y1 - y0) / u));
    const g = cv.getContext('2d');
    for (const [x, y, w, h, col] of list) { g.fillStyle = col; g.fillRect(Math.round((x - x0) / u), Math.round((y - y0) / u), Math.max(1, Math.round(w / u)), Math.max(1, Math.round(h / u))); }
    img = `<image class="px" href="${cv.toDataURL()}" x="${x0}" y="${y0}" width="${cv.width * u}" height="${cv.height * u}"/>`;
    RECT_IMG.set(key, img); if (RECT_IMG.size > 600) RECT_IMG.delete(RECT_IMG.keys().next().value);
  }
  return img;
}
function splash(x, y, seed, px, spread, n = 60, flat = 0.55) {
  // A pool of small square drops: thick in the middle, thinning out, a few flung further.
  const h = [];
  for (let i = 0; i < n; i++) {
    const a = hashF(seed, i) * Math.PI * 2; const r = Math.pow(hashF(seed, i + 400), 1.4) * spread * (i % 9 === 0 ? 1.8 : 1);
    const sz = px * (i < n / 6 ? 2 : 1);
    const col = SPLASH[Math.min(4, Math.floor(hashF(seed, i + 900) * (r < spread * 0.4 ? 3 : 5)))];
    h.push([Math.round(x + Math.cos(a) * r * 1.5), Math.round(y + Math.sin(a) * r * flat), sz, sz, col]);
  }
  return h;
}
// The wet heart of a splash: a ragged pixel blob (one rect per row run, so it stays light on the page).
function pool(x, y, rx, ry, px, seed) {
  const h = []; const rows = Math.ceil(ry / px);
  for (let j = -rows; j <= rows; j++) {
    const yy = j * px; const t = 1 - (yy / ry) ** 2; if (t <= 0) continue;
    const wob = 0.72 + 0.28 * hashF(seed, j + 5000); // a ragged edge, different on every row
    const half = Math.round((rx * Math.sqrt(t) * wob) / px) * px; if (half < px) continue;
    const off = Math.round(((hashF(seed, j + 5600) - 0.5) * rx * 0.18) / px) * px;
    const col = Math.abs(j) < rows * 0.45 && hashF(seed, j + 6200) < 0.7 ? '#5c0508' : '#730a0e';
    h.push([Math.round(x + off - half), Math.round(y + yy), half * 2, px, col]);
  }
  return h;
}
// Spatter over a fallen figure: drops across a box (w x h) centred on (x, y).
function spatter(x, y, w, hgt, seed, px, n) {
  const h = [];
  for (let i = 0; i < n; i++) {
    const dx = (hashF(seed, i + 2000) - 0.5) * w; const dy = (hashF(seed, i + 2600) - 0.5) * hgt;
    const sz = px * (hashF(seed, i + 3100) < 0.25 ? 2 : 1);
    h.push([Math.round(x + dx), Math.round(y + dy), sz, sz, SPLASH[Math.floor(hashF(seed, i + 3500) * 5)]]);
  }
  return h;
}
function fallenHTML(c, core) {
  const L = (S && S.fallen) || []; if (!L.length || THEME.id !== 'witcher') return '';
  const K = figK(); let h = ''; let ground = ''; let j = 0;
  for (const rec of L) {
    if (rec.c !== c.id) continue;
    const age = Math.max(0, S.round - rec.r); const filt = age === 0 ? 'fGrey' : age === 1 ? 'fBrown' : 'fWhite';
    for (let k = 0; k < rec.n && j < 10; k++, j++) {
      const seed = rec.r * 131 + j * 17 + c.id;
      // scattered round the settlement's edge (mostly the near side, where the fighting stands), clear of its middle
      const a = -0.25 + (((j * 0.618034 + hashF(seed, 1) * 0.2) % 1) * (Math.PI + 0.5)); const rad = core * (0.75 + hashF(seed, 2) * 0.45); // the sides and the near (south) side, never over the town
      const x = Math.round(c.x + Math.cos(a) * rad * 1.15); const y = Math.round(c.y + core * 0.25 + Math.sin(a) * rad * 0.6);
      const px = Math.max(4, Math.round(7 * K)); // drops about a sprite pixel and a half
      const mon = rec.f === 'monster'; const big = mon ? 1.6 : 1;
      // a dark wet pool, then drops thinning out round it and a few flung well clear: big enough to read at full view
      ground += rectsImg([...pool(x, y, 150 * K * big, 62 * K * big, px, seed), ...splash(x, y, seed, px, 340 * K * big, mon ? 190 : 130)], `g${seed}|${x}|${y}|${mon}|${K}`); // all the blood goes under all the bodies
      if (mon) {
        const D = monsterDims(rec.t); const kk = 0.95 * K;
        h += `<g transform="translate(${x},${y}) scale(${kk}) translate(${-D.ox * D.px - (D.bodyW * D.px) / 2},${-(D.oy + D.bodyH) * D.px})"><image class="px" filter="url(#${filt})" href="${monsterHref(rec.t, 'death', 99)}" width="${D.w}" height="${D.h}"/></g>`;
        h += rectsImg(spatter(x, y - D.bodyH * D.px * kk * 0.3, D.bodyW * D.px * kk * 0.9, D.bodyH * D.px * kk * 0.45, seed, Math.max(3, Math.round(5 * K)), 55), `m${seed}|${x}|${y}|${rec.t}|${K}`); // over the carcass
      } else if (hasSprite(rec.f)) {
        const D = dims(rec.f, j); const side = hashF(seed, 4) < 0.5 ? 1 : -1;
        const corpse = deathHref(rec.f, 99, j);
        // The 3D units lie as their death animation ends (the hit effect plays it through first: data-die);
        // the old ones are the standing figure laid on its side about its feet.
        if (corpse) h += `<g transform="translate(${x},${y}) scale(${K * side},${K})"><image class="px corpse" data-cf="${rec.f}" data-cc="${c.id}" data-cu="${j}" data-age="${age}" filter="url(#${filt})" href="${corpse}" x="${-D.BODY_W / 2 - D.OX * D.PX}" y="${-D.BODY_H - D.OY * D.PX}" width="${D.FIG_W}" height="${D.FIG_H}"/></g>`;
        else h += `<g transform="translate(${x},${y}) scale(${K * side},${K}) rotate(${84 + hashF(seed, 5) * 12})"><image class="px" filter="url(#${filt})" href="${idleHref(rec.f, 0, j)}" x="${-D.BODY_W / 2 - D.OX * D.PX}" y="${-D.BODY_H + 20 - D.OY * D.PX}" width="${D.FIG_W}" height="${D.FIG_H}"/></g>`;
        // spatter over the body: it lies from (x, y) out to one side, a body's height long
        const len = (D.BODY_H - 20) * K; const thick = D.BODY_W * K * 0.55;
        h += rectsImg(spatter(x + (side * len) / 2, y, len * 0.95, thick, seed, Math.max(3, Math.round(5 * K)), 55), `s${seed}|${x}|${y}|${rec.f}|${j}|${K}`);
      }
    }
  }
  return '<g class="fallen">' + ground + h + '</g>';
}
// Lairs (js/lairs.js): monsters in the wilds stand a little east of the wild's middle (the Witcher stands
// in the middle when he goes in); sea beasts lie off their lane, out on the water.
// A battle on the Witcher maps: the attackers walk over to their target, fight there, and walk back
// once the hits are dealt (comeBack(), from the next unrelated event or your next decision).
async function goFight(e, sc) {
  const A = ANCHORS[e.cid]; if (THEME.id !== 'witcher' || !A || !A[e.att]) return;
  const tgt = e.def === 'monster' ? A.monster : A[e.def]; if (!tgt) return;
  if (e.def === 'monster') { const m = monsterAt(S, e.cid); if (m && ['serpent', 'siren'].includes(m.t)) return; } // nobody wades out to a sea beast: they fight it from the shore
  const [x0, y0] = A[e.att]; const dx = tgt[0] - x0; const dy = tgt[1] - y0; const d = Math.hypot(dx, dy);
  if (d < 200) return; // close enough already
  const n = e.att === 'vagabond' ? 1 : warriors(S, e.cid, e.att); if (!n) return;
  const stop = [tgt[0] - (dx / d) * 190, tgt[1] - (dy / d) * 70];
  away = { cid: e.cid, f: e.att }; render();
  await walkSquad(e.att, n, [x0, y0], stop, 450 * sc);
  away = null; visit = { cid: e.cid, f: e.att, x: stop[0], y: stop[1], from: [x0, y0] }; render();
}
async function comeBack() {
  const v = visit; if (!v) return; visit = null;
  const n = v.f === 'vagabond' ? (vbAt(S, v.cid) ? 1 : 0) : warriors(S, v.cid, v.f);
  if (!n || !animScale()) { render(); return; }
  away = { cid: v.cid, f: v.f }; render(); // anchors are worked out afresh: this is where they belong now
  const home = (ANCHORS[v.cid] && ANCHORS[v.cid][v.f]) || v.from;
  try { await walkSquad(v.f, n, [v.x, v.y], home, 400); } finally { away = null; render(); }
}
// Open water off a port for a sea creature: the nearest spot (about two lengths of one clear of the
// coast) found by searching rings round the settlement on the world map's sea mask, leaning towards
// its sea lane. A sea beast never stands on land. Cached per settlement once the world map is loaded.
const SEA_SPOT = {};
onCampaignMap(() => { for (const k of Object.keys(SEA_SPOT)) delete SEA_SPOT[k]; }); // positions differ between campaign maps
function seaSpot(c, core, toward) {
  const dx0 = toward.x - c.x; const dy0 = toward.y - c.y; const a0 = Math.atan2(dy0, dx0);
  const along = [c.x + (dx0 / (Math.hypot(dx0, dy0) || 1)) * (core + 330), c.y + (dy0 / (Math.hypot(dx0, dy0) || 1)) * (core + 330) + 80];
  if (!WORLD || !WORLD.isSea) return along;
  if (SEA_SPOT[c.id]) return SEA_SPOT[c.id];
  const wet = (x, y) => WORLD.isSea(x / C_K + C_ORIGIN.x, y / C_K + C_ORIGIN.y);
  const open = (x, y) => { for (let a = 0; a < 6.28; a += 0.785) if (!wet(x + Math.cos(a) * 240, y + Math.sin(a) * 150)) return false; return wet(x, y); };
  let best = null; let bs = Infinity;
  for (let r = core + 200; r <= core + 2400; r += 60) {
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2; const x = c.x + Math.cos(a) * r; const y = c.y + Math.sin(a) * r * 0.85;
      if (!open(x, y)) continue;
      let da = Math.abs(a - a0) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
      const sc = r + da * 260; if (sc < bs) { bs = sc; best = [Math.round(x), Math.round(y)]; }
    }
    if (best && r > bs) break; // nothing further out can beat it
  }
  return (SEA_SPOT[c.id] = best || along);
}
// The tokens at a settlement, one piece per kind (and, on the campaign map, per owner): { t, f, k (how
// many), own0, x, y (the icon's middle) } and on the campaign map foot (where the 3D piece stands), key
// and ring (it has a spot on the ring). Campaign tokens take spots on the ring round the settlement
// (campaign/layout.js cTokSpot); a token keeps its spot while it stays (TOKIX), new ones take the first
// free spot. Not on the ring: the Imperial Palace in the heart of Vizima, the Great Gate of Mahakam and
// Skellige's raiders out on the water off their port.
const TOK_RANK = ['fort', 'symp', 'shaft', 'fire', 'wood', 'jarl', 'portal', 'eredin'];
const TOKIX = {};
onCampaignMap(() => { for (const k of Object.keys(TOKIX)) delete TOKIX[k]; });
function tokPlaces(c, st, core, W2) {
  const groups = [];
  for (const q of st.tok) {
    let g = groups.find((x) => x.t === q.t && (!CONT() || x.f === q.f));
    if (!g) groups.push((g = { t: q.t, f: q.f, k: 0, own0: q }));
    g.k++;
  }
  if (!CONT()) {
    groups.forEach((g, i) => { g.x = W2 ? c.x + core * 0.75 + i * 170 : c.x - ((groups.length - 1) * 200) / 2 + i * 200; g.y = W2 ? c.y - core * 0.55 : c.y + 225; });
    return groups;
  }
  const lane = SEA_PATHS.find(([a, b]) => a === c.id || b === c.id);
  for (const g of groups) {
    if (g.t === 'keep') g.foot = [c.x, Math.round(c.y + core * 0.35)];
    else if (g.t === 'hold') g.foot = cGateAt(c.id);
    else if (g.t === 'raider' && lane) g.foot = seaSpot(c, core, CLEARINGS[lane[0] === c.id ? lane[1] : lane[0]]);
  }
  const rank = (g) => ((TOK_RANK.indexOf(g.t) + 1) || 99) * 20 + ORDER.indexOf(g.f);
  const onRing = groups.filter((g) => !g.foot).sort((a, b) => rank(a) - rank(b));
  const m = TOKIX[c.id] || (TOKIX[c.id] = {}); const keys = onRing.map((g) => g.t + ':' + g.f);
  for (const k of Object.keys(m)) if (!keys.includes(k)) delete m[k];
  const usedI = new Set(Object.values(m));
  for (const k of keys) if (m[k] === undefined) { let i = 0; while (usedI.has(i)) i++; m[k] = i; usedI.add(i); }
  for (const g of onRing) { const p = cTokSpot(c.id, m[g.t + ':' + g.f]); g.foot = [p.x, p.y + C_FOOT]; g.ring = true; }
  const seenKind = new Set();
  for (const g of groups) { g.x = g.foot[0]; g.y = g.foot[1] - C_FOOT; g.key = `${c.id}:t${g.t}${seenKind.has(g.t) ? ':' + g.f : ''}`; seenKind.add(g.t); }
  return groups;
}
// Where each army (and any monster) stands in a settlement on the Witcher maps; kept for the battle walk.
const ANCHORS = {}; let visit = null; let away = null;
function anchorsFor(c, st, core, spots, sw, here, mon, tokFeet) {
  if (CONT()) return anchorsCampaign(c, st, core, spots, here, mon, tokFeet);
  const A = {}; const used = [];
  const free = (x, y, gap = 270) => used.every(([ux, uy]) => Math.hypot(ux - x, uy - y) >= gap);
  const take = (k, p) => { A[k] = p; used.push(p); };
  const below = (i) => [spots[i].x, spots[i].y + sw / 2 + 95]; // feet just under a building square
  // a monster from the ruins lurks by the ruin; otherwise east of the middle as before
  const ruin = st.b.findIndex((b) => b && b.t === 'ruin');
  // a sea serpent rises in the water off a port, out along a sea lane
  const lane = mon && ['serpent', 'siren'].includes(mon.t) && SEA_PATHS.find(([a, b]) => a === c.id || b === c.id);
  if (lane) { const o = CLEARINGS[lane[0] === c.id ? lane[1] : lane[0]]; take('monster', seaSpot(c, core, o)); }
  else if (mon) take('monster', ruin >= 0 && spots[ruin] && !MONSTERS[mon.t].hunt ? [spots[ruin].x + sw / 2 + 120, spots[ruin].y + sw / 2 + 60] : [c.x + core + 250, c.y + 90]); // east of the settlement, below its tokens
  const toks = [...new Set(st.tok.map((t) => t.t))];
  const tokAt = (t) => { const i = toks.indexOf(t); return [c.x + core * 0.75 + i * 170, c.y - core * 0.55 + 150]; };
  // the rim, south first, then round each way
  const R2 = core + 230; // just outside the settlement itself
  const rim = [Math.PI / 2, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62, Math.PI / 2 - 1.2, Math.PI / 2 + 1.2, 0, Math.PI, -0.55, Math.PI + 0.55].map((a) => [c.x + Math.cos(a) * R2, c.y + 60 + Math.sin(a) * R2 * 0.8]);
  const general = [...st.b.map((b, i) => (!b && spots[i] ? below(i) : null)).filter(Boolean), ...st.b.map((b, i) => (b && b.t === 'ruin' && spots[i] ? below(i) : null)).filter(Boolean), ...rim];
  for (const u of here) {
    const own = [...st.b.map((b, i) => (b && b.f === u.f && spots[i] ? below(i) : null)).filter(Boolean), ...st.tok.filter((t) => t.f === u.f).map((t) => tokAt(t.t))];
    const p = own.find((q) => free(q[0], q[1])) || general.find((q) => free(q[0], q[1])) || general.find((q) => free(q[0], q[1], 150)) || [c.x, c.y + core * 0.72];
    take(u.f, p);
  }
  return A;
}
// The campaign (Dec 2026): an army with a building or token on the settlement's ring stands just in
// front of it (its nearest to the front); everyone else gathers in the middle, feet in the lower fifth
// of the settlement's drawing so the town still shows behind them. The two biggest stacks there stand
// side by side facing each other; any smaller ones step back behind them (a little higher up the
// screen, drawn first) and face the middle. A monster stands at its own spot past the ring (beside its
// ruin if it crawled out of one; sea beasts out on the water). A.face holds who faces where.
function anchorsCampaign(c, st, core, spots, here, mon, tokFeet) {
  const A = { face: {} }; const used = [];
  const ruin = st.b.findIndex((b) => b && b.t === 'ruin');
  const lane = mon && ['serpent', 'siren'].includes(mon.t) && SEA_PATHS.find(([a, b]) => a === c.id || b === c.id);
  if (lane) A.monster = seaSpot(c, core, CLEARINGS[lane[0] === c.id ? lane[1] : lane[0]]);
  else if (mon && ruin >= 0 && spots[ruin] && !MONSTERS[mon.t].hunt) A.monster = cMonsterByRuin(c.id, ruin); // out beside its ruin
  else if (mon) A.monster = cMonsterAt(c.id) || [c.x + core + 250, c.y + 90];
  const mid = [];
  for (const u of here) {
    const own = [...st.b.map((b, i) => (b && b.t !== 'ruin' && b.f === u.f && spots[i] ? [spots[i].x, spots[i].y + C_FOOT] : null)).filter(Boolean), ...((tokFeet && tokFeet[u.f]) || [])]
      .sort((p, q) => q[1] - p[1]).filter((p) => used.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 200));
    if (own.length) { const p = [own[0][0], own[0][1] + 45]; A[u.f] = p; used.push(p); } else mid.push(u);
  }
  // the middle: the biggest two face each other, the rest step back behind them
  mid.sort((p, q) => q.n - p.n || ORDER.indexOf(p.f) - ORDER.indexOf(q.f));
  const y0 = Math.round(c.y + core * 0.8); const K = figK();
  const half = (u) => (squadWidth(u.n) * K) / 2;
  if (mid.length === 1) { A[mid[0].f] = [c.x, y0]; }
  else if (mid.length >= 2) {
    const [p, q] = ORDER.indexOf(mid[0].f) < ORDER.indexOf(mid[1].f) ? [mid[0], mid[1]] : [mid[1], mid[0]]; // the same sides every time
    A[p.f] = [Math.round(c.x - half(p) * 0.8 - 12), y0]; A[q.f] = [Math.round(c.x + half(q) * 0.8 + 12), y0];
    A.face[p.f] = A[q.f][0]; A.face[q.f] = A[p.f][0];
    mid.slice(2).forEach((u, i) => {
      const side = i % 2 ? 1 : -1; const row = Math.floor(i / 2);
      A[u.f] = [Math.round(c.x + side * (half(u) * 0.6 + 40 + row * 60)), y0 - 80 - row * 50]; A.face[u.f] = c.x;
    });
  }
  return A;
}
// The courts (campaign): each realm's ruler at their seat, a little west of the middle and behind the
// armies, and young Jaskier east of Novigrad's middle, facing in. Hover for who they are.
function courtHTML() {
  if (!CONT() || !courtReady() || (proHide && proHide.court)) return '';
  const k = figK() * 1.3; const winter = S.season === 'winter';
  return COURT.map((r, n) => {
    const cid = THEME.names ? THEME.names.indexOf(r.seat) : -1; const c = CLEARINGS[cid]; if (!c) return '';
    const core = coreOf(cid); const bard = r.id.startsWith('bard');
    const id = winter && courtHas(r.id + '-snow') ? r.id + '-snow' : r.id; const d = courtDims(id); if (!d) return '';
    if (proHide && proHide.emperor && r.id === 'ruler-nilfgaard') return ''; // the intro: the Emperor walks in after Foltest falls
    const x = bard ? c.x + core * 0.55 : c.x - core * 0.5; const y = c.y - core * 0.12;
    const fx = (d.ox + d.bodyW / 2) * d.px; const fy = (d.oy + d.bodyH) * d.px; const face = bard ? -1 : 1;
    return `<g class="court" data-pc="court:${r.id}" transform="translate(${x},${y}) scale(${k * face},${k})"><image class="px court3" data-id="${id}" data-o="${n * 5}" href="${courtFrame(id, 'idle', 0)}" x="${-fx}" y="${-fy}" width="${d.w}" height="${d.h}"/></g>`;
  }).join('');
}
function lairXY(L) {
  if (L.at.k === 'f') { const f = FORESTS[L.at.id]; return [f.x + 230, f.y + 60]; }
  const a = CLEARINGS[L.at.a]; const b = CLEARINGS[L.at.b]; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1;
  return [(a.x + b.x) / 2 - (dy / d) * 160, (a.y + b.y) / 2 + (dx / d) * 160]; // close by the lane, which keeps to open water
}
function lairsHTML() {
  if (!S.lairs || !S.lairs.length || THEME.id !== 'witcher') return '';
  const vl = vbLoc();
  return S.lairs.map((L) => {
    const [x, y] = lairXY(L);
    const near = L.at.k === 'f' && pawns(S).some((w) => w.loc.k === 'f' && w.loc.id === L.at.id); // the Witcher is in there with them: they turn on him
    return `<g class="lair" data-pc="lair:${L.id}" data-lair="${L.id}">${monsterFig(x, y, 'L' + L.id, L, near ? -1 : 1)}</g>`;
  }).join('');
}
// Naglfar, the Wild Hunt's ship (js/wildhunt.js): off a port, in a wild or out on a sea lane. A stand-in
// ship in the Hunt's colours until the Sprite Forge piece arrives (claude/naglfar-brief.md).
let NAG_HREF = null;
function naglfarXY(n) {
  if (n.k === 'c') { const c = CLEARINGS[n.id]; const lane = SEA_PATHS.find(([a, b]) => a === n.id || b === n.id); return lane ? seaSpot(c, ISLANDS[c.id] ? ISLANDS[c.id] : coreOf(c.id) * 8, CLEARINGS[lane[0] === n.id ? lane[1] : lane[0]]) : [c.x + 320, c.y - 160]; }
  if (n.k === 'f') return [FORESTS[n.id].x, FORESTS[n.id].y];
  const a = CLEARINGS[n.a]; const b = CLEARINGS[n.b]; const [x, y] = seaSpot(a, ISLANDS[a.id] ? ISLANDS[a.id] : coreOf(a.id) * 8, b); const d = Math.hypot(x - a.x, y - a.y) || 1; return [x + ((x - a.x) / d) * 420, y + ((y - a.y) / d) * 420]; // well out on the water off the port it lies by (a)
}
let NAG_DIR = 3; // the way Naglfar last sailed (8 facings); south-east to start
let NAG_HIDE = false; // while a one-off animation (sailing, arriving...) stands in for the ship
const NAG_K = () => figK(); // drawn at the figures' scale, so it stays in step with the soldiers
function naglfarHTML() {
  const p = S.players.find((x) => x.f === 'wildhunt'); if (!p || !p.wh || !p.wh.nag || (proHide && proHide.hunt) || NAG_HIDE) return '';
  const [x, y] = naglfarXY(p.wh.nag);
  const crew = p.wh.nag.crew; const n = crew ? crew.r + crew.h + Object.values(crew.sl).reduce((t, k) => t + k, 0) + (crew.e ? 1 : 0) : 0;
  const badge = (bx, by) => (n && !inCutscene() ? `<g class="pc"><circle cx="${bx}" cy="${by}" r="56" fill="${FACTIONS.wildhunt.color}" stroke="#fff" stroke-width="10"/><text x="${bx}" y="${by + 2}" class="cnt" font-size="72">${n}</text></g>` : '');
  if (nagReady()) {
    const d = nagDims(); const k = NAG_K();
    const fx = (d.ox + d.bodyW / 2) * d.px * k; const fy = (d.oy + d.bodyH) * d.px * k;
    return `<g class="naglfar" data-pc="naglfar"><image class="px nag3" data-dir="${NAG_DIR}" href="${nagFrame('idle', NAG_DIR, 0)}" x="${x - fx}" y="${y - fy}" width="${d.w * k}" height="${d.h * k}"/>${badge(x + d.bodyW * d.px * k * 0.45, y - d.bodyH * d.px * k)}</g>`;
  }
  if (!NAG_HREF) { try { NAG_HREF = shipSprite('carrack', '#c9e6ff', true).toDataURL(); } catch (_) { return ''; } }
  const w = 36 * 8; const h = 30 * 8;
  return `<g class="naglfar" data-pc="naglfar"><ellipse cx="${x}" cy="${y + 10}" rx="${w * 0.55}" ry="${h * 0.22}" fill="rgba(200,235,255,.35)"/><image class="px" href="${NAG_HREF}" x="${x - w / 2}" y="${y - h + 40}" width="${w}" height="${h}" style="filter: brightness(.45) contrast(1.4) drop-shadow(0 0 30px #9fd8ff)"/>${badge(x + w * 0.45, y - h * 0.8)}</g>`;
}
/** Play one of Naglfar's animations once at (x, y), moving to (x2, y2) over the time if given (sailing). */
async function nagPlay(anim, x, y, ms, x2 = x, y2 = y) {
  if (!nagReady()) { await sleep(ms); return; }
  const d = nagDims(); const k = NAG_K(); const len = nagLen(anim) || 1;
  const fx = (d.ox + d.bodyW / 2) * d.px * k; const fy = (d.oy + d.bodyH) * d.px * k;
  NAG_HIDE = true; render(); // hide the ship at anchor first: a render rebuilds the layers
  const g = fxEl(''); const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  im.setAttribute('class', 'px'); im.setAttribute('width', d.w * k); im.setAttribute('height', d.h * k); g.appendChild(im);
  const loop = anim === 'walk' || anim === 'idle';
  await tween(ms, (t) => {
    const i = loop ? Math.floor(t * ms / 110) % len : Math.min(len - 1, Math.floor(t * len));
    im.setAttribute('href', nagFrame(anim, NAG_DIR, i));
    im.setAttribute('x', x + (x2 - x) * t - fx); im.setAttribute('y', y + (y2 - y) * t - fy);
  });
  g.remove(); NAG_HIDE = false; render();
}
// The Navigator's Portal (the 'naglfar-portal' piece: open, idle, close). portalFx stands one at (x, y) and
// returns controls; with the piece missing it falls back to a pale ring of light.
const PORTAL_PIECE = 'naglfar-portal';
function portalFx(x, y) {
  const d = pieceDims(PORTAL_PIECE); const k = figK() * 2.2; const g = fxEl('');
  let stop = false; let loop = null;
  const show = (anim, i) => { g.innerHTML = d ? effectSVG(PORTAL_PIECE, anim, i, x, y, k) : `<circle cx="${x}" cy="${y - 140}" r="${110 + (i % 4) * 6}" fill="none" stroke="#bfe4ff" stroke-width="22" opacity=".8"/>`; };
  const play1 = async (anim, ms) => { const len = (d && pieceLen(PORTAL_PIECE, anim)) || 8; await tween(ms, (t) => show(anim, Math.min(len - 1, Math.floor(t * len)))); };
  return {
    async open(ms) { play('drum'); await play1('open', ms); loop = (async () => { const len = (d && pieceLen(PORTAL_PIECE, 'idle')) || 8; for (let i = 0; !stop; i++) { show('idle', i % len); await sleep(150); } })(); },
    async close(ms) { stop = true; await loop; await play1('close', ms); g.remove(); },
  };
}
/** The Navigator's Portal: one opens where the group stands, they walk under it and are gone; the camera
 * goes to the destination, a Portal opens there and the same group walks out. */
async function jumpFx(e, sc) {
  const ms = (b) => Math.max(b * 0.5, b * sc);
  const h = S.players.find((p) => p.f === 'wildhunt');
  const b = CLEARINGS[e.to];
  const src = e.from === null ? (h && h.wh ? naglfarXY(h.wh.nag) : [b.x, b.y]) : ((ANCHORS[e.from] && ANCHORS[e.from].wildhunt) || [CLEARINGS[e.from].x, CLEARINGS[e.from].y + 110]);
  const dst = (ANCHORS[e.to] && ANCHORS[e.to].wildhunt) || [b.x, b.y + 110];
  const n = Math.max(1, e.n || 0) + (e.e ? 1 : 0);
  const unitsOut = async (from, to, t) => { if (e.n) await walkSquad('wildhunt', e.n, from, to, t); };
  // Departure
  const p0 = [src[0] + 170, src[1] + (e.from === null ? 60 : -10)];
  await camTo([src, p0], Math.max(300, ms(500)));
  duelOn(e.from === null ? null : e.from, p0[0], p0[1], 560);
  const nav = hasSprite('navigator') ? fxEl(squad(p0[0] - 150, p0[1] + 30, 'navigator', 1, { scale: figK() })) : null; // the Navigator works the Portal
  const g0 = portalFx(p0[0], p0[1]); await g0.open(ms(1100));
  floatWord(p0[0], p0[1] - 300, 'Portal', '#bfe4ff');
  await unitsOut(src, p0, ms(800));
  await g0.close(ms(800)); if (nav) nav.remove();
  // Arrival
  const p1 = [dst[0] + 170, dst[1] - 10];
  await camTo([dst, p1], Math.max(400, ms(900)));
  duelOn(e.to, p1[0], p1[1], 560);
  const g1 = portalFx(p1[0], p1[1]); await g1.open(ms(1000));
  floatWord(p1[0], p1[1] - 300, n > 1 ? 'The Hunt steps through' : 'Through the Portal', '#bfe4ff');
  await unitsOut(p1, dst, ms(800));
  if (hold && hold.e) { hold.e = false; render(); } // Eredin steps out with them
  await g1.close(ms(800));
}
function vbPawn(x, y, us) { return squad(x, y + 60, 'vagabond', us ? us.length : 1, { scale: figK(), us }); }
const vbLoc = () => { const v = S.players.find((p) => p.f === 'vagabond'); return v && v.vb && v.vb.loc; };
// The witchers standing at a place (three witchers: their team indices; one witcher: [0]), less one walking.
function witchersAt(k, id) {
  const ws = pawns(S).filter((w) => w.loc.k === k && w.loc.id === id && !(hold && hold.vb && (hold.w === undefined || hold.w === w.i)) && !(proHide && proHide.ciri && w.char === 'thief'));
  return ws.map((w) => w.i);
}
const locXY = (l) => (l.k === 'c' ? [CLEARINGS[l.id].x, CLEARINGS[l.id].y] : [FORESTS[l.id].x, FORESTS[l.id].y]);

// Witcher map pieces: detailed buildings or symbol tokens (saved as woodland-pieces).
// Map pieces use the recoloured Root icons, which read best at a glance. The pixel-art sets in
// witcher/pieces.js ('buildings' or 'symbols') are kept for later; set this to use one.
const pieceStyle = 'icons';
const pixelPieces = pieceStyle !== 'icons';

// ---- Campaign 3D pieces (js/pieces3d.js): loaded with the armies, used once ready ----
const P3 = () => THEME.id === 'witcher' && piecesReady(); // both Witcher maps
const windLeft3 = () => !!(WORLD && WORLD.windBlowsLeft && WORLD.windBlowsLeft());
// Building and destroying: compare what's drawn with last time. A new piece plays the build effect at
// its foot (the piece shows from the effect's reveal frame); a piece that's gone plays the destroy
// effect and leaves its rubble, which stays until the season turns. Not on load, resume, Undo or
// replays catching up, nor when the bots play on Instant.
let PREV3 = null; let prevGame3 = null; const RUBBLE = []; let rubbleSeason = null; const BUILDING3 = {};
function rubbleHTML() {
  if (rubbleSeason !== S.season) { RUBBLE.length = 0; rubbleSeason = S.season; }
  return RUBBLE.map((r) => { const id = seasonal(r.id, S.season === 'winter'); return effectSVG(id, 'destroy', pieceLen(id, 'destroy') - 1, r.x, r.y); }).join('');
}
function diffPieces(now) {
  const game = S.seed + ':' + (S.opts && S.opts.map);
  const quiet = !PREV3 || prevGame3 !== game || replaying || !animScale() || (S.opts && S.opts.fog);
  if (!quiet) {
    for (const [key, p] of Object.entries(now)) {
      const was = PREV3[key];
      if (was && was.id.replace(/-snow$/, '') === p.id.replace(/-snow$/, '') && (was.n || 1) >= (p.n || 1)) continue;
      if (/^ruin-/.test(p.id)) continue; // a ruin is what's left of a building: the destroy effect already covers it
      playPieceFx('build', p);
      BUILDING3[key] = performance.now();
    }
    for (const [key, p] of Object.entries(PREV3)) {
      if (now[key] && now[key].id.replace(/-snow$/, '') === p.id.replace(/-snow$/, '')) continue;
      playPieceFx('destroy', p);
      for (let i = RUBBLE.length - 1; i >= 0; i--) if (Math.hypot(RUBBLE[i].x - p.x, RUBBLE[i].y - p.y) < 60) RUBBLE.splice(i, 1);
      RUBBLE.push({ id: `fx-destroy-${fxSize(p.id)}`, x: p.x, y: p.y });
    }
  }
  PREV3 = now; prevGame3 = game;
  hideBuilding();
}
// Keep a newly built piece hidden until the scaffolding starts to fall (map.reveal, frame 7).
function hideBuilding() {
  for (const g of document.querySelectorAll('#dyn [data-bk]')) {
    const t0 = BUILDING3[g.dataset.bk]; if (!t0) continue;
    const show = performance.now() - t0 > 7 * 120 * (animScale() || 1);
    g.style.opacity = show ? '' : '0'; if (show) delete BUILDING3[g.dataset.bk];
  }
}
async function playPieceFx(kind, p) {
  const id = seasonal(`fx-${kind}-${fxSize(p.id)}`, S.season === 'winter'); const len = pieceLen(id, kind); if (!len) return;
  const g = fxEl(''); const ms = 120 * (animScale() || 1);
  await tween(len * ms, (t) => { const i = Math.min(len - 1, Math.floor(t * len)); g.innerHTML = effectSVG(id, kind, i, p.x, p.y); hideBuilding(); });
  g.remove(); hideBuilding();
  if (kind === 'destroy') render(); // the rubble now lies there
}

// Fog of war (?fog): draw the board as your faction sees it, and shade what's out of sight.
function fogMe() { if (!S || !S.opts || !S.opts.fog) return null; const me = S.players.find(mine); return me ? me.f : null; }
function withFog(fn) {
  const f = fogMe(); if (!f) return fn();
  const real = S; S = fogView(real, f);
  try { return fn(); } finally { S = real; }
}
// ---------- Braziers and the lights of the board (campaign; js/daylight.js draws the light) ----------
// Every settlement keeps a brazier burning, cities two, on the far side from the soldiers (who stand
// to the south) and clear of the building spaces. Placed the same way every time.
const BRZ = new Map();
function brazierSpots(c, core, spots) {
  const key = `${c.id}:${c.x}:${c.y}`; if (BRZ.has(key)) return BRZ.get(key);
  const n = c.suit === 'mouse' ? 2 : 1; const out = [];
  // the campaign: clear of the court figures standing here and the Great Gate of Mahakam too
  const keepOff = CONT() ? [...cCourtSpots(c.id).flatMap((r) => [[r.x, r.y], [r.x, r.y - 120]]), ...(c.id === cGateHome() ? [-100, -10, 80].map((dx) => [cGateAt(c.id)[0] + dx, cGateAt(c.id)[1] - 40]) : [])] : [];
  const cands = []; for (let a = -165; a <= -15; a += 15) for (const r of [0.42, 0.62]) cands.push([c.x + Math.cos(a * Math.PI / 180) * core * r * 1.2, c.y + Math.sin(a * Math.PI / 180) * core * r]);
  for (let k = 0; k < n; k++) {
    let best = null; let bd = -1;
    for (const [x, y] of cands) {
      const near = [...spots.map((p) => [p.x, p.y + 95]), ...out, [c.x, c.y + core * 0.72], ...keepOff];
      const d = Math.min(...near.map(([px, py]) => Math.hypot(px - x, py - y)));
      if (d > bd) { bd = d; best = [x, y]; }
    }
    if (best) out.push(best);
  }
  BRZ.set(key, out); return out;
}
// An iron fire basket on three legs (6 map units to the pixel); the flame is drawn by the light layer.
function brazierHTML(c, core, spots) {
  let h = '<g class="brz">';
  for (const [x, y] of brazierSpots(c, core, spots)) {
    h += `<rect x="${x - 15}" y="${y - 36}" width="6" height="36" fill="#231c16"/><rect x="${x + 9}" y="${y - 36}" width="6" height="36" fill="#231c16"/><rect x="${x - 3}" y="${y - 30}" width="6" height="30" fill="#2e251d"/>`
      + `<rect x="${x - 21}" y="${y - 48}" width="42" height="12" fill="#2b231c"/><rect x="${x - 24}" y="${y - 50}" width="48" height="5" fill="#4a3d31"/><rect x="${x - 15}" y="${y - 54}" width="30" height="5" fill="#b8481a"/><rect x="${x - 7}" y="${y - 55}" width="10" height="3" fill="#f0a030"/>`;
  }
  return h + '</g>';
}
// What gives light on the board: braziers, forges, temple fires, the Palace and lit windows in every
// other building, in map units, from the pieces just drawn.
const LIGHT_OF = { workshop: 'forge', citadel: 'forge', temple: 'fire', fire: 'fire', keep: 'keep', portal: 'hunt', ruin: null, wood: null, symp: null, raider: null, shaft: 'window' };
function boardLights(seen3) {
  const out = [];
  for (const c of CLEARINGS) {
    const core = ISLANDS[c.id] ? ISLANDS[c.id] : coreOf(c.id) * 8;
    for (const [x, y] of brazierSpots(c, core, cRingSpots(c.id))) out.push({ x, y: y - 54, kind: 'brazier' });
  }
  for (const [key, p] of Object.entries(seen3 || {})) {
    const [cid, part] = key.split(':'); let t = null;
    if (part[0] === 'b') { const b = S.board[+cid] && S.board[+cid].b[+part.slice(1)]; t = b && b.t; } else t = part.slice(1);
    const kind = t in LIGHT_OF ? LIGHT_OF[t] : 'window'; if (!kind) continue;
    out.push({ x: p.x, y: p.y - (kind === 'keep' ? 160 : 80), kind, k: kind === 'window' ? 1.1 : 1 });
  }
  for (const r of RUBBLE) out.push({ x: r.x, y: r.y - 30, kind: 'embers' }); // a fallen building smoulders until the season turns
  return out;
}
function renderMap() {
  withFog(renderMapSeen);
  const f = fogMe(); if (!f) return;
  const vis = visibleTo(S, f);
  let h = '';
  for (const c of CLEARINGS) if (!vis.has(c.id)) { const r = THEME.id === 'witcher' ? coreOf(c.id) * 8 + 250 : 330; h += `<circle class="fog" cx="${c.x}" cy="${c.y}" r="${r}"/>`; }
  $('dyn').insertAdjacentHTML('beforeend', h);
}
function renderMapSeen() {
  const { hc, hf } = hotSets();
  const anyHot = hc.size > 0 && !(pending && pending.prompt.mapHint);
  const focus = (pending && pending.prompt.focus) || [];
  let h = '';
  const figs = []; // every settlement's soldiers and monsters, drawn after all the ground so no building hides them
  const seen3 = {}; // campaign 3D pieces drawn this time, for the build and destroy effects (diffPieces)
  if (P3()) h += rubbleHTML();
  const vl = vbLoc();
  // forests are only interactive for the Vagabond
  for (const f of FORESTS) {
    const hot = hf.has(f.id);
    // a wild you can go into (the Witcher): a marching gold ring like a settlement you can pick, named on hover
    if (hot) h += `<g class="forest hot" data-forest="${f.id}"><title>${escT(forestName(f.id))}: tap to go into the wild</title><circle cx="${f.x}" cy="${f.y}" r="${THEME.id === 'witcher' ? 190 : 150}"/></g>`;
  }
  for (const c of CLEARINGS) {
    const st = S.board[c.id];
    h += `<g class="clr ${hc.has(c.id) ? 'hot' : ''} ${anyHot && !hc.has(c.id) && !focus.includes(c.id) ? 'dim' : ''} ${focus.includes(c.id) ? 'focus' : ''} ${pending && pending.prompt.mapHint && hc.has(c.id) ? 'soft' : ''}" data-clearing="${c.id}">`;
    // The glade itself is pixel art on the woods canvas; here is just its hit area, its highlight and its sign.
    const W2 = THEME.id === 'witcher';
    const core = W2 ? (ISLANDS[c.id] ? ISLANDS[c.id] : coreOf(c.id) * 8) : 0; // how far the settlement reaches (map units)
    const hitR = W2 ? core + (CONT() ? 130 : 230) : GLADE_R; // the campaign's regions sit closer together
    h += `<circle class="hit" cx="${c.x}" cy="${c.y}" r="${hitR}"/>`;
    h += `<circle class="ring" cx="${c.x}" cy="${c.y}" r="${hitR - 20}"/><circle class="fring" cx="${c.x}" cy="${c.y}" r="${hitR - 50}"/>`;
    if (W2) {
      // The suit badge sits due west on the settlement's outer ring (building spaces keep clear of it),
      // and shrinks as you zoom in (--bz, set with the camera) so it never grows over the settlement.
      // (Suit badges are drawn by drawSigns(), on top of everything, at the start of the name.)
    } else h += `<g class="sign"><rect x="${c.x - R - 10}" y="${c.y - R - 40}" width="140" height="140" rx="22" fill="#fffaf0" stroke="${SUITC[c.suit]}" stroke-width="12"/>${useIcon(c.suit, c.x - R + 60, c.y - R + 30, 110, SUITC[c.suit])}</g>`;
    const n = st.b.length; const sw = 170; const x0 = c.x - (n * sw + (n - 1) * 24) / 2;
    const spots = W2 ? slotSpots(c.id) : [];
    st.b.forEach((b, i) => {
      // Witcher: buildings stand on the settlement's outskirts; Root: in a row above the pieces
      const x = spots[i] ? spots[i].x - sw / 2 : x0 + i * (sw + 24); const y = spots[i] ? spots[i].y - sw / 2 : c.y - 235;
      // Witcher: pixel-art pieces, a little bigger than the plot so they stand up off the ground
      if (W2 && pixelPieces) { const t = b ? b.t : 'slot'; const href = pieceHref(t, b && b.suit, pieceStyle); const k = 1.4; if (href) { h += `<image class="px" href="${href}" x="${x + sw / 2 - (sw * k) / 2}" y="${y + sw / 2 - (sw * k) / 2 - 18}" width="${sw * k}" height="${sw * k}"/>`; return; } }
      // Witcher: an open building space is a faint patch of ground with a small hammer over it.
      // Witcher: an open building space is only a hammer in your colour, shown once you pick the region.
      // Campaign: the Sprite Forge 3D pieces, standing on the plot's front edge, flag flying (js/pieces3d.js).
      if (b && P3()) {
        const id = seasonal(pieceFor(b, c.id, i), S.season === 'winter');
        if (id) {
          const fx3 = spots[i].x; const fy3 = spots[i].y + sw / 2 + 10; const key = `${c.id}:b${i}`; seen3[key] = { id, x: fx3, y: fy3 };
          h += `<g data-pc="${b.t === 'ruin' ? 'b:ruin' : `b:${b.t}:${b.f}`}" data-bk="${key}">${pieceSVG(id, fx3, fy3, { f: b.t === 'ruin' ? null : b.f, mirror: hashF(c.id, i + 70) < 0.5, windLeft: windLeft3(), o: (c.id * 3 + i) % 8 })}</g>`;
          return;
        }
      }
      if (!b) h += W2 ? `<g class="bspot" data-pc="space"><g transform="rotate(-35 ${x + sw / 2} ${y + sw / 2})">${useIcon('hammer', x + sw / 2, y + sw / 2, 96, myColour())}</g></g>` : `<rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="10" fill="rgba(120,85,45,.28)" stroke="#5a3e22" stroke-width="10" stroke-dasharray="24 16"/>`;
      else if (b.t === 'ruin' && W2) h += `<g data-pc="b:ruin"><rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="26" fill="#ebe3cf" stroke="#5a1a16" stroke-width="8"/>${useIcon('bird', x + sw / 2, y + sw / 2, 118, MONSTER_C)}</g>`; // a bone-white ruin with the Monster claw
      else if (b.t === 'ruin') h += `<rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="26" fill="#a39d90" stroke="#5c564a" stroke-width="8"/>${useIcon('ruin', x + sw / 2, y + sw / 2, 120, '#4a453c')}`;
      else {
        h += `<g data-pc="b:${b.t}:${b.f}"><rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="26" fill="${FACTIONS[b.f].color}" stroke="#2e2618" stroke-width="8"/>`;
        h += (b.t === 'base' ? useIcon(b.suit, x + sw / 2, y + sw / 2, 125, '#fff') : useIcon(b.t, x + sw / 2, y + sw / 2, 120, '#fff')) + '</g>';
      }
    });
    // Pieces still walking here aren't drawn at their destination until they arrive.
    const shown = (f) => (st.w[f] || 0) - (hold && hold.cid === c.id && hold.f === f ? hold.n : 0);
    const units = ORDER.filter((f) => shown(f) > 0 && !(proHide && proHide.hunt && f === 'wildhunt') && !(proHide && proHide.nil && f === 'marquise')).map((f) => ({ f, n: shown(f) })); // the intro keeps the Empire's soldiers off until the Emperor marches in
    const vbUs = witchersAt('c', c.id); const vbHere = vbUs.length > 0;
    const count = units.length + (vbHere ? 1 : 0);
    const K = figK();
    h += fallenHTML(c, W2 ? core : R);
    let fh = ''; // this settlement's figures
    const mon = monsterAt(S, c.id);
    const fight = fightAt[c.id];
    // The Wild Hunt: Hounds run as their own pack beside the Riders (js/wildhunt.js).
    const hh = S.players.some((p) => p.f === 'wildhunt' && p.wh) ? houndsAt(S, c.id) : 0;
    const here = units.map((u) => ({ f: u.f, n: u.f === 'wildhunt' ? Math.max(0, u.n - hh) : u.n }));
    if (vbHere) here.push({ f: 'vagabond', n: vbUs.length, us: trio(S) ? vbUs : undefined });
    let monX = c.x + (W2 ? core * 0.72 : R * 0.5); let monY = W2 ? c.y + core * 0.28 : c.y + 20;
    // The tokens here, one piece per kind and owner; on the campaign map each has a spot on the ring.
    const tl = tokPlaces(c, st, core, W2);
    const tokFeet = {}; for (const g of tl) if (g.ring && g.f) (tokFeet[g.f] ||= []).push(g.foot);
    if (W2) {
      // Witcher maps: each army gathers at a spot of its own, spread round the settlement: by one of its
      // own buildings or tokens if it has any here, otherwise by an open building space, a ruin or a point
      // on the rim. A monster that crawled out of a ruin lurks beside it. (The campaign: anchorsCampaign().)
      const A = anchorsFor(c, st, core, spots, sw, here, mon, tokFeet);
      ANCHORS[c.id] = A;
      if (A.monster) [monX, monY] = A.monster;
      for (const u of here) { const v = visit && visit.cid === c.id && visit.f === u.f ? [visit.x, visit.y] : A[u.f]; u.x = v[0]; u.y = v[1]; if (A.face && A.face[u.f] !== undefined && !(visit && visit.cid === c.id && visit.f === u.f)) u.face = A.face[u.f]; }
      if (CONT()) here.sort((p, q) => p.y - q.y); // those standing further back are drawn first
      const wh = here.find((u) => u.f === 'wildhunt'); if (hh && wh) here.push({ f: 'hound', n: hh, x: wh.x - 170, y: wh.y + 60 });
    } else {
      const widths = here.map((u) => squadWidth(u.n) * K);
      const total = widths.reduce((a, b) => a + b, 0);
      const scale = Math.min(1, 620 / total);
      let cx = c.x - (total * scale) / 2;
      here.forEach((u, i) => { const w = widths[i] * scale; u.x = cx + w / 2; u.y = c.y + 110; u.sc = scale; cx += w; });
    }
    // Everyone sharing a settlement turns to face the others (the sprites mirror; there are no new frames):
    // a squad faces the middle of the rest, and in a battle the two sides face each other.
    const xOf = (f) => (f === 'monster' ? (mon ? monX : null) : (here.find((u) => u.f === f) || {}).x ?? null);
    for (const u of here) {
      if (away && away.cid === c.id && away.f === u.f) continue; // off fighting (or walking back)
      let tx = null;
      if (fight && (u.f === fight.a || u.f === fight.d)) tx = xOf(u.f === fight.a ? fight.d : fight.a);
      if (tx === null && u.face !== undefined) tx = u.face;
      if (tx === null) { const o = here.filter((v) => v !== u).map((v) => v.x).concat(mon ? [monX] : []); if (o.length) tx = o.reduce((a, b) => a + b, 0) / o.length; }
      if (!u.n) continue;
      fh += squad(u.x, u.y, u.f, u.n, { scale: (u.sc || 1) * K, cid: c.id, flip: tx !== null && tx < u.x - 1, us: u.us });
    }
    if (mon) fh += monsterFig(monX, monY, c.id, mon, here.length ? (here.reduce((a, u) => a + u.x, 0) / here.length < monX ? -1 : 1) : 1); // a monster turns on whoever is there
    tl.forEach((g, i) => {
      const { t, k, x, y } = g;
      if (W2 && pixelPieces && pieceHref(t, null, pieceStyle)) {
        const z = 210; h += `<image class="px" href="${pieceHref(t, null, pieceStyle)}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"/>`;
        if (k > 1) h += `<circle cx="${x + 70}" cy="${y - 60}" r="48" fill="#2e2618"/><text x="${x + 70}" y="${y - 58}" class="cnt" font-size="70">${k}</text>`;
        return;
      }
      if (t === 'eredin' && ((proHide && proHide.hunt) || (hold && hold.e && hold.cid === c.id))) return;
      if (t === 'eredin' && hasSprite('eredin')) { const wa = ANCHORS[c.id] && ANCHORS[c.id].wildhunt; fh += squad(wa ? wa[0] + 150 : x, wa ? wa[1] - 40 : y + 60, 'eredin', 1, { scale: figK() * 1.2, cid: c.id }); return; } // Eredin rides as his own figure
      if (t === 'jarl' && hasSprite('jarl')) { fh += squad(x, g.foot ? g.foot[1] : y + 60, 'jarl', 1, { scale: figK() * 1.15, cid: c.id }); return; } // the Jarl stands as his own figure
      const own0 = g.own0;
      const tid = P3() && seasonal(pieceFor(own0, c.id, i), S.season === 'winter');
      if (tid && pieceFor(own0, c.id, i)) { // campaign: the 3D token at its foot (worked out by tokPlaces())
        let [tx3, ty3] = g.foot || [x, y + 70];
        if (!g.foot && isWaterPiece(tid)) { const lane = SEA_PATHS.find(([a, b2]) => a === c.id || b2 === c.id); if (lane) [tx3, ty3] = seaSpot(c, core, CLEARINGS[lane[0] === c.id ? lane[1] : lane[0]]); }
        if (!g.foot && t === 'keep') [tx3, ty3] = [c.x, c.y + core * 0.35]; // the Imperial Palace stands in the heart of Vizima
        const key = g.key || `${c.id}:t${t}`; seen3[key] = { id: tid, x: tx3, y: ty3, n: k };
        h += `<g data-pc="t:${t}:${own0 && own0.f ? own0.f : ''}" data-bk="${key}">${pieceSVG(tid, tx3, ty3, { f: own0 && own0.f, mirror: t !== 'keep' && hashF(c.id, i + 90) < 0.5, windLeft: windLeft3(), o: (c.id * 5 + i) % 8, k: t === 'keep' ? (CONT() && !BIG_KEEPS ? 0.75 : 1.1) : 1 })}</g>`;
        if (k > 1) h += `<circle cx="${tx3 + 90}" cy="${ty3 - 150}" r="48" fill="#2e2618"/><text x="${tx3 + 90}" y="${ty3 - 148}" class="cnt" font-size="70">${k}</text>`;
        return;
      }
      const own = g.own0; const fill = t === 'symp' ? FACTIONS.alliance.color : t === 'keep' ? '#fffaf0' : own && own.f && FACTIONS[own.f] && !['wood'].includes(t) ? FACTIONS[own.f].color : '#a8743f';
      const col = t === 'keep' ? FACTIONS.marquise.color : '#fff';
      h += `<g data-pc="t:${t}:${own && own.f ? own.f : ''}"><circle cx="${x}" cy="${y}" r="78" fill="${fill}" stroke="#2e2618" stroke-width="8"/>${useIcon(t === 'hold' ? 'citadel' : t, x, y, 105, col)}</g>`;
      if (k > 1) h += `<circle cx="${x + 70}" cy="${y - 60}" r="48" fill="#2e2618"/><text x="${x + 70}" y="${y - 58}" class="cnt" font-size="70">${k}</text>`;
    });
    // The Wild Hunt: a rift (face down: you see where, not what) and the White Frost.
    if (P3() && S.hunt && S.hunt.rifts && S.hunt.rifts.some((r) => r.cid === c.id)) h += `<g class="rift">${pieceSVG('rift', c.x - core * 0.6, c.y - core * 0.7 + 120, { o: c.id % 8 })}</g>`;
    else if (S.hunt && S.hunt.rifts && S.hunt.rifts.some((r) => r.cid === c.id)) { const rx = W2 ? c.x - core * 0.6 : c.x; const ry = W2 ? c.y - core * 0.7 : c.y - R; h += `<g class="rift"><circle cx="${rx}" cy="${ry}" r="86" fill="#14202e" stroke="#9fd8ff" stroke-width="12" opacity=".92"/><circle cx="${rx}" cy="${ry}" r="54" fill="none" stroke="#5aa8e0" stroke-width="8" stroke-dasharray="30 18"/>${useIcon('question', rx, ry, 90, '#d8f0ff')}</g>`; }
    if (P3() && S.frozen && S.frozen.includes(c.id)) h += pieceSVG('frost', c.x + core * 0.5, c.y - core * 0.6 + 100, { o: c.id % 8 });
    if (S.frozen && S.frozen.includes(c.id)) h += `<circle class="frost" cx="${c.x}" cy="${c.y}" r="${hitR - 30}" fill="rgba(200,232,255,.28)" stroke="#e8f6ff" stroke-width="14" stroke-dasharray="40 26"/>`;
    // A bounty: a wanted notice in the faction's colour, with the cards on offer.
    const bnt = bountiesAt(S, c.id, true); // Witcher bounties and Nilfgaard's gold for the Scoia'tael (ringed in their green)
    if (bnt.length) {
      const bx = W2 ? c.x - 40 : c.x + R - 60; const by = W2 ? c.y - core * 0.72 : c.y - R + 40;
      const tf = bnt[0].target; const k = bnt.reduce((t, b) => t + b.cards.length, 0);
      if (P3()) h += `<g class="bounty">${pieceSVG(seasonal('bounty', S.season === 'winter'), bx, by + 90, { o: c.id % 8 })}<circle cx="${bx + 80}" cy="${by - 70}" r="44" fill="${tf === 'monster' ? MONSTER_C : FACTIONS[tf] ? FACTIONS[tf].color : '#8a7a5a'}" stroke="${bnt[0].for ? FACTIONS.alliance.color : '#fff'}" stroke-width="${bnt[0].for ? 14 : 8}"/><text x="${bx + 80}" y="${by - 68}" class="cnt" font-size="60">${k}</text></g>`;
      else h += `<g class="bounty"><rect x="${bx - 70}" y="${by - 85}" width="140" height="170" rx="10" fill="#e9dcb8" stroke="${tf === 'monster' ? MONSTER_C : FACTIONS[tf] ? FACTIONS[tf].color : '#8a7a5a'}" stroke-width="14"/>${useIcon('coin', bx, by - 10, 96, '#6b4a1e')}<text x="${bx}" y="${by + 70}" class="cnt" font-size="54" fill="#3a2a14">${k}</text></g>`;
    }
    // (No question mark over a ruin: the ruin marker itself says there's something to find.)
    if (CONT()) h += brazierHTML(c, core, cRingSpots(c.id));
    h += `<circle class="shade" cx="${c.x}" cy="${c.y}" r="${hitR}"/>`;
    h += '</g>';
    if (fh) figs.push([c.y, `<g class="figs" data-clearing="${c.id}">${fh}</g>`]);
  }
  // Figures stand over every building, token and marker, the nearer (further south) in front.
  h += figs.sort((a, b) => a[0] - b[0]).map((f) => f[1]).join('');
  h += courtHTML();
  h += lairsHTML();
  h += naglfarHTML();
  for (const f of FORESTS) { const us = witchersAt('f', f.id); if (us.length) h += vbPawn(f.x, f.y, trio(S) ? us : undefined); }
  $('dyn').innerHTML = h;
  if (CONT()) setLights(boardLights(seen3));
  if (P3()) diffPieces(seen3);
  syncRoads();
}

// ---- Cards: what each one does, in plain words ----
// Stone cards stay in front of you once crafted; paper cards take effect once and are discarded.
function cardInfo(c) {
  const info = CARD_INFO[c.key];
  const where = c.suit === 'bird' ? 'any' : `a ${c.suit}`;
  if (info.kind === 'item') return { tag: 'Paper', cls: 'paper', kindName: 'Item', text: `Gain ${info.item === 'tea' ? 'a pot of tea' : `a ${info.item}`} and score ${info.vp} VP.`, note: 'Crafted once, then the card is discarded.' };
  if (info.kind === 'persistent') return { tag: 'Stone', cls: 'stone', kindName: 'Lasting effect', text: info.text, note: 'Stays on your board once crafted.' };
  if (info.kind === 'favor') return { tag: 'Paper', cls: 'paper', kindName: 'Favor', text: info.text, note: 'A one-off favor, then discarded.' };
  if (info.kind === 'ambush') return { tag: 'Ambush', cls: 'ambush', kindName: 'Battle trick', text: `When you're attacked in ${where} clearing, deal 2 hits before the dice are rolled.`, note: 'An attacker can cancel it with an ambush of their own.' };
  return { tag: 'Dominance', cls: 'dom', kindName: 'Victory', text: info.text, note: 'Swap points for a different way to win.' };
}
function cardHTML(c, hot, me) {
  const info = CARD_INFO[c.key]; const d = cardInfo(c);
  const cost = c.cost ? c.cost.map((x) => suitIc(x, 13)).join('') : '';
  const can = me && c.cost && canCraft(S, me.f, c);
  return `<div class="hc ${hot ? 'hot' : ''}" data-card="${c.id}" style="--suit:${SUITC[c.suit]}">
    <div class="hc-top">${suitIc(c.suit, 16)}<b>${esc(info.name)}</b>${info.kind === 'item' ? ic(info.item, '#5a4a30', 15) : ''}<span class="tag ${d.cls}">${d.tag}</span></div>
    <div class="hc-txt">${escT(d.text)} <span class="muted">${escT(d.note)}</span></div>
    ${cost ? `<div class="hc-cost">Craft ${cost}${can ? '<span class="ok">ready</span>' : ''}</div>` : ''}
  </div>`;
}

// Your hand: a fan of cards peeking up at the bottom right. Tap it to raise it; it rises by itself
// when the choice in front of you is a card (craft, discard, ambush and so on).
let fanUp = false;
// A card choice raises the hand by itself, but you can put it away to look at the map first; the game
// waits until you open the hand again and pick (handAway holds the prompt it was put away for).
let handAway = null;
const handForced = () => !!(pending && handHot().size && handAway !== pending);
function putHandAway() { fanUp = false; if (pending && handHot().size) handAway = pending; render(); }
function renderHand() {
  const el = $('hand');
  const human = S.players.find(mine);
  if (!human || S.phase === 'over') { el.innerHTML = ''; el.className = ''; return; }
  const hk = handHot();
  const choosing = !!(pending && hk.size);
  const auto = choosing && handAway !== pending;
  const up = fanUp || auto;
  const cards = human.hand; const n = cards.length;
  // Spending a card for its suit (Decree, supporters, Overwork, Train, Outrage...): its name and ability
  // don't matter, so each card wears a big suit badge and the text fades back.
  const bySuit = !!(pending && hk.size && (pending.prompt.bySuit || pending.prompt.options.some((o) => o.bySuit)));
  let h = cards.map((c, i) => `<div class="fc ${hk.has(c.id) ? 'hot' : ''}" data-card="${c.id}" style="--i:${i - (n - 1) / 2};--n:${n}"><div class="fc-in">${bigCardHTML(c)}</div></div>`).join('');
  if (!n) h = '<div class="fan-empty">No cards</div>';
  if (up && choosing) h += `<div class="fan-cap"><span>${escT(cap1(pending.prompt.text || 'Pick a card'))}</span><button class="fan-x">Look at the map</button></div>`;
  else if (up) h += `<div class="fan-cap"><button class="fan-x">Put away</button></div>`;
  else h += `<div class="fan-n">${n}</div>${choosing ? '<div class="fan-wait">Pick a card</div>' : ''}`;
  el.className = `${up ? 'up' : ''} ${hk.size ? 'glow' : ''} ${bySuit ? 'bysuit' : ''} ${choosing && !up ? 'waiting' : ''}`;
  el.innerHTML = txH(h);
}

const BLDIC = (t) => ic(t, '#e6dcc0', 15);
function detailHTML(p) {
  let h = '';
  if (p.items.length) h += `<div class="row">Items: ${p.items.map((i) => ic(i, '#e6dcc0', 15)).join('')}</div>`;
  if (p.f === 'marquise') {
    const parts = ['sawmill', 'workshop', 'recruiter'].map((t) => { const n = countOnMap(S, 'marquise', t); return `${BLDIC(t)} <b>${n}</b>/${MARQUISE.max}${n < MARQUISE.max ? ` <span class="muted">(${buildCost(S, n)}${ic('wood', '#a8743f', 12)})</span>` : ''}`; });
    h += `<div class="row">${parts.join(' · ')}</div><div class="row">Supply <b>${MARQUISE.warriors - countOnMap(S, 'marquise', 'warrior')}</b> · Wood <b>${countOnMap(S, 'marquise', 'wood')}</b></div>`;
  }
  if (p.f === 'eyrie' && p.ey) {
    const L = EYRIE.leaders[p.ey.leader];
    h += `<div class="row">${L ? `<b>${L.name}</b>` : ''} · Roosts <b>${countOnMap(S, 'eyrie', 'roost')}</b>/${EYRIE.roosts} · Supply <b>${EYRIE.warriors - countOnMap(S, 'eyrie', 'warrior')}</b></div>`;
    h += '<div class="decree">' + EYRIE.columns.map((k) => `<div><div class="h">${k}</div>${p.ey.decree[k].map((c) => (c.vizier ? ic('crown', '#e6c86a', 14) : suitIc(c.suit, 14))).join('')}</div>`).join('') + '</div>';
  }
  if (p.f === 'alliance' && p.al) {
    const bases = S.board.flatMap((c) => c.b.filter((b) => b && b.t === 'base').map((b) => suitIc(b.suit, 14)));
    h += `<div class="row">Supporters <b>${p.al.supporters.length}</b>${S.opts && S.opts.elfRise ? '/' + refugeeCap(S) : ''} · Officers <b>${p.al.officers}</b> · Sympathy <b>${countOnMap(S, 'alliance', 'symp')}</b>/${ALLIANCE.tokens} · Bases ${bases.join('') || 'none'}</div>`;
  }
  if (p.f === 'vagabond' && p.vb) {
    const itemsH = (items) => items.map((i) => `<span class="pill item ${i.d ? 'd' : ''} ${i.x ? 'x' : ''}" title="${i.t}${i.x ? ' (exhausted)' : ''}${i.d ? ' (damaged)' : ''}">${ic(i.t, '#e6dcc0', 15)}</span>`).join('');
    const where = (l) => (l ? (l.k === 'f' ? forestName(l.id) : cname(l.id)) : '');
    if (p.team) { // three witchers: one row each, and who's yet to come or has fallen
      const live = pawns(S);
      p.team.forEach((t, i) => { const w = live.find((x) => x.i === i); h += `<div class="row"><b>${VAGABOND.characters[t.char].name}</b> · ${w ? `${where(w.loc)} · ${itemsH(w.items)}` : t.dead ? 'fallen' : 'not yet come'}</div>`; });
    } else h += `<div class="row"><b>${VAGABOND.characters[p.vb.char].name}</b> · ${where(p.vb.loc)} · ${itemsH(p.vb.items)}</div>`;
    h += `<div class="row">${Object.entries(p.vb.rel).map(([f, r]) => `${FACTIONS[f].short} <b>${relLabel(r)}</b>`).join(' · ')}</div>`;
    h += `<div class="row">Quests ${p.vb.quests.map((q) => `<span class="pill">${suitIc(q.suit, 12)} ${q.req.map((t) => ic(t, '#e6dcc0', 12)).join('')}</span>`).join('')} · done ${p.vb.done.length}</div>`;
  }
  return h;
}

function vpHTML(p) {
  const delta = p.vp - (lastVP[p.f] ?? p.vp);
  return `<span class="vp">${p.dominance ? ic('crown', '#b8860b', 16) + suitIc(p.dominance, 14) : p.coalition ? `${ic('crown', '#b8860b', 15)}<small style="color:${FACTIONS[p.coalition].color}">${FACTIONS[p.coalition].short}</small>` : p.vp}${delta > 0 ? `<span class="vpfloat">+${delta}</span>` : ''}</span>`;
}

// Opponents: tiles down the right-hand side (whoever is shown on the bottom bar is left out).
// Tap one for its details.
let popFor = null;
const relWord = (r) => (r === 'hostile' ? 'hostile' : r === 'allied' ? 'allied' : null);
function tileSub(p, me) {
  const bits = [`${p.hand.length} card${p.hand.length === 1 ? '' : 's'}`];
  if (p.f === 'eyrie' && p.ey && EYRIE.leaders[p.ey.leader]) bits.push(EYRIE.leaders[p.ey.leader].name);
  if (p.f === 'alliance' && p.al) bits.push(`${countOnMap(S, 'alliance', 'symp')} sympathy`);
  if (treasuryOn(S)) bits.push(coinWord(p.f, coins(S, p.f))); // the campaign's treasury
  else if (p.f === 'guilds' && p.gu) bits.push(`${p.gu.coin} coin`);
  if (p.f === 'church' && p.ch) bits.push(`${p.ch.hunters} hunters${p.ch.heresy ? `, ${p.ch.heresy} heresy` : ''}`);
  if (p.f === 'mahakam' && p.ma) bits.push(`${p.ma.halls} below, ${p.ma.elders.length} elders`);
  if (p.f === 'skellige' && p.sk) bits.push(p.sk.mood ? `${p.sk.mood}` : 'the Jarl');
  if (p.f === 'wildhunt' && p.wh) { const sl = whSlaves(p); bits.push(`${sl ? `${sl} slaves aboard` : 'no slaves'}${p.wh.ciri ? ', holds Ciri' : ''}`); }
  if (p.f === 'vagabond' && p.vb && me && relWord(p.vb.rel[me.f])) bits.push(`${relWord(p.vb.rel[me.f])} to you`);
  if (me && p.f !== 'vagabond' && me.f === 'vagabond' && me.vb && relWord(me.vb.rel[p.f])) bits.push(relWord(me.vb.rel[p.f]));
  const pact = ((S.deals && S.deals.pacts) || []).find((x) => x.a === p.f || x.b === p.f);
  if (pact) bits.push(`truce with ${FACTIONS[pact.a === p.f ? pact.b : pact.a].short}`);
  const al = allyOf(S, p.f); if (al) bits.unshift(`allied with ${FACTIONS[al].short}`); // alliances first: they last
  return bits.slice(0, 2).join(' · ');
}
function renderOpps() {
  const active = S.players[S.cur];
  const me = S.players.find(mine);
  const shown = barFaction();
  void shown; // every faction gets a tile now, yours included
  $('opps').innerHTML = S.players.map((p) => `<button class="opp tile ${mine(p) ? 'me' : ''} ${active === p && S.phase === 'play' ? 'active' : ''} ${popFor === p.f ? 'open' : ''} ${turnBanner && turnBanner.f === p.f ? 'away' : ''}" data-f="${p.f}" data-tip="f" style="--fc:${FACTIONS[p.f].color}"><span class="t-sig">${sigil(p.f, FACTIONS[p.f].color, 38, THEME.id === 'witcher')}</span><span class="t-n">${FACTIONS[p.f].short}${ONLINE && seatName(p.f) && !mine(p) ? ` <i>(${esc(seatName(p.f))})</i>` : ''}${mine(p) ? ' <i>(you)</i>' : ''}</span>${vpHTML(p)}${questTag(p)}<span class="t-s">${escT(tileSub(p, me))}</span>${THEME.id === 'witcher' ? `` : ''}</button>`).join('')
    + `<div class="deck" data-tip="deck">${ic('cards', '#cfc3a6', 13)} ${S.deck.length} in the deck${S.domAvail.length ? ' · ' + S.domAvail.map((d) => suitIc(d.suit, 13)).join('') : ''}</div>`;
  const pop = $('oppPop'); document.body.classList.toggle('popOpen', !!popFor);
  if (popFor) {
    const p = S.players.find((x) => x.f === popFor);
    pop.innerHTML = txH(popHTML(p)); hideTip(true);
    pop.classList.remove('hidden');
  } else pop.classList.add('hidden');
}

// Cards you draw each Evening, so building bonuses are easy to see.
function drawCount(p) {
  if (p.f === 'marquise') { const r = countOnMap(S, 'marquise', 'recruiter'); return 1 + MARQUISE.drawAt.filter((k) => r >= k).length; }
  if (p.f === 'eyrie') { const r = countOnMap(S, 'eyrie', 'roost'); return 1 + EYRIE.drawAt.filter((k) => r >= k).length; }
  if (p.f === 'alliance') return 1 + countOnMap(S, 'alliance', 'base');
  if (p.f === 'vagabond' && p.vb) return 1 + p.vb.items.filter((i) => i.t === 'coin' && !i.d).length;
  if (p.f === 'guilds') return 1 + Math.floor(countOnMap(S, 'guilds', 'trade') / 3);
  if (p.f === 'church') return 1 + Math.floor(countOnMap(S, 'church', 'temple') / 3);
  if (p.f === 'mahakam') return 1 + countOnMap(S, 'mahakam', 'market') + (p.ma && p.ma.elders.includes('brewmaster') ? 1 : 0);
  if (p.f === 'skellige') return 1 + Math.floor(countOnMap(S, 'skellige', 'longhall') / 3);
  if (p.f === 'wildhunt') return huntDraw(S);
  return 1;
}
const DRAW_WHY = { marquise: 'recruiters', eyrie: 'roosts', alliance: 'bases', vagabond: 'undamaged coins', guilds: 'trading houses', church: 'temples', mahakam: 'trading halls', skellige: 'longhalls', wildhunt: 'winter' };
// The left of the bottom bar: your faction on your turn, or the faction playing now on theirs.
const barFaction = () => { const c = S && S.players[S.cur]; const me = S && S.players.find(mine); return c && !mine(c) && S.phase === 'play' ? c.f : me ? me.f : null; };
// The Decree (Edict) on the bar: one chip per column, the column's name then its cards in order.
// Advisors (viziers) are gold crowns; an empty column shows a dash. Hover for the card names.
function decreeMini(p) {
  return `<div class="dmini" data-tip="edict" data-f="${p.f}">` + EYRIE.columns.map((k) => {
    const cs = p.ey.decree[k];
    return `<span class="dcol ${cs.length ? '' : 'empty'}"><i>${k}</i>${cs.length ? cs.map((c) => (c.vizier ? `<b class="viz">${ic('crown', '#e6c86a', 13)}</b>` : suitIc(c.suit, 13))).join('') : '<em>–</em>'}</span>`;
  }).join('') + '</div>';
}
// The Decree as a small table in the Eyrie's tile: the four columns, and under each the suit of every card.
// Your own Decree sits on the left under the phases; everyone can open it from the Eyrie's tile.
function renderEdict() {
  const el = $('edict'); if (!el) return;
  const me = S.players.find(mine);
  el.innerHTML = me && me.f === 'eyrie' && me.ey && S.phase === 'play' ? txH(decreeTable(me)) : '';
}
function decreeTable(p) {
  // While the Decree is being carried out, its column is lit and the cards already used are dimmed.
  const run = S.ts && S.ts.f === p.f && S.ts.decree;
  const col = (k) => (run ? (run.col === k ? ' dt-on' : EYRIE.columns.indexOf(k) < EYRIE.columns.indexOf(run.col) ? ' dt-past' : '') : '');
  const used = (k, i) => (run && (run.col === k ? run.done.includes(i) : EYRIE.columns.indexOf(k) < EYRIE.columns.indexOf(run.col)) ? ' class="dt-used"' : '');
  return `<span class="dtab${run ? ' dt-run' : ''}" data-tip="edict" data-f="${p.f}">${EYRIE.columns.map((k) => `<span class="dt-col${col(k)}"><span class="dt-h">${k}</span><span class="dt-c">${p.ey.decree[k].length ? p.ey.decree[k].map((c, i) => `<span${used(k, i)}>${c.vizier ? ic('crown', '#e6c86a', 13) : suitIc(c.suit, 13)}</span>`).join('') : '<i>–</i>'}</span></span>`).join('')}</span>`;
}
function edictTip(p) {
  const name = (c) => (c.vizier ? 'Loyal Vizier' : `${CARD_INFO[c.key] ? CARD_INFO[c.key].name : 'card'} (${c.suit})`);
  return `<div class="tip-h">Decree, carried out left to right</div>` + EYRIE.columns.map((k) => `<div><b style="text-transform:capitalize">${k}:</b> ${p.ey.decree[k].length ? p.ey.decree[k].map((c) => `${c.vizier ? ic('crown', '#e6c86a', 12) : suitIc(c.suit, 12)} ${esc(name(c))}`).join(', ') : '<span class="muted">nothing</span>'}</div>`).join('')
    + '<div class="tip-k">Each card needs a matching clearing (birds match any). If one can\'t be done, you fall into turmoil.</div>';
}
function renderMe() {
  const me = S.players.find(mine);
  const f = barFaction();
  const p = f && S.players.find((x) => x.f === f);
  if (!p) { $('me').innerHTML = ''; return; }
  const ours = p === me;
  const bits = [];
  if (p.f === 'marquise') bits.push(`<b>${MARQUISE.warriors - countOnMap(S, 'marquise', 'warrior')}</b> warriors`, `<b>${countOnMap(S, 'marquise', 'wood')}</b> wood`);
  if (p.f === 'eyrie' && p.ey) { const L = EYRIE.leaders[p.ey.leader]; if (L) bits.push(L.name); bits.push(`<b>${EYRIE.warriors - countOnMap(S, 'eyrie', 'warrior')}</b> warriors`); }
  if (p.f === 'alliance' && p.al) bits.push(`<b>${p.al.supporters.length}</b> supporters`, `<b>${p.al.officers}</b> officers`);
  if (p.f === 'vagabond' && p.vb) bits.push((p.team ? pawns(S).flatMap((w) => w.items) : p.vb.items).map((i) => `<span class="it ${i.d ? 'd' : ''} ${i.x ? 'x' : ''}">${ic(i.t, '#efe4c6', 14)}</span>`).join(''));
  if (ours) bits.push(`draw <b>${drawCount(p)}</b>`); else bits.push(`${p.hand.length} cards`);
  const who = ours ? FACTIONS[p.f].name : `${FACTIONS[p.f].short}'s turn`;
  let h = `<button class="crest" data-f="${p.f}" data-tip="f" style="--fc:${FACTIONS[p.f].color}">${sigil(p.f, FACTIONS[p.f].color, 34, THEME.id === 'witcher')}</button>
    <div class="mtxt"><div class="mname"><span class="fell">${esc(who)}</span>${vpHTML(p)}<small>${ours ? `/ ${(S.opts && S.opts.winVP) || RULES.winVP} VP` : 'VP'}</small></div>
    <div class="mstat">${bits.join(' · ')}</div>${p.f === 'eyrie' && p.ey ? decreeMini(p) : ''}</div>`;
  $('me').innerHTML = txH(h);
  // Tell you when a building bonus kicks in (or is lost).
  if (me && S.phase === 'play' && !quiet()) {
    const n = drawCount(me);
    if (lastDraw !== null && n !== lastDraw) toast(n > lastDraw ? `Bonus unlocked: you now draw <b>${n}</b> cards each Evening, thanks to your ${DRAW_WHY[me.f]}.` : `Bonus lost: you now draw <b>${n}</b> card${n === 1 ? '' : 's'} each Evening.`, n > lastDraw);
    lastDraw = n;
  } else lastDraw = null;
}
let lastDraw = null;
let pendingTuck = null;
let toastT = null;
function toast(html, good = true) {
  const t = $('toast');
  t.innerHTML = txH(html); t.className = good ? 'good' : 'bad';
  play(good ? 'score' : 'click');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 4500);
}
$('toast').addEventListener('click', () => $('toast').classList.add('hidden'));

// Your crafted Stone cards tuck behind the side panel with their titles peeking out.
// Hover to slide one out a little; click to read it full size.
const tuckK = () => (isPhone() ? 0.3 : 0.42);
const TUCK_TAB = () => (isPhone() ? 28 : 40);
function tuckSlot(i, n) {
  const side = $('rbar').getBoundingClientRect(); const bar = $('bbar').getBoundingClientRect();
  const k = tuckK(); const w = 364 * k; const h = 250 * k; // rotated: the card's height runs across
  const top = side.bottom + 10; const avail = Math.max(h, bar.top - 10 - top);
  const step = Math.min(h + 8, n > 1 ? (avail - h) / (n - 1) : h);
  return { left: side.right - TUCK_TAB(), top: top + i * step, w, h, k };
}
// Your Lasting (Stone) cards tuck in at the bottom of the left column, below the screen's edge with only
// their title strips showing, stacked one above another. Hover one to pull it up; click to read it.
const STRIP = () => (isPhone() ? 20 : 27);
function renderStones() {
  const el = $('stones');
  const p = S && S.players.find(mine);
  const cards = (p && p.craftedCards) || [];
  document.documentElement.style.setProperty('--stones', `${cards.length ? cards.length * STRIP() + 6 : 0}px`);
  if (!cards.length) { el.innerHTML = ''; return; }
  const have = [...el.children].map((c) => c.dataset.key).join();
  if (have !== cards.map((c) => c.key).join()) el.innerHTML = cards.map((c) => `<div class="tuck" data-key="${c.key}"><div class="tuck-in">${bigCardHTML(c)}</div></div>`).join('');
  const L = $('bbar').getBoundingClientRect(); const w = L.width || 196; const k = w / 250; const H = 364 * k;
  [...el.children].forEach((tk, i) => {
    // i = 0 is the lowest strip and sits in front; each one above peeks out a strip higher.
    tk.style.left = `${L.left}px`; tk.style.width = `${w}px`; tk.style.height = `${H}px`;
    tk.style.top = `${window.innerHeight - (i + 1) * STRIP()}px`; tk.style.zIndex = String(10 - i);
    tk.style.setProperty('--lift', `${-(H - (i + 1) * STRIP()) - 8}px`);
    tk.firstElementChild.style.transform = `scale(${k})`;
    if (pendingTuck === tk.dataset.key) { pendingTuck = null; tk.animate([{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
  });
}
$('stones').addEventListener('click', (e) => {
  const t = e.target.closest('.tuck'); if (!t) return;
  const p = S.players.find(mine);
  const c = p.craftedCards.find((x) => x.key === t.dataset.key);
  if (c) previewCard(c);
});
window.addEventListener('resize', () => { if (S) renderStones(); });

// The three-phase turn, like Risk's deploy, attack, fortify.
const PHASES = ['Birdsong', 'Daylight', 'Evening'];
const PHASE_HINT = {
  marquise: ['Wood appears at every sawmill.', 'Craft at workshops, then {A} actions: battle, march, recruit, build or overwork. Spend birds for more.', 'Draw cards, discard down to 5.'],
  eyrie: ['Add one to {E} cards to the Decree ({B}).', 'Craft at roosts, then carry out the Decree left to right, or fall into turmoil.', 'Score your roosts, draw, discard down to 5.'],
  alliance: ['Revolt and spread sympathy using supporters.', 'Craft at sympathy, mobilize supporters, train officers.', 'One military operation per officer, then draw.'],
  vagabond: ['Refresh items and slip to a neighbouring clearing or forest.', 'Exhaust items to move, battle, explore, aid, quest and more.', 'Rest in a forest to repair everything, then draw.'],
  guilds: ['Takings become coin; dividends if you own a trading house.', 'Craft, then spend coin: move (rivers too), battle, recruit by water, draw, or open a trading house.', 'Set your card price, draw, discard down to 5.'],
  church: ['Name the Heresy, then run conspiracies in its regions with witch hunters.', 'Craft, then rituals: reveal cards to build temples or recruit, spend them to score or ordain hunters. Two pilgrimages.', 'Revealed cards come back; draw, discard down to 5.'],
  mahakam: ['Dwarves muster in the Deep Halls.', 'Craft, two assembly actions (move, rise, battle, recruit, build, dig), then each elder\'s action.', 'Win over an elder, draw, discard down to 5.'],
  wildhunt: ['Naglfar takes a captive from every faction where it lies.', 'Four actions (six in winter): deploy Riders at Naglfar, the Navigator\'s Portal (a card of the destination\'s type), march, Hounds run, battle, sail Naglfar.', 'Draw 1 (2 in winter), then discard down to 5.'],
  skellige: ['Choose the clans\' mood, fires spread, recruit at longhalls.', 'Craft, clan actions (move, battle, longhall, recruit, fire, Raiders), then the Jarl\'s advance.', 'Tribute for regions you hold alone, draw, discard down to 5.'],
};
const PHASE_SHORT = { marquise: 'actions', eyrie: null, alliance: null, vagabond: null };
function renderPhase() {
  const p = S.players[S.cur];
  if (!p || S.phase !== 'play') { $('phasebar').innerHTML = S.phase === 'setup' ? '<span class="pchip now">Setting up</span>' : ''; return; }
  const cur = PHASES.indexOf(S.ts.phase);
  const left = mine(p) && p.f === 'marquise' && cur === 1 && S.ts.mq ? ` · ${S.ts.mq.left} left` : '';
  const hint = mine(p) && cur >= 0 ? PHASE_HINT[p.f][cur].replace('{A}', MARQUISE.actions).replace('{B}', EYRIE.maxBirds > 1 ? 'up to two birds, the second only with a suited card' : 'at most one bird').replace('{E}', ['', 'one', 'two', 'three', 'four'][EYRIE.decreeMax] || EYRIE.decreeMax) : '';
  $('phasebar').innerHTML = txH(PHASES.map((ph, i) => (i === cur ? `<span class="pchip now p${i}" style="--fc:${FACTIONS[p.f].color}" data-tip="phase" data-n="${ph}" data-h="${esc(tx(hint))}">${ph}${left}</span>` : `<span class="pchip ${i < cur ? 'done' : ''}">${ph}</span>`)).join('<span class="psep">›</span>'));
}
// Round and season, top centre.
function renderRound() {
  const s = curSeason();
  $('hudRound').innerHTML = S.phase === 'play' ? `Round ${S.round}${s ? ` · <span class="s-${s}">${s[0].toUpperCase() + s.slice(1)}</span>` : ''}` : '';
  $('hudRound').classList.toggle('hidden', S.phase !== 'play');
}

// The turn's actions sit in the bottom bar as buttons (End is the gold one). Choices inside an
// action float above the bar as see-through buttons, with any battle previews. While a bot
// plays, the bar shows what it's doing and the speed controls instead.
let lastTop = null; // the top-level choice of your current phase, kept while you're inside an action
let queuedTop = null; // an action tapped in the bar while inside another: taken once we're back out
let skipping = false; // "Skip to my turn"
// A Decree card's choices aren't a menu of actions: they show above the bar like any other step.
const isTop = (pr) => pr.type === 'action' && pr.top && !pr.decree && !(pr.focus && pr.focus.length);
const ACT_IC = [
  [/battle|strike|attack/i, '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>'],
  [/march|move|slip|roach|ride/i, '<path d="M5 12h14M13 6l6 6-6 6"/>'],
  [/recruit|train|mobili/i, '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0114 0v2"/>'],
  [/build|revolt|uprising/i, '<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-6h4v6"/>'],
  [/overwork|labour|labor/i, '<path d="M4 20L14 10M14 4l6 6-4 4-6-6z"/>'],
  [/craft/i, '<path d="M4 14h12l4-4H8zM8 14v6M14 14v6"/>'],
  [/deal/i, '<path d="M7 3h10v18l-5-3-5 3z"/>'],
  [/explore|ruin/i, '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'],
  [/aid|work for/i, '<path d="M12 21s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>'],
  [/quest|contract/i, '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M9 8h6M9 12h6"/>'],
  [/spread|sympathy|insurgen|organi/i, '<path d="M12 3c3 4 5 6.5 5 9.5a5 5 0 01-10 0C7 9.5 9 7 12 3z"/>'],
  [/repair|meditat|hideout|rest/i, '<path d="M14 7l3-3 3 3-3 3M17 4L8 13l-4 1 1-4 9-9"/>'],
  [/special|steal|day labo/i, '<path d="M12 3l2.5 6H21l-5 4 2 7-6-4-6 4 2-7-5-4h6.5z"/>'],
  [/extra action|\+1 action/i, '<path d="M12 5v14M5 12h14"/>'],
  [/dominance|coalition|sides|crown/i, '<path d="M3 18h18L19 7l-4 4-3-6-3 6-4-4z"/>'],
];
const hasActIcon = (label) => ACT_IC.some(([re]) => re.test(label));
const actIcon = (label) => { const m = ACT_IC.find(([re]) => re.test(label)); return `<svg class="aico" viewBox="0 0 24 24" aria-hidden="true">${m ? m[1] : '<circle cx="12" cy="12" r="3"/>'}</svg>`; };
const SHORT = [[/^spend an? (bird|monster)( card)? for \+1 action$/i, 'Extra action'], [/^take a dominance card$/i, 'Dominance'], [/^form a coalition|^take sides/i, 'Take sides']];
const shortLabel = (l) => { const s = SHORT.find(([re]) => re.test(l)); if (s) return s[1]; return shortLabel0(l).replace(/\s*\(.*\)\s*$/, ''); };
const shortLabel0 = (l) => cap1(String(l).replace(/\s*\((boot|sword|crossbow|torch|hammer|tea|coin|bag|sign|horse|potion|purse|satchel|toolkit)\)\s*$/i, ''));
// The fewest words that still say it, in the ruleset's own terms (the tooltip has the full label).
const WORDS = [[/^forced labour$/i, 'Labour'], [/^spread (sympathy|insurgency)$/i, 'Spread'], [/^resolve the (decree|edict)$/i, 'Resolve'], [/^take a dominance card$/i, 'Dominance'],
  [/^post a (bounty|contract)/i, 'Bounty'], [/^pay the scoia/i, 'Hire'], [/^(end|finish) (the )?/i, 'End '], [/^done (crafting|adding)$/i, 'Done'], [/^work for/i, 'Work for'], [/^extra action$/i, '+1 action'], [/^spend an? (bird|monster)( card)? for \+1 action$/i, '+1 action']];
function btnWord(label, end = false) {
  let w = tx(end ? cap1(label) : shortLabel(label));
  for (const [re, r] of WORDS) if (re.test(w)) { w = w.replace(re, r); break; }
  return cap1(w.trim());
}
// What another player is deciding when you're waiting on them during your own turn.
const WAIT_WHAT = { ambush: 'to decide whether to spring an ambush', counterAmbush: 'to decide whether to counter the ambush', sappers: 'to decide whether to use Sappers',
  armorers: 'to decide whether to use Armorers', brutal: 'to decide on Brutal Tactics', outrage: 'to pick the card they give', fieldHospital: 'to decide on Field Hospitals',
  hitChoice: 'to choose which piece to lose', damage: 'to choose which item takes the hit', dealBuy: 'to answer your offer', dealTruce: 'to answer your offer', dealSafe: 'to answer your offer', discard: 'to discard' };
const seatName = (f) => { const s = ONLINE && ONLINE.seats.find((x) => x.faction === f); return s && s.user_id ? s.name : null; };
function watchHTML(cur) {
  // What the bot did shows over its pieces and in the feed on the right; here just a quiet note until it acts.
  if (ONLINE && cur.human) return `<div class="watch">Waiting for ${esc(seatName(cur.f) || 'another player')} (${esc(FACTIONS[cur.f].name)})…</div>`;
  const acted = S.log.length && !S.log[S.log.length - 1].startsWith('—');
  return acted ? '' : `<div class="watch">${esc(FACTIONS[cur.f].name)} ${cur.f === 'alliance' || cur.f === 'vagabond' ? 'is' : 'are'} thinking…</div>`;
}
const SPEED_TIP = { 450: 'Bots play at a relaxed pace, every march, battle and voyage played out in full.', 120: 'Bots play quickly, still animated.', 0: 'Bots play at once, without animations.' };
function speedHTML() {
  const opts = [['450', 'Watch'], ['120', 'Fast'], ['0', 'Instant']];
  return `${opts.map(([v, l]) => `<button class="spb ${String(delay) === v && !skipping ? 'on' : ''}" data-speed="${v}" data-tip="b" data-n="${l}" data-t="${SPEED_TIP[v]}">${l}</button>`).join('')}${S && !S.players.some(mine) ? '' : `<button class="spb ${skipping ? 'on' : ''}" data-skip="1" data-tip="b" data-n="Skip to my turn" data-t="Race through the bots' turns until it's yours again, then back to your usual speed.">Skip</button>`}`;
}
function drawMenuSpeed() { $('mSpeed').innerHTML = speedHTML(); }
// The prompt's line, said simply. A Decree card reads "Decree: Battle in a fox clearing." rather than "Decree: battle (fox)".
function promptTitle(prompt) {
  const m = prompt.decree && /^Decree: (\w+) \((\w+)\)$/.exec(prompt.text || '');
  if (m) return `Decree: ${decreeWhere(m[1], m[2])}.`;
  return cap1(prompt.text || 'Choose');
}
// Actions you start by tapping a clearing (March, Battle, Build...) live on the map, not in the bar:
// the glowing clearings are your options. Only actions with no clearing (Craft, Recruit at every
// recruiter, Deals...) keep a button. Needs the hidden clearing options to be there to tap.
const mapOnly = (o, opts) => !!o.onMap && o.tone !== 'end' && opts.some((x) => x.hidden && String(x.id).startsWith('__c'));
function renderPrompt() {
  const el = $('prompt'); const acts = $('acts'); const bend = $('bend');
  const cur = S.players[S.cur];
  const human = S.players.find(mine);
  acts.innerHTML = ''; bend.innerHTML = '';
  setRing(null);
  if (!pending) {
    el.innerHTML = ''; el.className = '';
    if (ONLINE && ONLINE.waiting && S.phase === 'play' && mine(cur)) { el.className = 'hint'; el.innerHTML = txH(`<div class="cap">Waiting for ${esc(seatName(ONLINE.waiting) || 'another player')} (${esc(FACTIONS[ONLINE.waiting].name)}) ${esc(WAIT_WHAT[ONLINE.waitType] || 'to decide')}…</div>`); }
    if (S.phase === 'play' && cur && !mine(cur)) { acts.innerHTML = watchHTML(cur); }
    else if (S.phase === 'play' && lastTop && lastTop.turn === S.turn && lastTop.phase === S.ts.phase) {
      // Your action is playing out: keep the bar as it was, dimmed, so nothing jumps about.
      acts.innerHTML = txH(lastTop.options.filter((o) => !o.hidden && o.tone !== 'end' && !mapOnly(o, lastTop.options)).map((o) => `<button class="act ${lastTop.picked === o.id ? 'on' : ''}" disabled data-tip="act" data-l="${esc(o.label)}"><span>${esc(btnWord(o.label))}</span></button>`).join(''));
      const end = lastTop.options.find((o) => o.tone === 'end'); if (end) bend.innerHTML = txH(`<button class="endb" disabled>${esc(btnWord(end.label, true))}</button>`);
    }
    return;
  }
  const { prompt, f } = pending;
  const top = isTop(prompt);
  const myTurn = cur && human && cur === human && f === human.f;
  if (top) lastTop = { options: prompt.options, picked: null, turn: S.turn, phase: S.ts.phase };
  else if (prompt.decree || prompt.type === 'decreeOrder') lastTop = null; // resolving the Decree: the earlier menu no longer applies
  else if (lastTop && (lastTop.turn !== S.turn || lastTop.phase !== S.ts.phase)) lastTop = null;
  // The bar: this phase's actions.
  const barOpts = myTurn && lastTop ? lastTop.options : null;
  if (barOpts) {
    let a = ''; let e = '';
    for (const o of barOpts) {
      if (o.hidden || mapOnly(o, barOpts)) continue;
      if (!top && o.tone !== 'end' && prompt.options.some((x) => String(x.id) === String(o.id))) continue; // already round the settlement you picked
      const on = !top && lastTop.picked === o.id;
      const attr = top ? `data-opt="${esc(o.id)}"` : `data-top="${esc(o.id)}"`;
      if (o.tone === 'end') e += `<button class="endb" ${attr} data-tip="act" data-l="${esc(o.label)}">${esc(btnWord(o.label, true))}</button>`;
      else a += `<button class="act ${on ? 'on' : ''}" ${attr} data-tip="act" data-l="${esc(o.label)}"><span>${esc(btnWord(o.label))}</span></button>`;
    }
    acts.innerHTML = txH(a); bend.innerHTML = txH(e);
  } else if (cur && !mine(cur)) { acts.innerHTML = watchHTML(cur); }
  // Above the bar: the choice in front of you.
  if (top) {
    el.className = 'hint';
    el.innerHTML = txH(prompt.mapHint && prompt.options.some((o) => o.hidden) ? '<div class="cap">Tap a glowing clearing to act there.</div>' : '');
    return;
  }
  const perC = {};
  for (const o of prompt.options) if (o.clearing !== undefined && o.clearing !== null) perC[o.clearing] = (perC[o.clearing] || 0) + 1;
  let pills = ''; let tapped = 0; let back = '';
  const hk = handHot();
  // Spending a card for its suit: one simple slip per suit ("Town card") as well as the glowing cards in the hand.
  const bySuit = prompt.bySuit || prompt.options.some((o) => o.bySuit);
  const me = S.players.find(mine); const seenSuit = new Set();
  for (const o of prompt.options) {
    if (o.hidden) continue;
    if (bySuit && o.card !== undefined && o.card !== null && me) {
      const c = me.hand.find((k) => k.id === o.card);
      if (c && !seenSuit.has(c.suit)) {
        seenSuit.add(c.suit);
        const n = prompt.options.filter((x) => !x.hidden && me.hand.some((k) => k.id === x.card && k.suit === c.suit)).length;
        pills += `<button data-opt="${esc(o.id)}" class="pill">${suitIc(c.suit, 15)} ${THEME.id === 'witcher' ? { fox: 'Town', rabbit: 'Village', mouse: 'City', bird: 'Monster' }[c.suit] : SUITNAME[c.suit]} card${n > 1 ? ` <small>(${n})</small>` : ''}</button>`;
      }
      if (c) continue;
    }
    if (o.card !== undefined && o.card !== null && hk.has(o.card)) continue; // it's a glowing card in your hand
    if (o.clearing !== undefined && o.clearing !== null && perC[o.clearing] === 1) { tapped++; continue; }
    if (o.tone === 'back') { back = `<button data-opt="${esc(o.id)}" class="pill back">${actIcon('')}${/^(←\s*)?Back$/.test(o.label || 'Back') ? 'Back' : escT(o.label)}</button>`; continue; }
    pills += `<button data-opt="${esc(o.id)}" class="pill ${o.tone || ''}" data-tip="act" data-l="${esc(o.label)}">${escT(cap1(String(o.label).replace(/\s*\(\d+ moves?\)/, '')))}</button>`;
  }
  let h = '';
  const attack = prompt.options.some((o) => !o.hidden && o.battle && o.battle.length);
  const tapHint = tapped ? ` <span class="muted">Tap a glowing clearing${attack ? ' to attack there' : ''}.</span>` : '';
  h += `<div class="cap">${human && human.f !== f ? `<b style="color:${FACTIONS[f].color}">${esc(FACTIONS[f].name)}:</b> ` : ''}${escT(promptTitle(prompt))}${tapHint}</div>`;
  // Picked a clearing? Its choices go round it on the map; the column keeps just the caption.
  const anchor = prompt.focus && prompt.focus.length ? prompt.focus[prompt.focus.length - 1] : null;
  if (anchor !== null && pills) setRing(anchor, pills); // no Back slip: tap off the settlement instead
  else { setRing(null); h += `<div class="pills">${pills}${back}</div>`; }
  el.className = `choose ${hk.size ? 'over-fan' : ''}`;
  el.innerHTML = txH(h);
}

// ---- Choices around the clearing you picked ----
let ringAt = null;
function setRing(cid, html = '') {
  const r = $('ring');
  ringAt = cid; syncRoads();
  if (cid === null) { if (r.innerHTML) r.innerHTML = ''; r.classList.add('hidden'); return; }
  r.innerHTML = txH(html); r.classList.remove('hidden'); hideTip(true);
  placeRing();
}
// Called every frame (it follows the camera): pills fan out in an arc on whichever side has room.
function placeRing() {
  if (ringAt === null) return;
  const g = document.querySelector(`#map [data-clearing="${ringAt}"] .hit`) || document.querySelector(`#map [data-clearing="${ringAt}"]`);
  if (!g) return;
  const b = g.getBoundingClientRect(); const cx = b.left + b.width / 2; const cy = b.top + b.height / 2;
  let rad = Math.max(34, b.width / 2) + 14;
  if (CONT()) { // the campaign: out past the settlement's ring of pieces, so the slips don't cover them
    const c = CLEARINGS[ringAt]; const hitR = coreOf(ringAt) * 8 + 130;
    const far = Math.max(hitR, ...cRingSpots(ringAt).map((p) => Math.abs(p.x - c.x) + 100));
    rad = (b.width / 2) * (far / hitR) + 10;
  }
  const pills = [...$('ring').children]; const n = pills.length; if (!n) return;
  const K = uiOn || 1; // the HUD is scaled by K on tablets: work in screen pixels, then place in the HUD's own units
  const L = $('bbar').getBoundingClientRect().right + 8; const R = $('rbar').getBoundingClientRect().left - 8;
  const W = (p) => p.offsetWidth * K; const H = (p) => p.offsetHeight * K;
  const maxW = Math.max(...pills.map(W));
  const right = cx + rad + maxW < R || cx - rad - maxW < L;
  const gap = Math.max(...pills.map(H)) + 7 * K; const span = (n - 1) * gap;
  pills.forEach((p, i) => {
    const dy = -span / 2 + i * gap; // spread top to bottom
    const bend = Math.sqrt(Math.max(0, rad * rad - Math.min(rad, Math.abs(dy) * 0.6) ** 2)); // a gentle arc round the glade
    let x = right ? cx + bend : cx - bend - W(p);
    x = Math.max(L, Math.min(R - W(p), x));
    const y = Math.max(8, Math.min(window.innerHeight - H(p) - 8, cy + dy - H(p) / 2));
    p.style.transform = `translate(${Math.round(x / K)}px, ${Math.round(y / K)}px) rotate(${i % 2 ? 1 : -1.2}deg)`; // slips, slightly askew
  });
}

function renderLog() {
  if ($('logPanel').classList.contains('hidden')) return;
  $('log').innerHTML = S.log.slice(-150).map((l) => `<div class="${l.startsWith('—') ? 'rnd' : ''}">${escT(l)}</div>`).join('');
  $('logPanel').scrollTop = 1e9;
}

// Points scored since the last draw: a gold pop and the coin jingle (and the turn banner's VP).
function syncVP() {
  let gained = false;
  const show = animScale() > 0;
  for (const q of S.players) {
    if (lastVP[q.f] === undefined || q.vp === lastVP[q.f]) continue;
    const d = q.vp - lastVP[q.f];
    if (d > 0) gained = true;
    if (show) vpPop(q.f, d);
  }
  if (gained && show) play('vp');
  for (const q of S.players) lastVP[q.f] = q.vp;
  bannerVP();
  if (turnBanner && S.phase !== 'play') bannerHome();
}
function renderStatus() {
  // The bot feed was scrapped (Matthew, Dec 2026): the map and the pop-ups over the pieces tell the story.
  $('ticker').innerHTML = ''; $('ticker').classList.add('hidden'); return;
  const p = S.players[S.cur];
  // While a bot plays, the right bar shows its turn so far (newest last, in gold).
  const lines = [];
  if (p && !mine(p) && S.phase === 'play') for (let i = S.log.length - 1; i >= 0 && lines.length < 6; i--) { const l = S.log[i]; if (l.startsWith('—')) break; lines.unshift(l); }
  $('ticker').innerHTML = lines.length ? `<div class="fh">${esc(FACTIONS[p.f].short)}'s turn</div>` + lines.map((l, i) => `<div class="${i === lines.length - 1 ? 'new' : ''}" style="opacity:${(0.45 + 0.55 * (i + 1) / lines.length).toFixed(2)}">${escT(l)}</div>`).join('') : '';
  $('ticker').classList.toggle('hidden', !lines.length);
  $('btnRestart').disabled = !(p && mine(p) && turnSnap && S.phase === 'play' && (!ONLINE || pending));
  $('btnUndo').disabled = !(p && mine(p) && turnSnap && S.phase === 'play' && pending && (ONLINE ? onlineUndoPoint() : undoPoint()) >= 0);
}

// ---- Battle preview: likely hits each way, extras, and ambush risk ----
function sideStrength(f, cid) {
  if (f === 'vagabond') { const v = S.players.find((p) => p.f === 'vagabond'); return v.vb.items.filter((i) => i.t === 'sword' && !i.d).length; }
  return S.board[cid].w[f] || 0;
}
function battlePreview({ att, def, cid }) {
  if (def === 'monster') return monsterPreview(att, cid);
  const a = sideStrength(att, cid); const d = sideStrength(def, cid);
  let ea = 0; let ed = 0; let ma = 0; let md = 0;
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const hi = Math.max(x, y); const lo = Math.min(x, y);
    const ar = def === 'alliance' ? lo : hi; const dr = def === 'alliance' ? hi : lo;
    ea += Math.min(ar, a) / 16; ed += Math.min(dr, d) / 16;
    ma = Math.max(ma, Math.min(ar, a)); md = Math.max(md, Math.min(dr, d));
  }
  const extra = [];
  if (d === 0) { extra.push('defenceless: +1 hit'); ea += 1; ma += 1; }
  if (att === 'eyrie' && S.players.find((p) => p.f === 'eyrie').ey.leader === 'commander') { extra.push('Commander: +1 hit'); ea += 1; ma += 1; }
  { const tb = battleBonus(S, att, def, cid, true); if (!a) tb.a = 0; if (!d) tb.d = 0; if (tb.a) { ea += tb.a; ma += tb.a; } if (tb.d) { ed += tb.d; md += tb.d; } if (tb.why.length) extra.push(`${tb.why.join(', ')}: ${tb.a ? `you +${tb.a}` : ''}${tb.a && tb.d ? ', ' : ''}${tb.d ? `them +${tb.d}` : ''}`); } // forts and treasury upgrades (uncapped extra hits)
  const defP = S.players.find((p) => p.f === def);
  const risk = crafted(S, att, 'scouting_party') ? 'Scouting Party: ambushes can\'t touch you.' : defP.hand.length ? `They hold ${defP.hand.length} card${defP.hand.length > 1 ? 's' : ''}: an ambush would deal 2 hits first.` : 'No cards in hand, so no ambush.';
  const c = S.board[cid];
  const blds = c.b.filter((b) => b && b.f === def).length + c.tok.filter((t) => t.f === def && !palaceFixed(S, t)).length;
  return `<div class="bp" style="--fc:${FACTIONS[def].color}"><div class="bp-h">vs ${FACTIONS[def].short} in ${THEME.names ? '' : 'the '}${cname(cid)}</div>
    <div>You deal <b>~${ea.toFixed(1)}</b> (up to ${ma}) · they deal <b>~${ed.toFixed(1)}</b> (up to ${md})</div>
    <div class="muted">${a} vs ${d} ${def === 'vagabond' || att === 'vagabond' ? 'fighters' : 'warriors'}${blds ? ` · ${blds} building${blds > 1 ? 's' : ''}/token${blds > 1 ? 's' : ''} to hit once warriors fall` : ''}${def === 'alliance' ? ' · the Alliance defend with the higher die' : ''}${extra.length ? ' · ' + extra.join(', ') : ''}</div>
    <div class="muted">${risk}</div></div>`;
}

// One short line of odds for a choice button: "you ~2.1, them ~0.6" (the full preview is its tooltip).
function battleOdds({ att, def, cid }) {
  if (def === 'monster') {
    const m = monsterAt(S, cid); if (!m) return '';
    const a = sideStrength(att, cid); let kill = 0;
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if (Math.min(Math.max(x, y), a) >= m.hp) kill += 1 / 16;
    return `${Math.round(kill * 100)}% to slay`;
  }
  const a = sideStrength(att, cid); const d = sideStrength(def, cid);
  let ea = 0; let ed = 0;
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const hi = Math.max(x, y); const lo = Math.min(x, y); ea += Math.min(def === 'alliance' ? lo : hi, a) / 16; ed += Math.min(def === 'alliance' ? hi : lo, d) / 16; }
  if (d === 0) ea += 1;
  if (att === 'eyrie' && S.players.find((p) => p.f === 'eyrie').ey.leader === 'commander') ea += 1;
  { const tb = battleBonus(S, att, def, cid, true); ea += tb.a; ed += tb.d; }
  return `you ~${ea.toFixed(1)}, them ~${ed.toFixed(1)}`;
}
const plainText = (h) => { const d = document.createElement('div'); d.innerHTML = h.replace(/<\/div>/g, '\n'); return d.textContent.replace(/\n\s*/g, '\n').trim(); };
function monsterPreview(att, cid) {
  const m = monsterAt(S, cid); if (!m) return '';
  const a = sideStrength(att, cid); const pw = monsterPower(m); const dodge = att === 'vagabond' ? 1 : 0;
  let ea = 0; let ed = 0; let kill = 0;
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const hi = Math.max(x, y); const lo = Math.min(x, y);
    const dealt = Math.min(hi, a); ea += dealt / 16; ed += Math.max(0, Math.min(lo, pw) - dodge) / 16; if (dealt >= m.hp) kill += 1 / 16;
  }
  const vp = MONSTERS[m.t].rare ? 2 : 1;
  return `<div class="bp" style="--fc:${MONSTER_C}"><div class="bp-h">vs the ${monsterName(m).toLowerCase()} in ${cname(cid)}</div>
    <div>You deal <b>~${ea.toFixed(1)}</b> · it deals <b>~${ed.toFixed(1)}</b> (up to ${Math.max(0, pw - dodge)})</div>
    <div class="muted">${Math.round(kill * 100)}% chance to slay ${monsterN(m) > 1 ? 'one' : 'it'} for ${vp} VP · ${monsterN(m) > 1 ? `${monsterN(m)} in the pack, the front one has` : 'it has'} ${m.hp} hit${m.hp > 1 ? 's' : ''} left${dodge ? ' · the Witcher dodges one hit' : ''}</div></div>`;
}

// ---- Hover a clearing for its details ----
// Faction colours on the dark tooltips (Nilfgaard's near-black needs lifting).
const onDark = (f) => (FACTIONS[f].color === '#2e2d35' ? '#c9c4d4' : FACTIONS[f].color);
// Standing pacts for a faction (Witcher ruleset deals).
function pactRows(f) {
  const ps = ((S.deals && S.deals.pacts) || []).filter((x) => x.a === f || x.b === f);
  const al = allyOf(S, f);
  const ally = al ? `<div class="row">Allied with <b style="color:${onDark(al)}">${FACTIONS[al].short}</b>: they never fight each other, march through each other's lands, and share a win within ${ALLY_SHARE} VP. Breaking it costs ${ALLY_BREAK} VP.</div>` : '';
  return ally + ps.map((x) => { const o = x.a === f ? x.b : x.a; return `<div class="row">Pact with <b style="color:${onDark(o)}">${FACTIONS[o].short}</b> until ${FACTIONS[x.by].short}'s next turn</div>`; }).join('');
}
function clearingTip(cid) { return withFog(() => clearingTipSeen(cid)); }
function clearingTipSeen(cid) {
  const c = CLEARINGS[cid]; const st = S.board[cid];
  const r = ruler(S, cid);
  const rows = [];
  rows.push(`<div class="tip-h">${suitIc(c.suit, 16)} ${cap1(cname(cid))} ${THEME.names ? `<span class="muted">${SUITNAME[c.suit]}</span>` : 'clearing'}</div>`);
  rows.push(`<div>Ruled by <b style="color:${r ? onDark(r) : 'inherit'}">${r ? FACTIONS[r].short : 'nobody'}</b></div>`);
  const ws = ORDER.filter((f) => st.w[f]).map((f) => `<span style="color:${onDark(f)}">${FACTIONS[f].short} ${st.w[f]}</span>`);
  for (const w of pawns(S)) if (w.loc.k === 'c' && w.loc.id === cid) ws.push(`<span>${trio(S) ? VAGABOND.characters[w.char].name : 'Vagabond'}</span>`);
  rows.push(`<div>Warriors: ${ws.join(' · ') || 'none'}</div>`);
  const bl = st.b.map((b) => (b ? (b.t === 'ruin' ? 'ruin' : `${FACTIONS[b.f].short} ${b.t === 'base' ? `${b.suit} base` : b.t}`) : null)).filter(Boolean);
  const open = st.b.filter((b) => b === null).length;
  rows.push(`<div>Buildings: ${bl.join(', ') || 'none'} · ${open} open slot${open === 1 ? '' : 's'}</div>`);
  const tk = {}; for (const t of st.tok) tk[t.t === 'symp' ? 'sympathy' : t.t] = (tk[t.t === 'symp' ? 'sympathy' : t.t] || 0) + 1;
  if (Object.keys(tk).length) rows.push(`<div>Tokens: ${Object.entries(tk).map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</div>`);
  if (S.ruinItems[cid]?.length) rows.push('<div class="muted">An item lies hidden in the ruin.</div>');
  const mon = monsterAt(S, cid);
  if (mon) rows.push(`<div style="color:#e07a6a"><b>${monsterName(mon)}</b>: ${monsterN(mon) > 1 ? 'deal' : 'deals'} ${monsterPower(mon)} hit${monsterPower(mon) > 1 ? 's' : ''} to each army here at the start of its turn. ${MONSTERS[mon.t].vp ?? (MONSTERS[mon.t].rare ? 2 : 1)} VP for each one slain${mon.hp < monsterHP(mon) ? ' (the front one is wounded)' : ''}.</div>`);
  const rift = S.hunt && S.hunt.rifts && S.hunt.rifts.find((r) => r.cid === cid);
  if (rift) rows.push(`<div style="color:#9fd8ff"><b>A rift</b>${rift.known ? `: ${RIFTS[rift.kind]} (revealed)` : ' (what it holds is hidden)'}. Expose it under Deals.</div>`);
  const fort = st.tok.find((t) => t.t === 'fort');
  if (fort) rows.push(`<div><b>${FORT[fort.f]}</b> (${FACTIONS[fort.f].short}): its defenders deal one hit more.</div>`);
  for (const b of bountiesAt(S, cid, true)) if (b.for) rows.push(`<div><b>Emperor's gold</b> on ${FACTIONS[b.target].short}: Nilfgaard pay the Scoia'tael ${b.cards.length} card${b.cards.length > 1 ? 's' : ''} and 1 VP to strike here</div>`); else { const job = b.target === 'monster' || b.target === 'ruin'; rows.push(`<div><b>${job ? 'Contract' : 'Bounty'}</b> on ${job ? `the ${b.what}` : FACTIONS[b.target].short}, posted by ${FACTIONS[b.by].short} (${b.cards.length} card${b.cards.length > 1 ? 's' : ''})${b.claimed ? `, taken by the witchers (${Math.max(0, 3 - b.claimed.turns)} turn${3 - b.claimed.turns === 1 ? '' : 's'} left)` : ''}</div>`); }
  return rows.join('');
}
// ---- Tooltips and pop-outs ----
// Hover shows a tooltip on a laptop; on a phone, press and hold. Click a faction (tile or crest) to pin its full board.
let tipPinned = false; let tipKey = null;
function placeTip(x, y, anchor) {
  const tip = $('tip'); const w = tip.offsetWidth * (uiOn || 1); const h = tip.offsetHeight * (uiOn || 1); // scaled with the HUD on tablets
  let L; let T;
  if (anchor) { // under or above an element, kept on screen
    const r = anchor.getBoundingClientRect();
    L = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    if (anchor.closest('#bbar') || anchor.closest('#hudTL')) { L = Math.min(window.innerWidth - w - 8, $('bbar').getBoundingClientRect().right + 10); T = Math.min(window.innerHeight - h - 8, Math.max(8, r.top)); }
    else if (anchor.closest('#menuPop')) { L = $('menuPop').getBoundingClientRect().right + 10; T = Math.min(window.innerHeight - h - 8, Math.max(8, r.top - 4)); }
    else if (anchor.closest('#rbar')) { L = Math.max(8, $('rbar').getBoundingClientRect().left - w - 10); /* beside the column, clear of a tile sliding out */ T = Math.min(window.innerHeight - h - 8, Math.max(8, r.top)); }
    else T = r.top - h - 10 > 8 ? r.top - h - 10 : Math.min(window.innerHeight - h - 8, r.bottom + 10);
  } else {
    L = Math.min(window.innerWidth - w - 10, x + 16); T = Math.min(window.innerHeight - h - 10, y + 16);
    if (L < 8) L = 8; if (T < 8) T = 8;
  }
  tip.style.left = `${L}px`; tip.style.top = `${T}px`;
}
function showTip(html, x, y, anchor, pin = false) {
  if (!html) { hideTip(true); return; }
  const tip = $('tip');
  tip.innerHTML = txH(html); tip.classList.remove('hidden'); tip.classList.toggle('pinned', pin);
  tipPinned = pin; placeTip(x, y, anchor);
}
function hideTip(force = false) { if (tipPinned && !force) return; tipPinned = false; tipKey = null; $('tip').classList.add('hidden'); $('tip').classList.remove('pinned'); }

// The settlement under the pointer: its hit area, or failing that the nearest one (pieces can stand outside it).
// World map places (world/world-data.js) for the campaign's hover names. Positions are art pixels:
// map units = (art - ORIGIN) * K. The region hubs are settlements already, so they're left out.
let WPLACES = null;
import('../world/world-data.js').then((w) => { WPLACES = w.PLACES; }).catch(() => {});
const KIND_WORD = { capital: 'Capital', city: 'City', town: 'Town', village: 'Village', hamlet: 'Hamlet', fort: 'Fort', castle: 'Castle', skcastle: 'Castle', longhouse: 'Longhouse', temple: 'Temple', tower: 'Tower', ruin: 'Ruins', landmark: 'Landmark', villa: 'Villa', palace: 'Palace', prison: 'Prison', witcher: 'Witcher keep', aretuza: 'School of sorceresses', dwarf: 'Dwarven hold', dwarftown: 'Dwarven town', elf: 'Elven ruins', elfcity: 'Elven city', elftower: 'Elven tower' };
function worldPlaceAt(e) {
  if (!WPLACES) return null;
  const m = $('map').getScreenCTM && $('map').getScreenCTM(); if (!m) return null;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  const r = 18 * C_K / Math.sqrt(Math.max(1, cam.z)); // about the size of the building drawn there
  let best = null; let bd = r;
  for (const p of WPLACES) {
    const x = (p.x - C_ORIGIN.x) * C_K; const y = (p.y - C_ORIGIN.y) * C_K; const d = Math.hypot(x - pt.x, y - (pt.y + 4 * C_K));
    if (d < bd) { bd = d; best = { ...p, mx: x, my: y }; }
  }
  if (!best || CLEARINGS.some((c) => Math.hypot(c.x - best.mx, c.y - best.my) < 260)) return null; // a settlement's own hub
  return best;
}
const placeTipHTML = (p) => `<div class="tip-h">${esc(p.n)}</div><div>${KIND_WORD[p.k] || 'Place'}${p.r ? ` in ${esc(p.r.replace(/(^|[ -])([a-z])/g, (_, a, b) => a + b.toUpperCase()))}` : ''}</div>`;
const TIP_ZOOM = 1.5; // below this zoom the map only gives settlement tooltips
const HUB_R = 140; // map units round a settlement's centre that always answer with its tooltip
function hubUnder(e) {
  const svg = $('map'); if (!svg.getScreenCTM) return null;
  const m = svg.getScreenCTM(); if (!m) return null;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  for (const c of CLEARINGS) if (Math.hypot(c.x - pt.x, c.y - pt.y) < HUB_R) return c.id;
  return null;
}
function clearingUnder(e) {
  const g = e.target.closest && e.target.closest('[data-clearing]');
  if (g) return +g.dataset.clearing;
  const svg = $('map'); if (!svg.getScreenCTM) return null;
  const m = svg.getScreenCTM(); if (!m) return null;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  let best = null; let bd = 420;
  for (const c of CLEARINGS) { const d = Math.hypot(c.x - pt.x, c.y - pt.y); if (d < bd) { bd = d; best = c.id; } }
  return best;
}
// A monster's health pips only show while the pointer is over it (Matthew: they cluttered the map).
let monHov = null;
function setMonHov(cid) {
  if (cid === monHov) return;
  monHov = cid;
  document.querySelectorAll('#dyn .mon.hov').forEach((g) => g.classList.remove('hov'));
  if (cid !== null) { const g = document.querySelector(`#dyn .mon[data-cid="${cid}"]`); if (g) g.classList.add('hov'); }
}
$('map').addEventListener('mouseleave', () => setMonHov(null));
$('map').addEventListener('mousemove', (e) => {
  { const mg = e.target.closest && e.target.closest('.mon'); setMonHov(mg ? +mg.dataset.cid : null); }
  if (tipPinned || !S) return;
  if (matchMedia('(hover: none)').matches) { hideTip(); return; } // a touch screen: press and hold instead
  const cid = clearingUnder(e);
  if (cid !== roadHover) { roadHover = cid; syncRoads(); }
  const settleTip = (c) => { if (tipKey !== 'c' + c) { tipKey = 'c' + c; showTip(clearingTip(c), e.clientX, e.clientY); } else placeTip(e.clientX, e.clientY); };
  // Zoomed out, the map is too busy to aim at pieces: only the settlement tooltip shows.
  if (cam.z < TIP_ZOOM) { if (cid === null) hideTip(); else settleTip(cid); return; }
  // Zoomed in, the pointer near a settlement's centre always shows the settlement, even with the ring of choices out.
  const hub = hubUnder(e);
  if (hub !== null) { settleTip(hub); return; }
  // A building or token under the pointer gets its own tooltip: what it is and what it does (even with a ring out).
  const pc = e.target.closest && e.target.closest('[data-pc]');
  if (pc && (cid !== null || pc.dataset.pc.startsWith('lair:') || pc.dataset.pc.startsWith('court:'))) { const k = 'p' + cid + pc.dataset.pc; const html = pieceTip(pc.dataset.pc, cid); if (html) { if (tipKey !== k) { tipKey = k; showTip(html, e.clientX, e.clientY); } else placeTip(e.clientX, e.clientY); return; } }
  if (ringAt !== null) { hideTip(); return; } // the ring of choices is out: no settlement tooltip over it
  // The campaign map: the towns, castles and landmarks drawn on the world map name themselves on hover.
  if (CONT() && !(e.target.closest && e.target.closest('[data-clearing]'))) {
    const pl = worldPlaceAt(e);
    if (pl) { const k = 'w' + pl.n; if (tipKey !== k) { tipKey = k; showTip(placeTipHTML(pl), e.clientX, e.clientY); } else placeTip(e.clientX, e.clientY); return; }
  }
  if (cid === null) { hideTip(); return; }
  settleTip(cid);
});
$('map').addEventListener('mouseleave', () => { hideTip(); if (roadHover !== null) { roadHover = null; syncRoads(); } });

// HUD pieces with data-tip: opponents, your crest, the phase chips, the action buttons.
function hudTip(el) {
  const k = el.dataset.tip;
  if (k === 'f') { const p = S.players.find((x) => x.f === el.dataset.f); return p ? factionTip(p) : ''; }
  if (k === 'b') return `<div class="tip-h">${esc(el.dataset.n || '')}</div><div>${esc(el.dataset.t || '')}</div>`;
  if (k === 'act') return actTip(el.dataset.l || '');
  if (k === 'edict') { const p = S.players.find((x) => x.f === el.dataset.f); return p && p.ey ? edictTip(p) : ''; }
  if (k === 'phase') return el.dataset.h ? `<div class="tip-h">${esc(el.dataset.n || '')}</div><div>${esc(el.dataset.h)}</div>` : '';
  if (k === 'deck') return `<div class="tip-h">The deck</div><div>${S.deck.length} cards left to draw, ${S.discard ? S.discard.length : 0} in the discard pile.${S.domAvail.length ? ' Dominance cards in the discard can be taken by spending a matching card.' : ''}</div>`;
  return '';
}
document.addEventListener('mouseover', (e) => {
  if (tipPinned || !S || matchMedia('(hover: none)').matches) return;
  const el = e.target.closest && e.target.closest('#hud [data-tip], #menuPop [data-tip]');
  if (!el) { if (tipKey && tipKey.startsWith('h')) hideTip(); return; }
  if (el.dataset.tip === 'f' && popFor === el.dataset.f) { hideTip(); return; }
  const key = 'h' + el.dataset.tip + (el.dataset.f || '') + (el.dataset.l || '') + (el.dataset.n || '');
  if (tipKey === key) return;
  tipKey = key; showTip(hudTip(el), 0, 0, el);
});
// Press and hold on a phone: the same tooltip, pinned until the next tap.
{
  let hold = null; let held = false;
  document.addEventListener('pointerdown', (e) => {
    if (tipPinned && !e.target.closest('#tip')) { hideTip(true); if (e.pointerType !== 'mouse') held = true; }
    if (e.pointerType === 'mouse' || !S) return;
    const el = e.target.closest('#hud [data-tip], #menuPop [data-tip]'); const onMap = !el && e.target.closest('#map');
    if (!el && !onMap) return;
    const x = e.clientX; const y = e.clientY;
    clearTimeout(hold);
    hold = setTimeout(() => {
      hold = null;
      const html = el ? hudTip(el) : (() => { const cid = clearingUnder({ target: e.target, clientX: x, clientY: y }); return cid === null ? '' : clearingTip(cid); })();
      if (!html) return;
      held = true; showTip(html, x, y - 40, el, true);
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) { /* ignore */ }
    }, 450);
    const cancel = (ev) => { if (ev.type === 'pointermove' && Math.hypot(ev.clientX - x, ev.clientY - y) < 10) return; clearTimeout(hold); hold = null; document.removeEventListener('pointermove', cancel); document.removeEventListener('pointerup', cancel); document.removeEventListener('pointercancel', cancel); };
    document.addEventListener('pointermove', cancel); document.addEventListener('pointerup', cancel); document.addEventListener('pointercancel', cancel);
  }, true);
  // The tap that ends a hold (or closes a pinned tooltip) doesn't also press what's underneath.
  document.addEventListener('click', (e) => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('#hud [data-tip], #map') && matchMedia('(hover: none)').matches) e.preventDefault(); });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(true); });
// A click on a button puts its tooltip away (it would otherwise sit over the next choice).
document.addEventListener('click', (e) => { if (!tipPinned && e.target.closest && e.target.closest('#hud button, #menuPop button')) hideTip(true); });

// ---- What a faction is up to, in brief (hover) and in full (pinned) ----
const SRC_C = { Buildings: '#e0782f', Roosts: '#3b6fc4', Sympathy: '#3fa34d', Losses: '#4a4440', Crafting: '#d4a52b', Battle: '#c0392b', 'Quests and ruins': '#a8743f', Aid: '#9a9a9a', Turmoil: '#6e6a65', Monsters: '#b33a2c', Bounties: '#c9b27a', "Emperor's gold": '#c8a040', Oathbreaking: '#555', Other: '#b0a387' };
function vpBar(p) {
  const src = (S.vpSrc && S.vpSrc[p.f]) || {};
  const parts = Object.entries(src).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!parts.length) return '<div class="muted">No points yet.</div>';
  return `<div class="vbar">${parts.map(([k, v]) => `<span style="flex:${v};background:${SRC_C[k] || '#999'}"></span>`).join('')}</div>
    <div class="vparts">${parts.map(([k, v]) => `<span><i style="background:${SRC_C[k] || '#999'}"></i>${k} ${v}</span>`).join('')}</div>`;
}
// What scores next, so you can see where a faction is heading.
function nextScore(p) {
  if (p.f === 'marquise') return ['sawmill', 'workshop', 'recruiter'].map((t) => { const n = countOnMap(S, 'marquise', t); return n >= MARQUISE.max ? `${t}s all built` : `next ${t}: ${buildCost(S, n)} wood, ${buildVP(S, t, n)} VP`; }).join(' · ');
  if (p.f === 'eyrie') { const r = countOnMap(S, 'eyrie', 'roost'); return `Scores ${EYRIE.roostVP[r] || 0} VP each Evening from ${r} roost${r === 1 ? '' : 's'}${r < EYRIE.roosts ? ` (${EYRIE.roostVP[r + 1]} with one more)` : ''}.`; }
  if (p.f === 'alliance') { const n = countOnMap(S, 'alliance', 'symp'); return n >= ALLIANCE.tokens ? 'All sympathy placed.' : `Next sympathy costs ${ALLIANCE.sympCost[n]} supporter${ALLIANCE.sympCost[n] > 1 ? 's' : ''} and scores ${sympVPAt(S, n)} VP.`; }
  if (p.f === 'vagabond' && p.vb) return `${p.vb.done.length} quest${p.vb.done.length === 1 ? '' : 's'} done · ${p.vb.items.filter((i) => i.x).length} item${p.vb.items.filter((i) => i.x).length === 1 ? '' : 's'} exhausted, ${p.vb.items.filter((i) => i.d).length} damaged.`;
  return '';
}
function factionTip(p) {
  const me = S.players.find(mine);
  const bits = [`<b>${p.vp}</b> VP`, `${p.hand.length} card${p.hand.length === 1 ? '' : 's'} in hand`];
  if (p.dominance) bits[0] = `${suitIc(p.dominance, 13)} dominance`;
  if (p.crafted.length) bits.push(`${p.crafted.length} Stone${p.crafted.length > 1 ? 's' : ''} in play`);
  let h = `<div class="tip-h"><span class="sw" style="background:${FACTIONS[p.f].color}"></span>${esc(FACTIONS[p.f].name)}${p === me ? ' <span class="muted">(you)</span>' : ''}</div><div>${bits.join(' · ')}</div>`;
  const ns = nextScore(p); if (ns) h += `<div class="muted">${ns}</div>`;
  h += vpBar(p);
  h += `<div class="tip-k">${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} for the full board.</div>`;
  return h;
}
function stoneRows(p) {
  const cards = p.craftedCards || p.crafted.map((k) => ({ key: k }));
  if (!cards.length) return '';
  return `<div class="pp-sec">Stones in play</div>${cards.map((c) => `<div class="stone"><b>${esc(CARD_INFO[c.key].name)}</b> <span class="muted">${escT(CARD_INFO[c.key].text || '')}</span></div>`).join('')}`;
}
function bountyRows(f) {
  const bs = ((S.deals && S.deals.bounties) || []).filter((b) => b.by === f || b.target === f);
  const al = f === 'alliance' ? ((S.deals && S.deals.bounties) || []).filter((b) => b.for) : [];
  return al.map((b) => `<div class="row">Nilfgaard pay to strike ${FACTIONS[b.target].short} in ${cname(b.cid)}</div>`).join('') + bs.map((b) => b.for ? `<div class="row">${b.by === f ? `Paid the Scoia'tael to strike ${FACTIONS[b.target].short} in ${cname(b.cid)}` : `Nilfgaard paid the Scoia'tael to strike them in ${cname(b.cid)}`}</div>` : `<div class="row">${b.by === f ? `Posted a ${b.target === 'monster' || b.target === 'ruin' ? 'contract' : 'bounty'} on ${b.target === 'monster' || b.target === 'ruin' ? `the ${b.what}` : FACTIONS[b.target].short} in ${cname(b.cid)}${b.claimed ? ' (taken)' : ''}` : `${FACTIONS[b.by].short} put a bounty on them in ${cname(b.cid)}`}</div>`).join('');
}
// What a faction has left to put on the map, all public: so you can see the end of a track coming.
function piecesHTML(p) {
  const row = (label, built, max, extra = '') => { const left = max - built; return `<div class="pc-row"><span>${label}</span><span><b>${built}</b> on the map · <b class="${left === 0 ? 'none' : left <= 1 ? 'low' : ''}">${left}</b> left${extra}</span></div>`; };
  const sup = (f, max) => row('Soldiers', countOnMap(S, f, 'warrior'), max);
  let h = '';
  if (p.f === 'marquise') {
    for (const t of ['sawmill', 'workshop', 'recruiter']) { const n = countOnMap(S, 'marquise', t); h += row(`${BLDIC(t)} ${cap1(t)}s`, n, MARQUISE.max, n < MARQUISE.max ? ` <span class="muted">· next ${buildCost(S, n)} wood, ${buildVP(S, t, n)} VP</span>` : ''); }
    h += row(`${ic('wood', '#c99a5e', 15)} Wood`, countOnMap(S, 'marquise', 'wood'), MARQUISE.wood) + sup('marquise', MARQUISE.warriors);
  }
  if (p.f === 'eyrie' && p.ey) {
    const r = countOnMap(S, 'eyrie', 'roost'); const builds = p.ey.decree.build.length;
    h += row(`${BLDIC('roost')} Roosts`, r, EYRIE.roosts, ` <span class="muted">· scoring ${EYRIE.roostVP[r] || 0} VP a turn</span>`);
    if (EYRIE.roosts - r < builds) h += `<div class="pc-warn">${EYRIE.roosts - r === 0 ? 'No roosts left' : `Only ${EYRIE.roosts - r} roost${EYRIE.roosts - r === 1 ? '' : 's'} left`}, but ${builds} Build card${builds === 1 ? '' : 's'} in the Decree: Turmoil ahead unless one fails first.</div>`;
    h += sup('eyrie', EYRIE.warriors);
    const leaders = Object.keys(EYRIE.leaders).filter((k) => k !== p.ey.leader && !(p.ey.usedLeaders || []).includes(k));
    h += `<div class="pc-row"><span>Leaders left</span><span>${leaders.map((k) => EYRIE.leaders[k].name).join(', ') || 'none (all used: the next Turmoil brings them all back)'}</span></div>`;
  }
  if (p.f === 'alliance' && p.al) {
    const o = S.opts || {}; const k = o.sympLost ?? (o.ruleset === 'witcher' ? 2 : 0);
    const cap = ALLIANCE.tokens - (k ? Math.min(o.sympLostMax ?? 99, Math.floor((p.al.lost || 0) / (k === true ? 1 : k))) : 0);
    h += row(`${ic('symp', '#7fc48a', 15)} Sympathy`, countOnMap(S, 'alliance', 'symp'), cap, cap < ALLIANCE.tokens ? ` <span class="muted">· ${ALLIANCE.tokens - cap} lost for good</span>` : '');
    h += row(`${BLDIC('base')} Bases`, countOnMap(S, 'alliance', 'base'), S.opts && S.opts.elfRise ? 4 : 3) + sup('alliance', ALLIANCE.warriors + (S.opts && S.opts.elfRise ? 8 : 0));
    h += `<div class="pc-row"><span>Supporters</span><span><b>${p.al.supporters.length}</b>${S.opts && S.opts.elfRise ? ' of ' + refugeeCap(S) : ''} (face down) · officers <b>${p.al.officers}</b></span></div>`;
  }
  if (p.f === 'vagabond' && p.vb) {
    const ex = p.vb.items.filter((i) => i.x).length; const dm = p.vb.items.filter((i) => i.d).length;
    h += `<div class="pc-row"><span>Items</span><span><b>${p.vb.items.length}</b> · ${ex} exhausted · ${dm} damaged</span></div>`;
    h += `<div class="pc-row"><span>Quests</span><span>${p.vb.done.length} done</span></div>`;
  }
  if (p.f === 'guilds' && p.gu) {
    for (const su of ['fox', 'rabbit', 'mouse']) { const n = S.board.reduce((t, c) => t + c.b.filter((b) => b && b.f === 'guilds' && b.t === 'trade' && b.suit === su).length, 0); h += row(`${BLDIC('trade')} Trading houses (${su})`, n, GUILDS.houses); }
    h += sup('guilds', GUILDS.warriors);
    h += `<div class="pc-row"><span>Treasury</span><span><b>${p.gu.coin}</b> coin · takings ${Object.entries(p.gu.takings).map(([f, n]) => `${FACTIONS[f].short} ${n}`).join(', ') || 'none'}</span></div>`;
    h += `<div class="pc-row"><span>Prices</span><span>a card ${p.gu.prices.card}, Passage ${p.gu.prices.passage} (soldiers)</span></div>`;
    h += `<div class="pc-row"><span>Open books</span><span>${p.hand.map((c) => escT(cardLabelUI(c))).join(', ') || 'empty'}</span></div>`;
  }
  if (p.f === 'church' && p.ch) {
    h += row(`${BLDIC('temple')} Temples`, countOnMap(S, 'church', 'temple'), CHURCH.temples * 3) + sup('church', CHURCH.warriors);
    h += `<div class="pc-row"><span>Witch hunters</span><span><b>${p.ch.hunters}</b> · Heresy: ${p.ch.heresy ? `${p.ch.great ? 'Great ' : ''}${p.ch.heresy}` : 'none yet'}</span></div>`;
  }
  if (p.f === 'mahakam' && p.ma) {
    h += row(`${BLDIC('citadel')} Forges`, countOnMap(S, 'mahakam', 'citadel'), MAHAKAM.citadels) + row(`${BLDIC('market')} Trading halls`, countOnMap(S, 'mahakam', 'market'), MAHAKAM.markets) + row(`${BLDIC('shaft')} Shafts`, countOnMap(S, 'mahakam', 'shaft'), MAHAKAM.shafts) + sup('mahakam', MAHAKAM.warriors);
    h += `<div class="pc-row"><span>Deep Halls</span><span><b>${p.ma.halls}</b> dwarves below</span></div>`;
    h += `<div class="pc-row"><span>Council</span><span>${p.ma.elders.map((k) => MAHAKAM.elders.find((e) => e.k === k).name).join(', ') || 'no elders yet'}</span></div>`;
  }
  if (p.f === 'wildhunt' && p.wh) {
    const n = p.wh.nag; const sl = whSlaves(p);
    h += row('Red Riders', WILDHUNT.riders - riderSupplyOf(S), WILDHUNT.riders);
    h += `<div class="pc-row"><span>Naglfar</span><span>${escT(n.k === 'c' ? cname(n.id) : n.k === 'f' ? forestName(n.id) : `the sea between ${cname(n.a)} and ${cname(n.b)}`)}</span></div>`;
    h += `<div class="pc-row"><span>Slaves</span><span>${sl ? Object.entries(slaveTally(p)).map(([f, k]) => `${k} ${FACTIONS[f].short}`).join(', ') : 'none yet'}${S.season === 'winter' ? ' (the Navigator can send them out)' : ' (hidden aboard Naglfar until winter)'}</span></div>`;
    if (p.wh.ciri) h += `<div class="pc-row"><span>Ciri</span><span>held since round ${p.wh.ciri.r}</span></div>`;
  }
  if (p.f === 'skellige' && p.sk) {
    h += row(`${BLDIC('longhall')} Longhalls`, countOnMap(S, 'skellige', 'longhall'), SKELLIGE.longhalls) + row(`${BLDIC('fire')} Raiding fires`, countOnMap(S, 'skellige', 'fire'), SKELLIGE.fires) + row(`${BLDIC('raider')} Raiders`, countOnMap(S, 'skellige', 'raider'), SKELLIGE.raiders) + sup('skellige', SKELLIGE.warriors);
    h += `<div class="pc-row"><span>Plunder</span><span>${p.sk.plunder.join(', ') || 'none yet'}${p.sk.mood ? ` · mood: ${p.sk.mood}` : ''}</span></div>`;
  }
  h += `<div class="pc-row"><span>Hand</span><span><b>${p.hand.length}</b> card${p.hand.length === 1 ? '' : 's'}${mine(p) || p.f === 'guilds' ? '' : ' (hidden)'}</span></div>`;
  if (treasuryOn(S)) h += treasuryHTML(p);
  return h;
}
// The campaign's treasury in the faction screen: coin, income, forts and upgrades.
function treasuryHTML(p) {
  const owned = (p.tr && p.tr.ups) || []; const next = treasT().ups[owned.length];
  let h = `<div class="pc-row"><span>Treasury</span><span><b>${coinWord(p.f, coins(S, p.f))}</b> · ${incomeOf(S, p.f)} a Dawn${p.f === 'vagabond' ? '' : ` · ${fortsOf(S, p.f)} of ${treasT().forts} ${FORT[p.f]}s`}</span></div>`;
  for (const [k, name, , text] of UPGRADES[p.f] || []) h += `<div class="pc-row"><span>${owned.includes(k) ? '✓ ' : ''}${esc(name)}</span><span class="${owned.includes(k) ? '' : 'muted'}">${esc(text)}${owned.includes(k) ? '' : next !== undefined ? ` (${next} ${COIN[p.f]})` : ''}</span></div>`;
  return h;
}
// The faction's standing on its quest, on its tile (quests): Triumph gold, Endured pale, Failed red; an
// empire holding everything its Conquest asks gets "Conquest!" and a pulse.
function questTag(p) {
  if (!questsOn(S)) return '';
  const q = quest(S, p.f); if (!q) return '';
  const hold = S.qs && S.qs.hold && S.qs.hold[p.f] !== undefined;
  return `<span class="t-q q-${hold ? 'hold' : q.tier.toLowerCase()}" title="${esc(q.name)}">${hold ? 'Conquest!' : q.tier}</span>`;
}
let HOLD_SEEN = '';
// When an empire first holds its whole Conquest, everyone is warned with a banner (from render()).
function syncConquestWarn() {
  if (!S || !questsOn(S) || !S.qs || !S.qs.hold) return;
  const k = Object.keys(S.qs.hold).map((f) => f + S.qs.hold[f]).join();
  if (k === HOLD_SEEN) return; const fresh = Object.keys(S.qs.hold).filter((f) => !HOLD_SEEN.includes(f + S.qs.hold[f]));
  HOLD_SEEN = k; if (!fresh.length || replaying) return;
  const f = fresh[0]; const q = quest(S, f);
  const el = document.createElement('div'); el.className = 'season-banner s-autumn';
  el.innerHTML = `<div class="sb-t">${esc(FACTIONS[f].name)} hold ${esc(q.name)}</div><div class="sb-s">Every place their Conquest asks is theirs. Unless someone breaks their grip before the next round begins, the war is won.</div>`;
  ($('mapWrap') || document.body).appendChild(el); play('drum');
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, 4200);
}
// The faction's quest (quests.js): what it asks, ticked where met, and the tier it stands at now.
function questHTML(p) {
  const q = quest(S, p.f); if (!q) return '';
  const lock = p.unlocked ? '' : ` · ${QT.unlock} Prestige unlocks it (${p.vp})`;
  let h = `<div class="pp-sec">Goal: ${esc(q.name)} <span class="muted">· ${esc(q.tier)}${(p.f === 'marquise' || p.f === 'eyrie') ? lock : ''}</span></div>`;
  for (const [t, ok] of q.lines) h += `<div class="pc-row"><span>${ok ? '✓' : '·'} ${esc(t)}</span></div>`;
  return h;
}
const cardLabelUI = (c) => `${(CARD_INFO[c.key] && CARD_INFO[c.key].name) || c.key} (${c.suit})`;
function popHTML(p) {
  const me = S.players.find(mine);
  let h = `<div class="hd"><span class="sw" style="background:${FACTIONS[p.f].color}"></span><b>${FACTIONS[p.f].name}</b>${p === me ? ' <span class="muted">(you)</span>' : ''} <span class="pp-vp">${vpHTML(p)} VP</span><button class="pp-x" aria-label="Close">×</button></div>`;
  h += `<div class="row">${p.hand.length} card${p.hand.length === 1 ? '' : 's'} in hand${p === me ? ` · draw ${drawCount(p)} each Evening` : ''}</div>`;
  if (!mine(p) && !(ONLINE && p.human)) h += `<div class="row pp-follow">Follow their turns ${followChips(p.f)}</div>`;
  if (questsOn(S)) h += questHTML(p);
  if (dipOn(S) && me && p !== me) { const a = attitude(S, p.f, me.f); const w = warsOf(S, p.f).map((x) => FACTIONS[x.target].name); h += `<div class="row">Towards you: <b>${moodOf(a)}</b>${w.length ? ` · at war with ${esc(w.join(', '))}` : ''}</div>`; }
  h += `<div class="pp-sec">${questsOn(S) ? 'Prestige' : 'Points'} so far</div>${vpBar(p)}`;
  h += `<div class="pp-sec">Pieces</div>${piecesHTML(p)}`;
  if (p.f !== 'marquise') h += `<div class="pp-sec">Board</div>${detailHTML(p) || '<div class="row muted">Nothing built yet.</div>'}`; // Nilfgaard's board is all in Pieces
  if (p.f === 'eyrie' && p.ey) h += `<div class="pp-sec">Decree</div>${decreeTable(p)}`;
  if (p.f === 'eyrie' && p.ey && EYRIE.leaders[p.ey.leader]) h += `<div class="row muted">${escT(EYRIE.leaders[p.ey.leader].text)}</div>`;
  if (p.f === 'vagabond' && p.vb) h += `<div class="row muted">${escT(VAGABOND.characters[p.vb.char].special)}</div>`;
  h += stoneRows(p) + pactRows(p.f) + bountyRows(p.f);
  return h;
}

// ---- What each action does (hover an action button) ----
const RIFT_TAIL = ' Name it right and the rift closes for 1 VP. Name it wrong and the card is lost, but the rift shows everyone what it holds. Rifts open in winter, oldest first; unopened ones vanish in spring.';
const ACT_HELP = [
  [/^spend prestige$/i, () => 'From 100 Prestige, once a Day each: hire sellswords (6 Prestige, 3 soldiers where you rule or have a building), stir unrest (5 Prestige, up to 2 of a rival\'s soldiers desert a settlement it rules next to your pieces), or, for the witchers, ransom Ciri from the Hunt (8 Prestige).'],
  [/^diplomacy$/i, () => 'Send an envoy (two a Day): trade cards and coin, sign a truce or an alliance, or pay another faction to march on a third. Opens at 100 Prestige; the deal costs Prestige when it is struck, and a refused envoy costs 1.'],
  [/^pay the scoia/i, () => "Emperor's gold: pay the Scoia'tael a card to strike a building or token of Redania, the Church or the Guilds in one settlement. If they destroy one there before their next turn ends, by battle or Uprising, they keep the card and score 1 VP; otherwise it comes back to you. One open at a time."],
  [/^name it: raid/i, () => 'Raid: when it opens, 3 Red Riders appear here and 1 in each neighbouring region with no monster. They strike whoever stands with them and ride towards the Witcher each winter round.' + RIFT_TAIL],
  [/^name it: white frost/i, () => 'White Frost: when it opens, this region freezes until spring. Nobody can move in or out.' + RIFT_TAIL],
  [/^name it: abduction/i, () => 'Abduction: when it opens, every faction with soldiers here loses one soldier and a random card from its hand (not the Witcher).' + RIFT_TAIL],
  [/^name it: naglfar/i, () => 'Naglfar: when it opens, every faction\'s soldiers here take 2 hits (not the Witcher).' + RIFT_TAIL],
  [/^expose a rift/i, () => 'Spend a card of the rift region\'s type (or a monster card) and guess what the rift holds: Raid, White Frost, Abduction or Naglfar. A blind guess is a 1 in 4 chance. Right closes it for 1 VP; wrong loses the card but reveals it.'],
  [/extra action|for \+1 action/i, () => 'Spend a bird card for one more action this Daylight.'],
  [/^march/i, () => `Up to two moves. Each takes any number of warriors along a path; you must rule where you leave from or where you go.`],
  [/^(move|slip|ride|roach)/i, (f) => (f === 'vagabond' ? 'Move along a path (exhaust a boot, two if the clearing you enter is hostile to you).' : 'Move any number of warriors along a path. You must rule where you leave from or where you go.')],
  [/^battle|^attack/i, (f) => (f === 'vagabond' ? 'Exhaust a sword to fight a faction here. You deal hits up to your undamaged swords.' : 'Fight an enemy (or a monster) where you have warriors. Two dice: the attacker deals the high roll, the defender the low, each capped by their warriors. A side with no warriors takes an extra hit.')],
  [/^build/i, (f) => (f === 'marquise' ? `Spend wood from connected clearings you rule to put up a sawmill, workshop or recruiter. ${nextScore(S.players.find((p) => p.f === 'marquise'))}` : f === 'eyrie' ? 'Put a roost in a clearing you rule that has none. Roosts score every Evening.' : 'Place a building.')],
  [/^recruit/i, (f) => (f === 'marquise' ? `Place a warrior at each recruiter (${countOnMap(S, 'marquise', 'recruiter')} now). Once per turn.` : f === 'eyrie' ? 'Place a warrior at a roost in a clearing matching the card.' : f === 'alliance' ? 'Place a warrior in a clearing with a base.' : 'Place warriors.')],
  [/^overwork|forced labour/i, () => 'Spend a card matching a sawmill\'s clearing to put one wood there.'],
  [/^craft/i, (f) => `Spend crafting pieces (${{ marquise: 'workshops', eyrie: 'roosts', alliance: 'sympathy', vagabond: 'hammers' }[f] || 'crafting pieces'}) in clearings matching a card's cost. Items score points; Stones stay in play for good.`],
  [/^offer an alliance/i, () => `Offer a lasting alliance (one at a time each): you each pay a card, never fight each other, can march through each other's lands, and if one of you wins, the other shares it when within ${ALLY_SHARE} VP. Breaking it costs ${ALLY_BREAK} VP.`],
  [/^break the alliance/i, () => `End your alliance: you lose ${ALLY_BREAK} VP, and you may attack your old ally straight away.`],
  [/^treasury/i, () => 'Spend your coin: two soldiers where you rule, a fort (its defenders deal one hit more), or one of your three upgrades. Each kind once a Day. Coin comes in every Dawn.'],
  [/^deals?/i, () => `Trade with the others: sell a crafted item to the Witcher (he pays a card, and it counts as working for you), post a bounty or a monster contract,${S && S.opts && S.opts.commissions ? " pay the Scoia'tael to strike the North (Nilfgaard only)," : ''} agree a truce${S && S.opts && S.opts.alliances ? ', or sign or break an alliance' : ''}. Each kind once per Day.${sellWhyNot()}`],
  [/spread sympathy/i, () => { const p = S.players.find((x) => x.f === 'alliance'); return `Spend supporters matching a clearing next to your sympathy to place a token there. ${p ? nextScore(p) : ''}`; }],
  [/^revolt|uprising/i, () => 'Spend two supporters matching a sympathetic clearing: remove every enemy piece there, build a base and place warriors.'],
  [/^mobili/i, () => 'Add a card from your hand to your supporters.'],
  [/^train/i, () => 'Spend a card matching one of your bases to gain an officer (one more operation each Evening).'],
  [/^organi/i, () => 'Remove one of your warriors to place sympathy in its clearing, and score it.'],
  [/^explore/i, () => 'Exhaust a torch to search the ruin here: take its item and score 1 VP.'],
  [/^(aid|work for)/i, () => 'Exhaust an item and give a matching card to a faction here; take an item they crafted, and improve your standing with them.'],
  [/^(quest|contract)/i, () => 'Exhaust the two items a quest asks for, then score its points or draw two cards.'],
  [/^strike/i, () => 'Exhaust a crossbow to remove one enemy warrior here, or a building or token if they have none.'],
  [/^repair/i, () => 'Exhaust a hammer to repair a damaged item.'],
  [/steal|day labo|hideout|special/i, () => { const p = S.players.find((x) => x.f === 'vagabond'); return p && p.vb ? VAGABOND.characters[p.vb.char].special : 'Your character\'s special action.'; }],
  [/dominance/i, () => 'Spend a matching card to take a dominance card from the discard pile.'],
  [/coalition|sides/i, () => 'Give up scoring and join the player in last place: you win if they win.'],
  [/^end|^done|^finish|^stop/i, () => 'Finish this phase and move on.'],
];
// Why selling to the Witcher isn't on offer right now, if it isn't.
function sellWhyNot() {
  const me = S.players.find(mine); const v = S.players.find((p) => p.f === 'vagabond');
  if (!me || me.f === 'vagabond' || !v) return '';
  const why = !me.items.length ? 'you have no crafted items yet' : !v.hand.length ? 'the Witcher has no cards to pay with' : v.vb.rel[me.f] === 'hostile' ? 'the Witcher is hostile to you' : (S.ts.deals && S.ts.deals.sell) ? 'you have already sold to him this Day' : '';
  return why ? ` Selling to the Witcher isn't open now: ${why}.` : '';
}
function actTip(label) {
  const f = S.players[S.cur] && S.players[S.cur].f;
  const plain = String(label).replace(/^spend an? /i, (m) => m);
  const h = ACT_HELP.find(([re]) => re.test(plain));
  return `<div class="tip-h">${escT(cap1(label))}</div>${h ? `<div>${escT(h[1](f))}</div>` : ''}`;
}

// ---- Since your last turn ----
let recap = null; let recapOpen = false;
const FAC_OF = (line) => { for (const p of S.players) { const n = FACTIONS[p.f].short; if (line.startsWith(n) || line.startsWith(`The ${n}`) || line.includes(` ${n} `) && line.startsWith('Outrage')) return p.f; } if (/^Marquise|^Cats/.test(line)) return 'marquise'; if (/^The Vagabond|^The (Thief|Tinker|Ranger)/.test(line)) return 'vagabond'; if (/^The Woodland|^The Alliance/.test(line)) return 'alliance'; if (/^The Eyrie|^Eyrie/.test(line)) return 'eyrie'; return null; };
const KEY = /attack|revolt|build|craft|Turmoil|dominance|roost|base|explores|quest|Favor|favor|win/i;
function renderRecap() {
  const el = $('recap');
  const me = S.players.find(mine);
  if (!recap || !me || S.players[S.cur] !== me) { el.innerHTML = ''; return; }
  const gains = S.players.filter((p) => !mine(p)).map((p) => ({ p, d: p.vp - (recap.vp[p.f] ?? p.vp) }));
  const lines = recap.lines.filter((l) => !l.startsWith('—'));
  const key = lines.filter((l) => KEY.test(l));
  const shown = recapOpen ? lines : key.slice(-3);
  el.innerHTML = txH(`<div class="rc"><div class="rc-h"><b>Since your last turn</b><button class="rc-x" title="Hide">×</button></div>
    <div class="rc-vp">${gains.map(({ p, d }) => `<span style="--fc:${FACTIONS[p.f].color}"><i></i>${FACTIONS[p.f].short} <b>${d > 0 ? '+' : ''}${d}</b> VP</span>`).join('')}</div>
    <div class="rc-l">${shown.map((l) => { const f = FAC_OF(l); return `<div style="--fc:${f ? FACTIONS[f].color : '#b0a387'}">${escT(l)}</div>`; }).join('') || '<div class="muted">Nothing much happened.</div>'}</div>
    ${lines.length > shown.length || recapOpen ? `<button class="rc-more">${recapOpen ? 'Show highlights' : `Show all ${lines.length} events`}</button>` : ''}</div>`);
}
$('recap').addEventListener('click', (e) => {
  if (e.target.closest('.rc-x')) { recap = null; render(); }
  else if (e.target.closest('.rc-more')) { recapOpen = !recapOpen; render(); }
});


// Seasons (Witcher ruleset): the map follows the game's season. A turning season fades in with
// a banner (fx 'season'); anything else (a new game, a resumed save, Undo) just switches.
const curSeason = () => (S && S.opts && S.opts.ruleset === 'witcher' ? S.season || seasonOf(S) : null);
let seasonTurning = false;
function syncSeason() {
  const want = curSeason();
  if (!want || seasonTurning || THEME.id !== 'witcher' || !seasonArt()) return;
  if (seasonArt() !== want) setSeasonArt(want, 0);
}
const SEASON_LINE = {
  spring: ['Spring', 'The thaw comes to the North.'],
  summer: ['Summer', 'Long days and dusty roads.'],
  autumn: ['Autumn', 'The nights draw in. Monsters stir: twice as many now.'],
  winter: ['Winter', 'Snow grips the North. Monsters are bold: twice as many now.'],
};
async function seasonBanner(name, ms) {
  const [t, sub] = SEASON_LINE[name];
  const el = document.createElement('div'); el.className = `season-banner s-${name}`;
  el.innerHTML = `<div class="sb-t">${t}</div><div class="sb-s">${esc(sub)}</div>`;
  $('mapWrap') ? $('mapWrap').appendChild(el) : document.body.appendChild(el);
  await sleep(ms); el.classList.add('out'); await sleep(600); el.remove();
}
// The HUD steps back while others play, so the map has the screen. It comes back for your turn and for
// any decision asked of you in someone else's turn (an ambush, a Reprisal card, a deal).
function syncHudIdle() {
  const p = S && S.players[S.cur];
  const idle = !!S && S.phase === 'play' && S.players.some(mine) && !pending && !(p && mine(p)) && !fanUp;
  document.body.classList.toggle('hudIdle', idle);
}
// The 3D armies load in the background for the factions in this game (old sprites stand in meanwhile).
let armiesKey = '';
function ensureArmies() {
  if (THEME.id !== 'witcher' || !S) return;
  const fs = ['monsters', ...S.players.map((p) => p.f)]; if (fs.includes('skellige')) fs.push('jarl'); if (THEME.map === 'continent') fs.push('hunt');
  const key = fs.join(','); if (key === armiesKey) return; armiesKey = key;
  loadArmies(fs).then((ok) => { if (ok && S) render(); });
  loadPieces().then((ok) => { if (ok && S) render(); }); // the 3D buildings, tokens and flags (both Witcher maps)
  if (THEME.map === 'continent') loadCourt().then((ok) => { if (ok && S) render(); }); // the rulers and Jaskier (about 1.2 MB)
  if (fs.includes('wildhunt')) loadNaglfar().then((ok) => { if (ok && S) { PREV3 = null; render(); } }); // Naglfar and the Portal (about 870 KB)
}
let RENDERS = 0; // counted for tests (window.__woodland.renders)
// Local winter round the Wild Hunt (campaign): every settlement with its riders, and Naglfar, turns to
// winter on the world map (world/main.js frostSpots) until they leave.
function syncFrost() {
  if (!CONT() || !WORLD || !WORLD.frostSpots) return;
  const h = S.players.find((p) => p.f === 'wildhunt' && p.wh); const out = [];
  const at = (x, y, r) => out.push({ x: C_ORIGIN.x + x / C_K, y: C_ORIGIN.y + y / C_K, r: r / C_K });
  if (h) {
    for (const c of S.board) if ((c.w.wildhunt || 0) > 0 || c.tok.some((t) => t.f === 'wildhunt' && t.t === 'eredin')) { const k = CLEARINGS[c.id]; at(k.x, k.y, (ISLANDS[c.id] ? ISLANDS[c.id] : coreOf(c.id) * 8) + 320); }
    const [nx, ny] = naglfarXY(h.wh.nag); at(nx, ny, 420);
  }
  WORLD.frostSpots(out);
}
function render() {
  RENDERS++;
  { const v = S && S.players && S.players.find((p) => p.f === 'vagabond'); if (v && v.team) setWitcherTrio(); else if (v && v.vb) setWitcherChar(v.vb.char); }
  if (!S) return;
  ensureArmies();
  syncFrost();
  document.body.classList.toggle('spectate', !S.players.some(mine));
  syncHudIdle();
  syncSeason();
  renderRecap();
  if (pending && /^diplo/.test(pending.prompt.type) && !dipShowing()) { const pd = pending; openDiplomacy(S, pd.f, pd.prompt.type === 'diplomacy' ? 'propose' : 'offer', pd.prompt.prop, (val) => { if (pending !== pd) return; pending = null; pd.resolve(val); render(); }); }
  syncConquestWarn();
  renderMap(); renderPhase(); renderEdict(); renderPrompt(); renderMe(); renderHand(); renderOpps(); renderLog(); renderStatus(); renderRound(); renderStones(); syncVP();
}

// ---------------- Animation ----------------
// 0 = skip (bots on Instant), otherwise a time multiplier.
function animScale() {
  if (!S || S.phase !== 'play' || quiet()) return 0;
  if (REPLAY) return FASTREPLAY ? 0 : 1; // the replay plays every turn in real time (?fastreplay for tests)
  const p = S.players[S.cur];
  if (p && mine(p)) return 1;
  if (ONLINE && p && p.human) return 1; // another player's turn: always shown in full, camera and all
  if (fxNear) return 1.6; // a bot is doing something to a human player: always shown in full, at Watch pace
  const d = delayFor(p);
  if (d === 0 || skipping) return 0;
  return d < 200 ? 0.65 : 1.6; // Watch is paced for a single-player campaign: everything plays out in full
}
// How long a march takes: by the length of the road, at a walking pace that suits the speed setting
// (Watch is slow and unhurried; Fast keeps things moving), never shorter than the base time.
function walkTime(total, base) {
  const sc = animScale();
  const [speed, max] = sc >= 1.5 ? [520, 7000] : sc >= 1 ? [850, 4200] : [1600, 2500];
  return Math.max(base, Math.min(max, (total / speed) * 1000));
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const tick = (now) => { const t = Math.min(1, (now - t0) / ms); fn(t, now); if (t < 1) requestAnimationFrame(tick); else res(); };
    requestAnimationFrame(tick);
  });
}
const NS = 'http://www.w3.org/2000/svg';
// No count badges on soldiers, ships or Naglfar during the intro and outro (Matthew: they break the spell).
const inCutscene = () => document.body.classList.contains('prologue');
function fxEl(html) { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; $('fxl').appendChild(g); return g; }

async function flyPiece(html, [x1, y1], [x2, y2], ms) {
  const g = fxEl(html);
  await tween(ms, (t) => {
    const e = ease(t); const lift = Math.sin(Math.PI * t) * 160;
    g.setAttribute('transform', `translate(${(x2 - x1) * e},${(y2 - y1) * e - lift})`);
  });
  g.remove();
}
// Warriors walk the path: two walk frames alternate, facing the way they go.
// Warriors walk the winding path between clearings, turning to face the way the path goes.
// A ship carrying an army across the sea: Skellige in a longship, everyone else a cog under their own colour.
const SHIPS = {};
function shipHref(f, left, up) {
  const k = `${f}:${left ? 'l' : 'r'}:${up ? 1 : 0}`;
  if (!SHIPS[k]) { let c = shipSprite(f === 'skellige' ? 'longship' : f === 'vagabond' ? 'carrack' : 'cog', f === 'vagabond' ? '#d8d0bc' : FACTIONS[f].color, up); if (left) c = mirror(c); SHIPS[k] = c.toDataURL(); }
  return SHIPS[k];
}
async function walkSquad(f, n, [x1, y1], [x2, y2], ms, route = null, ship = false, uFix = null) {
  { const pts0 = route && route.length > 1 ? route : [[x1, y1], [x2, y2]]; let d = 0; for (let i = 1; i < pts0.length; i++) d += Math.hypot(pts0[i][0] - pts0[i - 1][0], pts0[i][1] - pts0[i - 1][1]); ms = walkTime(d, ms); }
  if (ship) return sailSquad(f, n, route && route.length > 1 ? route : [[x1, y1], [x2, y2]], ms);
  if (!hasSprite(f)) { await flyPiece(meeple(x1, y1, f, n), [x1, y1], [x2, y2], ms); return; }
  const pts = route && route.length > 1 ? route : [[x1, y1], [x2, y2]];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const at = (d) => {
    let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const u = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]];
  };
  const g = fxEl('');
  let frame = 0; let last = 0; let flip = x2 < x1; let dir = directionFor(x2 - x1, y2 - y1);
  const T = timing(f); const step = T.WALK_MS; const len = T.WALK_LEN;
  const near = CLEARINGS.reduce((b, c) => (Math.hypot(c.x - x1, c.y - y1) < Math.hypot(b.x - x1, b.y - y1) ? c : b), CLEARINGS[0]);
  await tween(ms, (t, now) => {
    if (now - last > step) { frame = (frame + 1) % len; last = now; }
    const [x, y, dx, dy] = at(t * total);
    if (Math.abs(dx) > 4) flip = dx < 0;
    if (Math.hypot(dx, dy) > 4) dir = directionFor(dx, dy); // the 3D units face the way they walk
    const turned = dir >= 0 && !!dirHref(f, 'walk', dir, 0);
    g.innerHTML = squad(x, y, f, Math.min(n, 3), { walking: true, frame, flip: turned ? false : flip, dir: turned ? dir : -1, u0: uFix ?? near.id * 5, badge: n > 3 ? n : undefined, scale: figK() }); // the badge counts the whole column, not the three drawn
  });
  g.remove();
}
async function sailSquad(f, n, pts, ms) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, pts[i][0] - pts[i - 1][0]]; };
  const g = fxEl(''); const px = 8 * figK() * 1.5; const w = 36 * px; const h = 30 * px; let left = pts[pts.length - 1][0] < pts[0][0];
  // Ships take 1.3 times a march's time; on Watch they sail 15% faster than that (Matthew, Dec 2026).
  await tween(ms * 1.3 / (animScale() >= 1.5 ? 1.15 : 1), (t, now) => {
    const [x, y, dx] = at(t * total); if (Math.abs(dx) > 4) left = dx < 0;
    const bob = Math.sin(now / 220) * px * 0.6; const up = Math.floor(now / 300) % 2 === 0;
    // The Guilds' barge and Skellige's longship are 3D pieces (once loaded); everyone else sails a drawn ship.
    const B = boatHref(f, Math.floor(now / 110));
    const hull = B ? (() => { const k = figK() * 1.25; const d = B.d; const fx0 = -(d.ox + d.bodyW / 2) * d.px; const fy0 = -(d.oy + d.bodyH * 0.6) * d.px; return `<g transform="translate(${x},${y + bob}) scale(${left ? -k : k},${k})"><image class="px" href="${B.href}" x="${fx0}" y="${fy0}" width="${d.w}" height="${d.h}"/></g>`; })()
      : `<image class="px" href="${shipHref(f, left, up)}" x="${x - w / 2}" y="${y - h * 0.85 + bob}" width="${w}" height="${h}"/>`;
    g.innerHTML = `${hull}${n > 1 && !inCutscene() ? `<circle cx="${x + w * 0.42}" cy="${y - h * 0.8 + bob}" r="46" fill="${FACTIONS[f] ? FACTIONS[f].color : '#555'}" stroke="#fff" stroke-width="8"/><text x="${x + w * 0.42}" y="${y - h * 0.8 + bob + 2}" class="cnt" font-size="54">${n}</text>` : ''}`;
  });
  g.remove();
}
async function ring(cid, color, ms, width = 40) {
  const c = CLEARINGS[cid];
  const g = fxEl(`<circle cx="${c.x}" cy="${c.y}" r="${R}" fill="none" stroke="${color}" stroke-width="${width}"/>`);
  const circle = g.firstChild;
  await tween(ms, (t) => { circle.setAttribute('r', R + t * 220); circle.setAttribute('opacity', 1 - t); });
  g.remove();
}
// Root's battle dice show 0 to 3. Pips are laid out like a normal die.
const PIPS = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]] };
function dieSVG(v, edge, size = 185) {
  const r = size / 2; const p = size * 0.26;
  let h = `<rect x="${-r}" y="${-r}" width="${size}" height="${size}" rx="${size * 0.22}" fill="#fffaf0" stroke="${edge}" stroke-width="14"/>`;
  if (v === 0) h += `<path d="M${-r * 0.35} 0 H${r * 0.35}" stroke="#b8ab8f" stroke-width="12" stroke-linecap="round"/>`;
  for (const [dx, dy] of PIPS[v]) h += `<circle cx="${dx * p}" cy="${dy * p}" r="${size * 0.1}" fill="#2e2618"/>`;
  return h;
}
// Grognards-style roll: both dice tumble across the clearing, cycling faces with a little
// turn and nudge, land one after the other with a settle, then each slides to the side
// that keeps it and the hits appear.
const MONSTER_C = '#7a1f1a';
// The duel: while a fight plays out (on Watch, your own turn, replays), everything but the fight steps
// back. The HUD fades, a shadow falls over the map round the fight (an SVG layer under the dice and the
// pop-up words, so they stay bright), and every other settlement's name and type badge fades. It lifts
// at the next event elsewhere, at any decision asked of you (an ambush card, which piece to lose) and
// after 12 seconds at most.
let duel = null;
function duelOn(cid, x, y, r) {
  if (animScale() < 1) return; // Fast and Instant: no flicker
  duelOff();
  const g = $('duel'); if (!g) return;
  const r0 = Math.max(520, r); const r1 = r0 * 2.7;
  g.innerHTML = `<defs><radialGradient id="duelG" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r1}"><stop offset="${(r0 / r1).toFixed(3)}" stop-color="#070504" stop-opacity="0"/><stop offset="0.62" stop-color="#070504" stop-opacity=".34"/><stop offset="1" stop-color="#070504" stop-opacity=".58"/></radialGradient></defs><rect x="-40000" y="-40000" width="80000" height="80000" fill="url(#duelG)"/>`;
  $('duelCss').textContent = cid === null ? 'body.duel #names .wname, body.duel #signs .sign { opacity: .22; }'
    : `body.duel #names .wname:not([data-c="${cid}"]), body.duel #signs .sign:not([data-c="${cid}"]) { opacity: .22; }`;
  duel = { cid, t: setTimeout(duelOff, 12000) };
  requestAnimationFrame(() => { g.classList.add('on'); document.body.classList.add('duel'); });
}
function duelOff() {
  if (!duel) return;
  clearTimeout(duel.t); duel = null;
  const g = $('duel'); if (g) g.classList.remove('on');
  document.body.classList.remove('duel');
}
function duelAt(cid) {
  const c0 = CLEARINGS[cid]; if (!c0) return;
  const W2 = THEME.id === 'witcher'; const core = W2 ? (ISLANDS[c0.id] ? ISLANDS[c0.id] : coreOf(c0.id) * 8) : R;
  duelOn(cid, c0.x, c0.y + core * 0.35, core * 1.25 + 260); // a little low, so the dice under the settlement stay in the light
}
async function battleFx(e, ms) {
  // The dice roll just below the settlement (under the soldiers), so the fight itself stays in view.
  const c0 = CLEARINGS[e.cid]; const W2 = THEME.id === 'witcher';
  const core = W2 ? (ISLANDS[c0.id] ? ISLANDS[c0.id] : coreOf(c0.id) * 8) : 0;
  const c = { x: c0.x, y: W2 ? c0.y + core * 0.72 + 300 : c0.y + R + 140 };
  const attC = fcolOr(e.att); const defC = e.def === 'monster' ? MONSTER_C : fcolOr(e.def, '#2b4a6b'); // a sea crossing has no defender
  if (CONT()) clash(c0.x, c0.y + core * 0.72 - 40, ms * 1.6); // sparks off the blades
  const g = fxEl('');
  const shade = ''; const swords = '';
  const vals = e.rolls || [e.hi, e.lo];
  const land = [ms * 0.48, ms * 0.56];
  const startX = [c.x - 420, c.x + 420];
  const restX = [c.x - 115, c.x + 115];
  const face = [0, 1];
  let lastSwap = 0;
  const pos = [[0, 0, 0], [0, 0, 0]];
  playDice();
  const tumbleEnd = ms * 0.62;
  await tween(tumbleEnd, (t, now) => {
    const el = t * tumbleEnd;
    if (now - lastSwap > 70) {
      lastSwap = now;
      for (let k = 0; k < 2; k++) if (el < land[k]) { face[k] = Math.floor(Math.random() * 4); pos[k] = [(Math.random() * 2 - 1) * 14, (Math.random() * 2 - 1) * 14, (Math.random() * 2 - 1) * 25]; }
    }
    let h = shade + swords;
    for (let k = 0; k < 2; k++) {
      const u = Math.min(1, el / land[k]);
      const x = startX[k] + (restX[k] - startX[k]) * (1 - (1 - u) ** 2);
      const y = c.y - Math.sin(u * Math.PI) * 90 * (1 - u);
      const landed = el >= land[k];
      const settle = landed ? 1 + 0.08 * Math.max(0, 1 - (el - land[k]) / 120) : 1;
      const [dx, dy, rot] = landed ? [0, 0, 0] : pos[k];
      h += `<g transform="translate(${x + dx},${y + dy}) rotate(${rot + (landed ? 0 : (1 - u) * 300 * (k ? -1 : 1))}) scale(${settle})">${dieSVG(landed ? vals[k] : face[k], '#8a7a58')}</g>`;
    }
    g.innerHTML = h;
  });
  // (the clash comes with the soldiers' swings, after the dice)
  // The attacker keeps the higher die (the Alliance defend with the higher one).
  const attDie = e.attHigh ? 0 : 1;
  // Hits are capped by fighters in the clearing; say so when the die showed more, and show extras.
  const note = (die, rolled, extra) => [die > rolled ? `rolled ${die}, capped at ${rolled}` : '', extra ? `+${extra} extra` : ''].filter(Boolean).join(' · ');
  const label = (x, f, hits, col, sub) => `<g><rect x="${x - 160}" y="${c.y + 115}" width="320" height="88" rx="44" fill="${col}" stroke="#fff" stroke-width="8"/><text x="${x}" y="${c.y + 161}" class="cnt" font-size="52">${hits} hit${hits === 1 ? '' : 's'}</text>${sub ? `<rect x="${x - 170}" y="${c.y + 212}" width="340" height="62" rx="20" fill="#fffaf0" stroke="${col}" stroke-width="6"/><text x="${x}" y="${c.y + 244}" class="capnote" fill="#2e2618">${sub}</text>` : ''}</g>`;
  await tween(ms * 0.22, (t) => {
    const k1 = attDie; const k2 = 1 - attDie;
    const ax = restX[k1] + (c.x - 185 - restX[k1]) * t; const dx = restX[k2] + (c.x + 185 - restX[k2]) * t;
    g.innerHTML = shade + swords + `<g transform="translate(${ax},${c.y})">${dieSVG(vals[k1], attC)}</g><g transform="translate(${dx},${c.y})">${dieSVG(vals[k2], defC)}</g>`
      + (t > 0.6 && !e.sea ? label(c.x - 185, e.att, e.aHits, attC, note(e.aDie ?? 0, e.aRolled ?? e.aHits, e.aExtra ?? 0)) + label(c.x + 185, e.def, e.dHits, defC, note(e.dDie ?? 0, e.dRolled ?? e.dHits, e.dExtra ?? 0)) : '');
  });
  await sleep(ms * 0.25);
  return g; // left up while the soldiers fight it out; the caller fades it
}

// A slain monster: hide the live figure, play the death over it, hold the corpse a moment, fade.
// The newly fallen play their death through where they now lie, then hold still as the corpse (before any
// monster drawn by the bloodshed appears). Only the 3D units have a death animation.
async function dieFx(e) {
  if (!e.w || THEME.id !== 'witcher') return;
  const ims = [...document.querySelectorAll(`#dyn image.corpse[data-cc="${e.cid}"][data-cf="${e.f}"][data-age="0"]`)].slice(-Math.min(e.w, 10));
  if (!ims.length) return;
  const T = timing(e.f, +ims[0].dataset.cu);
  const filt = ims.map((im) => im.getAttribute('filter'));
  ims.forEach((im) => im.removeAttribute('filter')); // in their own colours as they fall
  for (let i = 0; i < T.DEATH_LEN; i++) {
    ims.forEach((im) => { if (im.isConnected) im.setAttribute('href', deathHref(e.f, i, +im.dataset.cu)); });
    await sleep(T.DEATH_MS);
  }
  await sleep(350);
  ims.forEach((im, k) => { if (im.isConnected && filt[k]) im.setAttribute('filter', filt[k]); });
}
// The Witcher hunting a lair: a growl, the clash, the hits as words over the beasts, and a death where one falls.
async function lairFightFx(e, sc) {
  const g = document.querySelector(`#dyn g.lair[data-lair="${e.id}"]`); const L = (S.lairs || []).find((x) => x.id === e.id);
  const at = L ? lairXY(L) : null;
  if (!at && !g) return;
  const [x, y] = at || [0, 0];
  if (at && !mine(S.players[S.cur])) await camTo([[x, y]], Math.max(260, 520 * sc));
  if (at) duelOn(null, x, y, 600);
  if (L) mvoice(L.t, 'growl', [x, y]); await sleep(350 * Math.max(0.4, sc));
  play('clash'); act('L' + e.id, 'monster', 'attack', 200);
  floatWord(x, y - 250, `${e.hi} and ${e.lo}: ${e.aHits} hit${e.aHits === 1 ? '' : 's'}`, '#f3ead7');
  await sleep(700 * Math.max(0.4, sc));
  if (e.mHits) floatWord(x - 300, y - 150, `-${e.mHits} item${e.mHits > 1 ? 's' : ''}`, FLOAT_C.hit);
  if (e.slain) {
    if (L) mvoice(L.t, 'die', [x, y]); floatWord(x, y - 120, e.gone ? 'Cleared!' : 'Slain', '#f3ead7');
    const front = g && (g.querySelector('g.mfront') || g); const img = front && front.querySelector('image');
    if (img && L) {
      { const MD = monsterDeathLen(L.t); for (let i = 0; i < MD.len; i++) { img.setAttribute('href', monsterHref(L.t, 'death', i)); img.classList.remove('spr'); await sleep(MD.ms); } }
      await sleep(300);
    }
  }
  await sleep(300 * Math.max(0.4, sc));
}
async function monsterDeath(e) {
  const live = document.querySelector(`#dyn g.mon[data-cid="${e.cid}"] g.mfront`) || document.querySelector(`#dyn g.mon[data-cid="${e.cid}"]`);
  const img = live && live.querySelector('image');
  if (!img) return;
  const at = ['x', 'y', 'width', 'height'].map((k) => img.getAttribute(k));
  const tf = img.parentNode.getAttribute('transform') || ''; // the same enlargement as the live figure (the front of a pack)
  live.style.display = 'none';
  mvoice(e.t, 'die', e.cid);
  const g = fxEl('');
  const MD = monsterDeathLen(e.t);
  for (let i = 0; i < MD.len; i++) {
    g.innerHTML = `<g transform="${tf}"><image class="px" href="${monsterHref(e.t, 'death', i)}" x="${at[0]}" y="${at[1]}" width="${at[2]}" height="${at[3]}"/></g>`;
    await sleep(MD.ms);
  }
  await sleep(500);
  await tween(400, (t) => { g.style.opacity = String(1 - t); });
  g.remove();
}
ctl.fx = async (s, e) => {
  fxNear = false;
  await drainCards();
  if (duel && !(['hit', 'monster', 'monsterDie', 'ambush', 'battle', 'lairFight'].includes(e.k) && (e.cid === duel.cid || e.k === 'lairFight'))) duelOff(); // the fight is over
  // Attackers who went over to fight walk back once the fight (its hits and any deaths) is done.
  if (visit && !(['hit', 'monster', 'monsterDie', 'ambush'].includes(e.k) && e.cid === visit.cid)) await comeBack();
  if (e.k === 'phase') {
    // Let the light turn before the turn goes on, so dawn and dusk are seen even when nothing happens in them.
    const p = s.players.find((x) => x.f === e.f);
    if (!CONT() || !dayShown(p) || !animScale() || replaying) return;
    const fast = !mine(p) && delayFor(p) < 200; // Fast: a shorter hold, so bot turns keep moving
    await sleep(e.ph === 'Daylight' ? (fast ? 250 : 500) : mine(p) ? 900 : fast ? 650 : 1300);
    return;
  }
  if (e.k === 'season') {
    if (THEME.id !== 'witcher') return;
    const sc0 = animScale();
    seasonTurning = true;
    try {
      if (sc0) { play('turn'); await Promise.all([seasonBanner(e.season, 2600), setSeasonArt(e.season, 2200)]); }
      else await setSeasonArt(e.season, 0);
    } finally { seasonTurning = false; }
    return;
  }
  if (e.k === 'turn') {
    const p = s.players.find((x) => x.f === e.f);
    await syncBanner(e.f);
    if (mine(p) && camAuto) await camHome();
    if (mine(p)) play('yourTurn'); else if (animScale() > 0) play('turn');
    return;
  }
  noteAt(e);
  fxNear = !replaying && !REPLAY && touchesHuman(s, e);
  const sc = animScale();
  if (!sc) { if (turnBanner) bannerHome(); return; }
  // Fog of war: what happens out of your sight isn't shown.
  if (S.opts && S.opts.fog && e.f) {
    const me = S.players.find(mine);
    if (me && e.f !== me.f) {
      const vis = visibleTo(S, me.f);
      const at = [e.cid, e.from, e.to].filter((x) => typeof x === 'number');
      if (at.length && !at.some((c) => vis.has(c))) return;
    }
  }
  hold = e.k === 'move' || e.k === 'jump' ? { cid: e.to, f: e.f, n: e.n, e: e.k === 'jump' && e.e } : e.k === 'vbmove' && e.from ? { vb: true, w: e.w } : null;
  try { await fxBody(s, e, sc); } finally { if (hold) { hold = null; render(); } }
}
let hold = null; // a squad on its way somewhere, hidden at the destination until it gets there
// Where each faction last did something (for the +VP pop): the settlement of its latest animated event.
const lastAt = {};
function noteAt(e) {
  const f = e.f || e.att; if (!f) return;
  const at = [e.cid, e.to && typeof e.to === 'object' ? (e.to.k === 'c' ? e.to.id : null) : e.to, e.cids && e.cids[0], typeof e.from === 'number' ? e.from : null].find((x) => typeof x === 'number' && CLEARINGS[x]);
  if (at !== undefined) lastAt[f] = { cid: at, t: performance.now() };
}
// Points scored (or lost) pop up in gold where the faction last acted, or beside its banner or tile.
function vpPop(f, d) {
  const word = `${d > 0 ? '+' : ''}${d} VP`; const col = d > 0 ? '#f2cf63' : '#ff6b5b';
  const l = lastAt[f];
  if (l && performance.now() - l.t < 6000) { const c = CLEARINGS[l.cid]; floatWord(c.x, c.y - 420, word, col, 'vpw'); return; }
  const anchor = (turnBanner && turnBanner.f === f && turnBanner.el) || document.querySelector(`#opps .tile[data-f="${f}"] .t-sig`);
  const r = anchor && anchor.getBoundingClientRect(); if (!r) return;
  const el = document.createElement('div'); el.className = `vp-pop${d < 0 ? ' neg' : ''}`; el.textContent = word;
  el.style.left = `${anchor === (turnBanner && turnBanner.el) ? r.left + r.width / 2 : r.left - 10}px`; el.style.top = `${anchor === (turnBanner && turnBanner.el) ? r.bottom + 6 : r.top + r.height / 2}px`;
  if (anchor !== (turnBanner && turnBanner.el)) el.classList.add('side');
  document.body.appendChild(el); setTimeout(() => el.remove(), 1800);
}
// ---- Whose turn: the faction's tile slides out to the top centre for its turn, then back into the list ----
let turnBanner = null; // { f, el }
async function bannerHome() {
  const b = turnBanner; if (!b) return; turnBanner = null;
  const tile = document.querySelector(`#opps .tile[data-f="${b.f}"] .t-sig`);
  const r0 = b.el.getBoundingClientRect(); const r1 = tile && tile.getBoundingClientRect();
  const to = r1 && r1.width ? `translate(${r1.left + r1.width / 2 - (r0.left + r0.width / 2)}px, ${r1.top + r1.height / 2 - (r0.top + r0.height / 2)}px) scale(.35)` : 'translateY(-120%)';
  await b.el.animate([{ transform: 'none', opacity: 1 }, { transform: to, opacity: 0.2 }], { duration: 420, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }).finished.catch(() => {});
  b.el.remove(); document.querySelectorAll('#opps .tile.away').forEach((t) => t.classList.remove('away'));
}
async function bannerOut(f) {
  const p = S.players.find((x) => x.f === f); if (!p) return;
  const el = document.createElement('div'); el.className = 'turn-banner'; el.style.setProperty('--fc', FACTIONS[f].color);
  el.innerHTML = txH(`${sigil(f, FACTIONS[f].color, 46, THEME.id === 'witcher')}<div class="tb-t"><div class="tb-n">${esc(FACTIONS[f].name)}</div><div class="tb-s">${ONLINE && seatName(f) ? `${esc(seatName(f))}'s turn` : 'Their turn'} · ${p.vp} VP</div></div>`);
  document.body.appendChild(el);
  turnBanner = { f, el };
  const tile = document.querySelector(`#opps .tile[data-f="${f}"]`); const sig = tile && tile.querySelector('.t-sig');
  if (tile) tile.classList.add('away');
  const r1 = el.getBoundingClientRect(); const r0 = sig && sig.getBoundingClientRect();
  const from = r0 && r0.width ? `translate(${r0.left + r0.width / 2 - (r1.left + r1.width / 2)}px, ${r0.top + r0.height / 2 - (r1.top + r1.height / 2)}px) scale(.35)` : 'translateY(-120%)';
  await el.animate([{ transform: from, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.catch(() => {});
}
async function syncBanner(f) {
  const p = S && S.players.find((x) => x.f === f);
  const want = p && !mine(p) && S.phase === 'play' && animScale() > 0 ? f : null;
  if (turnBanner && turnBanner.f === want) return;
  await bannerHome();
  if (want) await bannerOut(want);
}
function bannerVP() { if (turnBanner) { const p = S.players.find((x) => x.f === turnBanner.f); const t = turnBanner.el.querySelector('.tb-s'); if (p && t) t.textContent = t.textContent.replace(/\d+ VP$/, `${p.vp} VP`); } }
// ---- One-word pop-ups over the pieces (like Grognards): rise, hold, fade ----
const FLOAT_C = { monster: '#e07a6a', hit: '#ff6b5b' };
function floatWord(x, y, word, color, cls = '') {
  if (!word) return;
  window.__floats = (window.__floats || 0) + 1;
  const g = $('floats'); if (!g) return;
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', Math.round(x)); t.setAttribute('y', Math.round(y)); t.setAttribute('class', `floatw ${cls}`);
  t.style.fill = color || '#f3ead7';
  t.textContent = tx(word);
  g.appendChild(t);
  setTimeout(() => t.remove(), 1700);
}
// Above the soldiers (they stand just south of the centre) or above the buildings.
const overUnits = (cid) => [CLEARINGS[cid].x, CLEARINGS[cid].y - 40];
const overBuildings = (cid) => [CLEARINGS[cid].x, CLEARINGS[cid].y - 250];
function fcolOr(f, d = '#8a7a5a') { return f && FACTIONS[f] ? FACTIONS[f].color : d; }
const fcol = (f) => (f && FACTIONS[f] ? (FACTIONS[f].color === '#2e2d35' ? '#d9d4e6' : FACTIONS[f].color) : '#f3ead7');
function floatFor(e) {
  const fw = (f) => ({ marquise: 'Build', eyrie: 'Roost', alliance: 'Revolt!', vagabond: 'Build' }[f] || 'Build');
  switch (e.k) {
    case 'move': floatWord(...overUnits(e.from), 'March', fcol(e.f)); break;
    case 'vbmove': if (e.from) { const [x, y] = locXY(e.from); floatWord(x, y - 40, 'Travel', fcol('vagabond')); } break;
    case 'battle': floatWord(...overUnits(e.cid), e.def === 'monster' ? 'Hunt!' : 'Attack!', fcol(e.att)); break;
    case 'ambush': floatWord(...overUnits(e.cid), 'Ambush!', fcol(e.f)); break;
    case 'hit': floatWord(...overBuildings(e.cid), 'Hit!', FLOAT_C.hit); break;
    case 'build': floatWord(...overBuildings(e.cid), fw(e.f), fcol(e.f)); break;
    case 'place': floatWord(...overBuildings(e.cid), { alliance: 'Sympathy', marquise: 'Wood', vagabond: 'Ruin' }[e.f] || 'Place', fcol(e.f)); break;
    case 'recruit': for (const c of e.cids || [e.cid]) floatWord(...overUnits(c), 'Recruit', fcol(e.f)); break;
    case 'monster': { const m = monsterAt(S, e.cid); floatWord(...overUnits(e.cid), m ? `${monsterName(m)}!` : 'Monster!', FLOAT_C.monster); break; }
    case 'monsterStrike': floatWord(...overUnits(e.cid), 'Bite!', FLOAT_C.monster); break;
    case 'monsterDie': floatWord(...overUnits(e.cid), 'Slain', '#f3ead7'); break;
    default: break;
  }
}
// Unit voices (js/voices.js): your own troops always answer; bots now and then, more softly.
// Panned by where the region sits on screen.
function panOf(cid) {
  const el = cid !== undefined && cid !== null && document.querySelector(`#map [data-clearing="${cid}"] .hit`);
  if (!el) return 0;
  const r = el.getBoundingClientRect(); return ((r.left + r.width / 2) / window.innerWidth) * 1.6 - 0.8;
}
// A monster's growl, snarl or death cry (voices.js beast()), panned to where it is; quiet while replaying.
function mvoice(t, moment, where = null, delay = 0) {
  if (!t || quiet()) return;
  const pan = typeof where === 'number' ? panOf(where) : Array.isArray(where) ? panAt(where) : 0;
  const go = () => beast(audioCtx(), t, moment, { pan });
  if (delay) setTimeout(go, delay); else go();
}
function panAt([x, y]) { const m = $('map').getScreenCTM && $('map').getScreenCTM(); if (!m) return 0; const p = new DOMPoint(x, y).matrixTransform(m); return (p.x / window.innerWidth) * 1.6 - 0.8; }
function voice(f, kind, cid, delay = 0) {
  const ac = audioCtx(); if (!ac || !f || quiet()) return;
  const p = S && S.players.find((x) => x.f === f);
  const o = { pan: panOf(cid), quiet: !(p && mine(p)), rule: THEME.id === 'witcher' ? 'witcher' : 'root' };
  if (delay) setTimeout(() => say(audioCtx(), f, kind, o), delay); else say(ac, f, kind, o);
}
function voiceFor(e, sc) {
  switch (e.k) {
    case 'move': voice(e.f, 'march', e.from); break;
    case 'vbmove': if (e.from && e.from.k === 'c') voice('vagabond', 'march', e.from.id); break;
    case 'battle':
      voice(e.att, 'attack', e.cid, 300 * sc);
      if (e.def && e.def !== 'monster') voice(e.def, 'defend', e.cid, 900 * sc);
      break;
    case 'ambush': voice(e.f, 'attack', e.cid); break;
    case 'hit': voice(e.f, 'hurt', e.cid); break;
    case 'build': voice(e.f, 'build', e.cid); break;
    case 'place': voice(e.f, e.f === 'vagabond' ? 'explore' : 'build', e.cid); break;
    case 'recruit': voice(e.f, 'recruit', e.cids && e.cids[0]); break;
    case 'monster': { const p = S.players.find((x) => warriors(S, e.cid, x.f) > 0); if (p) voice(p.f, 'alarm', e.cid, 500 * sc); break; }
    default: break;
  }
}
async function fxBody(s, e, sc) {
  if (e.k === 'recruit' && !e.cids && e.cid !== undefined) e = { ...e, cids: [e.cid] }; // a single recruit (a dwarf joining an Uprising) names one place
  render();
  const ms = (b) => b * sc;
  // Follow the bots: frame what's about to happen before it plays.
  if (!mine(s.players[s.cur])) {
    const glide = Math.max(260, ms(520));
    const C = (id) => [CLEARINGS[id].x, CLEARINGS[id].y];
    if (e.k === 'move') await camTo([C(e.from), C(e.to)], glide);
    else if (e.k === 'vbmove' && e.from) await camTo([locXY(e.from), locXY(e.to)], glide);
    else if (e.k === 'recruit') await camTo(e.cids.map(C), glide);
    else if (e.cid !== undefined && e.cid !== null && ['battle', 'ambush', 'build', 'place', 'monster', 'monsterStrike'].includes(e.k)) await camTo([C(e.cid)], glide);
  }
  floatFor(e); // moves pop up over the soldiers as they set off
  voiceFor(e, sc);
  if (e.k === 'naglfar') { // Naglfar sails (walk, facing its way), or is driven off (hurt, depart, arrive)
    const [x, y] = naglfarXY(e.to); const [x0, y0] = e.from ? naglfarXY(e.from) : [x, y];
    await camTo([[x0, y0], [x, y]], Math.max(300, ms(600)));
    duelOn(e.to && e.to.k === 'c' ? e.to.id : null, (x0 + x) / 2, (y0 + y) / 2, Math.hypot(x - x0, y - y0) / 2 + 420); // the vignette over its flight
    if (e.rout) {
      play('hit'); await nagPlay('hurt', x0, y0, Math.max(400, ms(500)));
      await nagPlay('depart', x0, y0, Math.max(900, ms(1300)));
      NAG_DIR = nagDir(x - x0, y - y0) < 0 ? NAG_DIR : nagDir(x - x0, y - y0);
      await nagPlay('arrive', x, y, Math.max(1000, ms(1500)));
    } else {
      const dir = nagDir(x - x0, y - y0); if (dir >= 0) NAG_DIR = dir;
      play('drum'); await nagPlay('walk', x0, y0, Math.max(700, ms(Math.min(3200, Math.hypot(x - x0, y - y0) / 0.9))), x, y);
    }
    floatWord(x, y - 220, 'Naglfar', '#bfe4ff'); render(); return;
  }
  if (e.k === 'jump') { await jumpFx(e, sc); return; }
  if (e.k === 'nagDeploy') { const n = S.players.find((p) => p.f === 'wildhunt'); if (n && n.wh) { const [x, y] = naglfarXY(n.wh.nag); if (!mine(s.players[s.cur])) await camTo([[x, y]], Math.max(260, ms(520))); play('place'); await nagPlay('deploy', x, y, Math.max(800, ms(1200))); floatWord(x, y - 220, 'Riders aboard', '#bfe4ff'); } return; }
  if (e.k === 'dread') { const c = CLEARINGS[e.cid]; play('drum'); floatWord(c.x, c.y - 140, 'Dread arrival', '#bfe4ff'); await sleep(ms(700)); return; } // Naglfar's arrows fall on everyone there
  if (e.k === 'recruit' && e.nag) { const n = S.players.find((p) => p.f === 'wildhunt'); if (n && n.wh) { const [x, y] = naglfarXY(n.wh.nag); await nagPlay('deploy', x, y, Math.max(800, ms(1200))); } }
  if (e.k === 'ciriTaken') { // Eredin seizes Ciri: the camera goes to her, whoever's turn it is
    const c = CLEARINGS[e.cid]; await camTo([[c.x, c.y]], Math.max(400, ms(700)), 2.2);
    play('drum'); floatWord(c.x, c.y - 60, 'Ciri taken', '#bfe4ff');
    const el = document.createElement('div'); el.className = 'season-banner s-winter';
    el.innerHTML = `<div class="sb-t">The Hunt has Ciri</div><div class="sb-s">Eredin drags her through the Portal. She will slip their grip in two rounds, or when winter ends.</div>`;
    ($('mapWrap') || document.body).appendChild(el);
    await sleep(Math.max(1800, 3200 * sc)); el.classList.add('out'); await sleep(600); el.remove();
    return;
  }
  if (e.k === 'diplo') { // an envoy's deal struck or refused: a toast with both sigils
    const sg = (f) => sigil(f, FACTIONS[f].color, 18, true);
    toast(`${sg(e.from)} ${esc(FACTIONS[e.from].name)} ${e.ok ? 'and' : '&rarr;'} ${sg(e.to)} ${esc(FACTIONS[e.to].name)}: ${e.ok ? 'a deal is struck' : 'the envoy is refused'}. <small>${esc(e.text)}</small>`, e.ok);
    await sleep(Math.max(600, 1400 * sc));
    return;
  }
  if (e.k === 'questBanner') { // a turn in the Doom chain (quests.js): the camera goes there, whoever's turn it is
    if (e.cid !== undefined && e.cid !== null) { const c = CLEARINGS[e.cid]; await camTo([[c.x, c.y]], Math.max(400, ms(700)), 2.2); }
    play('drum');
    const el = document.createElement('div'); el.className = `season-banner s-${e.winter ? 'winter' : 'autumn'}`;
    el.innerHTML = `<div class="sb-t">${esc(e.title)}</div><div class="sb-s">${esc(e.sub)}</div>`;
    ($('mapWrap') || document.body).appendChild(el);
    await sleep(Math.max(2200, 3600 * sc)); el.classList.add('out'); await sleep(600); el.remove();
    return;
  }
  if (e.k === 'witcherDies') { // three witchers crowded together: Vesemir falls, and the camera goes to him, whoever's turn it is
    const [x, y] = locXY(e.at);
    await camTo([[x, y]], Math.max(400, ms(700)), 2.2);
    play('drum'); floatWord(x, y - 60, 'Vesemir falls', '#d8c9a3');
    const el = document.createElement('div'); el.className = 'season-banner s-winter';
    el.innerHTML = `<div class="sb-t">Vesemir has fallen</div><div class="sb-s">${esc(e.why && !e.why.startsWith('Three') ? e.why : 'Three witchers crowded one place, and the old wolf paid for it. He will not return.')}</div>`;
    ($('mapWrap') || document.body).appendChild(el);
    await sleep(Math.max(1800, 3200 * sc)); el.classList.add('out'); await sleep(600); el.remove();
    return;
  }
  switch (e.k) {
    case 'move': {
      if (e.portal) { play('move'); const b = CLEARINGS[e.to]; floatWord(b.x, b.y - 80, 'Through the Portal', '#bfe4ff'); await sleep(ms(500)); break; } // the Hunt steps through, no road between
      play('move');
      const a = CLEARINGS[e.from]; const b = CLEARINGS[e.to];
      const route = pathBetween(e.from, e.to); const sea = seaPath(e.from, e.to); const dy = sea ? 0 : 110; // across the sea they go by ship
      // On the Witcher maps they set off from their spot in the settlement and head for where their side gathers there.
      const s0 = !sea && ANCHORS[e.from] && ANCHORS[e.from][e.f]; const s1 = !sea && ANCHORS[e.to] && ANCHORS[e.to][e.f];
      const p0 = s0 || [a.x, a.y + dy]; const p1 = s1 || [b.x, b.y + dy];
      const r = route && route.map(([x, y]) => [x, y + dy]);
      await walkSquad(e.f, e.n, p0, p1, ms(950), r ? [p0, ...r.slice(1, -1), p1] : null, sea);
      break;
    }
    case 'vbmove': {
      if (!e.from) break;
      play('step');
      const p1 = locXY(e.from); const p2 = locXY(e.to);
      // Between two settlements the Witcher takes the road too (or a ship across the sea).
      const cc = e.from.k === 'c' && e.to.k === 'c'; const sea = cc && seaPath(e.from.id, e.to.id); const dy = sea ? 0 : 110;
      const route = cc ? pathBetween(e.from.id, e.to.id) : null;
      await walkSquad('vagabond', 1, [p1[0], p1[1] + dy], [p2[0], p2[1] + dy], ms(650), route && route.map(([x, y]) => [x, y + dy]), sea, e.w ?? null); // e.w: which of the three witchers
      break;
    }
    case 'battle': {
      // The dice roll first; with the hits known, both sides swing (the defender a beat later), and the
      // hits that follow resolve it. The dice stay up during the fight, then fade.
      if (e.def === 'monster') { const mm = monsterAt(S, e.cid); mvoice(mm ? mm.t : 'ghoul', 'growl', e.cid); mvoice(mm ? mm.t : 'ghoul', 'hurt', e.cid, 1900 * sc); await sleep(ms(450)); } else if (THEME.id === 'witcher') { play('drum'); await sleep(ms(700)); }
      duelAt(e.cid);
      fightAt[e.cid] = { a: e.att, d: e.def }; render();
      await goFight(e, sc); // the attackers walk over to who they're attacking
      const dice = await battleFx(e, ms(1500));
      act(e.cid, e.att, 'attack'); act(e.cid, e.def, 'attack', 260 * sc);
      play('clash');
      await sleep(Math.max(ATTACK_MS * 8, 260 * sc + ATTACK_MS * 5));
      tween(ms(500), (t) => { dice.style.opacity = String(1 - t); }).then(() => dice.remove());
      delete fightAt[e.cid];
      break;
    }
    case 'monster': { const mm = monsterAt(S, e.cid); mvoice(mm ? mm.t : 'ghoul', 'appear', e.cid); } render(); await ring(e.cid, MONSTER_C, ms(600), 90); break;
    case 'monsterStrike': { const mm = monsterAt(S, e.cid); mvoice(mm ? mm.t : 'ghoul', 'strike', e.cid); } act(e.cid, 'monster', 'attack'); await ring(e.cid, MONSTER_C, ms(350)); await sleep(ATTACK_MS * 6); break;
    case 'monsterDie': await monsterDeath(e); break;
    case 'lair': { const L = (S.lairs || []).find((x) => x.id === e.id); if (L) { const [x, y] = lairXY(L); mvoice(L.t, 'appear', [x, y]); floatWord(x, y - 260, `${MONSTERS[L.t].name}!`, FLOAT_C.monster); await sleep(ms(700)); } break; }
    case 'lairFight': await lairFightFx(e, sc); break;
    case 'ambush': play('ambush'); act(e.cid, e.f, 'attack'); await ring(e.cid, '#e0482f', ms(450), 70); await sleep(ATTACK_MS * 5); break;
    case 'hit': play('hit'); act(e.cid, e.f, 'hurt'); await Promise.all([ring(e.cid, '#c0392b', ms(350)), dieFx(e)]); await sleep(HURT_MS * 3); break;
    case 'build': play('build'); await ring(e.cid, fcolOr(e.f, '#cfe3f0'), ms(450), 60); break;
    case 'place': play('place'); await ring(e.cid, fcolOr(e.f, '#cfe3f0'), ms(320)); break;
    case 'recruit': play('place'); await Promise.all(e.cids.map((c) => ring(c, fcolOr(e.f, '#cfe3f0'), ms(320)))); break;
    case 'craft': play('craft'); await sleep(ms(150)); break;
    default: break;
  }
  render();
};

// ---------------- Card shows ----------------
// Every card drawn or played flies in from where it came from, turns face up in the
// middle of the screen with its name, suit colours and effect, then goes where it belongs.
// Opponents' draws stay secret: their card backs fly from the deck to their chip.
const ART = {
  ambush: 'battle', dominance: 'crown', armorers: 'base', sappers: 'hammer', brutal_tactics: 'battle', royal_claim: 'crown',
  stand_and_deliver: 'bag', tax_collector: 'coin', command_warren: 'battle', better_burrow_bank: 'coin', cobbler: 'boot',
  scouting_party: 'torch', codebreakers: 'question',
};
const SUITNAME = { fox: 'Fox', rabbit: 'Rabbit', mouse: 'Mouse', bird: 'Bird' };
function artFor(c) {
  const info = CARD_INFO[c.key];
  if (info.kind === 'item') return info.item;
  if (info.kind === 'favor') return info.suit;
  return ART[c.key] || c.suit;
}
const ROOT_SUITD = { fox: '#9e3a28', rabbit: '#9a7413', mouse: '#a3541a', bird: '#2f6299' };
const SUITD = { ...ROOT_SUITD };
drawIconDefs();
// Worn card edges: the same idea as the slips, finer (a card is bigger), with a nick or two in each.
{
  let seed = 31; const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let v = 1; v <= 4; v++) {
    const pts = []; const j = (a) => (r() * a).toFixed(2);
    const nick = (edge) => r() < 0.7 ? 10 + r() * 80 : -1; // where along each edge a nick goes (or none)
    const nt = nick(); const nb = nick(); const nl = nick(); const nr = nick();
    for (let x = 0; x <= 100; x += 2 + r() * 3) { if (nt >= 0 && Math.abs(x - nt) < 2) { pts.push(`${(nt - 1.2).toFixed(1)}% ${j(.6)}%`, `${nt.toFixed(1)}% ${(1.6 + r() * 1.2).toFixed(1)}%`, `${(nt + 1.2).toFixed(1)}% ${j(.6)}%`); x = nt + 1.5; continue; } pts.push(`${Math.min(100, x).toFixed(1)}% ${j(.8)}%`); }
    for (let y = 0; y <= 100; y += 2 + r() * 3) { if (nr >= 0 && Math.abs(y - nr) < 2) { pts.push(`${(100 - +j(.6)).toFixed(1)}% ${(nr - 1).toFixed(1)}%`, `${(97.6 - r() * 1.2).toFixed(1)}% ${nr.toFixed(1)}%`, `${(100 - +j(.6)).toFixed(1)}% ${(nr + 1).toFixed(1)}%`); y = nr + 1.2; continue; } pts.push(`${(100 - +j(1.2)).toFixed(1)}% ${Math.min(100, y).toFixed(1)}%`); }
    for (let x = 100; x >= 0; x -= 2 + r() * 3) { if (nb >= 0 && Math.abs(x - nb) < 2) { pts.push(`${(nb + 1.2).toFixed(1)}% ${(100 - +j(.6)).toFixed(1)}%`, `${nb.toFixed(1)}% ${(98.2 - r() * 1).toFixed(1)}%`, `${(nb - 1.2).toFixed(1)}% ${(100 - +j(.6)).toFixed(1)}%`); x = nb - 1.5; continue; } pts.push(`${Math.max(0, x).toFixed(1)}% ${(100 - +j(.8)).toFixed(1)}%`); }
    for (let y = 100; y >= 0; y -= 2 + r() * 3) { if (nl >= 0 && Math.abs(y - nl) < 2) { pts.push(`${j(.6)}% ${(nl + 1).toFixed(1)}%`, `${(2.4 + r() * 1.2).toFixed(1)}% ${nl.toFixed(1)}%`, `${j(.6)}% ${(nl - 1).toFixed(1)}%`); y = nl - 1.2; continue; } pts.push(`${j(1.2)}% ${Math.max(0, y).toFixed(1)}%`); }
    document.documentElement.style.setProperty(`--ctear${v}`, `polygon(${pts.join(', ')})`);
  }
}
// Torn edges for the parchment panels on cards: gentler than the slips (the panel is bigger), one tear each.
{
  let seed = 53; const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let v = 1; v <= 4; v++) {
    const pts = []; const j = (a) => (r() * a).toFixed(2);
    const tt = 15 + r() * 70; const tb = 15 + r() * 70; // a tear in the top edge and a nick in the bottom
    for (let x = 0; x <= 100; x += 2.5 + r() * 3.5) { if (Math.abs(x - tt) < 3) { pts.push(`${(tt - 2).toFixed(1)}% ${j(1)}%`, `${(tt - .3).toFixed(1)}% ${(7 + r() * 5).toFixed(1)}%`, `${(tt + 2).toFixed(1)}% ${j(1)}%`); x = tt + 2.5; continue; } pts.push(`${Math.min(100, x).toFixed(1)}% ${j(2.2)}%`); }
    for (let y = 0; y <= 100; y += 4 + r() * 6) pts.push(`${(100 - +j(1.6)).toFixed(1)}% ${Math.min(100, y).toFixed(1)}%`);
    for (let x = 100; x >= 0; x -= 2.5 + r() * 3.5) { if (Math.abs(x - tb) < 3) { pts.push(`${(tb + 1.5).toFixed(1)}% ${(100 - +j(1)).toFixed(1)}%`, `${tb.toFixed(1)}% ${(95 - r() * 3).toFixed(1)}%`, `${(tb - 1.5).toFixed(1)}% ${(100 - +j(1)).toFixed(1)}%`); x = tb - 2; continue; } pts.push(`${Math.max(0, x).toFixed(1)}% ${(100 - +j(2.2)).toFixed(1)}%`); }
    for (let y = 100; y >= 0; y -= 4 + r() * 6) pts.push(`${j(1.6)}% ${Math.max(0, y).toFixed(1)}%`);
    document.documentElement.style.setProperty(`--ptear${v}`, `polygon(${pts.join(', ')})`);
  }
}
// Torn edges for the slips: a few ragged outlines (with a small nick or two), handed out in turn.
{
  let seed = 7; const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let v = 1; v <= 4; v++) {
    const pts = []; const j = (a) => (r() * a).toFixed(1);
    for (let x = 0; x <= 100; x += 4 + r() * 5) pts.push(`${Math.min(100, x).toFixed(1)}% ${j(9)}%`);
    pts.push(`${(100 - +j(3)).toFixed(1)}% ${(30 + r() * 20).toFixed(1)}%`, `${(100 - +j(4)).toFixed(1)}% ${(60 + r() * 20).toFixed(1)}%`); // right edge, frayed
    const tearAt = 20 + r() * 60; // a nick in the bottom edge
    for (let x = 100; x >= 0; x -= 4 + r() * 5) {
      if (Math.abs(x - tearAt) < 4.5) { pts.push(`${(tearAt + 2.5).toFixed(1)}% ${(100 - +j(6)).toFixed(1)}%`, `${tearAt.toFixed(1)}% ${(68 + r() * 10).toFixed(1)}%`, `${(tearAt - 2.5).toFixed(1)}% ${(100 - +j(6)).toFixed(1)}%`); continue; }
      pts.push(`${Math.max(0, x).toFixed(1)}% ${(100 - +j(9)).toFixed(1)}%`);
    }
    for (let y = 85; y > 10; y -= 18 + r() * 15) pts.push(`${j(3)}% ${y.toFixed(1)}%`); // left edge, frayed
    document.documentElement.style.setProperty(`--tear${v}`, `polygon(${pts.join(', ')})`);
  }
}
// Parchment for the choice slips (the pop-up buttons).
document.documentElement.style.setProperty('--slip', `url(${paperTexture()})`);
// A card: its suit (the frame's colour, and one emblem for small sizes and colour-blind eyes), its name,
// its crafting cost and its ability. A Lasting card's ability is cut in stone (white on grey); everything
// else is written on parchment (black on cream). Nothing else: the rest was saying the same thing again.
// The ability fills its parchment or stone: shorter text gets bigger letters.
const cardFont = (txt) => { const n = String(txt || '').length; return n < 60 ? 29 : n < 95 ? 26 : n < 135 ? 23 : n < 175 ? 20.5 : 18.5; };
function bigCardHTML(c) {
  const info = CARD_INFO[c.key]; const d = cardInfo(c);
  const pip = (x) => `<span class="bc-pip" style="background:${x === 'any' ? '#7a6a4a' : SUITC[x]}">${ic(x === 'any' ? 'any' : x, '#fff', 15)}</span>`;
  const cost = c.cost ? c.cost.map(pip).join('') : '';
  const stone = info.kind === 'persistent';
  const wear = [...c.key].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 4 + 1; // each card keeps its own tears
  return `<div class="bc bc2 worn${wear}" style="--suit:${SUITC[c.suit]};--suitd:${SUITD[c.suit]};--paper:url(${paperTexture()})">
    <div class="bc-head"><span class="bc-emb">${ic(c.suit, '#fff', 18)}</span><span class="bc-name">${esc(info.name)}</span></div>
    <div class="bc-art" style="background-image:url(${sceneFor(c.suit)})">
      <div class="bc-medal">${ic(artFor(c), SUITD[c.suit], 58)}</div>
      ${cost ? `<div class="bc-cost" title="Crafting cost">${cost}</div>` : ''}
    </div>
    <div class="bc-text ${stone ? 'stone' : ''}"><p style="font-size:${cardFont(d.text)}px">${escT(d.text)}</p></div>
    <div class="bc-shine"></div>
  </div>`;
}
// A card spent for its suit alone: the suit, large, and nothing else.
function suitCardHTML(c) {
  return `<div class="bc suitface" style="--suit:${SUITC[c.suit]};--suitd:${SUITD[c.suit]}"><div class="sf-in">${ic(c.suit, '#fff', 110)}<b>${SUITNAME[c.suit]}</b><small>${c.suit === 'bird' ? 'Wild: matches any column' : 'card'}</small></div></div>`;
}
const backHTML = () => `<div class="bc back"><div class="bk-in">${ic(THEME.id === 'witcher' ? 'battle' : 'tree', '#9cc58a', 64)}<span>${THEME.title}</span><div class="bk-suits">${['fox', 'rabbit', 'mouse', 'bird'].map((k) => ic(k, SUITC[k], 16)).join('')}</div></div></div>`;

const cardQueue = [];
let draining = null;
let skipHold = null;
ctl.note = (s, e) => { cardQueue.push(e); };
function center() { const r = $('mapWrap').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function rectCentre(el) { if (!el) return center(); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
const oppEl = (f) => document.querySelector(`#opps .opp[data-f="${f}"]`);
const isHumanF = (f) => S.players.some((p) => p.f === f && mine(p));
const handEl = () => $('hand');
const ownerEl = (f) => (isHumanF(f) ? handEl() : oppEl(f));
const cardK = () => (isPhone() ? 0.62 : 1);

function makeCard(inner, [x, y]) {
  const el = document.createElement('div');
  el.className = 'card3d';
  el.innerHTML = txH(inner);
  el.style.left = `${x - 125 * cardK()}px`; el.style.top = `${y - 182 * cardK()}px`;
  $('cardStage').appendChild(el);
  return el;
}
const VERB = { commission: "pay the Scoia'tael", bounty: 'post a bounty', contract: 'post a monster contract', coalition: 'form a coalition!', craft: 'craft', ambush: 'spring an ambush!', counter: 'cancel the ambush!', dominance: 'activate dominance!', decree: 'add to the Decree' };
async function showCards(e, sc) {
  const stage = $('cardStage');
  const human = isHumanF(e.f);
  const who = human ? 'You' : FACTIONS[e.f].short;
  if (e.k === 'draw' && !human) {
    // Secret: backs fly from the deck to the player's chip.
    const from = rectCentre(document.querySelector('#opps .deck')); const to = rectCentre(oppEl(e.f));
    await Promise.all(e.cards.map((_, i) => new Promise((res) => {
      const el = makeCard(`<div class="face front">${backHTML()}</div>`, from);
      el.animate([{ transform: 'scale(.18) rotate(-12deg)', opacity: 0 }, { transform: 'scale(.3) rotate(4deg)', opacity: 1, offset: 0.3 }, { transform: `translate(${to[0] - from[0]}px, ${to[1] - from[1]}px) scale(.12)`, opacity: 0.2 }],
        { duration: 520 * sc, delay: i * 90 * sc, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => { el.remove(); res(); });
    })));
    return;
  }
  const cards = e.k === 'draw' ? e.cards : [e.card];
  const from = e.k === 'draw' ? rectCentre(document.querySelector('#opps .deck')) : rectCentre(ownerEl(e.f));
  const to = e.k === 'draw' ? rectCentre(handEl()) : e.verb === 'decree' ? rectCentre(oppEl(e.f) || $('me')) : rectCentre(document.querySelector('#opps .deck'));
  const [cx, cy] = center();
  const cap = document.createElement('div');
  cap.className = 'stage-cap';
  cap.style.borderColor = fcolOr(e.f);
  cap.textContent = tx(e.k === 'draw' ? `${who} draw${human ? '' : 's'} ${cards.length === 1 ? 'a card' : `${cards.length} cards`}` : `${who} ${VERB[e.verb] || 'play'}${e.verb === 'decree' ? ` (${e.col})` : ''}`);
  stage.appendChild(cap);
  stage.classList.add('on');
  play('card');
  const n = cards.length; const gap = Math.min(260, 900 / n) * cardK();
  const els = cards.map((c, i) => {
    const face = !human && (e.verb === 'bounty' || e.verb === 'contract' || e.verb === 'commission') ? backHTML() : bigCardHTML(c); // paid from a hidden hand
    const el = makeCard(`<div class="face front">${face}</div><div class="face backface">${backHTML()}</div>`, from);
    const tx = cx + (i - (n - 1) / 2) * gap - from[0]; const ty = cy - from[1]; const tilt = (i - (n - 1) / 2) * 3 + (Math.random() - 0.5) * 3;
    el.animate([{ transform: 'scale(.2) rotateY(180deg) rotate(-25deg)' }, { transform: `translate(${tx}px, ${ty}px) scale(1) rotateY(0deg) rotate(${tilt}deg)` }],
      { duration: 520 * sc, delay: i * 110 * sc, easing: 'cubic-bezier(.2,.8,.25,1.1)', fill: 'forwards' });
    el.dataset.tx = tx; el.dataset.ty = ty; el.dataset.tilt = tilt;
    return el;
  });
  await sleep((520 + (n - 1) * 110) * sc);
  if (e.verb === 'ambush' || e.verb === 'counter') play('ambush');
  await new Promise((res) => { skipHold = res; setTimeout(res, (human && e.k === 'draw' ? 1100 : 1300) * sc + n * 250); });
  skipHold = null;
  cap.remove();
  const stone = human && e.verb === 'craft' && CARD_INFO[cards[0].key].kind === 'persistent';
  if (stone) {
    // Drop down into the tray at the bottom of the left column.
    const L = $('bbar').getBoundingClientRect(); const ck = cardK();
    const tx = L.left + L.width / 2 - from[0]; const ty = window.innerHeight + 40 - from[1]; const el = els[0];
    await el.animate([{ transform: `translate(${el.dataset.tx}px, ${el.dataset.ty}px) scale(1) rotate(${el.dataset.tilt}deg)` },
      { transform: `translate(${tx}px, ${ty}px) scale(${(L.width / 250) / ck})` }], { duration: 560 * sc, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).finished;
    el.remove(); stage.classList.remove('on');
    pendingTuck = cards[0].key;
    return;
  }
  await Promise.all(els.map((el, i) => el.animate([{ transform: `translate(${el.dataset.tx}px, ${el.dataset.ty}px) scale(1) rotate(${el.dataset.tilt}deg)`, opacity: 1 },
    { transform: `translate(${to[0] - from[0]}px, ${to[1] - from[1]}px) scale(.15)`, opacity: 0 }], { duration: 380 * sc, delay: i * 60 * sc, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove())));
  stage.classList.remove('on');
}
async function drainCards() {
  if (draining) return draining;
  draining = (async () => {
    while (cardQueue.length) {
      const e = cardQueue.shift();
      const human = isHumanF(e.f);
      const sc = quiet() ? 0 : human ? 1 : animScale();
      if (!sc || !S || S.phase !== 'play') continue;
      render();
      await showCards(e, sc);
    }
  })();
  try { await draining; } finally { draining = null; }
}
$('cardStage').addEventListener('click', () => { if (skipHold) skipHold(); });
// Keyboard: 1 to 9 pick an option, Enter ends the phase (or takes the only option), Escape goes back
// or closes things, Space skips a card show.
document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, textarea')) return;
  if (e.key === ' ' && skipHold) { e.preventDefault(); skipHold(); return; }
  if (e.key === 'Escape') {
    if (!$('guide').classList.contains('hidden')) { $('guide').classList.add('hidden'); return; }
    if (skipHold) { skipHold(); return; }
    if (popFor) { popFor = null; render(); return; }
    if (fanUp || handForced()) { putHandAway(); return; }
    const back = document.querySelector('#hud button.back'); if (back) back.click();
    return;
  }
  // Arrow keys move the camera (zoomed out, the whole map already fits, so they zoom in a little first).
  const AR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (AR && S) {
    e.preventDefault();
    const { sc } = mapBox(); const step = (Math.min(window.innerWidth, window.innerHeight) * 0.22) / ((cam.z || 1) * (sc || 1));
    cam = { z: Math.max(cam.z, 1.5), cx: cam.cx + AR[0] * step, cy: cam.cy + AR[1] * step }; camAuto = false;
    camApply(e.repeat ? 0 : 160); return;
  }
  if (!pending) return;
  const btns = [...document.querySelectorAll('#acts button[data-opt], #prompt button[data-opt], #ring button[data-opt], #bend button[data-opt]')].filter((b) => !b.classList.contains('back'));
  if (/^[1-9]$/.test(e.key)) { const b = btns[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } return; }
  if (e.key === 'Enter') { const b = btns.find((x) => x.classList.contains('endb') || x.classList.contains('end')) || (btns.length === 1 ? btns[0] : btns.find((x) => x.classList.contains('primary'))); if (b) { e.preventDefault(); b.click(); } }
});
// Click any card in your hand (when it isn't a choice) to see it full size.
async function previewCard(c) {
  const stage = $('cardStage');
  const [cx, cy] = center();
  const el = makeCard(`<div class="face front">${bigCardHTML(c)}</div>`, [cx, cy]);
  stage.classList.add('on', 'peek');
  el.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1 }], { duration: 180, fill: 'forwards' });
  await new Promise((res) => { skipHold = res; });
  skipHold = null; el.remove(); stage.classList.remove('on', 'peek');
}

// ---------------- Interaction ----------------
function answer(id) {
  if (!pending) return;
  const opt = pending.prompt.options.find((o) => String(o.id) === String(id));
  if (!opt) return;
  if (isTop(pending.prompt) && lastTop) lastTop.picked = opt.id;
  const r = pending.resolve;
  pending = null;
  fanUp = false; menuOpen(false);
  play('click');
  r(opt.id);
}

$('hud').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-opt]');
  if (b && !b.closest('#hand')) { answer(b.dataset.opt); return; }
  // An action in the bar while you're inside another one: back out, then take it.
  const tb = e.target.closest('button[data-top]');
  if (tb && pending) { const back = pending.prompt.options.find((o) => o.id === '__back'); if (back) { queuedTop = tb.dataset.top; answer('__back'); } return; }
  const sp = e.target.closest('button[data-speed]');
  if (sp) { skipping = false; delay = +sp.dataset.speed; $('speed').value = sp.dataset.speed; try { localStorage.setItem('woodland-speed', delay); } catch (_) { /* ignore */ } render(); return; }
  if (e.target.closest('button[data-skip]')) { skipping = !skipping; render(); return; }
  const crest = e.target.closest('.crest');
  if (crest) { popFor = popFor === crest.dataset.f ? null : crest.dataset.f; render(); }
});
// Which settlement a tap means. Where settlements crowd together (Novigrad, Temple Isle, Oxenfurt) their
// tap areas overlap, so when you're choosing a settlement the tap goes to the nearest glowing one within
// reach (about 70 screen pixels), and otherwise to the nearest settlement centre under the finger.
function tapClearing(e) {
  const svg = $('map'); const m = svg.getScreenCTM && svg.getScreenCTM(); if (!m) return null;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  const unit = 1 / Math.max(1e-6, Math.hypot(m.a, m.b)); // map units per screen pixel
  const near = (ids, reach) => { let best = null; let bd = reach; for (const id of ids) { const c = CLEARINGS[id]; if (!c) continue; const d = Math.hypot(c.x - pt.x, c.y - pt.y); if (d < bd) { bd = d; best = id; } } return best; };
  if (pending) { const { hc } = hotSets(); if (hc.size) { const h = near(hc.keys(), Math.max(70 * unit, 160)); if (h !== null) return h; } }
  const dom = e.target.closest && e.target.closest('[data-clearing]');
  if (!dom) return null;
  return near(CLEARINGS.map((c) => c.id), Math.max(60 * unit, 200)) ?? +dom.dataset.clearing;
}
$('map').addEventListener('click', (e) => {
  let g = e.target.closest('[data-clearing],[data-forest]');
  const hotWild = g && g.dataset.forest !== undefined && pending && hotSets().hf.has(+g.dataset.forest);
  if (!hotWild) { const tc = tapClearing(e); if (tc !== null) g = { dataset: { clearing: String(tc) } }; else if (g && g.dataset.clearing !== undefined) g = null; }
  // Any tap on a region shows its open building spaces (a tap elsewhere hides them), your turn or not.
  viewPick = g && g.dataset.clearing !== undefined ? +g.dataset.clearing : null; syncPicked();
  { const lg = e.target.closest && e.target.closest('g.lair'); const mg = e.target.closest && e.target.closest('image.mfig');
    if (lg) { const L = (S.lairs || []).find((x) => x.id === +lg.dataset.lair); if (L) mvoice(L.t, 'growl', lairXY(L)); }
    else if (mg && g) { const mm = monsterAt(S, +g.dataset.clearing); if (mm) mvoice(mm.t, 'growl', +g.dataset.clearing); } }
  if (viewPick !== null && S && S.phase === 'play') { // your own soldiers there answer
    const me = S.players.find(mine);
    if (me && (warriors(S, viewPick, me.f) > 0 || (me.f === 'vagabond' && vbAt(S, viewPick)))) selectVoice(audioCtx(), me.f, viewPick, { pan: panOf(viewPick), rule: THEME.id === 'witcher' ? 'witcher' : 'root' });
  }
  if (!pending) return;
  const { hc: hot } = hotSets();
  // Choices out round a settlement: a tap anywhere else puts them away (the old Back) and pulls the camera out.
  if (ringAt !== null) {
    const cid = g && g.dataset.clearing !== undefined ? +g.dataset.clearing : null;
    if (cid !== ringAt && !(cid !== null && hot.has(cid))) {
      const b = pending.prompt.options.find((o) => o.tone === 'back');
      // Another settlement where you can act: back out and pick that one instead (the camera pans across).
      const again = cid !== null && b && lastTop && lastTop.options.some((o) => o.id === `__c${cid}`);
      if (again) queuedTop = `__c${cid}`;
      if (b) answer(b.id);
      if (!again) camHome(400);
      return;
    }
  }
  // A tap off the choices pulls the camera back out (if it zoomed in for you).
  if (camAuto && (!g || (g.dataset.clearing !== undefined && !hot.has(+g.dataset.clearing)))) { camHome(400); }
  if (!g) return;
  const { hc, hf } = hotSets();
  if (g.dataset.clearing !== undefined) { const ids = hc.get(+g.dataset.clearing); if (ids && ids.length === 1) answer(ids[0]); }
  else if (g.dataset.forest !== undefined && hf.has(+g.dataset.forest)) answer(hf.get(+g.dataset.forest));
});
$('me').addEventListener('click', (e) => {
  const b = e.target.closest('[data-stone]'); if (!b) return;
  const p = S.players.find((x) => (x.craftedCards || []).some((c) => c.key === b.dataset.stone));
  const c = p && p.craftedCards.find((k) => k.key === b.dataset.stone); if (c) previewCard(c);
});
$('hand').addEventListener('click', (e) => {
  if (e.target.closest('.fan-x')) { putHandAway(); return; }
  const el = $('hand');
  if (!el.classList.contains('up')) { handAway = null; fanUp = true; render(); return; }
  const c = e.target.closest('[data-card]');
  if (!c) { if (!e.target.closest('.fan-cap')) putHandAway(); return; } // tapping the dimmed map puts the hand away
  const { hk } = hotSets();
  if (hk.has(+c.dataset.card)) { answer(hk.get(+c.dataset.card)); return; }
  const me = S.players.find(mine);
  const card = me && me.hand.find((k) => k.id === +c.dataset.card);
  if (card) previewCard(card);
});
$('mSpeed').addEventListener('click', (e) => {
  e.stopPropagation();
  const sp = e.target.closest('button[data-speed]');
  if (sp) { skipping = false; delay = +sp.dataset.speed; $('speed').value = sp.dataset.speed; try { localStorage.setItem('woodland-speed', delay); } catch (_) { /* ignore */ } }
  else if (e.target.closest('button[data-skip]')) skipping = !skipping;
  drawMenuSpeed(); render();
});
$('speed').addEventListener('change', (e) => { delay = +e.target.value; try { localStorage.setItem('woodland-speed', delay); } catch (_) { /* ignore */ } });
$('btnLog').addEventListener('click', () => { $('logPanel').classList.toggle('hidden'); render(); });
$('opps').addEventListener('click', (e) => { const g = e.target.closest('[data-guide]'); if (g) { e.stopPropagation(); openGuide(g.dataset.guide); return; } const b = e.target.closest('.opp'); if (!b) return; popFor = popFor === b.dataset.f ? null : b.dataset.f; render(); });
$('oppPop').addEventListener('click', (e) => { if (e.target.closest('.pp-x')) { popFor = null; render(); } const b = e.target.closest('[data-follow]'); if (b) { setFollow(b.dataset.ff, b.dataset.follow); render(); } });
// Follow chips: Auto (the AI speed, or Fast for a smaller campaign faction), Watch, Fast, Instant.
function followChips(f) {
  const v = followOf(f); const auto = S && S.opts && S.opts.map === 'continent' && !MAJOR.includes(f) ? 'Fast, or the AI speed if quicker' : 'the AI speed';
  return `<span class="fchips">${[['', 'Auto', `Follows ${auto}.`], ['watch', 'Watch', 'Every move in full.'], ['fast', 'Fast', 'Quick moves, camera following.'], ['instant', 'Instant', 'No animation. Anything they do to you still plays out in full.']].map(([k, l, t]) => `<button class="spb ${v === k ? 'on' : ''}" data-ff="${f}" data-follow="${k}" data-tip="b" data-n="${l}" data-t="${t}">${l}</button>`).join('')}</span>`;
}
function drawMenuFollow() {
  const row = $('mFollowRow'); if (!row) return;
  const list = S && S.phase === 'play' ? S.players.filter((p) => !mine(p) && !(ONLINE && p.human)) : [];
  row.classList.toggle('hidden', !list.length);
  $('mFollow').innerHTML = list.map((p) => `<div class="mf"><span class="mf-n" title="${esc(FACTIONS[p.f].name)}">${sigil(p.f, FACTIONS[p.f].color, 20, THEME.id === 'witcher')}</span>${followChips(p.f)}</div>`).join('');
}
$('mFollow').addEventListener('click', (e) => { const b = e.target.closest('[data-follow]'); if (!b) return; setFollow(b.dataset.ff, b.dataset.follow); drawMenuFollow(); });
document.addEventListener('pointerdown', (e) => { if (popFor && !e.target.closest('#oppPop, .opp, .crest')) { popFor = null; render(); } });
function drawSound() { $('btnSound').innerHTML = ic(isMuted() ? 'mute' : 'sound', '#f3ead7', 16); $('btnAmb').innerHTML = ic('birdsong', ambienceOn() ? '#f3ead7' : '#6f7d70', 16); $('btnAmb').classList.toggle('off', !ambienceOn()); }
$('btnAmb').addEventListener('click', () => { setAmbience(!ambienceOn()); drawSound(); });
// The soundtrack (js/music.js): a toggle and the name of the track playing, in the menu.
function drawMusic(name = nowPlaying()) {
  $('btnMusic').innerHTML = ic('music', musicOn() ? '#f3ead7' : '#6f7d70', 16); $('btnMusic').classList.toggle('off', !musicOn());
  $('nowPlaying').innerHTML = musicOn() && name ? `${ic('music', '#cfc3a6', 12)} <span class="np-name">${esc(name)}</span><button class="ghost np" id="btnPlayPause" title="${isPaused() ? 'Play' : 'Pause'}">${ic(isPaused() ? 'play' : 'pause', '#f3ead7', 12)}</button><button class="ghost np" id="btnNextSong" title="Next track">${ic('next', '#f3ead7', 12)}</button>` : '<span class="muted">Music off</span>';
}
$('btnMusic').addEventListener('click', () => { setMusic(!musicOn()); drawMusic(); });
$('nowPlaying').addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('#btnPlayPause')) togglePause(); else if (e.target.closest('#btnNextSong')) nextSong(); drawMusic(); });
onMusicChange((n) => drawMusic(n));
initMusic(); drawMusic();
startAmbience();
$('btnSound').addEventListener('click', () => { setMuted(!isMuted()); drawSound(); play('click'); });
// Volume sliders: the music changes as you drag; the sound slider plays a click when you let go so you
// can hear the new level. Raising a slider turns that sound back on if it was switched off.
$('volMusic').value = Math.round(musicVolume() * 100); $('volSfx').value = Math.round(sfxVolume() * 100);
$('volMusic').addEventListener('input', (e) => { const v = e.target.value / 100; setMusicVolume(v); if (v > 0 && !musicOn()) { setMusic(true); drawMusic(); } });
$('volSfx').addEventListener('input', (e) => { const v = e.target.value / 100; setSfxVolume(v); if (v > 0 && isMuted()) { setMuted(false); drawSound(); } });
$('volSfx').addEventListener('change', () => play('click'));
$('volVoice').value = Math.round(voiceVolume() * 100);
$('volVoice').addEventListener('input', (e) => { setVoiceVolume(e.target.value / 100); if (e.target.value > 0 && isMuted()) { setMuted(false); drawSound(); } });
$('volVoice').addEventListener('change', () => { const me = S && S.players.find(mine); say(audioCtx(), me ? me.f : 'marquise', 'select', { rule: THEME.id === 'witcher' ? 'witcher' : 'root' }); });
drawSound();
$('btnRestart').addEventListener('click', () => {
  if (!pending || !turnSnap) return;
  if (ONLINE) { const rej = pending.reject; pending = null; rej(new UndoOnline(0, true)); return; }
  reseed = true;
  const rej = pending.reject; pending = null; rej(new Restart());
});
$('btnNew').addEventListener('click', () => { if (confirm('Abandon this game and start a new one?')) { try { localStorage.removeItem(SAVE); } catch (_) { /* ignore */ } location.reload(); } });

// Undo: every answer you give in a turn is recorded. Undo restarts the turn and replays your
// answers instantly up to the start of your last action (everything up to there repeats exactly,
// since the random seed is restored), then hands control back. At that point the seed is
// replaced with a fresh random one, so whatever you do next (a re-rolled attack, a draw) is a
// new roll. The new seed is recorded with the answers so a later undo still replays correctly.
let turnAnswers = []; let replaying = null; let reseed = false; let lastRpSave = -1;
// The whole game's record, for the replay on the victory screen: the game's options plus every answer
// you gave, turn by turn, once a turn is over (Undo and Restart only ever change the turn in hand).
// Kept in localStorage (woodland-record) so a resumed game still has it. REPLAY plays it back.
const RECORD = 'woodland-record';
let rec = null; let REPLAY = null; const FASTREPLAY = new URLSearchParams(location.search).has('fastreplay');
function newRecord() { rec = ONLINE ? null : { opts: JSON.parse(JSON.stringify(S.opts)), answers: [], done: false }; saveRecord(); }
// A watched (all-bot) game can be replayed from the victory screen too, but only your own games are kept for later.
function saveRecord() { try { if (rec && rec.opts.factions.some((x) => x.human)) localStorage.setItem(RECORD, JSON.stringify(rec)); } catch (_) { /* storage full: no replay */ } }
function commitAnswers() { if (rec && !REPLAY && !replaying && turnAnswers.length) { rec.answers.push(...turnAnswers); saveRecord(); } }
async function replayAnswer(s, prompt) {
  while (REPLAY.answers.length) {
    const a = REPLAY.answers.shift();
    if ('rng' in a) { s.rng = a.rng; continue; }
    if (!FASTREPLAY) { await drainCards(); render(); await sleep(650); } // a beat for each of your decisions
    if (prompt.options.some((o) => String(o.id) === String(a.id))) return a.id;
    console.warn('Replay: an answer no longer fits', a, prompt); break;
  }
  return prompt.options[0].id; // the record ran out or drifted: carry on as best it can
}
function startReplay(r) {
  REPLAY = { answers: r.answers.slice() }; rec = r; resetReport();
  $('endgame').classList.add('hidden'); $('setup').classList.add('hidden'); $('replayBar').classList.remove('hidden');
  gameMusic();
  const opts = JSON.parse(JSON.stringify(r.opts));
  useTheme(opts.ruleset || 'root', opts.map, opts.cmap || 1);
  S = createGame(opts); recap = null; lastVP = {}; turnAnswers = []; turnSnap = null;
  render(); camHome(0); fitWoods(); host(true);
}
$('btnReplayStop').addEventListener('click', () => location.reload());
$('btnReplayLast').addEventListener('click', () => { try { const r = JSON.parse(localStorage.getItem(RECORD)); if (r && r.done) startReplay(r); } catch (_) { /* ignore */ } });
// The match report: every move, every point won and lost, every loss, and each bot's weighing of its
// options (report.js). Kept for every game played or watched in this browser, not online games' others.
ctl.report = (s, k, d) => { if (s === S) reportRecord(s, k, d); };
const RU = { name: (f) => FACTIONS[f] ? FACTIONS[f].name : f, short: (f) => FACTIONS[f] ? FACTIONS[f].short : f, colour: (f) => FACTIONS[f] ? FACTIONS[f].color : '#999', place: (c) => cname(c), tx: (x) => tx(String(x)) };
let rpTab = 'points'; let rpF = 'all';
function openReport() {
  if (!S) return;
  const el = $('reportPanel'); el.innerHTML = reportHTML(S, RU, rpTab, rpF); el.classList.remove('hidden');
  el.querySelectorAll('[data-rpt]').forEach((b) => b.addEventListener('click', () => { rpTab = b.dataset.rpt; openReport(); }));
  el.querySelectorAll('[data-rpf]').forEach((b) => b.addEventListener('click', () => { rpF = b.dataset.rpf; openReport(); }));
  $('rpClose').addEventListener('click', () => el.classList.add('hidden'));
  $('rpDown').addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([reportText(S, RU)], { type: 'text/plain' }));
    a.download = `match-report-${S.opts.seed}.txt`; document.body.appendChild(a); a.click(); a.remove();
  });
}
$('btnReport').addEventListener('click', () => { menuOpen(false); openReport(); });
ctl.askHuman = (s, f, prompt) => (ONLINE ? askOnline(s, f, prompt) : askLocal(s, f, prompt));
async function askLocal(s, f, prompt) {
  if (REPLAY) return replayAnswer(s, prompt);
  while (replaying && replaying.length) {
    const a = replaying.shift(); turnAnswers.push(a);
    if (!replaying.length) replaying = null;
    if ('rng' in a) { s.rng = a.rng; continue; }
    return a.id;
  }
  replaying = null;
  if (reseed) { reseed = false; const r = (Math.random() * 2 ** 31) | 0; s.rng = r; turnAnswers.push({ rng: r }); }
  skipping = false;
  if (queuedTop !== null && isTop(prompt)) {
    const q = queuedTop; queuedTop = null;
    if (prompt.options.some((o) => String(o.id) === String(q))) {
      turnAnswers.push({ id: q, top: true });
      lastTop = { options: prompt.options, picked: q, turn: s.turn, phase: s.ts.phase };
      return q;
    }
  }
  queuedTop = null;
  await drainCards();
  duelOff(); // a decision of yours: the HUD comes back
  if (visit) await comeBack();
  await humanCam(prompt);
  return new Promise((resolve, reject) => {
    pending = { prompt, f, resolve: (id) => { turnAnswers.push({ id, top: !!prompt.top }); resolve(id); }, reject };
    render();
  });
}

// ---------------- Online turns ----------------
// Every human decision is move number ONLINE.seq. Ours: ask here, then post it. Someone else's: wait for it
// to arrive (live, or by polling). Each move carries a checksum of the board; a mismatch means this browser
// drifted, so it reloads and replays the whole log.
async function askOnline(s, f, prompt) {
  const O = ONLINE;
  // After an Undo or Restart: the kept answers of this turn play back without touching the log.
  while (replaying && replaying.length) {
    const a = replaying.shift(); O.turn.push(a);
    if (!replaying.length) replaying = null;
    if ('rng' in a) { s.rng = a.rng; continue; }
    return a.id;
  }
  replaying = null;
  if (O.pendingRng != null) { s.rng = O.pendingRng; O.turn.push({ rng: O.pendingRng }); O.pendingRng = null; } // the redo rolls fresh dice, the same in every browser
  const seq = O.seq; const hash = stateHash(s);
  let m = O.inbox.get(seq);
  if (!m && !MINE.has(f)) { O.waiting = f; O.waitType = prompt.type; render(); m = await waitForMove(seq); O.waiting = null; render(); }
  if (m) {
    O.inbox.delete(seq); O.seq++;
    if (m.answer && m.answer.undo !== undefined) { if (m.hash && m.hash !== hash) return outOfSync(`undo ${seq}`); return applyUndo(m.answer, m.faction); }
    const id = m.answer && m.answer.id;
    if ((m.hash && m.hash !== hash) || !prompt.options.some((o) => String(o.id) === String(id))) return outOfSync(`move ${seq}`);
    const opt = prompt.options.find((o) => String(o.id) === String(id));
    O.turn.push({ id: opt.id, top: !!prompt.top });
    return opt.id;
  }
  // Our decision. If it comes in someone else's turn (an ambush, a Reprisal card...), say so.
  if (document.hidden) document.title = `Your turn · ${THEME.title || 'Woodland'}`;
  const cur = s.players[s.cur];
  if (!quiet() && cur && !mine(cur) && O.lastAsk !== `${s.turn}:${prompt.type}`) { O.lastAsk = `${s.turn}:${prompt.type}`; play('yourTurn'); toast(txH(`${esc(FACTIONS[cur.f].short)}'s turn: you have a decision to make.`)); }
  let id;
  try { id = await askLocal(s, f, prompt); } catch (e) { if (e instanceof UndoOnline) return sendUndo(s, f, prompt, seq, hash, e); throw e; }
  O.turn.push({ id, top: !!prompt.top });
  O.seq++;
  const posted = await O.be.postMove(O.game.id, { seq, faction: f, answer: { id }, hash }).catch((e) => { toast(`Couldn't send your move: ${esc(e.message)}. Retrying…`, false); return null; });
  if (posted === false) return outOfSync('a move clash');
  if (posted === null) await retryPost(seq, f, id, hash);
  return id;
}
async function retryPost(seq, f, id, hash) {
  for (let i = 0; i < 20; i++) {
    await sleep(3000);
    try { const ok = await ONLINE.be.postMove(ONLINE.game.id, { seq, faction: f, answer: { id }, hash }); if (ok === false) return outOfSync('a move clash'); toast('Move sent.'); return; } catch (_) { /* keep trying */ }
  }
  outOfSync('lost connection');
}
// Online Undo and Restart turn: a move of their own in the log ({ undo: answers kept, restart, rng }), so every
// browser rewinds to its snapshot of the turn's start, plays the kept answers back and reseeds at the same point.
class UndoOnline { constructor(keep, restart) { this.keep = keep; this.restart = restart; } }
function onlineUndoPoint() { const t = ONLINE ? ONLINE.turn || [] : []; for (let i = t.length - 1; i >= 0; i--) if (t[i].top) return i; return -1; }
async function sendUndo(s, f, prompt, seq, hash, e) {
  const answer = { undo: e.keep, restart: !!e.restart, rng: (Math.random() * 2 ** 31) | 0 };
  const posted = await ONLINE.be.postMove(ONLINE.game.id, { seq, faction: f, answer, hash }).catch(() => null);
  if (posted === false) return outOfSync('a move clash');
  if (posted === null) { toast("Couldn't reach the server, so nothing was undone.", false); return askOnline(s, f, prompt); }
  ONLINE.seq++;
  return applyUndo(answer, f);
}
function applyUndo(a, f) {
  const O = ONLINE;
  undoTo = a.restart ? null : (O.turn || []).slice(0, a.undo);
  O.pendingRng = a.rng;
  if (!quiet() && !MINE.has(f)) toast(txH(`${esc(FACTIONS[f].short)} ${a.restart ? 'restarted their turn' : 'undid their last action'}.`));
  throw new Restart();
}
function waitForMove(seq) {
  return new Promise((res) => {
    const O = ONLINE; O.wake = () => { const m = O.inbox.get(seq); if (m) { O.wake = null; res(m); } };
    O.wake();
  });
}
function takeMove(row) {
  const O = ONLINE; if (!O || row.seq < O.seq || O.inbox.has(row.seq)) return;
  O.inbox.set(row.seq, row);
  if (O.wake) O.wake();
}
async function pollMoves() { const O = ONLINE; if (!O) return; try { for (const m of await O.be.moves(O.game.id, O.seq)) takeMove(m); } catch (_) { /* offline for now */ } }
function outOfSync(why) {
  console.warn('Out of sync:', why);
  toast('Catching up with the other players…', false);
  setTimeout(() => location.reload(), 900);
  return new Promise(() => {}); // the reload takes over
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { document.title = THEME.title || 'Woodland'; pollMoves(); } });
function undoPoint() {
  for (let i = turnAnswers.length - 1; i >= 0; i--) if (turnAnswers[i].top) return i;
  return -1;
}
let undoTo = null;
$('btnUndo').addEventListener('click', () => {
  if (!pending || !turnSnap) return;
  if (ONLINE) { const k = onlineUndoPoint(); if (k < 0) return; const rej = pending.reject; pending = null; rej(new UndoOnline(k, false)); return; }
  const cut = undoPoint();
  if (cut < 0) return;
  undoTo = turnAnswers.slice(0, cut);
  reseed = true;
  const rej = pending.reject; pending = null; rej(new Restart());
});
ctl.onStep = async (s) => {
  await drainCards();
  if (quiet()) return;
  const p = s.players[s.cur];
  if (REPLAY) { if (!FASTREPLAY) { render(); await sleep(Math.max(delay, 450)); } return; }
  if (p && mine(p)) { render(); return; }
  if (skipping) { if (Math.random() < 0.1) render(); return; } // Skip to my turn: no pauses, few redraws
  const d = delayFor(p);
  if (d > 0) { render(); await sleep(d); }
};

// ---------------- Setup screen ----------------
// The factions on offer: all eight in a campaign (every one always plays), the first four elsewhere.
const ROSTER = () => (pick.rules === 'campaign' ? ORDER : BASE);
let savedRules = 'root';
try { const q = new URLSearchParams(location.search); savedRules = q.has('campaign') ? 'campaign' : q.has('witcher') ? 'witcher' : (localStorage.getItem('woodland-ruleset') || 'root'); } catch (_) { /* ignore */ }
// The setup's "Game" choice: Root, the Witcher on the Northern Realms map, or the Witcher campaign on the Continent.
const RULE = (r) => (r === 'campaign' ? ['witcher', 'continent'] : [r, 'realms']);
// The options a new game takes from the current theme (and the length picked).
// New Northern Realms games get the Coup cap and Imperial forts (realmsRules); the Witcher rule and the treasury wait for Matthew.
const gameOpts = () => ({ ruleset: THEME.id, noFavors: true, ...(THEME.id === 'witcher' ? { exportsVP: 1 } : {}), ...(THEME.id === 'witcher' ? { lairs: true, palaceFixed: true, commissions: true } : {}), ...(THEME.id === 'witcher' && THEME.map !== 'continent' ? { realmsRules: true, witcherNoLoss: false, ...(pick.treas ? { treasury: true } : {}) } : {}), ...(THEME.map === 'continent' ? { map: 'continent', winVP: RULES.winVP, mahakamLean: true, mahakamHold: true, minorTrim: true, minorArmy: true, redHunt: true, goals: true, alliances: true, chronicle: true, cmap: 2, deckCopies: 2, itemK: 2, contractOnly: true, monsterChance: 0.18, ruinSpawn: 0.18, coupCap: false, contractFee: 0, nilFriends: true, nilBuild: true, nilTotal: true, nilCap: 3, elfRise: true, witcherFocus: true, templeToken: true, churchSmall: true, ashCap: true, trio: true, witcherStart: pick.wstart || 'kaer', scoiaHome: scoiaHomeId(), ...(pick.quests ? { quests: true } : {}) } : THEME.id === 'witcher' ? lengthOpts(pick.len) : {}) });
const pick = { me: 'marquise', opp: new Set(['eyrie', 'alliance', 'vagabond']), char: 'thief', rules: savedRules };
// Game length (Witcher ruleset): the VP needed to win, and the small rule changes that keep each length even.
// Short games make Nilfgaard's buildings a little dearer (they won 45% of short bot games); see CLAUDE.md.
function lengthOpts(len) { return { winVP: len, ...(len <= 40 ? { nilCost: [0, 1, 2, 3, 4, 4, 5, 5] } : {}) }; }
// Game length (Witcher ruleset): the VP needed to win.
const LENGTHS = [[40, 'Short', '40 VP'], [60, 'Moderate', '60 VP'], [80, 'Long', '80 VP']];
try { pick.len = +localStorage.getItem('woodland-length') || 40; } catch (_) { pick.len = 40; }
// Where the Scoia'tael rise in the campaign: Dol Blathanna, Brokilon or either at random (opts.scoiaHome, a settlement id).
const SCOIA_HOMES = [['Vergen', 'Vergen', 'the free town, with the dwarves'], ['Dol Blathanna', 'Dol Blathanna', 'the Valley of Flowers, east'], ['Brokilon', 'Brokilon', 'the dryad forest, south west'], ['random', 'Random', 'any of the three']];
try { pick.home = localStorage.getItem('woodland-scoiahome') || 'Dol Blathanna'; } catch (_) { pick.home = 'Dol Blathanna'; }
// Where Geralt and Vesemir set out in a campaign (Ciri comes later, out of the first rift).
const WITCHER_STARTS = [['kaer', 'Kaer Morhen', 'the witchers\' keep'], ['orchard', 'White Orchard', 'the wilds by Vizima']];
try { pick.wstart = localStorage.getItem('woodland-witcherstart') || 'kaer'; } catch (_) { pick.wstart = 'kaer'; }
function scoiaHomeId() {
  const h0 = (THEME.start && THEME.start.scoiatael) || []; if (!h0.length) return undefined;
  const v = THEME.names ? THEME.names.indexOf('Vergen') : -1; const homes = v >= 0 && !h0.includes(v) ? [...h0, v] : h0; // Vergen joined with the rising (new campaigns)
  const named = homes.find((c) => CLEARINGS[c] && THEME.names && THEME.names[c] === pick.home);
  return named ?? homes[Math.floor(Math.random() * homes.length)];
}
try { pick.treas = localStorage.getItem('woodland-treasury') === '1'; } catch (_) { pick.treas = false; }
try { pick.quests = localStorage.getItem('woodland-quests') === '1'; } catch (_) { pick.quests = false; }
if (!LENGTHS.some(([v]) => v === pick.len)) pick.len = 40;
// A campaign can leave factions out (Matthew, 18 Dec 2026): Nilfgaard and Redania always fight, the rest are
// optional (pick.campOff, saved as woodland-campoff). The engine, intro and outro cope with any line-up.
const CAMP_CORE = ['marquise', 'eyrie'];
try { pick.campOff = new Set(JSON.parse(localStorage.getItem('woodland-campoff') || '[]').filter((f) => ORDER.includes(f) && !CAMP_CORE.includes(f))); } catch (_) { pick.campOff = new Set(); }
function saveCampOff() { try { localStorage.setItem('woodland-campoff', JSON.stringify([...pick.campOff])); } catch (_) { /* private mode */ } }
function drawSetup() {
  $('pickRules').innerHTML = Object.entries(RULESETS).map(([k, n]) => `<button data-r="${k}" class="${pick.rules === k ? 'on' : ''}">${n}</button>`).join('');
  $('vbRow').querySelector('h3').textContent = pick.rules !== 'root' ? 'Which witcher' : 'Vagabond character';
  $('setupSub').textContent = pick.rules === 'campaign' ? "The whole Continent: 44 regions from Kovir to Cintra, played to 100 VP." : pick.rules === 'witcher' ? "Root's rules in the war-torn North: Nilfgaard, Redania, the Scoia'tael and the Witcher." : 'The base game of Root, without the waiting.';
  if (pick.rules === 'campaign') {
    if (pick.me !== 'spectate' && !ORDER.includes(pick.me)) pick.me = 'marquise';
    if (pick.campOff.delete(pick.me)) saveCampOff(); // the faction you play is always in
    pick.opp = new Set(ORDER.filter((f) => f !== pick.me && !pick.campOff.has(f)));
  }
  else { if (pick.me !== 'spectate' && !BASE.includes(pick.me)) pick.me = 'marquise'; for (const f of [...pick.opp]) if (!BASE.includes(f)) pick.opp.delete(f); if (!pick.opp.size) BASE.filter((f) => f !== pick.me).slice(0, 3).forEach((f) => pick.opp.add(f)); }
  $('pickFaction').innerHTML = ROSTER().map((f) => `<button data-f="${f}" class="${pick.me === f ? 'on' : ''}">${FACTIONS[f].name}</button>`).join('')
    + `<button data-f="spectate" class="spec ${pick.me === 'spectate' ? 'on' : ''}" title="Watch the bots play each other">Spectate</button>`;
  const camp = pick.rules === 'campaign';
  $('oppHead').innerHTML = (pick.me === 'spectate' ? 'Factions (all AI)' : 'Opponents (AI)') + (camp ? ' <small class="muted">tap to leave a faction out of this war</small>' : '');
  $('pickOpp').innerHTML = ROSTER().filter((f) => f !== pick.me).map((f) => `<button data-f="${f}" class="${pick.opp.has(f) ? 'on' : ''}" ${camp && CAMP_CORE.includes(f) ? 'disabled title="Nilfgaard and Redania always fight in a campaign"' : ''}>${FACTIONS[f].name}</button>`).join('');
  $('pickChar').innerHTML = Object.entries(VAGABOND.characters).map(([k, c]) => `<button data-c="${k}" class="${pick.char === k ? 'on' : ''}" title="${esc(c.special)}">${c.name}</button>`).join('');
  $('pickLen').innerHTML = LENGTHS.map(([v, n, d]) => `<button data-v="${v}" class="${pick.len === v ? 'on' : ''}">${n} <small>${d}</small></button>`).join('');
  $('lenRow').classList.toggle('hidden', pick.rules !== 'witcher'); // the campaign is always 100 VP
  // The treasury on the Northern Realms is a choice (the campaign always has it): off by default.
  $('pickTreas').innerHTML = [[false, 'Off', 'as Root'], [true, 'On', 'coin, forts, upgrades']].map(([v, n, d]) => `<button data-v="${v ? 1 : 0}" class="${pick.treas === v ? 'on' : ''}" title="${v ? 'Each faction earns coin every Dawn to reinforce, build forts and buy three faction upgrades. Untested on this map: it may tip the balance.' : 'No treasury.'}">${n} <small>${d}</small></button>`).join('');
  $('treasRow').classList.toggle('hidden', pick.rules !== 'witcher');
  $('pickHome').innerHTML = SCOIA_HOMES.map(([v, n, d]) => `<button data-v="${esc(v)}" class="${pick.home === v ? 'on' : ''}">${esc(n)} <small>${esc(d)}</small></button>`).join('');
  const inWar = (f) => pick.me === f || pick.opp.has(f);
  $('homeRow').classList.toggle('hidden', pick.rules !== 'campaign' || !inWar('alliance'));
  $('pickWStart').innerHTML = WITCHER_STARTS.map(([v, n, d]) => `<button data-v="${v}" class="${pick.wstart === v ? 'on' : ''}">${n} <small>${esc(d)}</small></button>`).join('');
  $('wstartRow').classList.toggle('hidden', pick.rules !== 'campaign' || !inWar('vagabond'));
  $('pickQuests').innerHTML = [[false, 'Prestige', 'first to 100 VP'], [true, 'Quests', 'lore goals, 20 rounds (new)']].map(([v, n, d]) => `<button data-v="${v ? 1 : 0}" class="${pick.quests === v ? 'on' : ''}">${n} <small>${esc(d)}</small></button>`).join('');
  $('questRow').classList.toggle('hidden', pick.rules !== 'campaign');
  const vbIn = pick.me === 'vagabond' || pick.opp.has('vagabond');
  $('vbRow').classList.toggle('hidden', !vbIn || pick.rules === 'campaign'); // the campaign has all three witchers
  $('btnStart').disabled = pick.opp.size < (pick.me === 'spectate' ? 2 : 1);
  $('btnStart').textContent = pick.me === 'spectate' ? 'Start watching' : 'Start game';
}
$('pickFaction').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const wasSpec = pick.me === 'spectate'; pick.me = b.dataset.f;
  if (pick.me === 'spectate') { pick.opp = new Set(ROSTER()); drawSetup(); return; }
  if (wasSpec) pick.opp = new Set(ROSTER().filter((f) => f !== pick.me).slice(0, 3));
  pick.opp.delete(pick.me); if (!pick.opp.size) ROSTER().filter((f) => f !== pick.me).slice(0, 3).forEach((f) => pick.opp.add(f)); drawSetup(); });
$('pickOpp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (pick.rules === 'campaign') { const f = b.dataset.f; if (CAMP_CORE.includes(f)) return; if (pick.campOff.has(f)) pick.campOff.delete(f); else pick.campOff.add(f); saveCampOff(); drawSetup(); return; } const f = b.dataset.f; if (pick.opp.has(f)) pick.opp.delete(f); else pick.opp.add(f); drawSetup(); });
$('pickRules').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  pick.rules = b.dataset.r;
  try { localStorage.setItem('woodland-ruleset', pick.rules); } catch (_) { /* ignore */ }
  useTheme(...RULE(pick.rules)); drawSetup();
});
$('pickTreas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.treas = b.dataset.v === '1'; try { localStorage.setItem('woodland-treasury', b.dataset.v); } catch (_) { /* ignore */ } drawSetup(); });
$('pickQuests').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.quests = b.dataset.v === '1'; try { localStorage.setItem('woodland-quests', b.dataset.v); } catch (_) { /* ignore */ } drawSetup(); });
$('pickWStart').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.wstart = b.dataset.v; try { localStorage.setItem('woodland-witcherstart', pick.wstart); } catch (_) { /* ignore */ } drawSetup(); });
$('pickHome').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.home = b.dataset.v; try { localStorage.setItem('woodland-scoiahome', pick.home); } catch (_) { /* ignore */ } drawSetup(); });
$('pickLen').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.len = +b.dataset.v; try { localStorage.setItem('woodland-length', pick.len); } catch (_) { /* ignore */ } drawSetup(); });
$('pickChar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.char = b.dataset.c; drawSetup(); });

// ---------- The campaign's prologue (js/prologue.js) ----------
// Plays on the first campaign (woodland-prologue unset), then whenever the menu has it on; Full or Short.
const proGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } };
const proSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* ignore */ } };
function drawMenuPro() {
  const row = $('mProRow'); if (!row) return;
  row.classList.toggle('hidden', !CONT());
  const on = proGet('woodland-prologue', 'first') !== 'off'; const len = proGet('woodland-prologue-len', 'full');
  $('mPro').innerHTML = `<button class="spb ${on ? 'on' : ''}" data-pro="on">On</button><button class="spb ${on ? '' : 'on'}" data-pro="off">Off</button>`
    + (on ? `<button class="spb ${len === 'full' ? 'on' : ''}" data-plen="full" data-tip="b" data-n="Full intro" data-t="All eight factions and the Wild Hunt, about two minutes.">Full</button><button class="spb ${len === 'short' ? 'on' : ''}" data-plen="short" data-tip="b" data-n="Short intro" data-t="Nilfgaard, Redania, the Scoia'tael and the Witcher, about a minute.">Short</button>` : '');
}
// Offline play (js/offline.js, sw.js): one line in the menu, and a toast the first time it's all saved.
function drawMenuOff() { const el = $('mOff'); if (el) el.innerHTML = `<span class="moff ${offlineState().state}">${offlineText()}</span>`; }
onOffline((st) => {
  drawMenuOff();
  if (st.state === 'ready' && st.total && !localStorage.getItem('woodland-offline-told')) { try { localStorage.setItem('woodland-offline-told', '1'); } catch (_) { /* private mode */ } toast('Saved for offline play: the game now works with no connection.'); }
});
startOffline();
function drawMenuNar() {
  const row = $('mNarRow'); if (!row) return;
  row.classList.toggle('hidden', !CONT());
  const on = proGet('woodland-narrator', 'on') !== 'off';
  $('mNar').innerHTML = `<button class="spb ${on ? 'on' : ''}" data-nar="on">On</button><button class="spb ${on ? '' : 'on'}" data-nar="off">Off</button>`;
}
$('mNar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !b.dataset.nar) return; proSet('woodland-narrator', b.dataset.nar); drawMenuNar(); });
$('mPro').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pro) proSet('woodland-prologue', b.dataset.pro);
  if (b.dataset.plen) proSet('woodland-prologue-len', b.dataset.plen);
  drawMenuPro();
});
const PRO_FOCUS = 0.36; // where the intro and outro put what they're showing: 36% of the way down the screen
async function proFrame(at, zMax, ms) {
  if (at && at.length && proFollow) await proFollow; // a scene's animation is still playing (Foltest's death, Ciri's boat): the camera waits for it to finish
  if (!at || !at.length) proRun++; // the whole map (the opening and closing shots, or a skip): anything still playing stops
  const vig = $('plVig'); if (vig) { vig.classList.toggle('none', !at || !at.length); vig.classList.toggle('wide', !!at && at.length > 1); }
  if (!at || !at.length) cam = { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
  else {
    // `at` holds settlement ids, or { x, y } map points (a wild, say)
    const pt = (c) => (typeof c === 'number' ? CLEARINGS[c] : c);
    const pad = at.length > 1 ? 480 : 300; const xs = at.map((c) => pt(c).x); const ys = at.map((c) => pt(c).y);
    const x1 = Math.min(...xs) - pad; const x2 = Math.max(...xs) + pad; const y1 = Math.min(...ys) - pad; const y2 = Math.max(...ys) + pad;
    const { ch, sc, vw } = mapBox();
    // The focus sits in the upper middle (PRO_FOCUS of the way down), clear of the caption at the bottom,
    // so it is framed into the top part of the screen only.
    let z = Math.max(1, Math.min(zMax, vw / ((x2 - x1) * sc), (ch * 0.62) / ((y2 - y1) * sc)));
    if (at.length === 1) z = Math.min(MAX_ZOOM(), z * 1.15); // one place: 15% closer, so it's clear what to look at
    cam = { z, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 + ((0.5 - PRO_FOCUS) * ch) / (z * sc) };
  }
  camAuto = true; camApply(ms); if (ms) await sleep(ms);
}
// Is the intro still playing? (Escape or Skip ends it: any animation still running then stops quietly.)
const proLive = () => { const id = proRun; return () => proRun === id && document.body.classList.contains('prologue'); };
let proRun = 0; let proFollow = null; let proFx = [];
// The way by sea from Spikeroog to Novigrad: out past the Skellige isles, up the coast clear of Cidaris and
// into the Pontar's mouth (map points, checked against the world map's sea).
const CIRI_SEA = [[560, 5520], [760, 5280], [1000, 5240], [1240, 5120], [1480, 4880], [1720, 4640], [1960, 4400], [2200, 4160], [2440, 3920], [2640, 3720]];
async function ciriSails(c, n, live) {
  const pts = [[c.x + 60, c.y - 30], ...CIRI_SEA, [n.x - 40, n.y + 60]];
  const { sc, ch } = mapBox(); const z = Math.min(MAX_ZOOM(), 2.6);
  let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const ms = Math.max(5200, Math.min(8000, d * 1.6));
  // follow the boat: the camera eases in behind it, then keeps it in the upper middle like every intro shot
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = (t) => { const dd = t * cum[cum.length - 1]; let i = 1; while (i < cum.length - 1 && cum[i] < dd) i++; const u = (dd - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]; };
  const z0 = cam.z; const t0 = performance.now(); const dur = ms * 1.3 / (animScale() >= 1.5 ? 1.15 : 1); // as long as sailSquad takes
  let on = true;
  const follow = (now) => {
    if (!on || !live()) return;
    const t = Math.min(1, (now - t0) / dur); const [x, y] = at(t); const zz = z0 + (z - z0) * Math.min(1, t * 4);
    cam = { z: zz, cx: x, cy: y + ((0.5 - PRO_FOCUS) * ch) / (zz * sc) }; camAuto = true; camApply(0);
    if (t < 1) requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
  await sailSquad('vagabond', 1, pts, ms); on = false;
}
// King Foltest's death, in the intro (Vizima's scene): the King of Temeria stands in his capital, a hulking
// witcher in Nilfgaard's pay walks in and cuts him down, the blood flies, the witcher walks off, and only
// then does the Emperor march in from off screen to take his seat. The fallen king and the blood stay
// until the intro ends (proFx).
let GORM = null;
async function foltestFalls(view) {
  const live = proLive();
  const vz = THEME.names ? THEME.names.indexOf('Vizima') : -1; const c = CLEARINGS[vz]; if (!c) return;
  if (!GORM) { try { GORM = await import('../witcher/sprites/voxel-witcher-gorm.js'); await GORM.ready; } catch (e) { GORM = null; } }
  await loadCourt();
  if (!live() || !GORM || !courtHas('ruler-temeria')) { if (proHide) { proHide.emperor = false; proHide.nil = false; render(); } return; }
  const core = coreOf(vz); const k = figK() * 1.3; const winter = view.season === 'winter';
  // the snowy twins only stand idle: everything else is played on the plain figures
  const kingIdle0 = winter && courtHas('ruler-temeria-snow') ? 'ruler-temeria-snow' : 'ruler-temeria'; const kingId = 'ruler-temeria'; const empId = 'ruler-nilfgaard';
  const seat = [c.x - core * 0.5, c.y - core * 0.12]; const kx = c.x + core * 8 * 0.95; const ky = c.y + core * 8 * 0.3; // the king out in front of the town, clear of the palace and the soldiers
  const { sc } = mapBox(); const half = window.innerWidth / (cam.z * sc) / 2; // the edges of the screen, in map units
  // one figure: a frame href from a module, stood on its feet at (x, y), mirrored, tipped over by rot degrees
  const fig = (href, d, x, y, flip, rot = 0, kk = k) => {
    const fx = (d.ox + d.bodyW / 2) * d.px; const fy = (d.oy + d.bodyH) * d.px;
    return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${flip ? -kk : kk},${kk})"><image class="px" href="${href}" x="${-fx}" y="${-fy}" width="${d.w}" height="${d.h}"/></g>`;
  };
  const kd = courtDims(kingId); const MONK = 'witcher-brute-monk'; const RIDE = 'witcher-brute-mounted'; const gd = GORM.dims(MONK); const ed0 = courtDims(empId);
  const gk = figK() * 1.15; // Gorm drawn like a soldier a little bigger: he is already a head taller than anyone
  const king = fxEl(fig(courtFrame(kingIdle0, 'idle', 0), kd, kx, ky, false)); proFx.push(king);
  const kingIdle = { on: true }; { const loop = (now) => { if (!kingIdle.on || !live()) return; const n = courtLen(kingId, 'idle') || 1; king.innerHTML = fig(courtFrame(kingIdle0, 'idle', Math.floor(now / 160) % n), kd, kx, ky, false); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  await sleep(500); if (!live()) return;
  // the witcher walks in from the east edge of the shot, facing west, hooded in a monk's habit
  const g = fxEl(''); proFx.push(g);
  const gx0 = cam.cx + half + 120; const gx1 = kx + 190; const gy = ky + 8;
  const wdir = GORM.directionFor(-1, 0, true); const wl = GORM.animLen(MONK, 'walk') || 8;
  await tween(Math.max(1400, Math.min(2600, (gx0 - gx1) * 1.6)), (t, now) => { g.innerHTML = fig(GORM.dirHref(MONK, 'walk', wdir, Math.floor(now / 110) % wl), gd, gx0 + (gx1 - gx0) * t, gy, false, 0, gk); });
  if (!live()) return;
  // the stroke: the blow lands on the fifth frame
  const al = GORM.animLen(MONK, 'attack') || 8; let hit = false; const blood = fxEl(''); proFx.splice(0, 0, blood); $('fxl').insertBefore(blood, $('fxl').firstChild);
  const px = Math.max(4, Math.round(7 * figK()));
  play('hit');
  await tween(al * 95, (t) => {
    const i = Math.min(al - 1, Math.floor(t * al)); g.innerHTML = fig(GORM.dirHref(MONK, 'attack', wdir, i), gd, gx1, gy, false, 0, gk);
    if (!hit && i >= 4) { hit = true; kingIdle.on = false; floatWord(kx, ky - 260, 'Slain', '#e05a4e'); g.parentNode.appendChild(g);
      blood.innerHTML = rectsImg([...splash(kx + 30, ky - 80, 7101, px, 220, 90, 0.8), ...splash(kx - 60, ky - 20, 7102, px, 300, 70, 0.6)], 'foltest-spray'); }
  });
  if (!live()) return;
  // the king staggers, sinks to his knees and goes over backwards, away from the blow
  const hl = courtLen(kingId, 'hurt') || 1; const nl = courtLen(kingId, 'kneel') || 1;
  await tween(hl * 110, (t) => { king.innerHTML = fig(courtFrame(kingId, 'hurt', Math.min(hl - 1, Math.floor(t * hl))), kd, kx, ky, false); });
  await tween(nl * 110, (t) => { king.innerHTML = fig(courtFrame(kingId, 'kneel', Math.min(nl - 1, Math.floor(t * nl))), kd, kx, ky, false); });
  const lastKneel = courtFrame(kingId, 'kneel', nl - 1);
  await tween(450, (t) => { const e = t * t; king.innerHTML = fig(lastKneel, kd, kx - 30 * e, ky + 10 * e, false, -88 * e); });
  if (!live()) return;
  // and the ketchup goes everywhere, as it does: a dark pool under him, drops flung wide, spatter over him
  blood.innerHTML = rectsImg([...pool(kx - 60, ky + 14, 230, 70, px, 7103), ...splash(kx - 60, ky, 7104, px, 380, 140, 0.55), ...splash(kx + 40, ky - 60, 7101, px, 220, 90, 0.8), ...splash(kx + 180, ky + 20, 7105, px, 160, 50, 0.5)], 'foltest-pool');
  const spat = fxEl(rectsImg(spatter(kx - 90, ky - 20, 200, 60, 7106, px, 55), 'foltest-spat')); proFx.push(spat);
  await sleep(700); if (!live()) return;
  // he throws off the habit in a puff of dust, a witcher again in his own gear, and gallops off east
  const puff = fxEl(''); proFx.push(puff); const ix = GORM.animLen('witcher-brute', 'idle') || 8;
  await tween(700, (t, now) => {
    const r = 60 + t * 150; const o = (1 - t) * 0.75; let h = '';
    for (let j = 0; j < 9; j++) { const a = j * 0.7 + t * 1.5; const rr = r * (0.55 + 0.45 * hashF(7200, j)); const sz = Math.round((44 - t * 18) / px) * px || px; h += `<rect x="${Math.round(gx1 + Math.cos(a) * rr * 1.2 - sz / 2)}" y="${Math.round(gy - 130 + Math.sin(a) * rr * 0.7 - sz / 2)}" width="${sz}" height="${sz}" fill="${j % 3 ? '#b9ad96' : '#8f8370'}" opacity="${o.toFixed(2)}"/>`; }
    puff.innerHTML = h;
    g.innerHTML = t < 0.35 ? fig(GORM.dirHref(MONK, 'idle', wdir, 0), gd, gx1, gy, false, 0, gk) : fig(GORM.dirHref('witcher-brute', 'idle', wdir, Math.floor(now / 160) % ix), GORM.dims('witcher-brute'), gx1, gy, false, 0, gk);
  });
  puff.innerHTML = ''; await sleep(350); if (!live()) return;
  const edir = GORM.directionFor(1, 0, true); const rd = GORM.dims(RIDE); const rl = GORM.animLen(RIDE, 'walk') || 8;
  await tween(1300, (t, now) => { g.innerHTML = fig(GORM.dirHref(RIDE, 'walk', edir, Math.floor(now / 70) % rl), rd, gx1 + (gx0 + 260 - gx1) * t * t, gy, false, 0, gk); });
  g.innerHTML = '';
  if (!live()) return;
  // only now does the Emperor march in from the west edge of the shot, his soldiers with him, and take
  // Foltest's seat; then the Empire's army stands on the board
  await sleep(400); if (!live()) return;
  const em = fxEl(''); proFx.push(em);
  const ex0 = cam.cx - half - 160; const edirE = GORM.directionFor(1, 0, true); const ewl = courtLen(empId, 'walk') || 8;
  const walkF = (i) => courtFrame(empId, 'walk', i, edirE) || courtFrame(empId, 'walk', i);
  const nHere = (view.board[vz] && view.board[vz].w.marquise) || 4;
  const ms = walkTime(seat[0] - ex0, 4200); // a steady march, not a dash
  const troops = walkSquad('marquise', nHere, [ex0 - 140, seat[1] + 110], [c.x + 40, seat[1] + 120], ms, null, false, 0);
  await tween(ms, (t, now) => { em.innerHTML = fig(walkF(Math.floor(now / 120) % ewl), ed0, ex0 + (seat[0] - ex0) * t, seat[1], false); });
  await troops;
  if (!live()) return;
  floatWord(seat[0], seat[1] - 300, 'The Emperor', '#e8c35a');
  em.remove(); proFx = proFx.filter((x) => x !== em);
  if (proHide) { proHide.emperor = false; proHide.nil = false; render(); }
  await sleep(1500); // a moment to take in the Emperor on his new throne before the camera moves on
}
// The Wild Hunt's arrival in the prologue: the Portal opens on Spikeroog and Ciri sails for Novigrad,
// then Eredin and his riders follow her out. Until their scene they are kept off the preview board.
let proHide = null;
async function proAct(act, view) {
  const spk = THEME.start && THEME.start.huntHome; const nov = THEME.start && THEME.start.novigrad;
  if (spk === undefined) return;
  const c = CLEARINGS[spk];
  if (act === 'portal') { // the Portal opens, Ciri runs out of it, and it closes behind her
    await sleep(700);
    const p0 = [c.x + 150, c.y + 20]; const g = portalFx(p0[0], p0[1]); await g.open(1100);
    floatWord(c.x, c.y - 160, 'A Portal opens', '#bfe4ff');
    await walkSquad('vagabond', 1, p0, [c.x + 150, c.y + 170], 900, null, false, 2);
    await g.close(800);
    // She looks about her on the island for a couple of seconds, then takes a boat for Novigrad, and the
    // camera follows the boat all the way (the next scene waits for it to land: proFollow).
    const k = proLive(); if (!k()) return;
    await walkSquad('vagabond', 1, [c.x + 150, c.y + 170], [c.x + 60, c.y - 30], 2600, [[c.x + 150, c.y + 170], [c.x + 20, c.y + 230], [c.x - 90, c.y + 150], [c.x - 10, c.y + 60], [c.x + 60, c.y - 30]], false, 2); // down to the shore
    if (!k() || nov === undefined) return;
    proFollow = ciriSails(c, CLEARINGS[nov], k).finally(() => { proFollow = null; });
  } else if (act === 'ciri') { if (proHide) { proHide.ciri = false; PREV3 = null; render(); } }
  else if (act === 'foltest') { proFollow = foltestFalls(view).catch(() => {}).finally(() => { proFollow = null; }); } // the camera stays on Vizima until it has all played out
  else if (act === 'hunt') {
    await sleep(700); play('drum');
    const h = view.players.find((p) => p.f === 'wildhunt');
    if (h && h.wh) { // Naglfar comes through its own Portal, then the Hunt is ashore
      const [x, y] = naglfarXY(h.wh.nag); NAG_HIDE = true; render();
      await proFrame([spk, { x, y }], 3.4, 900); // take in the ship's mooring as well as the island
      await nagPlay('arrive', x, y, 2000); floatWord(x, y - 240, 'Naglfar', '#bfe4ff');
    }
    floatWord(c.x, c.y - 160, 'The Wild Hunt', '#bfe4ff');
    if (proHide) { proHide.hunt = false; PREV3 = null; render(); }
  }
}
async function maybePrologue() {
  if (!CONT() || ONLINE || REPLAY) return;
  const mode = proGet('woodland-prologue', 'first'); if (mode === 'off') return;
  if (mode === 'first') proSet('woodland-prologue', 'off'); // the first campaign only, unless switched back on in the menu
  // Setup can ask you to place pieces, so the tour shows a preview of the whole opening board: a copy of the
  // game dealt out with bots making every choice, silently (no animations, card shows or report). The real
  // setup then runs as usual once the tale is told.
  const real = S; const view = JSON.parse(JSON.stringify(S)); view.players.forEach((p) => { p.human = false; });
  const hooks = { fx: ctl.fx, note: ctl.note }; ctl.fx = null; ctl.note = null;
  try { await runSetup(view); } catch (e) { console.error(e); } finally { ctl.fx = hooks.fx; ctl.note = hooks.note; }
  view.season = 'winter'; // the pieces wear snow while the map does
  PREV3 = null; S = view; render();
  const scenes = prologueScenes(view, proGet('woodland-prologue-len', 'full') !== 'short');
  // The tale opens in winter and thaws to spring by its end (round 1 is spring): the winter map is painted
  // behind the title card, then spring is held underneath and shows through scene by scene.
  seasonTurning = true; let thawing = false;
  const ready = async () => {
    let t0 = Date.now(); while (document.body.classList.contains('mapwait') && Date.now() - t0 < 16000) await sleep(150);
    if (WORLD && WORLD.artSeason) { WORLD.setSeason('winter'); t0 = Date.now(); while (WORLD && WORLD.artSeason() !== 'winter' && Date.now() - t0 < 16000) await sleep(150); }
  };
  const hasHunt = view.players.some((p) => p.f === 'wildhunt');
  proHide = { emperor: true, nil: true, ...(hasHunt ? { hunt: true, ciri: true } : {}) }; proRun++; render();
  const onScene = (i, n, sc) => {
    if (!WORLD || !WORLD.seasonHold) return;
    if (!thawing) { thawing = true; WORLD.seasonHold('spring'); }
    const t = n > 1 ? i / (n - 1) : 1;
    WORLD.seasonMix(t, 0.03); // slow: each step thaws over a few seconds
    if (t >= 0.5 && view.season === 'winter') setTimeout(() => { if (S === view) { view.season = 'spring'; PREV3 = null; render(); } }, 3500); // the snow leaves the roofs about when the map turns
  };
  const onEnd = () => { if (WORLD && WORLD.seasonMixEnd) WORLD.seasonMixEnd(); };
  const onArrive = (i, sc) => { if (sc && sc.act) proAct(sc.act, view); };
  dayForce = 'dawn';
  try { await playPrologue(scenes, { frame: proFrame, ready, onScene, onArrive, onEnd, busy: () => proFollow, speak: (t) => (proGet('woodland-narrator', 'on') === 'off' ? Object.assign(() => {}, { dur: 0 }) : narrate(audioCtx(), t)), swap: () => { PREV3 = null; S = real; render(); } }); } finally { seasonTurning = false; proHide = null; proRun++; proFx.forEach((g) => g.remove()); proFx = []; if (WORLD && WORLD.seasonMixEnd) WORLD.seasonMixEnd(); if (S !== real) { PREV3 = null; S = real; } render(); }
  dayForce = null;
  drawMenuPro();
}
// The campaign's epilogue: Jaskier tells how the realm ended up, over a tour of the final board, before
// the victory screen (js/epilogue.js). Also from the victory screen's "Hear Jaskier's epilogue".
async function playEpilogueNow() {
  if (!S || !S.chron) return;
  const scenes = epilogueScenes(S, proGet('woodland-prologue-len', 'full') !== 'short');
  menuOpen(false); fanUp = false; popFor = null; render();
  const yr = 1272 + 20;
  dayForce = 'dusk';
  try { await playPrologue(scenes, {
    frame: proFrame, ready: async () => {},
    speak: (t) => (proGet('woodland-narrator', 'on') === 'off' ? Object.assign(() => {}, { dur: 0 }) : narrate(audioCtx(), t)),
    title: { year: `The Continent, ${yr}`, by: 'twenty years on, as Jaskier remembers it' },
  }); } finally { dayForce = null; }
}
async function maybeEpilogue() {
  if (!CONT() || REPLAY || !S || !S.chron) return;
  try { await playEpilogueNow(); } catch (e) { console.error(e); }
}
async function host(fresh) {
  for (;;) {
    try {
      if (fresh) { await maybePrologue(); await runSetup(S); fresh = false; }
      await playLoop(S, {
        turnStart: async (s) => {
          // Since your last turn: mark the log when your turn ends, and gather it when your next one starts.
          const n = s.players.length; const prev = s.players[(s.cur - 1 + n) % n];
          if (mine(prev) && s.turn > 0) { s.mark = { log: s.log.length, vp: Object.fromEntries(s.players.map((p) => [p.f, p.vp])) }; }
          if (mine(s.players[s.cur]) && s.mark) { recap = { lines: s.log.slice(s.mark.log), vp: s.mark.vp }; recapOpen = false; }
          commitAnswers(); // the turn just finished goes into the game's record (the replay)
          if (s.players.some(mine) && !ONLINE && !REPLAY) try { localStorage.setItem(SAVE, snapshot(s)); } catch (_) { /* storage full or blocked */ } // watching never overwrites your saved game
          // Online every browser keeps the snapshot of a human's turn, since an Undo there rewinds everyone.
          turnSnap = (ONLINE ? s.players[s.cur].human : mine(s.players[s.cur])) && !REPLAY ? snapshot(s) : null; // no Undo in a replay
          if (turnSnap) markReport(); // Undo and Restart take the turn's report lines back out
          if (s.round !== lastRpSave) { lastRpSave = s.round; saveReport(); }
          if (!replaying) { turnAnswers = []; if (ONLINE) ONLINE.turn = []; }
          if (ONLINE && !quiet() && !replaying && mine(s.players[s.cur]) && s.players.filter((p) => p.human).length > 1) toast(`Your turn${THEME.id === 'witcher' ? `, ${esc(FACTIONS[s.players[s.cur].f].short)}` : ''}.`);
          render();
        },
      });
      break;
    } catch (e) {
      if (e instanceof Restart) {
        cardQueue.length = 0; restore(S, turnSnap); lastVP = {}; cutReport();
        replaying = undoTo && undoTo.length ? undoTo : null;
        S.log.push(undoTo ? 'Last action undone.' : 'Turn restarted.');
        undoTo = null; turnAnswers = []; if (ONLINE) ONLINE.turn = [];
        continue;
      }
      console.error(e);
      alert('Something went wrong: ' + e.message + '\nThe game has been saved at the start of this turn.');
      return;
    }
  }
  render();
  commitAnswers(); if (rec) { rec.done = true; saveRecord(); }
  saveReport();
  const replayed = !!REPLAY;
  if (!replayed) await maybeEpilogue(); // Jaskier tells how it all ended, before the victory screen
  REPLAY = null; $('replayBar').classList.add('hidden');
  victoryMusic();
  if (ONLINE) { if (ONLINE.game.host === ONLINE.be.uid) ONLINE.be.endGame(ONLINE.game.id); }
  else if (S.players.some(mine) && !replayed) try { localStorage.removeItem(SAVE); } catch (_) { /* ignore */ }
  const w = S.players.find((p) => p.f === S.winner);
  play('win');
  const co = S.coWinner ? S.players.find((p) => p.f === S.coWinner) : null;
  const cos = (S.coWinners || (S.coWinner ? [S.coWinner] : [])).map((f) => S.players.find((p) => p.f === f)).filter(Boolean);
  const youWon = mine(w) || cos.some(mine);
  const coWords = cos.map((p) => FACTIONS[p.f].short).join(' and ');
  const coWhy = cos.map((p) => (p.f === 'vagabond' && p.coalition === S.winner ? "the Vagabond's coalition" : `their alliance with ${FACTIONS[p.f].short}`)).join(' and ');
  const watching = !S.players.some(mine);
  const rows = S.players.slice().sort((a, b) => b.vp - a.vp).map((p) => {
    const src = (S.vpSrc && S.vpSrc[p.f]) || {};
    const parts = Object.entries(src).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const bar = parts.map(([k, v]) => `<span style="flex:${v};background:${SRC_C[k] || '#999'}" title="${k}: ${v} VP"></span>`).join('');
    return `<div class="eg-row"><div class="eg-h"><span class="sw" style="background:${FACTIONS[p.f].color}"></span><b>${FACTIONS[p.f].name}${mine(p) ? ' (you)' : ''}</b>${S.questTiers && S.questTiers[p.f] ? `<span class="muted"> · ${esc((quest(S, p.f) || {}).name || '')}: ${esc(S.questTiers[p.f])}</span>` : ''}<span class="eg-vp">${p.coalition ? `coalition with ${FACTIONS[p.coalition].short}` : p.dominance ? `${p.dominance} dominance` : `${p.vp} VP`}</span></div>
      <div class="eg-bar">${bar || '<span style="flex:1;background:#eee"></span>'}</div>
      <div class="eg-parts">${parts.map(([k, v]) => `<span><i style="background:${SRC_C[k] || '#999'}"></i>${k} ${v}</span>`).join('') || '<span class="muted">No points scored</span>'}${Object.entries(src).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]).map(([k, v]) => `<span class="eg-neg">${k} ${v}</span>`).join('')}</div></div>`; // points lost (soldiers to monsters, a coup...) shown too, so the parts add up
  }).join('');
  $('endBody').innerHTML = txH(`<h1>${youWon ? 'You win!' : `${FACTIONS[S.winner].name} win${co ? ` with ${coWords}` : ''}`}</h1><p class="sub">By ${escT(S.winReason)} in round ${S.round}${co ? `, sharing it through ${coWhy}` : ''}${S.allyMissed ? `. ${youWon ? 'Your ally' : 'Their ally'}, ${FACTIONS[S.allyMissed].short}, was more than ${ALLY_SHARE} VP behind and doesn't share it` : ''}.</p>${rows}
    <div class="eg-btns"><button class="primary big" id="btnAgain">${watching ? 'Watch again with the same factions' : 'Play again with the same factions'}</button>${rec && rec.done ? `<button class="big" id="btnReplay">${replayed ? 'Watch it again' : 'Watch the whole game'}</button>` : ''}${S.chron ? '<button class="big" id="btnEpilogue">Hear Jaskier\'s epilogue</button>' : ''}<button class="big" id="btnEndReport">Match report</button><button class="big" onclick="location.reload()">New setup</button></div>`);
  $('btnEndReport').addEventListener('click', () => { rpTab = 'points'; openReport(); });
  if ($('btnEpilogue')) $('btnEpilogue').addEventListener('click', async () => { $('endgame').classList.add('hidden'); try { await playEpilogueNow(); } finally { $('endgame').classList.remove('hidden'); } });
  if ($('btnReplay')) $('btnReplay').addEventListener('click', () => startReplay(rec));
  if (ONLINE) { $('btnAgain').textContent = 'Back to the setup'; $('btnAgain').onclick = () => { location.href = location.pathname + (THEME.id === 'witcher' ? '?witcher' : ''); }; }
  else $('btnAgain').addEventListener('click', () => {
    const opts = { ...S.opts, seed: (Math.random() * 2 ** 31) | 0 };
    $('endgame').classList.add('hidden');
    useTheme(opts.ruleset || 'root', opts.map, opts.cmap || 1);
    S = createGame(opts); recap = null; lastVP = {}; turnAnswers = []; newRecord(); gameMusic();
    render(); camHome(0); host(true);
  });
  $('endgame').classList.remove('hidden');
}

$('btnStart').addEventListener('click', () => {
  // Spectate: every faction is a bot and you just watch.
  const factions = pick.me === 'spectate' ? ROSTER().filter((f) => pick.opp.has(f)).map((f) => ({ f, human: false })) : [{ f: pick.me, human: true }, ...[...pick.opp].map((f) => ({ f, human: false }))];
  useTheme(...RULE(pick.rules));
  S = createGame({ factions, seed: (Math.random() * 2 ** 31) | 0, vbChar: pick.char, ...gameOpts(), fog: ((q) => (q === 'tight' ? 'tight' : q !== null))(new URLSearchParams(location.search).get('fog')) });
  $('setup').classList.add('hidden');
  newRecord();
  render(); camHome(0); fitWoods();
  host(true);
});
// ---------------- Online: create, join, lobby ----------------
const myName = () => { try { return localStorage.getItem('woodland-name') || ''; } catch (_) { return ''; } };
const askName = () => { let n = myName(); if (!n) { n = (prompt('Your name, as the others will see it:') || '').trim().slice(0, 24) || 'Player'; try { localStorage.setItem('woodland-name', n); } catch (_) { /* ignore */ } } return n; };
const joinLink = (code) => `${location.origin}${location.pathname}?join=${code}${new URLSearchParams(location.search).has('netlocal') ? '&netlocal' : ''}`;
let lobby = null; // { be, game, seats, unsub, poll }
async function online(fn) {
  try { return await fn(await getBackend()); } catch (e) { console.error(e); alert(`Online play: ${e.message}`); return null; }
}
$('btnOnline').addEventListener('click', () => online(async (be) => {
  await be.signIn(); const name = askName();
  useTheme(...RULE(pick.rules));
  const order = ORDER.filter((f) => f === pick.me || pick.opp.has(f));
  if (pick.me === 'spectate' || order.length < 2) throw new Error('Pick your faction and at least one other.');
  const opts = { seed: (Math.random() * 2 ** 31) | 0, vbChar: pick.char, ...gameOpts(), order };
  const game = await be.createGame({ code: newCode(), ruleset: THEME.id, opts }, order.map((f) => ({ faction: f, user_id: f === pick.me ? be.uid : null, name: f === pick.me ? name : null })));
  history.replaceState(null, '', joinLink(game.code));
  openLobby(be, game);
}));
$('btnJoin').addEventListener('click', () => { const c = $('joinCode').value.trim().toUpperCase(); if (c) joinByCode(c); });
$('joinCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btnJoin').click(); });
function joinByCode(code) {
  return online(async (be) => {
    await be.signIn();
    const game = await be.gameByCode(code);
    if (!game) throw new Error(`No game with the code ${code}.`);
    history.replaceState(null, '', joinLink(game.code));
    if (game.status === 'playing') { const seats = await be.seats(game.id); return startOnline(be, game, seats); }
    if (game.status === 'over') throw new Error('That game has finished.');
    openLobby(be, game);
  });
}
async function openLobby(be, game) {
  if (lobby) { lobby.unsub(); clearInterval(lobby.poll); }
  useTheme(game.ruleset, game.opts && game.opts.map, (game.opts && game.opts.cmap) || 1);
  lobby = { be, game, seats: await be.seats(game.id) };
  const refresh = async () => {
    const l0 = lobby; let g; let st;
    try { g = await be.game(game.id); st = await be.seats(game.id); } catch (_) { return; }
    if (lobby !== l0 || !lobby) return; // closed (or reopened) while we were asking
    lobby.game = g; lobby.seats = st;
    if (lobby.game.status === 'playing') { const l = lobby; closeLobby(); startOnline(l.be, l.game, l.seats); return; }
    drawLobby();
  };
  lobby.unsub = be.subscribe(game.id, () => refresh());
  lobby.poll = setInterval(refresh, 5000);
  $('setup').classList.add('hidden'); $('lobby').classList.remove('hidden');
  drawLobby();
}
function closeLobby() { if (!lobby) return; lobby.unsub(); clearInterval(lobby.poll); lobby = null; $('lobby').classList.add('hidden'); }
function drawLobby() {
  const { be, game, seats } = lobby; const isHost = game.host === be.uid;
  const mySeat = seats.find((s) => s.user_id === be.uid);
  const o = game.opts || {};
  const order = (o.order || ORDER).filter((f) => seats.some((s) => s.faction === f));
  const rows = order.map((f) => {
    const s = seats.find((x) => x.faction === f);
    const who = s.user_id ? `<b>${esc(s.name || 'Player')}</b>${s.user_id === be.uid ? ' (you)' : ''}` : '<span class="muted">Bot</span>';
    const btn = !s.user_id ? `<button data-take="${f}">${mySeat ? 'Switch to this seat' : 'Take this seat'}</button>` : s.user_id === be.uid && !isHost ? '<button data-leave="1">Leave seat</button>' : '';
    return `<div class="lb-seat"><span class="sw" style="background:${FACTIONS[f].color}"></span><span class="lb-f">${esc(FACTIONS[f].name)}</span><span class="lb-who">${who}</span>${btn}</div>`;
  }).join('');
  const humans = seats.filter((s) => s.user_id).length;
  $('lobbyBody').innerHTML = txH(`<h1>Online game</h1>
    <p class="sub">${game.ruleset === 'witcher' ? `The Witcher${o.winVP ? `, ${o.winVP} VP` : ''}` : 'Root'}. Share this link (or the code) with your friends; empty seats are played by bots.</p>
    <div class="lb-link"><input readonly value="${esc(joinLink(game.code))}"><button id="lbCopy">Copy link</button><span class="lb-code">${esc(game.code)}</span></div>
    <div class="lb-seats">${rows}</div>
    ${isHost ? `<button id="lbStart" class="primary big">Start the game${humans > 1 ? ` with ${humans} players` : ' (you and bots)'}</button>` : `<p class="sub">${mySeat ? `You'll play ${esc(FACTIONS[mySeat.faction].name)}. ` : 'Take a seat. '}Waiting for the host to start…</p>`}
    <button id="lbBack" class="linkish">Back to the setup</button>`);
  $('lbCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(joinLink(game.code)); $('lbCopy').textContent = 'Copied'; };
  $('lbBack').onclick = () => { closeLobby(); history.replaceState(null, '', location.pathname + (THEME.id === 'witcher' ? '?witcher' : '')); $('setup').classList.remove('hidden'); drawSetup(); };
  $('lobbyBody').querySelectorAll('[data-take]').forEach((b) => { b.onclick = () => online(async () => { await be.takeSeat(game.id, b.dataset.take, askName()); lobby.seats = await be.seats(game.id); drawLobby(); }); });
  $('lobbyBody').querySelectorAll('[data-leave]').forEach((b) => { b.onclick = () => online(async () => { await be.leaveSeat(game.id); lobby.seats = await be.seats(game.id); drawLobby(); }); });
  if (isHost) $('lbStart').onclick = () => online(async () => {
    const seats2 = await be.seats(game.id);
    const factions = (o.order || ORDER).filter((f) => seats2.some((s) => s.faction === f)).map((f) => ({ f, human: !!seats2.find((s) => s.faction === f).user_id }));
    const opts = { ...o, factions };
    await be.startGame(game.id, opts);
    const l = lobby; closeLobby(); startOnline(l.be, { ...game, opts, status: 'playing' }, seats2);
  });
}
async function startOnline(be, game, seats) {
  useTheme(game.ruleset, game.opts && game.opts.map, (game.opts && game.opts.cmap) || 1);
  MINE = new Set(seats.filter((s) => s.user_id === be.uid).map((s) => s.faction));
  const moves = await be.moves(game.id);
  ONLINE = { be, game, seats, seq: 0, inbox: new Map(moves.map((m) => [m.seq, m])), known: moves.length, wake: null, waiting: null, turn: [], pendingRng: null };
  ONLINE.unsub = be.subscribe(game.id, (t, row) => {
    if (t === 'move' && row) takeMove(row);
    if (t === 'game' && row && row.status) ONLINE.game = { ...ONLINE.game, status: row.status };
  });
  setInterval(pollMoves, 15000); // in case a live update goes missing
  S = createGame(game.opts);
  $('setup').classList.add('hidden'); $('lobby').classList.add('hidden');
  if (!MINE.size) toast('You have no seat in this game, so you are watching.');
  render(); camHome(0); fitWoods();
  host(true);
}
// The setup screen lists your unfinished online games, and ?join=CODE opens one straight away.
async function listMyGames() {
  const el = $('myGames'); el.innerHTML = '';
  if (!QS0.has('netlocal') && !(() => { try { return localStorage.getItem('woodland-auth'); } catch (_) { return null; } })()) return; // never been online here: don't load anything
  await online(async (be) => {
    await be.signIn();
    const gs = await be.myGames(); if (!gs.length) return;
    el.innerHTML = txH(`<div class="mg-h">Your online games</div>${gs.map((g) => `<button class="mg" data-code="${esc(g.code)}">${esc(FACTIONS[g.faction] ? FACTIONS[g.faction].name : g.faction)} · ${g.ruleset === 'witcher' ? 'Witcher' : 'Root'} · ${g.status === 'lobby' ? 'in the lobby' : 'under way'} <span class="muted">${esc(g.code)}</span></button>`).join('')}`);
    el.querySelectorAll('[data-code]').forEach((b) => { b.onclick = () => joinByCode(b.dataset.code); });
  });
}
const QS0 = new URLSearchParams(location.search);
if (QS0.get('join')) setTimeout(() => joinByCode(QS0.get('join').toUpperCase()), 0); else setTimeout(listMyGames, 0);
$('btnResume').addEventListener('click', () => {
  S = JSON.parse(localStorage.getItem(SAVE));
  try { const r = JSON.parse(localStorage.getItem(RECORD)); rec = r && !r.done && r.opts && r.opts.seed === S.opts.seed ? r : null; } catch (_) { rec = null; } // its record, for the replay
  useTheme((S.opts && S.opts.ruleset) || 'root', S.opts && S.opts.map, (S.opts && S.opts.cmap) || 1);
  $('setup').classList.add('hidden');
  render(); camHome(0); fitWoods();
  host(false);
});

// ---------------- Layout ----------------
// One HUD for laptop and phone: phones (a touch screen whose short side is under 600px, or
// ?mobile; ?desktop forces the laptop layout) get body.m, which makes everything smaller.
// A phone held upright is asked to turn sideways.
const QS = new URLSearchParams(location.search);
function isPhone() {
  if (QS.has('mobile')) return true;
  if (QS.has('desktop')) return false;
  return matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600;
}
// Tablets (a touch screen whose short side is 600px or more, such as an iPad) get the laptop layout scaled up
// for fingers at arm's length (body.tab, --uiK). The menu's UI size overrides it per device (woodland-uisize).
function isTablet() {
  if (QS.has('tablet')) return true;
  if (QS.has('desktop') || QS.has('mobile')) return false;
  return matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) >= 600;
}
const UI_SIZES = { auto: 'Auto', s: 'Small', m: 'Medium', l: 'Large' };
const uiSize = () => { try { return localStorage.getItem('woodland-uisize') || 'auto'; } catch (_) { return 'auto'; } };
function uiK() {
  const z = uiSize(); const phone = isPhone();
  if (z === 'auto') return !phone && isTablet() ? 1.35 : 1;
  return phone ? { s: 1, m: 1.15, l: 1.3 }[z] : { s: 1, m: 1.2, l: 1.4 }[z];
}
function drawMenuUi() {
  const z = uiSize();
  $('mUi').innerHTML = Object.entries(UI_SIZES).map(([k, l]) => `<button class="spb ${z === k ? 'on' : ''}" data-ui="${k}">${l}</button>`).join('');
}
$('mUi').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !b.dataset.ui) return;
  try { localStorage.setItem('woodland-uisize', b.dataset.ui); } catch (_) { /* private mode */ }
  drawMenuUi(); applyLayout();
});
let phoneOn = false;
function applyLayout() {
  const want = isPhone();
  const k = uiK(); document.body.classList.toggle('tab', !want && isTablet());
  const R = document.documentElement.style; R.setProperty('--vw', `${innerWidth}px`); R.setProperty('--vh', `${innerHeight}px`);
  if (k !== uiOn) { uiOn = k; R.setProperty('--uiK', k); document.body.classList.toggle('uiz', k !== 1); if (S) render(); }
  document.body.classList.toggle('m-port', want && innerHeight > innerWidth);
  if (want !== phoneOn) { phoneOn = want; document.body.classList.toggle('m', want); if (S) render(); }
  fitWoods();
}
// The menu (top left): speed, sound, camera, ambience, guide, log, full screen, new game.
function menuOpen(on) { if (on) { drawMenuUi(); drawMenuSpeed(); drawMenuFollow(); drawMenuPro(); drawMenuNar(); drawMenuOff(); } $('menuPop').classList.toggle('hidden', !on); $('btnMenu').classList.toggle('on', on); }
const SVG = (d) => `<svg class="aico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
$('btnMenu').innerHTML = SVG('<path d="M4 7h16M4 12h16M4 17h16"/>');
$('btnUndo').innerHTML = SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>');
$('btnRestart').innerHTML = SVG('<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>');
$('btnMenu').addEventListener('click', (e) => { e.stopPropagation(); menuOpen($('menuPop').classList.contains('hidden')); });
document.addEventListener('click', (e) => { if (!e.target.closest('#menuPop, #btnMenu')) menuOpen(false); });
$('btnLog').addEventListener('click', () => menuOpen(false));
$('btnForge').addEventListener('click', () => { menuOpen(false); window.open('voice/', '_blank'); });
$('btnNew').addEventListener('click', () => menuOpen(false));
// Tapping the map puts a raised hand away.
$('mapWrap').addEventListener('click', () => { if (fanUp) { fanUp = false; render(); } }, true);
if (document.fullscreenEnabled) {
  $('btnFull').classList.remove('hidden');
  $('btnFull').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await document.documentElement.requestFullscreen(); if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }
    } catch (_) { /* ignore */ }
    menuOpen(false);
  });
  // A small Full screen button that shows whenever the game isn't full screen, and goes when it is.
  const fsSync = () => { $('fsPop').classList.toggle('hidden', !!document.fullscreenElement); $('btnFull').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; };
  $('fsPop').addEventListener('click', async (e) => {
    e.stopPropagation();
    try { await document.documentElement.requestFullscreen(); if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (_) { /* ignore */ }
  });
  document.addEventListener('fullscreenchange', fsSync); fsSync();
}
window.addEventListener('resize', applyLayout);
window.addEventListener('orientationchange', () => setTimeout(applyLayout, 120));
applyLayout();

try {
  const sp = localStorage.getItem('woodland-speed');
  if (sp !== null) { $('speed').value = sp; delay = +sp; }
  // A save from before the Witcher map grew to 20 settlements can't be resumed.
  const old = JSON.parse(localStorage.getItem(SAVE) || 'null');
  if (old && old.opts && old.opts.ruleset === 'witcher' && old.board.length !== (old.opts.map === 'continent' ? 44 : 20)) localStorage.removeItem(SAVE);
  if (localStorage.getItem(SAVE)) $('resumeRow').classList.remove('hidden');
  const lastRec = JSON.parse(localStorage.getItem(RECORD) || 'null');
  if (lastRec && lastRec.done) $('replayRow').classList.remove('hidden');
} catch (_) { /* ignore */ }
useTheme(...RULE(pick.rules)); drawSetup();
fitWoods();
// The campaign map's layout check (js/layoutcheck.js): `await __woodland.layoutCheck({ show: true })`.
async function layoutCheck(opts) {
  if (!CONT()) return 'Start a campaign first: the check is for the campaign map.';
  const { layoutCheck: run } = await import('./layoutcheck.js');
  return run({
    brazierSpots: (cid) => brazierSpots(CLEARINGS[cid], coreOf(cid) * 8, cRingSpots(cid)),
    isSea: WORLD && WORLD.isSea ? (x, y) => WORLD.isSea(x / C_K + C_ORIGIN.x, y / C_K + C_ORIGIN.y) : null,
    // a monster from a ruin stands out in front of it (anchorsCampaign)
    monsterRuin: (cid) => S.board[cid].b.map((b, i) => (b && b.t === 'ruin' ? cMonsterByRuin(cid, i) : null)).filter(Boolean),
    badgeR: 66 * 1.05 * 0.6, // the badge as it is at 2x zoom (it shrinks as you zoom in: --bz)
  }, opts);
}
window.__woodland = { layoutCheck, ciriIntro: async () => { document.body.classList.add('prologue'); proHide = { ciri: true, hunt: true }; proRun++; render(); const sp = THEME.start.huntHome; await proFrame([sp], 3.6, 0); await proAct('portal', S); await proFrame([THEME.start.novigrad], 3.2, 2600); }, foltest: async () => { document.body.classList.add('prologue'); proHide = { emperor: true, nil: true }; proRun++; render(); const v = THEME.names.indexOf('Vizima'); await proFrame([v], 3.4, 0); await foltestFalls(S); }, sea: (x, y) => (WORLD && WORLD.isSea ? WORLD.isSea(x / C_K + C_ORIGIN.x, y / C_K + C_ORIGIN.y) : null), anchors: () => JSON.parse(JSON.stringify(ANCHORS)), tod: (p) => { dayForce = p || null; }, get renders() { return RENDERS; }, ctl, get S() { return S; }, get pending() { return pending; }, get cam() { return cam; }, get online() { return ONLINE; }, answer: (id) => answer(id), render: () => render(), hash: () => S && stateHash(S), look: (cid, z = 3.5) => { cam = { z, cx: CLEARINGS[cid].x, cy: CLEARINGS[cid].y + 120 }; camApply(0); }, get camera() { return { ...cam }; }, lookXY: (x, y, z = 3) => { cam = { z, cx: x, cy: y }; camApply(0); }, epilogue: (json) => { if (json) { S = JSON.parse(json); PREV3 = null; render(); } return playEpilogueNow(); }, nag: (anim, ms = 2000, dir) => { const h = S.players.find((p) => p.f === 'wildhunt'); if (dir !== undefined) NAG_DIR = dir; const [x, y] = naglfarXY(h.wh.nag); return nagPlay(anim, x, y, ms, anim === 'walk' ? x + 600 : x, y); }, jump: (from, to, n = 2) => jumpFx({ k: 'jump', f: 'wildhunt', from, to, n, e: false }, 1), nagXY: () => { const h = S.players.find((p) => p.f === 'wildhunt'); return naglfarXY(h.wh.nag); } };

// Card gallery for design work: open the game with ?cards in the address.
if (new URLSearchParams(location.search).has('cards')) {
  const seen = new Set(); const cards = [];
  for (const [suit, key, cost] of DECK_LIST) { const k = suit + key; if (!seen.has(k)) { seen.add(k); cards.push({ id: cards.length, suit, key, cost }); } }
  const g = document.createElement('div');
  g.id = 'gallery';
  g.innerHTML = txH(cards.map((c) => `<div class="gcard">${bigCardHTML(c)}</div>`).join('') + `<div class="gcard">${backHTML()}</div>`);
  document.body.appendChild(g);
  $('setup').classList.add('hidden');
}
