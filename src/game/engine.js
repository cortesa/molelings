import { pixelWater } from './pixelWater.js';
import { advanceWaterRipples, resolveWater, recordWaterSteps } from './water.js';
import { BLAST_TICKS } from './nuke.js';
import { RAVINE } from './levels.js';
import { advanceFalling, advanceWalker, IMPACT_TICKS } from './movement.js';
import { FALL_RULES, PRE_MOVE, PREPARE_RULES, ROLE_RULES, WALK_RULES, WALL_RULES } from './skills/index.js';
import { advanceHatch, createWorld, HATCH_GREETING_TICK, spawnIfReady, TICKS_PER_SECOND } from './world.js';

export { assign, canAssign, firstEligible } from './skills/index.js';
export { WIDTH, HEIGHT, STEP_MS, TICKS_PER_SECOND, HATCH_RELEASE_TICKS, HATCH_OPEN_TICKS, HATCH_GREETING_TICK,
  hatchOpening, isExitClosed } from './world.js';
export { MAX_SAFE_FALL, IMPACT_TICKS } from './movement.js';
export { GAP } from './terrain.js';
export const GOAL = RAVINE.goal;
export const TOTAL = RAVINE.releaseTicks.length;
export const LEVEL_SECONDS = RAVINE.seconds;

export function createLevel(definition = RAVINE, { intro = false } = {}) {
  return createWorld(definition, intro);
}

function advanceAgent(level, agent, blockers, emit) {
  for (const rule of PREPARE_RULES) rule.prepareAgent(level, agent);
  const perform = ROLE_RULES[agent.role];
  if (perform) return perform(level, agent, blockers, emit);
  if (agent.role === 'fuse') return;
  if (agent.role === 'impact') {
    if (level.tick - agent.impactTick >= IMPACT_TICKS) agent.role = 'lost';
    return;
  }
  if (agent.role === 'fall') return advanceFalling(level, agent, emit, FALL_RULES);
  return advanceWalker(level, agent, blockers, emit, {
    canAdvance: next => WALK_RULES.every(rule => rule.canWalkTo(level, agent, next)),
    onWall: next => WALL_RULES.some(rule => rule.onWall(level, agent, next)),
  });
}

export function step(level, emit) {
  if (level.result) return;
  if (!advanceHatch(level)) {
    if (level.introTick === 1) emit?.('hatch');
    if (level.introTick === HATCH_GREETING_TICK) emit?.('greeting');
    return;
  }
  level.tick++;
  spawnIfReady(level, emit);
  // Finish fuses before extending terrain or moving the crew.
  for (const rule of PRE_MOVE) rule.beforeCrew(level, emit);
  if (level.waterRipples) {
    pixelWater(level);
    advanceWaterRipples(level);
  }
  const blockers = level.crew.filter(a => a.role === 'block');
  const previouslySaved = level.saved;
  for (const agent of level.crew) {
    if (agent.role === 'lost' || (agent.role !== 'impact' && resolveWater(level, agent, emit))) continue;
    const previousX = agent.x, previousY = agent.y;
    advanceAgent(level, agent, blockers, emit);
    if (level.waterRipples) recordWaterSteps(level, agent, previousX, previousY);
    if (!['lost', 'saved', 'impact'].includes(agent.role)) resolveWater(level, agent, emit);
  }
  level.crew = level.crew.filter(a => a.role !== 'saved' && a.role !== 'lost');
  finishRoundIfReady(level, previouslySaved);
}


function finishRoundIfReady(level, previouslySaved) {
  const { releaseTicks, goal, seconds } = level.definition;
  const unresolved = releaseTicks.length - level.saved - level.lost;
  if (unresolved === 0 && level.saved > previouslySaved) level.exitSealedByRescue = true;
  const particles = level.craters.some(crater => level.tick - crater.tick < BLAST_TICKS);
  if (level.nuke) {
    if (level.crew.length === 0 && !particles) {
      level.result = 'nuke';
      level.leftBehind = unresolved;
    }
    return;
  }
  if (particles || level.crew.some(a => a.blastAt !== undefined)) return;
  if ((unresolved === 0 && !level.crew.some(a => a.role === 'impact')) || level.tick >= TICKS_PER_SECOND * seconds) {
    level.leftBehind = unresolved;
    level.result = level.saved >= goal ? 'win' : 'lose';
  }
}
