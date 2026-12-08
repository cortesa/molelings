import { waterlineAt, waterSurface } from '../water.js';
import { volumePond } from '../pondVolume.js';
import { hash } from './noise.js';

export const FLOODED_THEME = {
  rock: ['#0c1826', '#142837', '#1b3947', '#284e55', '#3a6260', '#4b746c', '#62837b', '#78968a', '#9cb2a0'],
  moss: ['#235f58', '#29776b', '#479384', '#75aea0'],
  shade: '#102531',
  backdrop: ['#061620', '#081e28', '#0a242e', '#0d3036', '#143940', '#1b474c', '#205253', '#29605b', '#316e61'],
};

export function basaltPixel(x, y, layer, seed) {
  const face = y - layer.y;
  if (!face) return '#acbdba';
  const seam = (x + (y >> 1)) % 8;
  if (seam === 0 || (face > 3 && (y + ((x / 8) | 0)) % 9 === 0)) return '#142027';
  return ['#324048', '#424f55', '#55666b'][Math.floor(hash(x >> 2, y >> 2, seed) * 3)];
}

// Contained ponds share their bottom with the collision terrain. Ignore bridges
// here: a slab over the pond doesn't remove the water underneath it.
function paintContainedPond(rect, level, zone, visualTick) {
  const { floors, tops } = volumePond(level, zone);
  const time = Math.floor(visualTick / 10);
  for (const [i, y] of tops.entries()) {
    if (y === null) continue;
    const floor = floors[i], x = zone.left + i, depth = floor - y;
    const light = (x + time) % 13 < 5;
    const fullRow = Math.ceil(y);
    if (fullRow < floor) rect('rgba(17, 122, 147, .63)', x, fullRow, 1, floor - fullRow);
    if (floor - fullRow > 3) rect('rgba(11, 58, 93, .26)', x, fullRow + 2, 1, floor - fullRow - 2);
    const shoreline = depth <= 2 || tops[i - 1] == null || tops[i + 1] == null;
    const tint = shoreline ? '153, 219, 193' : light ? '111, 212, 203' : '65, 155, 157';
    const coverage = y === fullRow ? 1 : fullRow - y;
    rect(`rgba(${tint}, ${coverage})`, x, Math.floor(y), 1, 1);
    if (depth > 2 && (x + time * 2 + Math.floor(x / 8)) % 19 < 4) {
      rect('rgba(106, 218, 198, .32)', x, floor - 1, 1, 1);
    }
  }
  const line = (color, x, length) => {
    for (let i = 0; i < length; i++) {
      const px = x + i, y = tops[px - zone.left];
      if (y != null) rect(color, px, y, 1, 1);
    }
  };
  for (const ripple of level.waterRipples ?? []) {
    const y = tops[ripple.x - zone.left];
    if (y == null) continue;
    const age = level.tick - ripple.tick;
    const distance = Math.floor(age / 3), len = age < 15 ? 3 : 2;
    const color = age < 13 ? '#c1f7e3' : age < 25 ? '#81d3c3' : '#558e92';
    line(color, ripple.x - distance - len, len);
    line(color, ripple.x + distance, len);
    if (ripple.entering && age < 12) {
      const reach = 1 + Math.round(2.5 * Math.sin(age / 12 * Math.PI));
      rect('#c1f7e3', ripple.x + 1 + Math.floor(age / 4), y - reach, 1, 1);
    }
  }
}

export function paintWater(rect, level, visualTick) {
  for (const zone of level.definition.water ?? []) {
    const y = waterlineAt(zone, level.tick);
    if (zone.volume !== undefined) {
      paintContainedPond(rect, level, zone, visualTick);
      continue;
    }
    const width = zone.right - zone.left;
    rect('rgba(17, 119, 142, .46)', zone.left, y, width, level.height - y);
    rect('rgba(84, 224, 214, .51)', zone.left, y, width, 1);
    const phase = Math.floor(visualTick / 12);
    for (let x = zone.left + 2, i = 0; x < zone.right - 2; x += 11, i++) {
      const offset = (phase + i * 3) % 7;
      const at = x + offset;
      if (at < zone.right) rect(i % 2 ? '#a7f1df' : '#50afa9', at, y, Math.min(3, zone.right - at), 1);
      const depth = 4 + (i * 13 + phase) % 23;
      if (at < zone.right && y + depth < level.height) rect('rgba(98, 188, 184, .44)', at, y + depth, 1, 1);
    }
  }
}

export function paintSplashes(rect, level) {
  for (const agent of level.crew) {
    if (agent.role !== 'walk' && agent.role !== 'swim') continue;
    const edge = waterSurface(level, agent.x);
    if (edge === null || agent.y <= edge) continue;
    const swim = agent.role === 'swim';
    const beat = (level.tick + agent.id * 3) % (swim ? 13 : 11);
    if (!swim && beat > 5) continue;
    const x = Math.floor(agent.x) - agent.dir * (swim ? 6 : 3);
    const y = edge - (swim ? beat % 3 : Math.min(beat, 5 - beat) + 1);
    rect('#b9f1e7', x - agent.dir * (beat >> 1), y, 1, 1);
    rect('#79cfc9', x - agent.dir * beat, edge + 1, swim ? 4 : 2, 1);
    if (!swim && beat < 4) rect('#d7ffec', x + agent.dir * 4, y - 1, 1, 1);
  }
}
