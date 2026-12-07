import { expect, it } from 'vitest';
import { LEVELS, defaultSkill } from '../levels.js';
import { createLevel, step } from '../engine.js';
import { availability } from '../roundView.js';
import { SKILL_IDS, SKILL_TILES, skillMessage } from './catalog.js';
import { assign, firstEligible } from './index.js';
import { paintSkillArt } from '../skillArt.js';

it('declares a rule, pictogram and a player message for every catalog entry', () => {
  expect(SKILL_TILES.map(tile => tile.id)).toEqual(SKILL_IDS);
  const defs = new Set(LEVELS.flatMap(l => Object.keys(l.tools).filter(key => l.tools[key] > 0)));
  expect(defs).toEqual(new Set(SKILL_IDS));
  for (const id of SKILL_IDS) {
    const level = createLevel({...LEVELS[0], tools: { [id]: 1 } });
    step(level);
    const leader = firstEligible(level, id);
    expect(leader).not.toBeNull();
    expect(availability(level)[id]).toBe(true);
    expect(assign(level, leader.id, id)).toBe(true);
    expect(availability(level)[id]).toBe(false);
    expect(skillMessage(id, leader)).not.toBe('');
    expect(paintSkillArt(() => {}, id, 0, 0, false)).toBe(true);
  }
  for (const level of LEVELS) expect(level.tools[defaultSkill(level)]).toBeGreaterThan(0);
});

it('does not consume stock for an unknown skill', () => {
  const level = createLevel({...LEVELS[0], tools: { none: 1 } });
  step(level);
  expect(assign(level, level.crew[0].id, 'none')).toBe(false);
  expect(level.tools.none).toBe(1);
});
