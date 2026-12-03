# Handover: Woodland and the Witcher ruleset (Dec 2026)

Read CLAUDE.md first: it is the full, current reference for the code. This file covers the
state of play, the latest changes, and what is still open.

## Where things are
- Repo: accipiter117/Root (it moved, so the remote may say so; pushes still work).
  Live: https://accipiter117.github.io/Root/ (add `?witcher` to open the Witcher game).
- Commit as `-c user.name=accipiter117 -c user.email=noreply@github.com` and push with
  `git -c push.negotiate=true push -q origin HEAD:main`. Matthew is happy for work to go
  straight to main.
- Matthew works from a phone and a locked-down laptop: vanilla JS, no build step, no npm.
  Plain language, no em dashes anywhere (UI, docs, commits), British spelling.
- Original art only: no likenesses of CD Projekt designs or characters.

## Tests
- `node test/headless.mjs 100`: Root bot games, must report 0 errors.
- `node test/witcher-balance.mjs 400`: Witcher win rates on the 20-settlement map.
  `O='{...}'` overrides game options, `T='{"EYRIE":{...}}'` overrides data tables, `SRC=1`
  prints VP by source. Latest (400 games): Redania 29%, Scoia'tael 28%, Nilfgaard 25%,
  Witcher 18%, about 7.6 rounds.
- UI: `python3 -m http.server 8765` and drive it with Playwright (Python). Check for page
  errors and take screenshots; `?mobile` forces the phone layout.

## Done in the last session (newest first)
- Monster sprite prompt drafted for the Sprite Forge (accipiter117/Atlas): nekker, ghoul,
  drowner (common), water hag and fleder (harder, higher value). Not built yet; Matthew will
  bring back a `monsters/` zip in the same format as `witcher/sprites/`.
- Map pieces went back to the recoloured Root icons (Matthew: pieces come and go and must
  read at a glance). Pixel-art buildings and symbols remain in `witcher/pieces.js`, switched
  off (`pieceStyle = 'icons'` in main.js). Empty plots got a pale dashed border on the Witcher map.
- Sound (Witcher only): birdsong replaced by crows and rare distant bells; wind was tried and
  removed at Matthew's request; crows reworked to be hoarser. A war drum opens each battle.
  Root keeps birdsong and has no drum. Matthew hasn't confirmed the new crows yet.
- Dice: Undo and Restart turn now re-roll (fresh seed after the replay; see the Undo note in
  CLAUDE.md). The dice are fair (checked over 200,000 rolls). Scoia'tael defending take the
  high die: that's Root's Guerrilla War rule, not a bug. Offered (not yet done): say so on
  the battle result or in the guide.
- Earlier in the session: the 20-settlement Northern Realms map, deals (sell, bounty, truce,
  safe conduct), faction guides, renames (insurgency, refugees, Imperial Palace and so on),
  ruins spawning from destroyed buildings, fog of war tests (left out), Redania's leaders,
  three unit types per army, curved settlement names, the map filling the screen, and the
  phone layout.

## Open ideas, roughly in priority order
1. Monsters on the map once the sprites arrive: the Chaos track from docs/witcher-design.md
   (battles, removed buildings and uprisings raise Chaos; monsters spawn in ruined or
   war-torn settlements, hurt whoever is there, and the Witcher clears them for VP or
   payment). Common monsters as cheap targets, the hag and fleder as rare, valuable ones.
2. Faction abilities that are still pure Root. Nilfgaard in particular needs a Witcher-era
   ability, as bounties land mostly on it once deals are on (it dropped to about 15% on the
   12-settlement map).
3. A Guerrilla War note on the battle result and in the Scoia'tael guide.
4. Smaller ideas raised before: hot-seat mode, phone readability, a title screen, smarter bots.

## Gotchas
- `applyTheme()` mutates shared data tables in place and must run before game.js is
  imported in Node scripts (see test/witcher-balance.mjs).
- Keep `s` JSON-serialisable; Undo relies on deterministic replay, so anything random in a
  turn must use `s.rng`, never Math.random (the reseed after undo is the one exception).
- Display text with Root words goes through `escT()` / `txH()` so the Witcher wording applies.
- Browsers cache hard: after a push, Matthew needs a hard refresh.
