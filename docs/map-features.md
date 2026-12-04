# Map features to build (Woodland: world map and campaign scenery)

These are every piece of scenery on the world map and campaign map, with all the variants the game
uses today. Sections 1 to 3 already exist as Sprite Forge pieces, so new versions can drop straight
in under the same ids. Section 4 lists things still drawn in code that could become pieces. Section
5 lists optional game pieces.

## How the game uses scenery pieces (keep this the same)
- **Ids:** one piece per id; the game asks for an id like `broad-0-autumn` or `city-snow`.
- **Still frame:** scenery is read as a still frame (`walk` frame 0). Trees also use a short idle sway with three poses (upright, lean left, lean right) for gusts of wind.
- **Footing:** every piece stands on its foot (the bottom middle), and the game sorts pieces by where their feet are, so taller pieces draw in front of what's behind them.
- **Live spots:** buildings can mark spots in their map data for banners, chimney smoke, mill sails and forge glow. The game animates those spots.
- **Seasons and snow are separate pieces, not tints.** Buildings have a plain and a `-snow` version. Trees have one piece per season. Mountains have bare, snow cap and full snow versions.
- **Lighting:** light comes from the top left, as on every other piece.
- **Scale:** the world map is 1440 x 1550 art pixels. A village house is about 8 to 10 art pixels wide and a capital about 40, so pieces must still read when that small.

## 1. Trees (30 pieces)
| Tree | Variants |
|---|---|
| Broadleaf, shape A (`broad-0`) | spring, summer, autumn, autumn-rust, autumn-late, winter (bare with snow) |
| Broadleaf, shape B (`broad-1`) | spring, summer, autumn, autumn-rust, autumn-late, winter |
| Old oak (`old`) | spring, summer, autumn, winter |
| Birch (`birch`) | spring, summer, autumn, winter |
| Willow (`willow`, by water) | spring, summer, autumn, winter |
| Pine, shape A (`pine-0`) | green, snow |
| Pine, shape B (`pine-1`) | green, snow |
| Dead tree (`dead`, for the dead forests and the Hanged Man's Tree) | green (bare), snow |

- Spring has a little blossom; summer is dark green with a touch of gold; autumn is gold; rust and late are redder and sparser.
- Forest types on the map: old, pine, wood (mixed), dead, wet (willows and birch).
- Note: on the game map Matthew preferred the hand-made pixel trees and kept them. Decide whether 3D trees replace those, or only the world map's.

## 2. Mountains and hills (111 pieces)
Each range has its own rock look. Each look has 4 peak shapes (0 to 3) × 3 snow states (bare, cap, snow).

| Range look | Where | Character to aim for |
|---|---|---|
| `dragon` | Dragon Mountains, Narok, the Kovir hills | high, jagged, dark grey |
| `blue` | Blue Mountains (east edge) | cold blue grey |
| `kestrel` | Kestrel Mountains | narrow, steep, pale |
| `mahakam` | Mahakam | broad, heavy, warm grey, dwarven |
| `amell` | Amell Mountains | brown, rugged |
| `tochair` | Tir Tochair (round Toussaint) | sunlit, ochre |
| `fiery` | Fiery Mountains (south east) | red brown, volcanic |
| `skellige` | Skellige islands | dark, sea-worn, mossy |
| `gorgon` | Mount Gorgon (single landmark) | one big lone peak: bare, cap, snow |

Hills: 3 shapes × 4 seasons (spring, summer, autumn, winter).

## 3. Buildings (29 kinds × plain and snow = 58 pieces)
| Piece | Used for |
|---|---|
| `capital` | Capital cities (generic) |
| `capital-red` | Redanian capitals (Tretogor) |
| `capital-north` | Northern capitals (Kaedwen, Kovir) |
| `city` | Cities |
| `city-red` | Redanian cities |
| `palace` | Beauclair, Toussaint's palace |
| `manor` | Castles and manors |
| `fort` | Forts and watch posts (25 on the map) |
| `mage-tower` | Towers, Tor Gvalch'ca, and Thanedd (Aretuza, two towers) |
| `temple` | Temple Isle, Temple of Melitele, Temple of Freya |
| `villa` | Corvo Bianco, Castel Ravello |
| `witcher-keep` | Kaer Morhen |
| `ruins` | Ruins, Fyke Isle |
| `elven-ruins` | Elven ruins (Shaerrawedd, Craag An, Tor Zireael) |
| `elven-spires` | Loc Muinne |
| `great-tree` | Duén Canell (Brokilon) |
| `dwarf-gate` | Mount Carbon and the Mahakam gates |
| `prison` | Drakenborg |
| `sk-castle` | Skellige castles (Kaer Trolde, Kaer Muire) |
| `longhouse` | Skellige villages |
| `house` | Town and village houses (thatch) |
| `house-slate` | Northern houses (slate roofs) |
| `townhouse` | Town houses, tall |
| `townhouse-blue` | Town houses, blue roofs |
| `cottage` | Hamlets and temple grounds |
| `hut` | Castle outbuildings, poor villages |
| `windmill` | Farmland (sails animate) |
| `well` | Village squares |
| `hay` | Fields (haystacks) |

## 4. Still drawn in code (candidates for new pieces)
**Novigrad**, the three-island city at the Pontar's mouth, is drawn by hand from:
- packed townhouses (several roof colours)
- the Hierarch's keep with four turrets
- a cathedral spire
- harbour warehouses and cranes
- quay walls and short city-wall pieces (straight, corner, gatehouse)

**Water:**
- wooden plank bridge and stone bridge, each in two directions
- jetties and docks
- small fishing boats with a sail
- a water mill with a turning wheel (game map)

**Living layer, currently drawn in code:**
- ships on sea lanes: cog, carrack, longship, with animated sails
- crows, gulls, and two dragons over the Dragon Mountains
- clouds with rain or snow (probably best left in code)
- the Sedna Spiral whirlpool

**Land use**, currently painted as ground pattern (props would help):
- grain field rows and haystacks
- orchard trees (Lyria)
- flower meadows (Dol Blathanna)
- vine rows (Toussaint)
- horse plains with paddock fences (Mag Deira)
- mixed farmland with fences and field walls

**Wet and dry ground:**
- marsh: reeds, bog pools, dead stumps, mist
- the Korath desert: dunes, dry rocks, dry shrubs

**Landmarks:**
- Bald Mountain (a ring of standing stones)
- Hanged Man's Tree (a dead tree with a noose)
- signposts and roadside shrines

**Game map only:** a cart, banners on castles, chimney smoke.

## 5. Game pieces (optional; Matthew kept flat icons so they read at a glance)
These are the buildings and tokens that come and go during play. Only worth 3D versions if they stay
as readable as the icons:
- **Nilfgaard:** lumber camp, forge, barracks, Imperial Palace, timber
- **Redania:** watchtower outpost
- **Scoia'tael:** camps, insurgency
- **Guilds:** trade house, market
- **Church:** temple
- **Mahakam:** forge (citadel), trading hall, shaft
- **Skellige:** longhall, raiding fire, raider
- **Shared:** fort, ruin marker, bounty notice, rift, frost
