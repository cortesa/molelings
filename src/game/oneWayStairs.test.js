import { expect, it } from 'vitest';
import { createLevel, step } from './engine.js';
import { support } from './world.js';

const stairs = { start: 42, dir: 1, count: 6, y: 100 };

function stage(agent, terrain = [{ start: 10, end: 185, y: 109 }]) {
  const level = createLevel({ platforms: terrain, releaseTicks: [1, 200], goal: 2, seconds: 10, tools: {},
    exit: { x: 180, y: 109 } });
  level.stairs = stairs;
  level.spawned = 1;
  level.crew.push(agent);
  return level;
}

it.each([[1, 39], [-1, 58]])('walks underneath without reversing (direction %i)', (dir, x) => {
  const topo = { id: 1, x, y: 109, dir, role: 'walk' };
  const level = stage(topo);
  for (let i = 0; i < 38; i++) {
    step(level);
    expect([topo.y, topo.dir, topo.role]).toEqual([109, dir, 'walk']);
  }
  expect((topo.x - x) * dir).toBeGreaterThan(22);
});

it('can still go up and down the same staircase from above', () => {
  const topo = { id: 1, x: 41.5, y: 100, dir: 1, role: 'walk' };
  const level = stage(topo, [{ start: 10, end: 185, y: 100 }]);
  const heights = [];
  for (let i = 0; topo.x < 53 && i < 50; i++) {
    step(level);
    heights.push(topo.y);
    expect(topo.dir).toBe(1);
    expect(topo.role).toBe('walk');
  }
  expect(heights.at(0)).toBe(99);
  expect(heights.at(-1)).toBe(94);
  topo.dir = -1;
  for (let i = 0; topo.x > 40 && i < 50; i++) {
    step(level);
    expect(topo.dir).toBe(-1);
    expect(topo.role).toBe('walk');
  }
  expect(topo.y).toBe(100);
});

it('lands on a lower overlapping step when already below the upper one', () => {
  const topo = { id: 1, x: 44.2, y: 98.25, dir: 1, role: 'fall', fallFrom: 96 };
  const level = stage(topo);
  expect(support(level, topo.x, topo.y, { stairStep: 0 })).toBe(99);
  step(level);
  expect(topo).toMatchObject({ x: 44.2, y: 99, role: 'walk' });
});

it('falls through when already under all the steps, while solid walls still turn walkers around', () => {
  const topo = { id: 1, x: 44.2, y: 99.3, dir: 1, role: 'fall', fallFrom: 99 };
  const level = stage(topo, [{ start: 10, end: 50, y: 109 }, { start: 50, end: 185, y: 101 }]);
  for (let i = 0; i < 6; i++) step(level);
  expect(topo).toMatchObject({ x: 44.2, y: 109, role: 'walk' });
  for (let i = 0; i < 12; i++) step(level);
  expect(topo.dir).toBe(-1);
  expect(topo.x).toBeLessThan(50);
});
