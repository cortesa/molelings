import { build } from './build.js';
import { block } from './block.js';
import { blast } from './blast.js';
import { dig } from './dig.js';
import { umbrella } from './umbrella.js';
import { tunnel } from './tunnel.js';
import { climb } from './climb.js';

import { mine } from './mine.js';

import { swim } from './swim.js';

const byId = Object.freeze({ build, block, blast, dig, umbrella, tunnel, climb, mine, swim });
const SKILL_RULES = Object.freeze(Object.values(byId));
export const ROLE_RULES = Object.freeze(Object.fromEntries(SKILL_RULES.filter(rule => rule.role)
  .map(rule => [rule.role, rule.advance])));

export const PREPARE_RULES = SKILL_RULES.filter(rule => rule.prepareAgent);
export const WALK_RULES = SKILL_RULES.filter(rule => rule.canWalkTo);
export const WALL_RULES = SKILL_RULES.filter(rule => rule.onWall);
export const FALL_RULES = SKILL_RULES.filter(rule => rule.onFall || rule.onLanding || rule.beforeLanding || rule.onFallToEdge);
export const PRE_MOVE = SKILL_RULES.filter(rule => rule.beforeCrew).sort((a, b) => a.beforeCrewOrder - b.beforeCrewOrder);

// Resolve charges and eligibility once, independently of how any skill works.
export function canAssign(level, agent, id) {
  return Boolean(agent && !level.nuke && !level.result && level.tools[id] > 0 && byId[id]?.canApply(level, agent));
}

export function assign(level, agentId, id) {
  const agent = level.crew.find(candidate => candidate.id === agentId);
  if (!canAssign(level, agent, id)) return false;
  byId[id].apply(level, agent);
  level.tools[id]--;
  return true;
}

export function firstEligible(level, id) {
  return level.crew.reduce((first, agent) =>
    canAssign(level, agent, id) && (!first || agent.x > first.x) ? agent : first, null);
}
