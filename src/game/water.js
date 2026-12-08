import { floodVolume, wetRuns } from './floodVolume.js';
import { recordDrowning } from './drowning.js';
import { volumePond } from './pondVolume.js';
import { SPRITE_HEIGHT } from './geometry.js';

export const MAX_WADING_DEPTH = SPRITE_HEIGHT / 2;
const FREE_WADING_DEPTH = 3;
const SLOWEST_WADING = 1 / 3;

export function waterlineAt(zone, tick) {
  const { surface, rise } = zone;
  if (!rise) return surface;
  const elapsed = Math.max(0, tick - rise.startTick);
  const trickle = rise.trickle ? Math.min(rise.trickle.pixels, Math.floor(tick / rise.trickle.ticksPerPixel)) : 0;
  const risePixels = Math.max(trickle, Math.floor(elapsed / rise.ticksPerPixel));
  return Math.max(rise.to, surface - risePixels);
}

export function waterSurface(level, x, feet) {
  let surface = null;
  for (const zone of level.definition.water ?? []) {
    if (x >= zone.left && x < zone.right) {
      const col = Math.floor(x) - zone.left;
      const scheduled = waterlineAt(zone, level.tick);
      if (zone.volume !== undefined) {
        const y = volumePond(level, zone).tops[col];
        if (y !== null) surface = Math.min(surface ?? Infinity, y);
      } else if (zone.reservoir) {
        for (const [top, bottom] of wetRuns(floodVolume(level, zone, scheduled), col)) {
          if (feet == null || (feet >= top && feet <= bottom)) surface = Math.min(surface ?? Infinity, top);
        }
      } else {
        surface = Math.min(surface ?? Infinity, scheduled);
      }
    }
  }
  return surface;
}

function waterDepth(level, agent) {
  const surface = waterSurface(level, agent.x, agent.y);
  return surface === null ? 0 : Math.max(0, agent.y - surface);
}

export const isUnderwater = (level, agent) => waterDepth(level, agent) > MAX_WADING_DEPTH;

export function wadingFactor(level, agent) {
  const ratio = (waterDepth(level, agent) - FREE_WADING_DEPTH) / (MAX_WADING_DEPTH - FREE_WADING_DEPTH);
  return 1 - (1 - SLOWEST_WADING) * Math.max(0, Math.min(1, ratio));
}

export function resolveWater(level, agent, emit) {
  if (agent.role === 'swim' || !isUnderwater(level, agent)) return false;
  if (agent.swimmer) {
    agent.role = 'swim';
    agent.y = waterSurface(level, agent.x, agent.y) + Math.ceil(MAX_WADING_DEPTH);
    delete agent.fallFrom;
    delete agent.entryFloor;
    delete agent.umbrellaOpen;
    delete agent.workSite;
    return false;
  }
  recordDrowning(level, agent, waterSurface(level, agent.x, agent.y));
  agent.role = 'lost';
  level.lost++;
  emit?.('lost', agent.id, 'water');
  return true;
}

export function recordWaterSteps(level, agent, previousX, previousY) {
  if (agent.role !== 'walk' || (previousX === agent.x && previousY === agent.y)) return;
  const surface = waterSurface(level, agent.x, agent.y);
  if (surface === null || agent.y <= surface) return;
  const before = waterSurface(level, previousX, previousY);
  const entering = before === null || previousY <= before;
  if (!entering && (level.tick + agent.id * 3) % 12 !== 0) return;
  level.waterRipples.push({ x: Math.floor(agent.x), tick: level.tick, entering });
}

export function advanceWaterRipples(level) {
  level.waterRipples = level.waterRipples.filter(({ tick }) => level.tick - tick < 38);
}
