import { EXIT, GAP, GROUND_Y, PLATFORMS, profile } from '../terrain.js';

const TURN_Y = 106;
const DROP_X = 229;

export const TURN = {
  id: 'media-vuelta',
  world: 'cave',
  entrance: { x: 118, y: TURN_Y, dir: 1 },
  exit: { x: 46, y: TURN_Y },
  platforms: [
    ...profile(0, DROP_X, TURN_Y, [
      [15, 23, 1], [29, 34, -1], [58, 65, 1], [71, 79, -1], [87, 94, 1],
      [103, 111, -1], [126, 136, 1], [144, 152, -1], [159, 173, 1],
      [180, 190, -1], [199, 205, 1], [212, 218, -1],
    ]),
    ...profile(DROP_X, 320, 147, [[239, 248, 1], [255, 264, -1], [277, 287, 1], [299, 309, -1]]),
  ],
  tools: { build: 0, block: 1, blast: 0, dig: 0 },
  releaseTicks: [1, 31, 61, 91, 121, 151, 181, 211],
  goal: 7,
  seconds: 13,
  seed: 94,
};

export const RAVINE = {
  id: 'barranco',
  world: 'cave',
  entrance: { x: 27, y: GROUND_Y, dir: 1 },
  exit: EXIT,
  platforms: PLATFORMS,
  crossing: { gap: GAP, rise: GROUND_Y - EXIT.y },
  tools: { build: 1, block: 0, blast: 0, dig: 0 },
  releaseTicks: [1, 15, 99, 164, 229, 294, 359, 424],
  goal: 6,
  seconds: 45,
  seed: 752,
};
