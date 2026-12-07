import { makeShaft } from '../dig.js';
import { digWorkPerTick } from '../effort.js';
import { hasRock, startFall } from '../world.js';
import { isGroundedWalker } from './grounded.js';

export const dig = {
  role: 'dig',
  canApply: isGroundedWalker,
  apply(level, agent) {
    agent.role = 'dig';
    agent.workSite = makeShaft(agent);
    level.shafts.push(agent.workSite);
  },
  advance(level, agent) {
    if (!hasRock(level, agent.x, agent.y)) return startFall(agent);
    const shaft = agent.workSite;
    shaft.work += digWorkPerTick();
    if (shaft.work < 1) return;
    shaft.work -= 1;
    shaft.bottom = ++agent.y;
    shaft.lastCut = level.tick;
    if (!hasRock(level, agent.x, agent.y)) startFall(agent);
  },
};
