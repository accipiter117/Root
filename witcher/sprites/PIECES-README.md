# Woodland pieces from the Sprite Forge 3D

Faction buildings, forts, tokens, flags, neutral markers and the build and destroy effects for the Witcher campaign, all in the same rendered look as the units: smooth shading, darker creases, edges in each colour's own shade, shadows cast on the ground, light from the top left. Made in the Sprite Forge 3D (accipiter117/Atlas, `forge/voxel`). Original art, MIT.

Buildings and tokens are coloured for what they are (stone, timber, thatch, slate), not in faction colours. Ownership is shown by a separate faction flag pinned to each piece.

| Module | Ids |
| --- | --- |
| voxel-flags.js | `flag-nilfgaard`, `flag-redania`, `flag-scoiatael`, `flag-guilds`, `flag-church`, `flag-mahakam`, `flag-skellige`, each with a `-left` twin |
| voxel-buildings.js | `nil-lumber-camp`, `nil-forge`, `nil-barracks`, `nil-palace`, `red-outpost`, `sco-camp-village`, `sco-camp-town`, `sco-camp-city`, `gld-house-village`, `gld-house-town`, `gld-house-city`, `chu-temple`, `mah-forge`, `mah-hall`, `ske-longhall`, `fort-nilfgaard`, `fort-redania`, `fort-scoiatael`, `fort-guilds`, `fort-church`, `fort-mahakam`, `fort-skellige`, each with a `-snow` twin |
| voxel-tokens.js | `nil-timber`, `sco-insurgency`, `ske-raiders`, `ske-fire`, `mah-shaft`, each with a `-snow` twin |
| voxel-markers.js | `ruin-farm`, `ruin-tower`, `ruin-castle`, `ruin-cave`, `ruin-mine`, `ruin-shrine` and `bounty`, each with a `-snow` twin; `rift` and `frost` (no snow twin) |
| voxel-buildfx.js | `fx-build-s`, `fx-build-m`, `fx-build-l`, `fx-destroy-s`, `fx-destroy-m`, `fx-destroy-l`, each with a `-snow` twin |

That is 96 pieces: 14 flags, 44 buildings and forts, 10 tokens, 16 markers and 12 effects. Together the five modules are about 240 KB.

## The same API as the unit modules

`unitIds()`, `hasSprite(id)`, `unitInfo(id)`, `animLen(id, anim)`, `idleHref(id, step)`, `animHref(id, anim, i)`, `framePixels(id, anim, i)`, `dims(id)`, `buildSprites()` and `ready` (the module already waits for it at load).

- **Art is drawn at double detail.** `dims(id).px` is 4: each art pixel is 4 map units, so draw every art pixel at `px` map units and the pieces land at the sizes in the brief. A normal building covers about 40 x 40 art pixels (20 x 20 at the map's 8 units a pixel), the Imperial Palace about 1.5 times that, tokens about 28 x 28.
- **One view.** Every piece is seen from the south east ("facing right", like the units). Buildings, tokens and markers mirror freely for facing left. Flags have a true left (`-left`) so their emblem always reads the right way round.
- **Standing on its foot.** Every piece stands on its foot (bottom middle). `dims(id)` gives the frame in screen pixels (`w`, `h`) and the body box in art pixels (`ox`, `oy`, `bodyW`, `bodyH`); the foot is at `ox + bodyW / 2`, `oy + bodyH`.
- **Names.** `unitInfo(id).name` is a short fallback name ("Nilfgaardian forge", "Bounty notice"); the tooltip text can come from the game's own descriptions.

## Spots (unitInfo(id).map)

All spots are `[x, y]` in the piece's own art pixels, measured from its foot, with y negative going up.

- `flag`: where to pin the flag. Every building, fort and token has one; markers and effects have none. Pin the flag's own foot (the foot of its pole) here.
- `smoke`, `glow`: chimneys, hearths, braziers and lanterns (a list of spots where a piece has several), for any extra effect the game wants to add. The smoke and glow are already drawn in the idle loop.
- `water: true` on `ske-raiders`: a water piece for sea tiles, like the longship. Its `-snow` twin has ice floes drifting round the galleys.
- Flags carry `pin: [0, 0]` (the foot of the pole) and `blows: 'right'` or `'left'`.

## Animations

- **idle** on every piece except the effects: a loop of 8 frames (12 for the insurgency brawl, 16 for the timber token, where a tree is felled now and then). Smoke, flames, glows, a turning winch, a swinging sign, a bobbing boat, a falling tree, a swirling rift, a turning snowflake, parchments stirring.
- Flags wave in an 8-frame loop.
- **build** on `fx-build-*`: 12 frames, played once. Scaffolding rises round an empty plot, then drops away. `unitInfo(id).map.reveal` is 7: draw the piece under the effect from frame 7, when the scaffolding starts to fall.
- **destroy** on `fx-destroy-*`: 10 frames, played once, holding the last frame (a heap of rubble). `unitInfo(id).map.hide` is 2: stop drawing the piece from frame 2, once the dust cloud covers it.
- Effect sizes: `-s` for tokens, `-m` for buildings and forts, `-l` for the Imperial Palace.

## Snow

Every building, fort, token, ruin and the bounty board has a `-snow` twin with snow lying on every top (roofs, log piles, walls, scaffolding). Swap to the twin in winter. The rift, the White Frost and the flags have no snow twin.

## Also in the zip

- `preview.png`: every piece at art size with its flag pinned; `preview-half.png` is the same at half size, close to how the map shows them.
- `woodland-pieces.gif`: the idle loops, flags waving, and the build and destroy effects.
- `forge-projects/*.json`: each group's Sprite Forge 3D models, parts and templates, so the pieces can be reopened and edited. They also live in accipiter117/Atlas, where the workshop opens them.
