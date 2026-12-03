// Witcher balance: node test/witcher-balance.mjs 400 (run from the repo root). T and O env vars
// override data tables and game options, e.g. O='{"contractFee":0}'. SRC=1 prints VP by source.
import { applyTheme } from '../js/theme.js';
applyTheme('witcher');
const { createGame, runSetup, playLoop } = await import('../js/game.js');
const D = await import('../js/data.js');
const T = JSON.parse(process.env.T || '{}'); for (const [k, v] of Object.entries(T)) Object.assign(D[k], v);
const N = +(process.argv[2] || 200); const O = JSON.parse(process.env.O || '{}');
const wins = {}; const vp = {}; let rounds = 0; const src = {}; const reasons = {};
for (let i = 0; i < N; i++) {
  const s = createGame({ factions: ['marquise', 'eyrie', 'alliance', 'vagabond'].map((f) => ({ f, human: false })), seed: 8000 + i, vbChar: ['thief', 'tinker', 'ranger'][i % 3], ruleset: 'witcher', ...O });
  await runSetup(s); const w = await playLoop(s); wins[w] = (wins[w] || 0) + 1; rounds += s.round; reasons[s.winReason] = (reasons[s.winReason] || 0) + 1;
  for (const p of s.players) vp[p.f] = (vp[p.f] || 0) + p.vp;
  for (const [f, o] of Object.entries(s.vpSrc || {})) for (const [k, v] of Object.entries(o)) src[f + ':' + k] = (src[f + ':' + k] || 0) + v;
}
const pct = (k) => `${Math.round(((wins[k] || 0) / N) * 100)}%`;
console.log('Nil', pct('marquise'), 'Red', pct('eyrie'), 'Sco', pct('alliance'), 'Wit', pct('vagabond'), '| rounds', (rounds / N).toFixed(1), '| avgVP', Object.entries(vp).map(([k, v]) => k.slice(0, 3) + ' ' + (v / N).toFixed(1)).join(', '));
if (process.env.SRC) console.log(Object.fromEntries(Object.entries(src).sort().map(([k, v]) => [k, +(v / N).toFixed(1)])), reasons);
