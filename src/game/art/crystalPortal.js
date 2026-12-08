import { exitOpening } from '../rescue.js';

export const CRYSTAL_HATCH_COLORS = Object.freeze({
  '#402421': '#21243d', '#8e4d32': '#39466a', '#593126': '#254561',
  '#d2985c': '#a1e2ed', '#452521': '#315377', '#b9794b': '#71b9d1',
  '#895034': '#49648a', '#593b32': '#252d4a', '#ebab78': '#b0c9eb', '#d99a68': '#6eaabf',
  '#b57c58': '#7e9bc6', '#18393a': '#15283e', '#21666a': '#347b9c',
  '#78bfab': '#9af7ee', '#142628': '#1b2840', '#d38c57': '#8ed6e7',
  '#663629': '#274561', '#d9a274': '#7da0c3',
});

const QUARTZ = [
  { face: '#657bb6', lit: '#c4e6f4', edge: '#405482' },
  { face: '#8797c9', lit: '#e1efff', edge: '#526894' },
  { face: '#51799e', lit: '#9cd6dd', edge: '#354d77' },
];
const FLICKER = [1, 0, 0, 2, 1, 0, 1, 0, 0, 2, 0];

function drawSconce(shape, center, side, tick) {
  shape('#242e4d', center - 2, -10, 5, 6);
  shape('#60729a', center - 1, -8, 2, 5);
  shape('#354c73', center - 2, -4, 5, 3);
  shape('#83abc7', center - 2, -4, 5);
  // A fixed faceted tip, lit a little differently on each side.
  shape('#a6bdea', center, -20, 1);
  shape('#b0c9ef', center - 1, -19, 3);
  shape('#688bbd', center - 1, -18, 3, 8);
  shape('#99beea', center - 1, -17, 1, 6);
  shape('#d3f0ff', center, -18, 1, 4);
  shape('#4e6698', center + 1, -16, 1, 5);
  const phase = FLICKER[(Math.floor(tick / 7) + (side < 0 ? 0 : 4)) % FLICKER.length];
  if (!phase) return;
  shape('#f4fdff', center, -18, 1, 3);
  shape('#d2f5ff', center + side * 3, -20, 1);
  if (phase === 2) {
    shape('#b6e9fa', center - side * 3, -16, 1);
    shape('#c9faff', center, -23, 1);
  }
}

// Draw around the same aperture used by the rescue animation. Only the two
// sconces flicker: masonry, recess and shutters are stable between frames.
export function paintCrystalExit(rect, tick, exit, closed) {
  const opening = exitOpening(exit);
  const x = opening.x, y = exit.y;
  const scale = exit.compact ? .56 : 1;
  const shape = (color, dx, dy, w, h = 1) => {
    const row = y + Math.round(dy * scale);
    const bottom = y + Math.round((dy + h) * scale);
    rect(color, x + dx, row, w, Math.max(1, bottom - row));
  };
  const block = (dx, dy, w, h, tone) => {
    const { face, lit, edge } = QUARTZ[tone];
    shape(edge, dx, dy, w, h);
    shape(face, dx + 1, dy + 1, w - 2, h - 2);
    shape(lit, dx + 1, dy, w - 2);
    shape(lit, dx + 1, dy + 1, 1);
  };

  // Backing makes the stepped arch a continuous, high-contrast silhouette.
  shape('#1d2c49', -11, -17, 22, 17);
  shape('#1d2c49', -10, -21, 20, 6);
  shape('#1d2c49', -7, -24, 14, 5);
  for (const [i, dy] of [-16, -11, -6].entries()) {
    block(-11, dy, 5, 5, i % 2 ? 2 : 0);
    block(6, dy, 5, 5, i % 2 ? 0 : 2);
  }
  block(-10, -20, 5, 5, 0);
  block(5, -20, 5, 5, 2);
  block(-8, -23, 6, 5, 2);
  block(2, -23, 6, 5, 0);
  block(-3, -25, 6, 7, 1);

  rect(closed ? '#202947' : '#102734', opening.left, opening.top,
    opening.right - opening.left, y - opening.top);
  if (closed) {
    // Fit both leaves to the arch rather than the top of the rescue aperture.
    shape('#4a607f', -6, -18, 6, 16);
    shape('#354d71', 0, -18, 6, 16);
    shape('#7998bb', -6, -18, 12);
    shape('#a9c8ef', -1, -12, 2, 7);
    shape('#283859', -1, -5, 2);
  } else {
    shape('#29526c', -6, -14, 1, 11);
    shape('#3b6b85', 5, -14, 1, 11);
  }
  block(-12, -3, 8, 3, 2);
  block(4, -3, 8, 3, 0);
  shape('#788eb2', -4, -2, 8);
  shape('#475c7c', -4, -1, 8);

  for (const side of [-1, 1]) drawSconce(shape, side * 16, side, tick);
}
