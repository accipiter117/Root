// VP by reason, per faction: node tools/balance/why.mjs N [faction]  (env O options JSON)
import { applyTheme } from '../../js/theme.js';
applyTheme('witcher', 'continent', JSON.parse(process.env.O || '{}').cmap || 2); // O='{"cmap":1}' plays the first map
const { createGame, runSetup, playLoop } = await import('../../js/game.js');
const E = await import('../../js/engine.js');
const N = +process.argv[2] || 20; const ONLY = process.argv[3]; const O = JSON.parse(process.env.O || '{}');
const FS = 'marquise,eyrie,alliance,vagabond,guilds,church,mahakam,skellige'.split(',');
const tally = {}; let games = 0;
for (let i = 0; i < N; i++) {
  const s = createGame({ factions: FS.map((f) => ({ f, human: false })), seed: 9100 + i, ruleset: 'witcher', map: 'continent', lairs: true, palaceFixed: true, commissions: true, mahakamLean: true, mahakamHold: true, minorTrim: true, minorArmy: true, redHunt: true, goals: true, alliances: true, cmap: 2, exportsVP: 1, noFavors: true, deckCopies: 2, itemK: 2, contractOnly: true, monsterChance: 0.18, ruinSpawn: 0.18, coupCap: false, contractFee: 0, nilFriends: true, nilBuild: true, nilTotal: true, nilCap: 3, elfRise: true, witcherFocus: true, templeToken: true, churchSmall: true, ashCap: true, trio: true, scoiaHome: [38, 21, (await import('../../js/theme.js')).THEME.names.indexOf('Vergen')][i % 3], ...O });
  E.ctl.onLog = (m) => { const x = /^(.+?) (scores|loses) (\d+) VP \((.+)\)\.$/.exec(m); if (!x) return; const k = `${x[1]}|${x[4].replace(/\d+/g, '#')}`; tally[k] = (tally[k] || 0) + (x[2] === 'scores' ? +x[3] : -x[3]); };
  try { await runSetup(s); await playLoop(s); games++; } catch (e) { console.error(e.message); }
}
const rows = Object.entries(tally).filter(([k]) => !ONLY || k.toLowerCase().startsWith(ONLY.toLowerCase())).sort((a, b) => b[1] - a[1]);
for (const [k, v] of rows) console.log((v / games).toFixed(1).padStart(6), k);
