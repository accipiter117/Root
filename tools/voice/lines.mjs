// Builds js/voicelines.js from the script in docs/voices.md, so the babble for each moment follows a
// real line's words. Run after editing the script: node tools/voice/lines.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const md = readFileSync(new URL('../../docs/voices.md', import.meta.url), 'utf8');
const out = {}; let f = null;
for (const line of md.split('\n')) {
  const h = line.match(/^###\s.*\((\w+)\)/); if (h) { f = h[1]; out[f] = {}; continue; }
  if (/^##\s/.test(line)) { f = null; continue; }
  const m = line.match(/^-\s*(\w+):\s*(.*)$/);
  if (f && m) { const said = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]); if (said.length) out[f][m[1]] = said; }
}
const body = `// Generated from docs/voices.md by tools/voice/lines.mjs. Don't edit by hand: edit the script and run it again.
// faction -> moment -> lines. voices.js babbles one of these, so the babble carries the line's rhythm.
export const LINES = ${JSON.stringify(out, null, 1)};
`;
writeFileSync(new URL('../../js/voicelines.js', import.meta.url), body);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${Object.values(v).flat().length}`).join(', '));
