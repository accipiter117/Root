# World map extras from the Sprite Forge 3D

Four new modules for the things the maps still draw in code. Each piece stands on its foot, faces right (mirror it for facing left), and has `walk` frame 0 as its still picture and `idle` as its animation. Spots in `unitInfo(id).map` are measured like the buildings pack (from `dims(id)`'s `ox`, `oy`). Original art, MIT, made in accipiter117/Atlas (`forge/voxel`). Snow versions (`-snow`) for everything that stands on land.

## water.js (23 KB)
- `sedna-whirlpool`: about 56 x 40, foam spiralling round a dark eye (idle, 8 frames). For `whirlpool()` in `world/main.js`.
- `bridge-wood-h`, `bridge-wood-v`, `bridge-stone-h`, `bridge-stone-v`: plank and stone bridges, `h` spanning left to right, `v` running front to back.
- `jetty-h`, `jetty-v`: timber jetties on posts.
- `fishing-boat-white`, `fishing-boat-red`: small boats with one sail, rocking (idle, 4 frames). For `boat()` in `world/paint.js`. `map.water` is true.
- `water-mill`: a mill on the bank with its wheel turning (idle, 4 frames), chimney smoke at `map.smoke`.

## novigrad.js (30 KB)
- `novigrad-keep` (about 78 x 112, banner at `map.flag`), `novigrad-cathedral` (about 42 x 104), `novigrad-harbour` (about 90 x 36): the three landmarks `novigrad()` in `world/paint.js` draws by hand today.
- `novigrad-house-red`, `-blue`, `-slate`, `-brown`: narrow town houses, about 12 x 20, for the packed streets.
- `quay-straight`, `quay-corner`, `citywall-straight`, `citywall-corner`, `citywall-gatehouse`.

## landmarks.js (26 KB)
- `bald-mountain` (stone ring, a glow on its altar at `map.glow`), `hanged-tree`, `signpost`, `shrine`.
- Marsh: `reeds`, `bog-pool`, `stump`. Desert (no snow): `dune`, `dry-rock`, `dry-shrub`.
- Land use: `orchard-spring`, `-summer`, `-autumn`, `-winter`; `meadow-spring`, `meadow-summer`; `vines-spring`, `-summer`, `-autumn`, `-winter`; `paddock` (horses grazing).

## living.js (17 KB)
- `ship-cog`, `ship-carrack`, `ship-longship`: 36 x 30, the size `shipsDraw` already uses. The sail is a player-colour mask: pass the owner's sail colour as the last argument to any href (`idleHref(id, i, '#a3262b')`), as the unit modules do. `idle` is two frames of the sail filling and slackening. `map.water` is true.
- `crow`, `gull`: tiny birds flapping (idle, 2 frames).
- `dragon`: about 32 x 22, flapping (idle, 4 frames); `attack` is 4 frames of fire breath.
