import { expect, it } from 'vitest';
import { MAX_WADING_DEPTH, isUnderwater, waterlineAt, wadingFactor } from '../water.js';
import { BASALT, isProtected, preserveMaterials } from '../materials.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from './flooded.js';
import { pixelWater, waterRuns } from '../pixelWater.js';
import { assign, createLevel, firstEligible, step } from '../engine.js';
export function plan(def, index, mode) {
  const { x, y } = def.entrance, g = def.crossing?.gap[0], bank = def.crossing?.gap[1], right = a => a.dir === 1;
  const bridge = a => right(a) && a.x >= g - 3 && a.x < g;
  const umbrella = a => a.role === 'fall' && a.x === x && a.y >= y + 18;
  const rock = def.platforms.find(p => p.fractured)?.start;
  const edge = def.platforms.find(p => p.y === y + 42)?.start;
  return [{}, { swim: right }, { climb: right },
    { dig: a => right(a) && a.x >= x + 24 && a.y <= y + 1,
      tunnel: a => right(a) && a.y > y + 20 },
    { umbrella, build: bridge },
    { block: a => right(a) && a.x >= edge - 9, tunnel: a => !right(a) && a.x >= bank + 24, build: a => !right(a) && a.x <= bank + 4 && a.x > bank },
    { build: bridge, blast: a => right(a) && a.x >= rock - 4 && a.x < rock,
      dig: a => right(a) && a.x >= rock + 26 && a.y <= def.exit.y - 15 },
    mode === 'low' ? { climb: a => right(a) && a.role === 'walk' && a.x >= g } : { build: bridge }][index];
}
export function run(def, moves) {
  const level = createLevel(def, { intro: true }), used = [], lost = []; let last;
  for (let frame=0; frame<def.seconds*60 + 65 && !level.result; frame++) {
    step(level,(e,id,cause) => { if(e==='rescue')last=level.tick; if(e==='lost')lost.push([id,level.tick,cause]); });
    for (const [skill, trigger] of Object.entries(moves)) {
      const agent=firstEligible(level,skill);
      if (agent && trigger(agent,level) && assign(level,agent.id,skill)) used.push(skill);
    }
  }
  return {level,used,lost,last};
}
it.each([[FLOODED_LEVELS], [FLOODED_PORTRAITS]])('solves all nine layouts in each format, including both finale routes', defs => {
  expect(defs).toHaveLength(9);
  for (const [i, def] of defs.slice(0, 8).entries()) {
    for (const mode of i === 7 ? ['high', 'low'] : ['high']) {
      const { level, last } = run(def, plan(def, i, mode));
      expect(level.result, `${def.id}: ${mode}`).toBe('win');
      expect(level.saved).toBe(def.goal);
      expect(last).toBeLessThan(def.seconds * 60 - 60);
    }
  }
  const reverse = run(defs[5], plan(defs[5], 5, 'high'));
  expect(reverse.level.tunnels[0].dir).toBe(-1);
  const { tunnel, ...withoutTunnel } = plan(defs[5], 5, 'high');
  expect(run(defs[5], withoutTunnel).level.result).toBe('lose');
  expect(run(defs[1], {}).level.result).toBe('lose');
  expect(run(defs[7], { climb: (a, level) => level.tick > 700 && a.dir === 1 }).level.result).toBe('lose');
});

it('wades at speed 1 up to three pixels, slows toward one third, and sinks past half height', () => {
  const definition = { water: [{ left: 10, right: 30, surface: 100 }] };
  const level = { definition, tick: 0 };
  expect(MAX_WADING_DEPTH).toBe(7.5);
  expect(wadingFactor(level, { x: 15, y: 103 })).toBe(1);
  expect(wadingFactor(level, { x: 15, y: 107.5 })).toBeCloseTo(1 / 3);
  expect(isUnderwater(level, { x: 15, y: 107.5 })).toBe(false);
  expect(isUnderwater(level, { x: 15, y: 108 })).toBe(true);
  expect(isUnderwater(level, { x: 30, y: 120 })).toBe(false);
});

it('keeps the flood static until its start and stops it at the authored cap', () => {
  const zone = { surface: 70, rise: { to: 62, startTick: 120, ticksPerPixel: 10 } };
  expect([119, 120, 139, 140, 200, 2000].map(t => waterlineAt(zone, t))).toEqual([70, 70, 69, 68, 62, 62]);
});

it('protects basalt from the same excavation masks as crystal', () => {
  const layer = { start: 5, end: 9, y: 5, bottom: 8, material: BASALT };
  expect(isProtected(layer)).toBe(true);
  const patches = [];
  preserveMaterials((...rect) => patches.push(rect), [layer], 12)(4, 4, 6, 6);
  expect(patches.reduce((area, [, , width, height]) => area + width * height, 0)).toBe(24);
});

it.each([FLOODED_LEVELS.at(-1), FLOODED_PORTRAITS.at(-1)])('drains the dam for the non-swimmers ($width px)', def => {
  const opening = { swim: a => a.id === 1, tunnel: a => a.id === 1 };
  const { level, used, lost } = run(def, opening);
  expect(level.result).toBe('win');
  expect(level.saved).toBe(6);
  expect(used).toEqual(['swim', 'tunnel']);
  expect(lost).toEqual([]);
  const water = pixelWater(level);
  const runs = waterRuns(water);
  const drainBank = def.platforms.find(p => p.fractured).start - 49;
  expect(runs.slice(20, drainBank).flat().length).toBeGreaterThan(0);
  expect(runs.flat().reduce((sum, [a, b]) => sum + b - a, 0)).toBe(water.initial);
  const noSwim = run(def, { tunnel: opening.tunnel });
  expect(noSwim.lost).toEqual([[1, expect.any(Number), 'water']]);
  expect(noSwim.level.saved).toBe(5);
  expect(noSwim.level.result).toBe('lose');
  expect(run(def, { swim: opening.swim }).level.saved).toBe(0);
});

it.each([FLOODED_LEVELS[6], FLOODED_PORTRAITS[6]])('routes the ceiling spring across the shelf and into the drain ($width px)', def => {
  const level = createLevel(def);
  const [edge, lip] = def.crossing.gap;
  const { x, y } = def.liquidInlets[0];
  const floor = def.entrance.y;
  const initial = pixelWater(level).initial;
  let overhead = false, behindHatch = false, pastHatch = false, nearEdge = false, sideFall = false;
  let drainedEarly;
  for (let frame = 1; frame <= 600; frame++) {
    step(level);
    const state = pixelWater(level);
    const wet = (px, py) => waterRuns(state)[px].some(([top, bottom]) => top <= py && py < bottom);
    overhead ||= wet(x, y + 9);
    behindHatch ||= wet(def.entrance.x - 4, floor - 1);
    pastHatch ||= wet(def.entrance.x + 15, floor - 1);
    nearEdge ||= wet(edge - 2, floor - 1);
    sideFall ||= wet(lip, floor + 44);
    if (frame === 400) drainedEarly = state.drained;
  }
  expect([overhead, behindHatch, pastHatch, nearEdge, sideFall]).toEqual(Array(5).fill(true));
  const state = pixelWater(level);
  expect(state.injected).toBe(150);
  expect(state.drained - drainedEarly).toBeGreaterThan(30);
  expect(waterRuns(state).flat().reduce((sum, [a, b]) => sum + b - a, 0))
    .toBe(initial + state.injected - state.drained);
});

it.each([FLOODED_LEVELS.at(-1), FLOODED_PORTRAITS.at(-1)])('gives the leader at least 2.4 seconds to equip both skills ($width px)', def => {
  const unequipped = createLevel(def, { intro: true });
  let firstWalk;
  let turn;
  for (let frame = 0; frame < 360; frame++) {
    step(unequipped);
    const leader = unequipped.crew[0];
    if (leader?.role === 'walk') firstWalk ??= unequipped.tick;
    if (leader?.dir === -1) { turn = unequipped.tick; break; }
  }
  expect(Number.isFinite(firstWalk) && Number.isFinite(turn)).toBe(true);
  expect(turn - firstWalk).toBeGreaterThanOrEqual(144);

  // The actual Apply-to-leader selection is used, not a direct assignment
  // by mole ID. Space the actions out as a player would on a touchscreen.
  const secondAction = firstWalk + 132;
  const { level, used, lost } = run(def, {
    swim: (a, l) => a.id === 1 && l.tick >= firstWalk + 52,
    tunnel: (a, l) => a.id === 1 && a.dir === 1 && l.tick >= secondAction,
  });
  expect(used).toEqual(['swim', 'tunnel']);
  expect(lost).toEqual([]);
  expect(level.result).toBe('win');
  expect(level.saved).toBe(6);
});
