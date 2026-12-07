export const WIDTH = 320;
export const HEIGHT = 156;
export const GAP = [132, 180];
export const GOAL = 6;
export const TOTAL = 8;
export const STEP_MS = 1000 / 60;

export function createLevel() {
  return { tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, tools: { build: 1, block: 1 }, bridge: null, result: null };
}

export function canAssign(level, agent, tool) {
  if (!agent || agent.role !== 'walk' || agent.y !== 116 || !level.tools[tool] || level.result) return false;
  if (tool === 'build') return !level.bridge && agent.dir === 1 && agent.x < GAP[0];
  if (tool === 'block') return agent.x < 108 || agent.x > 184;
  return false;
}

export function assign(level, id, tool) {
  const agent = level.crew.find(a => a.id === id);
  if (!canAssign(level, agent, tool)) return false;
  if (tool === 'build') {
    level.bridge = { end: GAP[0], started: null, builderId: id };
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
  return level.crew.filter(a => tool ? canAssign(level, a, tool) : a.role === 'walk' && a.y === 116)
    .filter(a => distance(a) <= radius)
    .sort((a, b) => distance(a) - distance(b) || b.x - a.x)[0];
}

export function step(level) {
  if (level.result) return;
  level.tick++;
  if (level.spawned < TOTAL && (level.tick - 1) % 70 === 0) {
    level.crew.push({ id: ++level.spawned, x: 27, y: 116, dir: 1, role: 'walk' });
  }
  if (level.bridge) {
    const bridge = level.bridge;
    if (bridge.started === null && level.crew.some(a => a.id === bridge.builderId && a.x >= GAP[0] - 4)) {
      bridge.started = level.tick;
    }
    if (bridge.started !== null) {
      bridge.end = Math.min(188, GAP[0] + Math.floor((level.tick - bridge.started) / 5) * 4);
    }
  }
  const blockers = level.crew.filter(a => a.role === 'block');
  for (const agent of level.crew) {
    if (agent.role === 'block') continue;
    if (agent.role === 'fall') {
      agent.y += 1.65;
      if (agent.y >= HEIGHT + 8) { agent.role = 'lost'; level.lost++; }
      continue;
    }
    const next = agent.x + agent.dir * 0.63;
    if (next < 10 || blockers.some(b => Math.abs(b.x - next) <= 6 && (b.x - agent.x) * agent.dir > 0)) {
      agent.dir *= -1;
      continue;
    }
    if (next >= GAP[0] && next < GAP[1] && next + 1 >= (level.bridge?.end ?? GAP[0])) {
      if (level.bridge && agent.dir === 1) continue; // Queue behind the working builder.
      agent.x = next;
      agent.role = 'fall';
      continue;
    }
    agent.x = next;
    if (agent.role === 'build' && agent.x >= GAP[1]) agent.role = 'walk';
    if (agent.x >= 286) { agent.role = 'saved'; level.saved++; }
  }
  level.crew = level.crew.filter(a => a.role !== 'saved' && a.role !== 'lost');
  if (level.saved >= GOAL) level.result = 'win';
  else if (TOTAL - level.lost - blockers.length < GOAL || level.tick >= 60 * 45) level.result = 'lose';
}
