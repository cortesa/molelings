import { expect, it } from 'vitest';
import { paintCave, paintPortals } from './cave.js';
import { BACKDROP_PALETTE, createBackdrop } from './art/caveBackdrop.js';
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
  expect(BACKDROP_PALETTE).not.toContain(rock);
  for (const pixel of ['51,130', '50,131', '51,131']) expect(values.get(pixel)).toBe(rock);
  for (const x of [45, 46, 61, 62, 93, 94]) {
    const y = surfaceAt(null, x);
    expect(['#405018', '#596b1b', '#788626', '#8e9530']).toContain(values.get(`${x},${y}`));
    expect(BACKDROP_PALETTE).toContain(values.get(`${x},${y-1}`));
  }
  for (const [rim, direction] of [[GAP[0] - 1, -1], [GAP[1], 1]]) {
    const top = surfaceAt(null, rim);
    for (let dy = 0; dy < 4; dy++) {
      const color = values.get(`${rim},${top + dy}`);
      expect(BACKDROP_PALETTE).not.toContain(color);
      expect(['#405018', '#596b1b', '#788626', '#8e9530']).not.toContain(color);
    }
    expect(BACKDROP_PALETTE).toContain(values.get(`${rim},${top - 1}`));
    const notches = [4, 8, 12, 16, 20, 24].map(offset =>
      Array.from({ length: 8 }, (_, n) => n)
        .find(n => !BACKDROP_PALETTE.includes(values.get(`${rim + n * direction},${top + offset}`))));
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
  const isStone = (x, y) => !BACKDROP_PALETTE.includes(values[y][x]);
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

it.each([[320, 156], [216, 192]])('renders fully opaque, muted background artwork at %i×%i', (width, height) => {
  const pixel = createBackdrop(width, height, 803);
  const changed = createBackdrop(width, height, 880);
  const palette = new Set();
  let different = 0;
  for (let x = 0; x < width; x += 3) for (let y = 0; y < height; y += 3) {
    const color = pixel(x, y);
    const rgb = color.slice(1).match(/../g).map(c => Number.parseInt(c, 16));
    expect(rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722).toBeLessThan(52);
    palette.add(color);
    if (changed(x, y) !== color) different++;
    if (x + 2 < width && y + 2 < height) expect(pixel(x + 2, y + 2)).toBe(color);
  }
  expect(palette.size).toBeGreaterThanOrEqual(5);
  expect(different).toBeGreaterThan(300);
  expect(pixel(width - 1, height - 1)).toMatch(/^#[a-f0-9]{6}$/);
});

it.each([[320, 156, 306], [216, 192, 795]])('carries the same uninterrupted backdrop to the side edges (%i×%i)', (width, height, seed) => {
  const values = Array.from({ length: height }, () => Array(width));
  paintCave({ fillRect(x, y, w, h) {
    for (let dy = y; dy < y + h; dy++) for (let dx = x; dx < x + w; dx++) values[dy][dx] = this.fillStyle;
  } }, width, height, [{ start: 0, end: width, y: height - 20 }], seed);
  const backdrop = createBackdrop(width, height, seed);
  for (let y = 42; y < height - 20; y++) {
    for (let x = 0; x < 14; x++) {
      if (values[y][x] !== backdrop(x, y) || values[y][width - 1 - x] !== backdrop(width - 1 - x, y)) {
        throw Error(`The backdrop was covered at a side edge on row ${y}`);
      }
    }
  }
  expect(BACKDROP_PALETTE).not.toContain(values[1][0]);
  expect(BACKDROP_PALETTE).not.toContain(values[height - 1][width - 1]);
});
