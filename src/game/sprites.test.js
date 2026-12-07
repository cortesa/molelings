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
