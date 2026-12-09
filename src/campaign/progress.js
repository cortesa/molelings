import { LEVELS, WORLD_LEVELS } from '../game/levels.js';

export const SAVE_KEY = 'molelings.campaign.v1';
const levelIds = new Set(LEVELS.map(level => level.id));

export function readCampaign(storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage)?.getItem(SAVE_KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter(id => levelIds.has(id)) : []);
  } catch {
    return new Set();
  }
}

export function saveCampaign(completed, storage) {
  try { (storage ?? globalThis.localStorage)?.setItem(SAVE_KEY, JSON.stringify([...completed])); }
  catch { /* An embedded or private session can still keep progress in memory. */ }
}

export function worldProgress(completed) {
  let open = true;
  return WORLD_LEVELS.map(world => {
    const count = world.levels.filter(level => completed.has(level.id)).length;
    const complete = count === world.levels.length;
    const result = { ...world, count, complete, unlocked: open };
    open &&= complete;
    return result;
  });
}

export function clearLevel(completed, id) {
  const before = worldProgress(completed);
  const world = before.find(entry => entry.levels.some(level => level.id === id));
  if (!world?.unlocked || completed.has(id)) return { completed };
  const index = world.levels.findIndex(level => level.id === id);
  if (world.levels.slice(0, index).some(level => !completed.has(level.id))) return { completed };
  const next = new Set(completed).add(id);
  const unlock = worldProgress(next).find((entry, i) => entry.unlocked && !before[i].unlocked)?.id;
  return { completed: next, unlock };
}
