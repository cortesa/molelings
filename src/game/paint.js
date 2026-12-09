import { paintDrowning } from './art/drowning.js';
import { visibleDrownings } from './drowning.js';
import { waterSurface } from './water.js';
import { firstEligible, hatchOpening, isExitClosed } from './engine.js';
import { stairRects } from './terrain.js';
import { paintBlast, cutCrater } from './blastArt.js';
import { HATCH_LIP_HEIGHT } from './geometry.js';
import { paintDigChips, cutShaft } from './dig.js';
import { paintCave, paintPortals } from './cave.js';

import { preserveMaterials } from './materials.js';
import { cutTunnel, paintTunnelChips } from './tunnel.js';
import { paintSkillEquipment, skillAnimationProgress } from './skills/appearance.js';
import { paintLemming, SPRITE_HEIGHT } from './sprites.js';
import { visibleRescues } from './rescue.js';
import { paintSplashes, paintWater } from './art/flooded.js';
import { paintRescue } from './rescueArt.js';
import { paintLiquidFixtures } from './art/liquidFixtures.js';

export const DISPLAY_SCALE = 2;

/** Keep all coordinates logical; scale only the canvas backing pixels. */
export function paintDisplay(ctx, level, tool, visualTick = level.tick) {
  ctx.setTransform(DISPLAY_SCALE, 0, 0, DISPLAY_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  paint(ctx, level, tool, visualTick);
}

export function paint(ctx, level, tool, visualTick = level.tick) {
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  const { width, height } = level;
  const { platforms, seed, entrance, exit, world } = level.definition;
  const exposeBackdrop = preserveMaterials(paintCave(ctx, width, height, platforms, seed, world), platforms, height);
  for (const crater of level.craters) cutCrater(exposeBackdrop, crater, width, height);
  for (const shaft of level.shafts) cutShaft(exposeBackdrop, shaft, width, height);
  for (const tunnel of level.tunnels) cutTunnel(exposeBackdrop, tunnel, width, height);
  const rescues = visibleRescues(level, visualTick);
  paintPortals(rect, level.tick, entrance, exit, {
    exitClosed: isExitClosed(level) && rescues.length === 0, hatchOpen: hatchOpening(level), world,
  });

  for (const slab of stairRects(level.stairs, platforms, level.craters, level.shafts, height, level.tunnels)) rect('#aeb2b6', ...slab);
  for (const rescue of rescues) paintRescue(rect, rescue, exit, visualTick);
  const target = firstEligible(level, tool);
  for (const a of level.crew) {
    if (a === target) {
      rect('#c4ee61', a.x - 8, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y - SPRITE_HEIGHT - 2, 4, 1);
      rect('#c4ee61', a.x - 8, a.y + 2, 4, 1);
      rect('#c4ee61', a.x + 5, a.y + 2, 4, 1);
    }
    const work = skillAnimationProgress(level, a);
    const draw = a.entryFloor === undefined ? rect : (color, x, y, w, h) => {
      if (y >= entrance.y - HATCH_LIP_HEIGHT) rect(color, x, y, w, h);
    };
    paintLemming(draw, a, level.tick, work);
    paintSkillEquipment(rect, draw, a, level.tick);
  }
  for (const tunnel of level.tunnels) paintTunnelChips(rect, tunnel, level.tick);
  for (const shaft of level.shafts) paintDigChips(rect, shaft, level.tick);
  for (const crater of level.craters) paintBlast(rect, crater, level.tick);
  paintLiquidFixtures(rect, level.definition);
  paintWater(rect, level, visualTick);
  if (level.definition.water) {
    paintSplashes(rect, level);
    for (const mark of visibleDrownings(level, visualTick)) {
      paintDrowning(rect, mark, visualTick, waterSurface(level, mark.x) ?? mark.surface);
    }
  }
}
