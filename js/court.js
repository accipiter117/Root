// The courts of the Continent (campaign only): each realm's ruler stands at their seat on the map, and
// Jaskier, young, sings by Novigrad. The old Jaskier tells the intro and the outro. Sprites from the
// Sprite Forge 3D: witcher/sprites/voxel-rulers.js (about 1 MB) and voxel-bards.js (about 200 KB),
// loaded only when a campaign is on the board. COURT is kept as data for the diplomacy screen to come.

export const COURT = [
  { id: 'ruler-nilfgaard', f: 'marquise', seat: 'Vizima', title: 'The Emperor in the Sun', note: 'Holds court in the palace of the conquered Temerian kings.' },
  { id: 'ruler-redania', f: 'eyrie', seat: 'Tretogor', title: 'The King of Redania', note: 'Rules the North from the royal palace at Tretogor.' },
  { id: 'ruler-temeria', seat: 'Maribor', title: 'The Queen of Temeria', note: 'With Vizima lost to the Empire, the Temerian court keeps its banners flying at Maribor.' },
  { id: 'ruler-kaedwen', seat: 'Ard Carraigh', title: 'The King of Kaedwen', note: 'Sits in Ard Carraigh, a crown under Redania\'s shadow.' },
  { id: 'ruler-aedirn', seat: 'Vengerberg', title: 'The Princess of Aedirn', note: 'Keeps what is left of Aedirn\'s court at Vengerberg.' },
  { id: 'ruler-kovir', seat: 'Pont Vanis', title: 'The Queen of Kovir and Poviss', note: 'Rules the richest realm in the North from Pont Vanis, and stays out of other people\'s wars.' },
  { id: 'ruler-skellige', f: 'skellige', seat: 'Kaer Trolde', title: 'The Jarl of Skellige', note: 'Holds the high seat in Kaer Trolde, first among the jarls of the Isles.' },
  { id: 'ruler-elves', f: 'alliance', seat: 'Dol Blathanna', title: 'The King of the Free Elves', note: 'Rules the Valley of Flowers, the last elven realm in the North.' },
  { id: 'ruler-dryads', seat: 'Brokilon', title: 'The Lady of Brokilon', note: 'Keeps her forest. Men who walk in uninvited do not walk out.' },
  { id: 'ruler-mahakam', f: 'mahakam', seat: 'Mahakam', title: 'The Elder of Mahakam', note: 'Speaks for the dwarven clans under the mountains.' },
  { id: 'ruler-guilds', f: 'guilds', seat: 'Novigrad', title: 'The Guildmaster of Novigrad', note: 'Answers to no king, only to the ledgers of the Free City.' },
  { id: 'ruler-church', f: 'church', seat: 'Temple Isle', title: 'The Hierarch of the Eternal Fire', note: 'Preaches the Fire from the Great Temple on Temple Isle.' },
  { id: 'bard-young', seat: 'Novigrad', title: 'Jaskier', note: 'Poet, troubadour and the finest voice in the North, if you ask him. Sings in the taverns by the harbour.' },
];
export const courtOf = (id) => COURT.find((r) => r.id === id) || null;

let RUL = null; let BAR = null; let loading = null;
/** Load both modules (once). Resolves true when both are ready. */
export function loadCourt() {
  loading ||= Promise.all([
    import('../witcher/sprites/voxel-rulers.js').then((m) => Promise.resolve(m.ready).then(() => { RUL = m; })),
    import('../witcher/sprites/voxel-bards.js').then((m) => Promise.resolve(m.ready).then(() => { BAR = m; })),
  ]).then(() => true).catch(() => false);
  return loading;
}
const mod = (id) => (id.startsWith('bard') ? BAR : RUL);
export const courtReady = () => !!(RUL && BAR);
export const courtHas = (id) => !!(mod(id) && mod(id).hasSprite(id));
export const courtLen = (id, anim) => (courtHas(id) ? mod(id).animLen(id, anim) : 0);
export const courtDims = (id) => (courtHas(id) ? mod(id).dims(id) : null);
/** A frame of one figure: anim idle, walk, command, speak, hurt, kneel (and dance for the bards); dir 0 to 7. */
export function courtFrame(id, anim, i, dir) {
  if (!courtHas(id)) return null;
  const m = mod(id);
  return dir === undefined ? m.animHref(id, anim, i) : m.dirHref(id, anim, dir, i);
}
