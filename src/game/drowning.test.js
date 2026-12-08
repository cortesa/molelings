import { expect, it, vi } from 'vitest';
import { createLevel } from './engine.js';
import { resolveWater } from './water.js';
import { BUBBLE_TICKS, DROWN_TICKS, visibleDrownings } from './drowning.js';
import { paintDrowning } from './art/drowning.js';
import { playGameEffect } from './gameEffects.js';

const definition = { tools: {}, water: [{ left: 10, right: 40, surface: 50 }] };
it('counts and animates a drowning once, not a shallow walker or equipped swimmer', () => {
  const level = createLevel(definition), emit = vi.fn();
  const agent = { x: 25, y: 57, role: 'walk', dir: 1, id: 1 };
  expect(resolveWater(level, agent, emit)).toBe(false);
  expect(resolveWater(level, { ...agent, y: 59, swimmer: true }, emit)).toBe(false);
  expect(visibleDrownings(level)).toEqual([]);
  expect(resolveWater(level, { ...agent, y: 58 }, emit)).toBe(true);
  expect(level.lost).toBe(1);
  expect(emit).toHaveBeenCalledExactlyOnceWith('lost', 1, 'water');
  expect(visibleDrownings(level, DROWN_TICKS - 1)).toHaveLength(1);
  expect(visibleDrownings(level, DROWN_TICKS)).toHaveLength(0);
});

it('clips the sinking helmet and then paints two bubble bursts', () => {
  const mark = { x: 25, dir: 1, surface: 50, tick: 20, id: 1 };
  const rendered = age => {
    const points = [];
    paintDrowning((color, x, y) => points.push({ color, x, y }), mark, mark.tick + age);
    return points;
  };
  expect(rendered(0).length).toBeGreaterThan(0);
  expect(rendered(0).every(p => p.y < mark.surface)).toBe(true);
  expect(rendered(BUBBLE_TICKS[0]).some(p => p.color === '#c7ffed')).toBe(true);
  expect(rendered(BUBBLE_TICKS[1]).some(p => p.color === '#9cdbd1')).toBe(true);
  expect(rendered(DROWN_TICKS)).toEqual([]);
});

it('schedules two distinct audio pulses with the animation beats', () => {
  const start = vi.fn();
  const param = () => ({ setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const context = {
    createGain: () => ({ gain: param(), connect: vi.fn() }),
    createOscillator: () => ({ frequency: param(), connect: vi.fn(), start, stop: vi.fn() }),
  };
  playGameEffect(context, {}, 'drown', 10);
  expect(start).toHaveBeenCalledTimes(6);
  expect(start.mock.calls[0][0]).toBeCloseTo(10 + BUBBLE_TICKS[0] / 60);
  expect(start.mock.calls[3][0]).toBeCloseTo(10 + BUBBLE_TICKS[1] / 60);
});
