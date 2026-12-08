import { paintCave, paintExitPortal } from '../game/cave.js';
import { paintLemming } from '../game/sprites.js';

// One logical grid for the whole illustration, not a resampled painting.
export const COVER_WIDTH = 320;
export const COVER_HEIGHT = 180;

const ledges = [
  { start: 0, end: 42, y: 120 },
  { start: 42, end: 81, y: 121, continuous: true },
  { start: 81, end: 103, y: 120, continuous: true },
  { start: 103, end: 119, y: 125 },
  { start: 119, end: 134, y: 132, continuous: true },
  { start: 134, end: 168, y: 143 },
  { start: 168, end: 196, y: 144, continuous: true },
  { start: 196, end: 213, y: 139 },
  { start: 213, end: 229, y: 130 },
  { start: 229, end: 264, y: 126, continuous: true },
  { start: 264, end: 292, y: 127, continuous: true },
  { start: 292, end: 320, y: 126, continuous: true },
  { start: 0, end: 30, y: 76, bottom: 86 },
  { start: 12, end: 47, y: 79, bottom: 88 },
  { start: 279, end: 320, y: 89, bottom: 103 },
];

const rectAt = (rect, x, y, scale) =>
  (color, dx, dy, w, h) => rect(color, x + dx * scale, y + dy * scale, w * scale, h * scale);

function crystal(draw, height, cool) {
  const [base, face, edge] = cool ? ['#23595d', '#429489', '#8ee2bb'] : ['#513771', '#8757ae', '#d2a8e6'];
  draw(base, -3, -height + 4, 7, height - 4);
  draw(face, -2, -height + 3, 5, height - 4);
  draw(face, -1, -height + 1, 3, 3);
  draw(edge, 0, -height, 2, 2);
  draw(edge, -1, -height + 3, 1, height - 6);
}

export function paintDesktopCover(ctx) {
  ctx.imageSmoothingEnabled = false;
  paintCave(ctx, COVER_WIDTH, COVER_HEIGHT, ledges, 816, 'cave');
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  crystal(rectAt(rect, 18, 76, 1), 11, false);
  crystal(rectAt(rect, 30, 76, 1), 7, false);
  crystal(rectAt(rect, 301, 89, 1), 13, true);
  crystal(rectAt(rect, 312, 89, 1), 9, false);
  crystal(rectAt(rect, 178, 144, 1), 10, true);

  // The actual exit and mole poses retain the gameplay silhouettes.
  paintExitPortal(rectAt(rect, 260, 126, 2), 20, { x: 0, y: 0 });
  for (const [x, y, scale, role, direction, tick] of [
    [74, 121, 2, 'walk', 1, 12],
    [144, 143, 1, 'build', 1, 18],
    [217, 130, 1, 'block', -1, 30],
  ]) {
    paintLemming(rectAt(rect, x, y, scale), { x: 0, y: 0, id: 0, dir: direction, role }, tick, .32);
  }
}
