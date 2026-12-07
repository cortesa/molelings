import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from './engine.js';
import { THROUGH_ROCK } from './levels.js';
import { layoutForScreen } from './portrait.js';
import { solidAt, surfaceAt } from './terrain.js';
import { makeTunnel, paintTunnel, tunnelSwingProgress } from './tunnel.js';
import { actionSpeed } from './effort.js';

it.each([1, -1])('chips the wall in the facing direction %i and keeps its roof and floor', dir => {
  const land = [{ start: 0, end: 100, y: 112 }, { start: 100, end: 110, y: 71 }, { start: 110, end: 320, y: 112 }];
  const level = createLevel({ ...THROUGH_ROCK, platforms: land });
  level.spawned = 1;
  const topo = { id: 1, x: dir === 1 ? 99.5 : 110.5, y: 112, dir, role: 'walk' };
  level.crew.push(topo);
  expect(assign(level, topo.id, 'tunnel')).toBe(true);
  for (let i = 0; i < 80 && topo.role === 'tunnel'; i++) {
    const x = topo.x;
    step(level);
    expect(topo.y).toBe(112);
    expect((topo.x - x) * dir).toBeGreaterThanOrEqual(0);
    expect(Math.abs(topo.x - x)).toBeLessThanOrEqual(1);
  }
  expect(topo.role).toBe('walk');
  const [cut] = level.tunnels;
  expect([cut.left, cut.right, cut.floor]).toEqual([100, 110, 112]);
  const solid = (x, y) => solidAt(null, x, y, land, [], [], level.height, level.tunnels);
  expect(solid(105, cut.top - 1)).toBe(true);
  expect(solid(105, cut.top)).toBe(false);
  expect(solid(105, cut.floor)).toBe(true);
  expect(surfaceAt(null, 105, land, [], [], 112, level.height, level.tunnels)).toBe(112);
  expect(surfaceAt(null, 105, land, [], [], 71, level.height, level.tunnels)).toBe(71);
  const drawn = [];
  paintTunnel((...op) => drawn.push(op), cut, level.width, level.height);
  expect(drawn).toEqual([['#080707', 100, cut.top, 10, cut.floor - cut.top]]);
});

it.each([[false, false], [false, true], [true, false], [true, true]])(
  'wins the rock wall level on portrait=%s using the lower route=%s',
  (portrait, lowerRoute) => {
    const definition = layoutForScreen(THROUGH_ROCK, portrait);
    const level = createLevel(definition, { intro: true });
    while (!level.result) {
      const digger = firstEligible(level, 'dig');
      if (lowerRoute && digger?.x >= (portrait ? 75 : 85) && digger.dir === 1 && digger.y === definition.entrance.y) {
        assign(level, digger.id, 'dig');
      }
      const tunneller = firstEligible(level, 'tunnel');
      if (tunneller && (!lowerRoute || tunneller.y > definition.entrance.y + 20)) assign(level, tunneller.id, 'tunnel');
      step(level);
    }
    expect(level.result).toBe('win');
    expect(level.saved).toBe(6);
    expect(level.shafts).toHaveLength(lowerRoute ? 1 : 0);
    expect(level.tunnels).toHaveLength(1);
    expect(level.tunnels[0].floor).toBe(lowerRoute ? (portrait ? 124 : 135) : definition.entrance.y);
  },
);

it('reserves the tool early and only starts chipping on contact with a real wall', () => {
  const definition = { ...THROUGH_ROCK, tools: { ...THROUGH_ROCK.tools, tunnel: 2 },
    platforms: [{ start: 0, end: 100, y: 112 }, { start: 100, end: 110, y: 71 },
      { start: 110, end: 320, y: 112 }] };
  const level = createLevel(definition);
  const topo = { id: 1, x: 65, y: 112, dir: 1, role: 'walk' };
  const other = { id: 2, x: 35, y: 112, dir: 1, role: 'walk' };
  level.spawned = 2;
  level.crew.push(topo, other);
  expect(assign(level, topo.id, 'tunnel')).toBe(true);
  expect(topo).toMatchObject({ role: 'walk', tunnelPending: true });
  expect(level.tools.tunnel).toBe(1);
  expect(assign(level, topo.id, 'tunnel')).toBe(false);
  expect(firstEligible(level, 'tunnel')).toBe(other);
  for (let i = 0; i < 10; i++) step(level);
  expect(topo.x).toBeGreaterThan(65);
  expect(level.tunnels).toHaveLength(0);
  for (let i = 0; i < 100 && topo.role === 'walk'; i++) step(level);
  expect(topo.role).toBe('tunnel');
  expect(topo.tunnelPending).toBeUndefined();
  expect(level.tunnels[0].left).toBe(100);
  expect(level.tools.tunnel).toBe(1); // The charge was spent only on assignment.
});

it.each([{ dir: -1, start: 10.2, face: 35 }, { dir: 1, start: 319.8, face: 284 }])(
  'bounces at the scene edge facing $dir without losing a prepared tunnel',
  ({ dir, start, face }) => {
    const level = createLevel({ ...THROUGH_ROCK, platforms: [{ start: 0, end: face, y: 112 },
      { start: face, end: face + 6, y: 71 }, { start: face + 6, end: 320, y: 112 }] });
    const topo = { id: 1, x: start, y: 112, dir, role: 'walk' };
    level.spawned = 1;
    level.crew.push(topo);
    expect(assign(level, 1, 'tunnel')).toBe(true);
    step(level);
    expect(topo).toMatchObject({ role: 'walk', tunnelPending: true, x: start, dir: -dir });
    expect(level.tunnels).toHaveLength(0);
    for (let i = 0; i < 90 && topo.role === 'walk'; i++) step(level);
    expect(topo.role).toBe('tunnel');
    expect(level.tunnels).toHaveLength(1);
    expect(level.tunnels[0].left).toBeGreaterThanOrEqual(face);
    expect(level.tunnels[0].right).toBeLessThanOrEqual(face + 6);
  },
);

it('uses half of walking speed but holds distinct tool poses across multiple cut ticks', () => {
  const tunnel = makeTunnel({ x: 90, y: 112, dir: 1 }, 100);
  expect(actionSpeed('tunnel') / actionSpeed('walk')).toBe(.5);
  expect(actionSpeed('tunnel')).toBeLessThan(actionSpeed('build'));
  expect(tunnelSwingProgress(tunnel, 100)).toBe(tunnelSwingProgress(tunnel, 109));
  expect(tunnelSwingProgress(tunnel, 110)).not.toBe(tunnelSwingProgress(tunnel, 114));
  expect(tunnelSwingProgress(tunnel, 118)).toBe(tunnelSwingProgress(tunnel, 110));
  expect(tunnelSwingProgress(tunnel, 124)).toBe(tunnelSwingProgress(tunnel, 100));
});
