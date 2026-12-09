import { FLOODED_PORTRAITS } from './levels/flooded.js';
import { chooseLayout, TURN, RAVINE, FISSURE, DEEP_PASS, SOFT_LANDING, THROUGH_ROCK, SHAFT_TURN, SHAFT_BRIDGE } from './levels.js';
import { crackedRock, CRACKED_ROCK_WIDTH, suspended } from './levels/formations.js';
import { profile } from './terrain.js';
import { TWO_PATHS_PORTRAIT } from './levels/mine.js';
import { AGAINST_FLOW_PORTRAIT, HANGING_WELL_PORTRAIT, LAST_GALLERY_PORTRAIT } from './levels/caveFinal.js';
import { REVERSE_BRIDGE_PORTRAIT, FUSE_AND_SHAFT_PORTRAIT, QUARTZ_HEART_PORTRAIT } from './levels/crystalFinal.js';
import { OPEN_AIR_PORTRAIT, HOLLOW_NEEDLE_PORTRAIT, SEALED_VAULT_PORTRAIT } from './levels/crystalRuns.js';
import { FIRST_VEIN_PORTRAIT, UNDER_VEIN_PORTRAIT } from './levels/crystal.js';
import { CHIMNEY_PORTRAIT } from './levels/chimney.js';

export const PORTRAIT_MEDIA = '(orientation: portrait) and (max-width: 520px)';
const WIDTH = 216;
const HEIGHT = 192;
const narrow = (level, changes) => ({ ...level, width: WIDTH, height: HEIGHT, ...changes });

const shelves = (start, end, y, seed) => {
  const relief = [];
  for (let x = start + 8, i = 0; x + 7 < end; i++, x += 13 + (i % 3)) {
    const n = Math.min(4 + (i + seed) % 4, end - x - 5);
    relief.push([x, x + n, (i + seed) % 2 ? 1 : -1]);
  }
  return profile(start, end, y, relief);
};
const levels = {
  ...Object.fromEntries(FLOODED_PORTRAITS.map(level => [level.id, level])),
  [HANGING_WELL_PORTRAIT.id]: HANGING_WELL_PORTRAIT,
  [AGAINST_FLOW_PORTRAIT.id]: AGAINST_FLOW_PORTRAIT,
  [LAST_GALLERY_PORTRAIT.id]: LAST_GALLERY_PORTRAIT,
  [FIRST_VEIN_PORTRAIT.id]: FIRST_VEIN_PORTRAIT,
  [UNDER_VEIN_PORTRAIT.id]: UNDER_VEIN_PORTRAIT,
  [OPEN_AIR_PORTRAIT.id]: OPEN_AIR_PORTRAIT,
  [HOLLOW_NEEDLE_PORTRAIT.id]: HOLLOW_NEEDLE_PORTRAIT,
  [SEALED_VAULT_PORTRAIT.id]: SEALED_VAULT_PORTRAIT,
  [REVERSE_BRIDGE_PORTRAIT.id]: REVERSE_BRIDGE_PORTRAIT,
  [FUSE_AND_SHAFT_PORTRAIT.id]: FUSE_AND_SHAFT_PORTRAIT,
  [QUARTZ_HEART_PORTRAIT.id]: QUARTZ_HEART_PORTRAIT,
  [TWO_PATHS_PORTRAIT.id]: TWO_PATHS_PORTRAIT,
  [CHIMNEY_PORTRAIT.id]: CHIMNEY_PORTRAIT,
  [TURN.id]: narrow(TURN, {
    entrance: { x: 78, y: 112, dir: 1 }, exit: { x: 30, y: 140 },
    platforms: [...profile(0, 50, 140, [[14, 23, 1], [38, 44, -1]]),
      ...shelves(50, 153, 112, 1), ...shelves(153, WIDTH, 168, 4)],
    copyKey: 'turn-portrait',
    seed: 782,
  }),
  [RAVINE.id]: narrow(RAVINE, {
    entrance: { x: 31, y: 142, dir: 1 },
    crossing: { gap: [86, 109], rise: 13, groundY: 142 },
    platforms: [
      ...profile(0, 86, 142, [[14, 23, 1], [41, 47, -1], [59, 67, 1], [73, 78, -1]]),
      ...shelves(109, 165, 129, 2), ...profile(165, WIDTH, 144, [[176, 181, 1], [201, 210, -1]]),
    ],
    // A one-way safe drop leads to the portal after the uphill crossing.
    exit: { x: 188, y: 144 },
    seed: 788,
  }),
  [FISSURE.id]: narrow(FISSURE, {
    entrance: { x: 45, y: 125, dir: 1 }, exit: { x: 178, y: 146 },
    platforms: [
      ...profile(0, 100, 125, [[18, 26, 1], [57, 64, -1], [80, 84, 1]]),
      ...crackedRock(100, 125), ...shelves(100 + CRACKED_ROCK_WIDTH, 150, 135, 1), ...profile(150, WIDTH, 146, [[159, 167, 1], [190, 197, -1]]),
    ],
    seed: 795,
  }),
  [DEEP_PASS.id]: narrow(DEEP_PASS, {
    entrance: { x: 24, y: 134, dir: 1 }, exit: { x: 191, y: 150 },
    crossing: { gap: [65, 89], rise: 13, groundY: 134 },
    platforms: [...profile(0, 65, 134, [[10, 18, 1], [38, 46, -1], [50, 54, 1]]),
      ...shelves(89, 134, 121, 2), ...crackedRock(134, 121),
      ...profile(134 + CRACKED_ROCK_WIDTH, 164, 130, []), ...profile(164, WIDTH, 150, [[173, 180, 1], [200, 206, -1]])],
    seed: 803,
  }),
  [SOFT_LANDING.id]: narrow(SOFT_LANDING, {
    entrance: { x: 57, y: 59, dir: 1 }, exit: { x: 183, y: 149 },
    platforms: [
      ...profile(0, 116, 59, [[14, 23, 1], [34, 41, -1], [65, 73, 1], [84, 95, -1], [104, 109, 1]]),
      ...profile(116, WIDTH, 149, [[127, 132, 1], [147, 156, -1], [166, 173, 1], [200, 206, -1]]),
    ],
    seed: 861,
  }),
  [THROUGH_ROCK.id]: narrow(THROUGH_ROCK, {
    entrance: { x: 55, y: 95, dir: 1 }, exit: { x: 184, y: 126 },
    platforms: [
      ...suspended(profile(30, 104, 95, [[35, 44, -1], [65, 72, 1], [84, 92, -1]]), 109, 53),
      ...profile(0, 104, 124, [[14, 23, 1], [37, 45, -1], [88, 95, 1]]),
      ...profile(104, 135, 57, [[112, 119, -1], [124, 130, 1]]),
      ...profile(135, 153, 99, [[138, 146, 1]]),
      ...profile(153, WIDTH, 126, [[160, 167, 1], [171, 177, -1], [192, 202, 1]]),
    ],
    seed: 880,
  }),
};
const portraitTurn = narrow(SHAFT_TURN, {
  entrance: { x: 71, y: 74, dir: 1 }, exit: { x: 42, y: 127 },
  platforms: [
    ...suspended(profile(39, 55, 70, [[45, 50, 1]]), 87, 16),
    ...suspended(profile(55, 194, 74, [[59, 66, -1], [84, 91, 1], [104, 112, -1],
      [123, 130, 1], [146, 156, -1], [176, 184, 1]]), 87, 16),
    ...shelves(0, 27, 173, 2), ...profile(27, 61, 127, [[34, 39, 1], [49, 56, -1]]),
    ...shelves(61, 177, 103, 2), ...shelves(177, WIDTH, 174, 4),
  ],
  seed: 816,
});
const portraitBridge = narrow(SHAFT_BRIDGE, {
  entrance: { x: 61, y: 72, dir: 1 }, exit: { x: 190, y: 110 },
  platforms: [
    ...suspended(profile(34, 49, 68, [[38, 44, 1]]), 85, 38),
    ...suspended(profile(49, 117, 72, [[51, 56, -1], [75, 82, 1], [94, 103, -1]]), 85, 38),
    ...shelves(0, 24, 164, 3), ...profile(24, 110, 101, [[38, 45, 1], [70, 76, -1], [86, 94, 1]]),
    ...shelves(134, 166, 88, 3), ...profile(166, WIDTH, 110, [[179, 185, 1], [200, 207, -1]]),
  ],
  crossing: { gap: [110, 134], rise: 13, groundY: 101 },
  seed: 840,
});

/** A phone gets re-authored maps, not a rescaled desktop simulation. */
export function layoutForScreen(level, portrait, random) {
  const chosen = chooseLayout(level, random);
  if (!portrait) return chosen;
  if (chosen === SHAFT_TURN) return portraitTurn;
  if (chosen === SHAFT_BRIDGE) return portraitBridge;
  return levels[chosen.id] ?? chosen;
}
