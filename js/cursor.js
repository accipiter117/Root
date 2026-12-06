// The game's own mouse pointers, drawn as pixel art to match the map (Matthew, Dec 2026), in the manner of
// old medieval games: an armoured gauntlet pointing with its index finger, held out open and palm up over
// anything you can click, and closed into a fist as you click or drag the map. The Witcher maps get
// blackened steel with a silver edge; Root gets bronze on a green cloth cuff. Each
// cursor is built once per theme as an SVG data URL and handed to the stylesheet through CSS variables
// (--cur-def, --cur-ptr, --cur-grab), so every `cursor:` rule falls back to the browser's own if needed.
// No rules or game state here: presentation only.

// Pixel grids: X outline, H highlight, L light, M mid and D dark plate (lit from the top left, like the
// map), B and b the leather cuff, R rivets. Rows may differ in length; short ones are clear at the end.
// Pointing: the steel gauntlet with the index finger raised, its tip the exact click point.
const POINT = [
  '......XXXX',
  '.....XHLMDX',
  '.....XLMMDX',
  '.....XDDDDX',
  '.....XHLMDX',
  '.....XLMMDX',
  '.....XDDDDXXXX',
  '.....XHLMDXHLDXX',
  '..XXXXLMMDXLMDXLDX',
  '.XHLLXDDDDXDDDXMDX',
  '.XLMMDXXXXXXXXXXDX',
  '.XLMMMDHLLLLLMMDDX',
  '..XLMMMLMMMMMMMDDX',
  '..XDLMMMMMMMMMMDX',
  '...XDMMMMMMMMMDDX',
  '...XXDDRDDDRDDXX',
  '....XXXXXXXXXXX',
  '....XbBBBBBBBbX',
  '...XbBBBBBBBBBbX',
  '...XbBRBBBBBRBbX',
  '...XXXXXXXXXXXXX',
];
// Over anything you can click: the gauntlet held open, palm towards you, fingers spread.
const OPEN = [
  '.....XX..XX',
  '....XHLXXHLX.XX',
  '....XLMXXLMX.XHX',
  '.XX.XLMXXLMXXLMX',
  'XHLXXLMXXLMXXLMX',
  'XLMXXDDXXDDXXDDX',
  'XLMXXHLXXHLXXLDX',
  'XLMXXLMXXLMXXMDX',
  '.XLMXXXXXXXXXXDX',
  '.XLMDHLLLLLLMMDX',
  '..XLMLMMMMMMMMDX',
  '..XLMMMMMMMMMDDX',
  '...XMMRMMMMRDDX',
  '...XXXXXXXXXXXX',
  '...XbBBBBBBBBbX',
  '..XbBBBBBBBBBBbX',
  '..XbBRBBBBBBRBbX',
  '..XXXXXXXXXXXXXX',
];
// Clicking, and dragging the map: the gauntlet closed into a fist.
const FIST = [
  '...XXXXXXXXXX',
  '..XHLXHLXHLXDX',
  '..XLMXLMXLMXMDX',
  '..XDDXDDXDDXDDX',
  '.XXXXXXXXXXXXDX',
  'XHLLLLLLLMMXDDX',
  'XLMMMMMMMDDXDDX',
  'XXXXXXXXXXXMDX',
  '.XDMMRMMMRMDDX',
  '.XXXXXXXXXXXXX',
  '..XbBBBBBBBbX',
  '.XbBBBBBBBBBbX',
  '.XbBRBBBBBRBbX',
  '.XXXXXXXXXXXXX',
];

const PALETTES = {
  // Root: a bronze gauntlet on a green cloth cuff, as befits the woodland.
  root: { X: '#1f140a', H: '#f6e2a8', L: '#d8aa5e', M: '#a7773a', D: '#694a1e', B: '#4f6c2f', b: '#33491c', R: '#efe0b6' },
  // The Witcher maps: blackened steel with a silver edge, a leather cuff and brass rivets.
  witcher: { X: '#0d0c0b', H: '#eef2f4', L: '#b9c0c7', M: '#7d858e', D: '#3e444b', B: '#6b4426', b: '#452a16', R: '#c9a04a' },
};
const K = 2; // screen pixels per art pixel: the arrow is 24 x 36

function svgURL(grid, pal) {
  const w = Math.max(...grid.map((r) => r.length)) * K; const h = grid.length * K;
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
  st.setProperty('--cur-def', `${svgURL(POINT, pal)} ${7 * K} ${K}, default`); // the fingertip
  st.setProperty('--cur-ptr', `${svgURL(OPEN, pal)} ${8 * K} ${10 * K}, pointer`); // the middle of the palm
  st.setProperty('--cur-grab', `${svgURL(FIST, pal)} ${7 * K} ${3 * K}, grabbing`); // the knuckles
}
