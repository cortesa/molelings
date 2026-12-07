import { expect, it } from 'vitest';
import { paintPortals } from './cave.js';
import { createLevel, hatchOpening, HATCH_OPEN_TICKS, HATCH_WAIT_TICKS, step, TICKS_PER_SECOND } from './engine.js';
import { TURN } from './levels.js';

it('waits two seconds, then animates the hatch before spawning and starting the game clock', () => {
  const level = createLevel(TURN, { intro: true }), events = [];
  const emit = (...event) => events.push(event);
  expect(hatchOpening(level)).toBe(0);
  expect(HATCH_WAIT_TICKS / TICKS_PER_SECOND).toBe(2);
  for (let i = 0; i < HATCH_WAIT_TICKS; i++) step(level, emit);
  expect(level.tick).toBe(0);
  expect(hatchOpening(level)).toBe(0);
  for (let i = 1; i < HATCH_OPEN_TICKS; i++) {
    step(level, emit);
    expect(hatchOpening(level)).toBeCloseTo(i / HATCH_OPEN_TICKS);
    expect(level.spawned).toBe(0);
    expect(level.tick).toBe(0);
  }
  expect(events).toHaveLength(0);
  step(level, emit);
  expect(hatchOpening(level)).toBe(1);
  expect(level.tick).toBe(1);
  expect(level.spawned).toBe(1);
  expect(events).toEqual([['spawn', 1]]);
});

it('raises a pixel-art gate without moving the jambs or changing the exit', () => {
  function draw(hatchOpen) {
    const ops = [];
    paintPortals((color, x, y, w, h) => ops.push({ color, x, y, w, h }), 0, TURN.entrance, TURN.exit, { hatchOpen });
    return ops;
  }
  const closed = draw(0), mid = draw(.5), open = draw(1);
  const lip = ops => ops.find(p => p.color === '#d2985c');
  expect(lip(closed).y).toBeGreaterThan(lip(mid).y);
  expect(lip(open)).toBeUndefined();
  const exitOps = ops => ops.filter(p => p.x < 70);
  expect(exitOps(closed)).toEqual(exitOps(open));
});
