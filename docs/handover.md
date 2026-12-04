# Handover: Woodland, the Witcher ruleset and the Campaign (4 Dec 2026, evening)

Start here, then read `CLAUDE.md`. That file is the full, current reference for the code: every
system, file and function name, plus the balance history. This file covers who Matthew is and how he
likes to work, where everything lives, what was done most recently, and what is still open.

## What's in this zip

| Path | What it is |
|---|---|
| `HANDOVER.md` | This file |
| `CLAUDE.md` | The repo's working notes: architecture, every feature, balance numbers |
| `docs/campaign.md` | Campaign design: eight factions, 44 regions, 100 VP, phase plan |
| `docs/campaign-regions.md` | Every region: owner, troops, buildings, build spots, roads, sea lanes |
| `docs/campaign-story.md` | Story victories and sides (design notes only, not built) |
| `docs/witcher-design.md` | Original Witcher adaptation decisions (factions, suits, victory direction) |
| `docs/witcher-inventory.md` | Every themed piece (names, terms, cards, items, art, icons, sounds) |
| `docs/balance.md` | How to run balance tests and the history of results |
| `docs/voices.md` | Unit voice-line script for all eight factions, plus file naming for recordings |
| `docs/sprites-README.md`, `docs/sprite-units.txt` | Sprite Forge packs and the unit list per faction |
| `data/world-data.js` | The world map's places, mountains, forests, labels and river cities |
| `data/regions.js` | Campaign regions, roads, cuts, sea lanes and region types (village/town/city) |
| `data/map-data.js` | The built campaign map (generated; do not edit by hand) |
| `data/guides.js` | Faction guides: setup, scoring, special rules, turn, playing as and against |
| `data/text.js` | Witcher names for cards, leaders, characters, items and terms |
| `data/data.js` | Root's rule tables, plus the four new factions' tables |
| `data/lairs.js` | Lair placement and habitats |
| `images/World map *.png` | The world map in summer, in winter, and with the campaign regions drawn |
| `images/sprites/` | Current 2D sprite sheets and previews |
| `images/3d-sprites/` | Previews of the 3D sprites, which are waiting for Matthew's approval |

## Who Matthew is and how to work with him
- He designs games as a hobby and is not a programmer. He builds through Claude in the cloud and tests in a laptop browser and on his phone, through GitHub Pages. He can't install anything locally.
- **Writing:**
  - plain, natural British English
  - **no em dashes or en dashes anywhere** (code comments, commit messages, UI text, docs); use round brackets or commas instead
  - concise, with bullets for lists and no filler
  - explain decisions in gameplay terms, not jargon
- **When to ask:** ask clarifying questions when they really change the outcome, multiple choice where possible. If he asks for a screenshot before you start work, wait for it.
- **Keep him informed:** don't go quiet on long investigations. On 4 Dec he chased after 20 minutes without an update ("come on, speak to me"). Send a short progress note early, especially when his live playthrough is blocked.
- **Art:** original only. Never reproduce CD Projekt art, character likenesses or another game's assets. The world map was built from a reference map, used only for positions and never shipped.
- **Balance:** he prefers balancing on paper (costs against strengths, explained in words). Bot simulations are a sanity check, not the way to tune.
- **After pushing:** tell him to hard refresh, because browsers cache hard.
- **Wrapping up:** finish with a short list of what he can now try and anything to look out for.

## Where things live
- **Repo:** accipiter117/Root, cloned at `/home/claude/root`. GitHub may say the repo moved; pushes still work.
- **Live:** https://accipiter117.github.io/Root/ (GitHub Pages from `main`). `?witcher` opens the Northern Realms game, `?campaign` the campaign, `/world/` the world map on its own.
- **Branches:**
  - `main` is live, and Matthew is happy for work to go straight to it.
  - `voxel-sprites` holds the 3D sprites under review. Merge `main` into it after every change (done up to commit d18cf5e).
  - `world-map-standalone` and `hud-wip` are older side branches.
- **Commits:** long messages that explain what changed and why, ending with the attribution lines in the system prompt.
- **Tech:** vanilla JS ES modules, no build step, no npm dependencies. All game state is one JSON-serialisable object with a seeded RNG, so games replay exactly (Undo, Replay and online play all depend on that).
- **Shared art:** the Sprite Forge lives in accipiter117/Atlas. Scenery and unit packs are generated there and copied in.

## Tests (run them after every rules change)
- `node test/headless.mjs 100`: Root bot games; must report `"errors": 0`.
- Campaign bot games: `tools/balance/par.sh 400`, and the scratch script `/tmp/camp2.mjs`, which uses `F=` for factions, `T=` for tables and `O=` for options. `/tmp` scripts may not survive, so recreate them from the pattern in `CLAUDE.md` if needed.
- **UI checks:**
  - serve with `python3 -m http.server 8765` and drive it with Playwright (Python)
  - `window.__woodland` exposes `S`, `pending`, `answer`, `cam`, `look(cid, z)` and `lookXY(x, y, z)`
  - the save is in localStorage `woodland-save-v1`
  - spectate by picking the `spectate` faction on the setup screen
- **Animation path:** headless runs skip animations (`ctl.fx` unset), so UI crashes only show in the browser. A cheap check is to hook `ctl.fx` in Node and flag events with a missing or unknown faction. `/tmp/fxcheck.mjs` did this on 4 Dec.

## The game in one paragraph
Woodland started as a digital copy of Root's base game (four factions, bots). It now has a
Witcher reskin with its own rules: Nilfgaard as the Marquise, Redania as the Eyrie, the
Scoia'tael as the Alliance and the Witcher as the Vagabond. On top of that sit monsters, seasons,
deals, lairs, the Wild Hunt, a treasury and sworn relations. The Witcher version runs on two maps:
the 20-settlement Northern Realms map, and the **Campaign**, which is 44 regions on a full pixel-art
world map with all eight factions and a 100 VP target. The four campaign-only factions are the
Novigrad Guilds, the Church of the Eternal Fire, Mahakam and Skellige. There is also online play
through Supabase, full-game replays, Matthew's own soundtrack, synthesised unit voices and the
Sprite Forge art.

## Factions (full rules in `data/guides.js`)
| Faction | Root base | Core idea |
|---|---|---|
| Nilfgaard | Marquise | Occupying empire: timber network, buildings, forts. Its Palace sits in Vizima |
| Redania | Eyrie | Radovid's Edict (the Decree); failing it brings a Political Coup |
| Scoia'tael | Woodland Alliance | Insurgency, Uprisings, Reprisal. Starts in Dol Blathanna or Brokilon |
| The Witcher | Vagabond | Geralt, Ciri or Vesemir; contracts, monster hunting, lairs, reputation |
| Novigrad Guilds | new | Coin, trade houses, dividends, river Passage, services as deals |
| Church of the Eternal Fire | new | Temples, holy ground, conversion, purges |
| Mahakam | new | Deep Halls, forges and trading halls, a council, banking |
| Skellige | new | Longships, raiding fires, tribute, the Jarl, sea lanes |

**Sworn relations:** Nilfgaard and Redania never truce, and sworn allies never fight each other
(`js/relations.js`). **Latest balance** (400 campaign bot games): every faction wins between 8% and 16%.

## Monsters (for Matthew's rebalance; he has the list and hasn't replied yet)
| Monster | Where | Group | Hits to kill | Strike | VP |
|---|---|---|---|---|---|
| Nekker | ruins, forest lairs | pack (3 to 4 in lairs) | 1 | 1 | 1 |
| Ghoul | battlefields, forest lairs | pack (2 to 3) | 1 | 1 | 1 |
| Drowner | water settlements, wet lairs | pack (2 to 3) | 1 | 1 | 1 |
| Water hag | water, rare | solitary (another spawn adds fury +1, max 2) | 2 | 2 | 2 |
| Fleder | elsewhere, rare | pack | 2 | 2 | 2 |
| Harpy | mountain lairs | flock of 2 to 3 | 1 | 1 | 1 |
| Griffin | mountain lairs | solitary | 3 | 2 | 3 |
| Siren | sea lairs | 1 to 2 | 2 | 1 | 2 |
| Sea serpent | sea lairs; a rare spawn in a port is a serpent half the time | solitary | 3 (Witcher deals +1) | 2 | 4 |
| Red Rider | Wild Hunt (winter) | up to 4 | 1 | 1 | 1 (Witcher 2) |
| Eredin | Wild Hunt, last winter round | single | 3 | 3 | 4; the Hunt withdraws when he falls |

The wyvern is still in the code, but harpies replaced it. New beast rules only apply to games with
`opts.lairs` set, so older saves behave as before.

## Recent work (4 Dec 2026, newest first)
- **Pont Vanis to Baldhorn** is now a sea lane rather than a road across the bay. Neighbours are unchanged.
- **Rift tooltips:** the choices that fan out round a settlement now have hover tooltips. Expose a rift and each "Name it" guess explain what that rift does.
- **Crash fix for Matthew's live campaign:** "Cannot read properties of undefined (reading 'color')". A Wild Hunt rift opening (Naglfar over Aldersberg) and sea crossings with no raiders sent animation events with no faction attached. All faction colours in the animations now go through `fcolOr()`. Separately, his game started working again after a reload.
- **Monster rules:** harpy flocks; solitary griffin, hag and serpent; the serpent in ports (3 hits, the Witcher deals one more). No question mark over ruins.
- **Map polish:**
  - building squares no longer overlap across nearby settlements
  - each army stands by its own building or token
  - attackers walk over to their target and back
  - marches are slower on Watch speed
  - monsters have growls
- **Lairs:** monsters in the wilds and at sea that only the Witcher hunts.
- **Camera and HUD extras:**
  - pan to a new settlement while zoomed in
  - arrow keys pan the camera
  - a turn banner shows whose turn it is
  - gold +VP pop-ups with a jingle
  - world-map place names on hover
- **Sound:** music, sound and voice sliders; unit voices (synthesised babble for now).
- **Look of the HUD and figures:** faction sigils on tucked faction tiles; figures sharing a settlement face each other.
- **3D sprites from the Sprite Forge:** two zips (armies, then monsters, Hunt and boats) are integrated on `voxel-sprites`, loaded on demand. `?oldsprites` keeps the 2D set.

## Outstanding (waiting on Matthew)
1. **Approve the 3D sprites** before `voxel-sprites` merges into main. Previews are in `images/3d-sprites/`. Until then main uses stand-ins for the griffin, harpy, siren and serpent (`STAND_IN` in spriteset.js).
2. **Monster rebalance notes:** he asked for the list above so he could adjust it row by row.
3. **Should fleders be loners**, like hags and griffins? Asked, no answer yet.
4. **The Witcher against a sea serpent:** he deals one hit more (so 2 hits instead of 3). This was my reading of "3 hits from regular units (not Witcher)", so confirm it with him.
5. **Rethink exposing rifts.** He said "not sure that's how it should work but we'll come to that in a minute", then asked what happens to unexposed rifts. The answer: about 3 of the 5 rifts each winter never open and vanish in spring, so only the 3 seen in late autumn really threaten anyone. Expect a redesign request. Options worth offering:
   - scouting a rift instead of guessing blind
   - the Witcher alone being able to read them
   - unopened rifts carrying over or growing stronger
6. **Pont Vanis lane:** check it reads well on the game map. It shows as a dashed lane on the world map's regions view.
7. **Voice recordings:** he'll record or source them later; `docs/voices.md` holds the script and the file names.

## Ideas and improvements on the list
- Buying items from the Witcher, as a new deal.
- Story victories and sides for the campaign (`docs/campaign-story.md`).
- Faction abilities that are still pure Root, to be given a Witcher flavour.
- A card art pass.
- Real sprites for the lair monsters once the 3D set is approved.
- Expose rifts and the Wild Hunt as a whole may want rethinking (see above).
- Phone layout pass; the laptop comes first.

## Gotchas
- `applyTheme()` mutates shared tables. In Node it must run before `game.js` is imported.
- monsters.js, deals.js, hunt.js and engine.js import each other, so don't use imported bindings at module top level.
- Some fx events carry no faction (Hunt rifts, frost, sea crossings). Always go through `fcolOr()` or `fcol()` for colours.
- After changing `world/regions.js` or `world/world-data.js`, run `node tools/campaign-map.mjs` to rebuild `campaign/map-data.js`.
- **Changing the rules changes the game:**
  - new rules must be gated on an option set for new games (as `opts.lairs` is), so old saves and replays still play the same
  - anything random in a turn must use `s.rng`
  - cosmetic randomness must use its own stream
- style.css has layers of HUD rules, and the later `#hud`-prefixed blocks win.
- Merging main into `voxel-sprites` has conflicted in `js/main.js` fx cases before. Keep both sides: the branch's `dieFx` plus main's fixes.
