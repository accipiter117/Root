# World map buildings and farms from the Sprite Forge 3D

## buildings.js

A drop-in for `world/sprites/buildings.js`: the same 58 ids (29 buildings, each with a `-snow` twin), each sprite fitted to the size of the one it replaces, standing on its foot. Original art, MIT, made in accipiter117/Atlas (`forge/voxel`).

- `capital`, `capital-red`, `capital-north`, `city`, `city-red`, `palace`, `manor`, `fort`, `mage-tower`, `temple`, `villa`, `witcher-keep`, `ruins`, `elven-ruins`, `elven-spires`, `great-tree`, `dwarf-gate`, `prison`, `sk-castle`, `longhouse`, `house`, `house-slate`, `townhouse`, `townhouse-blue`, `cottage`, `hut`, `windmill`, `well`, `hay`.
- `unitInfo(id).map` keeps the live spots the maps already use, measured the same way as the old pack (from `dims(id)`'s `ox`, `oy`): `flag` where a banner flies (castles, cities, the palace, the manor, the fort, the Skellige castle: there is a bare pole there for it), `smoke` (chimneys), `mill` (the windmill's hub: the sprite has no sails, the map turns its own), `forge` (the dwarven gate's glow) and `magic` (the mage tower).
- Buildings are turned a little so their sides show; light comes from the top left as on the mountains and trees.
- `framePixels(id, 'walk', 0)` is the still picture; `idle` has the same single frame (smoke, banners and sails are animated by the maps).
- 65 KB, against 204 KB for the old pack.

## farms.js (new)

For the game map's farms (`witcher/terrain.js`, `drawFarms`), which today are painted as plain striped rectangles.

- `farm-<crop>-<size>-<season>`: crop `wheat`, `greens` or `plough` (the game's crop 0, 1 and 2); size `s` (about 22 x 18 device pixels, for farms up to 12 art pixels wide) or `l` (about 32 x 24, for wider ones); season `spring`, `summer`, `autumn` or `winter` (under snow). 24 fields, fenced on three sides; some have a scarecrow.
- `farmstead` and `farmstead-snow`: a farmhouse, a barn, a haystack and a tree behind a fence, about 40 x 30, for the farmland on the world map or beside the fields.
- 29 KB.
