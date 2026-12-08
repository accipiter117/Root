// Lore quests (campaign, opts.quests; Matthew, 8 Dec 2026; plan in the project doc campaign-quests-plan).
// Quests decide who wins; VP is Prestige. Reaching 100 Prestige is a one-way unlock (p.unlocked): only
// then can an empire's Conquest end the game. Bots keep playing for VP as before; quests add a slightly
// stronger pull through goals.js (questGoals()).
//   Conquests (Nilfgaard, Redania): their places ruled and the enemy cleared from their side of the
//   Pontar, held from one round's start to the next, once unlocked: an outright win.
//   Everyone else has a quest with tiers (Triumph, Endured, Failed), judged when the game ends.
//   The game ends at round QT.rounds if nobody conquers: Triumph beats Endured beats Failed, Prestige
//   breaks ties. The empires there Endure if they hold their own capital.
//   The Doom (Wild Hunt): Ciri caught QT.hunt.marked times marks her; after her third escape the Battle of Kaer
//   Morhen decides it (wildhunt.js takeCiri, routEredin). The Hunt winning there is the Doom: outright.
// Numbers marked "placeholder" wait on the simulation rounds.
import { P, C, ruler, log, setWinner, GameOver, fname, fx, pawns, usePawn, addVP } from './engine.js';
import { THEME } from './theme.js';
import { allyOf } from './relations.js';

export const questsOn = (s) => !!(s && s.opts && s.opts.quests && s.opts.map === 'continent');
const marked = (s) => (s.opts && s.opts.questMarked) || QT.hunt.marked; // test option questMarked
export const QT = {
  rounds: 20, unlock: 100, seat: 0.5, // seat: Prestige per round per Conquest place an empire holds beyond its capital (every other round per place)
  // Set from 60 bot games (8 Dec 2026): Triumph about the top fifth of what bots reach, Endured about the middle.
  sco: { both: 13, one: 8 }, // insurgency tokens (median 10, top fifth 13)
  church: { temples: 7, burned: 8, endTemples: 4 }, // temples median 5, top fifth 7; nonhumans burned median 4, top fifth 8 (the Church never fights monsters, so that line is gone)
  witcher: { contracts: 27, realms: 9, endContracts: 20 }, // contracts done (median 24, top fifth 28) in 9 realms (median 8): the Path walked across the North, not round one town
  guilds: { houses: 3, realms: 2, endHouses: 2 }, // trading houses: median 1, top fifth 2, best 5
  mahakam: { halls: 5, endHalls: 3 }, // forges and halls: median 4, top fifth 5 (council crowns dropped: nearly every game wins all nine)
  skellige: { longhalls: 5, plunder: 6, endPlunder: 4 }, // longhalls median 3, top fifth 5; plunder median 4, top fifth 6
  hunt: { marked: 4 }, // captures that mark Ciri: 3 gave the Doom in 17 to 27% of 60-game runs, 4 in about 3%
};
// North of the Pontar (Matthew, 8 Dec 2026: Pontaria, Novigrad and Oxenfurt count as north). Skellige is neither.
const NORTH = ['Lan Exeter', 'Pont Vanis', 'Hengfors', 'Tretogor', 'Oxenfurt', 'Rinde', 'Baldhorn', 'Drakenborg', 'Novigrad', 'Temple Isle', 'Ard Carraigh', 'Daevon', 'Ban Ard', 'Ban Glean', 'Kaer Morhen', 'Pontaria'];
const ISLES = ['Kaer Trolde', 'Kaer Muire', 'Spikeroog'];
// Realms, for the Guilds' trading houses.
const REALM = {
  Kovir: ['Lan Exeter', 'Pont Vanis', 'Hengfors', 'Baldhorn'], Redania: ['Tretogor', 'Oxenfurt', 'Rinde', 'Drakenborg'], Novigrad: ['Novigrad', 'Temple Isle'],
  Kaedwen: ['Ard Carraigh', 'Daevon', 'Ban Ard', 'Ban Glean', 'Kaer Morhen'], Aedirn: ['Vengerberg', 'Aldersberg', 'Gulet', 'Eysenlaan', 'Loc Muinne', 'Vergen', 'Dol Blathanna'],
  Lyria: ['Lyria', 'Rivia'], Temeria: ['Vizima', 'Maribor', 'Ellander', 'Carreras', 'Mayena', 'Flotsam', 'Pontaria', 'Gors Velen', 'Thanedd'], Mahakam: ['Mahakam'],
  'The south coast': ['Brugge', 'Kerack', 'Cidaris', 'Bremervoord', 'Verden', 'Cintra'], Brokilon: ['Brokilon'], Skellige: ISLES,
};
const realmOf = (name) => Object.keys(REALM).find((k) => REALM[k].includes(name)) || name;
const id = (name) => (THEME.names ? THEME.names.indexOf(name) : -1);
const nameOf = (cid) => (THEME.names ? THEME.names[cid] : '');
const rules = (s, f, name) => { const c = id(name); return c >= 0 && ruler(s, c) === f; };
export const isNorth = (cid) => NORTH.includes(nameOf(cid));
export const isSouth = (cid) => !isNorth(cid) && !ISLES.includes(nameOf(cid));
const count = (s, test) => s.board.reduce((n, c) => n + (test(c) ? 1 : 0), 0);
const bldIn = (c, f, ts) => c.b.some((b) => b && b.f === f && ts.includes(b.t));

/** A contract here would count in a realm the witchers haven't worked yet (the Path wants five). */
export const newRealm = (s, cid) => questsOn(s) && !(qs(s).realms || []).includes(realmOf(nameOf(cid)));
/** The running tallies the quests read (s.qs). */
export function qs(s) { return (s.qs ||= { hold: {}, burned: 0, monBurned: 0, contracts: 0, ciriCaught: 0, doom: null, failsafe: false, kmWin: false }); }

// ---------- Tallies, called from the rules ----------
export function noteFell(s, f, n, by) { if (questsOn(s) && by === 'church' && (f === 'alliance' || f === 'mahakam') && n > 0) qs(s).burned += n; }
export function noteMonsterSlain(s, att, n) { if (questsOn(s) && att === 'church' && n > 0) qs(s).monBurned += n; }
export function noteContract(s, cid) { if (!questsOn(s)) return; const Q = qs(s); Q.contracts++; if (cid !== undefined) { const r = realmOf(nameOf(cid)); (Q.realms ||= []).includes(r) || Q.realms.push(r); } }
export function noteUnlock(s, p) {
  if (!questsOn(s) || p.unlocked || p.vp < QT.unlock) return;
  p.unlocked = true; log(s, `${fname(p.f)} reach ${QT.unlock} Prestige: their ${p.f === 'marquise' || p.f === 'eyrie' ? 'Conquest can now win the war' : 'quest now counts'}.`);
}

// ---------- The Conquests ----------
const CONQUEST = {
  marquise: { name: "The Emperor's Peace", places: ['Vizima', 'Novigrad', 'Tretogor'], enemy: 'eyrie', side: isSouth, capital: 'Vizima' },
  eyrie: { name: 'Crown of the North', places: ['Tretogor', 'Oxenfurt', 'Novigrad', 'Ard Carraigh'], enemy: 'marquise', side: isNorth, capital: 'Tretogor' },
};
const enemyPiecesOn = (s, f, side) => s.board.some((c) => side(c.id) && ((c.w[f] || 0) > 0 || (f === 'marquise' && (c.b.some((b) => b && b.f === f) || c.tok.some((t) => t.f === f)))));
/** Bot pull (goals.js): an empire fights the other harder on its own side of the Pontar, more once unlocked. */
export function conquestFight(s, att, def, cid) {
  if (!questsOn(s)) return 0; const q = CONQUEST[att]; if (!q || def !== q.enemy || !q.side(cid)) return 0;
  return 0.8 + (P(s, att).unlocked ? 0.8 : 0);
}
/** How much more an empire wants its Conquest places once it has the Prestige to win with them. */
export const conquestK = (s, f) => (questsOn(s) && CONQUEST[f] && P(s, f) && P(s, f).unlocked ? 1.8 : 1);
/** How far an empire is with its Conquest: { done, places: [[name, held]], clear }. */
export function conquest(s, f) {
  const q = CONQUEST[f]; if (!q) return null;
  const places = q.places.map((n) => [n, rules(s, f, n)]);
  // Redania: no Nilfgaardian piece north of the Pontar; Nilfgaard: no Redanian soldier south of it.
  const clear = s.opts.questClear === 'none' || !enemyPiecesOn(s, q.enemy, q.side); // test option questClear: 'none' drops the clear-side condition
  return { name: q.name, places, clear, done: places.every((x) => x[1]) && clear };
}

// ---------- Everyone's tier ----------
const TRI = 'Triumph'; const END = 'Endured'; const FAIL = 'Failed';
const symps = (s) => count(s, (c) => c.tok.some((t) => t.t === 'symp' && t.f === 'alliance'));
const templesN = (s) => count(s, (c) => c.tok.some((t) => t.t === 'temple' && t.f === 'church') || bldIn(c, 'church', ['temple']));
const ciriPawn = (s) => { const v = P(s, 'vagabond'); return v && v.team ? v.team.find((t) => t.char === 'thief') : null; };
/** A faction's quest: { name, tier, lines: [text, met] } for the faction screen and the outro. */
export function quest(s, f) {
  const p = P(s, f); if (!p) return null;
  const Q = qs(s);
  if (CONQUEST[f]) {
    const c = conquest(s, f);
    return { name: c.name, tier: c.done && p.unlocked ? TRI : rules(s, f, CONQUEST[f].capital) ? END : FAIL,
      lines: [...c.places.map(([n, h]) => [`Rule ${n}`, h]), [f === 'eyrie' ? 'No Nilfgaardian piece north of the Pontar' : 'No Redanian soldier south of the Pontar', c.clear], [`${QT.unlock} Prestige`, !!p.unlocked]] };
  }
  if (f === 'alliance') {
    const a = rules(s, f, 'Dol Blathanna'); const b = rules(s, f, 'Brokilon'); const n = symps(s);
    return { name: 'A Homeland', tier: a && b && n >= QT.sco.both ? TRI : (a || b) && n >= QT.sco.one ? END : FAIL,
      lines: [['Rule Dol Blathanna', a], ['Rule Brokilon', b], [`Insurgency in ${QT.sco.both} settlements (${n})`, n >= QT.sco.both]] };
  }
  if (f === 'church') {
    const t = templesN(s); const T = QT.church; const isle = rules(s, f, 'Temple Isle');
    return { name: 'The Purifying Flame', tier: t >= T.temples && Q.burned >= T.burned ? TRI : t >= T.endTemples && isle ? END : FAIL,
      lines: [[`Temples in ${T.temples} regions (${t})`, t >= T.temples], [`Burn ${T.burned} nonhumans (${Q.burned})`, Q.burned >= T.burned], ['Hold Temple Isle', isle]] };
  }
  if (f === 'vagabond') {
    const ci = ciriPawn(s); const free = !!ci && !ci.taken && !ci.dead; const W = QT.witcher;
    const rl = (Q.realms || []).length;
    return { name: 'The Path', tier: (free && (Q.kmWin || (Q.contracts >= W.contracts && rl >= W.realms))) ? TRI : free && Q.contracts >= W.endContracts ? END : FAIL,
      lines: [['Ciri free', free], [`${W.contracts} contracts done (${Q.contracts})`, Q.contracts >= W.contracts], [`In ${W.realms} realms (${rl})`, rl >= W.realms], ['Or drive Eredin back at Kaer Morhen', Q.kmWin]] };
  }
  if (f === 'guilds') {
    const nov = id('Novigrad'); const king = nov >= 0 && ['marquise', 'eyrie'].includes(ruler(s, nov)); const G = QT.guilds;
    const at = s.board.filter((c) => bldIn(c, 'guilds', ['trade'])); const realms = new Set(at.map((c) => realmOf(nameOf(c.id)))).size;
    const walls = nov >= 0 && !king && bldIn(C(s, nov), 'guilds', ['trade']);
    return { name: 'The Free City', tier: walls && at.length >= G.houses && realms >= G.realms ? TRI : !king || at.length >= G.endHouses ? END : FAIL,
      lines: [["Novigrad's walls held, no king in the city", walls], [`Trading houses in ${G.houses} settlements (${at.length})`, at.length >= G.houses], [`Across ${G.realms} realms (${realms})`, realms >= G.realms]] };
  }
  if (f === 'mahakam') {
    const gate = rules(s, f, 'Mahakam'); const verg = rules(s, f, 'Vergen'); const M = QT.mahakam;
    const halls = count(s, (c) => bldIn(c, 'mahakam', ['citadel', 'market']));
    return { name: 'Under the Mountain', tier: gate && verg && halls >= M.halls ? TRI : gate && halls >= M.endHalls ? END : FAIL,
      lines: [['Hold the Great Gate', gate], ['Hold Vergen', verg], [`Forges and halls in ${M.halls} regions (${halls})`, halls >= M.halls]] };
  }
  if (f === 'skellige') {
    const isles = ISLES.map((n) => [n, rules(s, f, n)]); const K = QT.skellige;
    const lh = count(s, (c) => bldIn(c, 'skellige', ['longhall'])); const pl = p.sk ? p.sk.plunder.length : 0;
    return { name: 'A King Crowned', tier: isles.every((x) => x[1]) && lh >= K.longhalls && pl >= K.plunder ? TRI : rules(s, f, 'Kaer Trolde') && pl >= K.endPlunder ? END : FAIL,
      lines: [...isles.map(([n, h]) => [`Rule ${n}`, h]), [`${K.longhalls} longhalls (${lh})`, lh >= K.longhalls], [`${K.plunder} plunder (${pl})`, pl >= K.plunder]] };
  }
  if (f === 'wildhunt') {
    const held = !!(p.wh && p.wh.ciri);
    return { name: 'The Elder Blood', tier: Q.ciriCaught >= marked(s) || held ? END : FAIL,
      lines: [[`Capture Ciri ${QT.hunt.marked} times (${Q.ciriCaught})`, Q.ciriCaught >= marked(s)], ['Then win the Battle of Kaer Morhen: the Doom', Q.doom === 'doom']] };
  }
  return null;
}
const RANK = { [TRI]: 2, [END]: 1, [FAIL]: 0 };

// ---------- Guide text (witcher guides, main.js guideHTML) ----------
export function questGuide(f) {
  const T = QT; const times = ['no', 'once', 'twice', 'three times', 'four times', 'five times'][T.hunt.marked] || `${T.hunt.marked} times`;
  const own = {
    marquise: [`The Emperor's Peace (Conquest): rule Vizima, Novigrad and Tretogor with no Redanian soldier south of the Pontar. Once you have ${T.unlock} Prestige, hold it from the start of one round to the start of the next and the war is won outright.`, 'Endured: hold Vizima when the war ends.', 'Seats of power: every other round, 1 Prestige for each Conquest place you rule besides Vizima.'],
    eyrie: [`Crown of the North (Conquest): rule Tretogor, Oxenfurt, Novigrad and Ard Carraigh with no Nilfgaardian piece north of the Pontar (Pontaria, Novigrad, Oxenfurt and Temple Isle count as north). Once you have ${T.unlock} Prestige, hold it from the start of one round to the start of the next and the war is won outright.`, 'Endured: hold Tretogor when the war ends. Its walls give your soldiers defending it one hit more.', 'Seats of power: every other round, 1 Prestige for each Conquest place you rule besides Tretogor.'],
    alliance: [`A Homeland. Triumph: rule Dol Blathanna and Brokilon with insurgency in ${T.sco.both} settlements. Endured: rule one of them with insurgency in ${T.sco.one}.`],
    church: [`The Purifying Flame. Triumph: temples in ${T.church.temples} regions and ${T.church.burned} Scoia'tael or dwarves burned over the war. Endured: temples in ${T.church.endTemples} regions and Temple Isle held.`],
    vagabond: [`The Path. Triumph: Ciri free and ${T.witcher.contracts} contracts done across ${T.witcher.realms} realms, or Geralt and Ciri together at Kaer Morhen driving Eredin back. Endured: Ciri free and ${T.witcher.endContracts} contracts done.`, `If the Hunt has caught Ciri ${times}, she flees to Kaer Morhen after her escape. Get your witchers there: if Eredin takes her at Kaer Morhen the world ends, though Vesemir, if he is there, will die in her place once.`],
    guilds: [`The Free City. Triumph: a trading house in Novigrad with no king ruling it, and trading houses in ${T.guilds.houses} settlements across ${T.guilds.realms} realms. Endured: Novigrad free of kings, or ${T.guilds.endHouses} trading houses.`],
    mahakam: [`Under the Mountain. Triumph: hold the Great Gate and Vergen with forges and halls in ${T.mahakam.halls} regions. Endured: hold the Gate with ${T.mahakam.endHalls} forges or halls.`],
    skellige: [`A King Crowned. Triumph: rule Kaer Trolde, Kaer Muire and Spikeroog with ${T.skellige.longhalls} longhalls and ${T.skellige.plunder} plunder. Endured: hold Kaer Trolde with ${T.skellige.endPlunder} plunder.`],
    wildhunt: [`The Elder Blood. Catch Ciri ${times} and she flees for Kaer Morhen. Take her there and the White Frost comes: the Doom, a victory over every realm.`, `Endured: Ciri caught ${times}, or held aboard Naglfar when the war ends.`],
  }[f] || [];
  return [...own, `The war: points are Prestige and no longer end the game. It ends when an empire completes its Conquest, at the Doom, or after round ${T.rounds}, when the best result wins (Triumph, then Endured), with Prestige breaking ties. An ally of a conquering empire who has at least Endured shares the win.`];
}

// ---------- Ending the game ----------
function finish(s, f, reason, conq = false) {
  const co = [];
  s.questTiers = Object.fromEntries(s.players.map((p) => [p.f, (quest(s, p.f) || {}).tier || FAIL]));
  setWinner(s, f, reason);
  // Quests replace the "within 10 VP" rule: an ally of the winner shares it with Endured or better.
  delete s.coWinner; delete s.coWinners; delete s.allyMissed;
  const al = allyOf(s, f);
  if (al && conq) { if (RANK[s.questTiers[al]] >= 1) co.push(al); else s.allyMissed = al; } // only a Conquest is shared; a Triumph at the end is personal
  if (co.length) { s.coWinner = co[0]; s.coWinners = co; }
  throw new GameOver(f);
}
/** At the start of each round (game.js): Conquests held a full round win; past the last round, tiers decide. */
export function questsRoundStart(s) {
  if (!questsOn(s)) return;
  const Q = qs(s);
  for (const f of Object.keys(CONQUEST)) {
    const p = P(s, f); if (!p) continue;
    const c = conquest(s, f);
    if (!c.done || !p.unlocked) { delete Q.hold[f]; continue; }
    if (Q.hold[f] === undefined) { Q.hold[f] = s.round; log(s, `${f === 'eyrie' ? 'Redania' : 'Nilfgaard'} hold everything ${c.name} asks. Hold it one more round and the war is won.`); continue; }
    if (s.round > Q.hold[f]) finish(s, f, c.name, true);
  }
  // Seats of power (opts.seatVP, Prestige per round for each Conquest place an empire rules beyond its
  // capital; fractions carry over): holding the North's great cities is how an empire earns its renown.
  const seat = s.opts.seatVP ?? QT.seat;
  if (seat) for (const f of Object.keys(CONQUEST)) {
    const p = P(s, f); if (!p) continue;
    const n = CONQUEST[f].places.filter((x) => x !== CONQUEST[f].capital && rules(s, f, x)).length;
    Q.seat = Q.seat || {}; Q.seat[f] = (Q.seat[f] || 0) + n * seat;
    const whole = Math.floor(Q.seat[f]); if (whole > 0) { Q.seat[f] -= whole; addVP(s, f, whole, 'seats of power'); }
  }
  if (s.round > QT.rounds) {
    const key = (p) => RANK[(quest(s, p.f) || {}).tier || FAIL] + (CONQUEST[p.f] && conquest(s, p.f).done && p.unlocked ? 1 : 0); // an empire holding its Conquest at the end outranks any Triumph
    const best = s.players.slice().sort((a, b) => key(b) - key(a) || b.vp - a.vp)[0];
    finish(s, best.f, `${(quest(s, best.f) || {}).name || 'the most Prestige'} (${(quest(s, best.f) || {}).tier || FAIL}) after ${QT.rounds} rounds`);
  }
}
/** The Doom: the Hunt wins outright. */
export function doom(s) {
  qs(s).doom = 'doom';
  log(s, 'Ciri falls at Kaer Morhen. The White Frost comes, and with it the Wild Hunt\'s victory over every realm.');
  finish(s, 'wildhunt', 'the Doom');
}

// ---------- The Doom chain, from wildhunt.js ----------
export const kaerMorhen = () => id('Kaer Morhen');
/** Tretogor's walls (quests): Redania's soldiers defending their capital deal one hit more, as Nilfgaard's do at the Palace. */
export const tretogorWalls = (s, cid) => questsOn(s) && s.opts.tretogorWalls === true && cid === id('Tretogor');
/** Ciri caught (takeCiri): counts toward her being marked. */
export function noteCiriCaught(s) { if (questsOn(s)) qs(s).ciriCaught++; }
/** Ciri freed (freeCiri): after the third capture she flees for Kaer Morhen and the flight begins. */
export function noteCiriFree(s) {
  if (!questsOn(s)) return;
  const Q = qs(s);
  if (!Q.doom && Q.ciriCaught >= marked(s)) { Q.doom = 'flight'; log(s, 'Marked by the Hunt, Ciri flees for Kaer Morhen. Eredin will follow.'); return true; }
  return false;
}
export const inFlight = (s) => questsOn(s) && qs(s).doom === 'flight';

/** Vesemir dies for good (three witchers crowding, or the failsafe at Kaer Morhen). */
export async function vesemirFalls(s, text) {
  const p = P(s, 'vagabond'); const ves = p && p.team && pawns(s).find((w) => w.char === 'tinker'); if (!ves) return;
  const at = ves.loc;
  if (p.vb.who === ves.i) { const o = pawns(s).find((w) => w.i !== ves.i); if (o) usePawn(s, o.i); }
  p.team[ves.i].dead = true; p.team[ves.i].loc = null;
  log(s, text);
  await fx(s, { k: 'witcherDies', w: ves.i, at, why: text });
}
