import { describe, expect, it } from 'vitest';
import { assign, createLevel, firstEligible, GOAL, pickAgent, step } from './engine.js';
import { BRICK, EXIT, stairBricks } from './terrain.js';

const advance = (level, limit, until = () => false) => {
  for (let i = 0; i < limit && !level.result && !until(); i++) step(level);
};

describe('El barranco', () => {
  it('can be won by tapping an eligible lemming by the edge and building a staircase', () => {
    const level = createLevel();
    advance(level, 300, () => level.crew[0]?.x >= 114);
    const target = pickAgent(level, 118, 110, 23, 'build');
    expect(assign(level, target.id, 'build')).toBe(true);
    expect(level.tools.build).toBe(0);
    advance(level, 1600);
    expect(level.result).toBe('win');
    expect(level.saved).toBe(GOAL);
  });

  it('fails without stairs and refuses to spend a build while the walker is facing away from the gap', () => {
    const level = createLevel();
    step(level);
    level.crew[0].dir = -1;
    expect(assign(level, 1, 'build')).toBe(false);
    expect(level.tools.build).toBe(1);
    advance(level, 1600);
    expect(level.result).toBe('lose');
  });

  it('queues an early assignment and builds only on reaching the ledge', () => {
    const level = createLevel();
    step(level);
    expect(assign(level, firstEligible(level, 'build').id, 'build')).toBe(true);
    advance(level, 30);
    expect(level.stairs.started).toBeNull();
    advance(level, 1600);
    expect(level.result).toBe('win');
  });

  it('builds equal rise and run and walks over a blocker near the ledge', () => {
    const level = createLevel();
    advance(level, 220, () => level.crew[0]?.x >= 125);
    expect(assign(level, 1, 'block')).toBe(true);
    expect(assign(level, 2, 'build')).toBe(true);
    advance(level, 400, () => level.crew.find(a => a.id === 2)?.x >= 128);
    const builder = level.crew.find(a => a.id === 2);
    const blocker = level.crew.find(a => a.id === 1);
    expect(builder.y).toBeLessThan(blocker.y - 9);
    const bricks = [...stairBricks(level.stairs)];
    expect(bricks.length).toBeGreaterThan(2);
    expect(bricks[1].x - bricks[0].x).toBe(BRICK);
    expect(bricks[0].y - bricks[1].y).toBe(BRICK);
    advance(level, 400, () => level.crew.find(a => a.id === 2)?.x >= 210);
    expect(level.crew.find(a => a.id === 2)?.y).toBe(EXIT.y);
    advance(level, 1600);
    expect(level.result).toBe('win');
  });

  it('lets faster walkers overtake the builder and fall from an unfinished step', () => {
    const level = createLevel();
    step(level);
    expect(assign(level, 1, 'build')).toBe(true);
    advance(level, 600, () => level.crew.some(a => a.role === 'fall'));
    const walker = level.crew.find(a => a.role === 'fall');
    const builder = level.crew.find(a => a.id === 1);
    expect(walker.x).toBeGreaterThan(builder.x);
    expect(walker.y).toBeLessThan(116);
    expect(builder.role).toBe('build');
    advance(level, 1600);
    expect(level.lost).toBeGreaterThan(0);
    expect(level.result).toBe('win');
  });

  it('makes a walker reverse at a blocker', () => {
    const level = createLevel();
    advance(level, 50);
    expect(assign(level, 1, 'block')).toBe(true);
    advance(level, 150, () => level.crew.find(a => a.id === 2)?.dir === -1);
    expect(level.crew.find(a => a.id === 2)?.dir).toBe(-1);
  });
});
