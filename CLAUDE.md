# Woodland (digital Root): notes for Claude

Matthew's fast browser version of the Root base game (Autumn map, 4 base factions, solo vs AI bots). Repo: accipiter117/Root, live on GitHub Pages at https://accipiter117.github.io/Root/. The next big goal is a Witcher adaptation (see below).

## Constraints
- Vanilla JS ES modules, no build step, no npm dependencies. It must run straight from GitHub Pages.
- Matthew builds from his phone and a locked-down work laptop, so stick to browser-only tooling.
- Laptop browser first, touch-safe; the layout should still work on a phone.
- Write in plain natural language with no em dashes (in UI text, README and commit messages too).

## Architecture
- `js/data.js`: map (clearings, paths, forests), deck list, card info, faction tables.
- `js/engine.js`: rules core. Every decision goes through `ask(s, faction, prompt)`. Human prompts are answered by the UI through `ctl.askHuman`, and bot prompts by `ctl.ai[faction].answer`. Turn actions are lists of concrete actions with a `path` of steps; `chooseAction` walks humans through the path and hands bots the whole list (`ctl.ai[f].pickAction`).
- `js/marquise.js`, `eyrie.js`, `alliance.js`, `vagabond.js`: `setup`, `turn`, and an `ai` object per faction.
- `js/aiutil.js`: shared bot heuristics (battle value, move scoring, card value, default prompt answers).
- `js/game.js`: setup order, the turn loop, and snapshot/restore.
- `js/main.js`: UI, AI speed, Restart turn, autosave to localStorage, and the animations. Layout: the map fills most of the screen; a 340px side panel holds the three-phase bar (Birdsong, Daylight, Evening, with a hint for your faction), a two-line event ticker, the compact prompt, your own faction board, and your hand as one row per card. Opponents are chips in the top bar; clicking one opens a popover with their details.
- Card shows: the engine calls `note(s, e)` (sync) for draws and plays (craft, ambush, counter, dominance, decree). main.js queues them and plays them before the next fx, step or human prompt: face-up cards fly in, flip and hold in the middle with a caption (click to skip), then fly to their destination. Opponents' draws stay secret (card backs fly from the deck to their chip). Skipped for bots on Instant. Clicking a hand card that isn't a current choice previews it full size. The big card template is `bigCardHTML()`: a suit-coloured frame with stepped pixel corners, serif title with suit emblem, an 8-bit scene per suit from `js/cardart.js` (sky, hills in the suit colour, meadow, trees and the suit's home) behind a medallion with the card's icon, craft-cost pips and a VP shield, a Stone/Paper/Ambush/Dominance ribbon, the effect on parchment with an italic note, and a footer saying what suit it spends as. A one-time shine sweeps across when it lands. Open the game with `?cards` to see every card in a gallery.
- Card types in the hand: Stone (persistent effects that stay in play once crafted), Paper (items and favors: take effect once, card discarded), Ambush, Dominance. Text comes from `cardInfo()` in main.js. 
- `js/sprites.js`: pixel warrior sprites at the same pixel size as the Atlas trees (1 art pixel = 8 map units). Each faction (and the Vagabond, a raccoon) is a set of layers of pixel rows (shadow, backpack, tail, legs, body, shield, weapon) painted into a character grid, then shaded automatically (lit from the top left). Animations: idle (16 frames at 150 ms: tail swish, breaths, weapon shift, ear twitch, blink), walk (4 frames with arm swing), attack (8 frames: an overhead sword arc with a swoosh for cats and the raccoon, a spear jab with speed lines for birds and woodlanders, sparks on the hit) and hurt (white flash and flinch). Attacks draw the weapon procedurally at an angle. Frames sit on a canvas bigger than the 20 x 24 body (`OX`, `OY` margins) so swings aren't clipped; main.js lines the body up where it always stood. A requestAnimationFrame loop in main.js picks each figure's frame; `act(cid, f, 'attack'|'hurt')` makes a clearing's figures of one faction play an attack or hurt (used by battle, ambush and hit fx). Map stacks show up to 6 figures plus a count badge. `preview/sprites.html` shows every animation.
- Battle dice follow Grognards: tumble, staggered landing with a settle, then each die slides to the side that keeps it. `audio/dice-roll-*.mp3` are Matthew's own dice recordings, shared with Grognards.
- `js/icons.js`: vector icon symbols (suits, buildings, tokens, meeple, items). Use `useIcon()` on the map and `ic()` in HTML; no emoji.
- `js/trees.js`: the pixel-art map floor (1 art pixel = 8 map units). Clearings are organic glades (wobbly outline, meadow ring with suit-coloured flowers, a trodden dirt yard in the middle where pieces stand, bushes on the rim) with dwellings round the rim placed away from paths and the river: fox cottages, rabbit burrows and mouse mushroom houses, all with smoking chimneys. Where the river runs through a glade there's a water mill with a turning wheel. Also winding dirt paths, a meandering river (top edge, 4, 9, 10, 6, 3, left edge), bridges, and trees ported from Atlas `src/render/art/terrainProps.js`. Animated on a 130 ms tick: tree gusts, flowing water with glints, chimney smoke and mill wheels. Drawn on a canvas kept under the SVG by `fitWoods()`; the SVG only adds each glade's hit area, highlight ring and suit sign.
- Map size: `MAP_W` x `MAP_H` (5800 x 4400, landscape) in data.js; the square board's positions are stretched to fit by `fitX`/`fitY`.
- `js/audio.js`: synthesised WebAudio sound effects (recipes adapted from Atlas), with a mute toggle, plus a synthesised ambience (birdsong chirps and occasional wind gusts) with its own toggle.
- Click to move: after tapping a clearing that holds your warriors, when only moves remain, that clearing is the origin and the next tap is the destination, then a count (the largest is the highlighted default, and a single warrior moves at once). A clearing tapped before choosing March carries into the first move (`ctx.preFrom`, `ctl.lastTap`).
- Undo: every human answer in a turn is recorded with a `top` flag (the first choice of an action). Undo restores the turn snapshot and replays the answers instantly up to the last action (`replaying`), which works because the RNG and bots are deterministic. Battle dice show "rolled 3, capped at 2" and "+1 extra" notes. Units walk the winding path between clearings (`pathBetween()` in trees.js). The end screen breaks each faction's points down by source (`s.vpSrc`, filled by `addVP` through `vpSource()`), with Play again (same factions, new seed).
- Score track (0 to 30, faction markers, your marker starred) sits on top of the map. A "Since your last turn" card (`s.mark` records the log position and VP when your turn ends) shows bot VP gains and highlights, with a Show all toggle. Keyboard: 1 to 9 pick options (badges on buttons), Enter ends the phase or takes the highlighted option, Escape goes back or closes, Space skips card shows.
- Turn helpers in the UI: at the top level of a human action choice, `chooseAction` adds hidden `__c<id>` options so tapping a glade filters to actions that touch it (`touches()`: path clearings, an action's `at` list, or its `cid`); a tap never auto-finishes an action. Prompts carry `focus` (clearings already chosen, ringed in gold) and non-choosable glades dim. Options that lead to a battle carry `battle` info; the prompt shows a preview per target (likely and maximum hits each way, defenceless and Commander extras, ambush risk). Hovering a glade shows a tooltip with ruler, warriors, buildings, slots and tokens.
- Camera: the canvas and SVG sit together in `#cam`, which main.js pans and zooms with a CSS transform. On bot turns `ctl.fx` calls `camTo()` to frame a move, battle, build or recruit (up to 1.9x, clamped to the map edge, holding still if it's already in view), and `camHome()` pulls back to the whole map at your turn and before any human prompt. Toggle with the camera button (saved as `woodland-cam`); off on Instant. `fitWoods()` uses layout sizes (`mapBox()`), not screen rects, because those include the zoom.
- Animation and sound hooks: the engine calls `await fx(s, event)` (events: move, vbmove, battle, ambush, hit, build, place, recruit, craft, turn). `ctl.fx` in main.js animates them; it skips bot turns on Instant speed. Headless runs leave `ctl.fx` unset.
- All state is one JSON-serialisable object `s`, with a seeded RNG (`s.rng`). Snapshots make Restart turn and save/resume work, so keep state serialisable: no functions or class instances in `s`.
- `GameOver` is thrown from `addVP` at 30 VP. `Restart` is thrown from a pending human prompt.

## Testing
- `node test/headless.mjs 100` runs bot-vs-bot games across faction combos and reports crashes and win rates. Run it after any rules change; it should show 0 errors.
- For UI checks, serve with `python3 -m http.server` and drive it with Playwright if available.

## Rules notes
- Outrage triggers when another player removes a sympathy token or moves warriors into a sympathetic clearing (Law 8.2.6). The Vagabond's pawn isn't a warrior, so his moves don't trigger it.
- The Alliance rules were checked against the Law of Root (Dec 2026): revolt places warriors equal to sympathetic clearings of the base's suit plus one officer; Train costs a card matching a base on the map; recruits come from Evening military operations, one per officer. A base on turn 2 is legal and common with this opening.
- Bot opponents now avoid feeding Outrage (knocking out lone sympathy early, marching into sympathetic clearings), and the Alliance bot trains at most once a turn, up to one officer more than its bases.

## Known gaps / simplifications
- Coalitions: at 10+ VP the Vagabond can spend a dominance card to join the player in last place (`p.coalition`); he stops scoring and wins with them (`setWinner`, `s.coWinner`). An Allied Vagabond does move allied warriors with him (asked per move), counts them as fighters in battle, and can take hits on them instead of items.
- A human Eyrie chooses the order of cards within each Decree column; bots resolve specific suits before birds.
- A human Vagabond chooses which items to refresh (when there are more exhausted than the refresh allows) and which item to exhaust when aiding; bots do both automatically.
- Bot balance (4 bots, 100 games, Dec 2026): Eyrie about 37%, Alliance 29%, Marquise 22%, Vagabond 12%; average final VP all within 21 to 23. Measure with a script like /tmp/bal.mjs before and after bot changes. The Eyrie bot dry-runs its whole Decree (`simulate()`) before committing a card and manages its warrior supply; all bots pile on a runaway leader and avoid feeding Outrage.
- Clearing numbers on the map are just ids + 1, not Root's printed priority numbers.
- On very wide or very tall screens the map letterboxes; it doesn't reflow to other aspect ratios.

## Witcher adaptation (planned)
Same engine, reskinned with a ruleset layer:
- Nilfgaard as the Marquise (occupying empire, forts and roads).
- Redania as the Eyrie (Radovid's royal edicts are the Decree; the Eternal Fire's witch hunts drive Turmoil).
- The Scoia'tael as the Woodland Alliance (sympathy, revolts, Outrage).
- Geralt as the Vagabond (quests become witcher contracts, items become potions, signs and silver swords).
- New mechanic: a shared Chaos track. Battles, removed buildings and revolts raise Chaos, which spawns monster tokens in ruined or war-torn clearings across the map. Monsters harm whoever is there, and Geralt clears them cheaply, so factions pay him or lose troops.
- Aim to make factions, card text, names and art swappable through data, so both rulesets (base Root and Witcher) can be picked from the setup screen.
