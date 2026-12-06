// Which trees the Witcher maps draw (Dec 2026, Matthew): the hand-made pixel trees by default, as before the
// 3D pack, with winter's bare broadleaf and the dead trees from the first Forge pack (trees-old.js); ?trees=3d
// (remembered as woodland-trees) brings back the 3D pack. Either way they sway in the same wind.
export const TREES_3D = (() => { try { const q = new URLSearchParams(location.search).get('trees'); if (q) localStorage.setItem('woodland-trees', q); return (q || localStorage.getItem('woodland-trees')) === '3d'; } catch (_) { return false; } })();
