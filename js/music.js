// Background music: Matthew's tracks in audio/music/. The game opens with The War Table, then
// shuffles the rest (never the same track twice running, and never one Bohemian Alehouse straight
// after the other). The Victor's Dance plays only on the victory screen. Browsers won't start sound
// before the first click or key press, so the music waits for one. On/off is saved as woodland-music.
// Each track is the original (Opus in an .m4a) with an AAC copy for browsers that can't play Opus.
const DIR = 'audio/music/';
export const TRACKS = {
  war: { name: 'The War Table', file: 'the-war-table' },
  cards: { name: 'A Hand of Cards', file: 'a-hand-of-cards' },
  ale1: { name: 'Bohemian Alehouse', file: 'bohemian-alehouse', ale: true },
  ale2: { name: 'Bohemian Alehouse II', file: 'bohemian-alehouse-2', ale: true },
  victory: { name: "The Victor's Dance", file: 'the-victors-dance' },
};
const SHUFFLE = ['war', 'cards', 'ale1', 'ale2'];
const FULL = 0.6; const FADE = 1200;
// Music volume (0 to 1, saved as woodland-musicvol). Fades read it as they go, so the slider works mid-fade.
let vol = (() => { try { const v = parseFloat(localStorage.getItem('woodland-musicvol')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.75; } catch (_) { return 0.75; } })();
const VOL = () => FULL * vol;

let el = null; let cur = null; let started = false; let mode = 'game'; let listeners = []; let paused = false;
let on = (() => { try { return localStorage.getItem('woodland-music') !== '0'; } catch (_) { return true; } })();
const opus = (() => { try { return !!new Audio().canPlayType('audio/mp4; codecs="opus"'); } catch (_) { return false; } })();
const src = (k) => DIR + TRACKS[k].file + (opus ? '.m4a' : '.aac.m4a');
const tell = () => listeners.forEach((fn) => fn(nowPlaying()));

/** The next track of the shuffle: not the one just played, and no Alehouse after an Alehouse. */
export function nextTrack(last, rnd = Math.random) {
  const ok = SHUFFLE.filter((k) => k !== last && !(TRACKS[last] && TRACKS[last].ale && TRACKS[k].ale));
  return ok[Math.floor(rnd() * ok.length)];
}

function fadeTo(a, to, ms, done) {
  const from = a.volume; const t0 = performance.now();
  const step = (now) => { const t = Math.min(1, (now - t0) / ms); const end = typeof to === 'function' ? to() : to; a.volume = Math.min(1, Math.max(0, from + (end - from) * t)); if (t < 1) requestAnimationFrame(step); else if (done) done(); };
  requestAnimationFrame(step);
}
export function musicVolume() { return vol; }
export function setMusicVolume(v) {
  vol = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('woodland-musicvol', String(vol)); } catch (_) { /* ignore */ }
  if (el && !paused) el.volume = Math.min(1, VOL());
}
function playTrack(k, loop = false) {
  const old = el;
  if (old) fadeTo(old, 0, FADE, () => { old.pause(); old.src = ''; });
  cur = k; paused = false; tell();
  if (!on || !started) { el = null; return; }
  const a = new Audio(src(k)); a.loop = loop; a.volume = 0; el = a;
  a.addEventListener('ended', () => { if (el === a && mode === 'game') playTrack(nextTrack(k)); });
  a.play().then(() => fadeTo(a, VOL, FADE)).catch(() => { /* blocked until a click; start() retries */ });
}

/** Call once on page load: the music starts at the first click or key press. */
export function initMusic() {
  cur = 'war';
  const go = () => { if (started) return; started = true; if (on) playTrack(cur, mode === 'victory'); window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); };
  window.addEventListener('pointerdown', go, true); window.addEventListener('keydown', go, true);
}
/** The victory screen: The Victor's Dance, looping while it's open. */
export function victoryMusic() { mode = 'victory'; playTrack('victory', true); }
/** Back to the shuffle (a new game, or a replay). */
export function gameMusic() { if (mode === 'game') return; mode = 'game'; playTrack(nextTrack('victory')); }
export function musicOn() { return on; }
export function setMusic(v) {
  on = v; try { localStorage.setItem('woodland-music', v ? '1' : '0'); } catch (_) { /* ignore */ }
  if (!v) { if (el) { const a = el; el = null; fadeTo(a, 0, 400, () => a.pause()); } tell(); return; }
  started = true; playTrack(mode === 'victory' ? 'victory' : cur || 'war', mode === 'victory');
}
/** Pause or carry on with the track playing. */
export function togglePause() {
  if (!on) return;
  if (!started) { started = true; paused = false; playTrack(cur || 'war', mode === 'victory'); return; }
  paused = !paused;
  if (el) { if (paused) el.pause(); else el.play().catch(() => {}); } else if (!paused) playTrack(cur || 'war', mode === 'victory');
  tell();
}
export const isPaused = () => paused || !started;
/** Skip to the next track of the shuffle (from the victory screen too). */
export function nextSong() { if (!on) return; started = true; mode = 'game'; playTrack(nextTrack(cur)); }
/** The name of the track playing (or queued, before the first click), or '' when the music is off. */
export function nowPlaying() { return on && cur ? TRACKS[cur].name : ''; }
export function onMusicChange(fn) { listeners.push(fn); }
