// Online play. A game is its setup (factions, seed, options) plus a log of every human decision, in
// order. Every player's browser runs the same deterministic game and replays the log, so all of them
// reach the same board; bots run in every browser and choose alike, so they never need syncing.
//
// Two backends share one small API:
//  - Supabase (the real thing): tables games, seats and moves, live updates through Realtime.
//  - Local (?netlocal, for testing on one machine): localStorage plus BroadcastChannel between tabs.

const SUPABASE_URL = 'https://wawzcmfcglrexnbslzxz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_y-P7Ena-ue6O2XuhQ8R1LQ_-ZjVNt15'; // publishable: safe in the page, the database rules do the guarding

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0]).join('');

// A short checksum of the parts of the game every browser must agree on, sent with each move.
export function stateHash(s) {
  const key = JSON.stringify([s.turn, s.cur, s.rng, s.players.map((p) => [p.f, p.vp, p.hand.map((c) => c.id), p.items]), s.board.map((c) => [c.w, c.b, c.tok]), s.deck.length]);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

function loadScript(src) {
  return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error(`Couldn't load ${src}`)); document.head.appendChild(el); });
}

// ---------------- Supabase ----------------
async function supabaseBackend() {
  if (!window.supabase) await loadScript(new URL('../vendor/supabase.js', import.meta.url).href);
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'woodland-auth' } });
  const ok = (r) => { if (r.error) throw new Error(r.error.message); return r.data; };
  let uid = null;
  return {
    kind: 'supabase',
    async signIn() {
      const { data } = await sb.auth.getSession();
      if (data.session) { uid = data.session.user.id; return uid; }
      const r = await sb.auth.signInAnonymously();
      if (r.error) throw new Error(/anonymous/i.test(r.error.message) ? 'Anonymous sign-ins are switched off in Supabase (Authentication, Sign In / Providers).' : r.error.message);
      uid = r.data.user.id; return uid;
    },
    get uid() { return uid; },
    async createGame(g, seats) {
      const game = ok(await sb.from('games').insert({ code: g.code, ruleset: g.ruleset, opts: g.opts }).select().single());
      ok(await sb.from('seats').insert(seats.map((s) => ({ game_id: game.id, faction: s.faction, user_id: s.user_id || null, name: s.name || null }))));
      return game;
    },
    async gameByCode(code) { return ok(await sb.from('games').select('*').eq('code', code.toUpperCase()).maybeSingle()); },
    async game(id) { return ok(await sb.from('games').select('*').eq('id', id).single()); },
    async seats(id) { return ok(await sb.from('seats').select('*').eq('game_id', id)); },
    async takeSeat(id, faction, name) { ok(await sb.rpc('take_seat', { p_game: id, p_faction: faction, p_name: name })); },
    async leaveSeat(id) { ok(await sb.rpc('leave_seat', { p_game: id })); },
    async startGame(id, opts) { ok(await sb.from('games').update({ status: 'playing', opts, updated_at: new Date().toISOString() }).eq('id', id)); },
    async endGame(id) { await sb.from('games').update({ status: 'over' }).eq('id', id); },
    async moves(id, from = 0) { return ok(await sb.from('moves').select('seq, faction, answer, hash').eq('game_id', id).gte('seq', from).order('seq')); },
    async postMove(id, m) {
      const r = await sb.from('moves').insert({ game_id: id, seq: m.seq, faction: m.faction, answer: m.answer, hash: m.hash });
      if (r.error && r.error.code === '23505') return false; // someone else's move got there first: resync
      ok(r); return true;
    },
    async myGames() {
      const seats = ok(await sb.from('seats').select('game_id, faction').eq('user_id', uid));
      if (!seats.length) return [];
      const games = ok(await sb.from('games').select('*').in('id', seats.map((s) => s.game_id)).neq('status', 'over').order('updated_at', { ascending: false }).limit(10));
      return games.map((g) => ({ ...g, faction: seats.find((s) => s.game_id === g.id).faction }));
    },
    // Calls back on any change to this game's row, seats or moves.
    subscribe(id, on) {
      const ch = sb.channel(`game-${id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: `id=eq.${id}` }, (p) => on('game', p.new))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `game_id=eq.${id}` }, () => on('seats'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moves', filter: `game_id=eq.${id}` }, (p) => on('move', p.new))
        .subscribe();
      return () => sb.removeChannel(ch);
    },
  };
}

// ---------------- Local (testing in two tabs) ----------------
function localBackend() {
  const K = 'woodland-netlocal';
  const db = () => { try { return JSON.parse(localStorage.getItem(K)) || { games: [], seats: [], moves: [] }; } catch (_) { return { games: [], seats: [], moves: [] }; } };
  const put = (d) => localStorage.setItem(K, JSON.stringify(d));
  const bc = new BroadcastChannel('woodland-netlocal');
  const subs = new Set();
  const emit = (msg) => { bc.postMessage(msg); for (const f of subs) f(msg); };
  bc.onmessage = (e) => { for (const f of subs) f(e.data); };
  let uid = sessionStorage.getItem('woodland-netlocal-uid');
  return {
    kind: 'local',
    async signIn() { if (!uid) { uid = `u${(Math.random() * 1e9) | 0}`; sessionStorage.setItem('woodland-netlocal-uid', uid); } return uid; },
    get uid() { return uid; },
    async createGame(g, seats) {
      const d = db(); const game = { id: `g${Date.now()}`, code: g.code, host: uid, ruleset: g.ruleset, opts: g.opts, status: 'lobby', updated_at: new Date().toISOString() };
      d.games.push(game); for (const s of seats) d.seats.push({ game_id: game.id, faction: s.faction, user_id: s.user_id || null, name: s.name || null });
      put(d); return game;
    },
    async gameByCode(code) { return db().games.find((g) => g.code === code.toUpperCase()) || null; },
    async game(id) { return db().games.find((g) => g.id === id); },
    async seats(id) { return db().seats.filter((s) => s.game_id === id); },
    async takeSeat(id, faction, name) {
      const d = db(); const g = d.games.find((x) => x.id === id);
      if (!g || g.status !== 'lobby') throw new Error('game already started');
      for (const s of d.seats) if (s.game_id === id && s.user_id === uid) { s.user_id = null; s.name = null; }
      const s = d.seats.find((x) => x.game_id === id && x.faction === faction);
      if (!s || s.user_id) throw new Error('seat taken');
      s.user_id = uid; s.name = name; put(d); emit({ id, t: 'seats' });
    },
    async leaveSeat(id) { const d = db(); for (const s of d.seats) if (s.game_id === id && s.user_id === uid) { s.user_id = null; s.name = null; } put(d); emit({ id, t: 'seats' }); },
    async startGame(id, opts) { const d = db(); const g = d.games.find((x) => x.id === id); g.status = 'playing'; g.opts = opts; put(d); emit({ id, t: 'game', row: g }); },
    async endGame(id) { const d = db(); const g = d.games.find((x) => x.id === id); if (g) { g.status = 'over'; put(d); } },
    async moves(id, from = 0) { return db().moves.filter((m) => m.game_id === id && m.seq >= from).sort((a, b) => a.seq - b.seq); },
    async postMove(id, m) {
      const d = db(); if (d.moves.some((x) => x.game_id === id && x.seq === m.seq)) return false;
      const row = { game_id: id, ...m }; d.moves.push(row); put(d); emit({ id, t: 'move', row }); return true;
    },
    async myGames() { const d = db(); return d.games.filter((g) => g.status !== 'over' && d.seats.some((s) => s.game_id === g.id && s.user_id === uid)).map((g) => ({ ...g, faction: d.seats.find((s) => s.game_id === g.id && s.user_id === uid).faction })); },
    subscribe(id, on) { const f = (msg) => { if (msg.id === id) on(msg.t, msg.row); }; subs.add(f); return () => subs.delete(f); },
  };
}

let backend = null;
export async function getBackend() {
  if (!backend) backend = new URLSearchParams(location.search).has('netlocal') ? localBackend() : await supabaseBackend();
  return backend;
}
