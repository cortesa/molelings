import { describe, expect, it } from 'vitest';
import { assign, createLevel, firstEligible, GOAL, IMPACT_TICKS, LEVEL_SECONDS, MAX_SAFE_FALL, step, TICKS_PER_SECOND, TOTAL } from './engine.js';
import { BRICK, BUILD_ZONE_START, GAP, MAX_BRICKS, STAIR_RISE, STAIR_RUN, stairBricks, stairSpan } from './terrain.js';
import { RAVINE, TURN } from './levels.js';

const advance = (level, limit, until = () => false) => {
  for (let i = 0; i < limit && !level.result && !until(); i++) step(level);
};

describe('El barranco', () => {
  it('can be won by applying construction to the leader by the edge', () => {
    const level = createLevel();
    advance(level, 300, () => level.crew[0]?.x >= 127);
    const target = firstEligible(level, 'build');
    expect(assign(level, target.id, 'build')).toBe(true);
    expect(level.tools.build).toBe(0);
    advance(level, 1600);
    expect(level.result).toBe('win');
    expect(level.saved).toBeGreaterThanOrEqual(GOAL);
  });

  it('targets the leading eligible walker toward the exit, not a blocker ahead', () => {
    const level = createLevel({ ...RAVINE, tools: { build: 1, block: 1 } });
    level.crew = [
      { id: 1, x: 129, y: 116, dir: 1, role: 'block' },
      { id: 2, x: 127, y: 116, dir: 1, role: 'walk' },
      { id: 3, x: 122, y: 116, dir: 1, role: 'walk' },
    ];
    expect(firstEligible(level, 'build').id).toBe(2);
    expect(assign(level, 2, 'build')).toBe(true);
    expect(firstEligible(level, 'block').id).toBe(3);
  });

  it('emits distinct events for rising from the entrance, falling, being lost, and reaching the exit', () => {
    const level = createLevel(), events = [];
    const play = () => step(level, (...event) => events.push(event));
    while (!firstEligible(level, 'build') || firstEligible(level, 'build').x < 127) play();
    assign(level, firstEligible(level, 'build').id, 'build');
    while (!level.result) play();
    expect(events.filter(([type]) => type === 'spawn')).toHaveLength(TOTAL);
    expect(events.filter(([type]) => type === 'rescue')).toHaveLength(level.saved);
    expect(events.filter(([type]) => type === 'lost')).toHaveLength(level.lost);
    const lost = events.find(([type]) => type === 'lost');
    expect(lost).toBeDefined();
    expect(events.findIndex(([type, id]) => type === 'fall' && id === lost[1])).toBeLessThan(events.indexOf(lost));
    expect(events).toContainEqual(['fall', lost[1]]);
  });

  it('fails without a staircase', () => {
    const level = createLevel();
    advance(level, 1600);
    expect(level.result).toBe('lose');
  });

  it.each([1, -1])('places the first brick immediately in direction %i', dir => {
    const level = createLevel();
    advance(level, 60);
    const builder = level.crew[0];
    builder.dir = dir;
    const before = { x: builder.x, y: builder.y, tick: level.tick };
    expect(assign(level, firstEligible(level, 'build').id, 'build')).toBe(true);
    expect(level.tick).toBe(before.tick);
    const [first] = [...stairBricks(level.stairs)];
    expect(first.y).toBe(before.y - STAIR_RISE);
    expect(Math.sign(first.x + 2 - before.x)).toBe(dir);
    advance(level, 30);
    const [, second] = [...stairBricks(level.stairs)];
    expect(second.x - first.x).toBe(STAIR_RUN * dir);
  });

  it('advances two per pixel of rise with two shared columns between plates', () => {
    const stairs = { start: 130, dir: 1, count: 8, y: 116 };
    const bricks = [...stairBricks(stairs)];
    for (let i = 1; i < bricks.length; i++) {
      const prev = bricks[i - 1], curr = bricks[i];
      expect(curr.x - prev.x).toBe(2);
      expect(prev.y - curr.y).toBe(1);
      expect(prev.x + BRICK - curr.x).toBe(2);
    }
  });

  it.each([BUILD_ZONE_START, GAP[0] - 1])('crosses with one builder starting at x=%i', start => {
    const level = createLevel();
    advance(level, 250, () => level.crew[0]?.x > start - 1);
    expect(assign(level, 1, 'build')).toBe(true);
    advance(level, 1600);
    expect(level.stairs.start).toBe(start);
    expect(level.saved).toBe(7);
    expect(level.result).toBe('win');
  });

  it('uses the limited plates: starting too soon cannot reach the opposite bank', () => {
    const level = createLevel();
    advance(level, 220, () => level.crew[0]?.x >= BUILD_ZONE_START - 2);
    expect(assign(level, 1, 'build')).toBe(true);
    advance(level, 1600);
    expect(level.stairs.count).toBe(MAX_BRICKS);
    expect(level.stairs.start + stairSpan(MAX_BRICKS)).toBeLessThan(GAP[1]);
    expect(level.result).toBe('lose');
  });

  it('lets faster walkers overtake the builder and fall from an unfinished step', () => {
    const level = createLevel();
    advance(level, 250, () => level.crew[0]?.x >= 127);
    expect(assign(level, 1, 'build')).toBe(true);
    advance(level, 600, () => level.crew.some(a => a.role === 'fall'));
    const walker = level.crew.find(a => a.role === 'fall');
    const builder = level.crew.find(a => a.id === 1);
    expect(walker.x).toBeGreaterThan(builder.x);
    expect(walker.y).toBeLessThan(116);
    expect(builder.role).toBe('build');
    const { x, y } = walker;
    for (let i = 0; i < 4; i++) {
      step(level);
      expect(walker.role).toBe('fall');
      expect(walker.x).toBe(x);
      expect(walker.y).toBeGreaterThan(y);
    }
    advance(level, 1600);
    expect(level.lost).toBeGreaterThan(0);
    expect(level.result).toBe('win');
  });

  it('keeps playing at the target and counts the last lemming through the exit', () => {
    const level = createLevel();
    advance(level, 250, () => level.crew[0]?.x >= 127);
    assign(level, 1, 'build');
    advance(level, 1600, () => level.saved >= GOAL);
    expect(level.saved).toBe(GOAL);
    expect(level.crew).toHaveLength(1);
    expect(level.result).toBeNull();
    advance(level, 1600);
    expect(level.result).toBe('win');
    expect(level.saved).toBe(7);
    expect(level.saved + level.lost).toBe(TOTAL);
    expect(level.leftBehind).toBe(0);
  });

  it('walks smoothly up and down a one-pixel change in ground height', () => {
    const level = createLevel();
    level.spawned = 1;
    level.tick = 3;
    const climber = { id: 1, x: 45.8, y: 116, dir: 1, role: 'walk' };
    const descender = { id: 2, x: 93.8, y: 115, dir: 1, role: 'walk' };
    level.crew = [climber, descender];
    step(level);
    expect(climber).toMatchObject({ y: 115, dir: 1, role: 'walk' });
    expect(climber.x).toBeGreaterThan(46);
    expect(descender).toMatchObject({ y: 116, dir: 1, role: 'walk' });
    expect(descender.x).toBeGreaterThan(94);
  });

  it('turns at a two-pixel rise and falls vertically off a two-pixel drop', () => {
    const level = createLevel();
    level.spawned = 1;
    level.tick = 3;
    const climber = { id: 1, x: 20.2, y: 116, dir: -1, role: 'walk' };
    const descender = { id: 2, x: 19.8, y: 114, dir: 1, role: 'walk' };
    level.crew = [climber, descender];
    step(level);
    expect(climber).toMatchObject({ x: 20.2, y: 116, dir: 1, role: 'walk' });
    expect(descender).toMatchObject({ y: 114, dir: 1, role: 'fall' });
    const edgeX = descender.x;
    step(level);
    expect(descender.x).toBe(edgeX);
    expect(descender.y).toBeGreaterThan(114);
  });

  it('lands vertically on solid terrain and resumes walking on the next step', () => {
    const level = createLevel();
    level.spawned = 1;
    level.tick = 3;
    const walker = { id: 1, x: 99.5, y: 112, dir: -1, role: 'fall' };
    level.crew = [walker];
    advance(level, 3);
    expect(walker).toMatchObject({ x: 99.5, y: 116, role: 'walk' });
    step(level);
    expect(walker.x).toBeLessThan(99.5);
  });

  it('reports lemmings still in the level when the timer expires', () => {
    const level = createLevel();
    level.tick = LEVEL_SECONDS * TICKS_PER_SECOND - 1;
    level.spawned = TOTAL;
    level.saved = GOAL;
    level.lost = 1;
    level.crew = [{ id: TOTAL, x: 120, y: 116, dir: 1, role: 'block' }];
    step(level);
    expect(level.result).toBe('win');
    expect(level.leftBehind).toBe(1);
    expect(level.saved).toBe(GOAL);
    expect(level.lost).toBe(1);
  });

  it('makes a walker reverse at a blocker', () => {
    const level = createLevel({ ...RAVINE, tools: { build: 1, block: 1 } });
    advance(level, 50);
    expect(assign(level, 1, 'block')).toBe(true);
    advance(level, 150, () => level.crew.find(a => a.id === 2)?.dir === -1);
    expect(level.crew.find(a => a.id === 2)?.dir).toBe(-1);
  });
});


describe('Media vuelta', () => {
  it('uses one blocker to turn the following seven back toward the exit', () => {
    const level = createLevel(TURN);
    advance(level, 150, () => level.crew[0]?.x >= 165);
    expect(assign(level, 1, 'block')).toBe(true);
    advance(level, 800, () => level.saved === TURN.goal);
    expect(level.saved).toBe(7);
    expect(level.lost).toBe(0);
    expect(level.crew).toHaveLength(1);
    expect(level.crew[0].role).toBe('block');
    expect(level.result).toBeNull();
    advance(level, 800);
    expect(level.result).toBe('win');
    expect(level.leftBehind).toBe(1);
  });

  it('shows a fatal impact on the lower shelf, with one loss event per topo', () => {
    const level = createLevel(TURN), events = [];
    while (!level.result && !level.crew.some(a => a.role === 'impact')) step(level, (...event) => events.push(event));
    expect(level.crew[0]).toMatchObject({ role: 'impact', y: 147 });
    expect(events).toContainEqual(['fall', 1]);
    expect(events).toContainEqual(['lost', 1, 'impact']);
    expect(events.filter(([kind, id]) => id === 1 && kind === 'lost')).toHaveLength(1);
    expect(level.saved).toBe(0);
    advance(level, IMPACT_TICKS);
    expect(level.crew.some(a => a.id === 1)).toBe(false);
    advance(level, 800);
    expect(level.result).toBe('lose');
    expect(level.lost).toBe(8);
  });

  it.each([[MAX_SAFE_FALL, 'walk'], [MAX_SAFE_FALL + 1, 'impact']])(
    'resolves a %i-pixel fall as %s on landing', (drop, role) => {
      const level = createLevel(TURN);
      level.spawned = 1;
      level.tick = 3;
      level.crew = [{ id: 1, x: 230, y: 146, dir: 1, role: 'fall', fallFrom: 147 - drop }];
      step(level);
      expect(level.crew[0]).toMatchObject({ x: 230, y: 147, role });
    },
  );
});

it.each([2, 3, 4, 20])('plays the fall cue only once and only after dropping more than 3 px (%i px ledge)', drop => {
  const level = createLevel({
    ...TURN,
    platforms: [{ start: 0, end: 100, y: 100 }, { start: 100, end: 320, y: 100 + drop }],
  });
  const walker = { id: 1, x: 99.5, y: 100, dir: 1, role: 'walk' };
  const cues = [];
  level.spawned = 1;
  level.crew.push(walker);
  const emit = (kind, id) => { if (kind === 'fall') cues.push({ id, tick: level.tick }); };
  step(level, emit); // Over the edge, but hasn't dropped yet.
  expect(walker.role).toBe('fall');
  expect(cues).toEqual([]);
  step(level, emit); // Down 1.65 logical px.
  expect(cues).toEqual([]);
  for (let i = 0; i < 20; i++) step(level, emit);
  expect(walker.y).toBe(100 + drop);
  expect(cues).toEqual(drop > 3 ? [{ id: 1, tick: 3 }] : []);
});
