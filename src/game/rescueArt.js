import { exitOpening, RESCUE_TICKS } from './rescue.js';
import { paintLemming, SPRITE_HEIGHT } from './sprites.js';

const HOP_TICKS = 8;
const HOP_HEIGHT = 5;
const colorCache = new Map();

function inPortal(color) {
  if (!colorCache.has(color)) {
    const rgb = Number.parseInt(color.slice(1), 16);
    const r = Math.round((rgb >> 16) * .68);
    const g = Math.round(((rgb >> 8) & 255) * .72 + 9);
    const b = Math.round((rgb & 255) * .76 + 10);
    colorCache.set(color, '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
  }
  return colorCache.get(color);
}

export function paintRescue(rect, rescue, exit, tick) {
  const age = tick - rescue.tick;
  if (age < 0 || age >= RESCUE_TICKS) return;
  const opening = exitOpening(exit);
  const inward = Math.min(1, age / HOP_TICKS);
  const drop = Math.max(0, (age - HOP_TICKS) / (RESCUE_TICKS - HOP_TICKS));
  const y = rescue.y - HOP_HEIGHT * (1 - (1 - inward) ** 2) + (SPRITE_HEIGHT + HOP_HEIGHT) * drop ** 2;
  // Ease the occlusion as the mole passes the arch, especially on compact exits.
  const approach = Math.max(0, 1 - (age - HOP_TICKS) / 6);
  const canopy = Math.ceil(approach * SPRITE_HEIGHT);
  const margin = Math.ceil(approach * 2);
  const draw = age < HOP_TICKS ? rect : (color, x, py, w, h) => {
    if (x >= opening.left - margin && x < opening.right + margin &&
        py >= opening.top - canopy && py < opening.bottom + margin) {
      rect(inPortal(color), x, py, w, h);
    }
  };
  paintLemming(draw, { ...rescue, role: 'fall', y, x: rescue.x + (opening.x - rescue.x) * inward }, tick, 0);
}
