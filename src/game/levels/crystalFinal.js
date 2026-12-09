import { withPortalAlcove } from './portalAlcove.js';
import { CRYSTAL } from '../materials.js';
import { profile } from '../terrain.js';
import { crackedRock, CRACKED_ROCK_WIDTH, suspended } from './formations.js';

const world = 'crystal';
const quartz = (segments, bottom) => segments.map(p => ({ ...p, material: CRYSTAL, bottom }));

function reverseBridge(width, height, bank, edge, floor, seed) {
  const lip = bank - 20;
  const landing = floor - 9;
  return {
    id: 'puente-al-reves', world, width, height, seed,
    entrance: { x: bank + 36, y: floor, dir: 1 },
    exit: { x: 27, y: landing },
    crossing: { gap: [lip, bank], rise: 9, groundY: floor },
    platforms: [
      ...profile(0, lip, landing, [[12, 19, 1], [lip - 19, lip - 12, -1]]),
      ...quartz(profile(bank, bank + 15, floor, [[bank + 4, bank + 10, 1]]), floor + 12),
      ...profile(bank, edge, floor, [[bank + 4, bank + 10, 1], [bank + 20, bank + 26, -1],
        [edge - 15, edge - 8, 1]]),
      ...profile(edge, width, floor + 42, [[edge + 12, edge + 19, -1], [width - 13, width - 7, 1]]),
    ],
    tools: { block: 1, build: 1 },
    initialSkill: 'block',
    releaseTicks: [1, 120, 385, 470, 555, 640, 725], goal: 6, seconds: width > 216 ? 22 : 20,
  };
}

function fuseAndShaft(width, height, gap, floor, seed) {
  const far = gap + 20;
  const rise = floor - 10;
  const plug = far + 29;
  const shaftShelf = rise + 7;
  const exitFloor = rise + 45;
  return withPortalAlcove({
    id: 'el-relevo-de-la-mecha', world, width, height, seed,
    entrance: { x: gap - 62, y: floor, dir: 1 },
    exit: { x: width - 29, y: exitFloor },
    crossing: { gap: [gap, far], rise: 10, groundY: floor },
    platforms: [
      ...profile(0, gap, floor, [[12, 20, -1], [gap - 49, gap - 42, 1], [gap - 18, gap - 12, -1]]),
      ...quartz(profile(far, far + 15, rise, [[far, far + 5, -1], [far + 9, far + 14, 1]]), rise + 16),
      ...suspended(profile(far + 15, plug, rise, [[far + 18, far + 23, -1]]), rise + 16, seed),
      ...crackedRock(plug, rise).map(p => ({ ...p, bottom: rise + 16 })),
      ...suspended(profile(plug + CRACKED_ROCK_WIDTH, width - 16, shaftShelf,
        [[plug + 14, plug + 20, -1], [width - 46, width - 39, 1]]), rise + 23, seed + 7),
      ...quartz(profile(plug + 8, plug + 13, exitFloor - 9, [[plug + 10, plug + 12, 1]]), height),
      ...profile(plug + 13, width, exitFloor, [[plug + 24, plug + 31, 1], [width - 16, width - 9, -1]]),
    ],
    tools: { build: 1, blast: 1, dig: 1 },
    initialSkill: 'build',
    releaseTicks: [1, 219, 299, 379, 459, 539, 619], goal: 6, seconds: width > 216 ? 24 : 22,
  });
}

function quartzHeart(width, height, face, edge, top, seed) {
  const floor = top + 48;
  // Drop the left exit ledge four pixels to keep the route above it intact
  // while leaving room for the arch beneath the shelf.
  const exitFloor = floor + 13;
  const terrace = face + 20;
  const softStart = face + 53;
  const softEnd = face + 76;
  return withPortalAlcove({
    id: 'el-corazon-de-cuarzo', world, width, height, seed,
    entrance: { x: face - 32, y: floor - 15, dir: 1 },
    exit: { x: 24, y: exitFloor },
    platforms: [
      ...suspended(profile(0, face, floor - 15, [[12, 19, 1], [face - 19, face - 12, -1]]), floor - 9, seed),
      ...quartz(profile(face, terrace, top, [[face + 5, face + 10, -1], [face + 14, face + 19, 1]]), top + 24),
      ...profile(face, terrace, top + 24, [[face + 7, face + 12, 1]]),
      ...quartz(profile(terrace, softStart, top, [[terrace + 9, terrace + 16, -1], [softStart - 9, softStart - 4, 1]]), top + 16),
      ...suspended(profile(softStart, softEnd, top, [[softStart + 7, softStart + 13, -1]]), top + 16, seed + 1)
        .map(layer => ({ ...layer, fractured: true })),
      ...quartz(profile(softEnd, width - 13, top, [[softEnd + 5, softEnd + 13, 1], [width - 22, width - 17, -1]]), top + 16),
      ...suspended(profile(softStart - 3, softEnd + 14, top + 27, [[softStart + 8, softStart + 16, 1],
        [softEnd + 3, softEnd + 9, -1]]), top + 36, seed + 2),
      ...profile(0, face, exitFloor, [[12, 17, -1], [face - 15, face - 8, 1]]),
      ...profile(terrace, edge, floor, [[terrace + 13, terrace + 21, -1], [softEnd + 17, softEnd + 22, 1],
        [edge - 17, edge - 10, -1]]),
      ...profile(edge, width, floor + 41, [[edge + 8, edge + 13, 1], [width - 9, width - 4, -1]]),
    ],
    tools: { climb: 7, dig: 1, block: 1, tunnel: 1 },
    initialSkill: 'climb',
    releaseTicks: [1, 122, 207, 292, 377, 462, 547], goal: 6, seconds: width > 216 ? 25 : 23,
  });
}

export const REVERSE_BRIDGE = reverseBridge(320, 156, 110, 211, 105, 1841);
export const REVERSE_BRIDGE_PORTRAIT = reverseBridge(216, 192, 68, 153, 135, 1842);
export const FUSE_AND_SHAFT = fuseAndShaft(320, 156, 109, 91, 1851);
export const FUSE_AND_SHAFT_PORTRAIT = fuseAndShaft(216, 192, 79, 110, 1854);
export const QUARTZ_HEART = quartzHeart(320, 156, 98, 254, 53, 1859);
export const QUARTZ_HEART_PORTRAIT = quartzHeart(216, 192, 65, 179, 69, 1861);
