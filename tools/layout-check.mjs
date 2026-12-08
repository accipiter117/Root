// The campaign map's layout check (Dec 2026): starts a campaign in a headless browser, runs
// js/layoutcheck.js and lists every overlap between building spaces, token spots, names, type badges,
// roads and sea lanes, braziers, court figures, monster spots, the Great Gate and neighbouring
// settlements, across all 44 settlements. The same check runs in the browser console on any campaign
// board: `await __woodland.layoutCheck({ show: true })` (show draws it all over the map).
//   node tools/layout-check.mjs           overlaps and accepted ones (exit code 1 if any new overlap)
//   node tools/layout-check.mjs --near    near misses (under 12 map units apart) too
//   node tools/layout-check.mjs --water   the spots on the shore or the water
// Needs Playwright (https://playwright.dev); serves the repo itself, so no web server is needed.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = createRequire(import.meta.url)('playwright'); } catch (_) { try { pw = createRequire('/opt/node-tools/')('playwright'); } catch (__) { console.log('Playwright is needed: npm i -g playwright, or run the check from the console in the game.'); process.exit(2); } }
// Looked at and accepted (Dec 2026): the tightest corner of the map, where the last resort lets a token
// spot run under the very end of a neighbour's name (names are drawn over the pieces, so it still reads).
const ACCEPTED = [/token spot \d of Temple Isle <> name of Thanedd/, /token spot \d of Thanedd <> name of Kerack/];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.svg': 'image/svg+xml' };
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
await ctx.route('http://woodland.test/**', (r) => {
  let p = decodeURIComponent(new URL(r.request().url()).pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
});
const page = await ctx.newPage();
await page.addInitScript(() => { localStorage.setItem('woodland-prologue', 'off'); });
await page.goto('http://woodland.test/index.html?campaign');
await page.click('#btnStart');
await page.waitForFunction(() => window.__woodland && window.__woodland.pending && !document.body.classList.contains('mapwait'), null, { timeout: 120000 });
await page.waitForTimeout(1500); // the name font
const r = await page.evaluate(() => window.__woodland.layoutCheck());
await browser.close();
const acc = r.overlaps.filter((o) => ACCEPTED.some((re) => re.test(`${o.a} <> ${o.b}`)));
const bad = r.overlaps.filter((o) => !acc.includes(o));
console.log(`${r.spots} spots round 44 settlements: ${bad.length} overlaps, ${acc.length} accepted, ${r.near.length} near misses, ${r.water.length} on the shore or the water.`);
for (const o of bad) console.log(`  OVERLAP  ${o.a} and ${o.b} (${o.depth} in)`);
for (const o of acc) console.log(`  accepted ${o.a} and ${o.b} (${o.depth} in)`);
if (process.argv.includes('--near')) for (const o of r.near) console.log(`  near     ${o.a} and ${o.b} (${o.gap < 0 ? -o.gap + ' in' : o.gap + ' apart'})`);
if (process.argv.includes('--water')) for (const o of r.water) console.log(`  ${o.b.padEnd(12)} ${o.a}`);
process.exit(bad.length ? 1 : 0);
