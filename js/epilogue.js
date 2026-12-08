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

const NAME = { marquise: 'Nilfgaard', eyrie: 'Redania', alliance: "the Scoia'tael", vagabond: 'the Witcher', guilds: 'the Guilds of Novigrad', church: 'the Church of the Eternal Fire', mahakam: 'the dwarves of Mahakam', skellige: 'Skellige', wildhunt: 'the Wild Hunt' };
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
  // Who ruled Redania at the end, for the story: Dijkstra (the Charismatic leader) or Radovid (the
  // Despot), whichever Redania had on the throne most recently; Radovid if it never had either.
  const RED_LORD = (() => {
    const e = P('eyrie') && P('eyrie').ey; if (!e) return 'radovid';
    const seq = [...(e.usedLeaders || [])]; if (e.leader) seq.push(e.leader);
    for (let i = seq.length - 1; i >= 0; i--) { if (seq[i] === 'charismatic') return 'dijkstra'; if (seq[i] === 'despot') return 'radovid'; }
    return 'radovid';
  })();
  const DJ = RED_LORD === 'dijkstra';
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
  const nm = (f) => (f === 'vagabond' ? (vb && vb.team ? 'the witchers' : wName) : NAME[f]);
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
    s.round <= 11 ? pick('short', ['It was over quicker than anyone dared hope, which is to say it still took far too long.', 'It was a short war, as wars go. Tell that to the widows.'])
      : s.round >= 16 ? pick('long', ['It dragged on through more winters than any of us had boots for.', 'It went on so long that children born in its first spring were carrying spears by its last.']) : null,
  ], true);

  // ---- The crown ----
  const WIN = {
    marquise: ['In the end it was the Golden Sun. Emperor Emhyr took the North the way he took everything: patiently, and then all at once.', 'Nilfgaard won, of course. Empires usually do. It is the one thing they are truly good at.'],
    eyrie: DJ ? ['It was Redania that won it, and Sigismund Dijkstra who sat behind the throne. He never wore the crown. He never needed to.', 'Redania held the North, and Dijkstra held Redania, by its purse strings and its secrets. The spymaster outlasted every king who ever doubted him.']
      : ['It was Radovid who won it. The mad king, the clever king; by the end nobody dared call him anything but king.', 'Redania held the North, and Radovid held Redania by the throat. A victory, I suppose, if you were not standing too near the pyres.'],
    alliance: ['And then the impossible happened. The Scoia\'tael won. The elves who had nothing took everything, and the humans were left to learn what it is to be the ones hiding in the woods.',
      'The elves won. I know, I know. Nobody believes me either, until they travel north and find the signposts written in Elder Speech.'],
    vagabond: [`Would you believe it? The war was won by a witcher. ${wName} wanted no part of it, and so of course it all fell to ${him}.`,
      `The kings fought, the priests preached, the merchants counted, and in the end a witcher outlasted the lot of them. ${wName} still insists it was an accident.`],
    guilds: ['Novigrad won. Not with swords, mind you. With ledgers. When the smoke cleared, every crown in the North owed the guilds money, and a crown in debt is a crown that does as it is told.',
      'The guilds won the war without ever quite fighting it. They simply waited until everyone else was bankrupt, and then bought what was left.'],
    church: ['The Eternal Fire won, and the North burned bright for it. I will say no more about that, for I have friends who were not so lucky.',
      'The Church of the Eternal Fire came out on top. The priests called it a miracle. The mages, the few left, called it something else, quietly.'],
    mahakam: ['The dwarves won. Nobody saw it coming except the dwarves, who had been saying so for three hundred years.',
      'Mahakam won the war, and the dwarves have not let anyone forget it since. Every tavern from Vergen to Novigrad has a dwarf who will tell you how, at length.'],
    wildhunt: ['There was no winner. Eredin took her at Kaer Morhen, and the White Frost came down over every realm, every crown and every quarrel alike. I tell this by a fire because fires are all we have left.',
      'The Hunt won. I say it plainly because there is no gentler way. Ciri fell at Kaer Morhen, and after that the kings had nothing left to fight over but the cold.'],
    skellige: ['Skellige won the war, which surprised everyone, Skellige included. The islanders came for plunder and stayed for the crown.',
      'The islanders won it. They came over the sea for silver and found a whole kingdom lying about unguarded, so they took that too.'],
  };
  const co = (s.coWinners || (s.coWinner ? [s.coWinner] : [])).filter((f) => f !== W);
  add(W ? frameOf(W) : null, 2.2, [
    W ? pick('win', WIN[W] || [`${cap(nm(W))} won the war.`]) : 'Nobody won, in the end. They simply ran out of soldiers.',
    lateSteal ? pick('steal', [`And the cheek of it! ${cap(nm(ledMost[0]))} had led for most of the war, and ${nm(W)} snatched it away at the very end.`,
      `${cap(nm(ledMost[0]))} had all but measured the throne for a cushion. Then ${nm(W)} came from behind and took the chair.`])
      : second && margin <= 8 ? pick('close', [`It was a near thing. ${cap(nm(second.f))} came within a whisker of it, and ${second.f === 'vagabond' ? 'has been insufferable about it' : vb3(second.f, 'has been bitter about it', 'have been bitter about it')} ever since.`,
        `Mind you, it was close. Had ${nm(second.f)} marched a day sooner, I would be singing a different song tonight.`])
        : margin >= 30 ? pick('rout', ['It was not close. By the end the others were not fighting for victory, only for whatever scraps they could keep.', 'It was no contest. The others spent the last years of the war arguing over who would come second.']) : null,
    co.length ? pick('co', [`${cap(co.map(nm).join(' and '))} shared in the spoils, as allies do when the winning side remembers them.`, `And ${co.map(nm).join(' and ')}, who had stood beside them through it all, got a seat at the victory feast and a share of the plate.`]) : null,
    s.allyMissed ? `${cap(nm(s.allyMissed))} had been their ally, but stood too far behind when the reckoning came, and got a handshake and nothing else.` : null,
  ], true);

  // ---- The quests (opts.quests): each faction's saga, by its tier ----
  if (s.questTiers) {
    const T = s.questTiers;
    const SAGA = {
      marquise: { Triumph: 'The Emperor had his peace, though it was not the one he signed for.', Failed: 'The Emperor never did get his peace. Even Vizima slipped from his grasp before the end.' },
      eyrie: { Triumph: 'Redania held the North, as its kings always swore it would.', Failed: 'Tretogor itself fell before the end, and with it the boast that Redania could defend the North.' },
      alliance: { Triumph: 'The elves had their homeland: Dol Blathanna and Brokilon both, and a dozen towns that sheltered their commandos.', Endured: 'The elves kept a corner of the land, which is more than most of their songs end with.', Failed: 'The Scoia\'tael ended as they began, hunted through the forests with nowhere to call home.' },
      church: { Triumph: 'The Eternal Fire burned in temples from the coast to the mountains, and it burned more than candles.', Failed: 'The Fire guttered. The Hierarch\'s temples were empty, or ash, by the end.' },
      vagabond: { Triumph: 'The witchers walked the Path from one end of the North to the other, and left fewer monsters behind them than they found.', Failed: 'The witchers took the coin and the contracts, but the Path was lost to them by the end.' },
      guilds: { Triumph: 'Novigrad stayed free, and the Guilds\' ledgers ran from one coast to the other.', Failed: 'Novigrad\'s merchants found out that a king\'s soldiers do not read contracts.' },
      mahakam: { Triumph: 'Under the mountain the forges never cooled, and Vergen\'s gates stayed dwarven.', Failed: 'Mahakam\'s halls fell quiet, and the Great Gate was all the dwarves had left to guard.' },
      skellige: { Triumph: 'A king was crowned in Kaer Trolde, and every isle sent him a longship full of plunder.', Failed: 'The clans sailed home with empty holds and a grudge, which is how most Skellige sagas end.' },
      wildhunt: { Endured: 'The Hunt had Ciri more than once, and the North learned to dread the winters.', Failed: 'The Wild Hunt rode, and took, and in the end went home without what it came for.' },
    };
    const order = s.players.map((p) => p.f).filter((f) => f !== W && T[f] && SAGA[f] && SAGA[f][T[f]]);
    const top = [...order.filter((f) => T[f] === 'Triumph'), ...order.filter((f) => T[f] === 'Failed'), ...order.filter((f) => T[f] === 'Endured')].slice(0, full ? 5 : 3);
    add(top.length ? top.flatMap(frameOf).slice(0, 6) : null, top.length ? 1.6 : 1, [
      ...top.map((f) => SAGA[f][T[f]]),
      s.qs && s.qs.kmWin ? 'And at Kaer Morhen the witchers stood together, Geralt and Ciri side by side, and the Wild Hunt broke against them. I was not there. I wrote the song anyway.' : null,
      s.qs && s.qs.failsafe ? 'Vesemir died at Kaer Morhen with his sword in his hand, between the King of the Hunt and the girl he had raised. There are worse ways for an old wolf to go.' : null,
    ], true);
  }
  // ---- Diplomacy: the deal people still talk about ----
  const hist = (s.dip && s.dip.history) || [];
  if (hist.length) {
    const wars = hist.filter((h) => h.war); const big = wars.sort((a, b) => b.gift - a.gift)[0];
    const lines = [];
    if (big) lines.push(big.join ? `In round ${big.r} ${nm(big.from)} and ${nm(big.to)} swore to march together against ${nm(big.war)}. Neither kept the whole of that promise, but ${nm(big.war)} felt it.` : `In round ${big.r} ${nm(big.from)} paid ${nm(big.to)} to march on ${nm(big.war)}. History calls it a treaty. I call it a bribe with a seal on it.`);
    const truces = hist.filter((h) => h.truce).length;
    if (truces >= 4 && full) lines.push(`There were ${truces} truces signed in that war, and I am told the scribes were the only ones who grew rich from them.`);
    if (lines.length) add(big ? [...frameOf(big.from), ...frameOf(big.to)] : null, 1.3, lines, true);
  }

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
      pick('blood', [`But if you want to know where the war was truly fought, go to ${place(c)}. Every spring the ploughs still turn up bones there.`,
        `The worst of it was at ${place(c)}. They say the crows there grew so fat they forgot how to fly.`,
        `If you ever pass through ${place(c)}, raise a cup. More men died there than anywhere else in that war, and few of them knew why.`]),
      killers.length ? `${cap(nm(killers[0][0]))} did the most killing in that war, and ${killers[0][0] === 'vagabond' ? 'never speaks of it' : vb3(killers[0][0], 'still sings about it', 'still sing about it')}.` : null,
    ], true);
  }

  // ---- Each faction's own ending ----
  const rounds = (ch.lead || []).length || 1;
  const heldAll = (name, f) => { const c = id(name); return c >= 0 && ruler(s, c) === f && (((ch.held || {})[c] || {})[f] || 0) >= rounds; };
  const ending = {
    marquise() {
      const now = ruled('marquise').length; const was = firstRuled('marquise') || 1; const r = now / was;
      return [r >= 1.2 ? pick('nil+', ['Nilfgaard did not win, but the Golden Sun still flies over more of the North than when we began. The Emperor calls it a draw. Nobody argues with him.',
        'Nilfgaard lost the war and somehow ended it with more land than it started with. Only an empire could manage that and still call it a defeat.'])
        : r >= 0.6 ? pick('nil=', ['Nilfgaard kept what it held, near enough. The palace in Vizima still stands, and the black and gold still parade through it, if a little more quietly.',
          'The Empire held its ground, no more, no less. Temeria still pays its taxes to the south, and still grumbles about it in the taverns.'])
          : now > 2 ? pick('nil~', ['Nilfgaard gave back much of what it had taken, though it kept enough to sulk about. The Emperor still calls the North his, on paper.',
            'The Empire shrank, province by province, and its governors learned to pack light. It holds a corner of the North still, and resents every mile of the rest.'])
          : pick('nil-', ['And Nilfgaard? Beaten back, region by region, until the palace in Vizima stood alone, a golden island in a hostile sea. It stands still. Palaces are good at that.',
            'Nilfgaard was driven back until only Vizima flew the Golden Sun. The Emperor sent letters north demanding an explanation. Nobody has answered them yet.']),
      heldAll('Vizima', 'marquise') && r >= 0.6 ? 'In all those years not one enemy soldier set foot in Vizima. Emhyr likes to mention that.' : null];
    },
    eyrie() {
      const t = id('Tretogor'); const tr = t >= 0 ? ruler(s, t) : 'eyrie';
      if (tr && tr !== 'eyrie') return [pick('tret', [`Tretogor fell to ${nm(tr)}. I watched Redanian banners burn in its square, and I am not ashamed to say I wept a little, mostly for the wine cellars.`,
        DJ ? `Tretogor itself was taken by ${nm(tr)}. Dijkstra was gone a day before the gates broke, along with the treasury. Nobody was surprised; least of all, I suspect, the treasury.`
          : `Tretogor itself was taken by ${nm(tr)}. Radovid fled the city by a passage only he knew about. Or so he claims; I suspect his servants knew too.`])];
      if ((ch.coups || 0) >= 2) return [pick('coups', DJ ? ['Dijkstra lost the war at court, which is a strange thing to say of a spymaster. Plot followed plot; for once, the man who knew every secret could not keep up with them.',
        'Redania could have won, had its nobles stopped scheming long enough. Dijkstra unpicked every coup in the end, but each one cost him a season, and he ran out of seasons.']
        : ['Radovid lost the war at his own court. Coup after coup, plot after plot; by the end his own nobles feared him more than they feared Nilfgaard.',
        'Redania could have won, if Radovid had spent less time hanging his own advisors. Every coup cost him a season, and he had more coups than seasons.'])];
      const r = ruled('eyrie').length / (firstRuled('eyrie') || 1);
      return [r >= 1 ? pick('red+', DJ ? ['Redania did not take the crown, but it gave ground to no one. Dijkstra called it good business, and sent the bill to everyone else.',
        'Redania came out of it bloodied but whole, and larger than before. Dijkstra went back to Tretogor, counted his coin and his informers, and found both had grown.']
        : ['Redania did not take the crown, but it gave ground to no one. Radovid called it a victory, and had anyone who disagreed hanged.',
        'Redania came out of it bloodied but whole, and larger than before. Radovid went back to Tretogor and started planning the next war.'])
        : pick('red-', DJ ? ['Redania was pushed back towards its own heartland. Dijkstra let it go without a fight he could not afford; he always knew the price of things.',
          'The Redanian army limped home with fewer banners than it set out with. Dijkstra already knew whose fault it was, and had the letters to prove it.']
          : ['Redania was pushed back towards its own heartland, snarling all the way. Radovid never forgave the North for it.',
          'The Redanian army limped home with fewer banners than it set out with. Radovid blamed his generals, then the Church, then the weather.']),
      heldAll('Tretogor', 'eyrie') ? `Tretogor never fell, though. Not once. Whatever else you say about ${DJ ? 'Dijkstra' : 'Radovid'}, ${DJ ? 'he knew every plot against those walls before its plotters did' : 'his walls were good'}.` : null];
    },
    alliance() {
      const home = s.scoiaHome ?? id('Dol Blathanna'); const held = ruler(s, home) === 'alliance';
      const symp = countOnMap(s, 'alliance', 'symp');
      const out = [held && symp >= 4 ? pick('sco++', [`The Scoia'tael kept ${place(home)}. Not a kingdom, not quite, but a place where an elf can walk without looking over her shoulder. That is more than their grandfathers had.`,
        `${place(home)} is elven land again, and the uprisings spread far beyond it. There are humans in the North now who lock their doors at the sound of a bird call.`])
        : held ? pick('sco+', [`${place(home)} stayed in elven hands, though the rest of the North learned to hunt the commandos down. The valley is quiet now. Too quiet, some say.`,
          `The elves held on to ${place(home)} and very little else. They call it a homeland. Their neighbours call it a hornets' nest.`])
          : symp > 0 ? pick('sco-', [`They lost ${place(home)}, but you cannot kill a grudge. To this day there are villages where the bread goes missing and an arrow turns up in its place.`,
            `${place(home)} fell, and the commandos scattered. But scattered is not gone, and the roads through the forests are still not safe after dark.`])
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
        : n >= 15 ? pick('wit++', [`As for ${wName}: the monsters of the North learned to fear the sound of hooves. I lost count of the contracts. So did ${he}, I suspect.`,
          `${wName} cut a path through every horror the war threw up. There are villages that still keep a bed made up, in case ${he} passes through.`])
          : n >= 5 ? pick('wit+', [`${wName} kept to the work: a drowner here, a ghoul there, coin enough for a bath and a bottle. Witchers do not change the world. They just make it a little safer to walk through.`,
            `${wName} took the contracts nobody else would, and was paid less than promised for most of them. Some things never change.`])
            : `${wName} kept mostly out of it, which in a war like that is a kind of wisdom.`];
      const side = (vb && vb.coalition) || (((s.deals && s.deals.alliances) || []).find((x) => x.a === 'vagabond' || x.b === 'vagabond') || {}); // still standing at the end
      const sideF = typeof side === 'string' ? side : side.a === 'vagabond' ? side.b : side.b === 'vagabond' ? side.a : null;
      if (sideF) out.push(`And for once a witcher took a side: ${nm(sideF)}. ${wName === 'Vesemir' ? 'At his age, he said, he had earned an opinion.' : 'Vesemir would have had words. Witchers are not supposed to care who wins.'}`);
      const rel = (vb && vb.vb && vb.vb.rel) || {};
      const hostile = Object.entries(rel).filter(([, r]) => r === 'hostile').map(([f]) => f).filter(has);
      const friends = Object.entries(rel).filter(([, r]) => typeof r === 'number' && r >= 2).map(([f]) => f).filter(has);
      if (hostile.length) out.push(`${cap(hostile.map(nm).join(' and '))} still ${hostile.length > 1 || PLURAL.has(hostile[0]) ? 'put' : 'puts'} a price on ${him === 'her' ? 'her' : 'his'} head, which ${wName} considers flattering.`);
      else if (friends.length) out.push(`${cap(nm(friends[0]))} remembered ${him} kindly, and paid well.`);
      return out.slice(0, 2);
    },
    guilds() {
      const n = id('Novigrad'); const r = n >= 0 ? ruler(s, n) : 'guilds'; const houses = countOnMap(s, 'guilds', 'trade');
      return [!r ? 'Novigrad ended the war belonging to no one at all, which the guilds insist is the same thing as belonging to them.'
        : r === 'guilds' ? pick('gu+', ['Novigrad stayed free. Free, of course, meaning it belonged to the guilds instead of a king, and the guilds made sure everyone knew the difference cost extra.',
          'Novigrad bowed to no one, as ever. The guildmasters raised a statue to themselves in the main square, and sent the bill to the city.'])
        : pick('gu-', [`Novigrad fell to ${nm(r)}, and the guildmasters discovered that a conqueror's taxes are much like their own, only collected with spears.`,
          `${cap(nm(r))} took Novigrad, and the guilds did what guilds do: they congratulated the new masters warmly, and doubled the price of everything.`]),
      houses >= 4 ? 'Their trading houses stood in half the towns of the North, and every one of them kept two sets of books.' : null];
    },
    church() {
      const ti = id('Temple Isle'); const r = ti >= 0 ? ruler(s, ti) : 'church'; const temples = countOnMap(s, 'church', 'temple');
      return [temples >= 4 ? pick('ch+', ['The Eternal Fire burned in temples across the North. Some found comfort in it. Others found it pressed against their feet.',
        'The Church spread its temples from the coast to the mountains. Every village has its pyre now, and every pyre has its regulars.'])
        : r && r !== 'church' ? 'Temple Isle was taken from the Church, and the Hierarch\'s sermons grew very short and very angry.'
          : pick('ch-', ['The Church of the Eternal Fire preached loudly and achieved little. A familiar story, if you ask me, which nobody ever does.',
            'The Eternal Fire flickered through the war but never quite caught. The priests blame the damp.'])];
    },
    mahakam() {
      const v = id('Vergen'); const r = v >= 0 ? ruler(s, v) : 'mahakam'; const halls = countOnMap(s, 'mahakam', 'citadel') + countOnMap(s, 'mahakam', 'market');
      return [r === 'mahakam' && halls >= 3 ? pick('ma+', ['Mahakam kept its gate shut and its forges lit. Vergen stayed dwarven, and every army that passed paid dwarven prices for its steel.',
        'The dwarves came out of it richer, prouder and more insufferable than ever. Vergen is theirs, and their halls ring with hammers night and day.'])
        : r && r !== 'mahakam' ? `The dwarves lost Vergen to ${nm(r)}, but not Mahakam. The Great Gate never opened to anyone they had not invited. It never will.`
          : pick('ma=', ['The dwarves did what dwarves do: they mined, they traded, they grumbled, and they came out of the war richer than they went in.',
            'Mahakam sat out the worst of it behind the Great Gate, and sold axes to both sides. Dwarves call that neutrality.'])];
    },
    skellige() {
      const plunder = ((s.vpSrc || {}).skellige || {})['Tribute and plunder'] || 0; const halls = countOnMap(s, 'skellige', 'longhall');
      return [plunder >= 40 ? pick('sk+', ['The Skelligers went home with their ships so low in the water it is a wonder they floated. To this day the coastal towns ring their bells at the sight of a red sail.',
        'Skellige plundered the coast from Cidaris to Novigrad. The skalds are still composing songs about it, and every one runs for hours.'])
        : pick('sk=', ['Skellige raided, drank, quarrelled and sailed home. Much like any other year, really.', 'The islanders came, took what they could carry, and went home to argue about who had carried the most.']),
      halls >= 2 ? 'Some of them did not go home at all. There are longhalls on the mainland now, and the locals have learned to like mead.' : null];
    },
  };
  const order = ['marquise', 'eyrie', 'alliance', 'vagabond', 'guilds', 'church', 'mahakam', 'skellige'];
  for (const f of order) {
    if (!has(f) || f === W || !ending[f]) continue;
    const lines = [].concat(ending[f]());
    add(frameOf(f), f === 'vagabond' ? 3 : 2.4, lines, ['marquise', 'eyrie', 'alliance', 'vagabond'].includes(f));
  }
  // Alliances kept to the end, and oaths broken
  const kept = ((s.deals && s.deals.alliances) || []).filter((x) => x.made !== undefined && rounds - x.made >= 4 && !co.includes(x.a) && !co.includes(x.b) && x.a !== 'vagabond' && x.b !== 'vagabond');
  if (kept.length && !(ch.broken || []).length) {
    const k = kept[0];
    add(null, 1, [`Not every oath was broken, mind. ${cap(nm(k.a))} and ${nm(k.b)} kept faith with each other to the very end, which in that war was rarer than a sober dwarf.`]);
  }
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
        : ch.eredin ? null : pick('hunt', ['The Wild Hunt came with the frost and went with the thaw. It took its share, as it always does, and left the North to finish killing itself.',
          'The Wild Hunt rode through every winter of that war, and nobody ever managed to stop it. It simply grew bored, or full, and went home.']),
      rifts ? 'And some of the rifts never closed. On cold nights you can still hear hooves in the sky.' : null,
    ]);
  }
  const packs = Object.values(s.monsters || {}); const left = packs.reduce((a, m) => a + (m.n || 1), 0) + (s.lairs || []).reduce((a, L) => a + (L.n || 0), 0);
  const kinds = {}; packs.forEach((m) => { kinds[m.t] = (kinds[m.t] || 0) + (m.n || 1); });
  const worst = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0];
  const worstName = worst && MONSTERS[worst[0]] ? MONSTERS[worst[0]].plural.toLowerCase() : null;
  const monsterAt = packs.length ? Object.keys(s.monsters).map(Number) : null;
  add(monsterAt, 1.4, [
    left >= 12 ? pick('mon+', [`And the monsters. Gods, the monsters. The war fed them well, and they are still out there, fat on the dead${worstName ? `, ${worstName} worst of all` : ''}.`,
      `The war ended, but nobody told the monsters. ${worstName ? cap(worstName) + ' still' : 'They still'} haunt the old battlefields, and a witcher can make a fine living there to this day.`])
      : pick('mon-', ['The monsters had a good war too, though plenty of them never lived to enjoy the peace.', 'As for the monsters, most of them were hunted down in the end. Most.']),
  ]);
  const lost = Object.values(ch.lost || {}).reduce((a, n) => a + n, 0); const eaten = Object.values(ch.eaten || {}).reduce((a, n) => a + n, 0);
  add(null, 1, [
    lost ? pick('dead', ['So many dead. Soldiers of every banner, and the ordinary folk nobody bothered to count at all.', 'And the dead. Every banner buried its own, and nobody buried the peasants. I sing for them too, when I remember.']) : null,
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
