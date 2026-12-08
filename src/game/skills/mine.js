import { SPRITE_HEIGHT } from '../geometry.js';
import { protectedIn } from '../materials.js';
import { actionSpeed } from '../effort.js';
import { STAIR_RISE, STAIR_RUN, WALK_STEP } from '../terrain.js';
import { makeTunnel, tunnelCutFloor } from '../tunnel.js';
import { hasTerrain, insideWalkingBounds, startFall, support, tryRescue } from '../world.js';
import { isGroundedWalker } from './grounded.js';

const nextColumn = agent => Math.floor(agent.x) + agent.dir;
const cuttable = (level, x, floor) => insideWalkingBounds(level, x) && hasTerrain(level, x, floor) &&
  !protectedIn(level.definition.platforms, x, floor - SPRITE_HEIGHT - 2, x + 1, floor + 1);

export const mine = {
  role: 'mine',
  canApply(level, agent) {
    return isGroundedWalker(level, agent) && hasTerrain(level, agent.x, agent.y) &&
      cuttable(level, nextColumn(agent), agent.y);
  },
  apply(level, agent) {
    const cut = makeTunnel(agent, level.tick);
    cut.face = Math.floor(agent.x);
    cut.dir = agent.dir;
    cut.slope = { origin: cut.face, run: STAIR_RUN, rise: STAIR_RISE };
    agent.role = 'mine';
    agent.workSite = cut;
    level.tunnels.push(cut);
  },
  // Follow the worker instead of overtaking into rock that hasn't been cut yet.
  canWalkTo(level, agent, next) {
    return !level.crew.some(worker => worker.role === 'mine' && worker.dir === agent.dir &&
      Math.abs(worker.y - agent.y) <= WALK_STEP && (worker.x - agent.x) * agent.dir >= 0 &&
      (worker.x - next) * agent.dir < 1);
  },
  advance(level, agent, _blockers, emit) {
    const feet = support(level, agent.x, agent.y);
    if (feet === null || feet > agent.y) return startFall(agent);
    const x = nextColumn(agent);
    const cut = agent.workSite;
    const y = tunnelCutFloor(cut, x);
    if (!cuttable(level, x, y)) {
      agent.role = 'walk';
      delete agent.workSite;
      return;
    }
    cut.work += actionSpeed('mine');
    if (cut.work < 1) return;
    cut.work -= 1;
    cut.left = Math.min(cut.left, x);
    cut.right = Math.max(cut.right, x + 1);
    cut.face = x;
    cut.lastCut = level.tick;
    agent.x = x + .5;
    agent.y = y;
    tryRescue(level, agent, emit);
  },
};
