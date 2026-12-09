import { expect, it } from 'vitest';
import { paintCave } from '../cave.js';
import { createLevel } from '../engine.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from '../levels/flooded.js';
import { pixelWater, waterRuns } from '../pixelWater.js';
import { solidAt } from '../terrain.js';
import { FLOODED_THEME, paintWater } from './flooded.js';

const rockColors = new Set([
  ...FLOODED_THEME.rock, ...FLOODED_THEME.moss,
  '#acbdba', '#142027', '#324048', '#424f55', '#55666b',
  '#f0b976', '#572a20',
]);

it.each([...FLOODED_LEVELS, ...FLOODED_PORTRAITS])(
  'draws a solid shore at every horizontal wet-wall contact in $id ($width px)', definition => {
    const level = createLevel(definition);
    const { width, height } = level;
    const visibleRock = new Uint8Array(width * height);
    paintCave({
      fillStyle: '',
      fillRect(x, y, w, h) {
        if (!rockColors.has(this.fillStyle)) return;
        for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) {
          if (col >= 0 && col < width && row >= 0 && row < height) visibleRock[row * width + col] = 1;
        }
      },
    }, width, height, definition.platforms, definition.seed, definition.world);
    let touches = 0;
    for (const tick of [0, 340, 620, 980, 1600]) {
      level.tick = tick;
      const active = pixelWater(level);
      const drawnWater = new Set();
      paintWater((_, x, top, w, h) => {
        for (let y = top; y < top + h; y++) drawnWater.add(y * width + x);
      }, level, tick);
      for (const [x, runs] of waterRuns(active).entries()) for (const [top, bottom] of runs) {
        for (let y = top; y < bottom; y++) {
          expect(drawnWater.has(y * width + x)).toBe(true);
          for (const side of [x - 1, x + 1]) {
            if (side < 0 || side >= width || !solidAt(null, side, y, definition.platforms, [], [], height)) continue;
            if (!visibleRock[y * width + side]) {
              throw new Error(`Water drawn at (${x},${y}) borders invisible solid rock at (${side},${y}), tick ${tick}`);
            }
            touches++;
          }
        }
      }
    }
    expect(touches).toBeGreaterThan(0);
  },
);
