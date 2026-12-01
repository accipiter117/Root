// Headless bot-vs-bot games to shake out rule bugs.
import { createGame, runSetup, playLoop } from '../js/game.js';

const N = +(process.argv[2] || 100);
const stats = { wins: {}, rounds: 0, errors: 0, reasons: {} };
const combos = [
  ['marquise', 'eyrie', 'alliance', 'vagabond'],
  ['marquise', 'eyrie'],
  ['marquise', 'alliance', 'vagabond'],
  ['eyrie', 'alliance', 'vagabond'],
];
const chars = ['thief', 'tinker', 'ranger'];
for (let i = 0; i < N; i++) {
  const fs = combos[i % combos.length];
  const s = createGame({ factions: fs.map((f) => ({ f, human: false })), seed: 1000 + i, vbChar: chars[i % 3] });
  try {
    await runSetup(s);
    const w = await playLoop(s);
    stats.wins[w] = (stats.wins[w] || 0) + 1;
    stats.rounds += s.round;
    stats.reasons[s.winReason] = (stats.reasons[s.winReason] || 0) + 1;
    if (process.env.V) console.log(i, fs.join('/'), w, s.round, s.players.map((p) => `${p.f}:${p.vp}`).join(' '));
  } catch (e) {
    stats.errors++;
    console.log('ERROR game', i, fs.join('/'), e.stack.split('\n').slice(0, 6).join('\n'));
    if (process.env.LOG) console.log(s.log.slice(-25).join('\n'));
  }
}
console.log(JSON.stringify({ ...stats, avgRounds: (stats.rounds / N).toFixed(1) }, null, 1));
