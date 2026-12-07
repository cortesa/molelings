import { expect, it } from 'vitest';
import { paintLemming, SPRITE_HEIGHT, SPRITE_SHEETS, SPRITE_WIDTH, spriteFrame } from './sprites.js';

it('has distinct animated silhouettes for each action', () => {
  for (const [role, frames] of Object.entries(SPRITE_SHEETS)) {
    expect(frames.length).toBeGreaterThan(1);
    expect(new Set(frames.map(frame => JSON.stringify(frame))).size).toBe(frames.length);
    for (const frame of frames) {
      if (role !== 'impact') expect(Math.max(...frame.map(pixel => pixel.y))).toBe(SPRITE_HEIGHT - 1);
      expect(frame.every(({ x, y }) => x >= 0 && x < SPRITE_WIDTH && y >= 0 && y < SPRITE_HEIGHT)).toBe(true);
    }
  }
  expect(spriteFrame('build', 0, 1, 0)).not.toEqual(spriteFrame('build', 0, 1, .6));
  expect(spriteFrame('walk', 0, 1)).not.toEqual(spriteFrame('fall', 0, 1));
});

it('mirrors around the same foot anchor independent of direction or action', () => {
  const render = (role, dir) => {
    const ops = [];
    paintLemming((color, x, y) => ops.push({ color, x, y }), { x: 41.75, y: 116.9, dir, role, id: 1 }, 11, .6);
    return ops;
  };
  for (const role of Object.keys(SPRITE_SHEETS)) {
    const right = render(role, 1), left = render(role, -1);
    expect(left).toEqual(right.map(({ color, x, y }) => ({ color, x: 82 - x, y })));
    expect(Math.max(...right.map(pixel => pixel.y))).toBe(115);
  }
});

it('turns the blocker’s helmet and eyes without moving the arms or boots', () => {
  const right = spriteFrame('block', 0, 1);
  const center = spriteFrame('block', 19, 1);
  const left = spriteFrame('block', 23, 1);
  const byLamp = frame => frame.find(p => p.color === '#a4ffea').x;
  expect(byLamp(right)).toBeGreaterThan(byLamp(center));
  expect(byLamp(left)).toBeLessThan(byLamp(center));
  const stance = frame => frame.filter(p => p.y >= 8 || p.x <= 1 && p.y >= 7 || p.x >= 11 && p.y >= 7);
  expect(stance(left)).toEqual(stance(right));
  expect(stance(center)).toEqual(stance(right));
  expect(spriteFrame('block', 47, 1)).toEqual(center);
  expect(spriteFrame('block', 53, 1)).toEqual(right);
});
