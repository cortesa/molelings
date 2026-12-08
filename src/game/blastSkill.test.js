import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from './engine.js';
import { DEEP_PASS, FISSURE, TURN } from './levels.js';
import { armNuke, FUSE_TICKS } from './nuke.js';

function play(definition, build, blast, rockDistance = 8) {
  const level = createLevel(definition);
  const rock = definition.platforms.find(p => p.fractured).start;
  while (!level.result) {
    const builder = firstEligible(level, 'build');
    if (build && builder?.x >= 128 && builder.x < 132) assign(level, builder.id, 'build');
    const leader = firstEligible(level, 'blast');
    if (blast && leader?.x >= rock - rockDistance && leader.x < rock && leader.dir === 1) assign(level, leader.id, 'blast');
    step(level);
  }
  return level;
}

it.each([3, 5, 8])('opens the fissure with one charge placed %ipx before the wall', distance => {
  const result = play(FISSURE, false, true, distance);
  expect(result.result).toBe('win');
  expect(result.saved).toBe(7);
  expect(result.lost).toBe(1);
  expect(result.craters).toHaveLength(1);
  expect(result.nuke).toBe(false);
});

it('needs both skills for the fourth route, not one or the other', () => {
  expect(play(DEEP_PASS, true, true).result).toBe('win');
  expect(play(DEEP_PASS, true, false).result).toBe('lose');
  expect(play(DEEP_PASS, false, true).result).toBe('lose');
  expect(play(FISSURE, false, false).saved).toBe(0);
});

it('counts down only on the assigned topo, leaving the level and releases active', () => {
  const level = createLevel(FISSURE);
  step(level);
  const agent = firstEligible(level, 'blast');
  const x = agent.x;
  expect(assign(level, agent.id, 'blast')).toBe(true);
  for (let i = 0; i < FUSE_TICKS - 1; i++) step(level);
  expect(level.spawned).toBeGreaterThan(1);
  expect(agent.x).toBe(x);
  expect(level.craters).toHaveLength(0);
  step(level);
  expect(level.crew.map(a => a.id)).not.toContain(agent.id);
  expect(level.lost).toBe(1);
  expect(level.result).toBeNull();
});

it.each([{ useNuke: false, height: 5 }, { useNuke: false, height: 34 }, { useNuke: true, height: 5 }])(
  'detonates on landing before the fuse ends (nuke=$useNuke, fall=$height)',
  ({ useNuke, height }) => {
    const level = createLevel(TURN);
    level.spawned = 1;
    const ground = 106;
    const topo = { id: 1, x: 118, y: ground - height, dir: 1, role: 'fall', fallFrom: ground - height };
    level.crew.push(topo);
    if (useNuke) armNuke(level);
    else topo.blastAt = FUSE_TICKS;
    const events = [];
    while (!level.craters.length && level.tick < FUSE_TICKS) step(level, (...event) => events.push(event));
    expect(level.tick).toBeLessThan(FUSE_TICKS);
    expect(topo.y).toBe(ground);
    expect(events).toEqual([['fall', 1], ['blast', 1]]);
    expect(level.lost).toBe(1);
  },
);

it('plays one warning before the timed pop without moving the blast tick', () => {
  const level = createLevel();
  step(level);
  const agent = level.crew[0];
  level.tools.blast = 1;
  expect(assign(level, agent.id, 'blast')).toBe(true);
  const at = agent.blastAt;
  const events = [];
  while (!level.craters.length) step(level, (name, id) => {
    if (name === 'fuseWarning' || name === 'blast') events.push([name, id, level.tick]);
  });
  expect(events).toEqual([['fuseWarning', agent.id, at - 24], ['blast', agent.id, at]]);
});
