// Unit voices. Soldiers answer when you tap them and mutter when they're sent somewhere, shout as
// they attack, grunt when hit. Until real recordings exist, every line is synthesised babble (like
// The Sims): a buzzing voice through two vowel formants, with a little hiss for the consonants,
// shaped per faction (pitch, speed, rasp, lilt). Real clips can replace it one faction and moment at
// a time: list them in CLIPS (see docs/voices.md) and drop the files in audio/voices/.
//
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

let ctx = null; let out = null; let noise = null;
let vol = (() => { try { const v = parseFloat(localStorage.getItem('woodland-voicevol')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8; } catch (_) { return 0.8; } })();
export const spoken = {}; // lines said, by kind (for tests)
const last = {}; let busy = 0; let tapAt = -1; let taps = 0; let tapT = 0;
const rnd = (a, b) => a + Math.random() * (b - a);

export function voiceVolume() { return vol; }
export function setVoiceVolume(v) {
  vol = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('woodland-voicevol', String(vol)); } catch (_) { /* ignore */ }
  if (out && ctx) out.gain.setTargetAtTime(vol, ctx.currentTime, 0.02);
}

function setup(ac) {
  if (ctx === ac) return;
  ctx = ac; out = ctx.createGain(); out.gain.value = vol;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15;
  out.connect(comp).connect(ctx.destination);
  const len = ctx.sampleRate; noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}

// One speaker saying one line. Returns how long it lasts, in seconds.
function utter(P, K, at, pan, level, shift, dest = out) {
  const n = Math.max(1, Math.round(rnd(K.n[0], K.n[1] + 0.99) * (K.grunt ? 1 : P.say) - 0.49));
  const sylLen = (P.syl * 1.45) / K.fast; // drawn out a little, so the words carry
  const f0 = P.pitch * shift;
  const osc = ctx.createOscillator(); osc.type = 'sawtooth';
  const vib = ctx.createOscillator(); vib.frequency.value = rnd(4.5, 6.5);
  const vibAmt = ctx.createGain(); vibAmt.gain.value = f0 * P.vib; vib.connect(vibAmt).connect(osc.frequency);
  const hiss = ctx.createBufferSource(); hiss.buffer = noise; hiss.loop = true; hiss.loopStart = Math.random() * 0.5;
  const hissAmt = ctx.createGain(); hissAmt.gain.value = 0.25 + P.rough * 0.9;
  const src = ctx.createGain(); src.gain.value = 1;
  osc.connect(src); hiss.connect(hissAmt).connect(src);
  // Two vowel formants in parallel, then a soft top cut.
  const F1 = ctx.createBiquadFilter(); F1.type = 'bandpass'; F1.Q.value = 5;
  const F2 = ctx.createBiquadFilter(); F2.type = 'bandpass'; F2.Q.value = 8;
  const g2 = ctx.createGain(); g2.gain.value = 0.7;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400 * P.form;
  const env = ctx.createGain(); env.gain.value = 0;
  src.connect(F1).connect(lp); src.connect(F2).connect(g2).connect(lp); lp.connect(env);
  // Consonants: short bursts of filtered hiss before most syllables.
  const cons = ctx.createBufferSource(); cons.buffer = noise; cons.loop = true;
  const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 2600;
  const cenv = ctx.createGain(); cenv.gain.value = 0;
  cons.connect(cf).connect(cenv);
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const tail = ctx.createGain(); tail.gain.value = level * K.loud * 8 * (K.grunt ? 1.8 : 1);
  env.connect(tail); cenv.connect(tail);
  if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); tail.connect(panner).connect(dest); } else tail.connect(dest);

  let t = at;
  for (let i = 0; i < n; i++) {
    const last1 = i === n - 1;
    const len = sylLen * rnd(0.75, 1.3) * (last1 && K.long ? K.long : 1) * (K.grunt ? 1.8 : 1);
    const k = n === 1 ? 1 : i / (n - 1);
    let p = f0 * (K.up + (K.down - K.up) * k) * (1 + rnd(-P.lilt, P.lilt) * 0.5);
    if (K.q && last1) p *= 1.12;
    const v = VOWELS[Math.floor(Math.random() * VOWELS.length)];
    if (!K.grunt && Math.random() < 0.7) { // a consonant
      const cl = rnd(0.02, 0.045);
      cf.frequency.setValueAtTime(rnd(2200, 5200), t);
      cenv.gain.setValueAtTime(0, t); cenv.gain.linearRampToValueAtTime(rnd(0.04, 0.09), t + 0.006); cenv.gain.linearRampToValueAtTime(0, t + cl);
      t += cl * 0.8;
    }
    osc.frequency.setTargetAtTime(p, t, 0.015);
    if (K.grunt) osc.frequency.setTargetAtTime(p * 0.6, t + len * 0.3, len * 0.4);
    else if (last1 && K.q) osc.frequency.setTargetAtTime(p * 1.18, t + len * 0.4, len * 0.3);
    F1.frequency.setTargetAtTime(v[0] * P.form, t, 0.02); F2.frequency.setTargetAtTime(v[1] * P.form, t, 0.025);
    env.gain.setTargetAtTime(0.17, t, 0.018); // a firmer start, held for most of the syllable
    env.gain.setTargetAtTime(0.11, t + len * 0.45, 0.06);
    env.gain.setTargetAtTime(0, t + len * 0.9, 0.035);
    t += len + rnd(0.02, 0.06) * (K.fast > 1.15 ? 0.5 : 1);
  }
  const end = t + 0.25;
  for (const node of [osc, vib, hiss, cons]) { node.start(at); node.stop(end); }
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
  setup(ac);
  const P = o.rule === 'root' && ROOT_K[f] ? { ...P0, pitch: P0.pitch * ROOT_K[f], form: P0.form * 1.3 } : P0;
  const level = o.quiet ? 0.55 : 1;
  const at = now + 0.03; const pan = o.pan || 0;
  let dur = utter(P, K, at, pan, level, rnd(0.95, 1.05));
  for (let i = 0; i < (K.crowd || 0); i++) { // others in the squad join the shout
    const d = rnd(0.04, 0.18);
    dur = Math.max(dur, d + utter(P, K, at + d, pan + rnd(-0.15, 0.15), level * 0.6, rnd(0.85, 1.15)));
  }
  busy++; setTimeout(() => { busy--; }, dur * 1000);
}

// ---------------- The narrator: Jaskier telling the tale (the campaign prologue) ----------------
// A lofty old gentleman: low and unhurried, a slight tremble in the voice, a rounded, open throat
// (formants a little lower), and a genteel lilt: each phrase rises to its middle and settles at its
// end, the last of a sentence settling lowest, a question lifting.
export const NARRATOR = { pitch: 98, syl: 0.155, rough: 0.16, vib: 0.045, form: 0.9, lilt: 0.1, say: 1 };
/**
 * Babble a line of text in the narrator's voice, phrase by phrase (split at commas, colons and full
 * stops, with pauses between). Lasts about as long as the line takes to read. Returns a function that
 * fades the line out at once (when the player skips ahead); its .dur is how long the line runs.
 */
export function narrate(ac, text) {
  if (!ac || vol <= 0 || !text) return () => {};
  setup(ac);
  const bus = ctx.createGain(); bus.gain.value = 1.15; bus.connect(out);
  const parts = text.match(/[^,.;:?!]+[,.;:?!]*/g) || [text];
  let t = ac.currentTime + 0.12;
  parts.forEach((ph, i) => {
    const words = ph.trim().split(/\s+/).filter(Boolean).length; if (!words) return;
    const syl = Math.max(2, Math.round(words * 1.25));
    const end = /[.!]\s*$/.test(ph) || i === parts.length - 1; const q = /\?\s*$/.test(ph);
    // The phrase's arch: up through the middle, down at the end; a whole sentence also falls a touch.
    const K = { n: [syl, syl], up: 1.06 - i * 0.012, down: end ? 0.82 : q ? 1.12 : 0.96, loud: 0.8, fast: 0.98, long: end ? 1.5 : 1.15, q };
    const dur = utter(NARRATOR, K, t, 0, 1, rnd(0.98, 1.02), bus);
    t += dur - 0.2 + (end ? 0.5 : 0.22); // a breath between phrases, a longer one after a full stop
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
  setup(ac);
  const at = now + 0.02; const dur = B.len * M.len * rnd(0.9, 1.15); const end = at + dur;
  const f0 = B.f0 * M.up * rnd(0.92, 1.08); const f1 = B.f1 * (M.fall ? 0.55 : 1) * M.up;
  const osc = ctx.createOscillator(); osc.type = B.wave;
  osc.frequency.setValueAtTime(f0, at);
  if (B.song) { osc.frequency.linearRampToValueAtTime(f1, at + dur * 0.45); osc.frequency.linearRampToValueAtTime(f0 * 1.05, at + dur * 0.8); osc.frequency.linearRampToValueAtTime(f1 * 0.9, end); }
  else if (B.cackle) { for (let k = 0; k < 6; k++) osc.frequency.setValueAtTime(k % 2 ? f1 : f0, at + (dur / 6) * k); }
  else osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), end);
  const tone = ctx.createGain(); tone.gain.value = B.hiss ? 0.35 : 0.9;
  osc.connect(tone);
  const hiss = ctx.createBufferSource(); hiss.buffer = noise; hiss.loop = true; hiss.loopStart = Math.random() * 0.5;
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
}
