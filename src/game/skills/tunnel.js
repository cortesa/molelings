import { SPRITE_HEIGHT } from '../geometry.js';
import { protectedIn } from '../materials.js';
import { actionSpeed } from '../effort.js';
import { makeTunnel } from '../tunnel.js';
import { hasRock, insideWalkingBounds, startFall, support } from '../world.js';
import { canEquip } from './grounded.js';

const faceColumn = agent => Math.floor(agent.x) + agent.dir;
// The scene edge is a movement limit, not a cuttable wall.
const isTunnelFace = (level, agent, x) => insideWalkingBounds(level, x) &&
  hasRock(level, x, agent.y - 2) && hasRock(level, x, agent.y) &&
  !protectedIn(level.definition.platforms, x, agent.y - SPRITE_HEIGHT - 2, x + 1, agent.y);

function tryStartTunnel(level, agent) {
  if (!agent.tunnelPending || agent.role !== 'walk' || level.nuke) return;
  const inShaft = level.shafts.some(s => agent.x >= s.left && agent.x < s.right &&
    agent.y >= s.top && agent.y <= s.bottom + 1);
  if (inShaft || support(level, agent.x, agent.y) !== agent.y || !isTunnelFace(level, agent, faceColumn(agent))) return;
  delete agent.tunnelPending;
  agent.role = 'tunnel';
  agent.workSite = makeTunnel(agent, level.tick);
  level.tunnels.push(agent.workSite);
}

export const tunnel = {
  role: 'tunnel',
  canApply: (level, agent) => !agent.tunnelPending && canEquip(level, agent),
  apply(level, agent) {
    agent.tunnelPending = true;
    tryStartTunnel(level, agent);
  },
  prepareAgent: tryStartTunnel,
  advance(level, agent) {
    const floor = support(level, agent.x, agent.y);
    if (floor === null || floor > agent.y) return startFall(agent);
    const face = faceColumn(agent);
    if (!isTunnelFace(level, agent, face)) {
      agent.role = 'walk';
      delete agent.workSite;
      return;
    }
    const cut = agent.workSite;
    cut.work += actionSpeed('tunnel');
    if (cut.work < 1) return;
    cut.work -= 1;
    cut.left = Math.min(cut.left, face);
    cut.right = Math.max(cut.right, face + 1);
    cut.face = face;
    cut.dir = agent.dir;
    cut.lastCut = level.tick;
    agent.x = face + .5;
  },
};
