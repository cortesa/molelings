import { expect, it, vi } from 'vitest';
import { FISSURE } from './levels.js';
import { layoutForScreen } from './portrait.js';
import { createLevel } from './engine.js';
import { createBackdrop } from './art/caveBackdrop.js';
import { paint } from './paint.js';
import { paintCave } from './cave.js';
import { removedAt } from './nuke.js';
import { dugAt } from './dig.js';
import { tunnelAt } from './tunnel.js';
import { support } from './world.js';

function imageOf(level) {
  const { width, height } = level;
  const pixels = Array.from({ length: height }, () => Array(width));
  paint({ fillRect(x, y, w, h) {
    for (let row = Math.max(0, y); row < Math.min(y + h, height); row++) {
      for (let col = Math.max(0, x); col < Math.min(x + w, width); col++) {
        pixels[row][col] = this.fillStyle;
      }
    }
  } }, level, 'blast');
  return pixels;
}

it.each([false, true])('exposes the actual artwork under craters, shafts and tunnels (portrait: %s)', portrait => {
  const def = layoutForScreen(FISSURE, portrait);
  const level = createLevel({ ...def, entrance: { ...def.entrance, x: 25 } });
  const { width, height } = level;
  const y = def.entrance.y;
  level.tick = 100; // Only the permanent cuts remain, not the particles.
  const before = imageOf(level);
  const background = createBackdrop(width, height, def.seed);
  const originalFloor = support(level, 91, y);
  level.craters = [{ x: 91, y: y - 6, tick: 1, id: 1 }];
  level.shafts = [{ left: 102, right: 118, top: y - 1, bottom: y + 11, lastCut: 2 }];
  level.tunnels = [{ left: 102, right: 143, top: y + 7, floor: y + 16, startedAt: 1, lastCut: 2 }];
  const after = imageOf(level);
  let changedRock = 0, unchangedAir = 0;
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
    const cut = removedAt(level.craters, col, row) || dugAt(level.shafts, col, row) || tunnelAt(level.tunnels, col, row);
    if (!cut) {
      if (after[row][col] !== before[row][col]) throw Error(`Pixel outside mask changed at ${col},${row}`);
    } else {
      const expected = background(col, row);
      if (after[row][col] !== expected) throw Error(`Cut did not reveal backdrop at ${col},${row}`);
      if (expected !== before[row][col]) changedRock++; else unchangedAir++;
    }
  }
  expect(changedRock).toBeGreaterThan(300);
  expect(unchangedAir).toBeGreaterThan(300);
  expect(support(level, 91, y)).toBeGreaterThan(originalFloor);
});

it('caches separate background and rock canvases and reuses the background after a cut', () => {
  const doc = { createElement: vi.fn(() => ({ getContext: () => ({ fillRect() {} }) })) };
  const ctx = { canvas: { ownerDocument: doc }, drawImage: vi.fn() };
  const terrain = [{ start: 0, end: 40, y: 29 }];
  const expose = paintCave(ctx, 40, 45, terrain, 72);
  expect(doc.createElement).toHaveBeenCalledTimes(2);
  const [[background], [rock]] = ctx.drawImage.mock.calls;
  expect(background).not.toBe(rock);
  expose(10, 25, 4, 8);
  expect(ctx.drawImage).toHaveBeenLastCalledWith(background, 10, 25, 4, 8, 10, 25, 4, 8);
  paintCave(ctx, 40, 45, terrain, 72);
  expect(doc.createElement).toHaveBeenCalledTimes(2);
  expect(ctx.drawImage).toHaveBeenLastCalledWith(rock, 0, 0);
});
