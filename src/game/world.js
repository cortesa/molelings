import { isUnderwater } from './water.js';
import { solidAt, surfaceAt, WORLD_HEIGHT } from './terrain.js';
import { ENTRY_DROP } from './geometry.js';
import { recordRescue } from './rescue.js';

export const WIDTH = 320;
export const HEIGHT = WORLD_HEIGHT;
export const TICKS_PER_SECOND = 60;
export const STEP_MS = 1000 / TICKS_PER_SECOND;
export const HATCH_OPEN_TICKS = 18;
export const HATCH_RELEASE_TICKS = TICKS_PER_SECOND;
export const HATCH_GREETING_TICK = HATCH_RELEASE_TICKS - 9;

export function createWorld(definition, intro) {
  return {
    definition, width: definition.width ?? WIDTH, height: definition.height ?? HEIGHT,
    introTick: intro ? 0 : HATCH_RELEASE_TICKS, enterViaHatch: intro,
    tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, leftBehind: 0,
    tools: { ...definition.tools }, stairs: null, result: null, craters: [], shafts: [], tunnels: [],
    waterRipples: definition.water?.some(zone => zone.contained) ? [] : null,
    nuke: false, exitSealedByRescue: false, rescueAnimations: [],
  };
}

export function hatchOpening(level) {
  return Math.max(0, Math.min(1, level.introTick / HATCH_OPEN_TICKS));
}

export function advanceHatch(level) {
  if (level.introTick < HATCH_RELEASE_TICKS) level.introTick++;
  return level.introTick === HATCH_RELEASE_TICKS;
}

export function spawnIfReady(level, emit) {
  const { releaseTicks, entrance } = level.definition;
  if (level.nuke || level.tick !== releaseTicks[level.spawned]) return;
  const agent = { id: ++level.spawned, ...entrance, role: 'walk' };
  if (level.enterViaHatch) {
    agent.entryFloor = agent.y;
    agent.y -= ENTRY_DROP;
    startFall(agent);
  }
  level.crew.push(agent);
  emit?.('spawn', agent.id);
}

export const support = (level, x, y, options) => surfaceAt(level.stairs, x, level.definition.platforms,
  level.craters, level.shafts, y, level.height, level.tunnels, options);
export const hasRock = (level, x, y) => solidAt(level.stairs, Math.floor(x), y, level.definition.platforms,
  level.craters, level.shafts, level.height, level.tunnels);
export const hasTerrain = (level, x, y) => solidAt(null, Math.floor(x), y, level.definition.platforms,
  level.craters, level.shafts, level.height, level.tunnels);
export const insideWalkingBounds = (level, x) => x >= 10 && x < level.width;

export const isExitClosed = level => level.nuke || level.exitSealedByRescue || level.result === 'win';

export function startFall(agent) {
  agent.role = 'fall';
  agent.fallFrom = agent.y;
  delete agent.workSite;
}

export function tryRescue(level, agent, emit) {
  const exit = level.definition.exit;
  if (isExitClosed(level) || isUnderwater(level, agent) || Math.abs(agent.x - exit.x) >= 1 || agent.y !== exit.y) return;
  recordRescue(level, agent);
  agent.role = 'saved';
  level.saved++;
  emit?.('rescue', agent.id);
}
