# Sprite Forge 3D sprites for the Witcher campaign

Rebuilt in the rendered look: smooth shading, darker creases, edges in each colour's own shade, shadows cast on the ground, and cloaks, plumes and tails that swing as units move. The witchers, Redania's knight, Nilfgaard's officer and the Scoia'tael swordfighter now ride horses; their body boxes are about 32 x 38 to 42, so size them from `dims(id)` like everything else.

Nine modules, one per army, made in the Sprite Forge 3D (accipiter117/Atlas, `forge/voxel`). Original art, MIT.

| Module | Unit ids |
| --- | --- |
| voxel-redania.js | infantry, crossbowman, knight |
| voxel-nilfgaard.js | heavy, archer, officer |
| voxel-scoiatael.js | archer, skirmisher, swordfighter |
| voxel-witchers.js | veteran, young, elder |
| voxel-guilds.js | sellsword, marksman, halberdier, barge |
| voxel-church.js | zealot, knight, hunter, priest |
| voxel-mahakam.js | axeman, arbalest, sapper |
| voxel-skellige.js | raider, shieldmaiden, berserker, jarl-sea, jarl-berserk, jarl-plunder, longship |
| voxel-hunt.js | rider, navigator, brute, king, hound, steed |
| voxel-monsters.js | nekker, ghoul, drowner, hag, fleder, and new: harpy, griffin, serpent, siren |

## The same API as the old sprite modules

`unitIds()`, `hasSprite(id)`, `unitInfo(id)`, `animLen(id, anim)`, `idleHref(id, step)`, `walkHref`, `attackHref`, `hurtHref`, `deathHref`, `animHref(id, anim, i)`, `buildSprites()`, `framePixels(id, anim, i)`, `dims(id)`, and the constants `OX`, `OY`, `PX` (8), `SPRITE_W`, `SPRITE_H`, `IDLE_MS`, `WALK_MS`, `ATTACK_MS`, `HURT_MS`, `DEATH_MS` and the matching `_LEN`s.

- "Facing right" is the south-east view of the 3D model. Mirror it for facing left, as before.
- `dims(id)` gives the frame in screen pixels (`w`, `h`) and the body box inside it in art pixels (`ox`, `oy`, `bodyW`, `bodyH`). Soldiers have a 24 x 32 body as before; dwarves are 28 x 24, jarls 27 x 35, the Hunt brute 29 x 36 and the King 26 x 36. Line the body box up where the old sprite's body went and the feet land in the same place.
- Frames are bigger than the old 52 x 44 (about 60 x 57 art pixels) so swings, bows and falls have room. Always size from `dims(id)`, never a fixed number.
- Idle and walk loop; attack, hurt and death hold their last frame (the corpse stays down).

## Creatures and boats

- `unitInfo(id).map` says `water: true` for the boats, the serpent and the siren (they sit on sea tiles, with foam and ripples drawn in), and `flying: true` for the harpy, fleder and griffin (they hover above their own shadow, so draw them at the tile like anyone else; the height is in the sprite).
- The serpent and the siren also have `riseHref(id, i)` (bursting up out of the waves, 8 frames) and `diveHref(id, i)` (going back under). Play rise when one appears and dive when it leaves. Everyone else returns null.
- Flyers and the griffin attack in a clawed dive (10 frames); the sea creatures' attack is 9.
- Their body boxes come from the creature itself (a hound is 22 x 18, the longship 46 x 26), so line them up with `dims(id)` the same way as the soldiers.

## New

- `ready`: a promise that resolves when the sheets have loaded. The module already waits for it at load (top-level await), so hrefs work straight after `import`.
- `dirHref(id, anim, dir, i)`: any of the 8 facings, 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE. Frames are cut on first use and cached.
- `directionFor(dx, dy, flat)`: the facing for a move or the line to a target in screen pixels. Pass `flat = true` on a map that isn't 2:1 isometric.
- `framePixels(id, anim, i, dir)` takes an optional facing too.
- `DIRECTIONS` is 8.

## Size

About 3.2 MB in all (Skellige is the biggest at 490 KB, the monsters 450 KB, the Hunt 400 KB). The monsters, the hound, the boats store five facings and flip the other three (`rows` and `mirror` in their sheets); the module handles that. Load a module only when its army is in the game, with `import()`, rather than all ten up front.

## Rulers and the bard (Dec 2026)
- `voxel-rulers.js`: twelve rulers (`ruler-nilfgaard`, `-redania`, `-temeria`, `-kaedwen`, `-aedirn`, `-kovir`, `-skellige`, `-elves`, `-dryads`, `-mahakam`, `-guilds`, `-church`), animations idle, walk, command, speak, hurt and kneel, eight facings, a `-snow` twin of each (idle only).
- `voxel-bards.js`: `bard-young` and `bard-old` (Jaskier), the same animations plus `dance`.
- Forge projects for all fourteen in `forge-court/`. Used through js/court.js.
