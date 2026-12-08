import { paintFuse } from '../blastArt.js';
import { SPRITE_HEIGHT } from '../sprites.js';
import { tunnelSwingProgress } from '../tunnel.js';
import { paintUmbrella } from '../umbrella.js';

const animationProgress = {
  dig: (_, agent) => agent.workSite.work,
  mine: (level, agent) => tunnelSwingProgress(agent.workSite, level.tick),
  tunnel: (level, agent) => tunnelSwingProgress(agent.workSite, level.tick),
};

export function skillAnimationProgress(level, agent) {
  const progress = animationProgress[agent.role];
  return progress ? progress(level, agent) : agent.id === level.stairs?.builderId ? level.stairs.work : 0;
}

function drawUmbrella(rect, draw, agent) {
  if (agent.umbrellaOpen) {
    paintUmbrella(draw, Math.floor(agent.x), Math.floor(agent.y) - SPRITE_HEIGHT - 6);
  } else if (agent.umbrella && agent.role === 'walk') {
    // Folded and strapped to the backpack.
    const back = agent.x - agent.dir * 4;
    rect('#47324b', back, agent.y - 7, 2, 5);
    rect('#74d5bc', back, agent.y - 7, 1, 4);
  }
}

function drawPick(draw, agent) {
  if (!agent.tunnelPending || (agent.role !== 'walk' && agent.role !== 'fall')) return;
  const back = agent.x - agent.dir * 5;
  draw('#715369', back, agent.y - 11, 1, 5);
  draw('#e0dfe0', back - 1, agent.y - 11, 3, 1);
}

export function paintSkillEquipment(rect, draw, agent, tick) {
  drawUmbrella(rect, draw, agent);
  drawPick(draw, agent);
  if (agent.climber && (agent.role === 'walk' || agent.role === 'fall')) {
    const back = agent.x - agent.dir * 4;
    draw('#41777c', back, agent.y - 7, 2, 4);
    draw('#a4ffea', back, agent.y - 6, 2, 1);
  }
  if (agent.role === 'swim') {
    const phase = Math.floor(tick / 9) % 4;
    draw('#cceee4', agent.x + agent.dir * (5 + phase % 2), agent.y - 9 + phase % 2, 2, 1);
    draw('#8ae0d2', agent.x - agent.dir * (7 + phase), agent.y - 7, 2, 1);
  }
  paintFuse(rect, agent, tick);
}
