import { firstEligible, hatchOpening, isExitClosed } from './engine.js';
import { stairRects } from './terrain.js';
import { paintBlast, paintCrater, paintFuse } from './blastArt.js';
import { HATCH_LIP_HEIGHT } from './hatchArt.js';
import { paintDigChips, paintShaft } from './dig.js';
import { paintCave, paintPortals } from './cave.js';

import { paintTunnel, paintTunnelChips, tunnelSwingProgress } from './tunnel.js';
import { paintUmbrella } from './umbrella.js';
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
  const { width, height } = level;
  const { platforms, seed, entrance, exit } = level.definition;
  paintCave(ctx, width, height, platforms, seed);
  for (const crater of level.craters) paintCrater(rect, crater, width, height);
  for (const shaft of level.shafts) paintShaft(rect, shaft, width, height);
  for (const tunnel of level.tunnels) paintTunnel(rect, tunnel, width, height);
  paintPortals(rect, level.tick, entrance, exit, { exitClosed: isExitClosed(level), hatchOpen: hatchOpening(level) });

  for (const slab of stairRects(level.stairs, platforms, level.craters, level.shafts, height, level.tunnels)) rect('#aeb2b6', ...slab);
  const target = firstEligible(level, tool);
  for (const a of level.crew) {
    if (a === target) {
      rect('#c4ee61', a.x - 8, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x - 8, a.y + 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y + 2, 4, 1);
    }
    const work = a.role === 'tunnel' ? tunnelSwingProgress(a.tunnel, level.tick) : a.role === 'dig' ? a.shaft.work : a.id === level.stairs?.builderId ? level.stairs.work : 0;
    const draw = a.entryFloor === undefined ? rect : (color, x, y, w, h) => {
      if (y >= entrance.y - HATCH_LIP_HEIGHT) rect(color, x, y, w, h);
    };
    paintLemming(draw, a, level.tick, work);
    if (a.umbrellaOpen) paintUmbrella(draw, Math.floor(a.x), Math.floor(a.y) - SPRITE_HEIGHT - 6);
    else if (a.umbrella && a.role === 'walk') {
      // A folded umbrella on the backpack, not another floating marker.
      const back = a.x - a.dir * 4;
      rect('#47324b', back, a.y - 7, 2, 5);
      rect('#74d5bc', back, a.y - 7, 1, 4);
    }
    if (a.tunnelPending && (a.role === 'walk' || a.role === 'fall')) {
      const back = a.x - a.dir * 5;
      draw('#715369', back, a.y - 11, 1, 5);
      draw('#e0dfe0', back - 1, a.y - 11, 3, 1);
    }
    paintFuse(rect, a, level.tick);
  }
  for (const tunnel of level.tunnels) paintTunnelChips(rect, tunnel, level.tick);
  for (const shaft of level.shafts) paintDigChips(rect, shaft, level.tick);
  for (const crater of level.craters) paintBlast(rect, crater, level.tick);
}
