import { applyScenario } from './scenario.js';
import { placeLairs, lairsSeasonTurn } from './lairs.js';
import * as marquise from './marquise.js';
import { dealsTurnStart } from './deals.js';
import { treasuryTurnStart } from './treasury.js';
import { monstersRoundStart, monstersTurnStart, seasonRoundStart } from './monsters.js';
import { huntRoundStart } from './hunt.js';
import { questsRoundStart } from './quests.js';
import { dipRoundStart } from './diplomacy.js';
import * as eyrie from './eyrie.js';
import * as alliance from './alliance.js';
import * as vagabond from './vagabond.js';
import * as guilds from './guilds.js';
import * as church from './church.js';
import * as mahakam from './mahakam.js';
import * as skellige from './skellige.js';
import * as wildhunt from './wildhunt.js';
import { newState, ctl, draw, log, rint, GameOver, P, fname, fx, HOOKS, newChronicle, chronRound } from './engine.js';

export const FAC = { marquise, eyrie, alliance, vagabond, guilds, church, mahakam, skellige, wildhunt };
export const ORDER = ['marquise', 'eyrie', 'alliance', 'vagabond', 'guilds', 'church', 'mahakam', 'skellige', 'wildhunt'];
// The campaign's new factions only play on the Continent; the other maps keep the first four.
export const BASE = ['marquise', 'eyrie', 'alliance', 'vagabond'];
export const CAMPAIGN = ORDER;
HOOKS.removed.push(guilds.houseLost, mahakam.buildingLost, skellige.skelligeRemoved);
HOOKS.battleExtra.push(skellige.skelligeExtra); HOOKS.afterBattle.push(skellige.skelligeAfter); HOOKS.discard.push(church.toAshes);

for (const f of ORDER) ctl.ai[f] = FAC[f].ai;

export function createGame(opts) {
  const s = newState(opts);
  s.opts = opts;
  if (opts.chronicle) s.chron = newChronicle(); // the campaign epilogue's record (js/epilogue.js)
  s.players = ORDER.filter((f) => opts.factions.some((x) => x.f === f)).map((f) => ({
    f, human: !!opts.factions.find((x) => x.f === f).human, vp: 0, hand: [], crafted: [], craftedCards: [], items: [], dominance: null,
  }));
  const hunt = s.players.findIndex((p) => p.f === 'wildhunt');
  if (hunt < 0) s.first = rint(s, s.players.length);
  else { // the Wild Hunt always plays last in the round
    const rest = s.players.filter((p) => p.f !== 'wildhunt'); const k = rint(s, rest.length);
    s.players = [...rest.slice(k), ...rest.slice(0, k), s.players[hunt]]; s.first = 0;
  }
  s.cur = s.first;
  return s;
}

export async function runSetup(s) {
  s.phase = 'setup';
  for (const f of ['marquise', 'eyrie', 'vagabond', 'alliance', 'guilds', 'church', 'mahakam', 'skellige', 'wildhunt']) {
    if (!s.players.some((p) => p.f === f)) continue;
    s.ts = { f, phase: 'Setup' };
    await FAC[f].setup(s, s.opts);
  }
  applyScenario(s); // the campaign's start scenario (js/scenario.js)
  placeLairs(s); // monsters in the wilds and at sea (js/lairs.js)
  for (const p of s.players) draw(s, p.f, p.f === 'wildhunt' ? 1 : 3); // the Hunt starts with one card
  s.phase = 'play';
  log(s, `${fname(s.players[s.first].f)} take the first turn.`);
}

// Runs turns until the game ends. hooks.turnStart(s) is awaited before each turn.
export async function playLoop(s, hooks = {}) {
  try {
    while (!s.winner) {
      const p = s.players[s.cur];
      s.ts = { f: p.f, phase: 'Birdsong' };
      if (hooks.turnStart) await hooks.turnStart(s);
      dealsTurnStart(s, p.f);
      treasuryTurnStart(s, p.f);
      log(s, `— Round ${s.round}: ${fname(p.f)} —`);
      await fx(s, { k: 'turn', f: p.f });
      if (s.cur === s.first) chronRound(s);
      if (s.cur === s.first) { questsRoundStart(s); dipRoundStart(s); } // a Conquest held a full round, or the last round: the war ends (quests.js)
      if (s.cur === s.first) { const was = s.season; await seasonRoundStart(s); if (s.season !== was && was) await lairsSeasonTurn(s); }
      await huntRoundStart(s);
      await monstersRoundStart(s);
      await monstersTurnStart(s, p.f);
      await FAC[p.f].turn(s);
      s.cur = (s.cur + 1) % s.players.length;
      s.turn++;
      if (s.cur === s.first) s.round++;
      if (s.round > 60) { s.winner = s.players.slice().sort((a, b) => b.vp - a.vp)[0].f; s.winReason = 'most VP after 60 rounds'; }
    }
  } catch (e) {
    if (!(e instanceof GameOver)) throw e;
  }
  log(s, `${fname(s.winner)} win by ${s.winReason}!`);
  return s.winner;
}

export function snapshot(s) { return JSON.stringify(s); }
export function restore(s, snap) {
  const o = JSON.parse(snap);
  for (const k of Object.keys(s)) delete s[k];
  Object.assign(s, o);
}
export { P };
