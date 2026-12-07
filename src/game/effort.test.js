import { expect, it } from 'vitest';
import { actionMultiplier, brickWorkPerTick, currentEffort, stairEffort } from './effort.js';
import { assign, createLevel, step } from './engine.js';

it('higher effort reduces both movement speed and work per tick', () => {
  expect(actionMultiplier(0)).toBe(1);
  expect(actionMultiplier(stairEffort(10))).toBeLessThan(actionMultiplier(stairEffort(1)));
  expect(brickWorkPerTick(stairEffort(10))).toBeLessThan(brickWorkPerTick(stairEffort(1)));
});

it('reports effort only during construction and increases it as the stairs rise', () => {
  const level = createLevel();
  step(level);
  assign(level, 1, 'build');
  expect(currentEffort(level)).toEqual({ action: 'Camino a la obra', effort: 0 });
  for (let i = 0; i < 250 && level.stairs.count === 0; i++) step(level);
  const start = currentEffort(level);
  expect(start).toEqual({ action: 'Construcción', effort: stairEffort(1) });
  for (let i = 0; i < 180 && level.stairs.count < 8; i++) step(level);
  expect(currentEffort(level).effort).toBeGreaterThan(start.effort);
});
