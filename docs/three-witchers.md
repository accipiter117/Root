# Three witchers on the campaign map (plan, Dec 2026)

Matthew's brief: in the campaign, Geralt, Ciri and Vesemir all take the field at once, as one faction. Their work is clearing ruins (which block building spaces and breed monsters) and taking monster contracts posted by the other factions. Killing a monster scores no VP any more, unless a witcher does it under contract.

## 1. One faction, three pawns
- The Witcher stays one player with one score, one hand and one reputation with each faction. It gets three pawns, each with its own location and kit: `p.wit = [vb, vb, vb]`, gated by `opts.trio` (new campaigns only, so saves and replays keep one witcher).
- Each turn the three act one after another (Geralt, Ciri, Vesemir). While a pawn acts, `p.vb` points at it, so the existing turn code in vagabond.js works unchanged.
- Code that asks about the Witcher from outside his turn needs to know about all three pawns: about 60 references across engine.js (`vbAt`, battles, fog, aid), deals.js, hunt.js, treasury.js, aiutil.js, epilogue.js and main.js. A helper `pawns(s)` replaces `p.vb.loc` in those places, and `vbAt(s, cid)` becomes "any witcher here".
- UI: three figures on the map (Geralt the veteran, Ciri the young witcher, Vesemir the elder), each with its own tooltip and item row in the faction screen.
  - When you play the Witcher, the turn asks which witcher acts next. Tapping a settlement with a witcher in it picks him. Ending one witcher's actions moves on to the next.

## 2. Splitting the kits
At the moment one witcher carries a full kit (about 6 to 8 items). Three full kits would be about three times as strong, so each witcher gets a smaller kit with a clear job:

| Witcher | Starting kit | Job | Special |
|---|---|---|---|
| Geralt | 2 swords, boot, torch | Monster hunter: contracts, packs, lairs | Deals 1 extra hit to monsters (as the sea serpent rule does now) |
| Ciri | 2 boots, sword, torch | Fast mover: far contracts, bounties | Blink: one free move a turn (Roach's job moves to her) |
| Vesemir | Hammer, torch, sword, satchel | Ruin clearer and smith | Clears a ruin without exhausting a torch, and repairs one item for a teammate in the same settlement |

- Items found in ruins or bought go to the witcher who found or bought them.
- Refresh at Dusk is shared out: 2 per witcher, plus 1 per tea.
- The Blacksmith treasury upgrade repairs one item on every witcher.

## 3. Clearing ruins
- **New action, Clear the ruin:** a witcher in a settlement with a ruin exhausts a torch (Vesemir needs none) to clear it.
  - The building space opens.
  - He takes the ruin's item if it has one.
  - Any monster bred there is driven out into the nearest wild.
- **Clearing pays the witchers, not points:** 1 coin from the treasury, plus 1 card from the faction that rules the settlement, which bots pay if they have a building waiting to go there. Clearing ruins stays a service to the other factions, not a scoring engine.
- **Ruins become more common, to give the witchers work:**
  - Any building destroyed has a 30% chance of leaving a ruin (now 20%).
  - From round 4, a settlement where two or more battles happened in the same round can crumble into a ruin.
  - Uncleared ruins keep breeding monsters (20% a round now). A ruin left standing for three rounds breeds every round.
- **Bots:** the Witcher bot ranks ruins next to busy factions' buildings highly. The other factions' bots count a ruin in a settlement they want as a reason to post a ruin contract (below).

## 4. Contracts as the main way to score
- **Monster kills (everyone, campaign):**
  - A monster slain scores nothing, for any faction and in lairs too.
  - A witcher who kills one under contract scores its value (common 1, rare 2, serpent 4) plus the contract bonus (1), and keeps the card paid for the contract.
  - Losses for soldiers killed by monsters stay as they are.
- **Ruin contracts:** a faction can now post a contract on a ruin as well as on a monster.
  - A witcher who clears it before his next turn ends takes the card and 1 VP.
- **Notice boards:** a monster or ruin left uncontracted for two rounds gets a notice from the realm itself.
  - It pays 1 VP to the witcher who deals with it, and no card.
  - That keeps work on the map when bots are slow to post. It's the main lever for tuning the Witcher's score.
- **More contracts allowed:**
  - Up to two open contracts per faction (one now).
  - A contract lasts two of the Witcher's turns (one now), since there's further to travel.
- **Bots post more:** a bot posts a contract whenever a monster sits on or next to its soldiers or buildings, as long as some witcher can get there within its next two turns (now only when the single witcher is within two steps).
- **Bounties on buildings and tokens:** these stay as they are, claimed by any witcher.
- **Bot coordination:** each witcher claims a target as it moves. Later witchers in the same turn skip claimed targets, so all three don't chase the same nekker.

## 5. What stays and what goes
- **Stays:**
  - quests (contracts with the factions)
  - reputation and working for factions (aid)
  - taking sides
  - deals
  - the Wild Hunt
- **Wild Hunt:** riders and Eredin are monsters too, so they score only under contract. Closing rifts still pays 1 VP.
- **Northern Realms map and Root:** unchanged, with one witcher and the old monster scoring.

## 6. Balance targets and how to measure them
Run 300 campaign bot games before and after each step and compare:
- **Win rates:** the Witcher at 10 to 15% (one witcher now: 23 to 29%), every other faction 8 to 20%.
- **Monsters:** monsters on the map at the start of each round, and the most at once in a game. Aim for roughly half of today's.
- **Ruins:** standing ruins and building spaces blocked per round. A ruin should be cleared within about 2 rounds of appearing.
- **Contracts:** contracts posted and claimed per game, and notices claimed.
- **Monster points:** losses to monsters per faction. Monster VP should fall to zero outside contracts.

The levers, in order:
1. notice board VP
2. kit size
3. the ruin and breeding chances
4. contract length

## 7. Build order
1. The scoring change on its own (no monster VP outside witcher contracts), measured with one witcher.
2. Three pawns with `pawns(s)` and the alias, with the bot playing them one after another, no new rules yet. Check for 0 errors.
3. Split kits and specials.
4. The Clear the ruin action, ruin contracts and notice boards.
5. The UI: three figures, picking which witcher acts, the faction screen.
6. Balance passes, then guides (the Witcher guide, the monster section in every guide) and CLAUDE.md.

## Questions for Matthew
1. Should the Wild Hunt's riders and Eredin also score only under contract, or keep their points as a special case?
2. Should notice boards (contracts posted by the realm itself) exist, or should every contract come from a faction?
3. In a campaign where you play the Witcher, do you want to control all three witchers, or pick one and let the bot run the other two?
4. Ciri's Blink takes over from Roach. Should Roach stay as Geralt's free move as well?
