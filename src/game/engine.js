import { BRICK, EXIT, GAP, GROUND_Y, MAX_BRICKS, platesToCross, stairSpan, surfaceAt, WALK_STEP } from './terrain.js';
import { actionSpeed, brickWorkPerTick } from './effort.js';

export const WIDTH = 320;
export const HEIGHT = 156;
export { GAP } from './terrain.js';
export const GOAL = 6;
export const TOTAL = 8;
export const LEVEL_SECONDS = 45;
export const TICKS_PER_SECOND = 60;
export const STEP_MS = 1000 / TICKS_PER_SECOND;
// Close first pair makes overtaking observable at the new construction pace.
const RELEASE_TICKS = [1, 15, 99, 164, 229, 294, 359, 424];
const FALL_SPEED = 1.65;

export function createLevel() {
  return { tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, leftBehind: 0, tools: { build: 1, block: 1 }, stairs: null, result: null };
}

export function canAssign(level, agent, tool) {
  if (!agent || agent.role !== 'walk' || !level.tools[tool] || level.result) return false;
  if (tool === 'build') return !level.stairs && surfaceAt(level.stairs, agent.x) === agent.y;
  if (tool === 'block') return surfaceAt(level.stairs, agent.x) === agent.y;
  return false;
}

export function assign(level, id, tool) {
  const agent = level.crew.find(a => a.id === id);
  if (!canAssign(level, agent, tool)) return false;
  if (tool === 'build') {
    const { dir, y } = agent;
    // Begin at the builder's leading foot, with the first brick present even on pause.
    const start = dir === 1 ? Math.ceil(agent.x) : Math.floor(agent.x);
    const desired = dir === 1 && start <= GAP[0] && y === GROUND_Y ? platesToCross(start) : MAX_BRICKS;
    const total = Math.min(MAX_BRICKS, desired);
    level.stairs = { start, dir, count: 1, total, work: 0, y, builderId: id };
    agent.role = 'build';
  } else {
    agent.role = 'block';
  }
  level.tools[tool]--;
  return true;
}

export function firstEligible(level, tool) {
  return level.crew.filter(agent => canAssign(level, agent, tool))
    .reduce((first, agent) => !first || agent.x > first.x ? agent : first, null);
}

export function pickAgent(level, x, y, radius = 23, tool = null) {
  const distance = a => Math.hypot(a.x - x, a.y - 7 - y);
  return level.crew.filter(a => tool ? canAssign(level, a, tool) : a.role === 'walk')
    .filter(a => distance(a) <= radius)
    .sort((a, b) => distance(a) - distance(b) || b.x - a.x)[0];
}

function extendStairs(level) {
  const stairs = level.stairs;
  if (!stairs || stairs.count >= stairs.total) return;
  if (!level.crew.some(a => a.id === stairs.builderId && a.role === 'build')) return;
  stairs.work += brickWorkPerTick(BRICK);
  if (stairs.work >= 1) {
    stairs.work -= 1;
    stairs.count++;
  }
}

function advanceAgent(level, agent, blockers) {
  if (agent.role === 'block') return;
  const stairs = level.stairs;
  if (agent.role === 'fall') {
    // Gravity is vertical: use the same x for both the fall and landing check.
    const ground = surfaceAt(stairs, agent.x);
    const y = agent.y + FALL_SPEED;
    if (ground !== null && agent.y <= ground && y >= ground) {
      agent.y = ground;
      agent.role = 'walk';
    } else {
      agent.y = y;
      if (agent.y >= HEIGHT + 8) { agent.role = 'lost'; level.lost++; }
    }
    return;
  }

  const building = agent.role === 'build' && stairs?.builderId === agent.id;
  const speed = actionSpeed(building ? 'build' : 'walk');
  const next = agent.x + agent.dir * speed;
  const distance = building ? (next - stairs.start) * stairs.dir : 0;
  if (building && stairs.count < stairs.total && distance >= stairSpan(stairs.count)) return;

  const ground = surfaceAt(stairs, next);
  if (next < 10 || next >= WIDTH || (ground !== null && ground < agent.y - WALK_STEP) ||
      blockers.some(b => Math.abs(b.x - next) <= 6 && (b.x - agent.x) * agent.dir > 0 &&
        Math.abs(b.y - (ground ?? agent.y)) < 10)) {
    if (building) {
      stairs.total = stairs.count;
      agent.role = 'walk';
    }
    agent.dir *= -1;
    return;
  }
  agent.x = next;
  if (ground === null || ground > agent.y + WALK_STEP) {
    agent.role = 'fall';
    return;
  }
  agent.y = ground;
  if (building && distance >= stairSpan(stairs.count)) agent.role = 'walk';
  if (agent.x >= EXIT.x && agent.y === EXIT.y) { agent.role = 'saved'; level.saved++; }
}

export function step(level) {
  if (level.result) return;
  level.tick++;
  if (level.tick === RELEASE_TICKS[level.spawned]) {
    level.crew.push({ id: ++level.spawned, x: 27, y: GROUND_Y, dir: 1, role: 'walk' });
  }
  const blockers = level.crew.filter(a => a.role === 'block');
  extendStairs(level);
  for (const agent of level.crew) advanceAgent(level, agent, blockers);
  level.crew = level.crew.filter(a => a.role !== 'saved' && a.role !== 'lost');
  const unresolved = TOTAL - level.saved - level.lost;
  if (unresolved === 0 || level.tick >= TICKS_PER_SECOND * LEVEL_SECONDS) {
    level.leftBehind = unresolved;
    level.result = level.saved >= GOAL ? 'win' : 'lose';
  }
}
