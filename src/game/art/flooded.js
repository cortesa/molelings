import { pixelWater, waterRuns } from '../pixelWater.js';
import { paintWaterfall } from './waterfall.js';
import { floodVolume, wetRuns } from '../floodVolume.js';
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

function paintReservoir(rect, level, zone, visualTick) {
  const flood = floodVolume(level, zone, waterlineAt(zone, level.tick));
  const phase = Math.floor(visualTick / 10);
  const surfaceColumns = new Set();
  for (let i = 0; i < zone.right - zone.left; i++) {
    const x = zone.left + i;
    for (const [top, bottom, openSurface] of wetRuns(flood, i)) {
      const full = Math.ceil(top);
      if (full < bottom) rect('rgba(17, 122, 147, .63)', x, full, 1, bottom - full);
      if (bottom - full > 3) rect('rgba(11, 58, 93, .26)', x, full + 2, 1, bottom - full - 2);
      if (openSurface) {
        surfaceColumns.add(x);
        const coverage = top === full ? 1 : full - top;
        const tint = (x + phase) % 13 < 4 ? '111, 212, 203' : '65, 155, 157';
        rect(`rgba(${tint}, ${coverage})`, x, Math.floor(top), 1, 1);
      }
    }
  }
  for (const x of surfaceColumns) {
    if (!surfaceColumns.has(x - 1) || !surfaceColumns.has(x + 1)) rect('#99dbc1', x, Math.floor(flood.surface), 1, 1);
  }
  for (const ripple of level.waterRipples ?? []) {
    if (!surfaceColumns.has(ripple.x)) continue;
    const age = level.tick - ripple.tick;
    const n = Math.floor(age / 3), color = age < 15 ? '#c1f7e3' : '#81d3c3';
    for (const x of [ripple.x + n, ripple.x + n + 1, ripple.x - n, ripple.x - n - 1]) {
      if (surfaceColumns.has(x)) rect(color, x, Math.floor(flood.surface), 1, 1);
    }
  }
}

// A shared painter for both the simulated levels and the map's cutaway lake.
export function paintWaterRuns(rect, cols, visualTick, { tick = 0, waterRipples = [] } = {}) {
  const phase = Math.floor(visualTick / 10);
  for (const [x, runs] of cols.entries()) for (const [top, bottom, surface] of runs) {
    rect('rgba(17, 122, 147, .63)', x, top, 1, bottom - top);
    if (bottom - top > 3) rect('rgba(11, 58, 93, .26)', x, top + 2, 1, bottom - top - 2);
    if (surface) {
      const edge = !cols[x - 1]?.some(([a, b]) => a <= top && top < b)
        || !cols[x + 1]?.some(([a, b]) => a <= top && top < b);
      rect(edge ? '#99dbc1' : (x + phase) % 13 < 4 ? '#6fd4cb' : '#419b9d', x, top, 1, 1);
    }
  }
  for (const ripple of waterRipples) {
    const age = tick - ripple.tick, span = Math.floor(age / 3);
    for (const x of [ripple.x - span, ripple.x + span]) {
      const y = cols[x]?.find(([, , surface]) => surface)?.[0];
      if (y !== undefined) rect(age < 15 ? '#c1f7e3' : '#81d3c3', x, y, 1, 1);
    }
  }
}

export function paintWater(rect, level, visualTick) {
  const actual = pixelWater(level);
  if (actual) return paintWaterRuns(rect, waterRuns(actual), visualTick, level);
  for (const zone of level.definition.water ?? []) {
    if (zone.volume !== undefined) paintContainedPond(rect, level, zone, visualTick);
    else paintReservoir(rect, level, zone, visualTick);
    if (zone.waterfall) paintWaterfall(rect, level, zone, visualTick);
  }
}

export function paintSplashes(rect, level) {
  for (const agent of level.crew) {
    if (agent.role !== 'walk' && agent.role !== 'swim') continue;
    const edge = waterSurface(level, agent.x, agent.y);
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
