# Witcher war sprites (from the Sprite Forge)

Updated build (replaces the earlier zip): every soldier has the tapered build (widest at the
shoulders, a narrow waist, no flare at the hips) and thin stick legs with a gap between them;
the witchers' second sword stands straight up behind the back shoulder with a straight
crossguard; Mira has a white braid. Unit ids, sizes and functions are unchanged, so the new
files drop in over the old ones.

Four armies, three soldiers each, in the same sprites.js format as the Woodland sprites
(cat, bird, raccoon, woodlander). Every soldier has idle (16 frames), walk (4), attack (8)
and hurt (4).

## What is in each folder

- sprites.js: drop-in module, the same functions as Woodland's: unitIds(), hasSprite(id),
  idleHref(id, step), walkHref(id, i), attackHref(id, i), hurtHref(id, i), animLen(id, anim),
  plus IDLE_MS, WALK_MS, ATTACK_MS, HURT_MS and the *_LEN frame counts.
- <faction>.json: the Sprite Forge project. Open it in the Forge (Open) to change parts,
  colours or poses, then export again.
- sheet.png: every frame of every soldier, for checking by eye (not used by the game).

## Armies and unit ids

- redania (red, silver trim): infantry, crossbowman, knight
- nilfgaard (black, gold trim): heavy, archer, officer
- scoiatael (green, yellow trim): archer, skirmisher, swordfighter
- witchers (black and brown): veteran (Aldric), young (Mira, white braid), elder (Hollis);
  each has a sword in hand and a second standing straight up behind the back shoulder, and
  yellow cat eyes

## Size: check this first

These soldiers are 24 x 32 art pixels (Woodland's animals are 20 x 24), drawn at the same
8 map units per art pixel, so they stand a little taller. Each frame is 52 x 44 art pixels
with the body offset 6 in and 12 down (OX, OY in sprites.js), the same margins idea as
Woodland. If the game reads SPRITE_W, SPRITE_H, OX and OY from the module they will place
correctly; if it assumes Woodland's numbers anywhere, those need changing.

Every army is its own module, so if the game loads one sprites.js, merge them or load one per
faction (unit ids repeat across armies: archer is in both Nilfgaard and Scoia'tael).

## Licence and credits

Original art by the owner of Atlas, MIT, drawn for the Sprite Forge (accipiter117/Atlas).
Faction colours for a Witcher fan setting; all designs, including the three witchers, are
original, not likenesses of characters from the books or games. See units.txt.

## Northern Realms campaign factions (Dec 2026)

Five more modules from the Sprite Forge, same house style and sizes: `guilds.js` (sellsword,
marksman, halberdier, barge), `church.js` (zealot, knight, hunter, priest), `mahakam.js` (axeman,
arbalest, sapper; dwarf build), `skellige.js` (raider, shieldmaiden, berserker, jarl-sea,
jarl-berserk, jarl-plunder, longship) and `hunt.js` (rider, navigator, brute, hound, king, steed,
each with a death animation). Larger units report their size through `dims(id)`. Each has its
Forge project (`<faction>.json`) and a `<faction>-sheet.png`; `new-factions-preview.png` shows them
all. The world map's Regions view stands them at their starting regions.
