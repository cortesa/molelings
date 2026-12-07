import { holdPosition } from '../movement.js';
import { isGroundedWalker } from './grounded.js';

export const block = {
  role: 'block',
  canApply: isGroundedWalker,
  apply(_, agent) { agent.role = 'block'; },
  advance: holdPosition,
};
