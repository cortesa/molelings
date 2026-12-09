import { wadingFactor } from './water.js';
import { actionSpeed } from './effort.js';
import { WALK_STEP } from './terrain.js';
import { insideWalkingBounds, startFall, support, tryRescue } from './world.js';

export const MAX_SAFE_FALL = 32; // logical pixels, measured from ledge to impact
export const IMPACT_TICKS = 24;
const FALL_SPEED = 1.65;
const FALL_CUE_THRESHOLD = 3;

export function holdPosition(level, agent) {
  const floor = support(level, agent.x, agent.y);
  if (floor === null || floor > agent.y) startFall(agent);
}

export function advanceWalker(level, agent, blockers, emit, {
  speed = actionSpeed('walk'), canAdvance, onTurn, onStep, onWall,
} = {}) {
  const next = agent.x + agent.dir * speed * wadingFactor(level, agent);
  if (canAdvance && !canAdvance(next)) return;
  const ground = support(level, next, agent.y);
  const atEdge = !insideWalkingBounds(level, next);
  const atWall = ground !== null && ground < agent.y - WALK_STEP;
  const blocked = blockers.some(b => Math.abs(b.x - next) <= 6 && (b.x - agent.x) * agent.dir > 0 &&
    Math.abs(b.y - (ground ?? agent.y)) < 10);
  if (!atEdge && !blocked && atWall && onWall?.(next)) return;
  if (atEdge || atWall || blocked) {
    onTurn?.();
    agent.dir *= -1;
    return;
  }
  agent.x = next;
  if (ground === null || ground > agent.y + WALK_STEP) {
    startFall(agent);
    return;
  }
  agent.y = ground;
  onStep?.(next);
  tryRescue(level, agent, emit);
}

export function advanceFalling(level, agent, emit, rules) {
  // Gravity is vertical. Falling feet never catch the underside of a step.
  const ground = support(level, agent.x, agent.y, { stairStep: 0 });
  const fall = { speed: FALL_SPEED, protectedLanding: false };
  for (const rule of rules) rule.onFall?.(agent, ground, fall);
  const y = agent.y + fall.speed;
  const landing = ground !== null && agent.y <= ground && y >= ground;
  const fallFrom = agent.fallFrom ?? agent.y;
  const height = (landing ? ground : y) - fallFrom;
  if (agent.y - fallFrom <= FALL_CUE_THRESHOLD && height > FALL_CUE_THRESHOLD) emit?.('fall', agent.id);

  if (landing) {
    agent.y = ground;
    // The short introductory drop does not add to a terrain fall’s damage.
    const impact = ground - (agent.entryFloor ?? fallFrom);
    delete agent.fallFrom;
    delete agent.entryFloor;
    for (const rule of rules) rule.beforeLanding?.(agent, fall);
    if (rules.some(rule => rule.onLanding?.(level, agent, emit))) return;
    if (!fall.protectedLanding && impact > MAX_SAFE_FALL) {
      agent.role = 'impact';
      agent.impactTick = level.tick;
      level.lost++;
      emit?.('lost', agent.id, 'impact');
    } else {
      agent.role = 'walk';
    }
    return;
  }

  agent.y = y;
  if (rules.some(rule => rule.onFallToEdge?.(level, agent))) return;
  if (agent.y >= level.height + 8) {
    agent.role = 'lost';
    level.lost++;
    emit?.('lost', agent.id);
  }
}
