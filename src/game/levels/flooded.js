import { BASALT } from '../materials.js';
import { profile } from '../terrain.js';
import { UNDER_VEIN, UNDER_VEIN_PORTRAIT } from './crystal.js';
import { FUSE_AND_SHAFT, FUSE_AND_SHAFT_PORTRAIT, REVERSE_BRIDGE, REVERSE_BRIDGE_PORTRAIT } from './crystalFinal.js';

const world = 'flooded';
const release = [1, 150, 231, 312, 393, 474];
const tidal = (left, right, surface, to, startTick, ticksPerPixel) =>
  ({ left, right, surface, rise: { to, startTick, ticksPerPixel } });
const rock = land => land.map(layer => ({ ...layer, material: BASALT }));
const shelf = (from, to, y) => profile(from, to, y, [
  [from + 5, from + 10, -1], [to - 15, to - 8, 1],
]);
const replace = (map, changes) => ({
  ...map, world, seed: map.seed + 730,
  platforms: basaltLayers(map.platforms),
  ...changes,
});

function mossyFord(width, height, bank, y, seed) {
  // Irregular one-pixel terraces make a real hollow that can be walked both ways.
  const contour = [[3, 1], [4, 2], [3, 3], [4, 4], [4, 5], [7, 6],
    [5, 7], [6, 6], [3, 5], [5, 4], [4, 3], [3, 2], [4, 1]];
  const start = bank - 17;
  let left = start;
  const basin = contour.map(([span, depth]) => {
    const layer = { start: left, end: left + span, y: y + depth };
    left = layer.end;
    return layer;
  });
  const right = left;
  return {
    id: 'vado', world, seed, width, height,
    entrance: { x: start - 38, y, dir: 1 }, exit: { x: width - 29, y },
    platforms: [...shelf(0, start, y), ...basin, ...shelf(right, width, y)],
    water: [{ left: start, right, surface: y, contained: true, volume: 196,
      feed: { amount: 30, ticksPerPixel: 6 } }],
    tools: { build: 1 }, releaseTicks: release, goal: 6, seconds: 34,
  };
}

function crossing(width, height, bank, y, seed, variant) {
  const lip = bank + 20;
  const umbrella = variant === 'lluvia-bajo-tierra';
  const swim = variant === 'a-nado';
  const arrival = swim ? y : y - 10;
  const pool = y + 20;
  const x = bank - (umbrella ? 37 : 47);
  const entrance = { x, y: y - (umbrella ? 57 : 0), dir: 1 };
  return {
    id: variant, world, seed, width, height, entrance,
    exit: { x: width - 29, y: arrival },
    crossing: { gap: [bank, lip], rise: 10, groundY: y },
    platforms: [
      ...profile(0, bank, y, [[15, 22, 1], [bank - 26, bank - 19, -1]]),
      ...profile(bank, lip, pool, [[bank + 4, bank + 9, -1], [bank + 13, bank + 16, -1]]),
      ...shelf(lip, width, arrival),
    ],
    water: [{ left: bank, right: lip, surface: pool - (swim ? 20 : 12) }],
    tools: swim ? { swim: 6 } : { ...(umbrella && { umbrella: 6 }), build: 1 },
    releaseTicks: umbrella ? [1, 200, 290, 380, 470, 560] : release,
    goal: 6, seconds: 34,
  };
}

function basaltGate(width, height, wall, y, seed) {
  const far = wall + 15;
  return {
    id: 'dientes-de-basalto', world, width, height, seed,
    entrance: { x: wall - 66, y, dir: 1 },
    exit: { x: width - 29, y },
    platforms: [...shelf(0, wall, y), ...rock(shelf(wall, far, y - 21)), ...shelf(far, width, y)],
    water: [{ left: 18, right: wall, surface: y - 2 }],
    tools: { climb: 6 }, releaseTicks: release, goal: 6, seconds: 34,
  };
}

function underBasalt(map) {
  const low = map.exit.y;
  const wall = map.platforms.find(p => p.material && p.start > map.entrance.x).start;
  return replace(map, {
    id: 'galeria-de-las-gotas', seconds: 34,
    water: [tidal(28, wall + 14, low + 9, low - 9, 650, 16)],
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
    platforms: [...basaltLayers(map.platforms),
      ...profile(right + 15, right + 24, map.entrance.y - 12, [[right + 18, right + 21, -1]])
        .map(layer => ({ ...layer, bottom: map.entrance.y + 2 }))],
    tools: { ...map.tools, tunnel: 1 },
    water: [tidal(left, right, map.entrance.y + 32, map.entrance.y + 1, 290, 17),
      { left: cliff, right: map.width, surface: map.entrance.y + 20 }],
  });
}

function submergedLock(map) {
  const [left, right] = map.crossing.gap;
  const x = map.platforms.find(p => p.fractured).start;
  return replace(map, {
    id: 'la-esclusa', seconds: 30,
    water: [tidal(left, right, map.entrance.y + 34, map.entrance.y - 2, 195, 13),
      tidal(x + 15, map.width, map.exit.y + 8, map.exit.y - 9, 835, 16)],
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

function levels(width, height, y, portrait) {
  const bank = portrait ? 95 : 137;
  return [
    mossyFord(width, height, bank, y, 2501),
    crossing(width, height, bank + 15, y - 7, 2507, 'a-nado'),
    basaltGate(width, height, bank - 4, y - 6, 2512),
    underBasalt(portrait ? UNDER_VEIN_PORTRAIT : UNDER_VEIN),
    crossing(width, height, bank + 1, y + 3, 2528, 'lluvia-bajo-tierra'),
    turnaround(portrait ? REVERSE_BRIDGE_PORTRAIT : REVERSE_BRIDGE),
    submergedLock(portrait ? FUSE_AND_SHAFT_PORTRAIT : FUSE_AND_SHAFT),
    twinRoutes(width, height, bank + 10, y + 1, 2539),
  ];
}

export const FLOODED_LEVELS = levels(320, 156, 100, false);
export const FLOODED_PORTRAITS = levels(216, 192, 132, true);
