import { CRYSTAL } from '../materials.js';
import { profile } from '../terrain.js';

function firstVein(width, height, wall, ground, seed) {
  const far = wall + 25;
  const ledge = ground - 11;
  const arrival = ground + 8;
  return {
    id: 'veta-intacta', world: 'crystal', width, height, seed,
    entrance: { x: wall - 61, y: ground, dir: 1 },
    exit: { x: width - 36, y: arrival },
    // The full height on the approach is a crystal wall, not just decoration.
    platforms: [
      ...profile(0, wall, ground, [[12, 19, -1], [wall - 49, wall - 43, 1], [wall - 39, wall - 32, -1]]),
      ...profile(wall, far, ledge, [[wall + 7, wall + 11, -1], [wall + 16, wall + 22, 1]])
        .map(layer => ({ ...layer, material: CRYSTAL, bottom: Math.min(height - 2, ground + 15) })),
      ...profile(wall, far, ground + 11, [[wall + 12, wall + 19, -1]]),
      ...profile(far, width, arrival, [[far + 9, far + 16, -1], [width - 63, width - 54, 1], [width - 20, width - 12, -1]]),
    ],
    tools: { build: 1, tunnel: 1, climb: 5 },
    initialSkill: 'build',
    releaseTicks: [1, 150, 265, 380, 495],
    goal: 5,
    seconds: 40,
  };
}

export const FIRST_VEIN = firstVein(320, 156, 147, 104, 1702);
export const FIRST_VEIN_PORTRAIT = firstVein(216, 192, 106, 133, 1711);

function underVein(width, height, wall, top, seed) {
  const lower = top + 27;
  const span = 15;
  return {
    id: 'bajo-la-veta', world: 'crystal', width, height, seed,
    entrance: { x: wall - 61, y: top, dir: 1 },
    exit: { x: width - 29, y: lower + 9 },
    platforms: [
      ...profile(0, 27, top - 15, [[11, 17, -1], [20, 23, 1]])
        .map(layer => ({ ...layer, bottom: top + 3, material: CRYSTAL })),
      ...profile(27, wall, top, [[wall - 49, wall - 43, 1], [wall - 15, wall - 10, -1]])
        .map((layer, i) => ({ ...layer, bottom: top + 13 + i % 3 })),
      ...profile(0, wall, lower, [[31, 39, 1], [wall - 28, wall - 21, -1]]),
      ...profile(wall, wall + span, top + 8, [[wall + 5, wall + 8, -1]]),
      ...profile(wall, wall + span, top - 13, [[wall + 3, wall + 6, 2], [wall + 11, wall + 14, -2]])
        .map(layer => ({ ...layer, bottom: top + 10, material: CRYSTAL })),
      ...profile(wall + span, width, lower + 9, [[wall + 24, wall + 32, 1], [width - 51, width - 44, -1]]),
    ],
    tools: { dig: 1, tunnel: 1 },
    initialSkill: 'dig',
    releaseTicks: [1, 120, 209, 298, 387, 476],
    goal: 6, seconds: 31,
  };
}

export const UNDER_VEIN = underVein(320, 156, 142, 84, 1756);
export const UNDER_VEIN_PORTRAIT = underVein(216, 192, 106, 104, 1768);
