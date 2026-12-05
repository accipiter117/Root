// World map living sprites from the Sprite Forge 3D (accipiter117/Atlas, forge/voxel). Original art, MIT.
// Generated: edit the units in the Sprite Forge 3D and export again, not this file.
// A drop-in for the Woodland sprite modules: the same API and unit ids, facing right (the south-east view, one facing: mirror it for facing left).
// The sheets are PNGs embedded below; frames are cut out once the images have loaded (await ready).

const SHEETS = {"ship-cog":{"name":"Cog","body":[34,24],"info":{"water":true,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":42,"h":39},"origin":{"x":19,"y":31}},"idle":{"ms":200,"length":2,"loop":true,"y":39,"frame":{"w":42,"h":39},"origin":{"x":19,"y":31}}},"team":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFQAAABOCAMAAACJ+MEOAAAAElBMVEUAAAAoKCiMjIxaWlrw8PC+vr6yiHogAAAABnRSTlMA//////96eeD+AAAA4UlEQVR42u2XywrFIAxETVL//5cvrfXRLswIEW5hZh2OodTEkxLDXJGSWKbaFQmF602t5JBOTY8HNQZqRy6J7NRypaoGQhvTNkCN0Ji/fx9U46F6JxKq/fpHQctwimUOIzV4rm6BNjgXIcMwDPNVkdnAbA6DrecVOap+5JZiW3+QI+cxY2hl9Rik19fxMoU+PGZW2izKh+YMQ+HjX3IEdHq+pGGoIVDkJb2gHAPU/huaYGjaB1VFoQpCuxt50MF4vM+PViYRvHLQo/nwkV7rz6kFOVrxqHU5wtcF5YhhmK/lB2S4CIg1DAATAAAAAElFTkSuQmCC","src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFQAAABOCAMAAACJ+MEOAAAAJFBMVEUAAACwgGrY0LzDrJQTBwdeQCj19O/u7OM0HBWGbD2rnVX///+bO0qbAAAADHRSTlMA/////////////6Ybc7l2AAABtklEQVR42u2X646EIAxGBdqxzr7/+26g3JwLFOlkslm+P2ZMPTZVHM62rayEGI4u07oQowgHtJGayCqdOns7UXWg7rZzNDt1e6JaqwjNTPcBqPtfUCIAbSgdByLpQunwYajVguLdQ9G53cbMQ/GeoLYsf2OMHzRMNor8cSpMfw6vYnmk/nowVeJZguvQ0BRsD9DrrRJf7SeYY9KgJ6DIUApHIkTAzLwKRYYGHMYfk9ANGOQbJQhTQIS5kWZoCREBz5muv6lP1Ao+8VcKZZwFCRMrKmL9c8po8l3SLJS5kcwBBWbIT70CdJArKytfEpkPMLPDyDxqRI6SH3VLJRYFWMlRc9cF6ISV2WP6vT7d3jShJ49plWaL6kP3XQwV3/5BjgSd+p20GOokUMlOekA5KqhTgbLySKByOYrKI4DK5SgpTx8ad/IsR7YJTcpTPac3pVh5TK8yllbG81p5UqVxvcpKec6Vz5vesxxFPXotR0l5TKl9ozwDclQpj2krTy1HW1uO5MozIEdy5RmQI7nyjMiRXHkG5EiuPCNyJFeeETmSK8+QHMmVZ0yO5MozKEdy5Vly9OfzC3vuI9XWsRH7AAAAAElFTkSuQmCC"},"ship-carrack":{"name":"Carrack","body":[36,26],"info":{"water":true,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":44,"h":38},"origin":{"x":21,"y":30}},"idle":{"ms":200,"length":2,"loop":true,"y":38,"frame":{"w":44,"h":38},"origin":{"x":21,"y":30}}},"team":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAABMCAMAAADeDICLAAAAElBMVEUAAACMjIxaWlrw8PC+vr4oKCi7q4JKAAAABnRSTlMA//////96eeD+AAABUklEQVR42u2X3Q6DMAiF4ZS+/ysvhVabbP1xozcL58aY4CcCKoco9EdiHOImESLO2R+cRESYvcmQY2DjwhGMDgxHMOQMmLW20krMLEQCh+mo41BVwHb4nSwf5NLEK1VTrXV2AjNMtRKAyyvYUO5gEkGds4xDYPIFE7+D/V7AC8zsCr6SZ52Q+POFQqFQKHSt1Ce4ulJvrh5PfsycyhK9t+rqorKdRfFuu7uuPFi4mxPaScPs2GYSULO5t+Bhb+HmB2BcdoyXsdo1goHZrsyTVDvwtBRmuEVSUrA5rFGlcbux24Mgz3yxGL/E6mHQcEmdF2vmZhRbxkwDbrfFk+B3LmbgEqelaKUeBitSrc1tbsZgDSWC1Xjcl9a1asfqPcY9bLddgqk+Tg2WJbh3WLvgburyEkxfgTcdlp7Ov9zowPNg3A6Ll+CvXFNmpnBYoVAo9JNeT6MIV0dqvlAAAAAASUVORK5CYII=","src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAABMCAMAAADeDICLAAAAM1BMVEUAAAATBwfY0LzDrJReQCg0HBX19O/u7OOwgGqGbD2rnVWLHiXOfVXYs4i4QC5bECX////YP0X3AAAAEXRSTlMA////////////////////pgKiqfEAAAKFSURBVHja7ZfBdqMwDEUjS0JQGHf+/2vnSLbBSRyKMDldTLTpoq83jiyo7u32qV8pgHdQAwLxG8hhECEO43g9eBARCeFqMso7wKDgxMULwQgEBYw4XjYcKEQEGxiI4Kpx0MotDkGIBbungzmPQy4Fpx99ZJ4mkkZ1X+IGDqVyr/t6wdM0TeXWrHInsBNMX1NGG+oycOZqN9DmDGDEC8FUgW8bGOD0k8L5wMThGcxEp1+j87L8WZaFaIkxJvA32oAgjvqBZx9BPXGMMS5rxRgNi5i+CfS0Qg8G8e4DvmL6BXSAyVoJwFo1P84znwcTZbBeFZDhgVkbNM/z+bGABKZ8YmIbBaKpdOL0+7OQ10r81CHqeeNbDx4rc7nrX4k24RltLendMnJ/HxvS8URX6DJvW13BtfoLqRhKXb0Yvms3/NSn/h9rQtdTdNyaUDR7cKdBh46FQZfoY6uuLSoHTwE0iPCxXRdIHAt3MaEfjwFFxw4cAhLY1rKfwLU1jfvWFDRbgfeyemvJmkLK7qxsemsEqGDQtGbHnX4xr2DdDV8OhxoWs8gwGDgZVrvTzLjZ2OYg+Co7lDCBaNamrnHhumTJULlYkZtm1kSIU4Cg+qtxX8dqLjazUwJrzlphd2ia/MKaDGlqs8nNqyynqyDQtExJBpoSUm4t61j+jPGVsHAW7gSmJni1pjJnGpY2eM3CnWER7IRpA1dT92BNaxbuDCuDHxac1Zoa4LxvPmfhzrCIwnO2tibM1pTAIctN9Qg2st8owcCPWZc1tbJjCNQ0LI81uQzLY00uw/JYk8+wPNbkMyyPNfkMy2NNPsPyWJPTsDzW5DQsjzW5DctjTacMy2NNH8P6nfoHuIEr1gSkCLoAAAAASUVORK5CYII="},"ship-longship":{"name":"Longship","body":[36,18],"info":{"water":true,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":44,"h":30},"origin":{"x":21,"y":23}},"idle":{"ms":200,"length":2,"loop":true,"y":30,"frame":{"w":44,"h":30},"origin":{"x":21,"y":23}}},"team":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAMAAADVLo1KAAAAD1BMVEUAAABaWlq+vr4oKCiMjIx6KrNBAAAABXRSTlMA/////xzQJlIAAAC0SURBVHja7ZbLCsMwDAT12P//5oAT41MbbchSmmhPPohBNsgas86T4u4acETs+EwFOCKAlIABV4FTAsbtj9xgPRiABuwDDAF4/BUumOmJTwnYzFTce+8vI384/0f3nU6nzfR7bb143+hW2mIxNbayQBgzpSx2CaQMXFBeTLCXwUNCaiJUFJalY1UwGkyCl5meg4/JQ7GYMFPGNi+YKWGbySqvqvZXvsa5HWObV81U133ntdkA8TUDRetPwOMAAAAASUVORK5CYII=","src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAMAAADVLo1KAAAAM1BMVEUAAAATBwfm4NDSvqbDrJReQCj29O/29e/u7OOwgGrY0Lw0HBWGbD2rnVXAknvOfVXYs4hGC5EHAAAAEXRSTlMA/////////////////////xAVQKEAAAGQSURBVHja7ZfRkoMgDEUNJKCJ1f7/13YE2qJTlSidnd31PvTpesrEKTltmit/JWCsRURbnUvO+7ZtfcB3XX1w+GSuRrbeuxeYGesd2XqfgbuvgLnqkH8PWL4Ell6+BU7kCczMZg6Gw2C6UXx4MMYgszGG32AgOA5+Hnkw4a4IP+kElr4/RRbIMsS7IoFJ4PiQb73kmegVuA0Q0TjSk/qGQ0O3E9xAHkdCJOcE7gLwwvenuE0DIESCRI7u9+lLCKczCxHB2ct4CqWE05OLE6ly1cdIHLcPc666o2Jsbe6VK/8nRuOOiq5xPm2bIq8IO6mkmwmk3V3oafu3JV2NmQJlsrlrsXOB3C7nXSUYd8Gen2AsBgcJ2ety8JVcWIoEshTMlcCiAIsCLAsn3AKvmOkaOLZXwLBipiaWZ2D4aJtBNhExvTz8ZJtzM8VtM33Z5pD+mW7YZmamw76Zzm1zsHbDNpdmCl0OXhjkwjbTA0XdbTPV2KbOTDW2qTNTjW0qzVRjm3oz1djmETPV2OZlpj+VByNlIN8Tzr1XAAAAAElFTkSuQmCC"},"crow":{"name":"Crow","body":[8,2],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":14,"h":13},"origin":{"x":6,"y":6}},"idle":{"ms":200,"length":2,"loop":true,"y":13,"frame":{"w":14,"h":13},"origin":{"x":6,"y":6}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAaCAMAAACTisy7AAAACVBMVEUAAAAODAsqJiKI/ONGAAAAA3RSTlMA//9EUNYhAAAANUlEQVR42mNgoCVgxCfHyMiIR44JpywjPp0MjIwMIxEQCGlUpch81MBkZEIOePRowKdzyAAATDEANS1Nw+MAAAAASUVORK5CYII="},"gull":{"name":"Gull","body":[8,2],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":14,"h":13},"origin":{"x":6,"y":6}},"idle":{"ms":200,"length":2,"loop":true,"y":13,"frame":{"w":14,"h":13},"origin":{"x":6,"y":6}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAaCAMAAACTisy7AAAAGFBMVEUAAACgp7zo7O4qIBjw9PT/5oDEzNXx9PSOyTxXAAAACHRSTlMA/////////9XKVDIAAABDSURBVHja5dExEsAwDAJBfMjS/3+cNirkLkXGtDs0IH2ZdTKWJyNi70kzirGpRDcmTxZNkT3dQPk1PEW7oTdJ+4dLPe7/AKq8hHEjAAAAAElFTkSuQmCC"},"dragon":{"name":"Dragon","body":[32,13],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":41,"h":30},"origin":{"x":21,"y":25}},"idle":{"ms":200,"length":4,"loop":true,"y":30,"frame":{"w":41,"h":30},"origin":{"x":21,"y":25},"cols":[0,1,2,1]},"attack":{"ms":120,"length":4,"loop":false,"y":60,"frame":{"w":41,"h":30},"origin":{"x":21,"y":25}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKQAAABaCAMAAAAB8w0aAAAAJFBMVEUAAAA6HhqIaUYSCAgSBwpiQC/YwHDw69Pi2KP/iir09vj/5oCopD8sAAAADHRSTlMA//////////////8JxFAmAAADEklEQVR42u2a3W6sMAyEGf/0lOX937eKYwKoG5LtosY9whe9GsHUThznW6bpjjv+SAB/wCMRmDmyRQERkaoGdilCbC4hgZcjEbMlUgIvRyJN1UZYkzCTlsiwJs0iAaqI5lGOHgmWRxYJ1XJEkiVxj3lB8se/SLkUpPoycuNRYU47m/UzVC4FVuDdxganP7FKnqrNklYjZXcWnCKSy7wgYb1HGZ7FZD5g9zGLlkBJOQy1wScR3zZQhjuMN/goex5LFgOatDWZe/gU02M6dFhz15H9ERQuODX1wDPk1ojCe7zjjjuiXZ0QHYr4yB/aZZ5diDQ0t8FqUkKb5PAmE6MztjTKZMeehSGRlMhBJjPIlKZJjKs2oHlSltauwahqGyOUJshcsQhGVBsrNTpJEbAiMBqBOzPuoHznqL0eBuhWvPRmK5f9GbsB/Q+pCv2STjX8Jvk64jf57FGePfGVq6JTNajma2162HeqdsBv/u6Ux+fCDJfUIpt8h9MdqJrlUpHQ2jeqdhCmYht+k4oQ4mVmZVGVNzmdUzVd9yFqVG2P3+gMv5mw3OTZ4NK7nC5TNd69u0LVCn7z1dYQirpJvoLTGVnBweNzqnbQneE38eDs7TJOhx2LPqNqcEYIRhO/mU9P4CWcrpi0B9Y7dB4YCttq1sgKfxV3KLMp239feSij5Lvr1Wvd5bqDjm1aSSup5lGPa6J7zV/nEaXaUu1Wm8cX8NtV5/Y2nMppTjgfIIOmw84pn9X7ybg7XcdIZaf3GI/eozsH6DEgU/glk6M4Qxpdgnv0dck3kL7jjjvu+F+i+5eCkUK7UHecj8OE6QRnbmLHgUKbMYgg2vg08feFGyxTKl/UKUQiCXewzBCYf3hzStV+LJz7nzg3YJlUYVlN+OgVLt2vXhqwDL1UrQiXuU+4PLqfeELV2rDsmXBZ5j7hvCydwsf8Bix7Kpzn+XLhUkVBtP/KqkbVRgkLCmpCnrFCrD8BRhVOR6IXU7ixgfRFXVDhhh1buGqYULh8mhhWmLFjF9EbKHSix9GF0ytoe6Dwjh/HF2TbHgE3Ac9EAAAAAElFTkSuQmCC"}};
const FACING = 0; const DIRS = 1; const PX_ART = 8;
const IDS = Object.keys(SHEETS);
const NAMES8 = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const NAMES16 = ['E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW', 'N', 'NNE', 'NE', 'ENE'];
const SE = FACING; // the facing used for the Woodland "facing right" frames
export const PX = PX_ART; // map units per art pixel (8, the same as the Woodland sprites; 4 for pieces drawn at double detail)
// Every unit's animations share one frame with one origin (the feet), so swapping animations never jumps.
const BOX = {};
for (const id of IDS) {
  const a = Object.values(SHEETS[id].anims);
  // A mirrored sheet puts the feet at w - x on the flipped facings, so make room either way.
  const both = !!SHEETS[id].mirror;
  const left = Math.max(...a.map((v) => (both ? Math.max(v.origin.x, v.frame.w - v.origin.x) : v.origin.x))); const up = Math.max(...a.map((v) => v.origin.y));
  const right = Math.max(...a.map((v) => (both ? Math.max(v.origin.x, v.frame.w - v.origin.x) : v.frame.w - v.origin.x))); const down = Math.max(...a.map((v) => v.frame.h - v.origin.y));
  const [bw, bh] = SHEETS[id].body;
  BOX[id] = { w: left + right, h: up + down, fx: left, fy: up, ox: left - Math.round(bw / 2), oy: up - bh, bodyW: bw, bodyH: bh };
}
const first = BOX[IDS[0]];
export const OX = first.ox; export const OY = first.oy;
export const SPRITE_W = Math.max(...IDS.map((id) => BOX[id].w)) * PX; export const SPRITE_H = Math.max(...IDS.map((id) => BOX[id].h)) * PX;
const anim = (id, a) => SHEETS[id]?.anims[a === 'attack' && !SHEETS[id].anims.attack ? 'shoot' : a];
const most = (a, k) => Math.max(1, ...IDS.map((id) => anim(id, a)?.[k] || 0));
export const IDLE_MS = most('idle', 'ms'); export const WALK_MS = most('walk', 'ms'); export const ATTACK_MS = most('attack', 'ms');
export const HURT_MS = most('hurt', 'ms'); export const DEATH_MS = most('death', 'ms');
export const IDLE_LEN = most('idle', 'length'); export const WALK_LEN = most('walk', 'length'); export const ATTACK_LEN = most('attack', 'length');
export const HURT_LEN = most('hurt', 'length'); export const DEATH_LEN = most('death', 'length');
export const DIRECTIONS = DIRS;

const IMAGES = {};
const hasDom = typeof Image !== 'undefined' && typeof document !== 'undefined';
/** Resolves when every sheet has loaded; hrefs are ready after this. */
const TEAMS = {}; // player-colour masks, for units that have them
const loadImg = (src) => { const img = new Image(); img.src = src; return img; };
export const ready = hasDom ? Promise.all(IDS.flatMap((id) => {
  IMAGES[id] = loadImg(SHEETS[id].src); const list = [IMAGES[id].decode().catch(() => {})];
  if (SHEETS[id].team) { TEAMS[id] = loadImg(SHEETS[id].team); list.push(TEAMS[id].decode().catch(() => {})); }
  return list;
})) : Promise.resolve();
/** Five steps round a player colour (#rrggbb), dark to light. */
function teamRamp(hex) {
  const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255];
  return [0.5, 0.72, 1, 1.3, 1.6].map((k) => c.map((v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1) * 0.6)));
}
if (hasDom) await ready;

const CACHE = {};
function cut(id, a, dir, i, team = null) {
  const s = anim(id, a); const img = IMAGES[id]; if (!s || !img) return null;
  if (!TEAMS[id]) team = null;
  const key = `${id}|${a}|${dir}|${i}|${team}`; if (CACHE[key]) return CACHE[key];
  const b = BOX[id]; const c = document.createElement('canvas'); c.width = b.w; c.height = b.h;
  // The row for this facing (or the facing it mirrors), and the column for this frame (held poses share one).
  const sh = SHEETS[id]; const names = DIRS === 16 ? NAMES16 : DIRS === 8 ? NAMES8 : ['E']; const rows = sh.rows || names;
  let row = rows.indexOf(names[dir]); let flip = false;
  if (row < 0 && sh.mirror) { row = rows.indexOf(sh.mirror[names[dir]]); flip = true; }
  const col = s.cols ? s.cols[i] : i; const g = c.getContext('2d');
  if (flip) { g.translate(b.fx + s.origin.x, 0); g.scale(-1, 1); g.drawImage(img, col * s.frame.w, s.y + row * s.frame.h, s.frame.w, s.frame.h, 0, b.fy - s.origin.y, s.frame.w, s.frame.h); }
  else g.drawImage(img, col * s.frame.w, s.y + row * s.frame.h, s.frame.w, s.frame.h, b.fx - s.origin.x, b.fy - s.origin.y, s.frame.w, s.frame.h);
  if (team) {
    // Player colour: the mask cut the same way, then its greys painted with the player's ramp.
    const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const mg = m.getContext('2d');
    if (flip) { mg.translate(b.fx + s.origin.x, 0); mg.scale(-1, 1); mg.drawImage(TEAMS[id], col * s.frame.w, s.y + row * s.frame.h, s.frame.w, s.frame.h, 0, b.fy - s.origin.y, s.frame.w, s.frame.h); }
    else mg.drawImage(TEAMS[id], col * s.frame.w, s.y + row * s.frame.h, s.frame.w, s.frame.h, b.fx - s.origin.x, b.fy - s.origin.y, s.frame.w, s.frame.h);
    const px = g.getImageData(0, 0, c.width, c.height); const mk = mg.getImageData(0, 0, c.width, c.height).data; const ramp = teamRamp(team);
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let q = 0; q < mk.length; q += 4) { if (!mk[q + 3]) continue; const st = ramp[Math.max(0, Math.min(4, Math.round((mk[q] - 40) / 50)))]; px.data[q] = st[0]; px.data[q + 1] = st[1]; px.data[q + 2] = st[2]; }
    g.putImageData(px, 0, 0);
  }
  return (CACHE[key] = { canvas: c, url: c.toDataURL() });
}
const pick = (id, a, i) => { const s = anim(id, a); if (!s) return 0; return s.loop ? ((i % s.length) + s.length) % s.length : Math.max(0, Math.min(i, s.length - 1)); };

export const unitIds = () => IDS.slice();
export const hasSprite = (id) => !!SHEETS[id];
/** A unit's name and notes: map.water (rides the water: a ship or a sea creature, with rise and dive), map.flying (hovers above its shadow), and for pieces their spots (map.flag, map.smoke, map.glow: [x, y] art pixels from the foot, y negative going up). */
export const unitInfo = (id) => ({ name: SHEETS[id]?.name, map: { ...(SHEETS[id]?.info || {}), team: !!SHEETS[id]?.team } });
export const animLen = (id, a) => anim(id, a)?.length || 0;
/** Any animation by name and facing (0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE; a side-view module has only 0, facing right): idle and walk loop, the others hold on their last frame. */
// Every href takes an optional last argument, team: a player's colour (#rrggbb) for units with
// player colours (unitInfo(id).map.team); others ignore it.
export function dirHref(id, a, dir, i, team) { return cut(id, a, ((dir % 8) + 8) % 8, pick(id, a, i), team)?.url || null; }
export function animHref(id, a, i, team) { return dirHref(id, a, SE, i, team); }
export const idleHref = (id, step, team) => animHref(id, 'idle', step, team);
export const walkHref = (id, i, team) => animHref(id, 'walk', i, team);
export const attackHref = (id, i, team) => animHref(id, 'attack', i, team);
export const hurtHref = (id, i, team) => animHref(id, 'hurt', i, team);
/** Death plays once and holds on its last frame (the corpse). */
export const deathHref = (id, i, team) => animHref(id, 'death', i, team);
/** Sea creatures only: bursting up out of the waves, and diving back under (null for others). */
export const riseHref = (id, i, team) => (anim(id, 'rise') ? animHref(id, 'rise', i, team) : null);
export const diveHref = (id, i, team) => (anim(id, 'dive') ? animHref(id, 'dive', i, team) : null);
/** Every facing-right frame, built up front (the Woodland modules did this at start-up). */
export function buildSprites() {
  const out = {};
  for (const id of IDS) { out[id] = {}; for (const a of Object.keys(SHEETS[id].anims).map((k) => (k === 'shoot' ? 'attack' : k))) out[id][a] = Array.from({ length: animLen(id, a) }, (_, i) => animHref(id, a, i)); }
  return out;
}
/** One frame as rows of CSS colours (null where empty), for a game that paints its own pixels. */
export function framePixels(id, a, i = 0, dir = SE) {
  const f = cut(id, a, dir, pick(id, a, i)); if (!f) return null;
  const { width: w, height: h } = f.canvas; const d = f.canvas.getContext('2d').getImageData(0, 0, w, h).data;
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => { const k = (y * w + x) * 4; return d[k + 3] ? `rgba(${d[k]},${d[k + 1]},${d[k + 2]},${(d[k + 3] / 255).toFixed(3)})` : null; }));
}
/** A unit's frame size in screen pixels and where its body sits inside it (in art pixels). */
export function dims(id) { const b = BOX[id]; return { w: b.w * PX, h: b.h * PX, ox: b.ox, oy: b.oy, px: PX, bodyW: b.bodyW, bodyH: b.bodyH }; }
/** The facing for a move (or the line to a target) of dx, dy screen pixels on a 2:1 isometric ground; -1 for no move. Pass flat = true on a top-down or side-on map. */
export function directionFor(dx, dy, flat = false) {
  if (!dx && !dy) return -1;
  return ((Math.round(Math.atan2(flat ? dy : dy * 2, dx) / (Math.PI / 4)) % 8) + 8) % 8;
}
