# The campaign's next step: story victories, teams, and points to spend

Design notes for discussion (Dec 2026). Nothing here is built yet. The aim: turn the campaign from a
race to 100 VP into a war with goals that come out of the Witcher's world, won by sides rather than
lone factions, with victory points becoming a currency each faction earns and spends.

## 1. Sides, not lone winners

The sworn relationships already in the game (js/relations.js) point to three natural sides, with
two free agents who choose:

| Side | Members | Why |
|---|---|---|
| The North | Redania, the Church of the Eternal Fire | Radovid's crown and the Hierarch's pyres; sworn allies already |
| The Empire | Nilfgaard | Emhyr's war machine, alone against the North but the strongest single army |
| The Free Peoples | Scoia'tael, Mahakam | Elves and dwarves; sworn never to fight each other |
| Free agents | The Witcher, the Novigrad Guilds, Skellige | Each sells to or fights for whoever pays (Skellige can never side with Nilfgaard) |

Three sides of two, one and two is lopsided on purpose: Nilfgaard has the biggest army and the most
actions, so it should be able to stand against two factions. Free agents pick a side during the game
(the Witcher's reputation track and coalition rule already do this; the Guilds and Skellige would get
a "pledge" deal: a card and a pact that lasts until broken, worth points if their side wins).

A side wins when it completes its story goals (below), or when every other side is out of the war.
Each member of the winning side also gets a personal ranking by points, so there is still a best
player on the winning side.

## 2. Story goals (examples, one per faction, met as a side)

Each side's goals are the union of its members' goals: the North must meet both Redania's and the
Church's. Goals are checked at the end of each round, so the others get a turn to break them.

- **Nilfgaard: The White Flame's peace.** Hold Vizima, Novigrad and Tretogor at the same time, with
  the Palace still standing. (The Empire takes the North's two great cities.)
- **Redania: King of the North.** Rule Tretogor, Oxenfurt, Novigrad and Vizima together, with outposts
  in at least eight regions. (Radovid's dream of a united North.)
- **Church of the Eternal Fire: The Purge.** Temples in ten regions, and no insurgency left on the
  map north of the Pontar.
- **Scoia'tael: Dol Blathanna free.** Hold Dol Blathanna and Brokilon with camps, and have insurgency
  in twelve regions.
- **Mahakam: The mountain holds.** All four shafts dug, Mount Carbon and Vergen held, and five elders
  on the Council.
- **The Witcher: The child of the Elder Blood.** Close the last rift and slay Eredin (the Wild Hunt
  already gives this a home), with reputation Allied with any one side. He then wins with that side.
- **Novigrad Guilds: The Free City.** Novigrad still free (no other army ruling it) and trading
  houses in eight regions, two of each type.
- **Skellige: The Sea-King's saga.** Raiders in six ports, longhalls on the mainland in three
  kingdoms, and the Jarl never driven home in the last two rounds.

Lengths: the goals above are sized to land around round 15, as 100 VP does now. A shorter "skirmish"
setting could halve the numbers.

## 3. Victory points as currency

(Built differently, Dec 2026: a separate coin per faction, js/treasury.js, with victory points still
the finish line. See docs/balance.md, "The treasury". The notes below are the original idea.)

Points keep being earned exactly as now (buildings, outposts, insurgency, trade, rites, tribute,
monsters...), but they are no longer the finish line. They go into a treasury you can spend at the
start of your Day. Spending them is how a faction grows past Root's small-board limits into an
empire:

| Purchase | Cost | Effect |
|---|---|---|
| Reinforcements | 3 | 2 soldiers from your supply at any building of yours |
| Fortify | 4 | a permanent +1 hit for your defenders in one region (one per region) |
| Raise a levy | 6 | +5 to your soldier supply for the rest of the game |
| Veterans | 5 | a once-per-turn reroll of your own die in one battle |
| Bribe | 4 | a pact with any faction until your next turn, without their say |
| Faction upgrade | 6 to 10 | one of three upgrades per faction (below) |

Faction upgrades, three each, bought in any order, for example:
- Nilfgaard: Imperial Roads (timber flows through regions you hold soldiers in, not only rule),
  the Impera Brigade (a Commander-style extra hit once a turn), Conscription (recruit twice a turn).
- Redania: Dijkstra's network (look at two opponents' hands each Dawn), Temerian Blue Stripes (an
  extra Edict column card can be ignored once a turn), Royal Treasury (a Coup costs no points once).
- Scoia'tael: Dryad guides (move through the wilds), Elven bows (defend with the high die everywhere),
  Aen Seidhe blood (two uprisings a turn).
- The Witcher: Mutagens (an extra item slot), Witcher Signs (one free monster kill a season), Roach's
  stamina (two free moves).
- The new four get theirs from their own rules: a fifth trading house type for the Guilds, Great
  Pyres for the Church, a fifth shaft for Mahakam, a second Jarl's champion for Skellige.

Why this fits: the current balance numbers are all about the pace of points. As a currency the same
pace becomes the pace of growth, and the story goals become the finish line. Most of the tuning done
in docs/balance.md carries straight over (a faction that scores 4 VP a turn grows at 4 VP a turn).

## 4. How to get there in steps

1. Add the sides and the pledge deal; keep 100 VP as the finish but let a side's points add up
   (a side wins at 100 per member). Measure with bots.
2. Add story goals as an alternative win; the first side to complete its goals or reach its points
   wins. Measure which way games end.
3. Turn points into a treasury with the table above; drop the points finish. Bots need a spending
   rule (save for an upgrade, then reinforce where threatened).
4. Story starts (js/scenario.js already lays a scenario over the board): The Third Northern War
   (the standard start), The Hunt Arrives (winter from round 1), Cintra Burns (an earlier war, Nilfgaard
   in the south only).

## 5. The prologue and the epilogue (Dec 2026)

Both are told by Jaskier by the fire, twenty years on. Neither changes the rules: 100 VP still ends the game.

### Prologue (built, `js/prologue.js`)
Plays on the first campaign, then whenever the menu's Prologue setting is on (Full: all eight factions
and the Wild Hunt, about two minutes; Short: Nilfgaard, Redania, the Scoia'tael and the Witcher). The
camera tours a preview of the opening board with no HUD: Foltest's murder and Vizima, Nilfgaard's reach,
Radovid at Tretogor and Oxenfurt, Novigrad, the Church, the Scoia'tael (Dol Blathanna or Brokilon, as
chosen), Mahakam, Skellige, Kaer Morhen, the coming Hunt.

### Epilogue (built, `js/epilogue.js`, Dec 2026)
Plays when the campaign ends, before the victory screen, and again from the victory screen's button. The beats below are all in; lines are picked from the chronicle the game keeps (`s.chron`).

#### What it covers
A sequence of scenes like the prologue, each one a place on the map with Jaskier's lines, picked from how
the board ended. Each beat below has the game state it reads from, and lines for each way it can go.

The crown (always first)
- Who won and how: the winner, their margin, the round (`s.winner`, final VP). A narrow win, a rout,
  a late steal.
- Shared wins through alliances (`s.coWinners`), and an ally left behind (`s.allyMissed`).
- The loser among Nilfgaard and Redania: holding on, beaten back, or broken (their land and VP).

Contested places (a scene each when they matter)
- Vizima, Tretogor, Novigrad, Oxenfurt, Vergen, Temple Isle: who rules them at the end, and whether
  they changed hands (needs a small record of rule changes per region, kept in the game state).
- Regions fought over most (battles and deaths per region, from the match report events).
- Capitals fallen: Tretogor taken, Vizima's Palace standing amid enemy soldiers.

Each faction's own ending (the smaller factions' secondary wins, told as story, never as "objective met")
- Nilfgaard: the Golden Sun over how much of the North (regions ruled, buildings).
- Redania: Radovid's North (regions north of the Pontar held, Coups suffered).
- Scoia'tael: a homeland or a massacre (Dol Blathanna and Brokilon held, insurgency left, camps lost;
  allied with Nilfgaard: the Emperor's grant, or his betrayal if Nilfgaard lost).
- The Witcher: Eredin slain or not, monsters killed, contracts, reputation (who trusted him, who hated him).
- The Guilds: Novigrad still free, trading houses, coin, loans owed to them.
- The Church: temples standing, pyres lit, insurgency burned, its standing with Radovid.
- Mahakam: the Great Gate held, Vergen held, the Council's crowns, halls built.
- Skellige: plunder, raids, the Jarl's fate, longhalls on the mainland.

The world (closing scenes)
- The Wild Hunt: rifts closed or open, Eredin's fate, the White Frost.
- Monsters: the worst plague (most monsters, packs left on the map, lairs left in the wilds).
- The dead: soldiers lost in total and to monsters (`fell()` events), told as the cost of the war.
- Last line: Jaskier finishing his cup.

Writing rules: no numbers unless a poet would say them ("barely a dozen halls"), names of places and
leaders, wry asides. Lines are chosen from a few variants per beat so two games don't read the same.
