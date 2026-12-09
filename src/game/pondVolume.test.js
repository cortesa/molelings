import { expect, it } from 'vitest';
import { settleWater, suppliedWater } from './pondVolume.js';
import { createLevel } from './engine.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from './levels/flooded.js';
import { pixelWater, waterRuns } from './pixelWater.js';
import { waterSurface } from './water.js';

it('spreads 100 water pixels into a single layer on 100 flat cells', () => {
  const water = settleWater(Array(100).fill(10), 100);
  expect(water.tops).toEqual(Array(100).fill(9));
  expect(water.filled).toBe(100);
});

it('fills a 25-cell depression first, then uses the remaining 75 pixels above it', () => {
  const floors = Array.from({ length: 100 }, (_, i) => i >= 37 && i < 62 ? 11 : 10);
  const water = settleWater(floors, 100);
  expect(water.tops).toEqual(Array(100).fill(9.25));
  expect(water.tops.reduce((sum, top, i) => sum + (top === null ? 0 : floors[i] - top), 0)).toBe(100);
  expect(settleWater(floors, 125).tops).toEqual(Array(100).fill(9));
});

it('does not make water up; a feed supplies only its stated volume', () => {
  const zone = { volume: 85, feed: { amount: 15, ticksPerPixel: 3 } };
  expect([0, 3, 42, 45, 99].map(t => suppliedWater(zone, t))).toEqual([85, 86, 99, 100, 100]);
  expect(settleWater([1, 1, 1], 6).overflow).toBe(3);
});

it.each([FLOODED_LEVELS[0], FLOODED_PORTRAITS[0]])('uses the same volume for the visible water and wading on $width px boards', definition => {
  const level = createLevel(definition), zone = definition.water[0];
  const volume = () => waterRuns(pixelWater(level)).flat().reduce((sum, [top, bottom]) => sum + bottom - top, 0);
  expect(volume()).toBe(196);
  const columns = Array.from({ length: zone.right - zone.left }, (_, i) => waterSurface(level, zone.left + i));
  expect(columns.every(y => y === null || Number.isInteger(y))).toBe(true);
  expect(columns.some(y => y === zone.surface + 1)).toBe(true);
  level.tick = 180;
  expect(volume()).toBe(226);
  expect(waterSurface(level, zone.left)).toBe(zone.surface);
});
