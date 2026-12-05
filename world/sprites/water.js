// World map water sprites from the Sprite Forge 3D (accipiter117/Atlas, forge/voxel). Original art, MIT.
// Generated: edit the units in the Sprite Forge 3D and export again, not this file.
// A drop-in for the Woodland sprite modules: the same API and unit ids, facing right (the south-east view, one facing: mirror it for facing left).
// The sheets are PNGs embedded below; frames are cut out once the images have loaded (await ready).

const SHEETS = {"sedna-whirlpool":{"name":"The Sedna whirlpool","body":[58,10],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":75,"h":36},"origin":{"x":39,"y":17}},"idle":{"ms":200,"length":8,"loop":true,"y":36,"frame":{"w":75,"h":36},"origin":{"x":39,"y":17},"cols":[0,1,2,3,4,5,4,2]}},"src":"data:image/png;base64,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"},"bridge-wood-h":{"name":"Plank bridge (left to right)","body":[30,6],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":36,"h":16},"origin":{"x":18,"y":10}},"idle":{"ms":200,"length":1,"loop":true,"y":16,"frame":{"w":36,"h":16},"origin":{"x":18,"y":10}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAgCAMAAABNTyq8AAAAD1BMVEUAAAATBwc0HBVeQCiGbD3tKWk/AAAABXRSTlMA/////xzQJlIAAABfSURBVHja7ZJRCsAwCEPri/c/89Buq370f4yGkkgaUMExPgvboWYABFK8FEuDkjK9cAmPAnlErYdccg8O0RR66OnlZMUttR1rVBrXwWVzxSytGSW1eH4U4+Dc0//v6QL5eALl5/alqwAAAABJRU5ErkJggg=="},"bridge-wood-h-snow":{"name":"Plank bridge (left to right) (snow)","body":[30,6],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":36,"h":16},"origin":{"x":18,"y":10}},"idle":{"ms":200,"length":1,"loop":true,"y":16,"frame":{"w":36,"h":16},"origin":{"x":18,"y":10}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAgCAMAAABNTyq8AAAAGFBMVEUAAACpuMt/j6bT3ejq8PYTBwdeQCg0HBWajqYgAAAACHRSTlMA/////////9XKVDIAAABjSURBVHja7ZJRCsAgDENN2uj9bzyqMuvYAcYwyKONQfvRUj4rMNQJ3CXBnLHQ4NS0Ugpu/jjwYH4rnFchhVTNzL0F20at79REQhKpNsnONLhqdJJ6qc1IqcVxkYyjs0//36cLvisFFQsVh1wAAAAASUVORK5CYII="},"bridge-wood-v":{"name":"Plank bridge (front to back)","body":[10,15],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":19,"h":33},"origin":{"x":9,"y":19}},"idle":{"ms":200,"length":1,"loop":true,"y":33,"frame":{"w":19,"h":33},"origin":{"x":9,"y":19}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAABCCAMAAACCXB2sAAAAElBMVEUAAAATBwdeQCg0HBWGbD2rnVUDhDteAAAABnRSTlMA//////96eeD+AAAAbklEQVR42u2S2wqAQAhEHZ3+/5dDhMoLFEEPwc7Dggcvo6zIJ8LxnEgBQJFQyNCY4crAjWRmkdZrSbvvp1R1PymP5OilMLdSZjzv56gwDv1iXxv27TM4eK615rcv9/MIGFiaIREA8netP7n+5Gvtea8Dmwfgk2UAAAAASUVORK5CYII="},"bridge-wood-v-snow":{"name":"Plank bridge (front to back) (snow)","body":[10,15],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":19,"h":33},"origin":{"x":9,"y":19}},"idle":{"ms":200,"length":1,"loop":true,"y":33,"frame":{"w":19,"h":33},"origin":{"x":9,"y":19}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAABCCAMAAACCXB2sAAAAG1BMVEUAAACpuMvq8PZ/j6bT3egTBwdeQCj7/f80HBU5m5YqAAAACXRSTlMA//////////83ApvUAAAAW0lEQVR42u3SwQqAMAwD0DVNav//i2UKuqInwYO4HAp9lJ7S2iuxY5wEczdYIZAkzE9TLADAYkJHG82wncEvhp//CzKQqdFSLqWK9U26sRit7Uuhb2Z2cnbycVZTMQVPND68FAAAAABJRU5ErkJggg=="},"bridge-stone-h":{"name":"Stone bridge (left to right)","body":[30,8],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":36,"h":19},"origin":{"x":18,"y":12}},"idle":{"ms":200,"length":1,"loop":true,"y":19,"frame":{"w":36,"h":19},"origin":{"x":18,"y":12}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAmCAMAAACbFsmhAAAAElBMVEUAAABqY11KQ0CmpJuKhXrDwbxlQrK2AAAABnRSTlMA//////96eeD+AAAAb0lEQVR42u2SOQ7AIAwE2cP//3LEHYhSJwVTLdoRGMkp/R6QAEm+9RnZkm0X9ymothN4uRKtl6SIcEROBmAPy2GpFJ3iK7xIs72Tj7w9tw804DpTGaHNPCKGxFqQ7E6PmFIi22/JPabDWd+zvp9wAXNdBfMcmEe9AAAAAElFTkSuQmCC"},"bridge-stone-h-snow":{"name":"Stone bridge (left to right) (snow)","body":[30,8],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":36,"h":19},"origin":{"x":18,"y":12}},"idle":{"ms":200,"length":1,"loop":true,"y":19,"frame":{"w":36,"h":19},"origin":{"x":18,"y":12}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAmCAMAAACbFsmhAAAAHlBMVEUAAACpuMt/j6bq8PbT3ej7/f+mpJuKhXpqY11KQ0BTYXfcAAAACnRSTlMA////////////fokUVgAAAHVJREFUeNrtkkESxCAIBB2cFfj/h1PiYkxSOe8e7IvotHChlL8HIoCIyFveqWStJBnuU4jsyqUl4ndN8D0AkNPipz+m1cYleuEuBaqqc1wXZRk34htcJWtNVc0s07M0T8lH4O7pZGmnVDyYxVqWzV7fvb4/4QADQAmfRo06CAAAAABJRU5ErkJggg=="},"bridge-stone-v":{"name":"Stone bridge (front to back)","body":[12,14],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":19,"h":32},"origin":{"x":9,"y":18}},"idle":{"ms":200,"length":1,"loop":true,"y":32,"frame":{"w":19,"h":32},"origin":{"x":9,"y":18}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAABACAMAAADPlLynAAAAElBMVEUAAACKhXpKQ0BqY13DwbympJv0WUJIAAAABnRSTlMA//////96eeD+AAAAUklEQVR42u3SMQrAMAxDUUuu7n/l4qSDaJeQUkghf8vDZLEjvgjMijQ6AEkCaKYX1ug+p8H/tLKl5ueynlW6XWRGPC2I7IvzZbIXP2rf376/sU76rQZFHTAUIgAAAABJRU5ErkJggg=="},"bridge-stone-v-snow":{"name":"Stone bridge (front to back) (snow)","body":[12,14],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":19,"h":32},"origin":{"x":9,"y":18}},"idle":{"ms":200,"length":1,"loop":true,"y":32,"frame":{"w":19,"h":32},"origin":{"x":9,"y":18}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAABACAMAAADPlLynAAAAHlBMVEUAAACpuMt/j6bq8PbT3ej7/f9qY12mpJuKhXpKQ0CDB6X+AAAACnRSTlMA////////////fokUVgAAAFxJREFUeNrt0s0KgEAIRlGdz/x5/xeOLEiohQy0COYuD+gsRqIv4sFHYxQCCwCI3Chb0pQxIC/WnUVvtmfdfV1Tm39XzTzTKHZRsfCnUbhmUT8zzuhHrftb99drB4FAB+mqMFn5AAAAAElFTkSuQmCC"},"jetty-h":{"name":"Jetty (sideways)","body":[38,6],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":28,"h":17},"origin":{"x":5,"y":10}},"idle":{"ms":200,"length":1,"loop":true,"y":17,"frame":{"w":28,"h":17},"origin":{"x":5,"y":10}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAiCAMAAAB7o0l7AAAAD1BMVEUAAAATBwdeQCg0HBWGbD25lG6UAAAABXRSTlMA/////xzQJlIAAABUSURBVHja7ZExDsAgDAOxzf/fjBIPRIWBiQ6th0PkFCWI1l4LFhZHAErCrC7SSeUhSdOyO6TJKrPTZZNPSZc3nYolYhSEYN3YN2jy9J2fyf/ZtzMAXkkCO/CqSJMAAAAASUVORK5CYII="},"jetty-h-snow":{"name":"Jetty (sideways) (snow)","body":[38,6],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":28,"h":17},"origin":{"x":5,"y":10}},"idle":{"ms":200,"length":1,"loop":true,"y":17,"frame":{"w":28,"h":17},"origin":{"x":5,"y":10}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAiCAMAAAB7o0l7AAAAGFBMVEUAAACpuMvq8PZ/j6ZeQCjT3eg0HBUTBwcUY2XLAAAACHRSTlMA/////////9XKVDIAAABcSURBVHja7ZHLDoAgDATZlu3+/x8bHoYqdz3oHAbCpEkTSnkNbE7N4I5uH86tkjQG2xEAsCptMi/MEWbs78NG3iPtdFwmVUPuigg51JwWKpKaYzmjzR/k/+ynOQC5bgOVOwYX8gAAAABJRU5ErkJggg=="},"jetty-v":{"name":"Jetty (towards the viewer)","body":[10,4],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":18,"h":21},"origin":{"x":9,"y":8}},"idle":{"ms":200,"length":1,"loop":true,"y":21,"frame":{"w":18,"h":21},"origin":{"x":9,"y":8}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAAqCAMAAACJOfulAAAAElBMVEUAAAATBwdeQCg0HBWGbD2rnVUDhDteAAAABnRSTlMA//////96eeD+AAAARklEQVR42u2RMQ7AIAzEkpz5/5cRZUnKghBLpXq0zkMUs+v4JJt4kGdFgLIKGoS8rmAJ2QnbRjhVWWlkNTTpfdCX+N9xTgcyJwIFVCeIhAAAAABJRU5ErkJggg=="},"jetty-v-snow":{"name":"Jetty (towards the viewer) (snow)","body":[10,4],"info":{"water":false,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":18,"h":21},"origin":{"x":9,"y":8}},"idle":{"ms":200,"length":1,"loop":true,"y":21,"frame":{"w":18,"h":21},"origin":{"x":9,"y":8}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAAqCAMAAACJOfulAAAAGFBMVEUAAACpuMt/j6bq8PbT3eg0HBUTBwdeQCh0qbClAAAACHRSTlMA/////////9XKVDIAAABISURBVHja7ZE5CsBADAOtw9r//ziQymS7sE0gUw4SCFR1HJAkOI1sW9NBstRTWZKMR+p2mzpTzNpSaS3bnTE/CMnUN/nveM8FuOsCZfc6gMwAAAAASUVORK5CYII="},"fishing-boat-white":{"name":"Fishing boat (white sail)","body":[14,10],"info":{"water":true,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":23,"h":21},"origin":{"x":11,"y":15}},"idle":{"ms":200,"length":4,"loop":true,"y":21,"frame":{"w":23,"h":21},"origin":{"x":11,"y":15},"cols":[0,1,2,1]}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEUAAAAqCAMAAADS8WaUAAAAHlBMVEUAAADY0LzDrJT19O/u7OOwgGoTBwc0HBVeQCj///9VAIP0AAAACnRSTlMA//////////+mbD79BgAAAK5JREFUeNrtlNEKwyAMRU2q1/j/PzxiV5itwdmUwcDzsIdLOLg+nBAWQ4ifkGyRk1fCMcZI6QkLL8uZRESUHBYouf7ivkQkvxFxaRRkkXzfUqDP0Rc5/lEIpQDOz7JY/CDqzN2McH83os79Shv1Nudt2sLfzpPn/2DRevO13kbU69xa9noLkJpzI+r4YFzvufmIt0ADjmHUj/Pa6faNe7zbehtRr/P12qz33Lw48wLOuwkgZdqe/QAAAABJRU5ErkJggg=="},"fishing-boat-red":{"name":"Fishing boat (red sail)","body":[14,10],"info":{"water":true,"flying":false},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":23,"h":21},"origin":{"x":11,"y":15}},"idle":{"ms":200,"length":4,"loop":true,"y":21,"frame":{"w":23,"h":21},"origin":{"x":11,"y":15},"cols":[0,1,2,1]}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEUAAAAqCAMAAADS8WaUAAAAHlBMVEUAAACjJit1Fy3SlHHKUzxECyQTBwc0HBVeQCj///+dVbw2AAAACnRSTlMA//////////+mbD79BgAAAK5JREFUeNrtlNEKwyAMRU2q1/j/PzxiV5itwdmUwcDzsIdLOLg+nBAWQ4ifkGyRk1fCMcZI6QkLL8uZRESUHBYouf7ivkQkvxFxaRRkkXzfUqDP0Rc5/lEIpQDOz7JY/CDqzN2McH83os79Shv1Nudt2sLfzpPn/2DRevO13kbU69xa9noLkJpzI+r4YFzvufmIt0ADjmHUj/Pa6faNe7zbehtRr/P12qz33Lw48wLOuwkgZdqe/QAAAABJRU5ErkJggg=="},"water-mill":{"name":"Water mill","body":[30,19],"info":{"water":false,"flying":false,"smoke":[[11,5]]},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":31,"h":34},"origin":{"x":19,"y":22}},"idle":{"ms":200,"length":4,"loop":true,"y":34,"frame":{"w":31,"h":34},"origin":{"x":19,"y":22},"cols":[0,1,0,1]}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD4AAABECAMAAADupnbRAAAANlBMVEUAAACXXkfGtpK0jWfa1buWdjbHu3/v7eO6qFBsRSM/HhMTBwdeQCg0HBUqIBhap8irnVWGbD1oC2eNAAAAEnRSTlMA//////////////////////9ewYY+AAABVElEQVR42u2W3W6DMAxGCUmaHzvOeP+XnUhRS9c1Hw67WmshcfHp2AZEdKbp/5Qxp+jZnuCtc/PwfO+tm+0o7i+XEKMxJg3iIV4rpWRP4DFGZ4d23yr4lPP48OBzTnkUb8NV41OM8QeuWn7Hh3V37fcnLmXjfcrG6nEO3Dp4Y6weD7xejgpZO4C3clxIj4u06YULkx6XWmvDyxeXtryWrrXSXMpCbfoAvZasw0n54Dt8pYlk0r04ueFE7a78Ye8dtj7qA0N2LWTsxLt2EBk/ruUM/Kl3LHA8o7hvFyAGdtGPgV2guG8XSD6AXSD5AHYB465dIPkAdoHkA9gFiIFdQPkAdgHlA9gFkg9gF0g+gF0g+QB2scXB8W8xsAsU9+3iHi8bbhR2sYt54VfxK7t4iOlZPoBdPODMz/IB7OKAfAC7OCAfwC6OyAewiwPyAeziIx9/U99Vbylz5/bLKQAAAABJRU5ErkJggg=="},"water-mill-snow":{"name":"Water mill (snow)","body":[30,19],"info":{"water":false,"flying":false,"smoke":[[11,5]]},"anims":{"walk":{"ms":200,"length":1,"loop":true,"y":0,"frame":{"w":31,"h":34},"origin":{"x":19,"y":22}},"idle":{"ms":200,"length":4,"loop":true,"y":34,"frame":{"w":31,"h":34},"origin":{"x":19,"y":22}}},"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHwAAABECAMAAAB06aFMAAAAOVBMVEUAAACpuMt/j6bq8PbT3ej7/f+0jWfa1buXXkc/HhNsRSO6qFATBwdeQCg0HBXv7eMqIBhap8jGtpLyuiQ/AAAAE3RSTlMA////////////////////////Pj/cLQAAAZJJREFUeNrtmMuOgzAMAHFsIGyTEPb/P3YVlqppVWxayc4lVqUeRtFAoA9mGPq0H3AN3UjN7DSO2OjcCaZ5Ju/bnDYiovceGu35/wCY7z3d3WWM77vHie9ycK6dfHGWW/+060jLsiyGXy/t3MPwc7vdarnt5z3EBIe/uCdreVwjlA0g7ydr+RrLaw4pTJO5fJ8ZCazlOe9nnmLCEIzledu2XZ5GhF1u6962LfymNJIrcnN3mYxUrrnlBa/kBBBCyIPl7Xb35+Tc/m76k/rwH0dh/HciVwdg7a42IDdxH/7+9NSnT58mZUIX80+IqlgoE5pYKBO6mC8TqlgqE6pYKhPKmC0TqlgqE6pYKhOqWCgTqlgsE6pYLBOqWCoTqlgqE3e88vi71VKZOPA6I4dnPJMfq+O78iCUiQ8wcDg69wbzZaLC5RGaXc3heMj9B2WiwuWbObCrOYyU4ASflYknDEV+jh0Iq8Nr9hDKxMuxcfjz1WKZqDCBgAOLw/vsIZQJVXyhTKjiK2VCFV8oE6q4Tx/F+QMOQ0EorOw9dQAAAABJRU5ErkJggg=="}};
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
