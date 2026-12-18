// The campaign's prologue (Dec 2026, Matthew): Jaskier sets the scene by the fire, twenty years on,
// while the camera tours the starting board with no HUD. Plays on the first campaign, then whenever the
// menu's Prologue setting is on (Full: all eight factions; Short: the four great powers).
// prologueScenes() builds the script from the board as dealt (where the Scoia'tael rose, Nilfgaard's
// garrisons); playPrologue() runs it with the camera function main.js passes in. Text only, no rules.
import { loadCourt, courtFrame, courtLen } from './court.js';
import { THEME } from './theme.js';
import { FORESTS } from './data.js';

const id = (name) => (THEME.names ? THEME.names.indexOf(name) : -1);
const ids = (...names) => names.map(id).filter((c) => c >= 0);

/**
 * The scenes for this board. Each is { at: [settlement ids] or null for the whole map, z: the closest
 * zoom, lines: [...] }; `short` marks the scenes kept in the short intro.
 */
/** The witchers' scene: one witcher at Kaer Morhen, or (three witchers) Geralt and Vesemir setting out from
 * Kaer Morhen or from the wilds by White Orchard, as chosen on the setup screen. */
function witchers(s) {
  const v = s.players.find((p) => p.f === 'vagabond');
  const loc = v && v.team ? v.team[0].loc : null;
  if (loc && loc.k === 'f' && FORESTS[loc.id]) return { at: [{ x: FORESTS[loc.id].x, y: FORESTS[loc.id].y }], z: 3.4, short: true, lines: [
    'Down in Temeria, in the wilds outside White Orchard, two riders made camp by a burnt-out inn: Geralt of Rivia, and old Vesemir, who taught him everything worth knowing.',
    'They had come south on the trail of someone dear to them both. And war is good for business, if your business is killing what crawls out of the battlefields.'] };
  if (v && v.team) return { at: ids('Kaer Morhen'), z: 3.4, short: true, lines: [
    'And high in the Blue Mountains, in the ruins of Kaer Morhen, two witchers sharpened their swords: Geralt of Rivia, and old Vesemir, the last of the old school.',
    'War is good for business, if your business is killing what crawls out of the battlefields. Coin is coin, as they say. Though these two were looking for someone, too.'] };
  return { at: ids('Kaer Morhen'), z: 3.4, short: true, lines: [
    'And high in the Blue Mountains, in the ruins of Kaer Morhen, a witcher sharpened two swords: steel for men, silver for monsters.',
    'War is good for business, if your business is killing what crawls out of the battlefields. Coin is coin, as they say. Though this witcher was looking for someone, too.'] };
}

// The Scoia'tael rising (opts.elfRise): elves are out across the North from the start, and the
// uprising begins where the player chose (Vergen, Dol Blathanna or Brokilon).
function elvesRising(s, at) {
  const spread = ids('Dol Blathanna', 'Brokilon', 'Vergen', 'Loc Muinne', 'Flotsam', 'Novigrad');
  const first = at === id('Vergen')
    ? { at: ids('Vergen'), z: 3.4, short: true, lines: [
      'And in Vergen, the free town in the Pontar valley where dwarf and elf had once held the walls together, the first fires of the uprising were lit.',
      'The dwarves of Mahakam looked the other way, and now and then they handed over an axe.'] }
    : at === id('Brokilon')
      ? { at: ids('Brokilon'), z: 3.2, short: true, lines: [
        'Under the dark eaves of Brokilon, where the dryads suffer no man to walk and live, the uprising began.',
        'Queen Eithné gave the commandos shelter, and asked only that they bring the war to the men who burned her borders.'] }
      : { at: ids('Dol Blathanna'), z: 3.2, short: true, lines: [
        'In Dol Blathanna, the Valley of Flowers, the uprising began. The elves remembered every wrong ever done to them, and that is a great many wrongs.',
        'Nilfgaard had promised them a homeland. Elves know what an emperor\'s promise is worth.'] };
  return [
    { at: spread, z: 1.4, short: true, lines: [
      'Then there were the elves. They had been here first, and every city on the Pontar stands on the bones of one of theirs.',
      'The North had hunted them for two hundred years. Now the Scoia\'tael were everywhere: in the forests of Brokilon, the hills of Dol Blathanna, the reeds by Flotsam, the ruins of Loc Muinne, even the gutters of Novigrad.'] },
    first];
}

export function prologueScenes(s, full) {
  const has = (f) => s.players.some((p) => p.f === f);
  const smaller = () => { // the short intro's nod to the factions it skips
    const w = [['guilds', 'the merchants'], ['church', 'the priests'], ['mahakam', 'the dwarves'], ['skellige', 'the islanders']].filter(([f]) => has(f)).map(([, n]) => n);
    if (!w.length) return '';
    const list = w.length === 1 ? w[0] : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`;
    return `${list[0].toUpperCase()}${list.slice(1)} ${w.length === 1 ? 'had their' : 'all had their'} own games to play. `;
  };
  const elves = s.scoiaHome ?? s.opts.scoiaHome;
  const inBrokilon = elves === id('Brokilon');
  const nilf = s.board.filter((c) => (c.w.marquise || 0) > 0 || c.b.some((b) => b && b.f === 'marquise')).map((c) => c.id);
  const all = [
    { at: null, z: 1, short: true, lines: [
      'Gather round, friends, and fill my cup. You want the tale of the war? Then you shall have it, as only Jaskier can tell it.',
      'The year was 1272, and the whole North was burning.'] },
    { at: ids('Vizima'), z: 3.4, short: true, act: 'foltest', lines: [
      'King Foltest of Temeria lay dead, cut down by a witcher in Nilfgaard\'s pay. A cowardly business.',
      'Emperor Emhyr var Emreis did not let his grief slow him down. His legions marched north in black and gold, and Vizima, Foltest\'s own capital, fell before the ink on the death notice was dry.'] },
    { at: nilf.length ? nilf : ids('Vizima', 'Vengerberg', 'Cintra'), z: 1.5, short: true, lines: [
      'Cintra, Aedirn, Temeria, Velen: the Golden Sun flew over all of it.',
      'From his new palace the Emperor looked across the Pontar, and he wanted what lay on the other side.'] },
    { at: ids('Tretogor', 'Oxenfurt'), z: 2.6, short: true, lines: [
      'On that other side sat Radovid the Fifth, King of Redania. Some called him mad and some called him a genius, and I have never met two people who agreed on which.',
      'He had already swallowed Kaedwen whole. Now he gathered his armies at Tretogor and Oxenfurt, to drive the Empire back into the sea.'] },
    { at: ids('Novigrad'), z: 3.4, lines: [
      'Between the two armies stood Novigrad, the greatest city in the world, or so its merchants will tell you, right before they tell you the price.',
      'The Free City bowed to no king. Its guilds had grown fat on every war before this one, and meant to grow fatter still.',
      'I lived there myself in those days, young and devastatingly handsome, singing for my supper by the harbour. Look closely and you may catch me at it still.'] },
    { at: ids('Temple Isle', 'Novigrad'), z: 3.2, need: 'church', lines: [
      'Yet Novigrad\'s streets smelled of smoke. The Church of the Eternal Fire was burning mages in the squares, and its witch hunters walked with Radovid\'s blessing.',
      'A dangerous time to be a sorceress. Or a poet with interesting friends.'] },
    ...(!has('alliance') ? [] : s.opts && s.opts.elfRise ? elvesRising(s, elves) : [inBrokilon
      ? { at: ids('Brokilon'), z: 3.2, short: true, lines: [
        'Under the dark eaves of Brokilon, where the dryads suffer no man to walk and live, the Scoia\'tael sharpened their arrows.',
        'Queen Eithné gave the commandos shelter, and asked only that they bring the war to the men who burned her borders.',
        'They had trusted an emperor\'s promises once. They would not make that mistake twice. Probably.'] }
      : { at: ids('Dol Blathanna'), z: 3.2, short: true, lines: [
        'In Dol Blathanna, the Valley of Flowers, the elves remembered every wrong ever done to them, and that is a great many wrongs.',
        'The Scoia\'tael came down from the hills with bows and long memories. Nilfgaard had promised them a homeland. Elves know what an emperor\'s promise is worth.'] }]),
    { at: ids('Mahakam', 'Vergen'), z: 2.4, need: 'mahakam', lines: [
      'In the mountains of Mahakam the dwarves kept their gates shut and their forges roaring. They had bled for the North at Brenna, and they had not forgotten the cost.',
      'This time they would sell good steel to whoever could pay for it, and keep their mountain for themselves.'] },
    { at: ids('Kaer Trolde'), z: 3.2, need: 'skellige', lines: [
      'Far out over the Great Sea, the Isles of Skellige buried a king and quarrelled over the next.',
      'Meanwhile their longships smelled weakness on the wind, and the coasts of the North have always been rich pickings.'] },
    ...(has('vagabond') ? [witchers(s)] : []),
    ...(s.players.some((p) => p.f === 'wildhunt') ? [ // the Wild Hunt is in this war: Ciri arrives, and they follow
      { at: ids('Spikeroog'), z: 3.6, short: true, act: 'portal', lines: [
        'And then, on a winter\'s night out on Spikeroog, the sky itself tore open.',
        'A girl with ashen hair fell out of the light and ran for the sea. Ciri, the Lady of Time and Space, and she was being hunted.'] },
      { at: ids('Novigrad'), z: 3.2, short: true, act: 'ciri', lines: [
        'She took a boat and made for Novigrad, the one city big enough to lose a girl in.'] },
      { at: ids('Spikeroog'), z: 3.4, short: true, act: 'hunt', lines: [
        'Then the sky over Spikeroog split once more, and out of the light came Naglfar, the ship of dead men\'s nails.',
        'Eredin, King of the Wild Hunt, rode ashore with his Red Riders at his back. They had come for Ciri, and woe to anyone who stood in their way.'] },
    ] : [{ at: ids('Kaer Morhen', 'Ard Carraigh', 'Tretogor'), z: 1.3, lines: [
      'And over all of it, the sky was turning cold. Riders in black armour were seen on the winter wind.',
      'The Wild Hunt was coming. When the frost came, every army in the North would have to decide what it feared more.'] }]),
    { at: null, z: 1, short: true, lines: [full
      ? 'So the pieces were set upon the board. Pour me another, and I will tell you how it played out.'
      : smaller() ? `${smaller()}But pour me another, and I will tell you how it played out.` : 'So the pieces were set upon the board. Pour me another, and I will tell you how it played out.'] },
  ];
  // A campaign may leave factions out (the setup screen): their scenes go too.
  const kept = all.filter((x) => !x.need || has(x.need));
  return full ? kept : kept.filter((x) => x.short);
}

// ---------- The player ----------
const $ = (x) => document.getElementById(x);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TITLE_MS = 4000; // the shortest time the title card ("The Continent, 1272") is shown

/**
 * Run the prologue. `frame(at, z, ms)` moves the camera (main.js); `ready()` resolves once the map has
 * drawn. Click or Space brings in the next line (and on the last, the next scene); Escape or Skip ends it.
 * `onScene(i, n)` is told as each scene starts and `onEnd()` once the tale is told (the season fade).
 */
export async function playPrologue(scenes, { frame, ready, swap, speak, title, onScene, onArrive, onEnd, busy }) {
  const root = $('prologue'); const cap = $('plCap'); const black = $('plBlack');
  // The title card: the prologue's by default; the epilogue passes its own (and has nothing to load).
  const T = title || { year: 'The Continent, 1272', by: 'as told by Jaskier, poet and troubadour', load: 'Drawing the Continent…' };
  const tc = root.querySelector('.pl-title');
  if (tc) { tc.querySelector('.pl-year').textContent = T.year; tc.querySelector('.pl-by').textContent = T.by; const ld = tc.querySelector('.pl-load'); ld.textContent = T.load || ''; ld.style.display = T.load ? '' : 'none'; }
  let skip = false; let next = null; // next(): hurry the current scene along
  let hush = () => {}; // stops the narrator's current line
  // Old Jaskier himself, bottom left: strumming on the title card and between lines, singing while he
  // talks, and a bow at the end (js/court.js, bard-old).
  const bard = $('plBard'); let talkTill = 0; let bow = 0; let bardOn = true;
  loadCourt();
  const bardTick = () => {
    if (!bardOn) return;
    const now = Date.now(); let src = null;
    if (bow) { const i = Math.min((courtLen('bard-old', 'command') || 1) - 1, Math.floor((now - bow) / 110)); src = courtFrame('bard-old', 'command', i); }
    else if (now < talkTill) src = courtFrame('bard-old', 'speak', Math.floor(now / 140) % (courtLen('bard-old', 'speak') || 1));
    else src = courtFrame('bard-old', 'idle', Math.floor(now / 150) % (courtLen('bard-old', 'idle') || 1));
    if (bard && src && bard.getAttribute('src') !== src) bard.setAttribute('src', src);
    if (bard && src) bard.classList.add('on');
    requestAnimationFrame(bardTick);
  };
  requestAnimationFrame(bardTick);
  const talk = (t) => { hush(); hush = speak ? speak(t) : () => {}; talkTill = Date.now() + Math.max(1200, (hush.dur || 0) * 1000 || t.split(' ').length * 260); const h0 = hush; hush = Object.assign(() => { talkTill = 0; h0(); }, { dur: h0.dur }); };
  const onKey = (e) => {
    if (e.key === 'Escape') { skip = true; if (next) next(); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { if (next) next(); } else return;
    e.preventDefault(); e.stopPropagation();
  };
  const onClick = (e) => { if (e.target.closest('#plSkip')) { skip = true; } if (next) next(); };
  document.addEventListener('keydown', onKey, true);
  root.addEventListener('click', onClick);
  document.body.classList.add('prologue');
  root.classList.remove('hidden'); black.classList.remove('gone'); cap.innerHTML = '';
  const titleT0 = Date.now(); // the title card stays up at least TITLE_MS, however quickly the map is ready
  // The loading screen: the title card stays up until the map has drawn, plus a moment for the armies.
  await ready(); await wait(600);
  { const left = TITLE_MS - (Date.now() - titleT0); if (left > 0 && !skip) await wait(left); }
  if (scenes.length) await frame(scenes[0].at, scenes[0].z, 0);
  black.classList.add('gone');
  await wait(900);
  for (const [i, sc] of scenes.entries()) {
    if (skip) break;
    // a scene's animation still playing (busy) keeps its caption and camera until it ends, unless skipped
    if (busy && busy() && i > 0) await Promise.race([busy(), new Promise((r) => { const iv = setInterval(() => { if (skip) { clearInterval(iv); r(); } }, 150); })]);
    if (skip) break;
    if (onScene) onScene(i, scenes.length, sc);
    cap.classList.add('out'); await wait(450); cap.innerHTML = ''; cap.classList.remove('out');
    await frame(sc.at, sc.z, sc === scenes[0] ? 0 : 2600);
    if (skip) break;
    if (onArrive) onArrive(i, sc); // the scene's animation plays once the camera has arrived
    // Lines fade in one at a time, each spoken; Space or a click brings in the next line at once (cutting
    // Jaskier off and starting him on it), and on the last line moves to the next scene.
    const els = sc.lines.map((t) => { const p = document.createElement('p'); p.textContent = t; cap.appendChild(p); return p; });
    let pushed = false;
    for (const p of els) {
      if (skip) break;
      p.classList.add('in');
      talk(p.textContent);
      const ms = Math.max(900 + p.textContent.split(' ').length * 260, ((hush.dur || 0) * 1000) - 300); // reading time, or as long as Jaskier takes
      pushed = false;
      await new Promise((r) => { next = () => { pushed = true; r(); }; setTimeout(r, ms); });
    }
    els.forEach((p) => p.classList.add('in'));
    if (pushed) hush(); // moved on from the last line: on to the next scene
    else if (!skip) await new Promise((r) => { next = () => { hush(); r(); }; setTimeout(r, 2200); });
    next = null;
  }
  hush();
  if (!skip) { bow = Date.now(); await wait(1500); }
  if (onEnd) onEnd();
  cap.classList.add('out');
  black.classList.remove('gone');
  await wait(700);
  if (swap) swap(); // back to the real board (setup still to come) behind the black
  await frame(null, 1, 0);
  black.classList.add('gone');
  document.removeEventListener('keydown', onKey, true);
  root.removeEventListener('click', onClick);
  document.body.classList.remove('prologue');
  await wait(600);
  root.classList.add('hidden'); cap.classList.remove('out'); cap.innerHTML = '';
  bardOn = false; if (bard) bard.classList.remove('on');
}
