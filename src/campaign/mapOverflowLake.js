import { paintWaterRuns } from '../game/art/flooded.js';

// One level surface, extending all the way to the cut edge of the floating island.
export const MAP_LAKE = { left: 11, right: 35, surface: 34 };
const { left, right, surface } = MAP_LAKE;
export const MAP_WATERFALL_LIP = { x: left - 1, y: surface };
const bottom = x => surface + Math.min(5, 3 + Math.floor((x - left) / 4), right - x);
const columns = Array.from({ length: right }, (_, x) =>
  x < left ? [] : [[surface, bottom(x), true]]);

export function mapLakeCutsRock(x, y) {
  return x < left || (x < right && y >= surface - 2 && y < bottom(x));
}

export function paintMapLakeBed(rect) {
  for (let x = left; x < right; x++) rect('#1a4858', x, surface, 1, bottom(x) - surface);
}

export function paintMapLake(rect, tick) {
  paintWaterRuns(rect, columns, tick);
}
