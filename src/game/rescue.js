export const RESCUE_TICKS = 25;

export function recordRescue(level, agent) {
  level.rescueAnimations = level.rescueAnimations.filter(rescue => level.tick - rescue.tick < RESCUE_TICKS);
  level.rescueAnimations.push({ tick: level.tick, id: agent.id, x: agent.x, y: agent.y, dir: agent.dir });
}

export function visibleRescues(level, tick = level.tick) {
  return level.nuke ? [] : level.rescueAnimations.filter(rescue => tick >= rescue.tick && tick - rescue.tick < RESCUE_TICKS);
}

// The destination's drawn opening and its clip use the same inset and rounding.
export function exitOpening(exit) {
  const x = exit.x + 2;
  return { x, left: x - 6, right: x + 6, top: exit.y - 15,
    bottom: exit.y - 4 };
}
