import { WIDTH, HEIGHT, firstEligible } from './engine.js';
import { BUILD_ZONE_START, GAP, stairRects } from './terrain.js';
import { paintCave, paintPortals } from './cave.js';

import { paintLemming, SPRITE_HEIGHT } from './sprites.js';

export const DISPLAY_SCALE = 2;

/** Keep all coordinates logical; scale only the canvas backing pixels. */
export function paintDisplay(ctx, level, tool) {
  ctx.setTransform(DISPLAY_SCALE, 0, 0, DISPLAY_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  paint(ctx, level, tool);
}

export function paint(ctx, level, tool) {
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  paintCave(ctx, WIDTH, HEIGHT);
  paintPortals(rect, level.tick);

  if (tool === 'build' && level.tools.build && !level.result) {
    rect('#b9e768', BUILD_ZONE_START, 113, GAP[0] - BUILD_ZONE_START, 1);
    rect('#e1ff9d', GAP[0] - 4, 111, 4, 1);
  }
  for (const slab of stairRects(level.stairs)) rect('#aeb2b6', ...slab);
  const target = firstEligible(level, tool);
  for (const a of level.crew) {
    if (a.role === 'block') rect('#f2cf66', a.x - 4, a.y - SPRITE_HEIGHT - 4, 8, 2);
    if (a === target) {
      rect('#c4ee61', a.x - 8, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x - 8, a.y + 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y + 2, 4, 1);
    }
    const work = a.id === level.stairs?.builderId ? level.stairs.work : 0;
    paintLemming(rect, a, level.tick, work);
  }
}
