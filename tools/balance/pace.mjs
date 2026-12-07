// When each faction scores: VP at the start of every round, the winner and the round they won in.
// node tools/balance/pace.mjs START N > out.json (same options as run.mjs: a new campaign from the setup screen)
import { applyTheme } from '../../js/theme.js';
applyTheme('witcher', 'continent');
const { createGame, runSetup, playLoop } = await import('../../js/game.js');
const E = await import('../../js/engine.js');
const START = +process.argv[2] || 0, N = +process.argv[3] || 10; const O = JSON.parse(process.env.O || '{}');
const FS = 'marquise,eyrie,alliance,vagabond,guilds,church,mahakam,skellige'.split(',');
const out = [];
for (let i = START; i < START + N; i++) {
  const s = createGame({ factions: FS.map(f => ({ f, human: false })), seed: 9100 + i, vbChar: ['thief', 'tinker', 'ranger'][i % 3], ruleset: 'witcher', map: 'continent', lairs: true, palaceFixed: true, mahakamLean: true, mahakamHold: true, minorTrim: true, minorArmy: true, redHunt: true, goals: true, alliances: true, scoiaHome: i % 2 ? 38 : 21, ...O });
  const rounds = []; let last = -1;
  const hook = async (s) => { if (s.round === last) return; last = s.round; rounds.push(Object.fromEntries(s.players.map(p => [p.f, p.vp]))); };
  try { await runSetup(s); await playLoop(s, { turnStart: hook }); } catch (e) { if (!(e instanceof E.GameOver)) { process.stderr.write(`seed ${9100 + i}: ${e.stack}\n`); continue; } }
  out.push({ seed: 9100 + i, winner: s.winner, co: s.coWinners || [], round: s.round, rounds, final: Object.fromEntries(s.players.map(p => [p.f, p.vp])) });
}
console.log(JSON.stringify(out));
