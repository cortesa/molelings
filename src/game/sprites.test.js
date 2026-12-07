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

it('turns the head and bobs the upper body while the boots stay planted', () => {
  const upRight = spriteFrame('block', 0, 1);
  const downRight = spriteFrame('block', 13, 1);
  const center = spriteFrame('block', 19, 1);
  const upLeft = spriteFrame('block', 23, 1);
  const lamp = frame => frame.find(p => p.color === '#a4ffea');
  expect(lamp(upRight).x).toBeGreaterThan(lamp(center).x);
  expect(lamp(upLeft).x).toBeLessThan(lamp(center).x);
  expect(lamp(downRight)).toMatchObject({ x: lamp(upRight).x, y: lamp(upRight).y + 1 });
  const hands = frame => frame.filter(p => p.color === '#eccab3');
  expect(hands(upLeft)).toEqual(hands(upRight));
  expect(hands(downRight)).toEqual(hands(upRight).map(p => ({ ...p, y: p.y + 1 })));
  const boots = frame => frame.filter(p => p.y === SPRITE_HEIGHT - 1);
  for (const pose of [downRight, center, upLeft]) expect(boots(pose)).toEqual(boots(upRight));
  expect(spriteFrame('block', 47, 1)).toEqual(center);
  expect(spriteFrame('block', 53, 1)).toEqual(upRight);
});
