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
| rabbit | Village | Kaer Morhen, Crow's Perch, White Orchard, Rinde |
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

Inner clearings: Ard Carraigh, Rinde, Novigrad (on the coast at the Pontar's mouth), Oxenfurt (the Pontar runs through it), Gors Velen, Ellander, Maribor, White Orchard.

The Pontar is purely scenery in the rules (as Root's river is in the base game). It runs from the sea below Novigrad, between Novigrad and Gors Velen, between Rinde and Gors Velen, through Oxenfurt, and out east between Kaer Morhen and Ellander, with stone bridges where paths cross.

Scenery (`witcher/terrain.js`, previewed at `preview/witcher-map.html`):
- Settlements grow with the suit: villages are thatched huts with fields, towns are timber houses, cities have stone walls with towers (broken where roads come in). Kaer Morhen is a ruined keep with a breached wall.
- The Velen bogs (standing water, reeds, dead trees), the Blue Mountains and the Kestrel range in the north-east, Mahakam's peaks in the south-east, the sea at Novigrad, and thick forest around Root's forests.
- Mountains each get their own skyline (one or two summits, a ragged ridge), one of four rock colours, a snowline by height, pines on the lower slopes, and green foothills at the edges of each range.
- Stone bridges: a straight deck of flagstones with parapets and corner posts, and a shadow on the water.
- National borders: dotted lines with a band of each nation's colour, wandering rather than straight. Redania (red) and annexed Kaedwen (gold) north of the Pontar, Temeria (blue) south of it, Mahakam (grey) in the south-east. The Pontar itself is the Redania and Temeria border.
- Animated: gusts of wind roll across and the trees under them sway (as on the woodland map and Atlas), the river and sea flow, chimneys smoke, flocks of crows cross the map, and clouds drift over with shadows on the ground.

### Later: the bigger map

A 20-clearing version was drafted first and is kept here for when the map grows: Narok, Pont Vanis (Kovir), Hengfors, Caingorn (Hengfors League), Blaviken, Tretogor, Gelibol, Novigrad, Oxenfurt (Redania), Ban Ard, Ard Carraigh, Kaer Morhen, Daevon (Kaedwen), Gors Velen, Crow's Perch, Vizima, White Orchard, Maribor, Ellander (Temeria), Mahakam. It needs the engine to take any map from data (glade art, setup corners, ruins, forests, names).

## Victory (2 Dec 2026)

For the first build, victory stays as in Root: first to 30 VP.

Later idea, parked for now: turn the VP track into a measure of Chaos across the map, give each faction its own victory condition plus total conquest, and add the Chaos track with monster spawns. Everything that scores VP today (buildings, roosts, sympathy, crafting, battles, quests) would have to be re-pointed, so it's the biggest rules change on the list.
