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

Settlement types, mixed across every region so Root's crafting and ruling rules still work:

| Root suit | Witcher suit |
|---|---|
| Fox, rabbit, mouse | Countryside, Village, Town (which old suit maps to which is still open) |
| Bird (wild) | Royal Court |

## Map (draft, 2 Dec 2026)

`witcher/map.js`, previewed at `preview/witcher-map.html`. Temeria and everything north of it, plotted from the world map, then spread a little so clearings don't touch.

- 20 clearings (7 Countryside, 7 Village, 6 Town) and 33 paths, with no paths crossing.
- The Pontar is the river. Four paths cross it: Novigrad to Gors Velen, Oxenfurt to Vizima, Oxenfurt to Ellander, Daevon to Ellander.
- Draft starting control: Nilfgaard holds Temeria (6, with its Keep in Vizima), Redania holds Redania and Kaedwen (9), and Kovir, Hengfors and Mahakam are independent (5). Kaer Morhen sits in Kaedwen's far corner, a natural start for Geralt.
- Forests (the spaces between paths, where the Vagabond and Scoia'tael hide) still need working out and naming.
- Engine work needed: the map is bigger and has more clearings than the Autumn map, so the glade art, setup rules (corners), ruins, forests and clearing names all have to come from map data instead of being fixed to 12 clearings.

## Victory (direction, 2 Dec 2026)

The VP track becomes a measure of Chaos across the map rather than progress to victory. Each faction gets its own victory condition, plus total conquest. Everything in the game that currently scores VP (buildings, roosts, sympathy, crafting, battles, quests) has to be re-pointed, either to Chaos or to that faction's own goal. This is the biggest rules change in the adaptation, so it gets designed after the map and before the bots are retuned.
