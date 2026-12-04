import fs from 'fs';
const R = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const m = { n: 0, wins: {}, fin: {}, src: {}, rounds: 0, rule: {}, war: {}, bld: {}, err: 0 };
for (const r of R) { m.n += r.n; m.rounds += r.rounds; m.err += r.err;
  for (const k of ['wins', 'fin', 'rule', 'war', 'bld']) for (const [f, v] of Object.entries(r[k])) m[k][f] = (m[k][f] || 0) + v;
  for (const [f, o] of Object.entries(r.src)) for (const [k, v] of Object.entries(o)) { m.src[f] ||= {}; m.src[f][k] = (m.src[f][k] || 0) + v; } }
const N = m.n; const FS = Object.keys(m.fin);
console.log(`games ${N} errors ${m.err} rounds ${(m.rounds / N).toFixed(1)}`);
console.log('faction    win%  VP  rule war bld  | VP sources');
for (const f of FS) console.log(f.padEnd(10), String(Math.round((m.wins[f] || 0) / N * 100)).padStart(4), String(Math.round(m.fin[f] / N)).padStart(4), (m.rule[f] / N).toFixed(1).padStart(4), (m.war[f] / N).toFixed(0).padStart(3), (m.bld[f] / N).toFixed(1).padStart(4), ' |', Object.entries(m.src[f] || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(', '));
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(m));
