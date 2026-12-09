import { withPortalAlcove } from './portalAlcove.js';
import { CRYSTAL } from '../materials.js';
import { profile } from '../terrain.js';
import { crackedRock, CRACKED_ROCK_WIDTH, suspended } from './formations.js';

const world = 'crystal';
const vein = (segments, bottom) => segments.map(p => ({ ...p, bottom, material: CRYSTAL }));

function openAir(width, height, wall, floor, seed) {
  const edge = width - 95;
  const summit = floor - 50;
  const exitFloor = floor - 19;
  return {
    id: 'sin-red', world, width, height, seed,
    // Nothing sits directly under the hatch except the distant floor.
    entrance: { x: 28, y: floor - 68, dir: 1 },
    exit: { x: width - 34, y: exitFloor },
    platforms: [
      ...profile(0, wall, floor, [[12, 21, -1], [41, 47, 1], [wall - 12, wall - 6, -1]]),
      ...vein(profile(wall, wall + 26, summit, [[wall + 7, wall + 13, -1], [wall + 19, wall + 24, 1]]), floor + 7),
      ...profile(wall + 26, edge, summit, [[wall + 33, wall + 38, 1], [edge - 12, edge - 5, -1]]),
      ...profile(edge, edge + 27, floor - 33, [[edge + 5, edge + 12, -1], [edge + 19, edge + 23, 1]]),
      ...profile(edge + 27, width, exitFloor, [[edge + 36, edge + 44, 1], [width - 22, width - 15, -1]]),
    ],
    tools: { umbrella: 6, climb: 6 },
    initialSkill: 'umbrella',
    releaseTicks: [1, 108, 201, 294, 387, 480], goal: 6, seconds: width > 216 ? 33 : 29,
  };
}

function needle(width, height, edge, top, start, gate, seed) {
  const lower = top + 42;
  const exitFloor = lower + 8;
  const shelfEnd = width - 14;
  return {
    id: 'la-aguja-hueca', world, width, height, seed,
    entrance: { x: start, y: top, dir: 1 },
    exit: { x: 26, y: exitFloor },
    platforms: [
      ...suspended(profile(start - 20, shelfEnd, top, [[start + 13, start + 20, -1],
        [start + 51, start + 60, 1], [edge + 6, edge + 13, -1]]), top + 17, seed),
      ...suspended(profile(start + 27, start + 58, top + 25,
        [[start + 31, start + 35, -1], [start + 50, start + 54, 1]]), top + 35, seed + 1),
      ...vein(profile(gate - 15, gate, top - 8, [[gate - 10, gate - 5, 1]]), top + 23),
      ...profile(0, gate - 15, exitFloor, [[13, 19, -1], [gate - 23, gate - 19, 1]]),
      ...profile(gate - 15, gate, lower - 11, [[gate - 11, gate - 8, 1], [gate - 5, gate - 2, -1]]),
      ...profile(gate, edge, lower, [[gate + 12, gate + 19, -1], [start + 57, start + 63, 1], [edge - 14, edge - 8, -1]]),
      ...profile(edge, width, lower + 43, [[edge + 11, edge + 15, 1], [width - 10, width - 5, -1]]),
    ],
    tools: { dig: 1, block: 1, tunnel: 1 },
    initialSkill: 'dig',
    releaseTicks: [1, 139, 208, 277, 346, 415], goal: 5, seconds: width > 216 ? 19 : 17,
  };
}

function vault(width, height, edge, top, plug, gap, seed) {
  const floor = top + 42;
  const far = gap + 20;
  const high = floor - 10;
  const seal = width - 47;
  const arrival = high + 10;
  return withPortalAlcove({
    id: 'la-camara-sellada', world, width, height, seed,
    entrance: { x: edge - 56, y: top, dir: 1 },
    exit: { x: width - 25, y: arrival },
    crossing: { gap: [gap, far], rise: 10, groundY: floor },
    platforms: [
      ...profile(0, edge, top, [[7, 15, -1], [edge - 43, edge - 37, -1], [edge - 24, edge - 16, -1]]),
      ...profile(edge, plug, floor, [[edge + 6, edge + 12, 1]]),
      ...profile(plug, plug + 14, floor - 15, [[plug + 4, plug + 9, -1], [plug + 11, plug + 13, 1]]),
      ...vein(profile(plug, plug + 14, floor - 48, [[plug + 4, plug + 7, 2], [plug + 10, plug + 13, -2]]), floor - 26),
      ...profile(plug + 14, gap, floor, [[plug + 19, plug + 23, -1], [gap - 15, gap - 10, 1]]),
      // Join either a late or early bridge within one step so moles turning
      // back from the seal stay on its upper surface, not underneath it.
      ...profile(far, seal, high, [[far, far + 8, -1], [seal - 7, seal - 4, 1]]),
      ...crackedRock(seal, high),
      ...profile(seal + CRACKED_ROCK_WIDTH, width - 8, arrival, [[seal + 11, seal + 16, -1], [width - 17, width - 12, 1]]),
      ...vein(profile(seal, width, high - 38, [[seal + 9, seal + 14, -2], [width - 13, width - 6, 1]]), high - 12),
      ...vein(profile(width - 8, width, high - 14, [[width - 5, width - 2, -1]]), height),
    ],
    tools: { mine: 1, tunnel: 1, build: 1, blast: 1 },
    initialSkill: 'mine',
    releaseTicks: [1, 224, 311, 398, 485, 572, 659], goal: 6, seconds: width > 216 ? 22 : 18,
  });
}

export const OPEN_AIR = openAir(320, 156, 100, 115, 1773);
export const OPEN_AIR_PORTRAIT = openAir(216, 192, 62, 142, 1779);
export const HOLLOW_NEEDLE = needle(320, 156, 244, 55, 96, 93, 1790);
export const HOLLOW_NEEDLE_PORTRAIT = needle(216, 192, 163, 68, 61, 58, 1794);
export const SEALED_VAULT = vault(320, 156, 111, 95, 155, 227, 1812);
export const SEALED_VAULT_PORTRAIT = vault(216, 192, 70, 111, 86, 128, 1818);
