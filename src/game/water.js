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
  return Math.max(rise.to, surface - Math.floor(elapsed / rise.ticksPerPixel));
}

export function waterSurface(level, x) {
  let surface = null;
  for (const zone of level.definition.water ?? []) {
    if (x >= zone.left && x < zone.right) {
      const y = zone.volume === undefined ? waterlineAt(zone, level.tick)
        : volumePond(level, zone).tops[Math.floor(x) - zone.left];
      if (y !== null) surface = Math.min(surface ?? Infinity, y);
    }
  }
  return surface;
}

function waterDepth(level, agent) {
  const surface = waterSurface(level, agent.x);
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
    agent.y = waterSurface(level, agent.x) + Math.ceil(MAX_WADING_DEPTH);
    delete agent.fallFrom;
    delete agent.entryFloor;
    delete agent.umbrellaOpen;
    delete agent.workSite;
    return false;
  }
  recordDrowning(level, agent, waterSurface(level, agent.x));
  agent.role = 'lost';
  level.lost++;
  emit?.('lost', agent.id, 'water');
  return true;
}

export function recordWaterSteps(level, agent, previousX, previousY) {
  if (agent.role !== 'walk' || (previousX === agent.x && previousY === agent.y)) return;
  const surface = waterSurface(level, agent.x);
  if (surface === null || agent.y <= surface) return;
  const before = waterSurface(level, previousX);
  const entering = before === null || previousY <= before;
  if (!entering && (level.tick + agent.id * 3) % 12 !== 0) return;
  level.waterRipples.push({ x: Math.floor(agent.x), tick: level.tick, entering });
}

export function advanceWaterRipples(level) {
  level.waterRipples = level.waterRipples.filter(({ tick }) => level.tick - tick < 38);
}
