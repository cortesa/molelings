import { expect, it } from 'vitest';
import { ISLAND_HEIGHT, paintWorldIslandFeatures } from './islandArt.js';
import { MAP_ISLAND_TAIL, paintMapIslandAmbience, waterfallLanding } from './mapIslandAmbience.js';
import { MAP_LAKE } from './mapOverflowLake.js';

const record = (paint, ...args) => {
  const pixels = [];
  paint((...rect) => pixels.push(rect), ...args);
  return pixels;
};
it.each(['cave', 'crystal', 'flooded'])('gives %s its own changing map decoration', world => {
  const frames = [0, 7, 11, 17, 26, 61].map(tick =>
    JSON.stringify(record(paintMapIslandAmbience, world, tick)));
  expect(new Set(frames).size).toBeGreaterThan(1);
});
it('animates the water and fades an overflow beyond the island', () => {
  const flow = record(paintMapIslandAmbience, 'flooded', 0);
  expect(flow.some(([, , y]) => y >= ISLAND_HEIGHT)).toBe(true);
  expect(flow.every(([, , y, , h]) => y + h <= ISLAND_HEIGHT + MAP_ISLAND_TAIL)).toBe(true);
  expect(record(paintWorldIslandFeatures, 'flooded', true, 0)).not.toEqual(
    record(paintWorldIslandFeatures, 'flooded', true, 10));
});

it.each([1, 1.8])('anchors the splash to the actual progress bar at scale %s', scale => {
  const tile = {left:20, top:24, width:106 * scale, height:71 * scale};
  const bar = {left:20 + 10 * scale, top:24 + 73 * scale, bottom:24 + 83 * scale};
  const landing = waterfallLanding(tile, bar);
  expect(landing).toEqual({left:10, x:14, y:73, bottom:83});
  const flow = record(paintMapIslandAmbience, 'flooded', 0, landing);
  expect(flow).toContainEqual(['#c5f7ea', 13, 72, 3, 1]);
  expect(flow.some(([, x, y]) => y > landing.bottom && x < landing.left)).toBe(true);
});

it('starts the waterfall where the continuous lake surface reaches the island rim', () => {
  const flow = record(paintMapIslandAmbience, 'flooded', 0);
  const surfacePixels = new Set(flow.filter(([, , y, , h]) => y === MAP_LAKE.surface && h === 1)
    .flatMap(([, x, , width]) => Array.from({length:width}, (_, i) => x + i)));
  for (let x = MAP_LAKE.left - 1; x < MAP_LAKE.right; x++) {
    expect(surfacePixels.has(x)).toBe(true);
  }
});
