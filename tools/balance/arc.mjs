// Per-round arc: warriors on map, buildings, ruled regions, VP per faction, averaged over N games.
import { applyTheme } from '../../js/theme.js';
applyTheme('witcher', 'continent');
const D = await import('../../js/data.js'); const T = JSON.parse(process.env.T || '{}');
for (const [k, v] of Object.entries(T)) Object.assign(D[k], v);
const { createGame, runSetup, playLoop } = await import('../../js/game.js');
const E = await import('../../js/engine.js');
const N = +process.argv[2] || 20; const O = JSON.parse(process.env.O || '{}');
const FS = 'marquise,eyrie,alliance,vagabond,guilds,church,mahakam,skellige'.split(',');
const A = {}; const cnt = {};
// who attacks whom, and losses
const atk = {}; const lost = {};
for (let i = 0; i < N; i++) {
  const s = createGame({ factions: FS.map(f => ({ f, human: false })), seed: 9100 + i, vbChar: ['thief', 'tinker', 'ranger'][i % 3], ruleset: 'witcher', map: 'continent', ...O });
  E.ctl.onLog = (l) => { let m = /^(.+?) attacks? (.+?) in /.exec(l); if (m) { const k = m[1] + '>' + m[2]; atk[k] = (atk[k] || 0) + 1; }
    m = /^(.+?) lose (\d+) warriors? in/.exec(l); if (m) lost[m[1]] = (lost[m[1]] || 0) + +m[2]; };
  let last = -1;
  const hook = async (s) => { if (s.round === last || s.round % 2) return; last = s.round;
    for (const p of s.players) { let w = 0, b = 0, r = 0; for (const c of s.board) { w += c.w[p.f] || 0; b += c.b.filter(x => x && x.f === p.f).length; if (E.ruler(s, c.id) === p.f) r++; }
      const k = p.f + ' r' + String(s.round).padStart(2, '0'); A[k] ||= [0, 0, 0, 0]; A[k][0] += w; A[k][1] += b; A[k][2] += r; A[k][3] += p.vp; cnt[k] = (cnt[k] || 0) + 1; } };
  await runSetup(s); await playLoop(s, { turnStart: hook });
}
for (const f of FS) { const rows = Object.keys(A).filter(k => k.startsWith(f + ' ')).sort(); console.log(f.padEnd(9), rows.map(k => k.slice(-3) + ' ' + A[k].map(x => Math.round(x / cnt[k])).join('/') + `(${cnt[k]})`).join('  ')); }
console.log('w/b/rule/vp');
console.log('attacks', Object.entries(atk).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(', '));
console.log('lost', Object.entries(lost).map(([k, v]) => k + ' ' + (v / N).toFixed(0)).join(', '));
