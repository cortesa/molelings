import { expect, it } from 'vitest';
import { createLevel, step } from './engine.js';
import { solidAt, stairRects, surfaceAt } from './terrain.js';

const stairs = { start: 20, y: 80, dir: 1, count: 1 };
const lower = { start: 10, end: 100, y: 103 };
const shaft = (left, right) => ({ left, right, top: 76, bottom: 82 });

it('removes a single exposed slab pixel from the picture and from foot support', () => {
  const land = [lower];
  const shafts = [shaft(20, 23)];
  expect([...stairRects(stairs, land, [], shafts)]).toEqual([]);
  expect(solidAt(stairs, 23, 79, land, [], shafts)).toBe(false);
  expect(surfaceAt(stairs, 23, land, [], shafts, 79)).toBe(103);

  const level = createLevel({ platforms: land, releaseTicks: [1, 200], goal: 2, seconds: 10, tools: {},
    exit: { x: 90, y: 103 } });
  level.stairs = stairs;
  level.shafts = shafts;
  level.spawned = 1;
  const topo = { id: 1, x: 22.7, y: 79, dir: 1, role: 'walk' };
  level.crew.push(topo);
  step(level);
  expect(topo.role).toBe('fall');
  for (let i = 0; i < 20; i++) step(level);
  expect(topo.y).toBe(103);
  expect(topo.role).toBe('walk');
});

it('does not make the last pixel sticking out of a cliff into an extra step', () => {
  const land = [{ start: 10, end: 23, y: 75 }, lower];
  expect([...stairRects(stairs, land)]).toEqual([]);
  expect(surfaceAt(stairs, 22.5, land, [], [], 75)).toBe(75);
  expect(surfaceAt(stairs, 23.5, land, [], [], 75)).toBe(103);
});

it.each([{ dir: 1, start: 20 }, { dir: -1, start: 24 }])(
  'keeps connected pixels in either direction ($dir)',
  ({ dir, start }) => {
    const bridge = { ...stairs, dir, start };
    const shafts = [shaft(20, 22)];
    expect([...stairRects(bridge, [lower], [], shafts)]).toEqual([[22, 79, 2, 1]]);
    expect(surfaceAt(bridge, 23.5, [lower], [], shafts, 79)).toBe(79);
    expect(solidAt(bridge, 22, 79, [lower], [], shafts)).toBe(true);
  },
);
