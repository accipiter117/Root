// The voice lab: renders any voice line offline (no speakers needed) and measures it, so a voice can be
// checked and compared by numbers as well as by ear. Used by voice/lab.html, the Voice Forge's WAV
// download, and tools/voice/lab.py (Claude's headless runs: render everything, compare with a baseline).
//
// A spec: { group: 'voices'|'narrator'|'beasts', id, kind (a moment), text (words to follow), seed,
//   tuned (use this browser's Forge tuning, else the shipped voices), root (Root's animal), profile (an
//   explicit profile to use instead) }.
import { TABLES, SHIPPED, VOICE_DEFAULTS, applyTuning, sayAs, narrateAs, beastAs, rootVoice, seeded } from '../js/voices.js';

const SR = 44100;
function profileFor(spec) {
  if (spec.profile) return spec.profile;
  if (spec.group === 'narrator') return { ...VOICE_DEFAULTS, ...TABLES.narrator };
  if (spec.group === 'beasts') return { ...TABLES.beasts[spec.id] };
  let P = { ...VOICE_DEFAULTS, ...TABLES.voices[spec.id] };
  if (spec.root) P = rootVoice(P, spec.id);
  return P;
}

/** Render a line. Resolves to { pcm (mono Float32Array), stereo: [L, R], sr, text, metrics }. */
export async function render(spec) {
  let saved = null;
  if (!spec.tuned) { saved = true; applyTuning(null); }
  try {
    const ac = new OfflineAudioContext(2, SR * 14, SR);
    const P = profileFor(spec); let text = spec.text ?? null; let dur = 0;
    seeded(spec.seed ?? 1, () => {
      if (spec.group === 'beasts') dur = beastAs(ac, P, spec.kind || 'growl');
      else if (spec.group === 'narrator' || (text != null && !spec.kind)) { const stop = narrateAs(ac, P, text || ''); dur = stop.dur || 0; } else {
        dur = sayAs(ac, P, spec.kind || 'select', { text: text ?? undefined, faction: spec.group === 'voices' ? spec.id : undefined, at: 0 });
        text = sayAs.lastText;
      }
    });
    const buf = await ac.startRendering();
    const L = buf.getChannelData(0); const R = buf.getChannelData(1);
    let end = Math.min(L.length, Math.ceil((dur + 1.2) * SR)); // the room's tail rings on a little
    while (end > SR * 0.1 && Math.abs(L[end - 1]) < 1e-4 && Math.abs(R[end - 1]) < 1e-4) end--;
    const l = L.slice(0, end); const r = R.slice(0, end); const m = new Float32Array(end);
    for (let i = 0; i < end; i++) m[i] = (l[i] + r[i]) / 2;
    return { pcm: m, stereo: [l, r], sr: SR, text, metrics: measure(m, SR) };
  } finally {
    if (saved) { try { applyTuning(JSON.parse(localStorage.getItem('woodland-voice-tuning') || 'null')); } catch (_) { applyTuning(null); } }
  }
}

// ---------------- Measuring ----------------
function fft(re, im) { // in place, length a power of two
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len; const wr = Math.cos(a); const wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1; let ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j]; const ui = im[i + j]; const vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci; const vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -120);
const pct = (a, q) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };

/**
 * Numbers that describe how a line sounds: length; loudness; brightness (spectral centroid) and how much
 * sits above 2.5 kHz (hiss) or below 300 Hz (chest); the pitch (median, 10th and 90th percentile, range
 * in semitones); how much of it is voiced; syllables a second; and how much is pause.
 */
export function measure(x, sr = SR) {
  let peak = 0; let sum = 0; for (const v of x) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  const N = 2048; const hop = 1024; let wsum = 0; let cen = 0; let hi = 0; let lo = 0; let tot = 0;
  const re = new Float64Array(N); const im = new Float64Array(N);
  for (let s = 0; s + N <= x.length; s += hop) {
    let e = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); re[i] = x[s + i] * w; im[i] = 0; e += re[i] * re[i]; }
    if (e < 1e-7) continue;
    fft(re, im);
    let fe = 0; let fc = 0;
    for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; const f = k * sr / N; fe += p; fc += p * f; if (f > 2500) hi += p; if (f < 300) lo += p; tot += p; }
    cen += (fc / fe) * e; wsum += e;
  }
  // a 10 ms envelope for syllables and pauses
  const fr = Math.round(sr * 0.01); const env = [];
  for (let s = 0; s + fr <= x.length; s += fr) { let e = 0; for (let i = 0; i < fr; i++) e += x[s + i] * x[s + i]; env.push(Math.sqrt(e / fr)); }
  const emax = Math.max(1e-9, ...env);
  let first = env.findIndex((e) => e > emax * 0.05); let last = env.length - 1; while (last > 0 && env[last] < emax * 0.05) last--;
  if (first < 0) first = 0;
  const active = env.slice(first, last + 1);
  const sm = active.map((_, i) => (active[i - 2] || 0) * 0.1 + (active[i - 1] || 0) * 0.2 + active[i] * 0.4 + (active[i + 1] || 0) * 0.2 + (active[i + 2] || 0) * 0.1);
  let peaks = 0; let lastPk = -99;
  for (let i = 1; i < sm.length - 1; i++) if (sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > emax * 0.25 && i - lastPk >= 7) { peaks++; lastPk = i; }
  const pauses = active.filter((e) => e < emax * 0.06).length;
  // pitch by autocorrelation on 40 ms frames
  const W = Math.round(sr * 0.04); const f0s = []; let frames = 0;
  for (let s = 0; s + W <= x.length; s += Math.round(W / 2)) {
    let e = 0; for (let i = 0; i < W; i++) e += x[s + i] * x[s + i];
    if (Math.sqrt(e / W) < emax * 0.15) continue;
    frames++;
    let best = 0; let bl = 0;
    for (let lag = Math.floor(sr / 600); lag <= Math.ceil(sr / 55); lag++) {
      let c = 0; let n1 = 0; let n2 = 0;
      for (let i = 0; i + lag < W; i += 2) { c += x[s + i] * x[s + i + lag]; n1 += x[s + i] * x[s + i]; n2 += x[s + i + lag] * x[s + i + lag]; }
      const r = c / Math.sqrt(n1 * n2 + 1e-12); if (r > best) { best = r; bl = lag; }
    }
    if (best > 0.55) f0s.push(sr / bl);
  }
  const f10 = pct(f0s, 0.1); const f90 = pct(f0s, 0.9);
  const len = (last - first + 1) / 100;
  const r1 = (v) => Math.round(v * 10) / 10; const r2 = (v) => Math.round(v * 100) / 100;
  return {
    dur: r2(len),
    rms: r1(db(Math.sqrt(sum / Math.max(1, x.length)))), peak: r1(db(peak)),
    centroid: Math.round(cen / Math.max(1e-12, wsum)),
    hiss: r1((hi / Math.max(1e-12, tot)) * 100), chest: r1((lo / Math.max(1e-12, tot)) * 100),
    f0: Math.round(pct(f0s, 0.5)), f0lo: Math.round(f10), f0hi: Math.round(f90),
    range: f10 > 0 ? r1(12 * Math.log2(f90 / f10)) : 0,
    voiced: r1(frames ? (f0s.length / frames) * 100 : 0),
    sylps: r1(peaks / Math.max(0.1, len)), syl: peaks,
    pause: r1((pauses / Math.max(1, active.length)) * 100),
  };
}

/** A 16-bit stereo WAV file of a render, as a Blob. */
export function wav(r) {
  const [L, R] = r.stereo; const n = L.length; const b = new ArrayBuffer(44 + n * 4); const v = new DataView(b);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 2, true); v.setUint32(24, r.sr, true); v.setUint32(28, r.sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  return new Blob([b], { type: 'audio/wav' });
}

/** Every voice and moment, for a full report. */
export function allSpecs(seed = 7) {
  const out = [];
  for (const id of Object.keys(SHIPPED.voices)) for (const kind of Object.keys(TABLES.kinds)) out.push({ group: 'voices', id, kind, seed });
  out.push({ group: 'narrator', id: 'narrator', text: 'Gather round, friends, and fill my cup. You want the tale of the war?', seed });
  for (const id of Object.keys(SHIPPED.beasts)) for (const kind of Object.keys(TABLES.moments)) out.push({ group: 'beasts', id, kind, seed });
  return out;
}
