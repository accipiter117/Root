# Brief: faction buildings, tokens, flags and map markers for Woodland (Witcher campaign)

Please build these in the Sprite Forge 3D, in the same rendered look as the latest unit set:
smooth shading, darker creases, edges in each colour's own shade, and shadows cast on the ground.
Light always comes from the top left. Everything must be original art: nothing copied from the
Witcher games or any other game.

Send them back as a ZIP like the unit packs: one JS module per group, plus its Forge project and a
preview sheet.

## The idea in one paragraph
These are the pieces that come and go during play: the buildings each faction builds, the tokens
that show what a faction is doing in a settlement, and a few neutral markers. They should look like
part of the world, coloured for what they are and not in faction colours, so they sit naturally
beside the scenery. What shows who owns a piece is a **small waving flag carrying the faction's
sigil emblem**, pinned to the top of the building or token. Zoomed out, only the flag shows. The
game's tooltip names the exact building when a player hovers over it.

## Size
- The game's map is drawn at 8 map units per art pixel. A building space is a square of about 170 map units, so **a building's footprint should be about 20 x 20 art pixels**, and it can stand up to about 30 art pixels tall.
- **Pieces should be only a little larger than the scenery building of the same kind.** A village house in the scenery is about 8 to 10 art pixels wide. A faction building should read as a slightly important version of that kind of building, not as a giant.
- The Imperial Palace can be about 1.5 times a normal building.
- Tokens are smaller than buildings: a footprint of about 14 x 14 art pixels.
- As with the units, give each piece its frame and body box through `dims(id)`, and stand every piece on its foot (bottom middle).

## Flags (build these first)
- **One standalone animated flag per faction:** Nilfgaard, Redania, Scoia'tael, Novigrad Guilds, Church of the Eternal Fire, Mahakam, Skellige. That's seven; the Witcher has no buildings.
- **Look:** a pennant or banner on a short pole. The cloth is about 6 x 8 art pixels and the pole about 10.
- **Emblem:** a simple version of the emblem on each faction's sigil shield, in two clear colours so it still reads where faction colours are close (Nilfgaard and Mahakam are both dark grey; Redania and the Church are both red):

| Faction | Colours | Emblem (keep it simple) |
|---|---|---|
| Nilfgaard | black, gold | sun |
| Redania | red, white | eagle |
| Scoia'tael | green, brown | squirrel tail |
| Novigrad Guilds | purple, gold | merchant's balance |
| Church of the Eternal Fire | orange, white | flame |
| Mahakam | slate grey, bronze | hammer and anvil |
| Skellige | blue, white | longship |

- **Animations:** a slow idle loop of the flag waving in the wind (about 8 frames). Give it a facing left and a facing right, or say if mirroring is fine.
- Mark where the flag is pinned in each building's and token's `unitInfo(id).map` as a `flag: [x, y]` spot, so the game can attach and resize the flag separately.
- No snow version is needed for the flags.

## Buildings
Every building needs: an idle loop (subtle life such as smoke, a glow or a turning wheel), a **snow version** of everything (ids ending `-snow`), and a flag spot.

| Id | Faction | What it is | How it should look |
|---|---|---|---|
| `nil-lumber-camp` | Nilfgaard | Lumber camp | Sawpit, log piles, a crane, workers' hut |
| `nil-forge` | Nilfgaard | Forge (workshop) | Stone smithy, chimney smoke, glowing hearth, anvil out front |
| `nil-barracks` | Nilfgaard | Barracks | Long timber barracks with palisade, weapon racks, a training post |
| `nil-palace` | Nilfgaard | Imperial Palace (one only) | Grand, severe imperial palace in black stone and gold trim, towers, a courtyard |
| `red-outpost` | Redania | Watchtower outpost | Tall timber and stone watchtower with a brazier on top |
| `sco-camp-village` | Scoia'tael | Camp in a village region | Hidden forest camp: lean-tos under trees, a campfire |
| `sco-camp-town` | Scoia'tael | Camp in a town region | Hideout in an old barn or cellar, lookout in a tree |
| `sco-camp-city` | Scoia'tael | Camp in a city region | Ruined elven arch used as a hideout, bows and quivers |
| `gld-house-village` | Guilds | Trading house in a village | Riverside trading post, jetty, barrels |
| `gld-house-town` | Guilds | Trading house in a town | Half-timbered merchant's house, hanging sign, carts |
| `gld-house-city` | Guilds | Trading house in a city | Grand stone counting-house, crane hoist, warehouse doors |
| `chu-temple` | Church | Temple of the Eternal Fire | Stone temple with a great brazier burning on the roof or steps |
| `mah-forge` | Mahakam | Dwarven forge | Squat stone forge built into a rock face, bellows and glow |
| `mah-hall` | Mahakam | Trading hall | Sturdy dwarven hall with carved stone door, crates and ingots |
| `ske-longhall` | Skellige | Longhall | Viking-style longhall, carved prow beams, shields on the walls |

**Forts, one design per faction** (bought from the Treasury; defenders there deal an extra hit):

| Id | Faction's name for it | How it should look |
|---|---|---|
| `fort-nilfgaard` | Stronghold | Square stone keep, disciplined and severe |
| `fort-redania` | Bastion | Earth rampart with a timber gatehouse |
| `fort-scoiatael` | Hideout | Hidden treetop platform and barricade |
| `fort-guilds` | Strongroom | Walled warehouse, iron-bound gate |
| `fort-church` | Chapterhouse | Fortified chapel with a bell tower |
| `fort-mahakam` | Bulwark | Thick stone wall built into the rock |
| `fort-skellige` | Hillfort | Ringfort of stone and turf on a mound |

## Tokens
Tokens show activity rather than a building. Each has an idle loop, a snow version (except where
noted) and a flag spot.

| Id | Faction | What it means | How it should look |
|---|---|---|---|
| `nil-timber` | Nilfgaard | Timber stockpiled for building | A stack of logs, and behind it now and then a tree is felled and falls (in the idle loop) |
| `sco-insurgency` | Scoia'tael | The region is in revolt | An elf beating up a human soldier (a short brawl loop) |
| `ske-raiders` | Skellige | Coastal blockade (coastal regions only) | Two or three small raider galleys circling on the water; a water piece like the longship (`water: true`). Snow version optional |
| `ske-fire` | Skellige | Raiding fire that spreads and burns buildings | A burning building: flames and smoke rising |
| `mah-shaft` | Mahakam | Tunnel to the Deep Halls | Mine head: timber frame, winch, cart rails, a lantern glow |

## Neutral markers (no flag)
| Id | What it is | How it should look |
|---|---|---|
| `ruin-farm` | Ruin | Wrecked farmhouse, burnt roof beams |
| `ruin-tower` | Ruin | Broken watchtower |
| `ruin-castle` | Ruin | Ruined castle walls |
| `ruin-cave` | Ruin | Cave mouth in rock |
| `ruin-mine` | Ruin | Collapsed mine entrance |
| `ruin-shrine` | Ruin | Overgrown elven shrine |
| `rift` | Wild Hunt rift (the region's fate is hidden until it opens) | A glowing portal in blue and white, swirling, with snow blowing out of it. Make it unmistakable. No snow variant |
| `frost` | White Frost (the region is frozen until spring) | A crystal snowflake that spins in place, catching the light. No snow variant |
| `bounty` | Bounty notice (a price on a building) | A small wooden notice board with a lantern, and several parchments nailed to it that stir in the wind |

- Ruins are where monsters hide and the Witcher explores. The game will pick a ruin look at random per ruin, so they need to feel varied. Each needs a snow version.

## Building and destroying (shared animations)
- **Build:** scaffolding rises around an empty plot, then drops away to reveal the building, about 10 to 12 frames. Please make it in three sizes (token, building, palace) so it fits any piece.
- **Destroy:** the building collapses in dust and smoke and is left as rubble, about 10 frames, holding the last frame. Same three sizes.
- Build ids `fx-build-s`, `fx-build-m`, `fx-build-l` and destroy ids `fx-destroy-s`, `fx-destroy-m`, `fx-destroy-l`, each with a snow version.

## Modules
| Module | Contents |
|---|---|
| `voxel-flags.js` | the seven flags |
| `voxel-buildings.js` | every building and fort, with snow versions |
| `voxel-tokens.js` | the tokens, with snow versions |
| `voxel-markers.js` | ruins, rift, frost and bounty board |
| `voxel-buildfx.js` | build and destroy animations |

Use the same API as the unit modules: `unitIds()`, `hasSprite(id)`, `unitInfo(id)` (with `map.flag`, plus any `smoke`, `glow` or `water` spots), `animLen(id, anim)`, `idleHref(id, step)`, `animHref(id, anim, i)`, `framePixels(id, anim, i)`, `dims(id)` and `ready`. Pieces don't need to face eight ways: one view (south-east, like "facing right" on the units) is enough, plus mirroring.

## Count
- 7 flags
- 15 buildings and 7 forts, each with a snow version: 44
- 5 tokens with snow versions: 9 or 10
- 6 ruins with snow versions: 12
- rift, frost and bounty board, the board with a snow version: 4
- 6 build and destroy animations with snow versions: 12

That's about 88 pieces in all.

## Checklist before sending
- [ ] Everything stands on its foot, lit from the top left, in the same rendered look as the units.
- [ ] Every building and token has a `flag` spot marked; flags are separate sprites.
- [ ] Snow versions as listed.
- [ ] Buildings and tokens are coloured for what they are, not in faction colours.
- [ ] A preview sheet showing every piece at game size, with its flag on.
