import { expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from './engine.js';
import { SOFT_LANDING } from './levels.js';
import { layoutForScreen } from './portrait.js';
import { OPEN_AFTER, paintUmbrella } from './umbrella.js';

function setupFall(height) {
  const level = createLevel(SOFT_LANDING);
  const x = 181, ground = 137;
  const topo = { role: 'fall', id: 1, x, y: ground - height, fallFrom: ground - height, dir: 1 };
  level.spawned = 1;
  level.crew.push(topo);
  return { level, topo, x, ground };
}
function completeFall(level, topo) {
  let frames = 0;
  while (topo.role === 'fall' && frames < 500) { step(level); frames++; }
  return frames;
}

it('opens automatically after dropping enough, slows the vertical fall and prevents impact', () => {
  const naked = setupFall(55);
  const protectedTopo = setupFall(55);
  expect(firstEligible(protectedTopo.level, 'umbrella')).toBe(protectedTopo.topo);
  expect(assign(protectedTopo.level, 1, 'umbrella')).toBe(true);
  expect(assign(protectedTopo.level, 1, 'umbrella')).toBe(false);
  const { level, topo, x, ground } = protectedTopo;
  let frames = 0;
  while (!topo.umbrellaOpen && frames < 20) {
    step(level);
    expect(topo.x).toBe(x);
    frames++;
  }
  expect(topo.umbrellaOpen).toBe(true);
  expect(topo.y).toBeLessThan(ground);
  frames += completeFall(level, topo);
  expect(frames).toBeGreaterThan(completeFall(naked.level, naked.topo));
  expect(naked.topo.role).toBe('impact');
  expect(topo).toMatchObject({ role: 'walk', umbrella: true, x, y: ground });
  expect(topo.umbrellaOpen).toBeUndefined();
  // It folds, but stays equipped for the next dangerous fall.
  Object.assign(topo, { role: 'fall', y: ground - 50, fallFrom: ground - 50 });
  completeFall(level, topo);
  expect(topo.role).toBe('walk');
  expect(level.lost).toBe(0);
});

it.each([OPEN_AFTER - 1, OPEN_AFTER])('keeps the umbrella folded on a short fall of %i px', height => {
  const { level, topo } = setupFall(height);
  expect(assign(level, 1, 'umbrella')).toBe(true);
  for (let i = 0; i < 10 && topo.role === 'fall'; i++) {
    step(level);
    expect(topo.umbrellaOpen).toBeUndefined();
  }
  expect(topo.role).toBe('walk');
});

it('draws a canopy above the head in its own pixel art', () => {
  const pixels = [];
  paintUmbrella((color, x, y) => pixels.push({ color, x, y }), 32, 20);
  expect(pixels.some(p => p.x === 32 && p.y === 20)).toBe(true);
  expect(pixels.some(p => p.color === '#74d5bc')).toBe(true);
  expect(Math.max(...pixels.map(p => p.y))).toBe(27);
});

it.each([false, true])('makes the umbrella lesson playable on a portrait viewport: %s', portrait => {
  const definition = layoutForScreen(SOFT_LANDING, portrait);
  for (const equip of [false, true]) {
    const level = createLevel(definition, { intro: true });
    while (!level.result) {
      const topo = firstEligible(level, 'umbrella');
      if (equip && topo && topo.x > level.definition.entrance.x + 5) assign(level, topo.id, 'umbrella');
      step(level);
    }
    expect(level.saved).toBe(equip ? 5 : 0);
    expect(level.result).toBe(equip ? 'win' : 'lose');
  }
});
