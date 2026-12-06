// The game's own mouse pointers, drawn as pixel art to match the map (Matthew, Dec 2026): an arrow for
// pointing, a hand with a raised finger over anything you can click, and a gripping hand while you drag
// the map. Root gets ink on parchment; the Witcher maps get blackened steel with a silver edge. Each
// cursor is built once per theme as an SVG data URL and handed to the stylesheet through CSS variables
// (--cur-def, --cur-ptr, --cur-grab), so every `cursor:` rule falls back to the browser's own if needed.
// No rules or game state here: presentation only.

// Pixel grids: X outline, O fill, H highlight (the lit edge, top left), . clear.
const ARROW = [
  'X...........',
  'XX..........',
  'XHX.........',
  'XHOX........',
  'XHOOX.......',
  'XHOOOX......',
  'XHOOOOX.....',
  'XHOOOOOX....',
  'XHOOOOOOX...',
  'XHOOOOOOOX..',
  'XHOOOOOOOOX.',
  'XHOOOOOXXXXX',
  'XHOOXOOX....',
  'XHOX.XOOX...',
  'XOX..XOOX...',
  'XX....XOOX..',
  'X.....XOOX..',
  '.......XX...',
];
const HAND = [
  '.....XX.........',
  '....XHOX........',
  '....XHOX........',
  '....XHOX........',
  '....XHOXXX......',
  '....XHOXHOXXX...',
  '....XHOXHOXHOXX.',
  '.XX.XHOXHOXHOXOX',
  'XHOXXHOOOOOOOXOX',
  'XHOOXOOOOOOOOOOX',
  '.XHOXOOOOOOOOOOX',
  '..XHOOOOOOOOOOOX',
  '..XOOOOOOOOOOOX.',
  '...XOOOOOOOOOOX.',
  '....XOOOOOOOOX..',
  '....XOOOOOOOOX..',
  '....XXXXXXXXXX..',
];
const GRAB = [
  '................',
  '....XX.XX.XX....',
  '...XHOXHOXHOXX..',
  '...XHOXHOXHOXOX.',
  '.XXXHOOOOOOOXOX.',
  'XHOXOOOOOOOOOOX.',
  'XHOOOOOOOOOOOOX.',
  '.XOOOOOOOOOOOOX.',
  '..XOOOOOOOOOOX..',
  '...XOOOOOOOOOX..',
  '....XOOOOOOOX...',
  '....XXXXXXXXX...',
];

const PALETTES = {
  root: { X: '#2a1c10', O: '#eadcb6', H: '#fff6dc' }, // ink on parchment
  witcher: { X: '#0e0d0c', O: '#9aa1a8', H: '#e4e8ec' }, // blackened steel, silver edge
};
const K = 2; // screen pixels per art pixel: the arrow is 24 x 36

function svgURL(grid, pal) {
  const w = grid[0].length * K; const h = grid.length * K;
  let r = '';
  grid.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = pal[row[x]]; if (c) r += `<rect x="${x * K}" y="${y * K}" width="${K}" height="${K}" fill="${c}"/>`; } });
  // A soft one-pixel shadow down and to the right, so the pointer reads on snow and on dark water alike.
  let sh = '';
  grid.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === 'X') sh += `<rect x="${x * K + 1}" y="${y * K + 1}" width="${K}" height="${K}"/>`; });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 1}" height="${h + 1}" shape-rendering="crispEdges"><g fill="#000" opacity=".35">${sh}</g>${r}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Use the cursors for a theme ('root' or 'witcher'). Called from useTheme() in main.js. */
export function applyCursors(theme) {
  const pal = PALETTES[theme] || PALETTES.root;
  const st = document.documentElement.style;
  st.setProperty('--cur-def', `${svgURL(ARROW, pal)} 0 0, default`);
  st.setProperty('--cur-ptr', `${svgURL(HAND, pal)} ${5 * K} 0, pointer`);
  st.setProperty('--cur-grab', `${svgURL(GRAB, pal)} ${8 * K} ${6 * K}, grabbing`);
}
