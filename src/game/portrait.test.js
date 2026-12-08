import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, HEIGHT, step, WIDTH } from './engine.js';
import { LEVELS } from './levels.js';
import { layoutForScreen } from './portrait.js';

it('keeps desktop layout dimensions and builds narrower, taller phone maps', () => {
  for (const definition of LEVELS) {
    const desktop = createLevel(layoutForScreen(definition, false, () => .01));
    const phone = createLevel(layoutForScreen(definition, true, () => .01));
    expect([desktop.width, desktop.height]).toEqual([WIDTH, HEIGHT]);
    expect(phone.width).toBeLessThan(desktop.width);
    expect(phone.height).toBeGreaterThan(desktop.height);
    expect(phone.definition.id).toBe(desktop.definition.id);
    expect(Math.max(...phone.definition.platforms.map(p => p.end))).toBe(phone.width);
  }
});

it.each([
  [0, .01, [['block', 115, 112]]],
  [1, .01, [['build', 82, 142]]],
  [2, .01, [['blast', 94, 125]]],
  [3, .01, [['build', 61, 134], ['blast', 129, 121]]],
  [4, .01, [['dig', 89, 74], ['block', 151, 103]]],
  [4, .99, [['dig', 87, 72], ['build', 108, 101]]],
])('plays through mobile level %i with viewport-specific terrain (roll %s)', (index, roll, actions) => {
  const definition = layoutForScreen(LEVELS[index], true, () => roll);
  const level = createLevel(definition, { intro: true });
  const used = [];
  for (let i = 0; i < 3000 && !level.result; i++) {
    for (const [skill, x, y] of actions) {
      const topo = firstEligible(level, skill);
      if (topo && topo.dir === 1 && topo.x >= x && Math.abs(topo.y - y) <= 1 && assign(level, topo.id, skill)) {
        used.push(skill);
      }
    }
    step(level);
  }
  expect(used).toEqual(actions.map(([skill]) => skill));
  expect(level.result).toBe('win');
});
