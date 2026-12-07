import { firstEligible } from './skills/index.js';
import { SKILL_IDS } from './skills/catalog.js';
import { TICKS_PER_SECOND, isExitClosed } from './world.js';
import { canNuke } from './nuke.js';
import { currentEffort } from './effort.js';

export const availability = level => Object.fromEntries(
  SKILL_IDS.map(skill => [skill, Boolean(firstEligible(level, skill))]),
);

export const snapshot = level => ({
  saved: level.saved, lost: level.lost, leftBehind: level.leftBehind, tools: { ...level.tools },
  definition: level.definition, width: level.width, height: level.height,
  seconds: Math.max(0, level.definition.seconds - Math.floor(level.tick / TICKS_PER_SECOND)), result: level.result,
  activity: currentEffort(level), available: availability(level),
  guardRemains: level.crew.some(a => a.role === 'block'),
  nuke: level.nuke, exitClosed: isExitClosed(level), canNuke: canNuke(level),
});
