// Naglfar and its portal: sheets in Atlas, the game module, the Forge project, a preview sheet and GIFs.
import { readFile, writeFile } from 'node:fs/promises';
const R = '/home/claude/repos/Atlas-latest/';
const O = '/home/claude/out/naglfar/';
const { prepare, renderUnit, sheetOf, toRGBA, spotsOf } = await import(R + 'forge/voxel/core/unit.js');
const { moduleEntry, gameModule } = await import(R + 'forge/voxel/core/module.js');
const { pngOf } = await import(R + 'tools/gen/png.mjs');
const { encodeGif } = await import(R + 'forge/core/gif.js');
const j = async (p) => JSON.parse(await readFile(R + p, 'utf8'));
const entries = []; const units = {};
for (const [id, key] of [['witcher-hunt-naglfar', 'naglfar'], ['witcher-hunt-naglfar-portal', 'naglfar-portal']]) {
  const m = await j(`forge/voxel/models/${id}.json`);
  const u = prepare(m, await j(`forge/voxel/templates/${m.template}.json`), await j(`forge/presets/packs/${m.pack}.json`), await j(`forge/voxel/parts/${m.template}.json`));
  const fr = renderUnit(u); // the portal's model has face: 1, so it always faces the viewer
  const { rows, index } = sheetOf(u, fr); index.image = `${id}.png`;
  const png = pngOf(toRGBA(rows, u.palette));
  await writeFile(R + `forge/voxel/sheets/${id}.png`, png); await writeFile(R + `forge/voxel/sheets/${id}.json`, JSON.stringify(index, null, 2) + '\n');
  const sp = spotsOf(u);
  const map = key === 'naglfar' ? { water: 'both', flying: false, deck: sp.deck, glow: sp.glow } : { water: 'both', glow: [sp.glow] };
  const e = moduleEntry(key, u, fr, index, png, { map }); entries.push(e); units[key] = { u, fr, index };
  console.log(key, 'body', e.body, 'png', Math.round(png.length / 1024), 'KB', 'anims', Object.keys(index.anims).map((a) => `${a}:${index.anims[a].length}`).join(' '));
}
const text = gameModule('The Wild Hunt: Naglfar', entries, { px: 8 });
await writeFile(O + 'voxel-naglfar.js', text);
console.log('module KB', Math.round(text.length / 1024));
// The Forge project: models, parts and template, the way the Woodland packs carry them.
const proj = { format: 'sprite-forge-voxel-project/1', title: 'Naglfar, the Wild Hunt\'s ship', text: 'The Sprite Forge 3D files these sprites were made from: the models (forge/voxel/models/), the parts they use (forge/voxel/parts/ghostship.json) and the template (forge/voxel/templates/ghostship.json). They are also in accipiter117/Atlas, where the workshop opens and edits them.', licence: 'Original art by the owner of Atlas, MIT',
  templates: { ghostship: await j('forge/voxel/templates/ghostship.json') }, parts: { ghostship: await j('forge/voxel/parts/ghostship.json') },
  models: { 'witcher-hunt-naglfar': await j('forge/voxel/models/witcher-hunt-naglfar.json'), 'witcher-hunt-naglfar-portal': await j('forge/voxel/models/witcher-hunt-naglfar-portal.json') } };
await writeFile(O + 'forge-project/naglfar.json', JSON.stringify(proj) + '\n');
// Preview sheet: the ship's idle in all eight facings, then a strip of every animation facing right, the portal at the end.
const BG = [150, 132, 106];
const img = (W, H) => ({ W, H, px: new Array(W * H).fill(null) });
const blit = (I, f, pal, X, Y) => f.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch === '.') continue; const xx = X + x; const yy = Y + y; if (xx >= 0 && yy >= 0 && xx < I.W && yy < I.H) I.px[yy * I.W + xx] = pal[ch]; } });
const N = units.naglfar; const P = units['naglfar-portal'];
const fw = 160; const fh = 116;
const order = ['idle', 'walk', 'arrive', 'depart', 'deploy', 'hurt', 'death'];
const cols = 14; const W = fw * cols; const H = fh * (1 + order.length) + 60;
const S = img(W, H);
for (let d = 0; d < 8; d++) blit(S, N.fr.idle[d][0], N.u.palette, d * fw * 1.5 + 10, 0);
order.forEach((a, r) => N.fr[a][1].forEach((f, i) => { if (i < cols) blit(S, f, N.u.palette, i * fw, fh * (r + 1)); }));
['idle', 'open', 'close'].forEach((a, r) => P.fr[a][1].forEach((f, i) => blit(S, f, P.u.palette, 10 + (r * 10 + i) * 44, fh * (1 + order.length) + 14)));
const toRGBAimg = (I) => { const data = new Uint8ClampedArray(I.W * I.H * 4); const cache = {}; I.px.forEach((c, i) => { let v = BG.concat(255); if (c) { if (!cache[c]) { if (c.startsWith('#')) { const n = parseInt(c.slice(1, 7), 16); cache[c] = [n >> 16, (n >> 8) & 255, n & 255, 1]; } else { const m = c.match(/[\d.]+/g).map(Number); cache[c] = [m[0], m[1], m[2], m[3] ?? 1]; } } const q = cache[c]; v = [0, 1, 2].map((k) => Math.round(q[k] * q[3] + BG[k] * (1 - q[3]))).concat(255); } data.set(v, i * 4); }); return { w: I.W, h: I.H, data }; };
{ const Z = 2; const big = img(S.W * Z, S.H * Z); for (let y = 0; y < big.H; y++) for (let x = 0; x < big.W; x++) big.px[y * big.W + x] = S.px[Math.floor(y / Z) * S.W + Math.floor(x / Z)]; await writeFile(O + 'naglfar-preview.png', pngOf(toRGBAimg(big))); }
// GIFs: one per animation facing right (the ship's, and the portal's three), and one of every facing sailing.
const gif = async (name, list, pal, w, h, delay, scale = 2) => {
  const frames = list.map((f) => { const I = img(w, h); blit(I, f, pal, 0, 0); return { width: w, height: h, pixels: I.px }; });
  await writeFile(O + `gif/${name}.gif`, encodeGif(frames, { delayMs: delay, scale, background: '#96846a' }));
};
const { mkdir } = await import('node:fs/promises'); await mkdir(O + 'gif', { recursive: true });
for (const a of order) { const list = N.fr[a][1]; const hold = N.index.anims[a].loop ? list : [...list, ...Array(6).fill(list[list.length - 1])]; await gif(`naglfar-${a}`, hold, N.u.palette, fw, fh, N.index.anims[a].ms, 2); }
for (const a of ['idle', 'open', 'close']) { const list = P.fr[a][1]; const hold = P.index.anims[a].loop ? list.concat(list) : [...list, ...Array(4).fill(list[list.length - 1])]; await gif(`naglfar-portal-${a}`, hold, P.u.palette, 40, 36, P.index.anims[a].ms, 4); }
// every facing sailing, side by side
{ const frames = []; for (let t = 0; t < 16; t++) { const I = img(fw * 4, fh * 2); for (let d = 0; d < 8; d++) blit(I, N.fr.walk[d][t % 8], N.u.palette, (d % 4) * fw, Math.floor(d / 4) * fh); frames.push({ width: I.W, height: I.H, pixels: I.px }); }
  await writeFile(O + 'gif/naglfar-facings.gif', encodeGif(frames, { delayMs: 110, scale: 1, background: '#96846a' })); }
console.log('done');
