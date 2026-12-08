import { expect, it } from 'vitest';
import { paintPortals } from './cave.js';
import { createLevel, hatchOpening, HATCH_OPEN_TICKS, HATCH_RELEASE_TICKS, HATCH_GREETING_TICK, step, TICKS_PER_SECOND } from './engine.js';
import { TURN } from './levels.js';

it('opens immediately, greets before spawning at one second, and only then starts the level clock', () => {
  const level = createLevel(TURN, { intro: true }), events = [];
  const emit = (...event) => events.push([...event, level.introTick]);
  expect(hatchOpening(level)).toBe(0);
  expect(HATCH_RELEASE_TICKS / TICKS_PER_SECOND).toBe(1);
  step(level, emit);
  expect(hatchOpening(level)).toBeCloseTo(1 / HATCH_OPEN_TICKS);
  expect(events).toEqual([['hatch', 1]]);
  for (let i = 1; i < HATCH_OPEN_TICKS; i++) step(level, emit);
  expect(hatchOpening(level)).toBe(1);
  expect(level.spawned).toBe(0);
  for (let i = HATCH_OPEN_TICKS; i < HATCH_RELEASE_TICKS - 1; i++) step(level, emit);
  expect(level.tick).toBe(0);
  expect(level.spawned).toBe(0);
  expect(events).toEqual([['hatch', 1], ['greeting', HATCH_GREETING_TICK]]);
  expect((HATCH_RELEASE_TICKS - HATCH_GREETING_TICK) / TICKS_PER_SECOND).toBe(.15);
  step(level, emit);
  expect(level.tick).toBe(1);
  expect(level.spawned).toBe(1);
  expect(events).toEqual([['hatch', 1], ['greeting', HATCH_GREETING_TICK], ['spawn', 1, HATCH_RELEASE_TICKS]]);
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
    expect(hw(open)).toEqual([13, 0]);
  }
  const hinges = ops => ops.filter(p => p.color === '#593b32');
  expect(hinges(closed)).toHaveLength(2);
  expect(hinges(mid)).toEqual(hinges(closed));
  expect(hinges(open)).toEqual(hinges(closed));
  const exitOps = ops => ops.filter(p => p.x < 70);
  expect(exitOps(closed)).toEqual(exitOps(open));
});

it('keeps each leaf joined to its outer hardware at every frame of the swing', () => {
  const x = TURN.entrance.x;
  for (let frame = 0; frame <= HATCH_OPEN_TICKS; frame++) {
    const wood = new Set(), anchors = [];
    paintPortals((color, x, y, w, h) => {
      if (color === '#593b32') anchors.push([x, y, w, h]);
      if (!['#d2985c', '#895034', '#593126', '#452521', '#b9794b'].includes(color)) return;
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) wood.add((x + i) + ',' + (y + j));
    }, 0, TURN.entrance, TURN.exit, { hatchOpen: frame / HATCH_OPEN_TICKS });
    expect(anchors).toHaveLength(2);
    for (const [ax, ay, w, h] of anchors) {
      const left = ax < x;
      const leaf = new Set([...wood].filter(key => (Number(key.split(',')[0]) < x) === left));
      const queue = [];
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) queue.push([ax + i, ay + j]);
      for (let i = 0; i < queue.length; i++) {
        const [u, v] = queue[i];
        for (const [a, b] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) {
          if (leaf.delete(a + ',' + b)) queue.push([a, b]);
        }
        leaf.delete(u + ',' + v);
      }
      expect(leaf.size, 'unattached timber pixels at frame ' + frame).toBe(0);
    }
  }
});

it('aligns the open bevels with the hopper and keeps both lower edges flat', () => {
  const x = TURN.entrance.x, hingeY = TURN.entrance.y - 26;
  const bevel = new Map(), bottom = new Map(), casing = new Map();
  paintPortals((color, x, y, w) => {
    if (color === '#b9794b') bevel.set(x, Math.min(bevel.get(x) ?? Infinity, y));
    if (color === '#452521') bottom.set(x, Math.max(bottom.get(x) ?? -Infinity, y));
    if (color === '#18393a') for (let dx = 0; dx < w; dx++) casing.set(x + dx, Math.max(casing.get(x + dx) ?? -Infinity, y));
  }, 0, TURN.entrance, TURN.exit, { hatchOpen: 1 });
  for (let i = 2; i <= 6; i++) {
    const left = x - 13 + i, right = 2 * x - 1 - left;
    const y = bevel.get(left);
    expect(y).toBe(bevel.get(right));
    expect(y).toBeGreaterThan(hingeY);
    expect(bottom.get(left)).toBe(bottom.get(right));
    expect(bottom.get(left)).toBe(hingeY + 13);
    if (i <= 4) expect(Math.abs(y - casing.get(left))).toBeLessThanOrEqual(2);
  }
  expect([...bevel.keys()].every(p => p >= x - 13 && p < x + 13)).toBe(true);
});

it('uses crystal colors without moving the fixed hinges or the rescue opening', () => {
  const spawn = { x: 45, y: 134 }, exit = { x: 175, y: 160 };
  function draw(hatchOpen, exitClosed) {
    const pixels = new Map(), hinges = [];
    paintPortals((color, x, y, w, h) => {
      if (color === '#252d4a') hinges.push([x, y, w, h]);
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) pixels.set(`${col},${row}`, color);
    }, 0, spawn, exit, { hatchOpen, exitClosed, world: 'crystal' });
    return { hinges, pixels };
  }
  const closed = draw(0, true), open = draw(1, false);
  expect(closed.hinges).toHaveLength(2);
  expect(open.hinges).toEqual(closed.hinges);
  expect(closed.pixels.get(`${exit.x + 2},${exit.y - 7}`)).not.toBe(open.pixels.get(`${exit.x + 2},${exit.y - 7}`));
  expect(open.pixels.get(`${exit.x + 2},${exit.y - 7}`)).toBe('#102734');
});

it.each([false, true])('animates only the two crystal sconces while the portal stays still (compact=%s)', compact => {
  const spawn = { x: 45, y: 134 }, exit = { x: 175, y: 160, compact };
  function draw(tick) {
    const pixels = new Map();
    paintPortals((color, x, y, w, h) => {
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) pixels.set(`${col},${row}`, color);
    }, tick, spawn, exit, { world: 'crystal' });
    return pixels;
  }
  const center = exit.x + 2, start = draw(0), sides = new Set();
  for (let tick = 7; tick < 78; tick += 7) {
    const next = draw(tick);
    for (const key of new Set([...start.keys(), ...next.keys()])) {
      if (start.get(key) === next.get(key)) continue;
      const column = Number(key.split(',')[0]);
      const offset = Math.abs(column - center);
      expect(offset).toBeGreaterThanOrEqual(13);
      expect(offset).toBeLessThanOrEqual(19);
      sides.add(Math.sign(column - center));
    }
  }
  expect(sides).toEqual(new Set([-1, 1]));
});

it.each([false, true])('fits the closed crystal doors up against the narrow arch (compact=%s)', compact => {
  const exit = { x: 175, y: 160, compact };
  const center = exit.x + 2, firstDoorRow = exit.y + Math.round(-18 * (compact ? .56 : 1));
  function draw(exitClosed) {
    const pixels = new Map(), columns = new Set();
    paintPortals((color, x, y, w, h) => {
      if (x + w <= center - 25) return; // the entrance hatch is not part of this silhouette
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) {
        pixels.set(`${col},${row}`, color);
        columns.add(col);
      }
    }, 21, { x: 45, y: 134 }, exit, { exitClosed, world: 'crystal' });
    return { pixels, columns };
  }
  const closed = draw(true), open = draw(false);
  for (let x = center - 6; x < center + 6; x++) {
    expect(closed.pixels.get(`${x},${firstDoorRow}`)).toBe('#7998bb');
    expect(closed.pixels.get(`${x},${firstDoorRow + 1}`)).toBe(x < center ? '#4a607f' : '#354d71');
  }
  expect(Math.min(...closed.columns)).toBeGreaterThanOrEqual(center - 19);
  expect(Math.max(...closed.columns)).toBeLessThanOrEqual(center + 19);
  expect(open.pixels.get(`${center},${exit.y + Math.round(-8 * (compact ? .56 : 1))}`)).toBe('#102734');
});
