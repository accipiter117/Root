// Usage: node run.mjs START N  (env T tables JSON, O opts JSON) -> JSON stats on stdout
import { applyTheme } from '../../js/theme.js';
applyTheme('witcher', 'continent', JSON.parse(process.env.O || '{}').cmap || 2); // O='{"cmap":1}' plays the first map
const D = await import('../../js/data.js'); const T = JSON.parse(process.env.T || '{}');
for (const [k, v] of Object.entries(T)) Object.assign(D[k], v);
const { createGame, runSetup, playLoop } = await import('../../js/game.js');
const E = await import('../../js/engine.js');
const START = +process.argv[2] || 0, N = +process.argv[3] || 10;
const FS = (process.env.F || 'marquise,eyrie,alliance,vagabond,guilds,church,mahakam,skellige').split(',');
const O = JSON.parse(process.env.O || '{}');
const out = { n: 0, wins: {}, fin: {}, src: {}, rounds: 0, rule: {}, war: {}, bld: {}, vpR: {}, err: 0 };
for (let i = START; i < START + N; i++) {
  const s = createGame({ factions: FS.map(f => ({ f, human: false })), seed: 9100 + i, vbChar: ['thief', 'tinker', 'ranger'][i % 3], ruleset: 'witcher', map: 'continent', lairs: true, palaceFixed: true, commissions: true, mahakamLean: true, mahakamHold: true, minorTrim: true, minorArmy: true, redHunt: true, goals: true, alliances: true, cmap: 2, exportsVP: 1, noFavors: true, deckCopies: 2, itemK: 2, contractOnly: true, monsterChance: 0.18, ruinSpawn: 0.18, coupCap: false, contractFee: 0, nilFriends: true, nilBuild: true, nilTotal: true, nilCap: 3, elfRise: true, witcherFocus: true, templeToken: true, churchSmall: true, ashCap: true, trio: true, scoiaHome: [38, 21, (await import('../../js/theme.js')).THEME.names.indexOf('Vergen')][i % 3], ...O }); // as a new campaign from the setup screen
  let w;
  try { await runSetup(s); w = await playLoop(s); } catch (e) { out.err++; console.error(e.stack); continue; }
  out.n++; out.wins[w] = (out.wins[w] || 0) + 1; out.rounds += s.round;
  const al = (out.al ||= { standing: 0, shared: 0, pairs: {}, co: {} });
  for (const x of (s.deals && s.deals.alliances) || []) { al.standing++; const k = [x.a, x.b].sort().join('+'); al.pairs[k] = (al.pairs[k] || 0) + 1; }
  for (const c of s.coWinners || []) { al.shared++; al.co[c] = (al.co[c] || 0) + 1; }
  for (const [f, o] of Object.entries(s.vpSrc || {})) for (const [k, v] of Object.entries(o)) { out.src[f] ||= {}; out.src[f][k] = (out.src[f][k] || 0) + v; }
  for (const p of s.players) {
    out.fin[p.f] = (out.fin[p.f] || 0) + p.vp;
    let r = 0, wn = 0, b = 0;
    for (const c of s.board) { if (E.ruler(s, c.id) === p.f) r++; wn += c.w[p.f] || 0; b += c.b.filter(x => x && x.f === p.f).length; }
    out.rule[p.f] = (out.rule[p.f] || 0) + r; out.war[p.f] = (out.war[p.f] || 0) + wn; out.bld[p.f] = (out.bld[p.f] || 0) + b;
  }
}
console.log(JSON.stringify(out));
