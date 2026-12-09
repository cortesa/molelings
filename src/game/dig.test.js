import { expect, it } from 'vitest';
import { DIG_WIDTH, dugAt, cutShaft } from './dig.js';
import { assign, createLevel, firstEligible, HEIGHT, step, WIDTH } from './engine.js';
import { currentEffort } from './effort.js';
import { chooseLayout, defaultSkill, SHAFT, SHAFT_BRIDGE, SHAFT_TURN, TURN } from './levels.js';
import { layoutForScreen } from './portrait.js';
import { armNuke } from './nuke.js';
import { surfaceAt } from './terrain.js';

function digAt(level, x) {
  while (level.crew[0]?.x < x || !level.crew.length) step(level);
  const a = firstEligible(level, 'dig');
  expect(assign(level, a.id, 'dig')).toBe(true);
  return a;
}

it('digs one row at a time without horizontal motion and stops digging when it hits air', () => {
  const level = createLevel(SHAFT);
  const digger = digAt(level, 120);
  const { x, y } = digger;
  const shaft = level.shafts[0];
  const underside = SHAFT.platforms.find(p => p.bottom && x >= p.start && x < p.end).bottom;
  const support = (px, height) => surfaceAt(null, px, SHAFT.platforms, [], level.shafts, height);
  expect(shaft.right - shaft.left).toBe(DIG_WIDTH);
  expect(currentEffort(level).action).toBe('dig');
  expect(firstEligible(level, 'dig')).toBeNull();
  while (digger.role === 'dig') {
    const before = digger.y;
    step(level);
    expect(digger.x).toBe(x);
    expect(digger.y - before).toBeGreaterThanOrEqual(0);
    expect(digger.y - before).toBeLessThanOrEqual(1);
    expect(support(x, digger.y)).toBe(digger.role === 'dig' ? digger.y : 100);
  }
  expect(digger).toMatchObject({ role: 'fall', y: underside });
  expect(dugAt(level.shafts, Math.floor(x), y)).toBe(true);
  expect(dugAt(level.shafts, shaft.left - 1, y)).toBe(false);
  expect(support(shaft.left - 1, y)).toBeLessThan(underside);
  const drawn = [];
  cutShaft((...op) => drawn.push(op), shaft, WIDTH, HEIGHT);
  expect(drawn).toEqual([[shaft.left, y, DIG_WIDTH, underside - y]]);
  while (digger.role === 'fall') step(level);
  expect(digger).toMatchObject({ x, y: 100, role: 'walk' });
});

it.each([85, 100, 125, 150])('lets the group reach the portal through a shaft near x=%i', x => {
  const level = createLevel(SHAFT);
  digAt(level, x);
  while (!level.result) step(level);
  expect(level.result).toBe('win');
  expect(level.saved).toBeGreaterThanOrEqual(SHAFT.goal);
});

it('does not make the tutorial solvable by skipping the shaft', () => {
  const level = createLevel(SHAFT);
  while (!level.result) step(level);
  expect(level.result).toBe('lose');
  expect(level.saved).toBe(0);
});

it('arms the excavator along with everyone else when activating Nuke', () => {
  const level = createLevel(SHAFT);
  const agent = digAt(level, 120);
  expect(armNuke(level)).toBe(true);
  expect(agent.blastAt).toBeGreaterThan(level.tick);
  while (!level.result) step(level);
  expect(level.result).toBe('nuke');
  expect(level.craters.some(c => c.id === agent.id)).toBe(true);
});

it('chooses a solvable two-skill layout for the fifth level and leaves previous levels alone', () => {
  expect(chooseLayout(SHAFT, () => .01)).toBe(SHAFT_TURN);
  expect(chooseLayout(SHAFT, () => .99)).toBe(SHAFT_BRIDGE);
  expect(chooseLayout(TURN, () => .99)).toBe(TURN);
  for (const layout of [SHAFT_TURN, SHAFT_BRIDGE]) {
    expect(defaultSkill(layout)).toBe('dig');
    expect(Object.values(layout.tools).filter(Boolean)).toHaveLength(2);
  }
});

it.each([
  { layout: SHAFT_TURN, second: 'block', edge: 165 },
  { layout: SHAFT_BRIDGE, second: 'build', edge: 144 },
])('requires both $second and digging for the selected layout', ({ layout, second, edge }) => {
  for (const [dig, useSecond] of [[true, true], [true, false], [false, true]]) {
    const level = createLevel(layout, { intro: true });
    if (dig) digAt(level, 110);
    while (!level.result) {
      const leader = firstEligible(level, second);
      if (useSecond && leader?.x >= edge && leader.y >= 98 && leader.y <= 100 && leader.dir === 1) {
        assign(level, leader.id, second);
      }
      step(level);
    }
    expect(level.result).toBe(dig && useSecond ? 'win' : 'lose');
  }
});

it.each([
  [.01, 'block', 132],
  [.99, 'build', 102],
])('solves the portrait shaft variant with dig and %s / %s', (random, second, edge) => {
  const definition = layoutForScreen(SHAFT, true, () => random);
  const level = createLevel(definition, { intro: true });
  const used = new Set();
  while (!level.result) {
    step(level);
    const digger = firstEligible(level, 'dig');
    if (digger?.dir === 1 && digger.x >= definition.entrance.x + 3 && digger.y <= definition.entrance.y + 2
      && assign(level, digger.id, 'dig')) used.add('dig');
    const leader = firstEligible(level, second);
    if (leader?.dir === 1 && leader.x >= edge && leader.y >= 98 && leader.y <= 105
      && assign(level, leader.id, second)) used.add(second);
  }
  expect(level.result).toBe('win');
  expect(used).toEqual(new Set(['dig', second]));
});
