# Campaign balance pass (4 to 5 Dec 2026)

The campaign (all eight factions on the Continent, 100 VP) had Nilfgaard and Redania winning 6% and 8%
of bot games while the Church won 29% and the Scoia'tael 26%. This pass brings every faction to
between 8% and 18% of 400-game bot runs (an even share is 12.5%), mostly by fixing what the bots did
badly and by the start, without touching the original four factions' rules. Three changes to the original
four were trialled as proposals and, after Matthew's review on 4 Dec, are now the campaign's rules.

## Results (400 bot games each, seeds 9100 to 9499)

| Faction | Before | Without the three rules | Now (with them) |
|---|---|---|---|
| Nilfgaard | 6% | 13% | 16% |
| Redania | 8% | 18% | 17% |
| Scoia'tael | 26% | 14% | 13% |
| The Witcher | 8% | 3% | 12% |
| Novigrad Guilds | 3% | 10% | 9% |
| Church of the Eternal Fire | 29% | 14% | 13% |
| Mahakam | 6% | 16% | 13% |
| Skellige | 16% | 13% | 8% |
| Rounds per game | 17.7 | 16.0 | 15.8 |

Run-to-run noise at 400 games is about 2 to 3 points either way, and the factions are tied together:
whenever Redania gets weaker Nilfgaard climbs (they attack each other more than anyone), and Skellige
feeds on whoever is weakest round the coast.

The Witcher is the one faction the standard rules can't fix: in the campaign he loses half a VP for
every soldier any faction loses to a monster, which comes to about 22 VP a game with seven armies on
the map. Without that he wins 12% to 15%. That is why the Witcher rule below was adopted.

## What changed, and why

### Bot faults (all rulesets)
- **No marching back.** Bots walked a soldier from one region to the next and straight back within a
  turn (the move scores the same both ways). A move that undoes one made earlier in the turn now scores
  far lower. Nilfgaard alone went from 6% to 11%. Test option `oldMarch`.
- **Redania keeps its Decree.** Carrying out the Decree, the bot now dry-runs what is still to come
  after each choice and avoids choices that make a later card impossible (`eyrieKeep`), and in the
  campaign it marks down cards with only one place to go (`eyrieMargin`). Coups cost about 1.5 VP
  less a game. Root and the Northern Realms keep their balance (Root: Birds 32%, Cats 23%).
- **Guilds keep 8 coin at Dawn** (they kept 4): dividends pay 1 VP per 2 coin held, so the bot was
  spending its own income. 5% to 12%.
- **The Witcher hunts monsters that are eating soldiers** and looks three regions ahead on the wide
  map (`oldWitcherBot` for the old one). 4% to 6% in the standard rules, 12% to 14% with the proposals.

### A setup bug
Nilfgaard's starting barracks could go in Pontaria, beside Vizima, where Nilfgaard has no soldiers, so
it was lost early in most games. Starting buildings now go only where Nilfgaard has a garrison. That
alone took Nilfgaard from about 15% to 30%, which is why the start below takes something away again.

### Start scenarios (js/scenario.js)
The campaign now lays a start scenario over the regions' own start. A scenario is data: extra
soldiers by hub, buildings, tokens, cards. `standard` is the default; `plain` is the regions' start
alone. Later story starts (see docs/campaign-story.md) can be added here.

Standard:
- **Nilfgaard:** a timber at the Palace, so it can build on its first turn; no second set of
  buildings round Vengerberg (Aedirn is held by garrisons). With the second set and the barracks fix
  Nilfgaard won 30%; with one more soldier in every garrison, 35%.
- **Redania:** one more soldier in every garrison (Tretogor 5, Ard Carraigh 3, the rest 2). An outpost
  in Ard Carraigh as well gave 20%; both Oxenfurt and Ard Carraigh plus more soldiers, 20%.

Tried and dropped: one more Nilfgaard soldier everywhere (35%), a timber at every lumber camp (18% to
21%), Nilfgaard's second set without barracks (24% to 25%: any building there starts the timber
flowing in Aedirn), Redania with two extra outposts but no extra soldiers (9%, and Skellige jumped to
24% raiding it).

### The new factions' abilities
- **Novigrad Guilds:** trading houses score 2, 3, 3, 4 (was 2, 2, 3, 4). Novigrad's walls: sellswords
  defending Novigrad deal one hit more (flavour; made no measurable difference).
- **Mahakam:** the Banker pays 1 VP per trading hall (was per two), the Elder 2 VP a Dusk (was 1),
  trading halls score 2, 2, 3, 3 (was 1, 2, 2, 3). Mahakam scored mostly one-off points and stalled
  near 60 VP. Tried: mines paying 1 VP per shaft each Dusk (37%, far too much), half that (19%).
- **Skellige:** new longhalls score 1, 1, 2, 2, 3, 3, 4, 4 (they scored nothing, unlike every other
  builder); tribute starts at two regions held alone (was three). Tried: tribute counting every region
  ruled, with those held alone counting twice (16% to 22%).
- **Church:** no change needed once the others caught up (29% fell to 13% to 15%).

## Campaign rules for the original four (js/proposals.js)

Approved by Matthew on 4 Dec 2026 and on in every campaign (the Northern Realms are unchanged).
`opts.proposals: false` turns all three off for tests; each can be set alone by its key.

| Key | Change | Lore | Effect alone |
|---|---|---|---|
| `witcherNoLoss` | The Witcher no longer loses VP when other factions lose soldiers to monsters (campaign only; the Northern Realms keep it) | A witcher answers for the monsters he is paid to kill, not every one in the North | Witcher 3% to 15% (recommended) |
| `coupCap` | A Political Coup costs Redania at most 3 VP | Radovid's court survives a purge | Redania about the same; fewer big swings (Coups cost 8 VP a game, not 11) |
| `nilForts` | Nilfgaard soldiers defending a region with barracks or the Palace deal one hit more | Imperial forts and garrisons | Nilfgaard a few points higher; its empire stands longer |

All three together: Nilfgaard 16%, Redania 17%, Scoia'tael 13%, Witcher 12%, Guilds 9%, Church 13%,
Mahakam 13%, Skellige 8%.

## Things noticed but left alone
- Every faction loses points to monsters (Redania and the Church about 11 to 14 VP a game). That is the
  monsters doing their job, but it is a lot of lost points; halving `monsterLoss` in the campaign is
  worth a try if games feel punishing.
- Nilfgaard's army shrinks after round 8 in most games (about 19 soldiers on the map at round 6, 9 at
  round 14): it is the early leader and everyone piles on, and it attacks Redania about seven times a
  game. The forts proposal slows this.
- Skellige attack the Guilds about eight times a game (Novigrad is the soft target next to the Isles).
- Root and the Northern Realms (bot games, 200 each) are within their usual range after the bot fixes:
  Root Cats 23%, Birds 32%, Woodland Alliance 32%, Vagabond 14%; Realms Nilfgaard 30%, Redania 28%,
  Scoia'tael 32%, Witcher 11% (default length, before: 48%, 21%, 19%, 13%).

## How to measure
`tools/balance/run.mjs START N` runs campaign bot games (env `O` options JSON, `T` table overrides JSON such
as `{"SKELLIGE":{"longhallVP":[...]}}`, `F` factions) and prints JSON; `tools/balance/par.sh N` splits a run
over two processes and prints win rates, final VP, regions ruled, soldiers and buildings at the end, and
VP by source. `node tools/balance/arc.mjs N` traces each faction's soldiers, buildings, regions and VP every two
rounds, plus who attacks whom. Run them from the repository root.

## The treasury (5 Dec 2026)

Each faction now earns its own coin every Dawn and spends it on reinforcements, a fort or three
upgrades of its own (js/treasury.js; the campaign guide's Treasury section lists them). Victory points
still decide the game.

| Faction | Coin | Fort | Upgrades (in the order bots buy them) |
|---|---|---|---|
| Nilfgaard | florens | Stronghold | The Impera Brigade, Conscription, The Imperial Post |
| Redania | crowns | Bastion | Dijkstra's Spies, The Crown Guard, The Royal Treasury |
| Scoia'tael | marks | Hideout | Francesca's Gold, Elven Bows, Aen Seidhe Blood |
| The Witcher | orens | none (Blacksmith instead of soldiers) | Witcher Signs, Mutagens, Roach's Stamina |
| Novigrad Guilds | crowns (their trading coin) | Strongroom | The Vivaldi Bank, The Merchant Fleet, The Free Company |
| Church | tithes | Chapterhouse | Holy Relics, Witch Hunters, Sermons |
| Mahakam | gold | Bulwark | Deep Veins, Mahakam Steel, Brouver Hoog's Council |
| Skellige | silver | Hillfort | The Skalds' Sagas, Berserkers, Longships Upriver |

How it got there (400 bot games each):
- First pass, income 1 plus 1 per region ruled: the big landholders ran away (Nilfgaard 26%, Redania
  25%) and the Guilds fell to 1%, because their bot spent the coin that pays their dividends.
- Income 2 plus 1 per two regions (up to 3 more), and the Guilds' bot only spends coin above 10:
  Nilfgaard 21%, Guilds 18%, but the Scoia'tael, Mahakam and Skellige 5% to 8%.
- The weaker factions' upgrades turned into points they can earn every Dawn (Francesca's Gold per
  camp, Deep Veins per two shafts ruled, the Skalds' Sagas per two regions held alone, Holy Relics on
  every rite), Nilfgaard's Imperial Roads (one more action) became the Imperial Post (a card more each
  Dawn), and Witcher Signs works in every battle he starts.

Now: Nilfgaard 15%, Redania 12%, Scoia'tael 13%, Witcher 9%, Guilds 14%, Church 10%, Mahakam 11%,
Skellige 16%; games are about 13.4 rounds (16 before, as everyone scores a little faster).

Bot deals in the same pass: bots buy Passage on the rivers (0 to about 1.8 a game) and expose rifts
far more (rifts closed 0.6 to 4.6 a game), since a wrong guess now reveals the rift for the next try.
