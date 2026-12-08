// Offline play (Dec 2026, Matthew). The service worker keeps a copy of the game in the browser so it
// opens and plays with no connection once it has been visited online.
//
// - Code (js, css, html) is network first: online you always get the newest files (so no hard refresh
//   is needed after an update), and the copy is refreshed as you play; offline the copy is used.
// - Heavy files that rarely change (music, dice, fonts, pictures) are cache first.
// - "warm": the page asks for everything else to be saved in the background. The file list and each
//   file's fingerprint come from the GitHub tree of the repo, so a file is only fetched again when it
//   has changed, and files no game uses (docs, tools, Forge projects, previews) are left out.
// - Online play (Supabase) and anything on another site go straight to the network.

const CACHE = 'woodland-files';
const META = 'woodland-meta';
const REPO = 'accipiter117/Root';
const BRANCH = 'main';
const ASSET = /\.(m4a|mp3|ttf|otf|woff2?|png|jpg|webp|svg|ico)$/i;
const KEEP = /\.(js|css|html|webmanifest|m4a|mp3|ttf|otf|woff2?|png)$/i;
const SKIP = /^(docs|tools|test|preview|supabase|\.github|node_modules)\/|forge|README|-sheet\.png$|preview|\.json$|^package/i;
const NET_WAIT = 6000; // a slow connection falls back to the saved copy after this long

const base = new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest'])).catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function put(req, res) {
  if (!res || res.status !== 200 || res.type === 'opaque') return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
}
const keyOf = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

// Network first, with the saved copy if the network fails or takes too long.
async function networkFirst(req, key) {
  const saved = caches.match(key, { ignoreSearch: true });
  try {
    const net = fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' }));
    const res = await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('slow')), NET_WAIT))]);
    if (res.ok) put(key, res);
    return res;
  } catch (err) {
    const r = await saved;
    if (r) return r;
    if (req.mode === 'navigate') { const home = await caches.match(base + 'index.html'); if (home) return home; }
    throw err;
  }
}

// Cache first for big files; answers range requests from the saved copy, as audio elements ask for them.
async function cacheFirst(req, key) {
  let r = await caches.match(key);
  if (!r) {
    const res = await fetch(new Request(key, { credentials: 'same-origin' }));
    if (res.ok && res.status === 200) { put(key, res.clone()); r = res; } else return res;
  }
  const range = req.headers.get('range');
  if (!range) return r;
  const buf = await r.clone().arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const size = buf.byteLength;
  let start = m && m[1] ? +m[1] : 0; let end = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream',
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !req.url.startsWith(base)) return;
  if (url.searchParams.has('nosw')) return;
  const key = keyOf(req.url);
  e.respondWith(ASSET.test(url.pathname) ? cacheFirst(req, key) : networkFirst(req, key));
});

// ---------------- Saving everything for offline ----------------
let warming = null;
async function tell(msg) { for (const c of await self.clients.matchAll()) c.postMessage(msg); }

// Files the page has already loaded, saved if missing (the first visit loads before the worker runs).
async function keepLoaded(urls) {
  const files = await caches.open(CACHE);
  for (const u of urls || []) {
    if (!u.startsWith(base) || SKIP.test(u.slice(base.length))) continue;
    const key = keyOf(u);
    if (await files.match(key)) continue;
    try { const r = await fetch(new Request(key, { credentials: 'same-origin' })); if (r.ok && r.status === 200) await files.put(key, r); } catch (_) { /* offline */ }
  }
}

async function warm(opus, urls) {
  await keepLoaded(urls);
  let list;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`, { cache: 'no-cache' });
    if (!r.ok) throw new Error('tree ' + r.status);
    list = (await r.json()).tree.filter((t) => t.type === 'blob' && KEEP.test(t.path) && !SKIP.test(t.path) && !/\.md$/i.test(t.path));
  } catch (_) { await tell({ type: 'offline', state: 'nolist' }); return; }
  // Only the music format this browser plays: Opus, or the AAC copy.
  list = list.filter((t) => !t.path.startsWith('audio/music/') || (opus ? !t.path.endsWith('.aac.m4a') : t.path.endsWith('.aac.m4a')));
  const meta = await caches.open(META);
  const shas = await (await meta.match('shas'))?.json().catch(() => ({})) || {};
  const files = await caches.open(CACHE);
  const todo = [];
  for (const t of list) {
    const key = base + t.path;
    if (shas[t.path] === t.sha && await files.match(key)) continue;
    todo.push(t);
  }
  const total = list.length; let done = total - todo.length;
  await tell({ type: 'offline', state: todo.length ? 'saving' : 'ready', done, total });
  let i = 0; let failed = 0;
  async function worker() {
    while (i < todo.length) {
      const t = todo[i++];
      try {
        const res = await fetch(new Request(base + t.path, { cache: 'no-cache', credentials: 'same-origin' }));
        if (res.ok) { await files.put(base + t.path, res); shas[t.path] = t.sha; } else failed++;
      } catch (_) { failed++; }
      done++;
      if (done % 8 === 0) tell({ type: 'offline', state: 'saving', done, total });
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  await meta.put('shas', new Response(JSON.stringify(shas), { headers: { 'Content-Type': 'application/json' } }));
  await tell({ type: 'offline', state: failed ? 'partial' : 'ready', done, total, failed });
}

self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'warm') { if (!warming) warming = warm(!!d.opus, d.urls).finally(() => { warming = null; }); e.waitUntil(warming); }
  if (d.type === 'status') e.waitUntil((async () => { const s = await (await caches.open(META)).match('shas'); await tell({ type: 'offline', state: s ? 'ready' : 'none' }); })());
});
