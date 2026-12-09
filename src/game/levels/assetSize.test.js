import { expect, it } from 'vitest';
import { paintExitPortal, paintPortals } from '../cave.js';
import { PORTAL_FRAME_WIDTH, PORTAL_FRAME_HEIGHT, SPRITE_HEIGHT, SPRITE_WIDTH } from '../geometry.js';
import { WORLD_LEVELS, SHAFT } from '../levels.js';
import { layoutForScreen } from '../portrait.js';
import { exitOpening } from '../rescue.js';
import { paintLemming, SPRITE_SHEETS } from '../sprites.js';
import { createWorld, hasTerrain } from '../world.js';

const cases = WORLD_LEVELS.flatMap(world => world.levels.flatMap(level =>
  [false, true].flatMap(portrait => (level === SHAFT ? [0, .99] : [0]).map(seed => {
    const layout = layoutForScreen(level, portrait, () => seed);
    return [`${world.id}/${level.id}/${portrait ? 'portrait' : 'desktop'}/${seed}`, layout, portrait];
  })),
));

function record(render, origin) {
  const ops = [];
  render((color, x, y, w, h) => ops.push([color, x - origin.x, y - origin.y, w, h]));
  return ops;
}

it.each(cases)('%s uses the standard board, hatch, portal and mole geometry', (_, layout, portrait) => {
  const level = createWorld(layout);
  expect([level.width, level.height]).toEqual(portrait ? [216, 192] : [320, 156]);
  const { world, entrance, exit } = layout;
  expect(exit).not.toHaveProperty('compact');
  const origin = { x: 0, y: 0 };
  for (const exitClosed of [false, true]) {
    const options = { world, exitClosed, hatchOpen: .55 };
    for (const tick of [0, 21, 33]) {
      const expected = record(draw => paintExitPortal(draw, tick, origin, options), origin);
      const actual = record(draw => paintExitPortal(draw, tick, exit, options), exit);
      expect(actual).toEqual(expected);
      // Measure masonry, without the separate torches or sparks.
      const middle = actual.filter(([, x, , w]) => x >= -11 && x + w <= 15);
      expect(Math.min(...middle.map(([, x]) => x))).toBe(2 - PORTAL_FRAME_WIDTH / 2);
      expect(Math.max(...middle.map(([, x, , w]) => x + w))).toBe(2 + PORTAL_FRAME_WIDTH / 2);
      expect(Math.min(...middle.map(([, , y]) => y))).toBe(-PORTAL_FRAME_HEIGHT);
      expect(Math.max(...middle.map(([, , y, , h]) => y + h))).toBe(0);
      const hatch = record(draw => paintPortals(draw, tick, entrance, exit, options), entrance).slice(0, -actual.length);
      const standard = record(draw => paintPortals(draw, tick, origin, origin, options), origin).slice(0, -actual.length);
      expect(hatch).toEqual(standard);
    }
  }
  expect(exitOpening(exit)).toEqual({ x: exit.x + 2, left: exit.x - 4, right: exit.x + 8,
    top: exit.y - 15, bottom: exit.y - 4 });
  const dir = entrance.dir;
  const mole = (anchor) => record(draw => paintLemming(draw, { ...anchor, dir, role: 'walk', id: 1 }, 11, 0), anchor);
  expect(mole(entrance)).toEqual(mole(origin));
  // The roof cannot extend through the full-size cap.
  for (let x = exit.x - 3; x < exit.x + 7; x++) {
    for (let dy = -PORTAL_FRAME_HEIGHT; dy < -16; dy++) expect(hasTerrain(level, x, exit.y + dy)).toBe(false);
  }
});

it('keeps all mole animation frames on one 13 × 15 logical grid', () => {
  expect([SPRITE_WIDTH, SPRITE_HEIGHT]).toEqual([13, 15]);
  for (const frames of Object.values(SPRITE_SHEETS)) for (const frame of frames) {
    expect(frame.length).toBeGreaterThan(0);
    for (const { x, y } of frame) {
      expect(x >= 0 && x < SPRITE_WIDTH && y >= 0 && y < SPRITE_HEIGHT).toBe(true);
    }
  }
});
