# Witcher adaptation: what needs replacing

Everything in Woodland that carries Root's theme, gathered from the current build (December 2026) so each piece can be given a Witcher version. The rules engine stays the same; this list is the "skin". The **Witcher version** columns are blank on purpose: fill them in as we decide.

Rough size of the job:

| Area | Count |
|---|---|
| Factions (names, colours, short names) | 4 |
| Suits | 4 (fox, rabbit, mouse, bird) |
| Buildings and tokens | 10 |
| Items | 8 |
| Unique cards (54 in the deck) | 31 |
| Vagabond characters | 3 |
| Eyrie leaders | 4 |
| Quests (15 cards, 9 names) | 9 |
| Rules terms and phase names | about 30 |
| Phase hints (one per faction per phase) | 12 |
| Sprite sets (4 animations each) | 4 |
| Map icons | 27 |
| Map art pieces (dwellings, mill, flowers, river, bridges, trees) | about 10 |
| Card art (suit scenes, frames, back) | 4 scenes, 4 frames, 1 back |
| Sound effects | 15, plus ambience |

## 1. Game identity

| Root version | Where | Witcher version |
|---|---|---|
| Title "Woodland" with a tree icon | setup screen, top bar, app name, home screen icon | |
| Tagline "The base game of Root, without the waiting." | setup screen | |
| Credit line (Root by Cole Wehrle, Leder Games) | setup screen | Add a credit for the Witcher setting as well |
| App manifest name, short name, theme colour, icons | `manifest.webmanifest`, `icon-*.png` | |

## 2. Factions

| Root faction | Short name | Colour | Witcher version (planned) |
|---|---|---|---|
| Marquise de Cat | Cats | orange #e0782f | Nilfgaard |
| Eyrie Dynasties | Eyrie | blue #3b6fc4 | Redania |
| Woodland Alliance | Alliance | green #3fa34d | Scoia'tael |
| Vagabond | Vagabond | grey #7a7a7a | A witcher (name to decide) |

Each faction also needs a one-line description for the setup screen (there isn't one yet) and new colours to suit the setting.

## 3. Suits

The suits are built into the rules (crafting, card costs, ruling, dominance, favors, ambushes), so they need a theme that works as "three kinds of clearing plus a wild suit".

| Root suit | Used for | Witcher version |
|---|---|---|
| Fox | 4 clearings, cards, crafting cost pips | |
| Rabbit | 4 clearings, cards, crafting cost pips | |
| Mouse | 4 clearings, cards, crafting cost pips | |
| Bird | wild suit on cards (matches anything) | |

Clearing names come from the suit and where they sit ("top-left Fox"), so they change automatically with the suit names.

## 4. Map pieces: buildings and tokens

| Root piece | Faction | Rule role | Witcher version |
|---|---|---|---|
| Sawmill | Cats | makes wood each Birdsong | |
| Workshop | Cats | crafting | |
| Recruiter | Cats | recruiting; 3rd and 5th give extra card draws | |
| Keep | Cats | home clearing token, blocks other pieces | |
| Wood | Cats | building currency | |
| Roost | Eyrie | crafting, recruiting, VP each Evening | |
| Base (one per suit) | Alliance | crafting, recruiting, officers, card draws | |
| Sympathy | Alliance | VP, crafting, triggers Outrage | |
| Ruin | neutral | holds items for the Vagabond to explore | |
| Warrior | all | (the sprites, see section 10) | |

## 5. Items

Used by the Vagabond, item cards, quests and the item supply on the board.

| Root item | Rule role | Witcher version |
|---|---|---|
| Boot | move | |
| Sword | battle | |
| Crossbow | ranged battle (Ranger) | |
| Hammer | crafting | |
| Torch | special action | |
| Tea | extra refresh | |
| Coin | extra card draw | |
| Bag | carry more items | |

## 6. Cards

31 unique cards, 54 in total. The effect stays the same; the name, icon and flavour change.

| Root card | Type | Copies by suit | Effect | Witcher version |
|---|---|---|---|---|
| Armorers | Stone | bird 2 | In battle, discard to ignore all rolled hits you take. | |
| Better Burrow Bank | Stone | rabbit 2 | At the start of Birdsong, you and another player each draw a card. | |
| Brutal Tactics | Stone | bird 2 | As attacker in battle, may deal an extra hit; the defender scores 1 VP. | |
| Cobbler | Stone | rabbit 2 | At the start of Evening, may take a move. | |
| Codebreakers | Stone | mouse 2 | Once in Daylight, may look at another player's hand. | |
| Command Warren | Stone | rabbit 2 | At the start of Daylight, may initiate a battle. | |
| Royal Claim | Stone | bird 1 | In Birdsong, may discard to score 1 VP per clearing you rule. | |
| Sappers | Stone | bird 2 | As defender in battle, discard to deal an extra hit. | |
| Scouting Party | Stone | mouse 2 | As attacker, you are not affected by ambush cards. | |
| Stand and Deliver! | Stone | fox 2 | In Birdsong, may take a random card from another player. They score 1 VP. | |
| Tax Collector | Stone | fox 3 | Once in Daylight, may remove one of your warriors to draw a card. | |
| A Visit to Friends | Paper (item) | rabbit 1 | Gain a boot, score 1 VP | |
| Anvil | Paper (item) | fox 1 | Gain a hammer, score 2 VP | |
| Arms Trader | Paper (item) | bird 1 | Gain a sword, score 2 VP | |
| Bake Sale | Paper (item) | rabbit 1 | Gain a coin, score 3 VP | |
| Birdy Bindle | Paper (item) | bird 1 | Gain a bag, score 1 VP | |
| Crossbow | Paper (item) | bird 1, mouse 1 | Gain a crossbow, score 1 VP | |
| Foxfolk Steel | Paper (item) | fox 1 | Gain a sword, score 2 VP | |
| Gently Used Knapsack | Paper (item) | fox 1 | Gain a bag, score 1 VP | |
| Investments | Paper (item) | mouse 1 | Gain a coin, score 3 VP | |
| Mouse-in-a-Sack | Paper (item) | mouse 1 | Gain a bag, score 1 VP | |
| Protection Racket | Paper (item) | fox 1 | Gain a coin, score 3 VP | |
| Root Tea | Paper (item) | fox 1, rabbit 1, mouse 1 | Gain a tea, score 2 VP | |
| Smuggler's Trail | Paper (item) | rabbit 1 | Gain a bag, score 1 VP | |
| Sword | Paper (item) | mouse 1 | Gain a sword, score 2 VP | |
| Travel Gear | Paper (item) | fox 1, mouse 1 | Gain a boot, score 1 VP | |
| Woodland Runners | Paper (item) | bird 1 | Gain a boot, score 1 VP | |
| Favor of the Foxes | Paper (favor) | fox 1 | Remove all enemy pieces in fox clearings. | |
| Favor of the Mice | Paper (favor) | mouse 1 | Remove all enemy pieces in mouse clearings. | |
| Favor of the Rabbits | Paper (favor) | rabbit 1 | Remove all enemy pieces in rabbit clearings. | |
| Ambush! | Ambush | bird 2, fox 1, rabbit 1, mouse 1 | Play as defender: deal 2 hits to the attacker before rolling. Can be cancelled by an attacker ambush. | |
| Dominance | Dominance | fox 1, rabbit 1, mouse 1, bird 1 | At 10+ VP, play in Daylight to stop scoring points: win by ruling 3 clearings of this suit (bird: two opposite corners) at the start of your Birdsong. | |

Card type labels also need deciding: **Stone** (lasting effect), **Paper** (item or favor, used once), **Ambush** and **Dominance**, plus the caption verbs ("spring an ambush!", "activate dominance!", "add to the Decree") and the card back design.

## 7. Faction-specific content

**Eyrie leaders** (each has two starting viziers and a special rule)

| Root leader | Rule | Witcher version |
|---|---|---|
| Builder | crafted items score full VP | |
| Charismatic | recruit places two warriors | |
| Commander | extra hit as attacker | |
| Despot | +1 VP when removing a building or token in battle | |

**Decree columns**: Recruit, Move, Battle, Build. Viziers (Loyal Viziers) are the permanent bird cards.

**Vagabond characters**

| Root character | Starting items | Special | Witcher version |
|---|---|---|---|
| Thief | boot, torch, tea, sword | Steal a random card | |
| Tinker | boot, torch, bag, hammer | Day Labor: take a matching card from the discard | |
| Ranger | boot, torch, crossbow, sword | Hideout: repair 3 items, end Daylight | |

**Vagabond relationship levels**: Hostile, Indifferent, Friendly, Trusted, Allied.

**Quests** (become witcher contracts)

| Root quest | Suits | Items needed | Witcher version |
|---|---|---|---|
| Errand | fox, rabbit | tea, boot | |
| Fundraising | fox | tea, coin | |
| Give a Speech | fox, rabbit | torch, tea | |
| Logistics Help | fox, mouse | boot, bag | |
| Repair a Shed | fox | torch, hammer | |
| Escort | mouse | boot, boot | |
| Expel Bandits | mouse, rabbit | sword, sword | |
| Fend off a Bear | mouse, rabbit | torch, crossbow | |
| Guard Duty | mouse, rabbit | torch, sword | |

## 8. Rules words and phases

These appear in prompts, the log, hints, tooltips and card text.

| Root term | Faction | Witcher version |
|---|---|---|
| Birdsong, Daylight, Evening (the three phases) | all | |
| Battle, Move, March, Recruit, Build, Craft | all | |
| Rule (controlling a clearing) | all | |
| Overwork | Cats | |
| Field Hospitals | Cats | |
| Decree, Vizier | Eyrie | |
| Turmoil | Eyrie | |
| Supporters, Officers | Alliance | |
| Revolt, Spread Sympathy, Mobilize, Train, Organize | Alliance | |
| Outrage | Alliance | |
| Explore, Strike, Aid, Quest, Repair, Refresh, Slip | Vagabond | |
| Coalition | Vagabond | |
| Ambush, Dominance, Favor | cards | |
| Forest A to G (forest names) | map | |

**Phase hints** (`PHASE_HINT` in main.js): 12 short lines, one per faction per phase.

**Log and prompt text**: about 60 log lines and 50 prompt texts across the faction files. Most take their faction and piece names from data, but some still have words like "sawmill", "roost" and "sympathy" typed straight into the sentence. These need moving into the ruleset during the extraction step.

## 9. Map art (`js/trees.js`)

| Root version | Witcher version |
|---|---|
| Glades: meadow ring with flowers in the suit colour, dirt yard | |
| Fox clearings: cottages with red roofs | |
| Rabbit clearings: burrows | |
| Mouse clearings: mushroom houses | |
| Water mill with turning wheel where the river passes | |
| Chimney smoke | |
| River, bridges, dirt paths | |
| Trees and gust animation (ported from Atlas) | |
| Ground colours (bright green meadow) | |
| Ruin markers and the "?" for unexplored ruins | |
| Suit signs on each clearing | |

## 10. Units (`js/sprites.js`)

Four sprite sets, each with idle (16 frames), walk (4), attack (8) and hurt (4).

| Root sprite | Weapon and attack | Witcher version |
|---|---|---|
| Cat warrior (orange) | sword, overhead arc | |
| Bird warrior (blue) | spear, jab | |
| Woodland warrior (green, a mix of animals) | spear, jab | |
| Raccoon Vagabond (grey) | sword, overhead arc | |

## 11. Icons (`js/icons.js`)

27 vector icons. Theme-dependent: the 4 suits, the 8 buildings and tokens, the 8 items, plus meeple, vagabond, crown (dominance), birdsong (phase), and the tree logo. Neutral and reusable: cards, question, battle, sound, mute.

## 12. Card art (`js/cardart.js` and `bigCardHTML()`)

| Root version | Witcher version |
|---|---|
| One 8-bit scene per suit: sky, hills in the suit colour, meadow, trees and the suit's home | |
| Suit-coloured card frames (4) | |
| Medallion icon per card (uses the icon set) | |
| Card back | |
| Parchment and serif type | probably keep |

## 13. Sound (`js/audio.js`)

15 synthesised effects: click, move, step, clash, dice, hit, ambush, build, place, score, card, craft, turn, yourTurn, win. Most are neutral and can stay. The birdsong ambience would become something like crows, distant bells or wind through dead trees. The dice recordings stay.

## 14. New for the Witcher version (nothing to replace)

- Chaos track: a shared track, UI and rules.
- Monster tokens: art, sprites, rules and bot logic.
- Witcher contracts: these extend the quest system with monster clearing.
- Ruleset picker on the setup screen.
- Bot logic for Chaos and monsters.

## 15. Art limits

Names and terms from the setting are fine in text. The art itself must be original: no likeness of Geralt or other named characters, and no CD Projekt designs, logos, the wolf medallion or game heraldry. Faction banners, the witcher sprite and monsters will be original designs in a Witcher-ish spirit.
