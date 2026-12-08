// Offline play: registers the service worker (sw.js) and, once the game has settled, asks it to save
// every file a game might need, so the game opens and plays with no connection after one visit online.
// `?nosw` skips it (and is passed through by the worker untouched).

let state = { state: navigator.onLine ? 'none' : 'offline', done: 0, total: 0 };
const listeners = new Set();
export const offlineState = () => state;
export const onOffline = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => { for (const fn of listeners) { try { fn(state); } catch (_) { /* ignore */ } } };

const opus = (() => { try { return !!new Audio().canPlayType('audio/mp4; codecs="opus"'); } catch (_) { return false; } })();

export function startOffline() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:' || new URLSearchParams(location.search).has('nosw')) { state = { state: 'unsupported' }; emit(); return; }
  navigator.serviceWorker.addEventListener('message', (e) => {
    const d = e.data; if (!d || d.type !== 'offline') return;
    const was = state.state;
    state = { ...state, ...d };
    if (d.state === 'ready' && was === 'saving') try { localStorage.setItem('woodland-offline', '1'); } catch (_) { /* private mode */ }
    emit();
  });
  navigator.serviceWorker.register('./sw.js').then(async (reg) => {
    await navigator.serviceWorker.ready;
    const sw = reg.active || navigator.serviceWorker.controller;
    if (!sw) return;
    sw.postMessage({ type: 'status' });
    // Give the game's own loading the network first, then save the rest in the background.
    // Also hand over every file this page has already loaded: on the first visit they came in before the
    // worker took over, so it never saw them.
    const loaded = () => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && !/[?&]nosw/.test(u));
    const go = () => { if (navigator.onLine) sw.postMessage({ type: 'warm', opus, urls: loaded() }); };
    (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(() => setTimeout(go, 12000), { timeout: 20000 });
    window.addEventListener('online', go);
  }).catch(() => { state = { state: 'unsupported' }; emit(); });
  window.addEventListener('offline', () => { if (state.state !== 'unsupported') { state = { ...state, net: 'off' }; emit(); } });
  window.addEventListener('online', () => { state = { ...state, net: 'on' }; emit(); });
}

// One line for the menu.
export function offlineText(s = state) {
  if (s.state === 'unsupported') return 'Not available in this browser';
  if (s.state === 'saving') return `Saving for offline, ${Math.floor(100 * (s.done || 0) / Math.max(1, s.total || 1))}%`;
  if (s.state === 'ready') return s.net === 'off' ? 'Playing offline' : 'Ready, works with no connection';
  if (s.state === 'partial') return 'Mostly saved, finishes next time online';
  if (s.state === 'nolist') return 'Saves as you play (full save next time online)';
  return 'Getting ready';
}
