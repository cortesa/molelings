import { expect, it } from 'vitest';
import { createLevel } from './engine.js';
import { paint } from './paint.js';

it.each([
  [1, [[132, 112], [136, 108], [140, 104]]],
  [-1, [[128, 112], [124, 108], [120, 104]]],
])('draws each step as a one-pixel concrete slab in direction %i', (dir, positions) => {
  const ops = [];
  const ctx = { fillRect(...rect) { ops.push([this.fillStyle, ...rect]); } };
  const level = createLevel();
  level.stairs = { start: 132, dir, count: 3, y: 116 };
  paint(ctx, level, 'build');
  expect(ops.filter(([color]) => color === '#aeb2b6')).toEqual(
    positions.map(([x, y]) => ['#aeb2b6', x, y, 4, 1]),
  );
  expect(ops.some(([color]) => ['#ae694c', '#ffd085', '#68434a'].includes(color))).toBe(false);
});
