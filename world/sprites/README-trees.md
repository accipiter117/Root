# World map trees from the Sprite Forge 3D

A drop-in for `world/sprites/trees.js`: the same 30 ids, each sprite the same pixel size as the one it replaces, standing on its foot. Original art, MIT, made in accipiter117/Atlas (`forge/voxel`).

| Tree | Ids |
| --- | --- |
| Broadleaf, two shapes | `broad-0-…`, `broad-1-…`: `spring`, `summer`, `autumn`, `autumn-rust`, `autumn-late`, `winter` |
| Ancient tree | `old-spring`, `old-summer`, `old-autumn`, `old-winter` |
| Birch | `birch-spring`, `birch-summer`, `birch-autumn`, `birch-winter` |
| Willow | `willow-spring`, `willow-summer`, `willow-autumn`, `willow-winter` |
| Pine, two shapes | `pine-0-green`, `pine-0-snow`, `pine-1-green`, `pine-1-snow` |
| Dead tree | `dead-green`, `dead-snow` |

- Spring has a little blossom, summer a touch of gold, autumn three shades (gold, rust, late and sparse), winter bare limbs with snow along them. Pines and the dead tree have a snowy version.
- `framePixels(id, 'walk', 0)` is the still picture. `idle` is the sway: frame 0 at rest, frame 1 leaning one way, frames 2 and 3 leaning the other. That fits both maps as they are today: the world map leans with frames 1 and 2, the game map with 1 and 3.
- Each tree has a small ground shadow under it rather than a long cast shadow, so forests stay light.
- 36 KB, against 63 KB for the old pack.
