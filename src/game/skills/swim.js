import { actionSpeed } from '../effort.js';
import { MAX_WADING_DEPTH, waterSurface } from '../water.js';
import { insideWalkingBounds, startFall, support, tryRescue } from '../world.js';
import { canEquip } from './grounded.js';

const FLOAT_DEPTH = Math.ceil(MAX_WADING_DEPTH);

export const swim = {
  role: 'swim',
  canApply: (level, agent) => !agent.swimmer && canEquip(level, agent),
  apply(_, agent) { agent.swimmer = true; },

  advance(level, agent, _, emit) {
    const next = agent.x + agent.dir * actionSpeed('swim');
    if (!insideWalkingBounds(level, next)) { agent.dir *= -1; return; }
    const surface = waterSurface(level, next);
    const y = surface === null ? agent.y : surface + FLOAT_DEPTH;
    const floor = support(level, next, y);
    const bank = (surface ?? waterSurface(level, agent.x) ?? agent.y) - 2;
    if (floor !== null && floor < bank) { agent.dir *= -1; return; }

    agent.x = next;
    if (floor !== null && floor <= (surface === null ? y : surface + MAX_WADING_DEPTH)) {
      // Return to walking as soon as the feet have firm support.
      agent.y = floor;
      agent.role = 'walk';
      tryRescue(level, agent, emit);
    } else if (surface === null) {
      startFall(agent);
    } else {
      agent.y = y;
    }
  },
};
