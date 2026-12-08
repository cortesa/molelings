import { describe, expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from '../engine.js';
import { paint } from '../paint.js';
import { makeCrater } from '../nuke.js';
import { CRYSTAL } from '../materials.js';
import { layoutForScreen } from '../portrait.js';
import { hasTerrain, support } from '../world.js';
import { FIRST_VEIN, FIRST_VEIN_PORTRAIT, UNDER_VEIN, UNDER_VEIN_PORTRAIT } from './crystal.js';

const testLevel = (platforms, skills) => createLevel({
  ...FIRST_VEIN, entrance: { x: 25, y: 92, dir: 1 }, exit: { x: 275, y: 115 },
  platforms, tools: skills, releaseTicks: [1],
});

function render(level) {
  const values = Array.from({ length: level.height }, () => []);
  paint({
    fillRect(x, y, w, h) {
      for (let dy = Math.max(y, 0); dy < Math.min(y + h, level.height); dy++)
        for (let dx = Math.max(x, 0); dx < Math.min(x + w, level.width); dx++)
          values[dy][dx] = this.fillStyle;
    },
  }, level);
  return values;
}

describe('the crystal world', () => {
  it.each([false, true])('plays through by climbing or building, but not just tunnelling (portrait=%s)', portrait => {
    const def = layoutForScreen(FIRST_VEIN, portrait);
    expect(def).toBe(portrait ? FIRST_VEIN_PORTRAIT : FIRST_VEIN);
    const wall = def.platforms.find(p => p.material === CRYSTAL).start;
    for (const [skill, lead, saved] of [['build', 26, 5], ['climb', 1, 5], ['tunnel', 12, 0]]) {
      const level = createLevel(def, { intro: true });
      let assignments = 0;
      for (let i = 0; i < 2500 && !level.result; i++) {
        step(level);
        const first = firstEligible(level, skill);
        if (first?.x >= wall - lead && first.dir === 1 && assign(level, first.id, skill)) assignments++;
      }
      expect(assignments).toBe(skill === 'climb' ? 5 : 1);
      expect(level.saved).toBe(saved);
      expect(level.result).toBe(saved ? 'win' : 'lose');
      expect(level.tunnels).toHaveLength(0);
    }
  });

  it('only removes soft rock when the same cut crosses the vein, in collision and pixels', () => {
    const level = testLevel([
      { start: 0, end: 100, y: 90 }, { start: 100, end: 130, y: 84, bottom: 116, material: CRYSTAL },
      { start: 100, end: 320, y: 106 },
    ]);
    const before = render(level);
    expect(before[84][100]).toBe('#b8fff6');
    level.craters.push(makeCrater({ x: 100, y: 100, id: 1 }, 0));
    // The paint is sampled once the dust has settled.
    level.tick = 70;
    const after = render(level);
    expect(after[94][100]).toBe(before[94][100]);
    expect(after[94][96]).not.toBe(before[94][96]);
    expect(hasTerrain(level, 100, 94)).toBe(true);
    expect(hasTerrain(level, 96, 94)).toBe(false);
    expect(support(level, 100, 84)).toBe(84);
    expect(support(level, 96, 90)).toBeGreaterThan(94);
  });

  it('stops a vertical dig at the first protected row', () => {
    const level = testLevel([
      { start: 10, end: 45, y: 92, bottom: 99 },
      { start: 10, end: 45, y: 99, material: CRYSTAL },
    ], { dig: 2 });
    step(level);
    const agent = level.crew[0];
    expect(assign(level, agent.id, 'dig')).toBe(true);
    for (let i = 0; i < 70; i++) step(level);
    expect(level.shafts[0].bottom).toBe(99);
    expect(agent.role).toBe('walk');
    expect(agent.y).toBe(99);
    expect(assign(level, agent.id, 'dig')).toBe(false);
    expect(level.tools.dig).toBe(1);
  });

  it('stops the diagonal miner at a vein without cutting it or walking into it', () => {
    const level = testLevel([
      { start: 10, end: 35, y: 92 },
      { start: 35, end: 46, y: 82, material: CRYSTAL },
    ], { mine: 1 });
    step(level);
    const agent = level.crew[0];
    expect(assign(level, agent.id, 'mine')).toBe(true);
    for (let i = 0; i < 48; i++) step(level);
    expect(level.tunnels[0].right).toBe(35);
    expect(hasTerrain(level, 35, 91)).toBe(true);
    expect(agent.x).toBeLessThan(35);
    expect(agent.role).not.toBe('mine');
  });
});

it.each([false, true])('opens the soft layer under a crystal roof (portrait=%s)', portrait => {
  const definition = layoutForScreen(UNDER_VEIN, portrait);
  expect(definition).toBe(portrait ? UNDER_VEIN_PORTRAIT : UNDER_VEIN);
  for (const omitted of [null, 'dig', 'tunnel']) {
    const level = createLevel(definition, { intro: true });
    const used = [];
    for (let i = 0; i < 2000 && !level.result; i++) {
      step(level);
      for (const skill of ['dig', 'tunnel']) {
        if (skill === omitted) continue;
        const leader = firstEligible(level, skill);
        if (leader && leader.dir === 1 && leader.x >= definition.entrance.x + 14 &&
            (skill !== 'tunnel' || leader.y >= definition.entrance.y + 26) &&
            assign(level, leader.id, skill)) used.push(skill);
      }
    }
    expect(level.saved).toBe(omitted ? 0 : 6);
    expect(level.result).toBe(omitted ? 'lose' : 'win');
    if (!omitted) {
      expect(used).toEqual(['dig', 'tunnel']);
      const [passage] = level.tunnels;
      const roof = level.definition.platforms.find(p => p.material === CRYSTAL && p.start === passage.left);
      expect(hasTerrain(level, roof.start, roof.bottom - 1)).toBe(true);
      expect(hasTerrain(level, passage.left, passage.floor - 1)).toBe(false);
    }
  }
});
