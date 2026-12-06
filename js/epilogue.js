// The campaign's epilogue (Dec 2026, Matthew): once someone wins, Jaskier tells by the fire, twenty years
// on, how the realm ended up. The camera tours the final board with no HUD, like the prologue, and the
// script is picked from how this game went: who won and how (a rout, a whisker, a late steal), each
// faction's own ending told as story (never "objective met"), the places fought over most, the Wild
// Hunt, the monsters and the dead. It reads the board and s.chron (the chronicle the engine keeps,
// engine.js chron()/chronRound()). Text only: nothing here touches the rules.
import { THEME } from './theme.js';
import { ruler, countOnMap } from './engine.js';
import { MONSTERS } from './monsters.js';

const id = (name) => (THEME.names ? THEME.names.indexOf(name) : -1);
const ids = (...names) => names.map(id).filter((c) => c >= 0);
const place = (cid) => (THEME.names && THEME.names[cid]) || 'that place';

const NAME = { marquise: 'Nilfgaard', eyrie: 'Redania', alliance: "the Scoia'tael", vagabond: 'the Witcher', guilds: 'the Guilds of Novigrad', church: 'the Church of the Eternal Fire', mahakam: 'the dwarves of Mahakam', skellige: 'Skellige' };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const PLURAL = new Set(['guilds', 'alliance', 'mahakam']); // "the Guilds hold", "Nilfgaard holds"
const vb3 = (f, one, many) => (PLURAL.has(f) ? many : one);
const SEAT = { marquise: 'Vizima', eyrie: 'Tretogor', vagabond: 'Kaer Morhen', guilds: 'Novigrad', church: 'Temple Isle', mahakam: 'Mahakam', skellige: 'Kaer Trolde' };
const WITCHER = { thief: ['Ciri', 'she', 'her'], tinker: ['Vesemir', 'he', 'him'], ranger: ['Geralt', 'he', 'him'] };

// The same game always gets the same words (so hearing it again matches); different games differ.
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function epilogueScenes(s, full = true) {
  const pick = (key, arr) => arr[hash(`${s.seed}:${key}`) % arr.length];
  const ch = s.chron || {};
  const P = (f) => s.players.find((p) => p.f === f);
  const has = (f) => !!P(f);
  const ruled = (f) => s.board.filter((c) => ruler(s, c.id) === f).map((c) => c.id);
  const firstRuled = (f) => Object.entries(ch.first || {}).filter(([, r]) => r === f).length;
  const W = s.winner; const byVp = s.players.slice().sort((a, b) => b.vp - a.vp);
  const second = byVp.find((p) => p.f !== W);
  const margin = (P(W) ? P(W).vp : 0) - (second ? second.vp : 0);
  const lead = ch.lead || [];
  const ledMost = (() => { const n = {}; lead.forEach((f) => { if (f) n[f] = (n[f] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1])[0]; })();
  const lateSteal = ledMost && ledMost[0] !== W && ledMost[1] >= lead.length / 2 && lead.slice(0, -3).filter((f) => f === W).length <= 1;
  const vb = P('vagabond'); const [wName, he, him] = WITCHER[(vb && vb.vb && vb.vb.char) || 'ranger'] || WITCHER.ranger;
  const nm = (f) => (f === 'vagabond' ? wName : NAME[f]);
  const seatOf = (f) => (f === 'alliance' ? [s.scoiaHome ?? id('Dol Blathanna')] : ids(SEAT[f]));
  const frameOf = (f) => { const r = ruled(f); return r.length >= 3 ? r : r.length ? [...new Set([...r, ...seatOf(f)])] : seatOf(f); };
  const scenes = [];
  const add = (at, z, lines, short = false) => { const L = lines.filter(Boolean); if (L.length) scenes.push({ at, z, lines: L, short }); };

  // ---- Opening ----
  add(null, 1, [
    pick('open', [
      'Twenty winters on, and still they ask me how the war ended. Sit closer to the fire, then. It is not a short tale, and not a kind one.',
      'So. Twenty years gone, and the bards still get it wrong. All but one. Fill my cup, and I will tell it properly.',
      'You want the end of the story? Everyone wants the end. Very well, but you will hear it the way it happened, not the way the victors paint it.',
    ]),
    s.round <= 11 ? 'It was over quicker than anyone dared hope, which is to say it still took far too long.'
      : s.round >= 16 ? 'It dragged on through more winters than any of us had boots for.' : null,
  ], true);

  // ---- The crown ----
  const WIN = {
    marquise: ['In the end it was the Golden Sun. Emperor Emhyr took the North the way he took everything: patiently, and then all at once.', 'Nilfgaard won, of course. Empires usually do. It is the one thing they are truly good at.'],
    eyrie: ['It was Radovid who won it. The mad king, the clever king; by the end nobody dared call him anything but king.', 'Redania held the North, and Radovid held Redania by the throat. A victory, I suppose, if you were not standing too near the pyres.'],
    alliance: ['And then the impossible happened. The Scoia\'tael won. The elves who had nothing took everything, and the humans were left to learn what it is to be the ones hiding in the woods.'],
    vagabond: [`Would you believe it? The war was won by a witcher. ${wName} wanted no part of it, and so of course it all fell to ${him}.`],
    guilds: ['Novigrad won. Not with swords, mind you. With ledgers. When the smoke cleared, every crown in the North owed the guilds money, and a crown in debt is a crown that does as it is told.'],
    church: ['The Eternal Fire won, and the North burned bright for it. I will say no more about that, for I have friends who were not so lucky.'],
    mahakam: ['The dwarves won. Nobody saw it coming except the dwarves, who had been saying so for three hundred years.'],
    skellige: ['Skellige won the war, which surprised everyone, Skellige included. The islanders came for plunder and stayed for the crown.'],
  };
  const co = (s.coWinners || (s.coWinner ? [s.coWinner] : [])).filter((f) => f !== W);
  add(W ? frameOf(W) : null, 2.2, [
    W ? pick('win', WIN[W] || [`${cap(nm(W))} won the war.`]) : 'Nobody won, in the end. They simply ran out of soldiers.',
    lateSteal ? `And the cheek of it! ${cap(nm(ledMost[0]))} had led for most of the war, and ${nm(W)} snatched it away at the very end.`
      : second && margin <= 8 ? `It was a near thing. ${cap(nm(second.f))} came within a whisker of it, and ${second.f === 'vagabond' ? 'has been insufferable about it' : 'have been bitter about it'} ever since.`
        : margin >= 30 ? 'It was not close. By the end the others were not fighting for victory, only for whatever scraps they could keep.' : null,
    co.length ? `${cap(co.map(nm).join(' and '))} shared in the spoils, as allies do when the winning side remembers them.` : null,
    s.allyMissed ? `${cap(nm(s.allyMissed))} had been their ally, but stood too far behind when the reckoning came, and got a handshake and nothing else.` : null,
  ], true);

  // ---- Places fought over ----
  const dead = Object.entries(ch.dead || {}).map(([c, n]) => [+c, n]).sort((a, b) => b[1] - a[1]);
  const killers = Object.entries(ch.killed || {}).sort((a, b) => b[1] - a[1]);
  const keys = ids('Vizima', 'Tretogor', 'Novigrad', 'Oxenfurt', 'Vergen', 'Temple Isle');
  const flipped = keys.map((c) => [c, (ch.hands || {})[c] || 0]).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
  if (flipped.length) {
    const [c] = flipped[0]; const now = ruler(s, c);
    const most = Object.entries((ch.held || {})[c] || {}).sort((a, b) => b[1] - a[1])[0];
    add([c], 3, [
      pick('flip' + c, [
        `Poor ${place(c)}. It changed masters so often the townsfolk kept a different flag for every day of the week.`,
        `${place(c)} was passed from hand to hand like a jug at a wedding, and came out of it just as empty.`,
      ]),
      cap(`${most && most[0] !== now ? `${nm(most[0])} held it longest, but ` : ''}${now ? `${nm(now)} ${vb3(now, 'holds', 'hold')} it now` : 'nobody holds it now'}. Ask me again next year.`),
    ]);
  }
  if (dead.length && dead[0][1] >= 8 && (!flipped.length || dead[0][0] !== flipped[0][0])) {
    const c = dead[0][0];
    add([c], 2.8, [
      `But if you want to know where the war was truly fought, go to ${place(c)}. Every spring the ploughs still turn up bones there.`,
      killers.length ? `${cap(nm(killers[0][0]))} did the most killing in that war, and ${killers[0][0] === 'vagabond' ? 'never speaks of it' : vb3(killers[0][0], 'still sings about it', 'still sing about it')}.` : null,
    ], true);
  }

  // ---- Each faction's own ending ----
  const ending = {
    marquise() {
      const now = ruled('marquise').length; const was = firstRuled('marquise') || 1; const r = now / was;
      return r >= 1.2 ? 'Nilfgaard did not win, but the Golden Sun still flies over more of the North than when we began. The Emperor calls it a draw. Nobody argues with him.'
        : r >= 0.6 ? 'Nilfgaard kept what it held, near enough. The palace in Vizima still stands, and the black and gold still parade through it, if a little more quietly.'
          : 'And Nilfgaard? Beaten back, region by region, until the palace in Vizima stood alone, a golden island in a hostile sea. It stands still. Palaces are good at that.';
    },
    eyrie() {
      const t = id('Tretogor'); const tr = t >= 0 ? ruler(s, t) : 'eyrie';
      if (tr && tr !== 'eyrie') return [`Tretogor fell to ${nm(tr)}. I watched Redanian banners burn in its square, and I am not ashamed to say I wept a little, mostly for the wine cellars.`];
      if ((ch.coups || 0) >= 2) return ['Radovid lost the war at his own court. Coup after coup, plot after plot; by the end his own nobles feared him more than they feared Nilfgaard.'];
      const r = ruled('eyrie').length / (firstRuled('eyrie') || 1);
      return [r >= 1 ? 'Redania did not take the crown, but it gave ground to no one. Radovid called it a victory, and had anyone who disagreed hanged.' : 'Redania was pushed back towards its own heartland, snarling all the way. Radovid never forgave the North for it.'];
    },
    alliance() {
      const home = s.scoiaHome ?? id('Dol Blathanna'); const held = ruler(s, home) === 'alliance';
      const symp = countOnMap(s, 'alliance', 'symp');
      const out = [held && symp >= 4 ? `The Scoia'tael kept ${place(home)}. Not a kingdom, not quite, but a place where an elf can walk without looking over her shoulder. That is more than their grandfathers had.`
        : held ? `${place(home)} stayed in elven hands, though the rest of the North learned to hunt the commandos down. The valley is quiet now. Too quiet, some say.`
          : symp > 0 ? `They lost ${place(home)}, but you cannot kill a grudge. To this day there are villages where the bread goes missing and an arrow turns up in its place.`
            : 'The Scoia\'tael were broken. I will not dress it up. The last of the commandos went into the mountains, and every song about them is a lament.'];
      const pair = (x) => [x.a, x.b].includes('alliance') && [x.a, x.b].includes('marquise');
      const withNilf = (ch.allies || []).some(pair);
      const broke = (ch.broken || []).find((b) => (b.f === 'alliance' && b.w === 'marquise') || (b.f === 'marquise' && b.w === 'alliance'));
      if (broke && broke.f === 'marquise') out.push('They had trusted the Emperor\'s promises again, and the Emperor broke them, as emperors do. Elves never learn.');
      else if (broke) out.push('They had sworn an alliance with the Emperor, and this time it was the elves who broke faith first. Nilfgaard has a long memory for that sort of thing.');
      else if (withNilf && W !== 'marquise') out.push('They had trusted the Emperor\'s promises again. Elves never learn, and neither, it seems, do emperors.');
      return out;
    },
    vagabond() {
      const n = (ch.slain || {}).vagabond || 0;
      const out = [ch.eredin === 'vagabond' ? pick('eredin', [`${wName} met Eredin, King of the Hunt, on the ice, and walked away. Eredin did not. That is the whole song; the rest is just rhymes.`,
        `It was ${wName} who put an end to Eredin. I wrote a ballad about it, forty verses long. ${cap(he)} has asked me never to sing it in ${him === 'her' ? 'her' : 'his'} presence.`,
        `When the Wild Hunt came, it was ${wName} who rode out to meet it, and ${wName} who rode back. The King of the Hunt was not so lucky.`])
        : n >= 15 ? `As for ${wName}: the monsters of the North learned to fear the sound of hooves. I lost count of the contracts. So did ${he}, I suspect.`
          : n >= 5 ? `${wName} kept to the work: a drowner here, a ghoul there, coin enough for a bath and a bottle. Witchers do not change the world. They just make it a little safer to walk through.`
            : `${wName} kept mostly out of it, which in a war like that is a kind of wisdom.`];
      const rel = (vb && vb.vb && vb.vb.rel) || {};
      const hostile = Object.entries(rel).filter(([, r]) => r === 'hostile').map(([f]) => f).filter(has);
      const friends = Object.entries(rel).filter(([, r]) => typeof r === 'number' && r >= 2).map(([f]) => f).filter(has);
      if (hostile.length) out.push(`${cap(hostile.map(nm).join(' and '))} still ${hostile.length > 1 || PLURAL.has(hostile[0]) ? 'put' : 'puts'} a price on ${him === 'her' ? 'her' : 'his'} head, which ${wName} considers flattering.`);
      else if (friends.length) out.push(`${cap(nm(friends[0]))} remembered ${him} kindly, and paid well.`);
      return out;
    },
    guilds() {
      const n = id('Novigrad'); const r = n >= 0 ? ruler(s, n) : 'guilds'; const houses = countOnMap(s, 'guilds', 'trade');
      return [!r ? 'Novigrad ended the war belonging to no one at all, which the guilds insist is the same thing as belonging to them.'
        : r === 'guilds' ? 'Novigrad stayed free. Free, of course, meaning it belonged to the guilds instead of a king, and the guilds made sure everyone knew the difference cost extra.'
        : `Novigrad fell to ${nm(r)}, and the guildmasters discovered that a conqueror's taxes are much like their own, only collected with spears.`,
      houses >= 4 ? 'Their trading houses stood in half the towns of the North, and every one of them kept two sets of books.' : null];
    },
    church() {
      const ti = id('Temple Isle'); const r = ti >= 0 ? ruler(s, ti) : 'church'; const temples = countOnMap(s, 'church', 'temple');
      return [temples >= 4 ? 'The Eternal Fire burned in temples across the North. Some found comfort in it. Others found it pressed against their feet.'
        : r && r !== 'church' ? 'Temple Isle was taken from the Church, and the Hierarch\'s sermons grew very short and very angry.'
          : 'The Church of the Eternal Fire preached loudly and achieved little. A familiar story, if you ask me, which nobody ever does.'];
    },
    mahakam() {
      const v = id('Vergen'); const r = v >= 0 ? ruler(s, v) : 'mahakam'; const halls = countOnMap(s, 'mahakam', 'citadel') + countOnMap(s, 'mahakam', 'market');
      return [r === 'mahakam' && halls >= 3 ? 'Mahakam kept its gate shut and its forges lit. Vergen stayed dwarven, and every army that passed paid dwarven prices for its steel.'
        : r && r !== 'mahakam' ? `The dwarves lost Vergen to ${nm(r)}, but not Mahakam. The Great Gate never opened to anyone they had not invited. It never will.`
          : 'The dwarves did what dwarves do: they mined, they traded, they grumbled, and they came out of the war richer than they went in.'];
    },
    skellige() {
      const plunder = ((s.vpSrc || {}).skellige || {})['Tribute and plunder'] || 0; const halls = countOnMap(s, 'skellige', 'longhall');
      return [plunder >= 40 ? 'The Skelligers went home with their ships so low in the water it is a wonder they floated. To this day the coastal towns ring their bells at the sight of a red sail.'
        : 'Skellige raided, drank, quarrelled and sailed home. Much like any other year, really.',
      halls >= 2 ? 'Some of them did not go home at all. There are longhalls on the mainland now, and the locals have learned to like mead.' : null];
    },
  };
  const order = ['marquise', 'eyrie', 'alliance', 'vagabond', 'guilds', 'church', 'mahakam', 'skellige'];
  for (const f of order) {
    if (!has(f) || f === W || !ending[f]) continue;
    const lines = [].concat(ending[f]());
    add(frameOf(f), f === 'vagabond' ? 3 : 2.4, lines, ['marquise', 'eyrie', 'alliance', 'vagabond'].includes(f));
  }
  // Oaths broken, if any were
  if ((ch.broken || []).length) {
    const b = ch.broken[ch.broken.length - 1];
    add(null, 1, [`Oaths were broken, too. ${cap(nm(b.f))} turned on ${nm(b.w)} when it suited them, and paid for it in ways no ledger shows.`]);
  }

  // ---- The world ----
  const huntCame = ((ch.kinds || {}).rider || 0) + ((ch.kinds || {}).eredin || 0) > 0 || (s.huntRound !== undefined);
  if (huntCame) {
    const rifts = (s.hunt && s.hunt.rifts && s.hunt.rifts.length) || 0;
    add(ids('Kaer Morhen', 'Ard Carraigh', 'Tretogor'), 1.3, [
      ch.eredin && ch.eredin !== 'vagabond' ? `${cap(nm(ch.eredin))} brought down Eredin himself. The Hunt fled back through its rifts, and the winters have been milder since.`
        : ch.eredin ? null : 'The Wild Hunt came with the frost and went with the thaw. It took its share, as it always does, and left the North to finish killing itself.',
      rifts ? 'And some of the rifts never closed. On cold nights you can still hear hooves in the sky.' : null,
    ]);
  }
  const packs = Object.values(s.monsters || {}); const left = packs.reduce((a, m) => a + (m.n || 1), 0) + (s.lairs || []).reduce((a, L) => a + (L.n || 0), 0);
  const kinds = {}; packs.forEach((m) => { kinds[m.t] = (kinds[m.t] || 0) + (m.n || 1); });
  const worst = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0];
  const worstName = worst && MONSTERS[worst[0]] ? MONSTERS[worst[0]].plural.toLowerCase() : null;
  const monsterAt = packs.length ? Object.keys(s.monsters).map(Number) : null;
  add(monsterAt, 1.4, [
    left >= 12 ? `And the monsters. Gods, the monsters. The war fed them well, and they are still out there, fat on the dead${worstName ? `, ${worstName} worst of all` : ''}.`
      : 'The monsters had a good war too, though plenty of them never lived to enjoy the peace.',
  ]);
  const lost = Object.values(ch.lost || {}).reduce((a, n) => a + n, 0); const eaten = Object.values(ch.eaten || {}).reduce((a, n) => a + n, 0);
  add(null, 1, [
    lost ? 'So many dead. Soldiers of every banner, and the ordinary folk nobody bothered to count at all.' : null,
    lost && eaten / lost > 0.2 ? 'And not all of them were killed by men. The war fed the monsters, and the monsters fed on the war.' : null,
  ]);

  // ---- Closing ----
  add(null, 1, [pick('close', [
    'There. That is how it ended, or how I remember it, which after twenty years and this much wine is the same thing. Another cup? No? Then good night, friends.',
    'And that, my friends, is the truth, give or take a verse. Now, who is buying the next round?',
    'That is the tale. The kings are dust or near enough, and here I am, still singing. Make of that what you will.',
  ])], true);

  return full ? scenes : scenes.filter((x) => x.short);
}
