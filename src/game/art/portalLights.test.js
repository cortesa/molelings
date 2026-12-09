import { expect, it } from 'vitest';
import { paintPortalLights } from './portalLights.js';
import { paintExitPortal } from '../cave.js';

const record = (paint, ...args) => {
  const pixels = [];
  paint((...rect) => pixels.push(rect), ...args);
  return pixels;
};
it.each(['cave', 'crystal'])('%s uses the shared changing lights at the exit in both door states', world => {
  const exit = {x: 97, y: 76, compact: true};
  const frames = [0, 7, 11, 26, 61].map(tick => record(paintPortalLights, tick, exit, world));
  expect(new Set(frames.map(JSON.stringify)).size).toBeGreaterThan(1);
  for (const exitClosed of [false, true]) {
    const light = frames[0];
    const portal = record(paintExitPortal, 0, exit, {world, exitClosed});
    expect(portal.slice(-light.length)).toEqual(light);
    expect(light.every(([, x, y]) => Math.abs(x - exit.x) <= 24 && y < exit.y)).toBe(true);
  }
});
