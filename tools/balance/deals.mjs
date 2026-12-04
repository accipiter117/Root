// Deal use per game in campaign bot games: node tools/balance/deals.mjs N  (env O options JSON)
import { applyTheme } from '../../js/theme.js';
applyTheme('witcher', 'continent');
const { createGame, runSetup, playLoop } = await import('../../js/game.js');
const E = await import('../../js/engine.js');
const FS = 'marquise,eyrie,alliance,vagabond,guilds,church,mahakam,skellige'.split(',');
const N = +process.argv[2] || 20; const O = JSON.parse(process.env.O || '{}'); const c = {};
const pats = { buyCard: / from the Guilds for \d+ soldier/, passage: /buy Passage on the rivers/, loan: /take a Vivaldi loan/, exposeRight: /expose the rift over/, exposeWrong: /name the rift over .* wrongly/, rifts: /A rift shimmers over/, riftOpens: /tears open/, sell: /The Witcher buys/, bounty: /post a bounty/, contract: /post a contract/, truce: /agree .* until/, treasury: /^\S.* (buy|raise|hire|build|pay) .*\((\d+) [a-z]+\)\.?$/ };
for (let i = 0; i < N; i++) {
  const s = createGame({ factions: FS.map((f) => ({ f, human: false })), seed: 9100 + i, vbChar: ['thief', 'tinker', 'ranger'][i % 3], ruleset: 'witcher', map: 'continent', ...O });
  E.ctl.onLog = (l) => { for (const [k, r] of Object.entries(pats)) if (r.test(l)) c[k] = (c[k] || 0) + 1; };
  await runSetup(s); await playLoop(s);
}
console.log(Object.entries(c).map(([k, v]) => `${k} ${(v / N).toFixed(2)}`).join(', '));
