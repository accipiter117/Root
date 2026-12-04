// The ships on the world map's sea lanes, also used by the game when an army crosses the sea.
// shipSprite(kind, sail, flagUp): a 36 x 30 canvas, bow to the right; kind 'cog', 'carrack' or 'longship'.
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
export function shipSprite(kind, sail, flagUp) {
  const Wd = 36; const Ht = 30; const c = document.createElement('canvas'); c.width = Wd; c.height = Ht; const g = c.getContext('2d');
  const px = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const line = (x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col); };
  const wood = { lit: '#a07448', mid: '#7a5230', dark: '#56361c', deep: '#3a2412', seam: '#2c1a0c' };
  const long = kind === 'longship';
  // hull rows from the deck down: [left, right] at each row, bow to the right
  const deck = 22;
  const rows = long ? [[4, 31], [5, 30], [6, 29], [8, 27], [11, 24]] : [[5, 31], [6, 30], [7, 29], [8, 28], [10, 26], [13, 23]];
  rows.forEach(([a, b], r) => {
    const y = deck + r;
    for (let x = a; x <= b; x++) {
      let col = r === 0 ? wood.lit : r < 2 ? wood.mid : r < 4 ? wood.dark : wood.deep;
      if (r === 2 && !long) col = wood.seam; // a plank seam
      if (x === a) col = shade(col.startsWith('#') ? col : '#56361c', -0.25); // the stern's shadowed end
      px(x, y, col);
    }
  });
  px(rows[0][0], deck, wood.lit, rows[0][1] - rows[0][0] + 1); // the gunwale catches the light
  if (long) {
    // curled prows at both ends, a dragon head forward, and a row of painted shields
    line(31, deck, 34, deck - 4, wood.mid); px(34, deck - 5, wood.mid, 1, 1); px(33, deck - 6, wood.mid, 2, 1); px(34, deck - 6, '#c8a040');
    line(4, deck, 2, deck - 4, wood.mid); px(2, deck - 5, wood.mid); px(3, deck - 6, wood.mid);
    for (let x = 7, i = 0; x < 29; x += 3, i++) { const sc = ['#a3262b', '#d8d0bc', '#2f4f6a', '#c8a040'][i % 4]; px(x, deck - 1, sc, 2, 2); px(x, deck - 1, shade(sc, 0.3)); px(x + 1, deck, '#3a2412'); }
    for (let x = 9; x < 27; x += 4) line(x, deck + 2, x - 2, deck + 6, '#5a4030'); // oars
  } else {
    // a raised stern castle with a lit rail and a window, a small forecastle, and a bowsprit
    px(4, deck - 5, wood.mid, 7, 5); px(4, deck - 6, wood.lit, 7, 1); px(4, deck - 5, wood.lit, 1, 5); px(6, deck - 3, '#2a1a0e', 2, 2); px(6, deck - 3, '#c89040');
    px(26, deck - 3, wood.mid, 5, 3); px(26, deck - 4, wood.lit, 5, 1);
    line(31, deck - 1, 35, deck - 4, wood.dark);
    for (let x = 12; x < 25; x += 4) px(x, deck + 1, '#2a1a0e'); // rivets along the strake
  }
  // masts, yards and sails
  const masts = kind === 'carrack' ? [{ x: 20, top: 2, h: 12, w: 11 }, { x: 11, top: 7, h: 8, w: 7 }] : long ? [{ x: 18, top: 4, h: 12, w: 14 }] : [{ x: 18, top: 2, h: 13, w: 12 }];
  for (const m of masts) { const x0 = m.x - Math.floor(m.w / 2); line(m.x, m.top, x0 + m.w + 3, deck - 2, 'rgba(30,20,10,.55)'); line(m.x, m.top, x0 - 3, deck - 2, 'rgba(30,20,10,.55)'); } // stays, behind the sails
  for (const m of masts) {
    line(m.x, m.top, m.x, deck - 1, '#3a2616'); px(m.x - 1, m.top + 2, '#5a3a20', 1, deck - m.top - 3); // the mast, lit on its left
    const y0 = m.top + 2; const x0 = m.x - Math.floor(m.w / 2); const x1 = x0 + m.w;
    line(x0 - 1, y0, x1, y0, '#4a3020'); // the yard
    for (let y = y0 + 1; y <= y0 + m.h; y++) {
      const f = (y - y0) / m.h; const bulge = Math.round(Math.sin(f * Math.PI) * 2); // the sail fills with wind
      const a = x0 + (y === y0 + m.h ? 1 : 0); const b = x1 + bulge - (y === y0 + m.h ? 1 : 0);
      for (let x = a; x <= b; x++) {
        const u = (x - a) / Math.max(1, b - a);
        let col = shade(sail, u < 0.25 ? 0.22 : u > 0.75 ? -0.28 : 0);
        if (long && Math.floor((x - a) / 3) % 2) col = shade('#a3262b', u > 0.75 ? -0.28 : u < 0.25 ? 0.15 : 0); // Skellige stripes
        if (!long && sail === '#d8d0bc' && Math.abs(y - (y0 + m.h / 2)) < 1) col = shade('#a3262b', u > 0.75 ? -0.25 : 0); // a red band on plain canvas
        px(x, y, col);
      }
      if (y === y0 + m.h) px(a, y, shade(sail, -0.4), b - a + 1); // the foot of the sail in shadow
    }
  }
  // the pennant at the top of the main mast, flicking between two shapes
  const mm = masts[0]; const fc = long ? '#c8a040' : '#a3262b';
  if (flagUp) { px(mm.x + 1, mm.top, fc, 4, 1); px(mm.x + 1, mm.top + 1, shade(fc, -0.3), 2, 1); }
  else { px(mm.x + 1, mm.top + 1, fc, 2, 1); px(mm.x + 3, mm.top, fc, 2, 1); px(mm.x + 1, mm.top + 2, shade(fc, -0.3)); }
  return c;
}
export function mirror(c) { const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const g = m.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return m; }
