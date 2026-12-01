# Woodland

A fast, browser-based take on the base game of Root, played solo against AI bots. It has no build step and no installs: just vanilla JS, served by GitHub Pages.

**Play:** https://accipiter117.github.io/Root/

## What's in it

- The Autumn map and the full shared deck, including ambushes, favors, persistent effects and dominance
- All four base factions, playable by you or by a bot: Marquise de Cat, Eyrie Dynasties, Woodland Alliance and Vagabond (Thief, Tinker or Ranger)
- **AI speed**: Instant, Fast or Watch. On Instant, bot turns resolve immediately and you can read what happened in the log
- **Restart turn**: undoes everything you did this turn (dice included, since the RNG is seeded)
- Autosave at the start of every turn, so you can close the tab and continue later
- Animated moves and battles (with dice), synthesised sound effects, clean vector icons, and swaying pixel-art woods borrowed from Atlas

## Simplifications (for now)

- The Vagabond's Allied status gives the aid VP but doesn't yet let him move and fight with allied warriors. Coalitions aren't in.
- The Eyrie resolve each Decree column with specific suits before birds, instead of letting you choose the order.
- Marquise crafting happens before her first action, as in the rules. Other factions can craft at any point in Daylight.
- Bots are heuristic and still learning: the Vagabond and Eyrie are the weakest.

## Structure

```
index.html, css/style.css
js/data.js        map, cards, faction tables
js/engine.js      rules core: rule, movement, battle, hits, crafting, card effects, prompts
js/marquise.js    faction turn logic + bot (same for eyrie / alliance / vagabond)
js/aiutil.js      shared bot heuristics
js/game.js        setup and turn loop
js/main.js        UI (SVG map, panels, prompts, save, restart)
test/headless.mjs bot-vs-bot games in Node: `node test/headless.mjs 100`
```

Every decision goes through one `ask()` call, answered either by the UI or by a bot. That's what makes the planned Witcher skin a data and ruleset swap rather than a rewrite.

Fan-made for personal play. Root is designed by Cole Wehrle and published by Leder Games.
