import { expect, it } from 'vitest';
import { ledgeWalk } from './WordmarkMoles.jsx';

it('turns the walker on the first L without straying from its grassy ledge', () => {
  for (let tick = 0; tick < 240; tick++) {
    expect(Math.abs(ledgeWalk(tick).offset)).toBeLessThanOrEqual(2);
  }
  expect(ledgeWalk(0)).toEqual({ offset: -2, dir: 1 });
  expect(ledgeWalk(40)).toEqual({ offset: 2, dir: -1 });
  expect(ledgeWalk(80)).toEqual(ledgeWalk(0));
});
