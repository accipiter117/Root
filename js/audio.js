// Synthesised sound effects (WebAudio, no files), adapted from Atlas's sound
// registry. Nothing plays until the player first clicks, as browsers require.

const SOUNDS = {
  click: { tones: [{ type: 'square', freq: 880, to: 660, at: 0, dur: 0.035, gain: 0.08 }] },
  move: { noise: { at: 0, dur: 0.22, gain: 0.22, filter: 900 }, tones: [{ type: 'triangle', freq: 220, to: 330, at: 0, dur: 0.16, gain: 0.08 }] },
  step: { noise: { at: 0, dur: 0.08, gain: 0.12, filter: 700 } },
  clash: { noise: { at: 0, dur: 0.18, gain: 0.4, filter: 3200 }, tones: [{ type: 'triangle', freq: 1240, to: 980, at: 0, dur: 0.22, gain: 0.2 }, { type: 'triangle', freq: 1870, to: 1500, at: 0.02, dur: 0.18, gain: 0.12 }] },
  dice: { noise: { at: 0, dur: 0.05, gain: 0.3, filter: 2500 }, tones: [{ type: 'square', freq: 1400, at: 0.06, dur: 0.03, gain: 0.05 }, { type: 'square', freq: 1100, at: 0.12, dur: 0.03, gain: 0.05 }, { type: 'square', freq: 1600, at: 0.19, dur: 0.03, gain: 0.05 }] },
  hit: { tones: [{ type: 'sawtooth', freq: 160, to: 70, at: 0, dur: 0.18, gain: 0.18 }], noise: { at: 0, dur: 0.1, gain: 0.2, filter: 600 } },
  ambush: { tones: [{ type: 'sawtooth', freq: 300, to: 900, at: 0, dur: 0.12, gain: 0.15 }, { type: 'sawtooth', freq: 120, to: 60, at: 0.12, dur: 0.25, gain: 0.2 }], noise: { at: 0.1, dur: 0.15, gain: 0.3, filter: 1500 } },
  build: { tones: [{ type: 'square', freq: 523, at: 0, dur: 0.07, gain: 0.08 }, { type: 'square', freq: 659, at: 0.08, dur: 0.07, gain: 0.08 }, { type: 'square', freq: 784, at: 0.16, dur: 0.14, gain: 0.08 }] },
  place: { tones: [{ type: 'triangle', freq: 440, to: 520, at: 0, dur: 0.1, gain: 0.12 }] },
  // Points scored: a bright little run of coins.
  vp: { tones: [{ type: 'triangle', freq: 1318, at: 0, dur: 0.12, gain: 0.13 }, { type: 'triangle', freq: 1568, at: 0.07, dur: 0.12, gain: 0.13 }, { type: 'triangle', freq: 2093, at: 0.14, dur: 0.3, gain: 0.14 }, { type: 'sine', freq: 2637, at: 0.18, dur: 0.35, gain: 0.06 }], noise: { at: 0.14, dur: 0.12, gain: 0.05, filter: 7000 } },
  score: { tones: [{ type: 'sine', freq: 1046, at: 0, dur: 0.35, gain: 0.14 }, { type: 'sine', freq: 1568, at: 0.05, dur: 0.35, gain: 0.08 }] },
  card: { noise: { at: 0, dur: 0.09, gain: 0.18, filter: 4200 } },
  craft: { tones: [{ type: 'triangle', freq: 660, at: 0, dur: 0.08, gain: 0.12 }, { type: 'triangle', freq: 990, at: 0.09, dur: 0.18, gain: 0.12 }], noise: { at: 0, dur: 0.05, gain: 0.15, filter: 3000 } },
  turn: { tones: [{ type: 'sine', freq: 392, at: 0, dur: 0.25, gain: 0.12 }, { type: 'sine', freq: 523, at: 0.12, dur: 0.35, gain: 0.12 }] },
  yourTurn: { tones: [{ type: 'triangle', freq: 523, at: 0, dur: 0.15, gain: 0.15 }, { type: 'triangle', freq: 659, at: 0.12, dur: 0.15, gain: 0.15 }, { type: 'triangle', freq: 784, at: 0.24, dur: 0.3, gain: 0.15 }] },
  // A war drum: boom, then boom-boom, with a skin slap on each beat.
  drum: {
    tones: [0, 0.42, 0.62].flatMap((at, i) => [
      { type: 'sine', freq: 118, to: 42, at, dur: 0.5, gain: i ? 0.42 : 0.5 },
      { type: 'triangle', freq: 210, to: 80, at, dur: 0.09, gain: 0.12 },
    ]),
    noise: [0, 0.42, 0.62].map((at) => ({ at, dur: 0.12, gain: 0.35, filter: 160, type: 'lowpass' })),
  },
  // Monsters: a low throaty growl, and a shriek that drops away when one dies.
  growl: { tones: [{ type: 'sawtooth', freq: 92, to: 70, at: 0, dur: 0.5, gain: 0.16 }, { type: 'sawtooth', freq: 97, to: 64, at: 0.04, dur: 0.45, gain: 0.12 }, { type: 'square', freq: 48, to: 40, at: 0, dur: 0.5, gain: 0.06 }], noise: { at: 0, dur: 0.5, gain: 0.28, filter: 380, type: 'lowpass' } },
  shriek: { tones: [{ type: 'sawtooth', freq: 820, to: 240, at: 0, dur: 0.45, gain: 0.12 }, { type: 'square', freq: 1240, to: 300, at: 0.02, dur: 0.35, gain: 0.05 }], noise: { at: 0, dur: 0.3, gain: 0.2, filter: 2400 } },
  win: { tones: [{ type: 'triangle', freq: 392, at: 0, dur: 0.2, gain: 0.18 }, { type: 'triangle', freq: 523, at: 0.15, dur: 0.2, gain: 0.18 }, { type: 'triangle', freq: 659, at: 0.3, dur: 0.2, gain: 0.18 }, { type: 'triangle', freq: 784, at: 0.45, dur: 0.6, gain: 0.2 }] },
};

let ctx = null; let unlocked = false; let muted = false; let seed = 12345;
const wobble = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const unlock = () => {
  if (unlocked) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  unlocked = true;
  try { ctx = new AC(); } catch (_) { ctx = null; }
};
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });
try { muted = localStorage.getItem('woodland-mute') === '1'; } catch (_) { /* ignore */ }
// Sound effects volume (0 to 1, saved as woodland-sfxvol): every effect and the ambience go through one
// master gain, and the recorded dice follow it too.
let sfxVol = (() => { try { const v = parseFloat(localStorage.getItem('woodland-sfxvol')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8; } catch (_) { return 0.8; } })();
let master = null;
const sfxOut = () => { if (!master) { master = ctx.createGain(); master.gain.value = sfxVol; master.connect(ctx.destination); } return master; };
export function sfxVolume() { return sfxVol; }
export function setSfxVolume(v) {
  sfxVol = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('woodland-sfxvol', String(sfxVol)); } catch (_) { /* ignore */ }
  if (master && ctx) master.gain.setTargetAtTime(sfxVol, ctx.currentTime, 0.02);
}

function tone(t, start) {
  const osc = ctx.createOscillator(); const amp = ctx.createGain();
  osc.type = t.type;
  osc.frequency.setValueAtTime(t.freq * (1 + (wobble() - 0.5) * 0.03), start + t.at);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.at + t.dur);
  amp.gain.setValueAtTime(0.0001, start + t.at);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, t.gain), start + t.at + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + t.at + t.dur);
  osc.connect(amp).connect(sfxOut());
  osc.start(start + t.at); osc.stop(start + t.at + t.dur + 0.05);
}
function noise(n, start) {
  const len = Math.ceil(ctx.sampleRate * n.dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (wobble() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = n.type || 'bandpass'; filter.frequency.value = n.filter ?? 2000;
  const amp = ctx.createGain(); amp.gain.value = n.gain;
  src.connect(filter).connect(amp).connect(sfxOut());
  src.start(start + n.at);
}

export function play(id) {
  if (muted || !unlocked || !ctx) return;
  const r = SOUNDS[id];
  if (!r) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const start = ctx.currentTime + 0.005;
  for (const t of r.tones || []) tone(t, start);
  for (const n of [].concat(r.noise || [])) noise(n, start);
}
export function isMuted() { return muted; }
export function setMuted(m) { muted = m; try { localStorage.setItem('woodland-mute', m ? '1' : '0'); } catch (_) { /* ignore */ } }

const DICE = [1, 2, 3, 4].map((n) => `audio/dice-roll-${n}.mp3`);
/** One of Matthew's dice recordings (shared with Grognards), at random. */
export function playDice() {
  if (muted || !unlocked) return;
  try { const a = new Audio(DICE[Math.floor(Math.random() * DICE.length)]); a.volume = 0.8 * sfxVol; a.play().catch(() => {}); } catch (_) { /* no sound */ }
}

// ---------------- Ambience ----------------
// All synthesised. Root: birdsong through the trees. The Witcher: crows and distant bells. It has its own switch, and is silent while sound is muted or the tab is hidden.
let ambOn = true;
try { ambOn = localStorage.getItem('woodland-amb') !== '0'; } catch (_) { /* ignore */ }
let ambTimer = null; let soundTheme = 'root';
/** Pick the ambience and battle sounds for a ruleset ('root' or 'witcher'). */
export function setSoundTheme(id) { soundTheme = id; }

function chirp(start, base) {
  // A small bird: two to five quick notes sweeping up or down.
  const notes = 2 + Math.floor(wobble() * 4);
  const down = wobble() < 0.5;
  for (let i = 0; i < notes; i++) {
    const osc = ctx.createOscillator(); const amp = ctx.createGain();
    const t = start + i * (0.09 + wobble() * 0.05);
    const f0 = base * (1 + (wobble() - 0.5) * 0.15);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(down ? f0 * 1.35 : f0, t);
    osc.frequency.exponentialRampToValueAtTime(down ? f0 : f0 * 1.4, t + 0.06);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.035, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(amp).connect(sfxOut());
    osc.start(t); osc.stop(t + 0.09);
  }
}

// A crow: one to four caws in a row, each a little lower and quieter than the last.
// Each caw ("kaaah") is a hoarse buzz: a sawtooth with jittery pitch, mixed with noise
// shaped the same way, through two nasal formants (around 1.1 and 2.3 kHz). It starts with
// a short click, rises in pitch then sags, and a low-pass sets how far away the bird is.
let noiseBuf = null;
function rough() {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function caw(start, far) {
  const n = 1 + Math.floor(wobble() * 4);
  const base = 340 + wobble() * 120;
  const out = ctx.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = far ? 2200 : 4200;
  out.connect(sfxOut());
  let t = start;
  for (let i = 0; i < n; i++) {
    const dur = 0.26 + wobble() * 0.12;
    const f = base * (1 - i * 0.04) * (1 + (wobble() - 0.5) * 0.04);
    const g = (far ? 0.06 : 0.11) * (1 - i * 0.12);
    // The voice: sawtooth whose pitch jumps up, then sags, with fast random jitter.
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * 0.85, t);
    osc.frequency.linearRampToValueAtTime(f * 1.08, t + 0.04);
    osc.frequency.linearRampToValueAtTime(f * 0.8, t + dur);
    const jit = ctx.createOscillator(); jit.type = 'square'; jit.frequency.value = 70 + wobble() * 40;
    const jitAmt = ctx.createGain(); jitAmt.gain.value = f * 0.06;
    jit.connect(jitAmt).connect(osc.frequency);
    // The hoarseness: noise, gated by the voice's own rhythm.
    const ns = ctx.createBufferSource(); ns.buffer = rough();
    const nsAmp = ctx.createGain(); nsAmp.gain.value = 0.7;
    // Mix, then the two formants.
    const mix = ctx.createGain(); mix.gain.value = 1;
    osc.connect(mix); ns.connect(nsAmp).connect(mix);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1100 + wobble() * 150; f1.Q.value = 3;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 2300 + wobble() * 300; f2.Q.value = 4;
    const f2Amp = ctx.createGain(); f2Amp.gain.value = 0.6;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(g, t + 0.02);
    env.gain.linearRampToValueAtTime(g * 0.85, t + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(f1).connect(env); mix.connect(f2).connect(f2Amp).connect(env);
    env.connect(out);
    // The "k": a tiny high click at the start.
    const k = ctx.createBufferSource(); k.buffer = rough();
    const kf = ctx.createBiquadFilter(); kf.type = 'highpass'; kf.frequency.value = 2500;
    const ka = ctx.createGain(); ka.gain.setValueAtTime(g * 0.8, t); ka.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    k.connect(kf).connect(ka).connect(out);
    osc.start(t); osc.stop(t + dur + 0.05); jit.start(t); jit.stop(t + dur + 0.05);
    ns.start(t, wobble() * 0.5); ns.stop(t + dur + 0.05); k.start(t); k.stop(t + 0.03);
    t += dur + 0.12 + wobble() * 0.12;
  }
}

// A distant church bell: inharmonic partials with long decays, tolled one to three times.
const BELL = [[0.5, 1, 5], [1, 0.8, 4], [1.19, 0.5, 3], [1.56, 0.35, 2.5], [2, 0.3, 2], [2.51, 0.18, 1.6], [3.01, 0.12, 1.2]];
function bell(start) {
  const base = 196 + Math.floor(wobble() * 3) * 33;
  const tolls = 1 + Math.floor(wobble() * 3);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  lp.connect(sfxOut());
  for (let k = 0; k < tolls; k++) {
    const t = start + k * 2.6;
    for (const [ratio, level, decay] of BELL) {
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = base * ratio;
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(0.022 * level, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(amp).connect(lp);
      osc.start(t); osc.stop(t + decay + 0.1);
    }
  }
}

// Night and morning (the campaign's time of day, js/daylight.js): owls, crickets and the odd wolf at dusk,
// a dawn chorus in the morning.
let dayPart = 'day'; let daySeason = 'spring';
/** Which part of the day the map shows ('dawn', 'day', 'dusk') and the season, for the ambience. */
export function setDayPart(part, season) { dayPart = part; daySeason = season || 'spring'; }
// A tawny owl: a long "hoo", a pause, then a short "hu" and a long wavering "hoooo".
function owl(start) {
  const base = 360 + wobble() * 80; const far = wobble() < 0.5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = far ? 700 : 1000; lp.connect(sfxOut());
  const hoot = (t, dur, f0, f1, g, wav) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
    const h2 = ctx.createOscillator(); h2.type = 'sine'; h2.frequency.setValueAtTime(f0 * 2, t); h2.frequency.linearRampToValueAtTime(f1 * 2, t + dur);
    const h2g = ctx.createGain(); h2g.gain.value = 0.12;
    if (wav) { const v = ctx.createOscillator(); v.frequency.value = 7 + wobble() * 2; const vg = ctx.createGain(); vg.gain.value = f0 * 0.035; v.connect(vg).connect(o.frequency); v.start(t); v.stop(t + dur + 0.05); }
    const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(0.12, dur * 0.3)); a.gain.setValueAtTime(g, t + dur * 0.6); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); h2.connect(h2g).connect(a); a.connect(lp); o.start(t); o.stop(t + dur + 0.05); h2.start(t); h2.stop(t + dur + 0.05);
  };
  const g = far ? 0.03 : 0.05;
  hoot(start, 0.5, base * 1.05, base * 0.95, g, false);
  if (wobble() < 0.75) { const t = start + 1.3 + wobble() * 0.4; hoot(t, 0.13, base * 1.02, base, g * 0.8, false); hoot(t + 0.3, 0.95, base * 1.08, base * 0.9, g, true); }
}
// Crickets: a few chirping in the grass, each chirp three quick pulses.
function crickets(start) {
  const n = 1 + Math.floor(wobble() * 3);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4400; bp.Q.value = 6; bp.connect(sfxOut());
  for (let c = 0; c < n; c++) {
    const f = 4200 + wobble() * 600; const gap = 0.45 + wobble() * 0.25; const off = wobble() * 0.6;
    for (let k = 0; k < 3 + Math.floor(wobble() * 3); k++) for (let p = 0; p < 3; p++) {
      const t = start + off + k * gap + p * 0.028;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.014, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      o.connect(a).connect(bp); o.start(t); o.stop(t + 0.03);
    }
  }
}
// A wolf far off: one long howl, rising, held with a waver, falling away.
function wolf(start) {
  const f = 300 + wobble() * 60; const dur = 2.6 + wobble() * 1.2;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(sfxOut());
  const o = ctx.createOscillator(); o.type = 'triangle';
  o.frequency.setValueAtTime(f, start); o.frequency.linearRampToValueAtTime(f * 1.65, start + 0.7); o.frequency.setValueAtTime(f * 1.65, start + dur * 0.7); o.frequency.linearRampToValueAtTime(f * 1.2, start + dur);
  const v = ctx.createOscillator(); v.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = f * 0.02; v.connect(vg).connect(o.frequency);
  const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, start); a.gain.exponentialRampToValueAtTime(0.03, start + 0.5); a.gain.setValueAtTime(0.03, start + dur * 0.75); a.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(a).connect(lp); o.start(start); o.stop(start + dur + 0.1); v.start(start); v.stop(start + dur + 0.1);
}

function ambTick() {
  ambTimer = setTimeout(ambTick, 1800 + wobble() * 3500);
  if (!ambOn || muted || !unlocked || !ctx || document.hidden) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const now = ctx.currentTime + 0.05;
  if (soundTheme === 'witcher' && dayPart === 'dusk') {
    const warm = daySeason === 'spring' || daySeason === 'summer';
    if (wobble() < 0.32) owl(now + wobble());
    if (warm && wobble() < 0.6) crickets(now);
    if (wobble() < (warm ? 0.04 : 0.12)) wolf(now + wobble() * 2);
    if (wobble() < 0.06) caw(now, true);
    if (wobble() < 0.05) bell(now + wobble());
    return;
  }
  if (soundTheme === 'witcher' && dayPart === 'dawn') {
    if (daySeason !== 'winter' && wobble() < 0.6) chirp(now, 2600 + wobble() * 2000);
    if (daySeason !== 'winter' && wobble() < 0.3) chirp(now + 0.5 + wobble(), 3000 + wobble() * 1500);
    if (wobble() < 0.18) caw(now, true);
    if (wobble() < 0.08) bell(now + wobble());
    return;
  }
  if (soundTheme === 'witcher') {
    if (wobble() < 0.35) caw(now, wobble() < 0.6);
    if (wobble() < 0.12) caw(now + 1 + wobble() * 1.5, true);
    if (wobble() < 0.07) bell(now + wobble());
    return;
  }
  if (wobble() < 0.75) chirp(now, 2600 + wobble() * 2200);
  if (wobble() < 0.3) chirp(now + 0.6 + wobble(), 3200 + wobble() * 1500);
}
export function startAmbience() { if (!ambTimer) ambTick(); }
export function ambienceOn() { return ambOn; }
export function setAmbience(on) { ambOn = on; try { localStorage.setItem('woodland-amb', on ? '1' : '0'); } catch (_) { /* ignore */ } }
/** Play one ambience sound now, for testing: 'caw', 'bell' or 'chirp'. */
export function sample(kind) {
  if (!ctx) return;
  const now = ctx.currentTime + 0.05;
  if (kind === 'caw') caw(now, false); else if (kind === 'bell') bell(now); else if (kind === 'owl') owl(now); else if (kind === 'crickets') crickets(now); else if (kind === 'wolf') wolf(now); else chirp(now, 3000);
}
/** The AudioContext for other sound modules (voices), or null while sound is muted or not yet allowed. */
export function audioCtx() { return !muted && unlocked && ctx ? ctx : null; }
