import { BRICK, EXIT, GAP, GROUND_Y, surfaceAt } from './terrain.js';

export const WIDTH = 320;
export const HEIGHT = 156;
export { GAP } from './terrain.js';
export const GOAL = 6;
export const TOTAL = 8;
export const STEP_MS = 1000 / 60;

export function createLevel() {
  return { tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, tools: { build: 1, block: 1 }, stairs: null, result: null };
}

export function canAssign(level, agent, tool) {
  if (!agent || agent.role !== 'walk' || !level.tools[tool] || level.result) return false;
  if (tool === 'build') return !level.stairs && agent.dir === 1 && agent.y === GROUND_Y && agent.x < GAP[0];
  if (tool === 'block') return surfaceAt(level.stairs, agent.x) === agent.y;
  return false;
}

export function assign(level, id, tool) {
  const agent = level.crew.find(a => a.id === id);
  if (!canAssign(level, agent, tool)) return false;
  if (tool === 'build') {
    level.stairs = { start: null, count: 0, y: agent.y, started: null, builderId: id };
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

function extendStairs(level, blockers) {
  const stairs = level.stairs;
  if (!stairs) return;
  if (stairs.start === null) {
    const builder = level.crew.find(a => a.id === stairs.builderId);
    if (!builder || builder.role !== 'build' || builder.dir !== 1) return;
    const blocker = blockers.find(b => b.x > builder.x && b.x - builder.x <= 20 && b.y === builder.y);
    // Start early when there is a blocker near the lip, so the steps clear its head.
    if (blocker && builder.x >= GAP[0] - 34) {
      stairs.start = Math.ceil(builder.x);
    } else if (builder.x >= GAP[0] - BRICK) {
      stairs.start = GAP[0];
    } else return;
    stairs.started = level.tick;
  }
  const total = Math.ceil((GAP[1] - stairs.start) / BRICK);
  stairs.count = Math.min(total, 1 + Math.floor((level.tick - stairs.started) / 5));
}

function advanceAgent(level, agent, blockers) {
  if (agent.role === 'block') return;
  const next = agent.x + agent.dir * 0.63;
  if (agent.role === 'fall') {
    const ground = surfaceAt(level.stairs, next);
    const y = agent.y + 1.65;
    agent.x = next;
    if (ground !== null && agent.y <= ground && y >= ground) {
      agent.y = ground;
      agent.role = 'walk';
    } else {
      agent.y = y;
      if (agent.y >= HEIGHT + 8) { agent.role = 'lost'; level.lost++; }
    }
    return;
  }
  const stairs = level.stairs;
  if (agent.dir === 1 && stairs?.start != null && next < GAP[1] &&
      next >= stairs.start + stairs.count * BRICK) return;

  const ground = surfaceAt(stairs, next);
  if (next < 10 || (ground !== null && ground < agent.y - BRICK) ||
      blockers.some(b => Math.abs(b.x - next) <= 6 && (b.x - agent.x) * agent.dir > 0 &&
        Math.abs(b.y - (ground ?? agent.y)) < 10)) {
    agent.dir *= -1;
    return;
  }
  agent.x = next;
  if (ground === null || ground > agent.y + BRICK) {
    agent.role = 'fall';
    return;
  }
  agent.y = ground;
  if (agent.role === 'build' && agent.x >= GAP[1]) agent.role = 'walk';
  if (agent.x >= EXIT.x && agent.y === EXIT.y) { agent.role = 'saved'; level.saved++; }
}

export function step(level) {
  if (level.result) return;
  level.tick++;
  if (level.spawned < TOTAL && (level.tick - 1) % 70 === 0) {
    level.crew.push({ id: ++level.spawned, x: 27, y: GROUND_Y, dir: 1, role: 'walk' });
  }
  const blockers = level.crew.filter(a => a.role === 'block');
  extendStairs(level, blockers);
  for (const agent of level.crew) advanceAgent(level, agent, blockers);
  level.crew = level.crew.filter(a => a.role !== 'saved' && a.role !== 'lost');
  if (level.saved >= GOAL) level.result = 'win';
  else if (TOTAL - level.lost - blockers.length < GOAL || level.tick >= 60 * 45) level.result = 'lose';
}
