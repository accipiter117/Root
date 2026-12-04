# Sprite Forge 3D sprites for the Witcher campaign

Nine modules, one per army, made in the Sprite Forge 3D (accipiter117/Atlas, `forge/voxel`). Original art, MIT.

| Module | Unit ids |
| --- | --- |
| voxel-redania.js | infantry, crossbowman, knight |
| voxel-nilfgaard.js | heavy, archer, officer |
| voxel-scoiatael.js | archer, skirmisher, swordfighter |
| voxel-witchers.js | veteran, young, elder |
| voxel-guilds.js | sellsword, marksman, halberdier |
| voxel-church.js | zealot, knight, hunter, priest |
| voxel-mahakam.js | axeman, arbalest, sapper |
| voxel-skellige.js | raider, shieldmaiden, berserker, jarl-sea, jarl-berserk, jarl-plunder |
| voxel-hunt.js | rider, navigator, brute, king |

## The same API as the old sprite modules

`unitIds()`, `hasSprite(id)`, `unitInfo(id)`, `animLen(id, anim)`, `idleHref(id, step)`, `walkHref`, `attackHref`, `hurtHref`, `deathHref`, `animHref(id, anim, i)`, `buildSprites()`, `framePixels(id, anim, i)`, `dims(id)`, and the constants `OX`, `OY`, `PX` (8), `SPRITE_W`, `SPRITE_H`, `IDLE_MS`, `WALK_MS`, `ATTACK_MS`, `HURT_MS`, `DEATH_MS` and the matching `_LEN`s.

- "Facing right" is the south-east view of the 3D model. Mirror it for facing left, as before.
- `dims(id)` gives the frame in screen pixels (`w`, `h`) and the body box inside it in art pixels (`ox`, `oy`, `bodyW`, `bodyH`). Soldiers have a 24 x 32 body as before; dwarves are 28 x 24, jarls 27 x 35, the Hunt brute 29 x 36 and the King 26 x 36. Line the body box up where the old sprite's body went and the feet land in the same place.
- Frames are bigger than the old 52 x 44 (about 60 x 57 art pixels) so swings, bows and falls have room. Always size from `dims(id)`, never a fixed number.
- Idle and walk loop; attack, hurt and death hold their last frame (the corpse stays down).

## New

- `ready`: a promise that resolves when the sheets have loaded. The module already waits for it at load (top-level await), so hrefs work straight after `import`.
- `dirHref(id, anim, dir, i)`: any of the 8 facings, 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE. Frames are cut on first use and cached.
- `directionFor(dx, dy, flat)`: the facing for a move or the line to a target in screen pixels. Pass `flat = true` on a map that isn't 2:1 isometric.
- `framePixels(id, anim, i, dir)` takes an optional facing too.
- `DIRECTIONS` is 8.

## Size

About 1.7 MB in all (Skellige is the biggest at 325 KB). Load a module only when its army is in the game, with `import()`, rather than all nine up front.
