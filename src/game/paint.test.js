import { expect, it } from 'vitest';
import { createLevel } from './engine.js';
import { paint } from './paint.js';
import { surfaceAt } from './terrain.js';

it.each([1, -1])('draws one connected, walkable line of slabs in direction %i', dir => {
  const ops = [];
  const ctx = { fillRect(...rect) { ops.push([this.fillStyle, ...rect]); } };
  const level = createLevel();
  level.stairs = { start: 132, dir, count: 3, y: 116 };
  paint(ctx, level, 'build');
  const slabs = ops.filter(([color]) => color === '#aeb2b6');
  expect(slabs).toHaveLength(6);
  const pixels = new Map();
  for (const [, x, y, w, h] of slabs) {
    expect(Math.min(w, h)).toBe(1);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      pixels.set(`${x+i},${y+j}`, [x+i, y+j]);
    }
  }

  const queue = [pixels.values().next().value], visited = new Set();
  while (queue.length) {
    const [x, y] = queue.pop(), key = `${x},${y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const next of [`${x-1},${y}`, `${x+1},${y}`, `${x},${y-1}`, `${x},${y+1}`]) {
      if (pixels.has(next)) queue.push(pixels.get(next));
    }
  }
  expect(visited.size).toBe(pixels.size);
  const start = dir === 1 ? 132 : 120;
  for (let x = start; x < start + 12; x++) {
    const top = Math.min(...[...pixels.values()].filter(([col]) => col === x).map(([, y]) => y));
    expect(surfaceAt(level.stairs, x + 0.75)).toBe(top);
  }
});
