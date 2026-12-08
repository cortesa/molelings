import { profile } from '../terrain.js';
import { suspended } from './formations.js';

// One fork, two solutions: lower the approach with a ramp, or bridge
// overhead and descend via a series of smaller, safe drops.
function fork(width, height, edge, y, seed) {
  const far = edge + 18;
  const lower = y + 42;
  return {
    id: 'dos-caminos', world: 'cave', width, height, seed,
    entrance: { x: edge - 60, y, dir: 1 },
    exit: { x: width - 25, y: lower },
    crossing: { gap: [edge, far], rise: 9, groundY: y },
    platforms: [
      ...profile(0, edge, y, [[6, 14, -1], [edge - 49, edge - 43, -1], [edge - 26, edge - 19, -1]]),
      ...profile(edge, width, lower, [[edge + 9, edge + 15, 1], [width - 51, width - 44, -1]]),
      ...suspended(profile(far, far + 23, y - 9, [[far + 7, far + 13, 1]]), y + 4, seed),
      ...suspended(profile(far + 23, far + 39, y + 10, [[far + 28, far + 34, 1]]), y + 20, seed + 1),
      ...suspended(profile(far + 39, far + 54, y + 27, [[far + 43, far + 49, -1]]), y + 33, seed + 2),
    ],
    tools: { mine: 1, build: 1 },
    initialSkill: 'mine',
    releaseTicks: [1, 150, 260, 370, 480, 590],
    goal: 5, seconds: 40,
  };
}

export const TWO_PATHS = fork(320, 156, 126, 96, 931);
export const TWO_PATHS_PORTRAIT = fork(216, 192, 97, 122, 943);
