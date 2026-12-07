import { step } from './engine.js';
import { STEP_MS, TICKS_PER_SECOND } from './world.js';

export function advanceFrame(level, carry, emit) {
  let changed = false;
  while (carry >= STEP_MS) {
    const previousTick = level.tick;
    const previousBricks = level.stairs?.count;
    const previousSaved = level.saved;
    const previousLost = level.lost;
    step(level, emit);
    carry -= STEP_MS;
    if ((level.tick !== previousTick && level.tick % TICKS_PER_SECOND === 0) || level.result ||
        level.saved !== previousSaved || level.lost !== previousLost || level.stairs?.count !== previousBricks) {
      changed = true;
    }
    if (level.result) break;
  }
  return { carry, changed };
}
