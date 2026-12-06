// Unit voices. Soldiers answer when you tap them and mutter when they're sent somewhere, shout as
// they attack, grunt when hit. Until real recordings exist, every line is synthesised babble (like
// The Sims): a buzzing voice through two vowel formants, with a little hiss for the consonants,
// shaped per faction (pitch, speed, rasp, lilt). Real clips can replace it one faction and moment at
// a time: list them in CLIPS (see docs/voices.md) and drop the files in audio/voices/.
//
import { LINES } from './voicelines.js';

// Presentation only: nothing here touches the game state, and it uses its own random numbers.

// Each faction's voice. pitch: Hz; syl: seconds a syllable; rough: rasp (0 to 1); vib: vibrato depth;
// form: formant scale (bigger is a smaller throat); lilt: how much the pitch wanders; say: syllables.
const PROFILES = {
  marquise: { pitch: 112, syl: 0.105, rough: 0.12, vib: 0.012, form: 1.0, lilt: 0.08, say: 1.0 }, // Nilfgaard: clipped and precise
  eyrie: { pitch: 96, syl: 0.13, rough: 0.35, vib: 0.02, form: 0.94, lilt: 0.14, say: 1.0 }, // Redania: gruff soldiery
  alliance: { pitch: 150, syl: 0.14, rough: 0.08, vib: 0.035, form: 1.1, lilt: 0.28, say: 1.1 }, // Scoia'tael: lilting
  vagabond: { pitch: 84, syl: 0.17, rough: 0.45, vib: 0.01, form: 0.9, lilt: 0.08, say: 0.8 }, // the Witcher: a few low words
  guilds: { pitch: 132, syl: 0.085, rough: 0.1, vib: 0.02, form: 1.12, lilt: 0.2, say: 1.5 }, // Guilds: quick, nasal chatter
  church: { pitch: 118, syl: 0.2, rough: 0.06, vib: 0.05, form: 1.0, lilt: 0.06, say: 0.9 }, // Church: intoned
  mahakam: { pitch: 90, syl: 0.09, rough: 0.4, vib: 0.015, form: 0.86, lilt: 0.18, say: 1.3 }, // Mahakam: grumbling
  skellige: { pitch: 104, syl: 0.14, rough: 0.3, vib: 0.025, form: 0.95, lilt: 0.35, say: 1.1 }, // Skellige: boisterous
};
// Root's animals: the same characters, smaller and squeakier.
const ROOT_K = { marquise: 1.9, eyrie: 2.2, alliance: 2.6, vagabond: 1.7 };

// What each moment sounds like. n: syllables [min, max]; up/down: pitch at the start and end;
// loud: volume; fast: speed; crowd: extra voices joining in; q: ends on a question.
const KINDS = {
  select: { n: [2, 3], up: 1.0, down: 1.14, loud: 0.85, fast: 0.95, q: true },
  annoyed: { n: [7, 10], up: 1.15, down: 1.28, loud: 0.95, fast: 1.2 },
  march: { n: [3, 5], up: 1.08, down: 0.86, loud: 0.9, fast: 1 },
  attack: { n: [3, 4], up: 1.25, down: 1.1, loud: 1.0, fast: 0.85, crowd: 2, long: 2.4 },
  defend: { n: [2, 3], up: 1.15, down: 0.95, loud: 0.95, fast: 1, crowd: 1, long: 1.6 },
  build: { n: [3, 5], up: 1.0, down: 0.88, loud: 0.8, fast: 0.95 },
  recruit: { n: [3, 4], up: 1.1, down: 1.0, loud: 0.85, fast: 1, crowd: 1 },
  explore: { n: [2, 3], up: 0.95, down: 1.1, loud: 0.75, fast: 0.8, q: true },
  alarm: { n: [3, 4], up: 1.35, down: 1.2, loud: 1.0, fast: 1.15, long: 1.5 },
  hurt: { n: [1, 2], up: 1.2, down: 0.7, loud: 0.95, fast: 0.85, grunt: true },
};

// Recorded lines, once they exist: 'ruleset:faction:kind' -> number of takes, played from
// audio/voices/<ruleset>/<faction>/<kind>-<take>.m4a. Empty means everything is babble.
export const CLIPS = {};

const VOWELS = [[730, 1090], [530, 1840], [300, 2290], [570, 840], [300, 870], [500, 1500], [660, 1700]];

let ctx = null; let out = null; let noise = null; let master = null;
let vol = (() => { try { const v = parseFloat(localStorage.getItem('woodland-voicevol')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8; } catch (_) { return 0.8; } })();
export const spoken = {}; // lines said, by kind (for tests)
const last = {}; let busy = 0; let tapAt = -1; let taps = 0; let tapT = 0;
let rand = Math.random; // swapped for a seeded stream by seeded(), so the Voice Forge can replay the same line
const rnd = (a, b) => a + rand() * (b - a);
/** Run fn with a seeded random stream, so a line can be heard again exactly (the Voice Forge's A/B). */
export function seeded(seed, fn) {
  let a = (seed >>> 0) || 1; const old = rand;
  rand = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { rand = old; }
}

export function voiceVolume() { return vol; }
export function setVoiceVolume(v) {
  vol = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('woodland-voicevol', String(vol)); } catch (_) { /* ignore */ }
  if (out && ctx) out.gain.setTargetAtTime(vol, ctx.currentTime, 0.02);
}

// The room's echo: 0.7 s of decaying noise, darker as it fades (a wood-panelled room, not a hall).
function voiceRoom(ac) {
  const sr = ac.sampleRate; const len = Math.floor(sr * 0.7); const b = ac.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < len; i++) { const t = i / len; const a = Math.pow(1 - t, 3); const k = 0.5 - 0.42 * t; lp += (Math.random() * 2 - 1 - lp) * k; d[i] = lp * a * (i < sr * 0.012 ? i / (sr * 0.012) : 1); }
  }
  return b;
}
function setup(ac) {
  if (ctx === ac) return;
  ctx = ac; out = ctx.createGain(); out.gain.value = vol;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.2;
  // A small warm room (a short soft reverb) and a gentle top cut, so the voices sound spoken
  // somewhere rather than piped straight out of an oscillator.
  const soft = ctx.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 3800; soft.gain.value = -6;
  const room = ctx.createConvolver(); room.buffer = voiceRoom(ctx);
  const wet = ctx.createGain(); wet.gain.value = 0.16; const dry = ctx.createGain(); dry.gain.value = 0.92;
  out.connect(soft); soft.connect(dry).connect(comp); soft.connect(room).connect(wet).connect(comp);
  comp.connect(ctx.destination); master = comp;
  const len = ctx.sampleRate; noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}

// One speaker saying one line. Returns how long it lasts, in seconds.
// A softer, more human babble (Dec 2026; the first version buzzed like a keyboard synth): a glottal
// pulse (harmonics falling away steeply, not a raw sawtooth) with breath mixed in, through three
// vowel formants and a warm low path; the pitch glides through the phrase with a little jitter
// instead of stepping per syllable; syllables swell and fade and run together within a word; the
// consonants are stops (a short silence), hums (m, n) and glides (l, r), with no hissing (it
// sounded like scuffing); and the whole voice sits in a small warm room (voiceRoom()).
// Settings every voice can tune in the Voice Forge (voice/). The defaults are how every voice sounded
// before the Forge, so a profile that leaves them out is unchanged. chest: the warm low path; bright:
// the upper formants; vibRate: tremble speed (Hz); jitter: uneven wobble; word: most syllables in a
// word; gap: pause between words; drawl: last syllable's length; range: how far a line rises and falls;
// glide: how slowly the pitch slides (s); stress: lean on a word's first syllable; vowels: weights for
// the eight vowels (VOWEL_NAMES); cons: shares of stops, hums, glides and open (no consonant).
// Overall speed of every voice (Matthew, Dec 2026: a little brisker everywhere). Syllables, the pauses
// between words (which follow the syllable length) and the narrator's breaths are all this much quicker.
export const CADENCE = 1.15;
export const VOICE_DEFAULTS = { level: 1, breath: 0.1, chest: 0.22, bright: 1, vibRate: 5.4, jitter: 0.06, word: 3, gap: 1, drawl: 1, range: 1, glide: 0.07, stress: 1.05, vowels: [1, 1, 1, 1, 1, 1, 1, 1], cons: [0.35, 0.25, 0.22, 0.18] };
export const VOWEL_NAMES = ['ah', 'eh', 'ih', 'aw', 'oh', 'uh', 'a', 'er'];
const pickW = (w) => { let tot = 0; for (const x of w) tot += Math.max(0, x); if (tot <= 0) return Math.floor(rand() * w.length); let r = rand() * tot; for (let i = 0; i < w.length; i++) { r -= Math.max(0, w[i]); if (r < 0) return i; } return w.length - 1; };
const VOWEL3 = [[730, 1090, 2440], [530, 1840, 2480], [390, 1990, 2550], [570, 840, 2410], [440, 1020, 2240], [500, 1500, 2500], [660, 1700, 2400], [490, 1350, 1690]];
let GLOTTAL = null; let GLOTTAL_CTX = null;
function glottal() {
  if (GLOTTAL && GLOTTAL_CTX === ctx) return GLOTTAL;
  const N = 48; const re = new Float32Array(N); const im = new Float32Array(N);
  for (let n = 1; n < N; n++) im[n] = 1 / Math.pow(n, 1.55); // about -9 dB an octave: a voice, not a buzz
  GLOTTAL = ctx.createPeriodicWave(re, im); GLOTTAL_CTX = ctx; return GLOTTAL;
}
// ---------------- What a line says: a plan of syllables ----------------
// A plan is a list of syllables, each { v: vowel (index into VOWEL3), c: the consonant before it
// ('stop', 'hum', 'glide' or null), w: first syllable of a word, e: last syllable of a word, s: stressed,
// p: a pause after it (s) }. randomPlan() makes babble of the length a moment asks for; textPlan() reads
// it from real words, so a line carries their rhythm: one syllable per vowel group, stress on the
// first syllable of a word (little words like "the" and "of" left light), the vowels and consonants
// taken from the letters, and pauses at commas and full stops.
const LIGHT = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'and', 'or', 'but', 'for', 'as', 'is', 'it', 'by', 'my', 'your', 'our', 'their', 'his', 'her', 'its', 'with', 'from', 'be', 'are', 'was', 'were', 'i', 'we', 'you', 'he', 'she', 'they', 'em', "'em", 'up', 'so', 'if', 'not', 'no', 'me', 'us', 'them', 'that', 'this', 'than', 'then', 'into', 'own']);
function letterVowel(g) { // which of VOWEL_NAMES a written vowel group sounds most like
  if (/^(oo|ou|u)$/.test(g) && g !== 'u') return 4; // oh (put, could)
  if (/ee|ea|ie|ei|i|y/.test(g) && !/ai|ay/.test(g)) return 2; // ih
  if (/ai|ay|e/.test(g)) return 1; // eh
  if (/au|aw|o/.test(g)) return 3; // aw
  if (/u/.test(g)) return 5; // uh
  return rand() < 0.5 ? 0 : 6; // ah or a
}
function onsetKind(cl) { // the consonant before a vowel, by the sound class of its letters
  if (!cl) return null;
  const c = cl[cl.length - 1];
  if ('mn'.includes(c)) return 'hum';
  if ('lrwy'.includes(c)) return 'glide';
  return 'stop'; // p t k b d g c q j x, and the hissing ones (s f h z v th sh) as soft stops: no hiss
}
function wordSyllables(w) {
  const x = w.toLowerCase().replace(/[^a-z']/g, '').replace(/'/g, '');
  if (!x) return [];
  let body = x;
  if (body.length > 3 && /[^aeiouy]e$/.test(body) && !/le$/.test(body)) body = body.slice(0, -1); // silent e
  if (/[^aeiouy]ed$/.test(body) && !/[td]ed$/.test(body)) body = body.slice(0, -2) + 'd'; // marched
  const parts = []; const re = /([^aeiouy]*)([aeiouy]+)/g; let m;
  while ((m = re.exec(body))) {
    let g = m[2]; let on = m[1];
    if (g === 'er' || (g === 'e' && body[re.lastIndex] === 'r')) g = 'er';
    parts.push({ on, g });
  }
  if (!parts.length) parts.push({ on: body, g: 'uh' });
  return parts;
}
function textPlan(text, P) {
  const plan = [];
  const toks = text.replace(/[“”"]/g, '').split(/\s+/).filter(Boolean);
  toks.forEach((tok) => {
    const syl = wordSyllables(tok); if (!syl.length) return;
    const light = LIGHT.has(tok.toLowerCase().replace(/[^a-z']/g, ''));
    syl.forEach((q, i) => {
      // the letters suggest a vowel; the voice's accent weights pull it towards its own sounds
      const lv = q.g === 'er' ? 7 : letterVowel(q.g);
      const acc = P.vowels; const mean = (acc.reduce((a2, b2) => a2 + Math.max(0, b2), 0) / acc.length) || 1;
      const v = rand() < 0.75 * Math.min(1, Math.max(0, acc[lv]) / mean) ? lv : pickW(acc);
      plan.push({ v, c: onsetKind(q.on), w: i === 0, e: i === syl.length - 1, s: i === 0 && !light && syl.length >= 1, p: 0 });
    });
    const last = plan[plan.length - 1];
    if (/[,;:]$/.test(tok)) last.p = 0.16; else if (/[.!?]$/.test(tok)) last.p = 0.3; else if (/[—–-]$/.test(tok)) last.p = 0.12;
  });
  return plan;
}
function randomPlan(P, K) {
  const n = Math.max(1, Math.round(rnd(K.n[0], K.n[1] + 0.99) * (K.grunt ? 1 : P.say) - 0.49));
  const wmax = Math.max(1, Math.round(P.word)); const plan = [];
  let inWord = 0; let wordLen = 1 + Math.floor(rand() * wmax);
  for (let i = 0; i < n; i++) {
    const c = P.cons; const ct = Math.max(0.0001, c[0] + c[1] + c[2] + c[3]); const r = rand() * ct;
    const kind = r < c[0] ? 'stop' : r < c[0] + c[1] ? 'hum' : r < c[0] + c[1] + c[2] ? 'glide' : null;
    const e = inWord + 1 >= wordLen || i === n - 1;
    plan.push({ v: pickW(P.vowels), c: kind, w: inWord === 0, e, s: inWord === 0, p: 0 });
    inWord++; if (e) { inWord = 0; wordLen = 1 + Math.floor(rand() * wmax); }
  }
  return plan;
}
/** How many syllables a piece of text comes to (tests and the lab). */
export function syllablesIn(text) { return textPlan(text, VOICE_DEFAULTS).length; }

// One speaker saying one line. plan: syllables (see above), or null for babble of the moment's length.
// Returns how long it lasts, in seconds.
function utter(P0, K, at, pan, level, shift, dest = out, plan0 = null) {
  const P = { ...VOICE_DEFAULTS, ...P0 };
  const plan = plan0 || randomPlan(P, K);
  const n = plan.length;
  const kUp = 1 + (K.up - 1) * P.range; const kDown = 1 + (K.down - 1) * P.range;
  const sylLen = (P.syl * 1.45) / (K.fast * CADENCE);
  const f0 = P.pitch * shift; const form = P.form;
  const breath = P.breath + P.rough * 0.22; // how airy the voice is
  // The voice source: a glottal tone with a slow tremble (vibrato) and an uneven wobble (jitter).
  const osc = ctx.createOscillator(); osc.setPeriodicWave(glottal()); osc.frequency.value = f0 * kUp;
  const vib = ctx.createOscillator(); vib.frequency.value = P.vibRate * rnd(0.85, 1.15);
  const vibAmt = ctx.createGain(); vibAmt.gain.value = f0 * P.vib * 0.7; vib.connect(vibAmt).connect(osc.frequency);
  const jit = ctx.createBufferSource(); jit.buffer = noise; jit.loop = true; jit.loopStart = rand() * 0.5;
  const jitLp = ctx.createBiquadFilter(); jitLp.type = 'lowpass'; jitLp.frequency.value = 18;
  const jitAmt = ctx.createGain(); jitAmt.gain.value = f0 * P.jitter; jit.connect(jitLp).connect(jitAmt).connect(osc.frequency);
  const voiced = ctx.createGain(); voiced.gain.value = 0.55; osc.connect(voiced);
  const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true; air.loopStart = rand() * 0.5;
  const airAmt = ctx.createGain(); airAmt.gain.value = breath * 0.5; air.connect(airAmt);
  const src = ctx.createGain(); voiced.connect(src); airAmt.connect(src);
  // Three formants in parallel, plus a warm low path so the voice has a chest, not just a nose.
  const F = [6, 11, 14].map((q) => { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; return f; });
  const FG = [1, 0.55 * P.bright, 0.22 * P.bright].map((g) => { const x = ctx.createGain(); x.gain.value = g; return x; });
  const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 420 * form; warm.Q.value = 0.5;
  const warmG = ctx.createGain(); warmG.gain.value = P.chest;
  const mix = ctx.createGain();
  F.forEach((f, i) => { src.connect(f).connect(FG[i]).connect(mix); });
  src.connect(warm).connect(warmG).connect(mix);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600 * form; lp.Q.value = 0.4;
  const env = ctx.createGain(); env.gain.value = 0;
  mix.connect(lp).connect(env);
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const tail = ctx.createGain(); tail.gain.value = level * K.loud * 11 * (K.grunt ? 1.6 : 1) * P.level;
  env.connect(tail);
  if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); tail.connect(panner).connect(dest); } else tail.connect(dest);

  const setV = (v, t, tc) => { F.forEach((f, i) => f.frequency.setTargetAtTime(v[i] * form, t, tc)); };
  setV(VOWEL3[5], at, 0.01);
  let t = at;
  const total = n * sylLen;
  for (let i = 0; i < n; i++) {
    const sy = plan[i]; const last1 = i === n - 1;
    const len = sylLen * rnd(0.8, 1.25) * (sy.s ? 1.08 : 0.94) * (last1 && K.long ? K.long : 1) * (last1 ? P.drawl : 1) * (K.grunt ? 1.8 : 1);
    const k = Math.min(1, (t - at) / Math.max(0.01, total)); // how far through the line
    const stress = sy.s ? P.stress : 1 - (P.stress - 1) * 0.6; // stressed syllables lift
    let p = f0 * (kUp + (kDown - kUp) * k) * stress * (1 + rnd(-P.lilt, P.lilt) * 0.35);
    if (K.q && last1) p *= 1.1;
    const v = VOWEL3[sy.v];
    const peak = (sy.s ? 0.2 : 0.16) * rnd(0.9, 1.08);
    if (!K.grunt && sy.c) { // the consonant before the vowel
      if (sy.c === 'stop') { // p, t, k, b, d, g (a short silence; noise bursts and hisses read as scuffing)
        env.gain.setTargetAtTime(0.0, t, 0.008);
        t += rnd(0.03, 0.05);
      } else if (sy.c === 'hum') { // m, n (low and closed)
        setV([260, 1000, 2300], t, 0.015); env.gain.setTargetAtTime(peak * 0.38, t, 0.02);
        t += rnd(0.045, 0.07);
      } else { // l, r, w, y (the formants slide into the vowel)
        setV([380, rand() < 0.5 ? 1100 : 1300, 2000], t, 0.015);
        t += rnd(0.03, 0.05);
      }
    }
    // The vowel: formants glide into place, the voice swells and eases off; the pitch glides there too.
    setV(v, t, 0.035);
    osc.frequency.setTargetAtTime(p, t, P.glide);
    if (K.grunt) osc.frequency.setTargetAtTime(p * 0.65, t + len * 0.3, len * 0.4);
    else if (last1 && K.q) osc.frequency.setTargetAtTime(p * 1.16, t + len * 0.35, len * 0.35);
    else if (last1 || sy.p >= 0.3) osc.frequency.setTargetAtTime(p * 0.9, t + len * 0.4, len * 0.5); // lines settle at the end
    env.gain.setTargetAtTime(peak, t, 0.035);
    env.gain.setTargetAtTime(peak * 0.7, t + len * 0.5, 0.08);
    if (sy.e || last1) { // between words the voice nearly stops; inside a word it only dips
      env.gain.setTargetAtTime(0, t + len * 0.85, last1 ? 0.07 : 0.03);
      t += len + rnd(0.03, 0.08) * (K.fast > 1.15 ? 0.5 : 1) * P.gap + (sy.p || 0) * (P.gap * 0.5 + 0.5);
    } else {
      env.gain.setTargetAtTime(peak * 0.35, t + len * 0.85, 0.03);
      t += len;
    }
  }
  const end = t + 0.35;
  for (const node of [osc, vib, jit, air]) { node.start(at); node.stop(end); }
  return end - at;
}

function playClip(rule, f, kind, pan) {
  const takes = CLIPS[`${rule}:${f}:${kind}`];
  if (!takes) return false;
  try {
    const a = new Audio(`audio/voices/${rule}/${f}/${kind}-${1 + Math.floor(Math.random() * takes)}.m4a`);
    a.volume = Math.min(1, vol); void pan; a.play().catch(() => {});
  } catch (_) { return false; }
  return true;
}

/**
 * A voice line. ac: the AudioContext (null while sound is off or not yet allowed); f: the faction;
 * kind: a KINDS key; o.pan: -1 (left of screen) to 1 (right); o.quiet: a bot (softer, and only
 * now and then); o.rule: 'root' or 'witcher'.
 */
export function say(ac, f, kind, o = {}) {
  if (!ac || vol <= 0) return;
  const P0 = PROFILES[f]; const K = KINDS[kind];
  if (!P0 || !K) return;
  const now = ac.currentTime;
  if (o.quiet && Math.random() > 0.45) return; // bots speak now and then
  const gap = kind === 'hurt' || kind === 'defend' ? 0.5 : 1.1;
  if (last[f] !== undefined && now - last[f] < gap) return; // the same faction doesn't talk over itself
  if (busy >= 3) return;
  last[f] = now; spoken[kind] = (spoken[kind] || 0) + 1;
  if (playClip(o.rule || 'witcher', f, kind, o.pan || 0)) return;
  const P = o.rule === 'root' && ROOT_K[f] ? rootVoice(P0, f) : P0;
  const dur = sayAs(ac, P, kind, { ...o, faction: f });
  busy++; setTimeout(() => { busy--; }, dur * 1000);
}
/** Root's animal version of a voice. */
export function rootVoice(P0, f) { return { ...P0, pitch: P0.pitch * (ROOT_K[f] || 1), form: P0.form * 1.3 }; }
/** One line in voice P for moment kind, with no turn-taking (the game's say() and the Voice Forge). Returns its length (s). */
// o.text: the words to follow; else a line from the script for o.faction and the moment (LINES); else
// babble of the moment's length. o.at: when to start (default now). Returns the line's length (s).
export function sayAs(ac, P, kind, o = {}) {
  const K0 = KINDS[kind]; if (!ac || !P || !K0) return 0;
  setup(ac);
  const pool = o.faction && LINES[o.faction] && LINES[o.faction][kind];
  const text = o.text != null ? o.text : pool && pool.length ? pool[Math.floor(rand() * pool.length)] : null;
  const K = text && /\?\s*$/.test(text) ? { ...K0, q: true } : K0;
  const Pf = { ...VOICE_DEFAULTS, ...P };
  const planFor = () => (text ? textPlan(text, Pf) : null);
  const level = o.quiet ? 0.55 : 1;
  const at = (o.at ?? ac.currentTime) + 0.03; const pan = o.pan || 0;
  let dur = utter(P, K, at, pan, level, rnd(0.95, 1.05), o.dest || out, planFor());
  for (let i = 0; i < (K.crowd || 0); i++) { // others in the squad join the shout, saying the same words
    const d = rnd(0.04, 0.18);
    dur = Math.max(dur, d + utter(P, K, at + d, pan + rnd(-0.15, 0.15), level * 0.6, rnd(0.85, 1.15), o.dest || out, planFor()));
  }
  sayAs.lastText = text;
  return dur;
}

// ---------------- The narrator: Jaskier telling the tale (the campaign prologue) ----------------
// A lofty old gentleman: low and unhurried, a slight tremble in the voice, a rounded, open throat
// (formants a little lower), and a genteel lilt: each phrase rises to its middle and settles at its
// end, the last of a sentence settling lowest, a question lifting.
export const NARRATOR = { pitch: 104, syl: 0.15, rough: 0.12, breath: 0.16, vib: 0.03, form: 0.92, lilt: 0.12, say: 1 };
/**
 * Babble a line of text in the narrator's voice, phrase by phrase (split at commas, colons and full
 * stops, with pauses between). Lasts about as long as the line takes to read. Returns a function that
 * fades the line out at once (when the player skips ahead); its .dur is how long the line runs.
 */
export function narrate(ac, text) { return narrateAs(ac, NARRATOR, text); }
/** narrate() in any voice: babbles text phrase by phrase. The Voice Forge uses it for "Say this". */
export function narrateAs(ac, P, text) {
  if (!ac || vol <= 0 || !text) return () => {};
  setup(ac);
  const bus = ctx.createGain(); bus.gain.value = 1.15; bus.connect(out);
  const parts = text.match(/[^,.;:?!]+[,.;:?!]*/g) || [text];
  let t = ac.currentTime + 0.12;
  parts.forEach((ph, i) => {
    const plan = textPlan(ph, { ...VOICE_DEFAULTS, ...P }); if (!plan.length) return;
    plan[plan.length - 1].p = 0; // the breath between phrases is added below
    const syl = plan.length;
    const end = /[.!]\s*$/.test(ph) || i === parts.length - 1; const q = /\?\s*$/.test(ph);
    // The phrase's arch: up through the middle, down at the end; a whole sentence also falls a touch.
    const K = { n: [syl, syl], up: 1.06 - i * 0.012, down: end ? 0.82 : q ? 1.12 : 0.96, loud: 0.8, fast: 0.98, long: end ? 1.5 : 1.15, q };
    const dur = utter(P, K, t, 0, 1, rnd(0.98, 1.02), bus, plan);
    t += dur - 0.2 + (end ? 0.5 : 0.22) / CADENCE; // a breath between phrases, a longer one after a full stop
  });
  const stop = () => { try { bus.gain.setTargetAtTime(0, ctx.currentTime, 0.06); } catch (_) { /* ignore */ } };
  stop.dur = t - ac.currentTime; // seconds until he's done, so the caption can wait for him
  return stop;
}

/** Tapping your own soldiers: they answer, and get short with you if you keep poking them. */
export function selectVoice(ac, f, cid, o = {}) {
  const now = performance.now();
  if (cid === tapAt && now - tapT < 2500) taps++; else taps = 1;
  tapAt = cid; tapT = now;
  if (taps >= 5) { last[f] = undefined; say(ac, f, 'annoyed', o); taps = 0; return; }
  say(ac, f, 'select', o);
}
/** Forget who spoke last (for tests that render lines one after another). */
export function resetVoices() { for (const k of Object.keys(last)) delete last[k]; busy = 0; }

// ---------------- Monsters: growls, snarls, shrieks and hisses ----------------
// Each kind has its own throat: base pitch (Hz) and where it slides to, the wave, how much breath and
// rasp (noise through a band), a tremolo (gurgling drowners, chittering nekkers), and a low-pass.
const BEASTS = {
  nekker: { f0: 260, f1: 180, wave: 'sawtooth', rasp: 0.7, band: 1800, trem: 22, lp: 3200, len: 0.5 },
  ghoul: { f0: 95, f1: 70, wave: 'sawtooth', rasp: 0.8, band: 600, trem: 9, lp: 1400, len: 0.8 },
  drowner: { f0: 120, f1: 85, wave: 'square', rasp: 0.6, band: 700, trem: 16, lp: 1200, len: 0.8, wet: true },
  hag: { f0: 330, f1: 520, wave: 'sawtooth', rasp: 0.5, band: 2200, trem: 7, lp: 3600, len: 0.9, cackle: true },
  fleder: { f0: 900, f1: 420, wave: 'sawtooth', rasp: 0.6, band: 3200, trem: 0, lp: 5200, len: 0.6 },
  harpy: { f0: 1200, f1: 760, wave: 'square', rasp: 0.5, band: 3800, trem: 12, lp: 6000, len: 0.55 },
  griffin: { f0: 700, f1: 240, wave: 'sawtooth', rasp: 0.7, band: 2400, trem: 0, lp: 4200, len: 1.0, roar: true },
  wyvern: { f0: 520, f1: 210, wave: 'sawtooth', rasp: 0.7, band: 2000, trem: 0, lp: 3800, len: 0.9, roar: true },
  serpent: { f0: 55, f1: 45, wave: 'sawtooth', rasp: 1, band: 500, trem: 5, lp: 900, len: 1.3, hiss: true },
  siren: { f0: 620, f1: 880, wave: 'sine', rasp: 0.15, band: 2600, trem: 6, lp: 4200, len: 1.4, song: true },
  rider: { f0: 110, f1: 95, wave: 'sawtooth', rasp: 0.5, band: 1200, trem: 0, lp: 1800, len: 0.7 },
  eredin: { f0: 80, f1: 70, wave: 'sawtooth', rasp: 0.6, band: 900, trem: 0, lp: 1500, len: 1.1 },
};
// What each moment does to the throat: length, loudness, pitch and how it ends.
const BEAST_MOMENTS = {
  appear: { len: 1.2, loud: 1.0, up: 1.0 }, // a roar as it shows itself
  growl: { len: 0.8, loud: 0.7, up: 0.9 }, // tapped, or lurking
  strike: { len: 0.7, loud: 1.0, up: 1.15 },
  hurt: { len: 0.4, loud: 0.9, up: 1.35 },
  die: { len: 1.3, loud: 0.95, up: 1.1, fall: true },
};
const lastBeast = {};
/** A monster's voice. t: the monster kind; moment: a BEAST_MOMENTS key; o.pan as for say(). */
export function beast(ac, t, moment, o = {}) {
  if (!ac || vol <= 0) return;
  const B = BEASTS[t] || BEASTS.ghoul; const M = BEAST_MOMENTS[moment] || BEAST_MOMENTS.growl;
  const now = ac.currentTime;
  if (lastBeast[t] !== undefined && now - lastBeast[t] < 0.35) return;
  lastBeast[t] = now; spoken['beast:' + moment] = (spoken['beast:' + moment] || 0) + 1;
  beastAs(ac, B, moment, o);
}
/** A monster's voice from throat B, with no turn-taking (also the Voice Forge). Returns its length (s). */
export function beastAs(ac, B, moment, o = {}) {
  const M = BEAST_MOMENTS[moment] || BEAST_MOMENTS.growl;
  if (!ac || !B) return 0;
  setup(ac);
  const at = ac.currentTime + 0.02; const dur = B.len * M.len * rnd(0.9, 1.15); const end = at + dur;
  const f0 = B.f0 * M.up * rnd(0.92, 1.08); const f1 = B.f1 * (M.fall ? 0.55 : 1) * M.up;
  const osc = ctx.createOscillator(); osc.type = B.wave;
  osc.frequency.setValueAtTime(f0, at);
  if (B.song) { osc.frequency.linearRampToValueAtTime(f1, at + dur * 0.45); osc.frequency.linearRampToValueAtTime(f0 * 1.05, at + dur * 0.8); osc.frequency.linearRampToValueAtTime(f1 * 0.9, end); }
  else if (B.cackle) { for (let k = 0; k < 6; k++) osc.frequency.setValueAtTime(k % 2 ? f1 : f0, at + (dur / 6) * k); }
  else osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), end);
  const tone = ctx.createGain(); tone.gain.value = B.hiss ? 0.35 : 0.9;
  osc.connect(tone);
  const hiss = ctx.createBufferSource(); hiss.buffer = noise; hiss.loop = true; hiss.loopStart = rand() * 0.5;
  const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = B.band; band.Q.value = B.hiss ? 0.7 : 1.4;
  const raspG = ctx.createGain(); raspG.gain.value = B.rasp * (B.hiss ? 1.4 : 0.9);
  hiss.connect(band).connect(raspG);
  const mix = ctx.createGain(); mix.gain.value = 1; tone.connect(mix); raspG.connect(mix);
  // tremolo: gurgle, chitter or the hag's shake
  let lfo = null;
  if (B.trem) { lfo = ctx.createOscillator(); lfo.frequency.value = B.trem * rnd(0.85, 1.15); const depth = ctx.createGain(); depth.gain.value = B.wet ? 0.6 : 0.4; lfo.connect(depth).connect(mix.gain); }
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = B.lp;
  const env = ctx.createGain(); env.gain.value = 0;
  const peak = 0.5 * M.loud * (o.quiet ? 0.6 : 1);
  env.gain.setValueAtTime(0, at); env.gain.linearRampToValueAtTime(peak, at + Math.min(0.08, dur * 0.15));
  env.gain.setTargetAtTime(peak * 0.7, at + dur * 0.3, dur * 0.2);
  env.gain.setTargetAtTime(0, at + dur * 0.75, dur * 0.12);
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  mix.connect(lp).connect(env);
  if (panner) { panner.pan.value = Math.max(-1, Math.min(1, o.pan || 0)); env.connect(panner).connect(out); } else env.connect(out);
  const stopAt = end + 0.4;
  for (const n of [osc, hiss, lfo].filter(Boolean)) { n.start(at); n.stop(stopAt); }
  return dur;
}

// ---------------- Tuning (the Voice Forge, voice/index.html) ----------------
// The Forge saves its changes as { voices: { faction: {...} }, narrator: {...}, beasts: { kind: {...} } }
// under woodland-voice-tuning. While woodland-voice-live isn't 'off', they're laid over the shipped
// voices here, so the game in this browser speaks with them straight away.
const clone = (o) => JSON.parse(JSON.stringify(o));
export const SHIPPED = { voices: clone(PROFILES), narrator: clone(NARRATOR), beasts: clone(BEASTS) };
export const TABLES = { voices: PROFILES, narrator: NARRATOR, beasts: BEASTS, kinds: KINDS, moments: BEAST_MOMENTS, rootK: ROOT_K };
/** Put the shipped voices back, then lay tuning t over them. */
export function applyTuning(t) {
  for (const f of Object.keys(PROFILES)) PROFILES[f] = clone(SHIPPED.voices[f]);
  for (const k of Object.keys(NARRATOR)) delete NARRATOR[k]; Object.assign(NARRATOR, clone(SHIPPED.narrator));
  for (const b of Object.keys(BEASTS)) BEASTS[b] = clone(SHIPPED.beasts[b]);
  if (!t) return;
  for (const [f, v] of Object.entries(t.voices || {})) if (PROFILES[f]) Object.assign(PROFILES[f], v);
  if (t.narrator) Object.assign(NARRATOR, t.narrator);
  for (const [b, v] of Object.entries(t.beasts || {})) if (BEASTS[b]) Object.assign(BEASTS[b], v);
}
try {
  if (localStorage.getItem('woodland-voice-live') !== 'off') applyTuning(JSON.parse(localStorage.getItem('woodland-voice-tuning') || 'null'));
} catch (_) { /* ignore */ }
/** An analyser on everything the voices play (the Forge's scope). */
export function voiceScope(ac) { setup(ac); const a = ac.createAnalyser(); a.fftSize = 2048; master.connect(a); return a; }
