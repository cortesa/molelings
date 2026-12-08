import { expect, it } from 'vitest';
import { ISLAND_HEIGHT, paintWorldIslandFeatures } from './islandArt.js';
import { MAP_ISLAND_TAIL, paintMapIslandAmbience } from './mapIslandAmbience.js';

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
