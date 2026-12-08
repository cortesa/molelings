import { profile } from '../terrain.js';
import { crackedRock, CRACKED_ROCK_WIDTH, suspended } from './formations.js';

const world = 'cave';
const release = [1, 125, 225, 325, 425, 525];

function hangingWell(width, height, edge, top, floor, seed) {
  const plug = edge + 39;
  return {
    id: 'el-pozo-colgado', world, width, height, seed,
    entrance: { x: edge - 47, y: top, dir: 1 },
    exit: { x: width - 29, y: floor + 5 },
    platforms: [
      ...suspended(profile(edge - 68, edge, top, [[edge - 57, edge - 52, 1], [edge - 35, edge - 29, -1],
        [edge - 16, edge - 10, 1]]), top + 14, seed),
      ...profile(0, plug, floor, [[12, 21, -1], [edge - 17, edge - 10, -1], [edge + 12, edge + 20, 1],
        [plug - 11, plug - 6, -1]]),
      ...profile(plug, plug + 16, floor - 18, [[plug + 4, plug + 9, -1], [plug + 11, plug + 14, 1]]),
      ...profile(plug + 16, width, floor + 5, [[plug + 22, plug + 29, 1], [width - 18, width - 10, -1]]),
    ],
    tools: { umbrella: 6, tunnel: 1 },
    initialSkill: 'umbrella',
    releaseTicks: release, goal: 6, seconds: 31,
  };
}

function againstFlow(width, height, edge, floor, seed) {
  const wall = edge - 54;
  const exitFloor = floor + 9;
  return {
    id: 'contracorriente', world, width, height, seed,
    entrance: { x: edge - 29, y: floor, dir: 1 },
    exit: { x: wall - 37, y: exitFloor },
    platforms: [
      ...profile(0, wall - 14, exitFloor, [[wall - 49, wall - 42, -1], [wall - 29, wall - 22, 1]]),
      ...profile(wall - 14, wall, floor - 14, [[wall - 11, wall - 7, -1], [wall - 5, wall - 2, 1]]),
      ...profile(wall, edge, floor, [[wall + 9, wall + 15, -1], [edge - 24, edge - 17, 1], [edge - 14, edge - 8, -1]]),
      ...profile(edge, width, floor + 43, [[edge + 11, edge + 18, 1], [width - 18, width - 9, -1]]),
    ],
    tools: { block: 1, tunnel: 1 },
    initialSkill: 'block',
    releaseTicks: [1, 89, 160, 231, 302, 373], goal: 5, seconds: 17,
  };
}

function lastGallery(width, height, edge, top, seed) {
  const far = edge + 18;
  const high = top - 9;
  const low = top + 42;
  const bulkhead = edge + 12;
  const ridge = far + 23;
  return {
    id: 'la-ultima-galeria', world, width, height, seed,
    entrance: { x: edge - 58, y: top, dir: 1 },
    exit: { x: width - 23, y: low },
    crossing: { gap: [edge, far], rise: 9, groundY: top },
    platforms: [
      ...profile(0, edge, top, [[7, 16, -1], [edge - 46, edge - 38, -1], [edge - 28, edge - 22, -1]]),
      ...profile(edge, bulkhead, low, [[edge + 4, edge + 9, 1]]),
      ...profile(bulkhead, bulkhead + 14, low - 13, [[bulkhead + 5, bulkhead + 10, -1]]),
      ...profile(bulkhead + 14, width, low, [[edge + 32, edge + 39, 1], [width - 43, width - 36, -1]]),
      ...suspended(profile(far, ridge, high, [[far + 9, far + 16, 1]]), top + 3, seed + 1),
      ...crackedRock(ridge, high).map(p => ({ ...p, bottom: top + 3 })),
      ...suspended(profile(ridge + CRACKED_ROCK_WIDTH, ridge + 19, top + 2, [[ridge + 8, ridge + 13, 1]]), top + 10, seed + 2),
      ...suspended(profile(ridge + 19, ridge + 38, top + 22, [[ridge + 25, ridge + 31, -1]]), top + 30, seed + 3),
    ],
    tools: { mine: 1, tunnel: 1, build: 1, blast: 1 },
    initialSkill: 'mine',
    releaseTicks: release, goal: 5, seconds: 40,
  };
}

export const HANGING_WELL = hangingWell(320, 156, 142, 49, 112, 956);
export const HANGING_WELL_PORTRAIT = hangingWell(216, 192, 87, 67, 144, 957);
export const AGAINST_FLOW = againstFlow(320, 156, 193, 91, 961);
export const AGAINST_FLOW_PORTRAIT = againstFlow(216, 192, 155, 110, 962);
export const LAST_GALLERY = lastGallery(320, 156, 137, 96, 965);
export const LAST_GALLERY_PORTRAIT = lastGallery(216, 192, 87, 121, 969);
