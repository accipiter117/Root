# The Witcher campaign on the Continent

Pick **Campaign** under Game on the setup screen (or open the game with `?campaign`). It is the
Witcher ruleset played on the world map: the 44 regions of `world/regions.js` as settlements,
first to 100 VP. The standalone world map with no gameplay stays at `/world/` and on the
`world-map-standalone` branch.

## Phase 1 (Dec 2026): the four current factions

Nilfgaard, Redania, the Scoia'tael and the Witcher. The four new factions (Novigrad Guilds,
Church of the Eternal Fire, Mahakam, Skellige) and the Wild Hunt follow, one at a time, and every
game will then seat all eight (Matthew's call). Until a new faction joins, its starting regions
(Novigrad, Temple Isle, Vergen and Mount Carbon, the Skellige isles) begin empty.

### The map
- `campaign/build.js` turns the world map's regions into the engine's settlements: hub positions
  are world map art pixels times 8 map units (the same art scale as the Northern Realms map) from
  `ORIGIN`, so the board is the part of the Continent the regions cover and the rest is scenery.
- Paths are the roads plus the sea lanes (anyone may sail them for now; Skellige's longships and
  the Guilds' barges will change that). The wilds between roads, where the Witcher rests, are the
  faces of the road map (25), each named for its kingdom and a settlement on its edge.
- Fourteen ruins, mostly in unclaimed country (Daevon, Ban Ard, Ban Glean, Loc Muinne, Eysenlaan,
  Lyria, Rivia, Flotsam, Pontaria, Crow's Perch, Thanedd, Aldersberg, Mayena, Nastrog), each in a
  build space of its own.
- `node tools/campaign-map.mjs` writes `campaign/map-data.js` (small, so the game never loads the
  world map's painter unless a campaign is played). Run it after changing the regions.

### Starting positions

(Dec 2026: the standard start scenario in js/scenario.js adds to this; see docs/balance.md.)
| Faction | Starts with |
|---|---|
| Nilfgaard | Palace in Vizima, its 12 regions garrisoned (17 soldiers), two sets of starting buildings: round Vizima and round Vengerberg |
| Redania | Outpost and 4 soldiers in Tretogor, garrisons in Oxenfurt, Rinde, Baldhorn, Drakenborg and Ard Carraigh (2) |
| Scoia'tael | Choose Dol Blathanna or Brokilon: one insurgency there |
| The Witcher | Kaer Morhen |

### Numbers, and why (worked out on paper, then checked with bot games)
The map is a little over twice the Northern Realms (44 settlements against 20, 84 build spaces
against about 40) and the target nearly three times (100 VP against 35). Stocks grow with the map,
so each faction can still cover its share of it; scoring tracks run longer, so 100 VP takes about
as many turns per point as 35 does now instead of everyone running off the end of their tracks.

- **Nilfgaard**: 60 soldiers, 20 timber, 12 of each building (36: about half the build spaces,
  the share the Marquise can fill in Root), tracks extended to 12 steps, five actions a turn
  (it runs two occupied kingdoms that lie apart), and the second set of starting buildings for the
  same reason. With four actions and one set it won 0 to 8% of bot games: its timber sat unused
  because its bots never pushed out to new land.
- **Redania**: 45 soldiers, 15 outposts. Outposts pay every turn, which counts for more in a long
  race than one-off building points, so the track stops at 6 a turn as on the Northern Realms map
  (a track running on to 9 gave Redania 46% of bot wins).
- **Scoia'tael**: 25 soldiers, 25 insurgency, costs stretched; points top out at 4 a token (a top
  of 5 gave them 41%).
- **The Witcher**: 14 ruins and their items; everything else as on the Northern Realms map.

Bots on the big map: they no longer give up rule of one region to take another (a lone soldier
walked back and forth), and builders value empty land with room to build (`scoreMove` in
aiutil.js, campaign only).

200 bot games (Dec 2026): Nilfgaard 28%, Redania 23%, Scoia'tael 33%, Witcher 17%, about 15
rounds a game. Measure with a script like /tmp/camp2.mjs (`applyTheme('witcher', 'continent')`
before importing game.js; `map: 'continent'` in createGame).

## Rules for every Witcher game (Dec 2026)
- **Political Coup**: Redania's Unrest is now a coup at court (the leader is overthrown), since
  the Church of the Eternal Fire is becoming a faction of its own.
- **Sworn enemies and sworn allies** (`js/relations.js`): Nilfgaard and Redania never make a truce
  or a pact. Waiting for their factions: the Church and Redania never fight; the Scoia'tael and the
  Church never make peace; the Scoia'tael and Mahakam never fight; Skellige and Nilfgaard never make
  peace.

## On screen
- The world map is the scenery: `world/main.js` runs in a hosted mode (`init({ canvas, view })`)
  on a canvas behind the board, reading the camera from the board's live transform every frame,
  so trees sway, ships sail and seasons crossfade exactly as on the standalone map.
- Roads (dotted) and sea lanes (dashed blue) are drawn over it. Building spaces sit on each
  region's real build spots (the villages and forts round the hub), nudged apart; extra spaces go
  round the hub (`campaign/layout.js`). Names show once you zoom in past 1.6x; zoom goes to 4.5x.

## Phase 2 (Dec 2026): all eight factions, the sea and the Wild Hunt

Every campaign seats all eight (Matthew's call); you pick one, bots play the rest. Rules for each
new faction are at the top of its module (js/guilds.js, church.js, mahakam.js, skellige.js) and in
its guide; the Wild Hunt is js/hunt.js. Shared plumbing: kit.js (action builders), engine HOOKS,
supplyOf() (soldiers paid to the Guilds stay with them), river and sea paths.

The sea (Matthew): Skellige and anyone in a pact with them sail free; anyone else pays a card of the
port they leave or reach, or forces the crossing (two dice, the low die lost at sea). From a Skellige
Raider port the card is Skellige's tax, or the fight is with the Raiders. Rivers are the Guilds'
roads, and anyone's for a turn who buys Passage.

Fixed relationships (Matthew): Nilfgaard and Redania never truce; the Church and Redania never fight
(and Redania keeps a region it holds in greater strength even if a temple stands there); the
Scoia'tael and the Church never make peace; the Scoia'tael and Mahakam never fight (an Uprising
spares the dwarves); Skellige and Nilfgaard never make peace.

Campaign-only changes found on the way, each from a clear fault in 8-faction bot games:
- Reprisal only from removing insurgency, not marching in (seven armies fed the Scoia'tael half the
  deck: 50% of wins); an Uprising scores 2 VP at most.
- No wood denial by the other bots (seven bots denying wood buried Nilfgaard); Nilfgaard's
  building costs eased a step.
- A council crown scores once (Mahakam re-won elders lost to Price of Failure, 28 VP of crowns).
- The Witcher answers for half the soldiers lost to monsters, none for the Hunt's.
- Monster packs emptied by an attack are now removed (a bug since packs: the last monster of a pack
  never died, n fell to 0 but counted as 1). This also lifted the Witcher on the Northern Realms map.

200 bot games, all eight (Dec 2026), first pass: average final VP 44 (Nilfgaard) to 65 (Mahakam);
wins Church 29%, Scoia'tael 26%, Skellige 16%, Witcher 8%, Redania 8%, Nilfgaard 6%, Mahakam 6%,
Guilds 3%. Eight-way bot games swing a lot from small changes, so the next tuning should follow
real games. Bot weaknesses known: the Guilds score steadily but rarely sprint to 100; the Church's
rites are strong once it has temples of a type; bots seldom buy from the Guilds or expose rifts.
