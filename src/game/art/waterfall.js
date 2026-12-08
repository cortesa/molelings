import { solidAt } from '../terrain.js';
import { waterSurface } from '../water.js';

// The falling stream is decoration; the reservoir's own supply controls depth.
export function paintWaterfall(rect, level, zone, tick) {
  const { x, top, width } = zone.waterfall;
  const line = waterSurface(level, x);
  if (line === null || line <= top) return;
  const bottom = Math.floor(line);
  const { platforms } = level.definition;
  const { craters, shafts, height, tunnels } = level;
  const open = (px, py) => !solidAt(null, px, py, platforms, craters, shafts, height, tunnels);
  const phase = Math.floor(tick / 2);
  for (let y = top; y < bottom; y++) {
    for (let offset = 0; offset < width; offset++) {
      const px = x - 1 + offset;
      if (!open(px, y)) continue;
      const fleck = (y - phase + offset * 4 + 12800) % 13;
      const color = offset === width - 1 ? 'rgba(77, 165, 173, .40)'
        : fleck < 3 ? '#98e5d6' : offset === 0 ? '#3d9aab' : '#63bdc3';
      rect(color, px, y, 1, 1);
    }
    const sway = Math.floor((y + phase) / 5) % 4;
    if ((y - phase * 2 + 12800) % 11 === 0 && open(x + 2 + (sway % 2), y)) {
      rect('#82d4ce', x + 2 + sway % 2, y, 1, 1);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const px = x + i;
    const span = (phase + Math.abs(i * 3)) % 10;
    const surface = waterSurface(level, px);
    if (surface === null || Math.floor(surface) !== bottom) continue;
    if (span < 6 && open(px, bottom)) rect(span < 3 ? '#cbf9e8' : '#7ccdc9', px, bottom, 1, 1);
    if (span < 3 && open(px, bottom - 2 - span)) rect('#9cddd5', px, bottom - 2 - span, 1, 1);
  }
}
