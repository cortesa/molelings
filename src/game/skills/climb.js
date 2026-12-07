import { actionSpeed } from '../effort.js';
import { hasTerrain, startFall, support, tryRescue } from '../world.js';
import { canEquip } from './grounded.js';

function leaveWall(agent) {
  delete agent.climbFace;
  delete agent.climbHeight;
}

export const climb = {
  role: 'climb',
  canApply: (level, agent) => !agent.climber && canEquip(level, agent),
  apply(_, agent) { agent.climber = true; },

  onWall(level, agent, next) {
    const face = Math.floor(next);
    if (!agent.climber || !hasTerrain(level, face, agent.y - 1) ||
        support(level, agent.x, agent.y) !== agent.y) return false;
    agent.climbFace = face;
    agent.climbHeight = 0;
    agent.role = 'climb';
    return true;
  },

  advance(level, agent, _, emit) {
    const face = agent.climbFace;
    const free = Math.floor(agent.x);
    const y = agent.y;
    // Lose the grip if the face is cut away, or turn back under an overhang.
    if (!hasTerrain(level, face, y - 1) || hasTerrain(level, free, y - 1)) {
      agent.dir *= -1;
      leaveWall(agent);
      return startFall(agent);
    }

    agent.climbHeight += actionSpeed('climb');
    if (agent.climbHeight < 1) return;
    agent.climbHeight -= 1;
    agent.y = y - 1;
    if (hasTerrain(level, face, agent.y - 1)) return;

    // Cross the lip only once the foot point is level with a real surface.
    const top = support(level, face, agent.y);
    leaveWall(agent);
    if (top !== agent.y) {
      agent.dir *= -1;
      return startFall(agent);
    }
    agent.x = face + .5;
    agent.role = 'walk';
    tryRescue(level, agent, emit);
  },
};
