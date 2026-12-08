import { actionSpeed, brickWorkPerTick } from '../effort.js';
import { advanceWalker } from '../movement.js';
import { BRICK, MAX_BRICKS, platesToCross, stairSpan } from '../terrain.js';
import { support } from '../world.js';

export const build = {
  role: 'build',
  beforeCrewOrder: 1,
  canApply: (level, agent) => agent.role === 'walk' && !level.stairs && support(level, agent.x, agent.y) === agent.y,

  apply(level, agent) {
    const { dir, y, id } = agent;
    // The first brick appears at the builder's leading foot, even while paused.
    const start = dir === 1 ? Math.ceil(agent.x) : Math.floor(agent.x);
    const { crossing, entrance } = level.definition;
    const plates = crossing && dir === 1 && start <= crossing.gap[0] && y === (crossing.groundY ?? entrance.y)
      ? platesToCross(start, crossing) : MAX_BRICKS;
    level.stairs = { start, dir, count: 1, total: Math.min(MAX_BRICKS, plates), work: 0, y, builderId: id };
    agent.role = 'build';
  },

  beforeCrew(level, emit) {
    const stairs = level.stairs;
    if (!stairs || stairs.count >= stairs.total || !level.crew.some(a => a.id === stairs.builderId && a.role === 'build')) return;
    stairs.work += brickWorkPerTick(BRICK);
    if (stairs.work >= 1) {
      stairs.work -= 1;
      stairs.count++;
      if (stairs.total - stairs.count < 3) emit?.('buildTick', stairs.builderId);
    }
  },

  advance(level, agent, blockers, emit) {
    const stairs = level.stairs;
    if (stairs?.builderId !== agent.id) return advanceWalker(level, agent, blockers, emit);
    const distance = x => (x - stairs.start) * stairs.dir;
    advanceWalker(level, agent, blockers, emit, {
      speed: actionSpeed('build'),
      canAdvance: x => stairs.count >= stairs.total || distance(x) < stairSpan(stairs.count),
      onTurn() { stairs.total = stairs.count; agent.role = 'walk'; },
      onStep(x) { if (distance(x) >= stairSpan(stairs.count)) agent.role = 'walk'; },
    });
  },
};
