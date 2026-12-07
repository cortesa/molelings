import { expect, it } from 'vitest';
import { createLevel, step } from './engine.js';
import { finishTap, makeTap } from './pointer.js';

it('accepts a nearby touch, locks the target, and ignores a swipe', () => {
  const level = createLevel();
  step(level);
  const event = { pointerId: 1, pointerType: 'touch', clientX: 56, clientY: 87,
    currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 156 }) } };
  const tap = makeTap(event, level, 'build');
  expect(tap.targetId).toBe(1);
  expect(finishTap(tap, { ...event, clientX: 57 })).toBe(1);
  expect(finishTap(tap, { ...event, clientX: 83 })).toBeUndefined();
  expect(makeTap({ ...event, pointerType: 'mouse' }, level, 'build').targetId).toBeUndefined();
});
