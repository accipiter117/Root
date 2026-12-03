# Witcher adaptation: design decisions

Running record of what's been decided. The full list of themed pieces is in `witcher-inventory.md`.

## Factions (decided 2 Dec 2026)

| Witcher faction | Plays as | Why |
|---|---|---|
| Nilfgaard | Marquise de Cat | Starts already occupying Temeria and builds supply lines while everyone chips away at the occupation. |
| Redania (with annexed Kaedwen) | Eyrie Dynasties | Radovid's rigid edicts (the Decree) keep growing until they collapse into a purge (Turmoil). |
| Scoia'tael | Woodland Alliance | Insurgents: sympathy, revolts, reprisals. |
| Geralt | Vagabond | Contracts as quests, potions and swords as items. Art must be an original design, not his likeness. |

Emhyr's political trouble can come in later as a Nilfgaard card or a Chaos effect.

Possible extra factions later, one at a time, each about as big a job as a base faction:

| Faction | Root expansion rules | Fit |
|---|---|---|
| Lodge of Sorceresses | Corvid Conspiracy | hidden plot tokens across the map |
| Kovir and Poviss | Riverfolk Company | merchants selling services, trade posts |
| Skellige | Lord of the Hundreds | raiding warlord, burning and hoarding |
| Church of the Eternal Fire | Lizard Cult | conversion and sacrifice (overlaps Redania's witch hunts) |
| Mahakam dwarves | Underground Duchy | tunnels and ministers |

## Suits (decided 2 Dec 2026)

Settlement types for clearings, and Monsters as the wild suit, because monsters turn up everywhere.

| Engine suit (internal) | Witcher suit | Clearings |
|---|---|---|
| rabbit | Village | Kaer Morhen, Crow's Perch, White Orchard, La Valette |
| fox | Town | Ard Carraigh, Ellander, Maribor, Gors Velen |
| mouse | City | Tretogor, Vizima, Novigrad, Oxenfurt |
| bird (wild) | Monsters | none (cards only) |

## Map (first build, 2 Dec 2026)

12 clearings on the Autumn map's layout (`witcher/map.js`), so paths, corners, forests, ruins, building slots, setup and bots all work unchanged. Only names, suits, the river's route and the scenery change.

| Corner | Clearing | Role |
|---|---|---|
| North-west | Tretogor (City) | Redania's capital, the Eyrie start (opposite the Keep) |
| North-east | Kaer Morhen (Village) | the old witcher keep in the Blue Mountains |
| South-east | Vizima (City) | Nilfgaard's Keep |
| South-west | Crow's Perch (Village) | in the Velen bogs |

Inner clearings: Ard Carraigh, Oxenfurt, Novigrad (an island at the Pontar's mouth), La Valette, Gors Velen, Ellander, Maribor, White Orchard.

Oxenfurt (Autumn clearing 9, moved south on the Witcher map only via `MOVED` in `witcher/map.js`) is an island city in the Pontar. Its roads run to Tretogor and Kaer Morhen (Redania and Redanian Kaedwen) and across the water to Gors Velen. A thin channel passes north of it and the wide main channel south of it, marking the real border with Temeria. Its faction building spaces sit on the north bank. La Valette (clearing 10, where Oxenfurt first stood) is a baron's castle with its village and farms on the Pontar's south bank, flying Temerian colours. It's a Village, which keeps four of each suit.

The Pontar is purely scenery in the rules (as Root's river is in the base game). It comes in from the east between Kaer Morhen and Ellander, runs past La Valette's northern edge, splits round Oxenfurt, then splits again round Novigrad at its mouth, with stone bridges where paths cross.

Scenery (`witcher/terrain.js`, previewed at `preview/witcher-map.html`):
- Mood: a dark, damp palette in the spirit of Velen, with snow lying over the far north (snowy ground, roofs and treetops).
- The Pontar splits round Oxenfurt and again round Novigrad at its mouth, so both cities sit on islands with stone bridges where roads cross. Both spill onto the banks, mostly the north bank (in the lore both cities stand on the Pontar's north shore, and Novigrad's Temple Isle is in the delta).
- Settlements are clusters in each clearing's centre: villages of thatched huts with a well, haystacks, carts, sometimes a turning windmill, and fenced farms (wheat, greens, ploughed earth, the odd scarecrow) round about; towns of mixed timber and stone houses round a temple; cities of tall houses packed round a central castle (curtain wall, corner towers, keep with a flapping banner: Redanian colours, Nilfgaard's in Vizima) inside a low wall. Kaer Morhen is a breached, battered keep.
- Faction building spaces go on each clearing's outskirts, away from the roads (shown as dashed squares in the preview).
- Water: the Great Sea west of Novigrad, Lake Vizima south of the city, and ponds scattered through the woods.
- Marshes scattered across the map with standing pools, lily pads, reed clumps with cattails, dead trees, stumps and drifting mist. The Velen bogs round Crow's Perch are an old battlefield: tattered banners of Nilfgaard, Redania and Temeria flapping on poles, fallen soldiers, skulls, bones, helmets, shields, spears in the mud and broken cart wheels.
- Mountains are drawn at double detail: each its own skyline, rock colour, strata, snowline and pines, with green foothills at the edges of each range.
- Names follow the northern curve of each clearing in IM Fell English SC (an old printed-map face, bundled in `fonts/` under the SIL Open Font License), in muted parchment with a dark outline. National borders were tried and removed for now.
- Suit symbols (`witcher/icons.js`): Village is a thatched cottage (green), Town a row of gabled houses (amber), City a castle tower (purple), and Monsters three claw marks (blood red). Every clearing carries a round badge with its symbol.
- Clearings are only as big as their settlement (villages smallest, cities largest). Outside that, forests, marshes and farms run right up to the houses with soft, dithered edges, leaving room for the faction building spaces. Novigrad and Oxenfurt sit on modest islands.
- Coastline and lakes are shaped with layered noise rather than ovals: a ragged beach, surf and shallows on the sea, and a muddy, reedy shore with rocks round Lake Vizima. The delta channels widen as they reach the sea.
- A few hills and crags poke out of the forests.
- Animated: gusts sway the trees, water flows, chimneys smoke, windmills turn, banners flap, marsh mist drifts, crows fly over and clouds pass with their shadows.

### Later: the bigger map

A 20-clearing version was drafted first and is kept here for when the map grows: Narok, Pont Vanis (Kovir), Hengfors, Caingorn (Hengfors League), Blaviken, Tretogor, Gelibol, Novigrad, Oxenfurt (Redania), Ban Ard, Ard Carraigh, Kaer Morhen, Daevon (Kaedwen), Gors Velen, Crow's Perch, Vizima, White Orchard, Maribor, Ellander (Temeria), Mahakam. It needs the engine to take any map from data (glade art, setup corners, ruins, forests, names).

## Victory (2 Dec 2026)

For the first build, victory stays as in Root: first to 30 VP.

Later idea, parked for now: turn the VP track into a measure of Chaos across the map, give each faction its own victory condition plus total conquest, and add the Chaos track with monster spawns. Everything that scores VP today (buildings, roosts, sympathy, crafting, battles, quests) would have to be re-pointed, so it's the biggest rules change on the list.

## First playable build (2 Dec 2026)
- Live as a toggle on the setup screen of the same game (or open the site with `?witcher`). Same engine and bots as Root.
- Witcher already: map, clearing names, suits and icons, faction names and colours, unit sprites (Matthew's own set, three unit types per army), and wording in prompts and the log.
- Still Root for now: card names, effects and art, faction abilities, and the Woodland title. These are the next pieces to rework, then Chaos and the larger map.

## Second pass (2 Dec 2026)
- Cards, items, leaders, Geralt's styles, contracts, pieces and phases now have Witcher names and wording (see `witcher/text.js`). Effects and abilities are unchanged, so balance stays as in Root.
- Fixed starts: Nilfgaard in Vizima, Redania in Tretogor, Geralt in Kaer Morhen.
- The map fills any screen: the scenery carries on past the board. Names sit above everything, suit badges are all due west of their settlement.
- Card art: dark northern scenes per suit (cottage, townhouses, walled city, a moonlit wood with something watching).

## The Northern Realms map (2 Dec 2026)
- 20 settlements: Redania (Tretogor, Rinde, Novigrad, Oxenfurt), Kaedwen under Redania (Ban Ard, Ard Carraigh, Daevon, Kaer Morhen), Temeria and Velen under Nilfgaard (Vizima, La Valette, Gors Velen, Ellander, White Orchard, Maribor, Crow's Perch), Aedirn under Nilfgaard (Vergen, Aldersberg, Dol Blathanna, Hagge, Vengerberg). Six cities, seven towns, seven villages.
- Armies about 1.5 times Root's; 35 VP to win; Dominance needs 4 settlements.
- Nilfgaard holds everything south of the Pontar at the start; Redania holds Tretogor, Rinde, Oxenfurt and Ard Carraigh. Novigrad is a free city.
- The Witcher stays solo, with Roach (a free move each turn), a 1 VP fee per contract and 2 VP bounties.

## Monsters (agreed 3 Dec 2026, built the same day)
Built with Matthew's Sprite Forge monsters (`witcher/sprites/monsters.js`). Ruins roll 20% a round rather than 15%, which brought the count to about 4 a game; monsters kill soldiers only, never buildings, and the Witcher takes one hit fewer from them. Implementation notes are in CLAUDE.md. The per-kill chance replaces the Chaos track, which stays parked.

Why these numbers: 200 bot games on the 20-settlement map showed only about 7 soldiers die a game, in about 6 fights across 3 or 4 settlements, and about 70% of those deaths come in rounds 5 to 7 (games end around round 7.6). The bloodiest places are Vizima, La Valette, Rinde, Gors Velen and Ellander. The Witcher kills about 1.6 soldiers a game himself.

- Spawning: each soldier killed in a battle between two armies has a 35% chance (`opts.monsterChance`) of leaving a monster in that settlement. Soldiers killed by monsters or by the Witcher never spawn one, so there's no snowball and no farming. From round 3, each settlement with a ruin also rolls once at the start of every round (`opts.ruinSpawn`, start at 15%) so monsters show up before the late game. Aim: about 4 a game.
- Limits: one monster per settlement, at most 5 on the map at once.
- Types: 4 in 5 spawns are common (drowner by water, ghoul where soldiers fell, nekker anywhere); 1 in 5 are rare (water hag in river or swamp settlements, fleder where there's a ruin).
- Effect: hits only. At the start of each faction's turn, a monster deals 1 hit to that faction's pieces in its settlement (2 for a hag or fleder). It doesn't stop building, recruiting or crafting.
- Fighting: anyone can attack a monster as a battle. A common monster takes 1 hit to kill and deals at most 1 back; a rare one takes 2 and deals at most 2. The Witcher fights them more cheaply (exact edge to settle in testing, e.g. he ignores a common monster's hit back) and factions can post a contract on a monster through the existing bounty deal.
- Reward: whoever kills it scores, 1 VP for a common monster and 2 VP for a rare one. This may also help Nilfgaard, which has soldiers everywhere and needs a lift.
- Bots: avoid moving into monster settlements unless they can clear them, attack monsters when cheap, and post contracts on monsters sitting on their buildings.
- Balance targets: 400-game sweeps of `monsterChance` (0.25, 0.35, 0.45) and `ruinSpawn`; no faction under 20%, Witcher not ahead of the armies, game length about the same.
