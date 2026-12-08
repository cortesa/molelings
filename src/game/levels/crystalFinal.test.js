import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, HATCH_RELEASE_TICKS, step } from '../engine.js';
import { WORLD_LEVELS } from '../levels.js';
import { layoutForScreen } from '../portrait.js';
import { FUSE_AND_SHAFT, QUARTZ_HEART, REVERSE_BRIDGE } from './crystalFinal.js';

function play(definition, moves, omit) {
  const level = createLevel(definition, { intro: true });
  const used = new Set();
  let lastRescue;
  for (let frame = 0; frame < 60 * definition.seconds + HATCH_RELEASE_TICKS && !level.result; frame++) {
    step(level, name => { if (name === 'rescue') lastRescue = level.tick; });
    for (const [skill, trigger] of Object.entries(moves)) {
      if (skill === omit) continue;
      const leader = firstEligible(level, skill);
      if (leader && trigger(leader) && assign(level, leader.id, skill)) used.add(skill);
    }
  }
  return { level, used, lastRescue };
}

function check(definition, moves, lost, leftBehind, omitChecks = true) {
  const { level, used, lastRescue } = play(definition, moves);
  expect(level.result).toBe('win');
  expect([level.saved, level.lost, level.leftBehind]).toEqual([6, lost, leftBehind]);
  expect([...used]).toEqual(Object.keys(moves));
  expect(60 * level.definition.seconds - lastRescue).toBeGreaterThan(60);
  if (omitChecks) for (const omit of Object.keys(moves)) {
    expect(play(definition, moves, omit).level.result).toBe('lose');
  }
  return level;
}

it('completes Crystal at eight levels with a four-skill finale', () => {
  const crystal = WORLD_LEVELS.find(({ id }) => id === 'crystal');
  expect(crystal.levels).toHaveLength(8);
  expect(crystal.levels.slice(-3)).toEqual([REVERSE_BRIDGE, FUSE_AND_SHAFT, QUARTZ_HEART]);
  expect(Object.keys(QUARTZ_HEART.tools)).toHaveLength(4);
  expect(QUARTZ_HEART.goal).toBe(QUARTZ_HEART.releaseTicks.length - 1);
});

it.each([false, true])('crosses the left-hand ravine after turning the crew around (portrait=%s)', portrait => {
  const definition = layoutForScreen(REVERSE_BRIDGE, portrait);
  const edge = definition.platforms.find(p => p.y === definition.entrance.y + 42).start;
  const bank = definition.crossing.gap[1];
  const moves = shift => ({
    block: a => a.x >= edge - 9 + shift && a.dir === 1,
    build: a => a.x <= bank + 4 - shift && a.x > bank && a.dir === -1,
  });
  expect(check(definition, moves(0), 0, 1).stairs.dir).toBe(-1);
  check(definition, moves(-2), 0, 1, false);
  check(definition, moves(2), 0, 1, false);
});

it.each([false, true])('crosses the bridge, blasts the ridge and digs to the lower door (portrait=%s)', portrait => {
  const definition = layoutForScreen(FUSE_AND_SHAFT, portrait);
  const gap = definition.crossing.gap[0], rock = definition.platforms.find(p => p.fractured).start;
  const moves = shift => ({
    build: a => a.x >= gap - 3 + shift && a.x < gap && a.dir === 1,
    blast: a => a.x >= rock - 4 + shift && a.x < rock && a.dir === 1,
    dig: a => a.x >= rock + 26 + shift && a.y <= definition.exit.y - 15 && a.dir === 1,
  });
  const level = check(definition, moves(0), 1, 0);
  expect(level.craters).toHaveLength(1);
  expect(level.shafts).toHaveLength(1);
  check(definition, moves(-2), 1, 0, false);
});

it.each([false, true])('requires all four skills over three heights in the finale (portrait=%s)', portrait => {
  const definition = layoutForScreen(QUARTZ_HEART, portrait);
  const { x } = definition.entrance;
  const patch = definition.platforms.find(p => p.fractured);
  const low = patch.y + 48;
  const edge = definition.platforms.find(p => p.y === low + 41).start;
  const moves = shift => ({
    climb: a => a.x >= x && a.dir === 1,
    dig: a => a.x >= patch.start + 10 + shift && a.y < patch.y + 2 && a.dir === 1,
    block: a => a.x >= edge - 9 + shift && a.y >= low - 1 && a.dir === 1,
    tunnel: a => a.y >= low - 1 && a.x > x + 26 && a.dir === -1,
  });
  const level = check(definition, moves(0), 0, 1);
  expect(level.shafts).toHaveLength(1);
  expect(level.tunnels[0].dir).toBe(-1);
  check(definition, moves(-2), 0, 1, false);
  check(definition, moves(2), 0, 1, false);
});
