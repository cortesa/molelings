import { expect, it } from 'vitest';
import { paintPortals } from './cave.js';
import { createLevel, hatchOpening, HATCH_OPEN_TICKS, HATCH_WAIT_TICKS, step, TICKS_PER_SECOND } from './engine.js';
import { TURN } from './levels.js';

it('waits one second, then animates the hatch before spawning and starting the game clock', () => {
  const level = createLevel(TURN, { intro: true }), events = [];
  const emit = (...event) => events.push(event);
  expect(hatchOpening(level)).toBe(0);
  expect(HATCH_WAIT_TICKS / TICKS_PER_SECOND).toBe(1);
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
  const topo = level.crew[0];
  expect(topo).toMatchObject({ role: 'fall', x: TURN.entrance.x, entryFloor: TURN.entrance.y });
  expect(topo.y).toBeLessThan(TURN.entrance.y);
  while (topo.role === 'fall') {
    step(level, emit);
    expect(topo.x).toBe(TURN.entrance.x);
  }
  expect(topo).toMatchObject({ role: 'walk', y: TURN.entrance.y });
});

it('swings both leaves around fixed outside hinges and keeps the exit unchanged', () => {
  function draw(hatchOpen) {
    const ops = [];
    paintPortals((color, x, y, w, h) => ops.push({ color, x, y, w, h }), 0, TURN.entrance, TURN.exit, { hatchOpen });
    return ops;
  }
  const closed = draw(0), mid = draw(.5), open = draw(1);
  const leaf = (ops, side) => ops.filter(p => p.color === '#d2985c' &&
    (side === 'left' ? p.x < TURN.entrance.x : p.x >= TURN.entrance.x));
  for (const side of ['left', 'right']) {
    const hw = ops => {
      const pixels = leaf(ops, side);
      const xs = pixels.map(p => p.x), ys = pixels.map(p => p.y);
      return [Math.max(...ys) - Math.min(...ys), Math.max(...xs) - Math.min(...xs)];
    };
    expect(hw(closed)).toEqual([0, 12]);
    expect(hw(mid).every(span => span >= 4)).toBe(true);
    expect(hw(open)).toEqual([12, 0]);
  }
  const hinges = ops => ops.filter(p => p.color === '#593b32');
  expect(hinges(closed)).toHaveLength(2);
  expect(hinges(mid)).toEqual(hinges(closed));
  expect(hinges(open)).toEqual(hinges(closed));
  const exitOps = ops => ops.filter(p => p.x < 70);
  expect(exitOps(closed)).toEqual(exitOps(open));
});
