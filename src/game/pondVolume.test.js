import { expect, it } from 'vitest';
import { settleWater, suppliedWater, volumePond } from './pondVolume.js';
import { createLevel } from './engine.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from './levels/flooded.js';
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
  const initial = volumePond(level, zone);
  expect(initial.filled).toBe(196);
  const wet = initial.tops.filter(y => y !== null);
  expect(new Set(wet).size).toBe(1);
  expect(waterSurface(level, zone.left)).toBeGreaterThan(zone.surface);
  expect(waterSurface(level, zone.left)).toBe(waterSurface(level, (zone.left + zone.right) / 2));
  level.tick = 180;
  const full = volumePond(level, zone);
  expect(full.filled).toBe(226);
  expect(full.overflow).toBe(0);
  expect(waterSurface(level, zone.left)).toBe(zone.surface);
});
