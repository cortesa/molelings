export const BASE_SPEED = 0.63; // horizontal pixels per simulation tick
export const ACTION_FACTOR = Object.freeze({ walk: 1, build: 0.8, block: 0, dig: 0.24, tunnel: 0.46 });

export function actionSpeed(action) {
  return BASE_SPEED * ACTION_FACTOR[action];
}

export function brickWorkPerTick(brickWidth) {
  return actionSpeed('build') / brickWidth;
}

export function digWorkPerTick() {
  return actionSpeed('dig');
}

export function currentEffort(level) {
  if (!level.result && level.crew.some(a => a.role === 'tunnel')) {
    return { action: 'Túnel', factor: ACTION_FACTOR.tunnel };
  }
  if (!level.result && level.crew.some(a => a.role === 'dig')) {
    return { action: 'Excavación', factor: ACTION_FACTOR.dig };
  }
  const builderId = level.stairs?.builderId;
  const building = !level.result && level.crew.some(a => a.id === builderId && a.role === 'build');
  return building
    ? { action: 'Construcción', factor: ACTION_FACTOR.build }
    : { action: 'Marcha', factor: ACTION_FACTOR.walk };
}
