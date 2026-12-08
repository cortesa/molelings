import { protectedIn } from '../materials.js';
import { makeShaft } from '../dig.js';
import { digWorkPerTick } from '../effort.js';
import { hasRock, startFall } from '../world.js';
import { isGroundedWalker } from './grounded.js';

const canCutRow = (level, { left, right }, y) =>
  !protectedIn(level.definition.platforms, left, y, right, y + 1);

export const dig = {
  role: 'dig',
  canApply: (level, agent) => isGroundedWalker(level, agent) && canCutRow(level, makeShaft(agent), agent.y),
  apply(level, agent) {
    agent.role = 'dig';
    agent.workSite = makeShaft(agent);
    level.shafts.push(agent.workSite);
  },
  advance(level, agent) {
    if (!hasRock(level, agent.x, agent.y)) return startFall(agent);
    const shaft = agent.workSite;
    if (!canCutRow(level, shaft, agent.y)) {
      agent.role = 'walk';
      delete agent.workSite;
      return;
    }
    shaft.work += digWorkPerTick();
    if (shaft.work < 1) return;
    shaft.work -= 1;
    shaft.bottom = ++agent.y;
    shaft.lastCut = level.tick;
    if (!hasRock(level, agent.x, agent.y)) startFall(agent);
  },
};
