import { expect, it } from 'vitest';
import { createLevel, isExitClosed, step } from './engine.js';
import { armNuke } from './nuke.js';
import { RESCUE_TICKS } from './rescue.js';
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

it('closes the visible exit with Nuke, but not with a single charged topo', () => {
  const ops = [];
  const ctx = { fillRect(x, y, w, h) { ops.push([this.fillStyle, x, y, w, h]); } };
  const level = createLevel();
  const exit = level.definition.exit;
  level.crew = [{ id: 1, x: 90, y: 116, role: 'armed', dir: 1, blastAt: 180 }];
  const open = ['#1a3935', exit.x - 4, exit.y - 15, 12, 15];
  const closed = ['#e88759', exit.x + 1, exit.y - 7, 3, 2];
  paint(ctx, level, 'blast');
  expect(ops).toContainEqual(open);
  expect(ops).not.toContainEqual(closed);
  expect(armNuke(level)).toBe(true);
  ops.length = 0;
  paint(ctx, level, 'blast');
  expect(ops).toContainEqual(closed);
  expect(ops).not.toContainEqual(open);
  ops.length = 0;
  paint(ctx, createLevel(), 'blast');
  expect(ops).toContainEqual(open);
});

it('shows the last rescue animation before closing the exit', () => {
  const definition = { ...createLevel().definition, goal: 1, releaseTicks: [1, 50] };
  const level = createLevel(definition);
  const { x, y } = definition.exit;
  const ops = [];
  const ctx = { fillRect(x, y, w, h) { ops.push([this.fillStyle, x, y, w, h]); } };
  const closed = ['#e88759', x + 1, y - 7, 3, 2];
  level.spawned = 1;
  level.crew.push({ id: 1, x: x - 1, y, role: 'walk', dir: 1 });
  step(level);
  expect(level.saved).toBe(1);
  expect(level.result).toBeNull();
  expect(isExitClosed(level)).toBe(false); // The next topo has not left the hatch yet.
  paint(ctx, level, 'build');
  expect(ops).not.toContainEqual(closed);
  level.spawned = 2;
  level.crew.push({ id: 2, x: x - 1, y, role: 'walk', dir: 1 });
  step(level);
  expect(level.saved).toBe(2);
  expect(level.result).toBe('win');
  expect(isExitClosed(level)).toBe(true); // Collision and score resolve immediately.
  expect(level.rescueAnimations).toHaveLength(2);
  ops.length = 0;
  paint(ctx, level, 'build');
  expect(ops).not.toContainEqual(closed);
  ops.length = 0;
  paint(ctx, level, 'build', level.tick + RESCUE_TICKS);
  expect(ops).toContainEqual(closed);
  expect(isExitClosed(createLevel(definition))).toBe(false);
});

it('closes when the win message appears even with a blocker still on the board', () => {
  const level = createLevel({ ...createLevel().definition, goal: 1, seconds: 1, releaseTicks: [1, 2] });
  const { x, y } = level.definition.exit;
  level.spawned = 2;
  level.saved = 1;
  level.crew.push({ id: 2, x: x - 6, y, role: 'block', dir: 1 });
  for (let i = 0; i < 59; i++) step(level);
  expect(isExitClosed(level)).toBe(false);
  step(level);
  expect(level.result).toBe('win');
  expect(level.leftBehind).toBe(1);
  expect(isExitClosed(level)).toBe(true);
});

it('stays open on a timeout without a win', () => {
  const level = createLevel({ ...createLevel().definition, goal: 2, seconds: 1, releaseTicks: [1, 2] });
  level.spawned = 1;
  level.saved = 1;
  level.tick = 59;
  step(level);
  expect(level.result).toBe('lose');
  expect(isExitClosed(level)).toBe(false);
});
