import { exitOpening } from '../rescue.js';

export const CRYSTAL_HATCH_COLORS = Object.freeze({
  '#402421': '#21243d', '#8e4d32': '#39466a', '#593126': '#254561',
  '#d2985c': '#a1e2ed', '#452521': '#315377', '#b9794b': '#71b9d1',
  '#895034': '#49648a', '#593b32': '#252d4a', '#ebab78': '#b0c9eb', '#d99a68': '#6eaabf',
  '#b57c58': '#7e9bc6', '#18393a': '#15283e', '#21666a': '#347b9c',
  '#78bfab': '#9af7ee', '#142628': '#1b2840', '#d38c57': '#8ed6e7',
  '#663629': '#274561', '#d9a274': '#7da0c3',
});

// Draw around the same aperture used by the rescue animation. The stationary
// facets and the shutters never change the landing or rescue coordinates.
export function paintCrystalExit(rect, tick, exit, closed) {
  const opening = exitOpening(exit);
  const x = opening.x, y = exit.y;
  const scale = exit.compact ? .56 : 1;
  const shape = (color, dx, dy, w, h = 1) => {
    const row = y + Math.round(dy * scale);
    const bottom = y + Math.round((dy + h) * scale);
    rect(color, x + dx, row, w, Math.max(1, bottom - row));
  };
  for (const [dy, left, right] of [[-25, -5, 6], [-23, -8, 10], [-21, -11, 12], [-18, -14, 14], [-13, -15, 15]]) {
    shape('#283250', left, dy, right - left, Math.min(7, -dy));
    shape('#798bc2', left, dy, 3, 5);
    shape('#5066a0', right - 4, dy, 3, 6);
  }
  shape('#3b507b', -13, -12, 27, 12);
  for (const [side, light] of [[-1, '#aafff4'], [1, '#7ce2eb']]) {
    const dx = side < 0 ? -12 : 7;
    shape('#327d9e', dx, -14, 5, 13);
    shape('#57bccd', dx + 1, -17, 3, 13);
    shape(light, dx + 2, -19 - (side > 0 ? 2 : 0), 1, 13);
    shape('#2c597b', dx - 1, -4, 7, 4);
  }
  rect(closed ? '#202947' : '#102734', opening.left, opening.top,
    opening.right - opening.left, y - opening.top);
  if (closed) {
    shape('#3d517c', -6, -14, 6, 12);
    shape('#304264', 0, -14, 6, 12);
    shape('#8aa8ce', -6, -13, 12, 1);
    shape('#a9c8ef', -1, -10, 2, 4);
    shape('#1d243d', -1, -5, 2);
  } else {
    shape('#267c92', -6, -14, 1, 11);
    shape('#45c0c5', 5, -12, 1, 9);
    shape(Math.floor(tick / 13) % 2 ? '#65e6df' : '#3294a9', -4, -5, 8, 2);
  }
  shape('#668cbb', -10, -2, 20, 2);
}
