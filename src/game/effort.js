const MAX_SLOWDOWN = 0.83;
const BRICK_WORK = 6;

export function actionMultiplier(effort) {
  const load = Math.max(0, Math.min(100, effort)) / 100;
  return 1 - load * MAX_SLOWDOWN;
}

// Each higher group of bricks requires more effort to place.
export function stairEffort(bricksPlaced) {
  return 61 + Math.min(8, Math.floor(bricksPlaced / 2));
}

export function brickWorkPerTick(effort) {
  return actionMultiplier(effort) / BRICK_WORK;
}

export function currentEffort(level) {
  if (level.result) return { action: 'Marcha', effort: 0 };
  const stairs = level.stairs;
  if (stairs && level.crew.some(a => a.id === stairs.builderId && a.role === 'build')) {
    if (stairs.start === null) return { action: 'Camino a la obra', effort: 0 };
    if (stairs.count < stairs.total) return { action: 'Construcción', effort: stairEffort(stairs.count) };
  }
  return { action: 'Marcha', effort: 0 };
}
