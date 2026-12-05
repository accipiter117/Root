# World map mountains and hills from the Sprite Forge 3D

A drop-in for `world/sprites/mountains.js`: the same 111 ids (`dragon-0-bare` to `skellige-3-snow`, `gorgon-bare`, `gorgon-cap`, `gorgon-snow`, `hill-0-spring` to `hill-2-winter`), each sprite the same pixel size as the one it replaces, standing on its foot. Original art, MIT, made in accipiter117/Atlas (`forge/voxel`).

- `framePixels(id, 'walk', 0)` is the still picture, as the world map reads it today. `idle` has the same single frame.
- `hasSprite`, `dims`, `unitInfo` (an empty `map`), `unitIds`, `animLen`, `idleHref`, `animHref` and `ready` work as before. The module waits for its images at load, so everything works straight after `import`.
- Ranges keep their character: the Dragon Mountains high and jagged, the Blue Mountains cold blue grey, the Kestrel Mountains narrow and steep, Mahakam broad and rounded, Amell rugged brown, Tir Tochair sunlit ochre, the Fiery Mountains volcanic with lava running down, Skellige dark and mossy, Mount Gorgon one big lone peak.
- Snow states: `bare`, `cap` (snow on the top third) and `snow` (snow over the upper slopes). Hills come in spring, summer, autumn and winter (snow).
- 142 KB, against 349 KB for the hand-made pack.
