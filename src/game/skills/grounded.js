import { support } from '../world.js';

export const isGroundedWalker = (level, agent) => agent.role === 'walk' && support(level, agent.x, agent.y) === agent.y;
export const canEquip = (_, agent) => agent.role === 'walk' || agent.role === 'fall';
