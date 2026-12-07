import { expect, it } from 'vitest';
import { actionSpeed, BASE_SPEED, brickWorkPerTick, currentEffort } from './effort.js';
import { assign, createLevel, step } from './engine.js';
import { BRICK } from './terrain.js';

it('uses one base speed for movement and brick placement', () => {
  expect(actionSpeed('walk')).toBe(BASE_SPEED);
  expect(actionSpeed('build')).toBeCloseTo(BASE_SPEED * 0.8);
  expect(actionSpeed('block')).toBe(0);
  expect(brickWorkPerTick(BRICK) * BRICK).toBeCloseTo(actionSpeed('build'));
});

it('applies the factor immediately on assignment and reports the same factor to the HUD', () => {
  const level = createLevel();
  step(level);
  const agent = level.crew[0];
  expect(currentEffort(level)).toEqual({ action: 'Marcha', factor: 1 });
  expect(assign(level, agent.id, 'build')).toBe(true);
  expect(currentEffort(level)).toEqual({ action: 'Construcción', factor: 0.8 });
  const x = agent.x;
  step(level);
  expect(agent.x - x).toBeCloseTo(BASE_SPEED * 0.8);
  expect(level.stairs.count).toBe(1);
  const ticks = Math.ceil(BRICK / actionSpeed('build'));
  for (let i = 1; i < ticks; i++) step(level);
  expect(level.stairs.count).toBe(2);
});
