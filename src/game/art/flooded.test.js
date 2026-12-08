import { expect, it } from 'vitest';
import { paintWater } from './flooded.js';
import { createLevel } from '../engine.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from '../levels/flooded.js';
import { advanceWaterRipples, recordWaterSteps } from '../water.js';
import { support } from '../world.js';

it.each([FLOODED_LEVELS[0], FLOODED_PORTRAITS[0]])('confines the ford to the sculpted depression on a $width px board', definition => {
  const level = createLevel(definition);
  const { surface, left, right } = definition.water[0];
  const floor = x => support(level, x, surface);
  expect(floor(left - 1)).toBe(surface);
  expect(floor(right)).toBe(surface);
  expect(floor(left)).toBe(surface + 1);
  expect(floor(right - 1)).toBe(surface + 1);
  expect(floor(left + 20)).toBe(surface + 6);
  expect(Math.max(...Array.from({ length: right - left }, (_, i) => floor(left + i)))).toBe(surface + 7);
  let drew = 0;
  paintWater((_, x, y, w, h) => {
    for (let col = x; col < x + w; col++) {
      expect(col).toBeGreaterThanOrEqual(left);
      expect(col).toBeLessThan(right);
      expect(y + h).toBeLessThanOrEqual(floor(col));
    }
    drew++;
  }, level, 0);
  expect(drew).toBeGreaterThan(right - left);
});

it('propagates and fades ripples from footfalls, but never from dry ground', () => {
  const level = createLevel(FLOODED_LEVELS[0]);
  level.tick = 180; // the spring has filled the last row
  const { surface, left } = level.definition.water[0];
  recordWaterSteps(level, { role: 'walk', x: left - 1, y: surface, id: 1 }, left - 2, surface);
  expect(level.waterRipples).toHaveLength(0);
  recordWaterSteps(level, { role: 'walk', x: left, y: surface + 1, id: 1 }, left - 1, surface);
  expect(level.waterRipples).toEqual([{ x: left, tick: 180, entering: true }]);
  const wave = tick => {
    level.tick = 180 + tick;
    const points = [];
    paintWater((c, x, y) => { if (c === '#c1f7e3' && y === surface) points.push(x); }, level, tick);
    return points;
  };
  expect(Math.min(...wave(9))).toBeGreaterThan(Math.min(...wave(0)));
  level.tick = 218;
  advanceWaterRipples(level);
  expect(level.waterRipples).toHaveLength(0);
});

it.each([FLOODED_LEVELS[1], FLOODED_PORTRAITS[1]])('paints no water below the bed in the swimming basin on $width px boards', definition => {
  const level = createLevel(definition);
  const { surface, left, right, volume } = definition.water[0];
  const floor = x => support(level, x, surface);
  expect(floor(left - 1)).toBe(surface);
  expect(floor(right)).toBe(surface);
  expect(floor(left)).toBe(surface + 1);
  expect(floor(right - 1)).toBe(surface + 1);
  for (let i = 0; i < 10; i++) {
    expect(Math.abs(floor(left + i + 1) - floor(left + i))).toBeLessThanOrEqual(1);
    expect(Math.abs(floor(right - i - 1) - floor(right - i - 2))).toBeLessThanOrEqual(1);
  }
  expect(Math.max(...Array.from({ length: right - left }, (_, i) => floor(left + i)))).toBe(surface + 18);
  let fill = 0;
  paintWater((color, x, y, w, h) => {
    if (color === 'rgba(17, 122, 147, .63)') fill += w * h;
    expect(x).toBeGreaterThanOrEqual(left);
    expect(x + w).toBeLessThanOrEqual(right);
    expect(y + h).toBeLessThanOrEqual(floor(x));
  }, level, 0);
  expect(fill).toBe(volume);
});
