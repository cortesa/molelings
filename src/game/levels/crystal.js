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
