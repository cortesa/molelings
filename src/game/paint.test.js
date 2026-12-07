import { expect, it } from 'vitest';
import { createLevel } from './engine.js';
import { paint, paintDisplay } from './paint.js';
import { BRICK, stairSpan, surfaceAt } from './terrain.js';

it.each([1, -1])('draws one connected, walkable line of slabs in direction %i', dir => {
  const ops = [];
  const ctx = { fillRect(...rect) { ops.push([this.fillStyle, ...rect]); } };
  const level = createLevel();
  level.stairs = { start: 132, dir, count: 3, y: 116 };
  paint(ctx, level, 'build');
  const slabs = ops.filter(([color]) => color === '#aeb2b6');
  expect(slabs).toHaveLength(3);
  const pixels = new Map();
  for (const [, x, y, w, h] of slabs) {
    expect([w, h]).toEqual([4, 1]);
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
  const span = stairSpan(level.stairs.count);
  const start = dir === 1 ? 132 : 132 - span;
  expect(pixels.size).toBe(BRICK * level.stairs.count);
  for (let x = start; x < start + span; x++) {
    const top = Math.min(...[...pixels.values()].filter(([col]) => col === x).map(([, y]) => y));
    expect(surfaceAt(level.stairs, x + 0.75)).toBe(top);
  }
});


it('doubles the display scale without changing the one-pixel logical plate', () => {
  const ops = [];
  const ctx = {
    imageSmoothingEnabled: true,
    setTransform(...args) { this.transform = args; },
    fillRect(...rect) { if (this.fillStyle === '#aeb2b6') ops.push(rect); },
  };
  const level = createLevel();
  level.stairs = { start: 132, dir: 1, count: 1, y: 116 };
  paintDisplay(ctx, level, 'build');
  expect(ctx.transform).toEqual([2, 0, 0, 2, 0, 0]);
  expect(ctx.imageSmoothingEnabled).toBe(false);
  expect(ops).toEqual([[132, 115, 4, 1]]);
});

it('keeps build selection visible without painting guides on an empty board', () => {
  const calls = [];
  const ctx = { fillRect(...rect) { calls.push([this.fillStyle, ...rect]); } };
  const level = createLevel();
  paint(ctx, level, 'build');
  const build = calls.splice(0);
  paint(ctx, level, 'block');
  expect(calls.splice(0)).toEqual(build);

  level.crew.push({ id: 1, x: 100, y: 116, dir: 1, role: 'walk' });
  paint(ctx, level, 'build');
  expect(calls.filter(([color]) => color === '#c4ee61')).toHaveLength(4);
});
