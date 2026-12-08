import { SKILL_CATALOG } from './skills/catalog.js';

export const BASE_SPEED = 0.63; // horizontal pixels per simulation tick
export const ACTION_FACTOR = Object.freeze({
  walk: 1,
  ...Object.fromEntries(Object.entries(SKILL_CATALOG)
    .filter(([, skill]) => skill.factor !== undefined).map(([id, skill]) => [id, skill.factor])),
});

const EFFORTS = Object.entries(SKILL_CATALOG).filter(([, skill]) => skill.effort)
  .sort(([, a], [, b]) => b.effort.priority - a.effort.priority);
const WALK = { action: 'walk', factor: ACTION_FACTOR.walk };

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
  const job = !level.result && EFFORTS.find(([, { effort }]) => level.crew.some(agent => effort.active(level, agent)));
  return job ? { action: job[0], factor: job[1].factor } : WALK;
}
