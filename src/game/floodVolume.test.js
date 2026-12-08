import { it, expect } from 'vitest';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from './levels/flooded.js';
import { createLevel } from './engine.js';
import { paintWater } from './art/flooded.js';
import { floodVolume, wetRuns } from './floodVolume.js';
import { waterlineAt, waterSurface } from './water.js';
import { solidAt } from './terrain.js';

const boards = [...FLOODED_LEVELS, ...FLOODED_PORTRAITS];
it.each(boards)('never paints water over solid rock in $id ($width px)', definition => {
  const level = createLevel(definition);
  for (const tick of [0, Math.floor(definition.seconds * 30), definition.seconds * 60]) {
    level.tick = tick;
    const painted = [];
    paintWater((_, x, y, w, h) => painted.push([x, y, w, h]), level, tick);
    expect(painted.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of painted) {
      for (let dy = Math.floor(y); dy < y + h; dy++) for (let dx = x; dx < x + w; dx++) {
        if (solidAt(null, dx, dy, definition.platforms, [], [], level.height, [])) {
          throw new Error(`Water over rock at ${dx},${dy} on tick ${tick}`);
        }
      }
    }
  }
});

it.each(boards.filter(d => d.water.some(z => z.rise)))('keeps the staged reservoir horizontal and accounts for its volume in $id ($width)', definition => {
  const level = createLevel(definition);
  for (const zone of definition.water.filter(z => z.rise)) {
    const floodAt = tick => floodVolume(level, zone, waterlineAt(zone, tick));
    const first = floodAt(0), last = floodAt(1e6);
    expect(last.volume).toBeGreaterThan(first.volume);
    expect(last.surface).toBeLessThan(first.surface);
    for (const flood of [first, last]) {
      let total = 0;
      for (let i = 0; i < flood.columns.length; i++) {
        for (const [top, bottom, surface] of wetRuns(flood, i)) {
          if (surface) expect(top).toBe(flood.surface);
          total += bottom - top;
        }
      }
      expect(total + flood.overflow).toBeCloseTo(flood.volume);
    }
  }
});

it('does not drown a mole above a flooded gallery or behind a solid partition', () => {
  const level = createLevel({
    width: 15, height: 30, tools: {},
    platforms: [{ start: 5, end: 9, y: 10, bottom: 13 }, { start: 0, end: 15, y: 27 },
      { start: 10, end: 12, y: 10 }],
    water: [{ left: 0, right: 15, surface: 14, reservoir: true }],
  });
  expect(waterSurface(level, 6, 10)).toBe(null);
  expect(waterSurface(level, 6, 27)).toBe(14);
  expect(waterSurface(level, 11, 25)).toBe(null);
});
