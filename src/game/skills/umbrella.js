import { shouldOpenUmbrella, UMBRELLA_SPEED_FACTOR } from '../umbrella.js';
import { canEquip } from './grounded.js';

export const umbrella = {
  canApply: (level, agent) => !agent.umbrella && canEquip(level, agent),
  apply(_, agent) { agent.umbrella = true; },
  onFall(agent, ground, fall) {
    if (shouldOpenUmbrella(agent, agent.y + fall.speed, ground)) agent.umbrellaOpen = true;
    if (agent.umbrellaOpen) fall.speed *= UMBRELLA_SPEED_FACTOR;
  },
  beforeLanding(agent, fall) {
    if (agent.umbrellaOpen) fall.protectedLanding = true;
    delete agent.umbrellaOpen;
  },
};
