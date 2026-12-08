import { expect, it } from 'vitest';
import { assign, createLevel, step } from './engine.js';
import { support } from './world.js';

it('signals only the last three slabs at the moment each is placed', () => {
  const level = createLevel();
  const x = 132 - 4;
  const y = support(level, x, 116);
  level.crew = [{ id: 1, x, y, role: 'walk', dir: 1 }];
  level.spawned = 1;
  expect(assign(level, 1, 'build')).toBe(true);
  const total = level.stairs.total;
  const cues = [];
  while (level.stairs.count < total && level.tick < 300) {
    step(level, (event, id) => {
      if (event === 'buildTick') cues.push([id, level.stairs.count]);
    });
  }
  expect(total).toBeGreaterThan(3);
  expect(cues).toEqual([[1,total - 2],[1,total - 1],[1,total]]);
});
