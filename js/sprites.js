// Upright walking warrior sprites: Marquise cats, Eyrie birds and squat
// Alliance woodlanders. Each has two walk frames (a: stride, b: passing),
// drawn facing right on a 40 x 48 grid in a clean outlined vector style.

const INK = '#2e2618';
const O = `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"`;

function cat(f) {
  const legs = f === 'a'
    ? `<path d="M17 36 L13 45" /><path d="M23 36 L27 45" />`
    : `<path d="M18 36 L19 45.5" /><path d="M22 36 L21 45.5" />`;
  const feet = f === 'a'
    ? `<ellipse cx="12.5" cy="45.6" rx="2.6" ry="1.5" fill="#c9611f" ${O}/><ellipse cx="28" cy="45.6" rx="2.6" ry="1.5" fill="#c9611f" ${O}/>`
    : `<ellipse cx="19.5" cy="46" rx="2.6" ry="1.5" fill="#c9611f" ${O}/><ellipse cx="22" cy="46" rx="2.6" ry="1.5" fill="#c9611f" ${O}/>`;
  const arm = f === 'a' ? `<path d="M24 26 Q28 29 29 33" />` : `<path d="M24 26 Q26 30 25 34" />`;
  return `
  <path d="M13 31 Q4 29 5 19 Q5 15 8 15" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
  <path d="M13 31 Q4 29 5 19 Q5 15 8 15" fill="none" stroke="#e0782f" stroke-width="3" stroke-linecap="round"/>
  <g stroke="${INK}" stroke-width="5.6" stroke-linecap="round" fill="none">${legs}</g>
  <g stroke="#c9611f" stroke-width="3.4" stroke-linecap="round" fill="none">${legs}</g>
  ${feet}
  <ellipse cx="20" cy="29" rx="8.5" ry="9" fill="#e0782f" ${O}/>
  <ellipse cx="22.5" cy="30.5" rx="4.2" ry="6" fill="#f8d2a8"/>
  <g stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none">${arm}</g>
  <g stroke="#e0782f" stroke-width="3" stroke-linecap="round" fill="none">${arm}</g>
  <path d="M13.5 12 L14.5 3 L20.5 8.5Z" fill="#e0782f" ${O}/><path d="M21.5 8 L28.5 3 L28.5 12Z" fill="#e0782f" ${O}/>
  <path d="M15.5 10 L16 6 L18.6 8.6Z M24 8.2 L27 6 L27 10Z" fill="#f2a6a0"/>
  <circle cx="21.5" cy="15" r="8" fill="#e0782f" ${O}/>
  <ellipse cx="24.5" cy="18" rx="4.5" ry="3.2" fill="#f8d2a8"/>
  <path d="M17 9.5 L18 12.5 M21 8 L21 11.5" stroke="#b9531a" stroke-width="1.2"/>
  <circle cx="20.5" cy="14.2" r="1.25" fill="${INK}"/><circle cx="26" cy="14.2" r="1.25" fill="${INK}"/>
  <path d="M27.6 16.6 L29.4 16.4 L28.4 17.8Z" fill="#d9607a"/>
  <path d="M29 18.5 L33 18 M29 19.5 L33 20.5" stroke="${INK}" stroke-width=".6"/>`;
}

function bird(f) {
  const legs = f === 'a'
    ? `<path d="M17 37 L14 45 L11.5 46 M14 45 L16 46.5" /><path d="M23 37 L26 45 L28.5 46 M26 45 L24.5 46.6" />`
    : `<path d="M19 37 L19 45.5 L16.5 46.5 M19 45.5 L21 46.6" /><path d="M21.5 37 L22 45.5 L24.5 46.5" />`;
  const wing = f === 'a'
    ? `<path d="M15 23 Q10 30 14 37 Q19 33 19 26Z" fill="#2c5599" ${O}/>`
    : `<path d="M15 23 Q12 31 17 37 Q20 32 19 26Z" fill="#2c5599" ${O}/>`;
  return `
  <path d="M12 33 L4 38 L6 33 L2 32 L11 29Z" fill="#2c5599" ${O}/>
  <g stroke="#e9a23b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${legs}</g>
  <ellipse cx="20" cy="28" rx="9.5" ry="10.5" fill="#3b6fc4" ${O}/>
  <ellipse cx="23" cy="30" rx="5" ry="7" fill="#cfe0f6"/>
  ${wing}
  <path d="M18 7 Q17 2 20.5 1 Q20 4 22 6 Q23 2 26.5 2.5 Q24 5 24.5 8Z" fill="#2c5599" ${O}/>
  <circle cx="22" cy="13" r="7.2" fill="#3b6fc4" ${O}/>
  <path d="M28.5 11.5 L35.5 14 L28.5 16.5Z" fill="#f2b33d" ${O}/>
  <circle cx="24.5" cy="12" r="2.4" fill="#fff" ${O}/><circle cx="25.2" cy="12" r="1.1" fill="${INK}"/>`;
}

function ally(f) {
  const legs = f === 'a'
    ? `<path d="M16 39 L13.5 45.5" /><path d="M24 39 L26.5 45.5" />`
    : `<path d="M18 39 L18.5 46" /><path d="M22 39 L21.5 46" />`;
  const spear = f === 'a' ? `<path d="M32 18 L28 46" />` : `<path d="M31 18 L29.5 46" />`;
  const tip = f === 'a' ? `<path d="M32 18 L31 12.5 L34.5 17.5Z" fill="#c9c4b5" ${O}/>` : `<path d="M31 18 L31 12.5 L33.8 18Z" fill="#c9c4b5" ${O}/>`;
  return `
  <g stroke="${INK}" stroke-width="3.6" stroke-linecap="round" fill="none">${spear}</g>
  <g stroke="#8a5a2b" stroke-width="2" stroke-linecap="round" fill="none">${spear}</g>
  ${tip}
  <g stroke="${INK}" stroke-width="5.8" stroke-linecap="round" fill="none">${legs}</g>
  <g stroke="#6b4a2b" stroke-width="3.6" stroke-linecap="round" fill="none">${legs}</g>
  <path d="M8 40 Q7 27 20 26 Q33 27 32 40 Q20 44 8 40Z" fill="#3fa34d" ${O}/>
  <path d="M14 30 L26 30 L25 38 L15 38Z" fill="#2e7d3a" opacity=".55"/>
  <circle cx="12.5" cy="12.5" r="3.6" fill="#a8835a" ${O}/><circle cx="27.5" cy="12.5" r="3.6" fill="#a8835a" ${O}/>
  <path d="M10 25 Q9 12 20 11 Q31 12 30 25 Q20 29 10 25Z" fill="#2e7d3a" ${O}/>
  <ellipse cx="21.5" cy="20" rx="6.2" ry="5" fill="#d9b98c" ${O}/>
  <circle cx="19.5" cy="19.2" r="1.15" fill="${INK}"/><circle cx="24" cy="19.2" r="1.15" fill="${INK}"/>
  <circle cx="22.3" cy="21.8" r="1" fill="#6b4a2b"/>
  <g stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M27 31 L30.5 30" /></g>
  <g stroke="#3fa34d" stroke-width="3" stroke-linecap="round"><path d="M27 31 L30.5 30" /></g>`;
}

const DRAW = { marquise: cat, eyrie: bird, alliance: ally };
export const SPRITE_SYMBOLS = Object.entries(DRAW).flatMap(([f, fn]) => ['a', 'b'].map((fr) => `<symbol id="s-${f}-${fr}" viewBox="0 0 40 48" overflow="visible">${fn(fr)}</symbol>`)).join('');
export const hasSprite = (f) => !!DRAW[f];
