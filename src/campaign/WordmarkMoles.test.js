import { expect, it } from 'vitest';
import { ledgeWalk } from './WordmarkMoles.jsx';
import { WALKER_ROUTE } from './MapWordmark.jsx';

it('walks down the actual one-pixel steps on the first L and turns back up', () => {
  const route = WALKER_ROUTE;
  expect(route).toHaveLength(12);
  expect(route.at(-1).y - route[0].y).toBe(5);
  for (let i = 1; i < route.length; i++) {
    expect(route[i].x).toBe(route[i - 1].x - 1);
    expect([0, 1]).toContain(route[i].y - route[i - 1].y);
  }
  expect(ledgeWalk(0, route)).toEqual({ perch: route[0], dir: -1 });
  expect(ledgeWalk(88, route)).toEqual({ perch: route.at(-1), dir: 1 });
  expect(ledgeWalk(96, route).perch).toEqual(route.at(-2));
  expect(ledgeWalk(176, route)).toEqual(ledgeWalk(0, route));
});
