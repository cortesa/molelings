import { expect, it } from 'vitest';
import { pixelWater, waterRuns } from './pixelWater.js';
import { createLevel } from './engine.js';
import { waterSurface } from './water.js';
import { paintWater } from './art/flooded.js';

const count = state => waterRuns(state).flat().reduce((n, [a, b]) => n + b - a, 0);
const amountAt = (state, x) => waterRuns(state)[x].reduce((n, [a, b]) => n + b - a, 0);

it('drains along a real opening into a lower gallery and conserves whole water pixels', () => {
  const definition = {
    pixelWater: true, height: 40, width: 31, tools: {},
    platforms: [
      { start: 0, end: 4, y: 12 }, { start: 4, end: 15, y: 22 },
      { start: 15, end: 16, y: 10 },
      { start: 16, end: 27, y: 34 }, { start: 27, end: 31, y: 12 },
      { start: 19, end: 22, y: 14, bottom: 17 },
    ],
    water: [{ left: 4, right: 15, surface: 16, reservoir: true }],
  };
  const level = createLevel(definition), state = pixelWater(level);
  expect(count(state)).toBe(66);
  expect(amountAt(state, 20)).toBe(0);
  // A cut is applied to real terrain, not to the rectangular authored reservoir.
  level.tunnels.push({ left: 14, right: 18, top: 19, floor: 21, lastCut: 1 });
  for (let tick = 1; tick <= 240; tick++) {
    level.tick = tick;
    expect(count(pixelWater(level))).toBe(66);
    expect(waterSurface(level, 20, 15)).toBe(null);
  }
  expect(amountAt(state, 20)).toBeGreaterThan(0);
  expect(waterSurface(level, 20, 34)).toBeLessThan(34);
  expect(waterSurface(level, 9)).toBe(21);
  const drawn = new Set();
  paintWater((_, x, top, w, h) => {
    for (let y = top; y < top + h; y++) drawn.add(x + ',' + y);
  }, level, level.tick);
  expect(drawn.size).toBe(66);
});

it('introduces water at the waterfall inlet and accounts for it while airborne', () => {
  const level = createLevel({
    pixelWater: true, height: 40, width: 32, tools: {},
    platforms: [{ start: 2, end: 30, y: 29 }],
    water: [{ left: 5, right: 27, surface: 27, reservoir: true,
      rise: { to: 26, startTick: 0, ticksPerPixel: 6 }, waterfall: { x: 15, top: 9, width: 3 } }],
  });
  const state = pixelWater(level);
  expect(count(state)).toBe(44);
  level.tick = 6;
  expect(count(pixelWater(level))).toBe(47);
  expect(state.injected).toBe(3);
  expect(waterRuns(state)[15]).toEqual(expect.arrayContaining([[10, 11, true]]));
  expect(waterSurface(level, 15, 25)).toBe(null);
  for (let tick = 7; tick <= 210; tick++) { level.tick = tick; pixelWater(level); }
  expect(state.injected).toBe(22);
  expect(count(state)).toBe(66);
  expect(waterRuns(state)[15].some(([top]) => top < 20)).toBe(false);
});
