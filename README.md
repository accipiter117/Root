# Woodland

A fast browser version of the board game Root, played solo against bots, with a Witcher adaptation and a
44-region campaign across the Continent. No build step and no installs: vanilla JS modules served straight
from GitHub Pages.

**Play:** https://accipiter117.github.io/Root/

## Three games in one

| Game | Open with | What it is |
|---|---|---|
| Root | the setup screen | The Autumn map and the four base factions: Marquise de Cat, Eyrie Dynasties, Woodland Alliance, Vagabond. 30 VP. |
| The Witcher | `?witcher` | The Northern Realms: 20 settlements, Nilfgaard, Redania, the Scoia'tael and the Witcher, with monsters, seasons, lairs and deals. Short, moderate or long game. |
| Campaign | `?campaign` | The whole Continent drawn as a living world map: 44 regions, all eight factions (adding the Novigrad Guilds, the Church of the Eternal Fire, Mahakam and Skellige), a treasury, the Wild Hunt, 100 VP. |

Other pages: `world/` (the world map on its own, `?regions` for the campaign regions), `?cards` (every
card), `preview/` (sprite and map previews).

## Features

- Every faction playable by you or a bot; watch an all-bot game with Spectate
- Speed: Instant, Fast or Watch; Undo and Restart turn (the dice are seeded, so a replayed turn is exact)
- Autosave every turn; replay the whole game from the victory screen
- A match report: every move, every point won and lost by reason, losses by who took them, and how each bot
  weighed its options (menu, Match report; Download gives a text file)
- Online play with friends (Supabase, see `supabase/README.md`)
- Pixel art throughout: 3D-rendered Sprite Forge armies, monsters, buildings and trees, seasons and weather,
  swaying woods, a soundtrack, synthesised sound effects and unit voices
- Laptop first, touch-safe, with a phone layout

## Code

```
index.html, css/style.css      the page and its styles
js/engine.js                   rules core: rule, movement, battle, hits, crafting, cards, prompts
js/game.js                     setup and the turn loop, snapshots
js/<faction>.js                each faction's turn and its bot (marquise, eyrie, alliance, vagabond,
                               guilds, church, mahakam, skellige)
js/aiutil.js, js/kit.js        shared bot heuristics and builders
js/monsters.js, lairs.js,      Witcher systems: monsters, lairs, deals, the Wild Hunt, the treasury
  deals.js, hunt.js, treasury.js
js/theme.js                    swaps Root for the Witcher (words, map, tables)
js/main.js                     the UI, animations, camera, save, replay
js/report.js                   the match report
witcher/                       Witcher words, guides, map, scenery painter and sprites
world/                         the world map painter and its live layer (the campaign's scenery)
campaign/                      campaign settlements built from world/regions.js
test/, tools/balance/          bot-vs-bot tests and balance runners
docs/                          design notes and the handover
```

Every decision goes through one `ask()` call, answered by the UI or by a bot, so rulesets and bots plug in
without touching the rules core.

## Testing

- `node test/headless.mjs 100`: Root bot games, should report 0 errors
- `tools/balance/par.sh 400`: campaign bot games with win rates and points by source
- `node tools/balance/why.mjs 30 mahakam`: points by reason for one faction
- For the UI: `python3 -m http.server` and a browser (or Playwright)

## Docs

- `CLAUDE.md`: the full working reference (every system, file and function, and the balance history)
- `docs/handover.md`: where things stand and what's waiting on a decision
- `docs/campaign.md`, `campaign-regions.md`, `campaign-story.md`: the campaign's design
- `docs/balance.md`: balance method and results
- `docs/witcher-design.md`, `witcher-inventory.md`: the Witcher adaptation's decisions and themed pieces
- `docs/voices.md`: the line script for unit voices

Fan-made for personal play. Root is designed by Cole Wehrle and published by Leder Games. The Witcher
setting comes from Andrzej Sapkowski's books and CD Projekt Red's games; this fan version uses original art.
