# Three witchers and a louder Wild Hunt (campaign plan, Dec 2026)

Matthew's brief:
- In the campaign, Geralt, Vesemir and Ciri are one Witcher faction with three pawns.
- Their work is clearing ruins (which block building spaces and breed monsters) and taking contracts posted by the other factions.
- Killing a monster scores nothing, except when a witcher does it under contract.
- The Wild Hunt should be felt across the whole game, not only in winter.
- Everything is gated by an option set for new campaigns only (`opts.trio`), so saves and replays keep the current rules.

## 1. The three witchers
- **One faction, three pawns.** One player, one score, one hand of cards, one reputation with each faction. Each pawn has its own position on the map and its own items: `p.wit`.
  - When a pawn acts, `p.vb` points at it, so the existing turn code in vagabond.js keeps working.
  - Code that looks at the Witcher from outside his turn moves to a `pawns(s)` helper: about 60 places across engine.js, deals.js, hunt.js, treasury.js, aiutil.js, epilogue.js and main.js.
- **Every witcher moves and acts each turn.** A human player controls all three: pick a witcher (from the faction card or by tapping his settlement), act, then switch to another at any point until End.
- **Starting positions:**
  - Geralt and Vesemir start in Kaer Morhen or the wild beside White Orchard. Choosing between them is a new option on the setup screen.
  - Ciri isn't on the map at the start. She steps out of the first rift, which always appears at Spikeroog at its usual time (the end of the first autumn), never sooner. She stays in play for the rest of the game.
- **At most two witchers in one place.**
  - Any two may share a settlement or a wild.
  - If all three end up together for any reason, Vesemir dies and never comes back. The camera pans to him and a banner marks his death.
  - When you play the Witcher and a move would put a third witcher in, the game warns you first. Bots never do it.
- **Rule changes for every witcher:**
  - +1 hit when fighting monsters or the Wild Hunt.
  - Roach is Geralt's horse: one free move a turn.
  - Ciri's Blink: one free move a turn.
  - Ciri draws the Wild Hunt (section 3).
- **Kits.** Each witcher starts with a smaller kit than the single Witcher has now, so three aren't three times as strong:

  | Witcher | Kit |
  |---|---|
  | Geralt | 2 swords, boot, torch |
  | Vesemir | Hammer, torch, sword, satchel |
  | Ciri | Sword, boot, torch, plus Blink |

  Vesemir clears ruins without spending his torch, and repairs an item for another witcher in the same settlement.
  - Exact kits get set by balance runs.
- **Ruins:**
  - The rate ruins appear stays as it is now.
  - New action, Clear the ruin: a torch (free for Vesemir) clears it. The building space opens, the witcher takes the item, and any monster the ruin bred is driven out into the nearest wild.

## 2. Contracts
- **What can be contracted:** a faction pays a card to post a contract on a monster, or on a ruin. A faction that can't build because a monster-infested ruin is in the way can post one to get it cleared.
- **Claiming a contract:**
  - A witcher takes a contract with a Claim action from anywhere. It is then his job.
  - He has 3 of the Witcher's turns to finish it.
  - If it isn't done by then, the Witcher faction loses 1 VP and the card goes back to whoever posted it.
- **Pay on completion:**
  - A contracted monster pays its value plus 1 VP, and the card.
  - A contracted ruin pays 1 VP, the card and the ruin's item.
- **Scoring for monsters:**
  - A monster slain outside a contract scores nothing for anyone, including monsters in lairs. A witcher who kills one with no contract earns 1 coin per monster instead. Built: `opts.contractOnly`.
  - There are no notices posted by the realm itself.
  - Losses for soldiers killed by monsters stay as they are.
  - The Wild Hunt is not a monster for scoring: Riders and Eredin keep their points for whoever kills them.
- **Bots:**
  - Other factions post contracts whenever a monster or ruin sits on or next to their soldiers or buildings, or on a settlement where they want to build.
  - The Witcher bot claims contracts it can finish in time and shares the jobs out among the three witchers.

## 3. The Wild Hunt, louder
At the moment the Hunt appears only in winter and vanishes in spring, so most of the game never sees it. The plan:
- **Ciri is the quarry.**
  - The first rift opens in West Skellige and Ciri steps out of it.
  - From then on, Red Riders ride one step towards her at the start of every round, whatever the season.
  - Riders no longer go home when winter ends.
- **Rifts all year, from Ciri's arrival:** the first rift comes at its usual time. After that:
  - One rift appears each season.
  - Two rifts in autumn.
  - In winter, the current rhythm (one opens and one appears each round).
  - They lean towards where Ciri has been.
- **Hounds of the Hunt:** packs that run ahead of the Riders, two steps a round, hitting whoever is in their way. They're common, so the Hunt shows up on the map every round.
- **Eredin:**
  - He rides out when Ciri has been on the map for two seasons, or at the first winter, whichever comes first.
  - He hunts her, one step a round.
  - He still withdraws the Hunt for a season when he falls.
- **When the Hunt catches Ciri** (Riders or Eredin in her settlement at the start of a round):
  - She has to win a fight or flee.
  - If she loses, her items are damaged and she escapes through a rift to a random place on the map.
  - The Witcher faction loses 1 VP.
- **White Frost spreads:** each winter round, a frozen settlement freezes one neighbour. The frost thaws in spring as now.
- **Showing the Hunt:**
  - A horn and a banner when a rift opens.
  - A cold blue glow on rifts.
  - The spectral ship Naglfar off the coast when a Naglfar rift opens.
  - Frost spreading on the map.
  - A line in Jaskier's epilogue for every time the Hunt caught Ciri.
- **Limits so it doesn't overrun the map:**
  - At most 6 Rider packs and 3 hound packs at once.
  - Riders on frozen ground move no further.

## 4. Balance targets
Run 300 campaign bot games after each step and compare against today:
- **Win rates:** the Witcher 10 to 15%, every other faction 8 to 20%.
- **Monsters on the map:** about half of today.
- **Ruins:** each cleared within about 2 rounds of appearing.
- **Contracts:** posted, claimed and expired per game.
- **Hunt:**
  - how many rounds have Hunt pieces on the map (aim for most rounds after Ciri arrives)
  - how often Ciri is caught (aim for once or twice a game)
- **Vesemir:** deaths per game (should be near zero for bots).

## 5. Build order (steps 1 to 4 built, Dec 2026)
1. Scoring: no monster VP outside contracts, and the Hunt left out of it. Measured with one witcher.
2. Three pawns moving and acting (`pawns(s)`, the swap of `p.vb` while each acts, the bot playing each), with:
   - Ciri arriving from the first rift
   - the two-witchers rule and Vesemir's death
   - the setup option for where Geralt and Vesemir start
   - 0 errors.
3. Kits, Roach and Blink, +1 against monsters and the Hunt, Clear the ruin.
4. Contracts: ruins, the Claim action, the 3-turn limit and the 1 VP penalty.
5. The Wild Hunt: rifts all year, Riders chasing Ciri, hounds, Eredin, the catch, frost spreading, and how it all shows on screen.
6. The UI for three witchers: figures, switching between them, the warning, the faction screen, Vesemir's death camera.
7. Balance passes, then guides, the epilogue lines and CLAUDE.md.
