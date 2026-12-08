import { expect, it } from 'vitest';
import { exitOpening, RESCUE_TICKS } from './rescue.js';
import { paintRescue } from './rescueArt.js';

function frame(rescue, exit, age) {
  const ops = [];
  paintRescue((color, x, y) => ops.push({ color, x, y }), rescue, exit, rescue.tick + age);
  return ops;
}

it.each([false, true])('hops up, passes inside the arch, then disappears below it (compact: %s)', compact => {
  const exit = { x: 120, y: 80, compact };
  const rescue = { x: 119.5, y: exit.y, tick: 20, dir: 1, id: 1 };
  const opening = exitOpening(exit);
  const start = frame(rescue, exit, 0), hop = frame(rescue, exit, 6), drop = frame(rescue, exit, 17);
  expect(hop.length).toBeGreaterThan(20);
  expect(Math.min(...hop.map(p => p.y))).toBeLessThan(Math.min(...start.map(p => p.y)) - 3);
  expect(drop.length).toBeGreaterThan(0);
  for (const { x, y } of drop) {
    expect(x).toBeGreaterThanOrEqual(opening.left);
    expect(x).toBeLessThan(opening.right);
    expect(y).toBeGreaterThanOrEqual(opening.top);
    expect(y).toBeLessThan(opening.bottom);
  }
  expect(frame(rescue, exit, RESCUE_TICKS)).toHaveLength(0);
});
