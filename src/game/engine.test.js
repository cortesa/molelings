import { describe, expect, it } from 'vitest';
import { assign, createLevel, GOAL, pickAgent, step } from './engine.js';

const advance = (level, limit, until = () => false) => {
  for (let i = 0; i < limit && !level.result && !until(); i++) step(level);
};

describe('El barranco', () => {
  it('can be won by tapping an eligible lemming by the edge and building', () => {
    const level = createLevel();
    advance(level, 300, () => level.crew[0]?.x >= 114);
    const target = pickAgent(level, 118, 110, 23, 'build');
    expect(assign(level, target.id, 'build')).toBe(true);
    expect(level.tools.build).toBe(0);
    advance(level, 1600);
    expect(level.result).toBe('win');
    expect(level.saved).toBe(GOAL);
  });

  it('fails without a bridge and refuses to spend a build away from the edge', () => {
    const level = createLevel();
    step(level);
    expect(assign(level, 1, 'build')).toBe(false);
    expect(level.tools.build).toBe(1);
    advance(level, 1600);
    expect(level.result).toBe('lose');
  });

  it('makes a walker reverse at a blocker', () => {
    const level = createLevel();
    advance(level, 50);
    expect(assign(level, 1, 'block')).toBe(true);
    advance(level, 150, () => level.crew.find(a => a.id === 2)?.dir === -1);
    expect(level.crew.find(a => a.id === 2)?.dir).toBe(-1);
  });
});
