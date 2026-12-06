// The Voice Forge: tune every synthesised voice in the game (faction soldiers, Jaskier the narrator,
// the monsters) with sliders, and hear it at once. Tuning is saved as woodland-voice-tuning, which
// js/voices.js lays over the shipped voices when the game loads (unless woodland-voice-live is 'off').
// "Copy all for Claude" gives the changes as JSON to bake into js/voices.js for everyone.
import {
  TABLES, SHIPPED, VOICE_DEFAULTS, VOWEL_NAMES, applyTuning, sayAs, narrateAs, beastAs, rootVoice,
  seeded, voiceScope, voiceVolume, setVoiceVolume,
} from '../js/voices.js';
import { sigil } from '../js/sigils.js';
import { LINES } from '../js/voicelines.js';
import { render as labRender, wav as labWav } from './lab.js';

const $ = (id) => document.getElementById(id);
const KEY = 'woodland-voice-tuning';
const LIVE = 'woodland-voice-live';

const FACTIONS = [
  { id: 'marquise', name: 'Nilfgaard', colour: '#2e2d35', root: 'Marquise de Cat' },
  { id: 'eyrie', name: 'Redania', colour: '#b3262c', root: 'Eyrie Dynasties' },
  { id: 'alliance', name: "Scoia'tael", colour: '#4f7a2e', root: 'Woodland Alliance' },
  { id: 'vagabond', name: 'The Witcher', colour: '#8a8f96', root: 'Vagabond' },
  { id: 'guilds', name: 'Novigrad Guilds', colour: '#5a2d6e' },
  { id: 'church', name: 'Church of the Eternal Fire', colour: '#c0471a' },
  { id: 'mahakam', name: 'Mahakam', colour: '#5d6670' },
  { id: 'skellige', name: 'Skellige', colour: '#2f5d86' },
];
const BEAST_NAMES = {
  nekker: 'Nekker', ghoul: 'Ghoul', drowner: 'Drowner', hag: 'Water hag', fleder: 'Fleder', harpy: 'Harpy', griffin: 'Griffin',
  wyvern: 'Wyvern', serpent: 'Sea serpent', siren: 'Siren', rider: 'Rider of the Hunt', eredin: 'Eredin',
};
const KIND_LABEL = { select: 'Tapped', annoyed: 'Annoyed', march: 'March', attack: 'Attack', defend: 'Defend', build: 'Build', recruit: 'Recruit', explore: 'Explore', alarm: 'Monster!', hurt: 'Hurt' };
const MOMENT_LABEL = { appear: 'Appears', growl: 'Growl', strike: 'Strikes', hurt: 'Hurt', die: 'Dies' };
const NARRATOR_LINES = [
  'Gather round, friends, and fill my cup. You want the tale of the war? Then you shall have it, as only Jaskier can tell it.',
  'Nilfgaard came north again, as it always does, with banners black and gold and an Emperor who never once doubted himself.',
  'And Redania? Radovid sat in Tretogor, counting enemies the way other kings count coins.',
];

// ---------------- The sliders ----------------
// k: setting; min, max, step; h: what it does. Grouped as they appear on the page.
const VOICE_GROUPS = [
  ['Throat', [
    { k: 'pitch', l: 'Pitch (Hz)', min: 50, max: 400, step: 1, h: 'How high the voice sits. Men about 85 to 155, women 165 to 255.' },
    { k: 'form', l: 'Head size', min: 0.7, max: 1.45, step: 0.01, h: 'Above 1 is a smaller head (young, small, squeaky); below 1 a bigger, deeper one.' },
    { k: 'chest', l: 'Chest', min: 0, max: 0.7, step: 0.01, h: 'Warmth and boom from low down.' },
    { k: 'bright', l: 'Brightness', min: 0.1, max: 2.2, step: 0.01, h: 'The upper ring of the voice. Low is muffled, high is nasal and cutting.' },
    { k: 'level', l: 'Loudness', min: 0.3, max: 2.5, step: 0.01, h: 'How loud this voice is against the others. Turn it up after taking chest away.' },
  ]],
  ['Texture', [
    { k: 'breath', l: 'Breathiness', min: 0, max: 0.5, step: 0.01, h: 'Air in the voice, from clear to a whisper.' },
    { k: 'rough', l: 'Rasp', min: 0, max: 1, step: 0.01, h: 'Gravel: drink, smoke and shouting.' },
    { k: 'vib', l: 'Tremble', min: 0, max: 0.09, step: 0.001, h: 'Vibrato depth. Old men and singers tremble.' },
    { k: 'vibRate', l: 'Tremble speed (Hz)', min: 2, max: 9, step: 0.1, h: 'Slow is a singer, fast is nerves or age.' },
    { k: 'jitter', l: 'Wobble', min: 0, max: 0.22, step: 0.005, h: 'Uneven pitch, like a voice that is tired, drunk or very old.' },
  ]],
  ['Rhythm', [
    { k: 'syl', l: 'Syllable length (s)', min: 0.05, max: 0.32, step: 0.005, h: 'Short is quick and clipped, long is slow and deliberate.' },
    { k: 'say', l: 'Wordiness', min: 0.4, max: 2.5, step: 0.05, h: 'How many syllables each line has. The Witcher says little.' },
    { k: 'word', l: 'Longest word', min: 1, max: 6, step: 1, h: 'Syllables per word at most. 1 sounds choppy, 5 runs words together.' },
    { k: 'gap', l: 'Pause between words', min: 0, max: 3, step: 0.05, h: 'Space between words. 0 rattles on, 2 is measured.' },
    { k: 'drawl', l: 'Drawl', min: 0.5, max: 3, step: 0.05, h: 'How long the last syllable is held.' },
  ]],
  ['Melody', [
    { k: 'lilt', l: 'Sing-song', min: 0, max: 0.6, step: 0.01, h: 'How much the pitch wanders from syllable to syllable.' },
    { k: 'range', l: 'Rise and fall', min: 0, max: 2.5, step: 0.05, h: 'How far each line climbs and drops. 0 is flat and bored, 2 is dramatic.' },
    { k: 'glide', l: 'Pitch slide (s)', min: 0.01, max: 0.25, step: 0.005, h: 'Low steps from note to note, high slides smoothly between them.' },
    { k: 'stress', l: 'Word stress', min: 1, max: 1.3, step: 0.005, h: 'How hard each word leans on its first syllable.' },
  ]],
];
const VOWEL_HINT = { ah: 'father', eh: 'bed', ih: 'bit', aw: 'law', oh: 'put', uh: 'about', a: 'cat', er: 'bird' };
const CONS = [['Stops', 'p, t, k: short breaks'], ['Hums', 'm, n: closed and low'], ['Glides', 'l, r, w: sliding'], ['Open', 'vowel on its own']];
const BEAST_SLIDERS = [
  ['Throat', [
    { k: 'f0', l: 'Start pitch (Hz)', min: 30, max: 1600, step: 1, h: 'Where the cry starts.' },
    { k: 'f1', l: 'End pitch (Hz)', min: 30, max: 1600, step: 1, h: 'Where it slides to.' },
    { k: 'lp', l: 'Brightness (Hz)', min: 300, max: 8000, step: 10, h: 'Low-pass: low is a muffled growl, high a shriek.' },
    { k: 'len', l: 'Length', min: 0.2, max: 2.5, step: 0.05, h: 'How long each sound lasts.' },
  ]],
  ['Texture', [
    { k: 'rasp', l: 'Rasp', min: 0, max: 1.6, step: 0.01, h: 'Noise in the throat.' },
    { k: 'band', l: 'Rasp pitch (Hz)', min: 150, max: 5000, step: 10, h: 'Where the rasp sits: low is a rumble, high a hiss.' },
    { k: 'trem', l: 'Gurgle speed (Hz)', min: 0, max: 30, step: 0.5, h: 'A shake in the voice: drowners gurgle, nekkers chitter. 0 is none.' },
  ]],
];
const BEAST_FLAGS = [['wet', 'Wet'], ['cackle', 'Cackle'], ['roar', 'Roar'], ['hiss', 'Hiss'], ['song', 'Song']];
const WAVES = ['sine', 'triangle', 'square', 'sawtooth'];

// Starting points: each changes the voice relative to where it is (x: multiply, =: set, +: add).
const ARCHETYPES = {
  'Brighter': { chest: 'x0.45', bright: 'x1.6', level: 'x1.6' },
  'Old gentleman': { pitch: 'x0.92', syl: 'x1.2', vib: '=0.035', vibRate: '=6.2', jitter: '=0.09', drawl: '=1.5', range: '=1.2', glide: '=0.11', breath: '=0.16' },
  'Young': { pitch: 'x1.25', form: 'x1.1', jitter: '=0.03', syl: 'x0.9', bright: 'x1.15' },
  'Brute': { pitch: 'x0.82', rough: '+0.25', form: 'x0.9', chest: '=0.4', bright: 'x0.7', word: '=2', range: '=0.6' },
  'Noble drawl': { syl: 'x1.15', drawl: '=1.8', lilt: '=0.14', glide: '=0.13', vowels: [3, 1, 0.5, 2.5, 1.5, 1, 0.5, 1] },
  'Clipped officer': { syl: 'x0.85', word: '=2', gap: '=0.6', lilt: '=0.04', range: '=0.7', cons: [0.6, 0.15, 0.15, 0.1], stress: '=1.12' },
  'Sing-song': { lilt: '=0.36', range: '=1.7', vib: '=0.03', glide: '=0.05', vowels: [1.5, 1, 2, 0.5, 1, 0.5, 1.5, 0.5] },
  'Mumbler': { breath: '+0.15', bright: 'x0.55', range: '=0.45', gap: '=0.4', cons: [0.15, 0.55, 0.2, 0.1], vowels: [0.5, 0.5, 0.5, 1, 1.5, 3, 0.5, 2] },
  'Squeaky': { pitch: 'x1.8', form: 'x1.25', syl: 'x0.85', bright: 'x1.2' },
  'Rattled': { syl: 'x0.72', say: 'x1.3', gap: '=0.3', vibRate: '=8', jitter: '=0.12', range: '=1.5' },
  'Drunk': { glide: '=0.18', jitter: '=0.16', drawl: '=1.6', gap: '=1.6', rough: '+0.15', range: '=1.4' },
  'Northern burr': { rough: '+0.1', cons: [0.3, 0.2, 0.4, 0.1], vowels: [1, 0.6, 0.5, 1.5, 2.5, 1, 0.5, 2.5], stress: '=1.14' },
  'Elven': { pitch: 'x1.1', breath: '+0.08', glide: '=0.1', lilt: '=0.3', cons: [0.15, 0.25, 0.45, 0.15], vowels: [1.5, 1.5, 2.5, 0.5, 0.5, 0.5, 1, 0.3] },
};
const BEAST_ARCH = {
  'Bigger': { f0: 'x0.7', f1: 'x0.7', lp: 'x0.8', len: 'x1.25' },
  'Smaller': { f0: 'x1.4', f1: 'x1.4', lp: 'x1.25', len: 'x0.8' },
  'Wetter': { trem: '=16', wet: true, lp: 'x0.8' },
  'Fiercer': { rasp: '+0.3', lp: 'x1.2' },
};

// ---------------- State ----------------
let tuning = load();
let group = 'voices'; let id = 'marquise';
let seed = 1 + Math.floor(Math.random() * 1e9);
let lastPlay = null; // replays the last thing heard
let ac = null; let scope = null; let stopNarr = null;

function load() { try { const t = JSON.parse(localStorage.getItem(KEY) || 'null'); return t && typeof t === 'object' ? { voices: t.voices || {}, narrator: t.narrator || {}, beasts: t.beasts || {} } : { voices: {}, narrator: {}, beasts: {} }; } catch (_) { return { voices: {}, narrator: {}, beasts: {} }; } }
function save() {
  const empty = !Object.keys(tuning.voices).length && !Object.keys(tuning.narrator).length && !Object.keys(tuning.beasts).length;
  try { if (empty) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(tuning)); } catch (_) { /* ignore */ }
  applyTuning(tuning);
  drawList(); drawSummary();
}
const shipped = (g = group, i = id) => (g === 'narrator' ? SHIPPED.narrator : SHIPPED[g][i]);
const changes = (g = group, i = id) => (g === 'narrator' ? tuning.narrator : (tuning[g][i] || {}));
function current(g = group, i = id) {
  const base = g === 'beasts' ? {} : VOICE_DEFAULTS;
  return JSON.parse(JSON.stringify({ ...base, ...shipped(g, i), ...changes(g, i) }));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function setVal(k, v) {
  const sh = { ...(group === 'beasts' ? {} : VOICE_DEFAULTS), ...shipped() };
  const ch = group === 'narrator' ? tuning.narrator : (tuning[group][id] = tuning[group][id] || {});
  if (same(sh[k], v) || (sh[k] === undefined && v === false)) delete ch[k]; else ch[k] = v;
  if (group !== 'narrator' && !Object.keys(ch).length) delete tuning[group][id];
  save();
}

// ---------------- Sound ----------------
function audio() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); scope = voiceScope(ac); drawScope(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function stopAll() { if (stopNarr) { stopNarr(); stopNarr = null; } }
function voiceNow(useShipped) {
  let P = useShipped ? { ...VOICE_DEFAULTS, ...shipped() } : current();
  if (group === 'voices' && $('rootK').checked && TABLES.rootK[id]) P = rootVoice(P, id);
  return P;
}
// Play something in the current voice; with "Same line" it's the same babble every time.
function play(fn, useShipped = false) {
  const a = audio(); stopAll();
  const s = $('sameLine').checked ? seed : 1 + Math.floor(Math.random() * 1e9);
  return seeded(s, () => fn(a, voiceNow(useShipped)));
}
function doMoment(kind) {
  lastPlay = () => doMoment(kind);
  if (group === 'beasts') { play((a, B) => beastAs(a, B, kind)); $('cap').textContent = ''; return; }
  const line = lineFor(kind);
  play((a, P) => sayAs(a, P, kind, { text: line ?? undefined }));
  $('cap').textContent = line ? `“${line}”` : '';
}
function doSay(text) {
  lastPlay = () => doSay(text);
  play((a, P) => { stopNarr = narrateAs(a, P, text); return stopNarr.dur; });
}
// Shipped first, then yours, with the same line.
function doAB() {
  if (!lastPlay) return;
  const was = lastPlay;
  const dur = playLastWith(true) || 1.5;
  setTimeout(() => { was(); toast('Now yours'); }, (dur + 0.5) * 1000);
  toast('Shipped voice');
}
function playLastWith(useShipped) {
  const kind = lastKind; const text = lastText;
  if (text != null) return play((a, P) => { stopNarr = narrateAs(a, P, text); return stopNarr.dur; }, useShipped);
  if (group === 'beasts') return play((a, B) => beastAs(a, B, kind), useShipped);
  return play((a, P) => sayAs(a, P, kind, { text: lineFor(kind) ?? undefined }), useShipped);
}
// The script line a moment says (the same one each time while "Same line" is on).
function lineFor(kind) {
  const lines = LINES[id] && LINES[id][kind]; if (!lines || !lines.length) return null;
  return lines[seed % lines.length];
}
let lastKind = 'select'; let lastText = null;

// ---------------- The script: js/voicelines.js (built from docs/voices.md) ----------------
const SCRIPT = LINES;

// ---------------- Drawing the page ----------------
function chipFor(g, i) {
  if (g === 'voices') { const F = FACTIONS.find((x) => x.id === i); return sigil(i, F.colour, 26, true); }
  if (g === 'narrator') return '<span class="chip" style="background:#6b4f24;color:#f4e2b6">J</span>';
  return '<span class="chip" style="background:#3a1414;color:#e9b1a8">' + BEAST_NAMES[i][0] + '</span>';
}
function nameFor(g, i) { return g === 'voices' ? FACTIONS.find((x) => x.id === i).name : g === 'narrator' ? 'Jaskier' : BEAST_NAMES[i] || i; }
function drawList() {
  const items = group === 'voices' ? FACTIONS.map((f) => f.id) : group === 'narrator' ? ['narrator'] : Object.keys(SHIPPED.beasts);
  $('whos').innerHTML = items.map((i) => {
    const tuned = group === 'narrator' ? Object.keys(tuning.narrator).length : tuning[group][i];
    return `<button class="who ${i === id ? 'on' : ''} ${tuned ? 'tuned' : ''}" data-i="${i}">${chipFor(group, i)}<span class="nm">${nameFor(group, i)}</span><span class="dot" title="Tuned"></span></button>`;
  }).join('');
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.g === group));
}
function fmt(v, step) { return step >= 1 ? String(Math.round(v)) : step >= 0.01 ? (+v).toFixed(2) : (+v).toFixed(3); }
function sliderHTML(s, val, shippedVal, key = s.k) {
  const changed = !same(val, shippedVal);
  return `<div class="sl ${changed ? 'changed' : ''}" data-k="${key}"><label>${s.l}<span class="ch">changed</span></label><span class="v" title="Double click to put back">${fmt(val, s.step)}</span>
    <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${val}">${s.h ? `<div class="h">${s.h}</div>` : ''}</div>`;
}
function drawMain() {
  const P = current(); const S = { ...(group === 'beasts' ? {} : VOICE_DEFAULTS), ...shipped() };
  $('tChip').innerHTML = chipFor(group, id); $('tName').textContent = nameFor(group, id);
  const F = FACTIONS.find((x) => x.id === id);
  $('tTag').textContent = group === 'voices' ? (F.root ? `Root: ${F.root}` : '') : group === 'narrator' ? 'tells the prologue and the epilogue' : 'monster';
  $('rootRow').style.display = group === 'voices' && F && F.root ? '' : 'none';
  // Moments
  const ms = group === 'beasts' ? Object.keys(TABLES.moments) : group === 'voices' ? Object.keys(TABLES.kinds) : [];
  $('moments').innerHTML = ms.map((k) => `<button data-m="${k}">${group === 'beasts' ? MOMENT_LABEL[k] || k : KIND_LABEL[k] || k}</button>`).join('')
    + (group === 'voices' ? '<button data-m="__all">All in turn</button>' : '');
  $('sayBox').style.display = group === 'beasts' ? 'none' : '';
  $('lineBtn').style.display = group === 'beasts' ? 'none' : '';
  if (!$('sayText').dataset.for || $('sayText').dataset.for !== group + id) {
    $('sayText').value = group === 'narrator' ? NARRATOR_LINES[0] : 'Orders, my lord? We march at first light, as you command.';
    $('sayText').dataset.for = group + id;
  }
  $('cap').textContent = '';
  // Sliders
  let html = '';
  if (group === 'beasts') {
    for (const [g, list] of BEAST_SLIDERS) html += `<fieldset><legend>${g}</legend>${list.map((s) => sliderHTML(s, P[s.k], S[s.k])).join('')}</fieldset>`;
    html += `<fieldset><legend>Character</legend><div class="sl" data-k="wave"><label>Tone</label><span></span>
      <select id="wave" style="grid-column:1/-1">${WAVES.map((w) => `<option ${P.wave === w ? 'selected' : ''}>${w}</option>`).join('')}</select>
      <div class="h">Sine is pure, triangle soft, square hollow, sawtooth buzzing.</div></div>
      <div class="flags">${BEAST_FLAGS.map(([k, l]) => `<label class="ck"><input type="checkbox" data-flag="${k}" ${P[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <div class="h note">Cackle jumps between the two pitches, Song swoops up and down, Hiss puts the rasp in front.</div></fieldset>`;
  } else {
    for (const [g, list] of VOICE_GROUPS) html += `<fieldset><legend>${g}</legend>${list.map((s) => sliderHTML(s, P[s.k], S[s.k])).join('')}</fieldset>`;
    html += `<fieldset><legend>Accent: vowels</legend><div class="note">Which vowel sounds the voice leans on. Raise a few and lower the rest.</div>${
      VOWEL_NAMES.map((n, i) => sliderHTML({ l: `${n} <span class="note">(as in ${VOWEL_HINT[n]})</span>`, min: 0, max: 3, step: 0.05 }, P.vowels[i], S.vowels[i], `vowels.${i}`)).join('')}</fieldset>`;
    html += `<fieldset><legend>Accent: consonants</legend><div class="note">What comes before each vowel, as shares of the whole.</div>${
      CONS.map(([l, h], i) => sliderHTML({ l, h, min: 0, max: 1, step: 0.01 }, P.cons[i], S.cons[i], `cons.${i}`)).join('')}</fieldset>`;
  }
  $('groups').innerHTML = html;
  // Starting points
  const A = group === 'beasts' ? BEAST_ARCH : ARCHETYPES;
  $('arch').innerHTML = Object.keys(A).map((k) => `<button data-a="${k}">${k}</button>`).join('');
}
function drawSummary() {
  const n = Object.keys(tuning.voices).length + (Object.keys(tuning.narrator).length ? 1 : 0) + Object.keys(tuning.beasts).length;
  $('summary').textContent = n ? `${n} voice${n === 1 ? '' : 's'} tuned in this browser.` : 'Every voice is as shipped.';
}

// ---------------- Scope ----------------
function drawScope() {
  const cv = $('scope'); const g = cv.getContext('2d'); const W = cv.width; const H = cv.height;
  const wave = new Uint8Array(scope.fftSize); const spec = new Uint8Array(scope.frequencyBinCount);
  const tick = () => {
    scope.getByteTimeDomainData(wave); scope.getByteFrequencyData(spec);
    g.fillStyle = '#0f0d0a'; g.fillRect(0, 0, W, H);
    // spectrum up to 5 kHz on a gentle log scale
    const ny = ac.sampleRate / 2; const bars = 90;
    for (let b = 0; b < bars; b++) {
      const f0 = 60 * Math.pow(5000 / 60, b / bars); const f1 = 60 * Math.pow(5000 / 60, (b + 1) / bars);
      let m = 0; for (let i = Math.floor(f0 / ny * spec.length); i <= Math.ceil(f1 / ny * spec.length); i++) m = Math.max(m, spec[i] || 0);
      const h = (m / 255) * H * 0.9; g.fillStyle = `rgba(201,164,92,${0.25 + m / 400})`; g.fillRect(b * W / bars, H - h, W / bars - 1, h);
    }
    g.strokeStyle = '#eadfc4'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < wave.length; i += 4) { const x = (i / wave.length) * W; const y = (wave[i] / 255) * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = '#7d6e55'; g.font = '18px Georgia'; ['200', '1k', '3k'].forEach((t, i) => { const f = [200, 1000, 3000][i]; g.fillText(t, Math.log(f / 60) / Math.log(5000 / 60) * W, H - 6); });
    requestAnimationFrame(tick);
  };
  tick();
}

// ---------------- Events ----------------
let toastT = 0;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1600); }
function replay() { if (lastPlay && $('autoPlay').checked) lastPlay(); }

document.querySelector('.tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  group = b.dataset.g; id = group === 'voices' ? 'marquise' : group === 'narrator' ? 'narrator' : 'nekker';
  lastPlay = null; lastText = null; drawList(); drawMain();
});
$('whos').addEventListener('click', (e) => {
  const b = e.target.closest('.who'); if (!b) return;
  id = b.dataset.i; lastPlay = null; lastText = null; drawList(); drawMain();
  if (group === 'beasts') { lastKind = 'growl'; doMoment('growl'); } else if (group === 'voices') { lastKind = 'select'; doMoment('select'); }
});
$('moments').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const m = b.dataset.m; lastText = null;
  if (m === '__all') { // every moment, one after another
    const ks = Object.keys(TABLES.kinds); let t = 0;
    ks.forEach((k) => { setTimeout(() => { lastKind = k; doMoment(k); }, t); t += 1700; });
    return;
  }
  lastKind = m; doMoment(m);
});
$('sayBtn').addEventListener('click', () => { lastText = $('sayText').value; doSay(lastText); });
$('lineBtn').addEventListener('click', () => {
  let lines = [];
  if (group === 'narrator') lines = NARRATOR_LINES; else for (const v of Object.values(SCRIPT[id] || {})) lines.push(...v);
  if (!lines.length) return;
  $('sayText').value = lines[Math.floor(Math.random() * lines.length)];
  lastText = $('sayText').value; doSay(lastText);
});
$('groups').addEventListener('input', (e) => {
  const r = e.target; if (r.type !== 'range') return;
  const box = r.closest('.sl'); const step = +r.step;
  box.querySelector('.v').textContent = fmt(+r.value, step);
});
$('groups').addEventListener('change', (e) => {
  const r = e.target; const box = r.closest('.sl');
  if (r.dataset.flag) { setVal(r.dataset.flag, r.checked); replay(); return; }
  if (r.id === 'wave') { setVal('wave', r.value); replay(); return; }
  if (r.type !== 'range') return;
  const k = box.dataset.k; const v = +r.value;
  if (k.includes('.')) { const [arr, i] = k.split('.'); const a = current()[arr]; a[+i] = v; setVal(arr, a); } else setVal(k, v);
  box.classList.toggle('changed', !same(current()[k.split('.')[0]], { ...(group === 'beasts' ? {} : VOICE_DEFAULTS), ...shipped() }[k.split('.')[0]]));
  replay();
});
$('groups').addEventListener('dblclick', (e) => { // put one setting back
  const v = e.target.closest('.v'); if (!v) return;
  const k = v.closest('.sl').dataset.k; const arr = k.split('.')[0];
  const sh = { ...(group === 'beasts' ? {} : VOICE_DEFAULTS), ...shipped() };
  if (k.includes('.')) { const a = current()[arr]; a[+k.split('.')[1]] = sh[arr][+k.split('.')[1]]; setVal(arr, a); } else setVal(k, sh[k]);
  drawMain(); replay();
});
$('arch').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const A = (group === 'beasts' ? BEAST_ARCH : ARCHETYPES)[b.dataset.a]; const P = current();
  const ranges = {}; for (const [, list] of [...VOICE_GROUPS, ...BEAST_SLIDERS]) for (const s of list) ranges[s.k] = s;
  for (const [k, op] of Object.entries(A)) {
    let v;
    if (Array.isArray(op) || typeof op === 'boolean') v = op;
    else { const n = parseFloat(op.slice(1)); v = op[0] === 'x' ? P[k] * n : op[0] === '+' ? P[k] + n : n; const s = ranges[k]; if (s) v = Math.min(s.max, Math.max(s.min, Math.round(v / s.step) * s.step)); v = +(+v).toFixed(4); }
    setVal(k, v);
  }
  drawMain(); toast(b.dataset.a); if (lastPlay) lastPlay(); else if (group !== 'narrator') { lastKind = group === 'beasts' ? 'growl' : 'select'; doMoment(lastKind); }
});
$('nudge').addEventListener('click', () => {
  const P = current(); const list = (group === 'beasts' ? BEAST_SLIDERS : VOICE_GROUPS).flatMap(([, l]) => l);
  for (const s of list) {
    if (Math.random() < 0.5) continue;
    const span = (s.max - s.min) * 0.08; let v = P[s.k] + (Math.random() * 2 - 1) * span;
    v = Math.min(s.max, Math.max(s.min, Math.round(v / s.step) * s.step)); setVal(s.k, +(+v).toFixed(4));
  }
  drawMain(); if (lastPlay) lastPlay();
});
$('newLine').addEventListener('click', () => { seed = 1 + Math.floor(Math.random() * 1e9); if (lastPlay) lastPlay(); });
$('again').addEventListener('click', () => { if (lastPlay) lastPlay(); });
$('ab').addEventListener('click', doAB);
$('wavBtn').addEventListener('click', async () => {
  if (!lastPlay) { toast('Play something first'); return; }
  const spec = { group, id, seed: $('sameLine').checked ? seed : 1 + Math.floor(Math.random() * 1e9), profile: voiceNow(false) };
  if (lastText != null) spec.text = lastText; else { spec.kind = lastKind; if (group === 'voices') spec.text = lineFor(lastKind) ?? undefined; }
  toast('Rendering...');
  const r = await labRender(spec);
  const a = document.createElement('a'); a.href = URL.createObjectURL(labWav(r));
  a.download = `${nameFor(group, id).replace(/[^A-Za-z0-9]+/g, '-')}-${lastText != null ? 'line' : lastKind}.wav`; a.click();
  toast('WAV downloaded');
});
$('vol').value = voiceVolume();
$('vol').addEventListener('input', () => setVoiceVolume(+$('vol').value));
$('resetOne').addEventListener('click', () => {
  if (group === 'narrator') tuning.narrator = {}; else delete tuning[group][id];
  save(); drawMain(); toast(`${nameFor(group, id)} is back to shipped`); if (lastPlay) lastPlay();
});
const exportText = (t) => JSON.stringify({ forge: 'woodland-voices', version: 1, ...t }, null, 1);
async function copy(text, msg) {
  $('io').value = text;
  try { await navigator.clipboard.writeText(text); toast(msg); } catch (_) { $('io').select(); toast('Select the text below and copy it'); }
}
$('copyOne').addEventListener('click', () => {
  const t = { voices: {}, narrator: {}, beasts: {} };
  if (group === 'narrator') t.narrator = tuning.narrator; else if (tuning[group][id]) t[group][id] = tuning[group][id];
  copy(exportText(t), `${nameFor(group, id)} copied`);
});
$('copyAll').addEventListener('click', () => copy(exportText(tuning), 'Copied. Paste it to Claude to make it permanent'));
$('importBtn').addEventListener('click', () => {
  try {
    const t = JSON.parse($('io').value);
    tuning = { voices: t.voices || {}, narrator: t.narrator || {}, beasts: t.beasts || {} };
    save(); drawMain(); toast('Settings loaded');
  } catch (_) { toast('That text is not Voice Forge settings'); }
});
$('resetAll').addEventListener('click', () => {
  if (!$('resetAll').dataset.sure) { $('resetAll').dataset.sure = '1'; $('resetAll').textContent = 'Sure? Click again'; setTimeout(() => { delete $('resetAll').dataset.sure; $('resetAll').textContent = 'Reset everything'; }, 3000); return; }
  tuning = { voices: {}, narrator: {}, beasts: {} }; save(); drawMain(); toast('Every voice is back to shipped');
  delete $('resetAll').dataset.sure; $('resetAll').textContent = 'Reset everything';
});
$('live').checked = (() => { try { return localStorage.getItem(LIVE) !== 'off'; } catch (_) { return true; } })();
$('live').addEventListener('change', () => { try { localStorage.setItem(LIVE, $('live').checked ? 'on' : 'off'); } catch (_) { /* ignore */ } toast($('live').checked ? 'The game will use your voices' : 'The game will use the shipped voices'); });
$('rootK').addEventListener('change', () => { if (lastPlay) lastPlay(); });
$('helpBtn').addEventListener('click', () => {
  $('cap').innerHTML = '<span style="font-style:normal;color:var(--ink)">Pick a voice on the left, then press a moment (Tapped, March, Attack...) or Say this. Move a slider and let go to hear the change; with "Same line each time" on, only your change is different. "Shipped, then mine" plays the original and then yours. Starting points push the voice towards a type. Double click a number to put that setting back. Everything saves in this browser and the game uses it at once. When you are happy, press "Copy all for Claude" and paste it to Claude to make it permanent for everyone.</span>';
});
document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !/TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); if (lastPlay) lastPlay(); } });

// Open on a voice given in the address (?v=eyrie, ?v=narrator, ?v=beast:ghoul).
const q = new URLSearchParams(location.search).get('v');
if (q === 'narrator') { group = 'narrator'; id = 'narrator'; } else if (q && q.startsWith('beast:') && SHIPPED.beasts[q.slice(6)]) { group = 'beasts'; id = q.slice(6); } else if (q && SHIPPED.voices[q]) id = q;
drawList(); drawMain(); drawSummary();
window.__forge = { tuning: () => tuning, current, play: doMoment, say: doSay };
