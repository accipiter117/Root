# Northern Realms campaign: regions and the starting map (draft, Dec 2026)

The campaign plays on the world map (`world/`, press R or tap Regions to see this plan drawn over it).
The data lives in `world/regions.js`; this page explains the choices.

## How a region works

- A region is named after its main place, the **hub**: a capital, city, major town or landmark fortress.
  Rule and battles happen at the region, as at a Root clearing.
- The smaller marked places around the hub are its **build spots** (one to three). Each goes to the
  nearest hub of its own kingdom, by land. A region with no smaller places nearby builds at the hub itself.
- **Roads** join neighbouring hubs (worked out from the map, with a few added by hand across river
  mouths and bays). **Sea lanes** run between ports and out to the Isles.
- Roads cut by hand: Tretogor to Vizima (no capital-to-capital strike across the middle of the map) and
  Carreras to Mount Carbon (Mahakam is entered from Maribor, Eysenlaan and Rivia).
- 44 regions, 70 build spots. Kovir, Hengfors, Lyria, Rivia and the far south stay unclaimed at the start.

## Who holds what, and why

- **Nilfgaard (12 regions, 17 soldiers):** the occupier. Temeria, Aedirn, Verden and Cintra, mostly one
  soldier each, with the Imperial Palace and 4 soldiers in Vizima. Wide and thin, like Root's Marquise.
- **Redania (6 regions, 10 soldiers):** Tretogor (outpost, 4 soldiers), Oxenfurt, Rinde, Baldhorn,
  Drakenborg, and Ard Carraigh in conquered Kaedwen, cut off from home. Concentrated, like the Eyrie.
- **Novigrad Guilds (1 region, 3 soldiers):** the Free City only, with a trading house. They grow by
  trade and hired swords, not conquest.
- **Church of the Eternal Fire (1 region, 4 Faithful):** Temple Isle beside Novigrad (a new place on the
  map), with its temple. It grows by temples and conversion.
- **Mahakam (2 regions, 5 soldiers):** Mount Carbon (the Mahakam forge) and Vergen. Small, home-bound.
- **Skellige (3 regions, 6 clansmen):** Kaer Trolde (longhall), Kaer Muire and Spikeroog. Reachable only by
  sea.
- **The Witcher:** starts at Kaer Morhen, which is unclaimed.
- **Scoia'tael:** no regions. At setup they choose Dol Blathanna or Brokilon and start with one insurgency token there (a choice on the setup screen when the campaign is playable).
- **The Wild Hunt:** nothing at the start; rifts in the last round of autumn.

## Small factions stay small

- **Mahakam and the Guilds** have a handful of soldiers that mostly stay home. They leave to escort a
  deal, guard a trading house, or join an ally for an ability, not to conquer. Their supply caps should
  be low (about 8 to 10 soldiers each), and their wins come from economy: trade and dividends for the
  Guilds, forges, trading halls and the council for Mahakam.
- **Skellige** should never conquer the mainland. Their few soldiers come in on longships and go home
  again. They win by:
    - **Coastal raids:** hit a port, burn, plunder, leave.
    - **Piracy and tolls on the sea lanes.** Anyone moving along a sea lane can be stopped by Skellige.
      The mover either pays a card for safe passage, or Skellige may attack the ship. If Skellige wins
      that battle, they take a card of their choice from the mover's hand.
    - **Tribute** for coastal regions they hold alone (capped each turn).
- **Sea lanes speed up the big map:** one move along a lane can cross several ports, which is why the
  toll matters to everyone.

## Villages, towns and cities

Every region has a type (the card suit it counts as), and no two regions joined by a road or a sea lane
share a type, as on Root's boards. The road map allowed this once Carreras to Mount Carbon was cut (with
it, four Temerian regions all touched each other and three types couldn't go round).

The split is 15 villages, 15 towns and 14 cities, found by an exhaustive search that keeps big places as
cities where it can (Novigrad, Vizima, Tretogor, Ard Carraigh, Lyria, Cintra) and small ones as villages.
The no-neighbours rule forces some odd ones: Oxenfurt is a town because it borders Novigrad, and Velen and
Brokilon come out as cities. The list is `SUITS` in `world/regions.js` and can be edited by hand;
`suitClashes()` reports any pair of neighbours that end up alike.

## Who has no starting territory

- **Scoia'tael:** none, by design (Root's Woodland Alliance starts the same way). One insurgency token in
  their chosen forest.
- **The Witcher:** none, ever. A pawn at Kaer Morhen; he never rules regions.
- **The Wild Hunt:** none. It arrives through rifts in the last round of autumn.

## Starting regions in full

### Nilfgaard (12 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Vengerberg | Vengerberg | Town | 2 | the hub |  |
| Aldersberg | Aldersberg | Village | 1 | the hub |  |
| Gulet | Gulet | City | 1 | the hub |  |
| Vizima | Vizima | City | 4 | White Orchard, Murky Waters | Imperial Palace |
| Maribor | Maribor | Town | 1 | Cleves, Old Bottoms, Zavada |  |
| Ellander | Ellander | Town | 1 | Houtborg, Temple of Melitele, White Bridge |  |
| Gors Velen | Gors Velen | Town | 1 | Hirundum, Anchor, Oreton |  |
| Carreras | Carreras | Village | 1 | Burdorff |  |
| Mayena | Mayena | City | 1 | Armeria, Brenna, Razwan |  |
| Brugge | Brugge | Village | 1 | Vidort |  |
| Verden | Nastrog | Town | 1 | Rozrog, Bodrog, Hamm |  |
| Cintra | Cintra | City | 2 | the hub |  |

### Redania (6 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Tretogor | Tretogor | City | 4 | Coppertown, Tridam, Knotgrass Meadow | outpost |
| Oxenfurt | Oxenfurt | Town | 1 | Foam, Zgraggen |  |
| Rinde | Rinde | Village | 1 | Murivel |  |
| Baldhorn | Baldhorn | Town | 1 | the hub |  |
| Drakenborg | Drakenborg | Town | 1 | Gelibol |  |
| Ard Carraigh | Ard Carraigh | City | 2 | Vattweir |  |

### Novigrad Guilds (1 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Novigrad | Novigrad | City | 3 | Guamez, Denesle | trading house |

### Church of the Eternal Fire (1 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Temple Isle | Temple Isle | Village | 4 | the hub | temple |

### Mahakam (2 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Vergen | Vergen | Town | 2 | the hub |  |
| Mahakam | Mount Carbon | Village | 3 | the hub | forge |

### Skellige (3 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Kaer Trolde | Kaer Trolde | City | 3 | Urskar, Holmstein | longhall |
| Kaer Muire | Kaer Muire | Town | 2 | the hub |  |
| Spikeroog | Spikeroog | Village | 1 | the hub |  |

### Unclaimed (19 regions)

| Region | Hub | Type | Soldiers | Build spots | Starts with |
| --- | --- | --- | --- | --- | --- |
| Lan Exeter | Lan Exeter | City |  | the hub |  |
| Pont Vanis | Pont Vanis | Village |  | the hub |  |
| Hengfors | Hengfors | Village |  | Crinfrid, Creyden |  |
| Daevon | Daevon | Town |  | Leyda |  |
| Ban Ard | Ban Ard | Town |  | the hub |  |
| Ban Glean | Ban Glean | Village |  | Tiel |  |
| Kaer Morhen | Kaer Morhen | Village |  Witcher | the hub |  |
| Loc Muinne | Loc Muinne | City |  | Est Haemlet, Kalkar |  |
| Eysenlaan | Eysenlaan | City |  | the hub |  |
| Dol Blathanna | Lower Posada | Town |  | Ban Blathanna, Upper Posada | Scoia'tael start option |
| Lyria | Lyria | City |  | Spalla |  |
| Rivia | Rivia | Town |  | Dillmoor, Ratsburg |  |
| Flotsam | Flotsam | Village |  | the hub |  |
| Pontaria | Pontaria | Village |  | Chippira, Windley, Findetann |  |
| Velen | Crow's Perch | City |  | Lindenvale, Acorn Bay, Midcopse |  |
| Thanedd | Thanedd | Village |  | the hub |  |
| Cidaris | Cidaris | Town |  | Vole |  |
| Kerack | Kerack | Village |  | Vartburg, Ravelin, Little Marsh |  |
| Brokilon | Duén Canell | City |  | Craag An | Scoia'tael start option |
