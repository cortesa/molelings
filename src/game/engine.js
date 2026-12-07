export const WIDTH = 320;
export const HEIGHT = 156;
export const GAP = [132, 180];
export const GOAL = 6;
export const TOTAL = 8;
export const STEP_MS = 1000 / 60;

export function createLevel() {
  return { tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, tools: { build: 1, block: 1 }, bridge: null, result: null };
}

export function assign(level, id, tool) {
  const agent = level.crew.find(a => a.id === id);
  if (!agent || agent.role !== 'walk' || agent.y !== 116 || !level.tools[tool] || level.result) return false;
  if (tool === 'build') {
    // The bridge needs solid ground at this ledge and an agent facing the gap.
    if (level.bridge || agent.dir !== 1 || agent.x < 102 || agent.x >= GAP[0]) return false;
    level.bridge = { end: GAP[0], started: level.tick };
    agent.role = 'build';
  } else if (tool === 'block') {
    if (agent.x >= 108 && agent.x <= 184) return false;
    agent.role = 'block';
  } else return false;
  level.tools[tool]--;
  return true;
}

export function pickAgent(level, x, y, radius = 23, tool = null) {
  const eligible = a => a.role === 'walk' && a.y === 116 && (tool !== 'build' ||
    (!level.bridge && a.dir === 1 && a.x >= 102 && a.x < GAP[0]));
  const distance = a => Math.hypot(a.x - x, a.y - 7 - y);
  return level.crew.filter(eligible).filter(a => distance(a) <= radius)
    .sort((a, b) => distance(a) - distance(b) || b.x - a.x)[0];
}

export function step(level) {
  if (level.result) return;
  level.tick++;
  if (level.spawned < TOTAL && (level.tick - 1) % 70 === 0) {
    level.crew.push({ id: ++level.spawned, x: 27, y: 116, dir: 1, role: 'walk' });
  }
  if (level.bridge) {
    level.bridge.end = Math.min(188, GAP[0] + Math.floor((level.tick - level.bridge.started) / 5) * 4);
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
