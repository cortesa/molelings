export const DROWN_TICKS = 37;
export const BUBBLE_TICKS = [8, 20];

export function recordDrowning(level, agent, surface) {
  level.drownAnimations = visibleDrownings(level);
  level.drownAnimations.push({ x: Math.floor(agent.x), surface, tick: level.tick, id: agent.id, dir: agent.dir });
}

export function visibleDrownings(level, tick = level.tick) {
  return (level.drownAnimations ?? []).filter(mark => tick >= mark.tick && tick - mark.tick < DROWN_TICKS);
}
