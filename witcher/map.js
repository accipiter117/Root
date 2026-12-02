// Witcher map draft: Temeria and the north, from the world map.
// Clearings are real places; suits are settlement types (Royal Court is the wild suit on cards).
// Positions are in map units (world map pixels offset and scaled by 5). Paths are pairs of clearing ids.
export const WITCHER_MAP = {
 "W": 7900,
 "H": 5697,
 "clearings": [
  {
   "id": 0,
   "name": "Narok",
   "suit": "countryside",
   "region": "Kovir",
   "x": 520,
   "y": 604
  },
  {
   "id": 1,
   "name": "Pont Vanis",
   "suit": "town",
   "region": "Kovir",
   "x": 1776,
   "y": 1488
  },
  {
   "id": 2,
   "name": "Hengfors",
   "suit": "village",
   "region": "Hengfors League",
   "x": 3492,
   "y": 1210
  },
  {
   "id": 3,
   "name": "Caingorn",
   "suit": "countryside",
   "region": "Hengfors League",
   "x": 4489,
   "y": 914
  },
  {
   "id": 4,
   "name": "Blaviken",
   "suit": "village",
   "region": "Redania",
   "x": 2439,
   "y": 2297
  },
  {
   "id": 5,
   "name": "Tretogor",
   "suit": "town",
   "region": "Redania",
   "x": 3459,
   "y": 2243
  },
  {
   "id": 6,
   "name": "Gelibol",
   "suit": "village",
   "region": "Redania",
   "x": 4542,
   "y": 1947
  },
  {
   "id": 7,
   "name": "Novigrad",
   "suit": "town",
   "region": "Redania",
   "x": 2390,
   "y": 3346
  },
  {
   "id": 8,
   "name": "Oxenfurt",
   "suit": "town",
   "region": "Redania",
   "x": 4085,
   "y": 3024
  },
  {
   "id": 9,
   "name": "Ban Ard",
   "suit": "village",
   "region": "Kaedwen",
   "x": 5530,
   "y": 1622
  },
  {
   "id": 10,
   "name": "Ard Carraigh",
   "suit": "town",
   "region": "Kaedwen",
   "x": 6309,
   "y": 924
  },
  {
   "id": 11,
   "name": "Kaer Morhen",
   "suit": "countryside",
   "region": "Kaedwen",
   "x": 7380,
   "y": 520
  },
  {
   "id": 12,
   "name": "Daevon",
   "suit": "countryside",
   "region": "Kaedwen",
   "x": 6904,
   "y": 2116
  },
  {
   "id": 13,
   "name": "Gors Velen",
   "suit": "village",
   "region": "Temeria",
   "x": 3238,
   "y": 3927
  },
  {
   "id": 14,
   "name": "Crow's Perch",
   "suit": "countryside",
   "region": "Temeria (Velen)",
   "x": 2967,
   "y": 4923
  },
  {
   "id": 15,
   "name": "Vizima",
   "suit": "town",
   "region": "Temeria",
   "x": 4271,
   "y": 4024
  },
  {
   "id": 16,
   "name": "White Orchard",
   "suit": "countryside",
   "region": "Temeria",
   "x": 4010,
   "y": 5027
  },
  {
   "id": 17,
   "name": "Maribor",
   "suit": "village",
   "region": "Temeria",
   "x": 5064,
   "y": 4684
  },
  {
   "id": 18,
   "name": "Ellander",
   "suit": "village",
   "region": "Temeria",
   "x": 5073,
   "y": 3351
  },
  {
   "id": 19,
   "name": "Mahakam",
   "suit": "countryside",
   "region": "Mahakam",
   "x": 5879,
   "y": 4014
  }
 ],
 "paths": [
  [
   0,
   1
  ],
  [
   0,
   2
  ],
  [
   1,
   2
  ],
  [
   1,
   4
  ],
  [
   2,
   3
  ],
  [
   2,
   5
  ],
  [
   3,
   6
  ],
  [
   3,
   10
  ],
  [
   6,
   5
  ],
  [
   6,
   9
  ],
  [
   9,
   10
  ],
  [
   10,
   11
  ],
  [
   10,
   12
  ],
  [
   11,
   12
  ],
  [
   9,
   12
  ],
  [
   4,
   5
  ],
  [
   4,
   7
  ],
  [
   5,
   8
  ],
  [
   7,
   8
  ],
  [
   6,
   8
  ],
  [
   7,
   13
  ],
  [
   8,
   15
  ],
  [
   12,
   18
  ],
  [
   13,
   15
  ],
  [
   13,
   14
  ],
  [
   14,
   16
  ],
  [
   16,
   15
  ],
  [
   16,
   17
  ],
  [
   15,
   17
  ],
  [
   15,
   18
  ],
  [
   18,
   19
  ],
  [
   17,
   19
  ],
  [
   8,
   18
  ]
 ],
 "pontar": [
  [
   7900,
   2496
  ],
  [
   5897,
   2795
  ],
  [
   4579,
   3188
  ],
  [
   4145,
   3254
  ],
  [
   2772,
   3607
  ],
  [
   0,
   3667
  ]
 ],
 "crossings": [
  [
   12,
   18
  ],
  [
   8,
   18
  ],
  [
   8,
   15
  ],
  [
   7,
   13
  ]
 ]
};
