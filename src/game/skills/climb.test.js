import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from '../engine.js';
import { CHIMNEY } from '../levels.js';
import { layoutForScreen } from '../portrait.js';

function wallLevel(dir, { height = 20, overhang = false } = {}) {
  const approach = dir === 1 ? { start: 0, end: 30 } : { start: 30, end: 80 };
  const crest = dir === 1 ? { start: 30, end: 80 } : { start: 0, end: 30 };
  const roof = dir === 1 ? { start: 28, end: 30 } : { start: 30, end: 32 };
  return createLevel({
    width: 80, height: 100, entrance: { x: 30 - dir * 4, dir, y: 50 },
    exit: { x: -100, y: -100 }, platforms: [
      { ...approach, y: 50 }, { ...crest, y: 50 - height },
      ...(overhang ? [{ ...roof, y: 33, bottom: 38 }] : []),
    ], releaseTicks: [1], goal: 1, seconds: 30, tools: { climb: 2 },
  });
}

it.each([1, -1])('equips early, ascends vertically and keeps the skill after cresting (dir %s)', dir => {
  const l = wallLevel(dir);
  step(l);
  const a = l.crew[0];
  expect(assign(l, a.id, 'climb')).toBe(true);
  expect(assign(l, a.id, 'climb')).toBe(false);
  expect(l.tools.climb).toBe(1);
  while (a.role !== 'climb' && l.tick < 30) step(l);
  expect(a.role).toBe('climb');
  const x = a.x;
  expect(a.y).toBe(50);
  while (a.role === 'climb' && l.tick < 120) {
    expect(a.x).toBe(x);
    step(l);
  }
  expect(a).toMatchObject({ role: 'walk', y: 30, dir, climber: true });
  expect(a.climbFace).toBeUndefined();
});

it('steps onto one-pixel relief normally, then bounces at the scene edge', () => {
  const l = wallLevel(1, { height: 1 });
  step(l);
  const a = l.crew[0];
  assign(l, a.id, 'climb');
  for (let i = 0; i < 120; i++) {
    step(l);
    expect(a.role).toBe('walk');
  }
  expect(a.dir).toBe(-1);
  expect(a.climber).toBe(true);
});

it('lets go below an overhang without clipping through', () => {
  const l = wallLevel(1, { overhang: true });
  step(l);
  const a = l.crew[0];
  assign(l, a.id, 'climb');
  while (a.role !== 'fall' && l.tick < 120) step(l);
  expect(a).toMatchObject({ y: 38, dir: -1, role: 'fall' });
  expect(a.climbFace).toBeUndefined();
});

it.each([[false, 173], [true, 117]])('rescues the entire crew via the leader’s shaft (portrait: %s)', (portrait, x) => {
  const l = createLevel(layoutForScreen(CHIMNEY, portrait), { intro: true });
  let digger;
  for (let i = 0; i < 2600 && !l.result; i++) {
    const equipped = firstEligible(l, 'climb');
    if (equipped) assign(l, equipped.id, 'climb');
    const leader = firstEligible(l, 'dig');
    if (leader?.x >= x && leader.y <= l.definition.exit.y - 40 && assign(l, leader.id, 'dig')) digger = leader.id;
    step(l);
  }
  expect(digger).toBe(1);
  expect(l.shafts).toHaveLength(1);
  expect(l).toMatchObject({ result: 'win', saved: 5, lost: 0 });
});

it.each([false, true])('the direct drop is too high without a shaft (portrait: %s)', portrait => {
  const l = createLevel(layoutForScreen(CHIMNEY, portrait));
  while (l.tick < 2500 && !l.result) {
    const leader = firstEligible(l, 'climb');
    if (leader) assign(l, leader.id, 'climb');
    step(l);
  }
  expect(l).toMatchObject({ result: 'lose', saved: 0, lost: 5 });
});
