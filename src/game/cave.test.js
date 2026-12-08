import { expect, it } from 'vitest';
import { paintCave, paintPortals } from './cave.js';
import { HEIGHT, WIDTH } from './engine.js';
import { SHAFT_BRIDGE, SHAFT_TURN } from './levels.js';
import { GAP, surfaceAt } from './terrain.js';

it('renders two-pixel rock clusters without shifting the one-pixel ground contour', () => {
  const values = new Map();
  const ctx = { fillRect(x, y, w, h) {
    for (let dy = y; dy < y + h; dy++) for (let dx = x; dx < x + w; dx++) {
      values.set(`${dx},${dy}`, this.fillStyle);
    }
  } };
  paintCave(ctx, WIDTH, HEIGHT);
  const rock = values.get('50,130');
  expect(rock).not.toBe('#080707');
  for (const pixel of ['51,130', '50,131', '51,131']) expect(values.get(pixel)).toBe(rock);
  for (const x of [45, 46, 61, 62, 93, 94]) {
    const y = surfaceAt(null, x);
    expect(['#405018', '#596b1b', '#788626', '#8e9530']).toContain(values.get(`${x},${y}`));
    expect(values.get(`${x},${y-1}`)).toBe('#080707');
  }
  for (const [rim, direction] of [[GAP[0] - 1, -1], [GAP[1], 1]]) {
    const top = surfaceAt(null, rim);
    for (let dy = 0; dy < 4; dy++) {
      const color = values.get(`${rim},${top + dy}`);
      expect(color).not.toBe('#080707');
      expect(['#405018', '#596b1b', '#788626', '#8e9530']).not.toContain(color);
    }
    expect(values.get(`${rim},${top - 1}`)).toBe('#080707');
    const notches = [4, 8, 12, 16, 20, 24].map(offset =>
      Array.from({ length: 8 }, (_, n) => n)
        .find(n => values.get(`${rim + n * direction},${top + offset}`) !== '#080707'));
    expect(notches.every(n => n > 0)).toBe(true);
    expect(new Set(notches).size).toBeGreaterThan(1);
  }
});

it('draws the portal details on the integer pixel grid', () => {
  const calls = [];
  paintPortals((color, ...bounds) => calls.push(bounds), 0);
  expect(calls.length).toBeGreaterThan(20);
  expect(calls.every(bounds => bounds.length === 4 && bounds.every(Number.isInteger))).toBe(true);
});

it.each([SHAFT_TURN, SHAFT_BRIDGE])('breaks long straight faces in the layered cave ($copyKey)', level => {
  const values = Array.from({ length: HEIGHT }, () => Array(WIDTH));
  const ctx = { fillRect(x, y, w, h) {
    for (let dy = y; dy < y + h; dy++) for (let dx = x; dx < x + w; dx++) values[dy][dx] = this.fillStyle;
  } };
  paintCave(ctx, WIDTH, HEIGHT, level.platforms, level.seed);
  const isStone = (x, y) => values[y][x] !== '#080707';
  const columns = Array.from({ length: 60 }, (_, i) => i + 82);
  const underside = columns.map(x => {
    const shelf = level.platforms.find(p => p.bottom && x >= p.start && x < p.end);
    expect(isStone(x, shelf.bottom - 1)).toBe(true);
    expect(isStone(x, shelf.bottom)).toBe(false);
    return shelf.bottom;
  });
  expect(new Set(underside).size).toBeGreaterThanOrEqual(4);
  const wall = Array.from({ length: 22 }, (_, i) => i + 109)
    .map(y => Array.from({ length: 10 }, (_, x) => x + 52).find(x => isStone(x, y)));
  expect(wall.every(x => x > 52)).toBe(true);
  expect(new Set(wall).size).toBeGreaterThanOrEqual(2);
});
