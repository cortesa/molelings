import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from '../engine.js';
import { FIRST_VEIN, LEVELS, WORLD_LEVELS } from '../levels.js';
import { layoutForScreen } from '../portrait.js';
import { AGAINST_FLOW, HANGING_WELL, LAST_GALLERY } from './caveFinal.js';

function play(definition, moves, omit) {
  const level = createLevel(definition, { intro: true });
  const used = [];
  for (let i = 0; i < 60 * (definition.seconds + 2) && !level.result; i++) {
    step(level);
    for (const [skill, when] of Object.entries(moves)) {
      if (skill === omit) continue;
      const leader = firstEligible(level, skill);
      if (leader && when(leader) && assign(level, leader.id, skill)) used.push(skill);
    }
  }
  return { level, used };
}

const checkRoute = (definition, moves, saved, lost, leftBehind = 0) => {
  const { level, used } = play(definition, moves);
  expect(level.result).toBe('win');
  expect([level.saved, level.lost, level.leftBehind]).toEqual([saved, lost, leftBehind]);
  expect(new Set(used)).toEqual(new Set(Object.keys(moves)));
  // A solution can't succeed by skipping either of its skills.
  for (const omitted of Object.keys(moves)) {
    expect(play(definition, moves, omitted).level.result).toBe('lose');
  }
  return level;
};

it('closes Cave at level 12 and progresses directly to Crystal', () => {
  expect(WORLD_LEVELS[0].levels).toHaveLength(12);
  expect(WORLD_LEVELS[0].levels.slice(-3)).toEqual([HANGING_WELL, AGAINST_FLOW, LAST_GALLERY]);
  expect(LEVELS[12]).toBe(FIRST_VEIN);
});

it.each([false, true])('rescues the crew using Umbrella and Tunnel (portrait=%s)', portrait => {
  const level = layoutForScreen(HANGING_WELL, portrait);
  const edge = level.entrance.x + 47;
  checkRoute(level, {
    umbrella: a => a.x >= level.entrance.x && a.dir === 1,
    tunnel: a => a.y >= level.exit.y - 6 && a.x >= edge + 14 && a.x < edge + 39 && a.dir === 1,
  }, 6, 0);
});

it.each([false, true])('turns the crew back with Block and opens the wall with Tunnel (portrait=%s)', portrait => {
  const level = layoutForScreen(AGAINST_FLOW, portrait);
  checkRoute(level, {
    block: a => a.x >= level.entrance.x + 20 && a.dir === 1,
    tunnel: a => a.x >= level.entrance.x + 3 && a.dir === 1 && a.id >= 2,
  }, 5, 0, 1);
});

it.each([false, true])('supports two independent routes, above and below (portrait=%s)', portrait => {
  const level = layoutForScreen(LAST_GALLERY, portrait);
  const edge = level.crossing.gap[0], rock = level.platforms.find(p => p.fractured).start;
  const lower = checkRoute(level, {
    mine: a => a.x >= level.entrance.x + 3 && a.dir === 1,
    tunnel: a => a.y >= level.exit.y && a.x >= edge + 2 && a.x < edge + 12 && a.dir === 1,
  }, 6, 0);
  expect(lower.tunnels).toHaveLength(2);
  expect(lower.stairs).toBeNull();
  const upper = checkRoute(level, {
    build: a => a.x >= edge - 3 && a.x < edge && a.dir === 1,
    blast: a => a.x >= rock - 4 && a.x < rock && a.dir === 1,
  }, 5, 1);
  expect(upper.craters).toHaveLength(1);
  expect(upper.tunnels).toHaveLength(0);
});
