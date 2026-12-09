import { BASALT } from '../materials.js';
import { profile } from '../terrain.js';
import { UNDER_VEIN, UNDER_VEIN_PORTRAIT } from './crystal.js';
import { FUSE_AND_SHAFT, FUSE_AND_SHAFT_PORTRAIT, REVERSE_BRIDGE, REVERSE_BRIDGE_PORTRAIT } from './crystalFinal.js';

const world = 'flooded';
const release = [1, 150, 231, 312, 393, 474];
const reservoir = (left, right, surface) => ({ left, right, surface, reservoir: true });
const tidal = (left, right, surface, to, startTick, ticksPerPixel) =>
  ({ ...reservoir(left, right, surface), rise: { to, startTick, ticksPerPixel } });
const bed = (left, right, y) => profile(left, right, y,
  [[left + 2, left + 6, -2], [right - 6, right - 3, 1]]);
const trimGround = (land, left, right) => land.flatMap(layer => {
  if (layer.bottom !== undefined || layer.start >= right || layer.end <= left) return [layer];
  return [{ ...layer, end: Math.min(layer.end, left) }, { ...layer, start: Math.max(layer.start, right) }]
    .filter(part => part.start < part.end);
});
const rock = land => land.map(layer => ({ ...layer, material: BASALT }));
const shelf = (from, to, y) => profile(from, to, y, [
  [from + 5, from + 10, -1], [to - 15, to - 8, 1],
]);
const replace = (map, changes) => ({
  ...map, world, seed: map.seed + 730,
  platforms: basaltLayers(map.platforms),
  ...changes,
});

function basinAt(start, y, contour) {
  let right = start;
  const basin = contour.map(([span, depth]) => {
    const layer = { start: right, end: right + span, y: y + depth };
    right = layer.end;
    return layer;
  });
  const volume = contour.reduce((sum, [span, depth]) => sum + span * depth, 0);
  return { basin, water: { left: start, right, surface: y, contained: true, volume } };
}

function mossyFord(width, height, bank, y, seed) {
  // Irregular one-pixel terraces make a real hollow that can be walked both ways.
  const contour = [[3, 1], [4, 2], [3, 3], [4, 4], [4, 5], [7, 6],
    [5, 7], [6, 6], [3, 5], [5, 4], [4, 3], [3, 2], [4, 1]];
  const start = bank - 17;
  const { basin, water } = basinAt(start, y, contour);
  return {
    id: 'vado', world, seed, width, height,
    entrance: { x: start - 38, y, dir: 1 }, exit: { x: width - 29, y },
    platforms: [...shelf(0, start, y), ...basin, ...shelf(water.right, width, y)],
    water: [{ ...water, volume: water.volume - 30, feed: { amount: 30, ticksPerPixel: 6 } }],
    tools: { build: 1 }, releaseTicks: release, goal: 6, seconds: 34,
  };
}

function swimmingPool(width, height, bank, y, seed) {
  const start = bank - 13;
  const entry = [3, 1, 2, 1, 3, 1, 2, 2, 1, 2];
  const exit = [2, 2, 1, 3, 1, 2, 2, 1, 2, 2];
  const contour = [
    ...entry.map((span, i) => [span, i + 1]),
    [2, 12], [3, 14], [6, 17], [9, 18], [4, 17], [3, 14], [2, 12],
    ...exit.map((span, i) => [span, i + 1]).reverse(),
  ];
  const { basin, water } = basinAt(start, y, contour);
  return {
    id: 'a-nado', world, seed, width, height,
    entrance: { x: start - 42, y, dir: 1 }, exit: { x: width - 29, y },
    platforms: [...shelf(0, start, y), ...basin, ...shelf(water.right, width, y)],
    water: [water], tools: { swim: 6 }, releaseTicks: release, goal: 6, seconds: 36,
  };
}

function umbrellaCrossing(width, height, bank, y, seed) {
  const lip = bank + 20;
  const arrival = y - 10;
  const pool = y + 20;
  const entrance = { x: bank - 37, y: y - 57, dir: 1 };
  return {
    id: 'lluvia-bajo-tierra', world, seed, width, height, entrance,
    exit: { x: width - 29, y: arrival },
    crossing: { gap: [bank, lip], rise: 10, groundY: y },
    platforms: [
      ...profile(0, bank, y, [[15, 22, 1], [bank - 26, bank - 19, -1]]),
      ...profile(bank, lip, pool, [[bank + 4, bank + 9, -1], [bank + 13, bank + 16, -1]]),
      ...shelf(lip, width, arrival),
    ],
    water: [reservoir(bank, lip, pool - 12)],
    tools: { umbrella: 6, build: 1 },
    releaseTicks: [1, 200, 290, 380, 470, 560],
    goal: 6, seconds: 34,
  };
}

function basaltGate(width, height, wall, y, seed) {
  const far = wall + 15;
  const left = wall - 39;
  const { basin, water } = basinAt(left, y,
    [[3, 1], [4, 2], [5, 3], [9, 4], [7, 5], [6, 4], [5, 3]]);
  return {
    id: 'dientes-de-basalto', world, width, height, seed,
    entrance: { x: wall - 66, y, dir: 1 },
    exit: { x: width - 29, y },
    platforms: [...shelf(0, left, y), ...basin, ...rock(shelf(wall, far, y - 21)), ...shelf(far, width, y)],
    water: [water],
    tools: { climb: 6 }, releaseTicks: release, goal: 6, seconds: 34,
  };
}

function underBasalt(map) {
  const low = map.exit.y;
  const wall = map.platforms.find(p => p.material && p.start > map.entrance.x).start;
  const { basin, water } = basinAt(29, low - 9,
    [[3, 6], [5, 14], [9, 22], [6, 20], [5, 10], [3, 4]]);
  const x = water.left + 15;
  const roof = map.platforms.find(p => p.start <= x && x < p.end && p.bottom != null);
  const fill = tidal(28, wall + 14, low + 9, low - 11, 650, 16);
  return replace(map, {
    id: 'galeria-de-las-gotas', seconds: 34,
    platforms: [...trimGround(basaltLayers(map.platforms), 26, water.right),
      ...rock(profile(26, 29, low - 13, [[26, 28, -1]])),
      ...basin].map(p => p.bottom == null && p.start <= water.right + 4 && p.end >= 26
        ? { ...p, continuous: true } : p),
    water: [{ ...fill, rise: { ...fill.rise, trickle: { pixels: 2, ticksPerPixel: 220 } },
      waterfall: { x, top: roof.bottom, width: 3 } }],
  });
}

function basaltLayers(platforms) {
  return platforms.map(p => p.material ? { ...p, material: BASALT } : p);
}

function turnaround(map) {
  const [left, right] = map.crossing.gap;
  const cliff = map.platforms.find(p => p.y === map.entrance.y + 42).start;
  return replace(map, {
    id: 'a-contramarea', seconds: 28,
    platforms: [...trimGround(basaltLayers(map.platforms), map.width - 9, map.width),
      ...bed(left, right, map.entrance.y + 38),
      ...rock(profile(map.width - 9, map.width, map.entrance.y + 16, [[map.width - 6, map.width - 3, -2]])),
      ...profile(right + 15, right + 24, map.entrance.y - 12, [[right + 18, right + 21, -1]])
        .map(layer => ({ ...layer, bottom: map.entrance.y + 2 }))],
    tools: { ...map.tools, tunnel: 1 },
    water: [tidal(left, right, map.entrance.y + 32, map.entrance.y + 1, 290, 17),
      reservoir(cliff, map.width - 9, map.entrance.y + 20)],
  });
}

function submergedLock(map) {
  const [left, right] = map.crossing.gap;
  const plug = map.platforms.find(p => p.fractured).start;
  const y = map.entrance.y, nozzle = Math.max(5, map.entrance.x - 17);
  const rim = trimGround(basaltLayers(map.platforms), map.width - 9, map.width);
  return replace(map, {
    id: 'la-esclusa', seconds: 30,
    liquidInlets: [{ x: nozzle, y: y - 32, width: 1, interval: 4 }],
    liquidOutlets: [{ x: right, y: map.height - 1, width: plug + 8 - right }],
    platforms: [...trimGround(rim, Math.max(0, nozzle - 3), left),
      ...profile(nozzle - 3, left, y, [[nozzle - 3, nozzle + 4, -1]])
        .map(layer => ({ ...layer, continuous: true })),
      ...bed(left, right, map.entrance.y + 41),
      ...rock(profile(map.width - 9, map.width, map.exit.y - 12, [[map.width - 6, map.width - 3, -2]]))],
    water: [reservoir(left, right, y + 34),
      tidal(plug + 13, map.width - 9, map.exit.y - 1, map.exit.y - 9, 940, 24)],
  });
}

function twinRoutes(width, height, bank, y, seed) {
  const far = bank + 20, floor = y + 24, arrival = y - 10;
  return {
    id: 'el-pulso-del-agua', world, width, height, seed,
    entrance: { x: bank - 63, y, dir: 1 },
    exit: { x: width - 29, y: arrival },
    crossing: { gap: [bank, far], rise: 10, groundY: y },
    platforms: [
      ...profile(0, bank, y, [[18, 24, 1], [bank - 32, bank - 24, -1]]),
      ...profile(bank, far, floor, [[bank + 4, bank + 9, -1], [bank + 12, bank + 17, -1]]),
      ...rock(profile(far, far + 10, arrival, [[far + 4, far + 7, -1]])),
      ...shelf(far + 10, width, arrival),
    ],
    water: [tidal(bank, far, floor - 2, y + 1, 650, 14)],
    tools: { build: 1, climb: 6 }, releaseTicks: [1, 155, 221, 287, 353, 419],
    goal: 6, seconds: 28,
  };
}

function lakeOutlet(width, height, y, portrait) {
  const lip = portrait ? 119 : 130, dam = lip + 8, lakeEdge = dam + 26;
  const approach = 22, lowerGallery = lip - 49;
  const shore = Array.from({ length: 14 }, (_, i) =>
    ({ start: lakeEdge + i, end: lakeEdge + i + 1, y: y + 1 - i }));
  return {
    id: 'abre-el-desague', world, width, height, seed: 2590, liquidSteps: 3,
    entrance: { x: approach + 3, y: y + 3, dir: 1 }, exit: { x: width - 29, y: y - 12 },
    platforms: [
      ...rock(profile(0, 20, y - 7, [[10, 15, 1]])),
      ...profile(20, lowerGallery, y + 26, [[24, 28, -1]]),
      // A long dry walk gives time to equip both skills without changing
      // how the first mole reacts when it reaches an uncut wall.
      ...profile(approach, lowerGallery, y + 1, [
        [approach, approach + 15, 2], [approach + 15, lowerGallery - 8, 1],
      ]).map(layer => ({ ...layer, bottom: y + 7 })),
      ...profile(lowerGallery, lip, y, [[lowerGallery, lowerGallery + 8, 1]]),
      { start: lip, end: dam, y: y - 21, fractured: true },
      ...profile(dam, lakeEdge, y + 2, [[dam + 7, dam + 15, 1]]),
      ...shore, ...shelf(lakeEdge + 14, width, y - 12),
    ],
    water: [reservoir(dam, lakeEdge + 14, y - 12)],
    tools: { swim: 1, tunnel: 1 }, initialSkill: 'swim',
    releaseTicks: [1, 365, 449, 533, 617, 701], goal: 6, seconds: 37,
  };
}

function levels(width, height, y, portrait) {
  const bank = portrait ? 95 : 137;
  return [
    mossyFord(width, height, bank, y, 2501),
    swimmingPool(width, height, bank + 8, y - 7, 2507),
    basaltGate(width, height, bank - 4, y - 6, 2512),
    underBasalt(portrait ? UNDER_VEIN_PORTRAIT : UNDER_VEIN),
    umbrellaCrossing(width, height, bank + 1, y + 3, 2528),
    turnaround(portrait ? REVERSE_BRIDGE_PORTRAIT : REVERSE_BRIDGE),
    submergedLock(portrait ? FUSE_AND_SHAFT_PORTRAIT : FUSE_AND_SHAFT),
    twinRoutes(width, height, bank + 10, y + 1, 2539),
    lakeOutlet(width, height, y, portrait),
  ];
}

const pixelLakes = defs => defs.map(definition => ({ ...definition, pixelWater: true }));
export const FLOODED_LEVELS = pixelLakes(levels(320, 156, 100, false));
export const FLOODED_PORTRAITS = pixelLakes(levels(216, 192, 132, true));
