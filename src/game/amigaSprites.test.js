import { expect, it } from 'vitest';
import { amigaFrame, paintAmigaLemming } from './amigaSprites.js';

it('selects separate Amiga poses and directions with a common foot anchor', () => {
  const agent = { x: 130.4, y: 116.9, dir: 1, id: 1 };
  const walk = amigaFrame({ ...agent, role: 'walk' }, 12);
  const left = amigaFrame({ ...agent, dir: -1, role: 'walk' }, 12);
  const build = amigaFrame({ ...agent, role: 'build' }, 12, .5);
  expect([walk.sy, left.sy, build.sy]).toEqual([0, 0, 16]);
  expect(left.sx - walk.sx).toBe(128);
  expect(build.sx).toBe(128);
  expect(amigaFrame({ ...agent, dir: -1, role: 'build' }, 12, .5).sx).toBe(384);
  expect([walk.dx, left.dx, build.dx]).toEqual([122, 122, 122]);
  expect([walk.dy, left.dy, build.dy]).toEqual([100, 100, 100]);
  expect(amigaFrame({ ...agent, role: 'block' }, 12).sy).toBe(32);
  expect(amigaFrame({ ...agent, role: 'fall' }, 12).sy).toBe(48);
});

it('does not fetch or draw the private asset in default builds', () => {
  expect(paintAmigaLemming({}, { role: 'walk' }, 0, 0)).toBe(false);
});
