// Sprite Forge 3D pieces for the Witcher campaign (Dec 2026): faction buildings, forts, tokens, flags,
// neutral markers (ruins, bounty, rift, White Frost) and the build and destroy effects, from
// witcher/sprites/voxel-{buildings,tokens,flags,markers,buildfx}.js (see PIECES-README.md there).
// Loaded with import() only in the campaign. Looks only: nothing here touches the rules.
//
// Every piece stands on its foot and is drawn at px (4) map units per art pixel. A building or token
// carries its owner's flag pinned at unitInfo(id).map.flag (measured from the piece's foot, y up),
// with the flag's own foot on that spot. In winter a piece swaps to its -snow twin.

const MODS = { flags: null, buildings: null, tokens: null, markers: null, buildfx: null };
let loading = null; let ready = false;
export const piecesReady = () => ready;
/** Fetch the five modules (about 240 KB). Resolves true once all have loaded. */
export function loadPieces() {
  if (ready) return Promise.resolve(true);
  loading ||= Promise.all(['flags', 'buildings', 'tokens', 'markers', 'buildfx'].map((k) => import(`../witcher/sprites/voxel-${k}.js`).then((m) => { MODS[k] = m; })))
    .then(() => { ready = true; return true; }).catch(() => false);
  return loading;
}
// Naglfar, the Wild Hunt's ship, and its Portal (witcher/sprites/voxel-naglfar.js, about 870 KB): loaded
// only when the Hunt is in the game. The ship faces 8 ways (nagFrame), the Portal replaces the rift marker.
let NAG = null; let nagLoading = null;
export function loadNaglfar() {
  nagLoading ||= import('../witcher/sprites/voxel-naglfar.js').then((m) => Promise.resolve(m.ready).then(() => { NAG = m; MODS.naglfar = m; return true; })).catch(() => false);
  return nagLoading;
}
export const nagReady = () => !!NAG;
export const nagFrame = (anim, dir, i) => (NAG ? NAG.dirHref('naglfar', anim, dir, i) : null);
export const nagLen = (anim) => (NAG ? NAG.animLen('naglfar', anim) : 0);
export const nagDims = () => (NAG ? NAG.dims('naglfar') : null);
export const nagDir = (dx, dy) => (NAG ? NAG.directionFor(dx, dy, true) : 0);
export const nagInfo = () => (NAG ? NAG.unitInfo('naglfar') : { map: {} });
const modOf = (id) => Object.values(MODS).find((m) => m && m.hasSprite(id)) || null;
export const hasPiece = (id) => !!(ready && id && modOf(id));

// Game factions to the flag and fort names of the pieces.
const FLAG = { marquise: 'nilfgaard', eyrie: 'redania', alliance: 'scoiatael', guilds: 'guilds', church: 'church', mahakam: 'mahakam', skellige: 'skellige' };
const SUITW = { rabbit: 'village', fox: 'town', mouse: 'city' };
const CAMPW = { ...SUITW, bird: 'city' }; // the Scoia'tael's monster camp borrows the city camp
const BLD = { sawmill: 'nil-lumber-camp', workshop: 'nil-forge', recruiter: 'nil-barracks', roost: 'red-outpost', temple: 'chu-temple', citadel: 'mah-forge', market: 'mah-hall', longhall: 'ske-longhall' };
const TOK = { keep: 'nil-palace', wood: 'nil-timber', symp: 'sco-insurgency', raider: 'ske-raiders', fire: 'ske-fire', shaft: 'mah-shaft', hold: 'fort-mahakam', portal: 'rift' };
const RUINS = ['ruin-farm', 'ruin-tower', 'ruin-castle', 'ruin-cave', 'ruin-mine', 'ruin-shrine'];
const hash = (a, b) => { let h = (Math.imul(a + 3, 374761393) + Math.imul(b + 11, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** The piece for a building ({ t, f, suit }) or token ({ t, f }); cid and slot pick a ruin's look. */
export function pieceFor(p, cid = 0, slot = 0) {
  if (!p) return null;
  if (p.t === 'ruin') return RUINS[Math.floor(hash(cid, slot) * RUINS.length)]; // one of six looks, the same every time for that ruin
  if (p.t === 'base') return `sco-camp-${CAMPW[p.suit] || 'village'}`;
  if (p.t === 'trade') return `gld-house-${SUITW[p.suit] || 'village'}`;
  if (p.t === 'portal') return NAG ? 'naglfar-portal' : 'rift';
  if (p.t === 'fort') return FLAG[p.f] ? `fort-${FLAG[p.f]}` : null;
  return BLD[p.t] || TOK[p.t] || null;
}
export const flagFor = (f, left) => (FLAG[f] ? `flag-${FLAG[f]}${left ? '-left' : ''}` : null);
export const isWaterPiece = (id) => { const m = modOf(id); return !!(m && m.unitInfo(id).map.water); };
/** The snow twin in winter, if the piece has one. */
export function seasonal(id, winter) { return winter && hasPiece(id + '-snow') ? id + '-snow' : id; }
export function pieceInfo(id) { const m = modOf(id); return m ? m.unitInfo(id) : { map: {} }; }
export function pieceDims(id) { const m = modOf(id); return m ? m.dims(id) : null; }
export function pieceFrame(id, anim, i) { const m = modOf(id); if (!m) return null; return anim === 'idle' ? m.idleHref(id, i) : m.animHref(id, anim, i); }
export function pieceLen(id, anim) { const m = modOf(id); return m ? m.animLen(id, anim) : 0; }
const MS = { idle: 150, build: 120, destroy: 120 };
export const pieceMs = (id, anim) => (id && id.startsWith('flag-') ? 110 : MS[anim] || 120);

/** SVG for one piece standing with its foot at (x, y), an idle loop the page animates (image.pc3),
 * mirrored if asked, with its owner's flag (blowing with the wind) if f is given and the piece has a
 * flag spot. `o` offsets the loop so neighbours don't move in step. */
export function pieceSVG(id, x, y, { f = null, mirror = false, windLeft = false, o = 0, cls = '', k = 1 } = {}) {
  const d = pieceDims(id); if (!d) return '';
  const fx = (d.ox + d.bodyW / 2) * d.px; const fy = (d.oy + d.bodyH) * d.px;
  const len = pieceLen(id, 'idle') || 1;
  const sx = mirror ? -k : k;
  let h = `<g transform="translate(${Math.round(x)},${Math.round(y)}) scale(${sx},${k})"><image class="px pc3 ${cls}" data-pid="${id}" data-o="${o}" data-len="${len}" href="${pieceFrame(id, 'idle', o % len)}" x="${-fx}" y="${-fy}" width="${d.w}" height="${d.h}"/></g>`;
  const spot = pieceInfo(id).map.flag; const fl = f && spot && flagFor(f, windLeft);
  if (fl && hasPiece(fl)) {
    const fd = pieceDims(fl); const px = d.px;
    const ax = x + (mirror ? -spot[0] : spot[0]) * px * k; const ay = y + spot[1] * px * k; // the flag spot, mirrored with the piece
    const ffx = (fd.ox + fd.bodyW / 2) * fd.px; const ffy = (fd.oy + fd.bodyH) * fd.px;
    const pin = pieceInfo(fl).map.pin || [0, 0];
    const fl0 = pieceLen(fl, 'idle') || 8;
    // .fz grows the flag as the map zooms out (--fz, set with the camera) so ownership still reads
    h += `<g transform="translate(${Math.round(ax)},${Math.round(ay)})"><g class="fz"><g transform="scale(${k})"><image class="px pc3 flag" data-pid="${fl}" data-o="${(o * 3) % fl0}" data-len="${fl0}" data-ms="110" href="${pieceFrame(fl, 'idle', 0)}" x="${-ffx - pin[0] * fd.px}" y="${-ffy - pin[1] * fd.px}" width="${fd.w}" height="${fd.h}"/></g></g></g>`;
  }
  return h;
}

/** One frame of an effect (build or destroy) standing at (x, y), as an <image> inside a group. */
export function effectSVG(id, anim, i, x, y, k = 1) {
  const d = pieceDims(id); if (!d) return '';
  const fx = (d.ox + d.bodyW / 2) * d.px; const fy = (d.oy + d.bodyH) * d.px;
  return `<g transform="translate(${Math.round(x)},${Math.round(y)}) scale(${k})"><image class="px" href="${pieceFrame(id, anim, i)}" x="${-fx}" y="${-fy}" width="${d.w}" height="${d.h}"/></g>`;
}
/** Which effect size goes with a piece: the Palace large, tokens small, everything else medium. */
export function fxSize(id) { return id === 'nil-palace' || id === 'nil-palace-snow' ? 'l' : /^(nil-timber|sco-insurgency|ske-raiders|ske-fire|mah-shaft)/.test(id) ? 's' : 'm'; }
