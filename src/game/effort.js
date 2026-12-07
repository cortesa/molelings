export const BASE_SPEED = 0.63; // horizontal pixels per simulation tick
export const ACTION_FACTOR = Object.freeze({ walk: 1, build: 0.8, block: 0 });

export function actionSpeed(action) {
  return BASE_SPEED * ACTION_FACTOR[action];
}

export function brickWorkPerTick(brickWidth) {
  return actionSpeed('build') / brickWidth;
}

export function currentEffort(level) {
  const builderId = level.stairs?.builderId;
  const building = !level.result && level.crew.some(a => a.id === builderId && a.role === 'build');
  return building
    ? { action: 'Construcción', factor: ACTION_FACTOR.build }
    : { action: 'Marcha', factor: ACTION_FACTOR.walk };
}
