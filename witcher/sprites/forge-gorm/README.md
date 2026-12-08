# Gorm, a hulking witcher

A new witcher in the same rendered voxel style as Aldric, Mira and Hollis, on a hunchbacked gorilla's build: a barrel chest, a great hump over the shoulders, a small bald head sunk low and forward between them, pale skin, scars and yellow cat's eyes, enormous arms, thick legs, and a longsword in each fist. Original design.

## Two looks, each on foot and mounted
- **Witcher**: the school's dark leather jacket with studded pauldrons, short sleeves over bare arms with studded bracers, and two heavy equipment belts crossed over the chest and back, hung with pouches, potion vials and throwing knives.
- **Monk**: a hooded brown habit, the hood drawn over his head with the yellow eyes showing from its shadow, the cowl over the hump, a knotted rope belt, wide sleeves to the elbow.

## Files
- `files/sprites/voxel-witcher-gorm.js`: a game module at the Woodland units' size (about 400 KB), same API as the army sets.

| Id | Body (art px) |
|---|---|
| `witcher-brute` | 24 x 32 |
| `witcher-brute-mounted` | 32 x 40 |
| `witcher-brute-monk` | 24 x 32 |
| `witcher-brute-monk-mounted` | 32 x 40 |

- Animations for all four: idle 8, walk 8, attack 8, hurt 4, death 10, in all 8 facings. On foot, his death flings both arms out so the blades lie on the ground.
- `forge-projects/`: the Forge project for each. `gorm-preview.png`: all four through every animation and facing, with Aldric for scale. `gif/`: one GIF each.

The ids can be added to the witchers' module (`voxel-witchers.js`) if you'd rather keep him with the others.
