import { describe, expect, it } from 'vitest';
import { LEVELS, WORLD_LEVELS } from '../game/levels.js';
import { SAVE_KEY, clearLevel, worldProgress, readCampaign, saveCampaign } from './progress.js';

describe('world progression', () => {
  const [cave, crystal, flooded] = WORLD_LEVELS;
  const ids = world => world.levels.map(level => level.id);
  it('only unlocks the very next world, and only after every level in the current world', () => {
    const almostCave = new Set(ids(cave).slice(1));
    expect(worldProgress(almostCave).map(world => world.unlocked)).toEqual([true, false, false]);
    expect(clearLevel(almostCave, flooded.levels[0].id).completed).toBe(almostCave);
    const openedCrystal = clearLevel(almostCave, cave.levels[0].id);
    expect(openedCrystal.unlock).toBe('crystal');
    expect(worldProgress(openedCrystal.completed).map(world => world.unlocked)).toEqual([true, true, false]);
    expect(clearLevel(openedCrystal.completed, cave.levels[0].id).unlock).toBeUndefined();
    const almostCrystal = new Set([...openedCrystal.completed, ...ids(crystal).slice(1)]);
    const openedFlood = clearLevel(almostCrystal, crystal.levels[0].id);
    expect(openedFlood.unlock).toBe('flooded');
    const fullyCleared = new Set(LEVELS.map(level => level.id));
    expect(worldProgress(fullyCleared).every(world => world.complete && world.unlocked)).toBe(true);
  });

  it('refuses to record a later level before every preceding stage', () => {
    const initial = new Set([cave.levels[0].id]);
    expect(clearLevel(initial, cave.levels[4].id).completed).toBe(initial);
    const next = clearLevel(initial, cave.levels[1].id).completed;
    expect([...next]).toEqual(ids(cave).slice(0, 2));
    expect(clearLevel(next, cave.levels[4].id).completed).toBe(next);
  });

  it('saves identifiers once, ignores obsolete data and works without storage', () => {
    const raw = new Map();
    const storage = { getItem: key => raw.get(key), setItem: (key, value) => raw.set(key, value) };
    const completed = new Set([cave.levels[0].id]);
    saveCampaign(completed, storage);
    expect(readCampaign(storage)).toEqual(completed);
    raw.set(SAVE_KEY, JSON.stringify(['unknown', ...completed, ...completed]));
    expect(readCampaign(storage)).toEqual(completed);
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    expect(readCampaign(blocked).size).toBe(0);
    expect(() => saveCampaign(completed, blocked)).not.toThrow();
  });
});
