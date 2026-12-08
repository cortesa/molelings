import { holdPosition } from '../movement.js';
import { armBlast, detonate, FUSE_WARNING_TICKS } from '../nuke.js';
import { isGroundedWalker } from './grounded.js';

export const blast = {
  role: 'armed',
  beforeCrewOrder: 0,
  canApply: isGroundedWalker,
  apply(level, agent) { armBlast(agent, level.tick); },
  advance: holdPosition,

  beforeCrew(level, emit) {
    for (const agent of level.crew) {
      if (agent.blastAt === undefined || agent.role === 'impact' || agent.role === 'lost') continue;
      const left = agent.blastAt - level.tick;
      if (left === FUSE_WARNING_TICKS) emit?.('fuseWarning', agent.id);
      if (left <= 0) detonate(level, agent, emit);
    }
  },

  onLanding(level, agent, emit) {
    if (agent.blastAt === undefined) return false;
    detonate(level, agent, emit);
    return true;
  },

  onFallToEdge(level, agent) {
    if (agent.blastAt === undefined || agent.y < level.height - 1) return false;
    agent.y = level.height - 1;
    agent.role = 'fuse';
    return true;
  },
};
