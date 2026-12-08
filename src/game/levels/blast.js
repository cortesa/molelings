import { EXIT, GAP, PLATFORMS, profile } from '../terrain.js';
import { RAVINE } from './classic.js';
import { crackedRock, CRACKED_ROCK_WIDTH } from './formations.js';

export const FISSURE = {
  id: 'grieta',
  world: 'cave',
  entrance: { x: 118, y: 106, dir: 1 },
  exit: { x: 267, y: 115 },
  platforms: [
    ...profile(0, 172, 106, [[16, 23, 1], [70, 80, -1], [92, 102, 1], [132, 143, -1], [149, 156, 1]]),
    ...crackedRock(172, 106),
    ...profile(172 + CRACKED_ROCK_WIDTH, 320, 115, [[206, 214, 1], [221, 229, -1], [243, 252, 1], [287, 301, -1]]),
  ],
  tools: { build: 0, block: 0, blast: 1, dig: 0 },
  releaseTicks: [1, 150, 195, 240, 285, 330, 375, 420],
  goal: 7,
  seconds: 26,
  seed: 306,
};

export const DEEP_PASS = {
  id: 'al-otro-lado',
  world: 'cave',
  entrance: RAVINE.entrance,
  exit: { x: 287, y: 112 },
  crossing: RAVINE.crossing,
  platforms: [
    ...PLATFORMS.filter(segment => segment.end <= GAP[0]),
    ...profile(GAP[1], 220, EXIT.y, [[164, 173, 1], [180, 191, -1], [203, 210, 1]]),
    ...crackedRock(220, EXIT.y),
    ...profile(220 + CRACKED_ROCK_WIDTH, 320, 112, [[240, 247, -1], [261, 267, 1], [300, 311, -1]]),
  ],
  tools: { build: 1, block: 0, blast: 1, dig: 0 },
  releaseTicks: [1, 200, 245, 290, 335, 380, 425, 470],
  goal: 6,
  seconds: 34,
  seed: 417,
};
