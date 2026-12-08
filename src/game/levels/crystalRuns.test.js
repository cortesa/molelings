import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, HATCH_RELEASE_TICKS, step } from '../engine.js';
import { WORLD_LEVELS } from '../levels.js';
import { layoutForScreen } from '../portrait.js';
import { HOLLOW_NEEDLE, OPEN_AIR, SEALED_VAULT } from './crystalRuns.js';

function run(definition, moves, omit) {
  const level = createLevel(definition, { intro: true });
  const used = [];
  let lastRescue;
  for (let frame = 0; frame < 60 * definition.seconds + HATCH_RELEASE_TICKS && !level.result; frame++) {
    step(level, name => { if (name === 'rescue') lastRescue = level.tick; });
    for (const [skill, trigger] of Object.entries(moves)) {
      if (skill === omit) continue;
      const leader = firstEligible(level, skill);
      if (leader && trigger(leader, level) && assign(level, leader.id, skill)) used.push(skill);
    }
  }
  return { level, used, lastRescue };
}

function check(definition, moves, saved, lost, leftBehind, omitChecks = true) {
  const { level, used, lastRescue } = run(definition, moves);
  expect(level.result).toBe('win');
  expect([level.saved, level.lost, level.leftBehind]).toEqual([saved, lost, leftBehind]);
  expect([...new Set(used)].sort()).toEqual(Object.keys(moves).sort());
  expect(lastRescue).toBeLessThan(level.definition.seconds * 60 - 60);
  if (omitChecks) for (const omit of Object.keys(moves)) {
    expect(run(definition, moves, omit).level.result).toBe('lose');
  }
  return level;
}

it('keeps Crystal tutorials first and ramps up from two to four skills', () => {
  const crystal = WORLD_LEVELS.find(world => world.id === 'crystal');
  expect(crystal.levels.slice(2, 5)).toEqual([OPEN_AIR, HOLLOW_NEEDLE, SEALED_VAULT]);
  expect(crystal.levels.slice(2, 5).map(def => Object.keys(def.tools).length)).toEqual([2, 3, 4]);
});

it.each([false, true])('No Safety Net requires all moles but allows time to react to the hatch (portrait=%s)', portrait => {
  const definition = layoutForScreen(OPEN_AIR, portrait);
  const { x, y } = definition.entrance;
  const moves = {
    umbrella: a => a.role === 'fall' && a.x === x && a.y >= y + 25,
    climb: a => a.y >= y + 67 && a.dir === 1,
  };
  check(definition, moves, 6, 0, 0);
  const missed = run(definition, { ...moves, umbrella: a => a.id !== 1 && moves.umbrella(a) });
  expect(missed.level.lost).toBeGreaterThanOrEqual(1);
  expect(missed.level.result).toBe('lose');
});

it.each([false, true])('leaves time after prioritizing umbrellas and equipping climbers one by one (portrait=%s)', portrait => {
  const definition = layoutForScreen(OPEN_AIR, portrait);
  const { x, y } = definition.entrance;
  // First focus on the hatch, then take time to switch and equip each climber.
  let canEquipAt = definition.releaseTicks.at(-1) + 180;
  const { level, lastRescue } = run(definition, {
    umbrella: a => a.role === 'fall' && a.x === x && a.y >= y + 25,
    climb(a, current) {
      if (current.tick < canEquipAt || a.y < y + 65) return false;
      canEquipAt = current.tick + 25;
      return true;
    },
  });
  expect(level.result).toBe('win');
  expect([level.saved, level.lost]).toEqual([6, 0]);
  expect(definition.seconds * 60 - lastRescue).toBeGreaterThan(7 * 60);
});

it.each([false, true])('The Hollow Spire requires the shaft, the turnaround and the return tunnel (portrait=%s)', portrait => {
  const definition = layoutForScreen(HOLLOW_NEEDLE, portrait);
  const { x, y } = definition.entrance;
  const edge = definition.platforms.find(p => p.bottom === undefined && p.y > y + 70).start;
  const moves = shift => ({
    dig: a => a.x >= x + 37 + shift && a.y <= y + 1 && a.dir === 1,
    block: a => a.x >= edge - 9 + shift && a.y >= y + 40 && a.dir === 1,
    tunnel: a => a.y >= y + 40 && a.dir === -1,
  });
  const level = check(definition, moves(0), 5, 0, 1);
  expect(level.tunnels[0].dir).toBe(-1);
  check(definition, moves(2), 5, 0, 1, false);
});

it.each([false, true])('The Sealed Chamber requires all four skills and is not pixel-perfect (portrait=%s)', portrait => {
  const definition = layoutForScreen(SEALED_VAULT, portrait);
  const { x, y } = definition.entrance;
  const edge = definition.platforms.find(p => p.bottom === undefined && p.y === y + 42).start;
  const gap = definition.crossing.gap[0], rock = definition.platforms.find(p => p.fractured).start;
  const moves = shift => ({
    mine: a => a.x >= x + 3 + shift && a.dir === 1,
    tunnel: a => a.y >= y + 42 && a.x >= edge + 2 && a.x < gap - 18 && a.dir === 1,
    build: a => a.x >= gap - 3 + shift && a.x < gap && a.dir === 1,
    blast: a => a.x >= rock - 4 + shift && a.x < rock && a.dir === 1,
  });
  const level = check(definition, moves(0), 6, 1, 0);
  expect(level.tunnels).toHaveLength(2);
  expect(level.stairs.count).toBeGreaterThan(1);
  expect(level.craters).toHaveLength(1);
  check(definition, moves(-2), 6, 1, 0, false);
  check(definition, moves(2), 6, 1, 0, false);
});
