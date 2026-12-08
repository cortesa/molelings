// Small, map-only effects. The portal geometry and pond come from the game.
import { ISLAND_HEIGHT } from './islandArt.js';
export const MAP_ISLAND_TAIL = 28;
const TORCHES = [38, 70];

function flames(rect, tick) {
  for (const [i, x] of TORCHES.entries()) {
    const t = tick + i * 19;
    const flicker = [0, 1, 0, 2, 1, 0, 1][Math.floor(t / 4) % 7];
    const glow = [.16, .21, .24][flicker];
    rect(`rgba(249,125,49,${glow})`, x - 5, 12, 11, 7);
    rect(`rgba(255,176,63,${glow})`, x - 3, 10, 7, 11);
    rect('#f59936', x - (flicker === 2 ? 2 : 1), 13, flicker === 1 ? 2 : 3, 4);
    rect('#ffe69a', x, 12 - flicker, 1, 4 + flicker);
    const ember = t % 41;
    if (ember < 19) rect(ember < 9 ? '#f9b359' : '#a95b37',
      x + i * 2 - 1 + Math.floor(ember / 8), 11 - Math.floor(ember / 3), 1, 1);
  }
}

function quartz(rect, tick) {
  for (const [i, x] of TORCHES.entries()) {
    const age = (tick + i * 49 + 3) % 107;
    if (age >= 25) continue;
    const size = age > 5 && age < 18 ? 3 : 1;
    const y = 13 - i;
    rect('rgba(147,204,255,.21)', x - 2, y - 2, 5, 5);
    rect('#a9d1ff', x - size, y, size * 2 + 1, 1);
    rect('#bde6ff', x, y - size - 1, 1, size * 2 + 3);
    rect('#f3fdff', x, y, 1, 1);
    if (size === 3 && age > 8) rect('#c6e7ff', x + (i ? -4 : 4), y + 3, 1, 1);
  }
}

function waterfall(rect, tick) {
  // A thin overflow joins the actual pond at its left bank, then disappears
  // into mist before reaching the bottom of the map; it is not level physics.
  const flow = Math.floor(tick / 2);
  rect('#326b73', 4, 35, 8, 2);
  rect('#6fc6c1', 4, 34, 8, 1);
  rect('#b0e5d7', 5 + (flow % 6), 34, 2, 1);
  const end = ISLAND_HEIGHT + MAP_ISLAND_TAIL - 2;
  for (let y = 35; y < end; y++) {
    const depth = y - 35;
    const x = depth < 17 ? 4 : depth < 42 ? 3 : 2;
    const width = depth < 20 ? 3 : depth < 41 ? 2 : 1;
    const fade = Math.pow(1 - depth / (end - 35), .68);
    const bright = (depth - flow + 2048) % 17 < 5;
    rect(`rgba(54,158,174,${(.62 * fade).toFixed(3)})`, x, y, width, 1);
    if (bright || (depth - flow + 2048) % 11 < 2)
      rect(`rgba(137,224,219,${(.81 * fade).toFixed(3)})`, x + width - 1, y, 1, 1);
  }
  for (let i = 0; i < 5; i++) {
    const d = (flow + 11 * i) % 55;
    const x = 1 + (i + Math.floor(d / 13)) % 6;
    rect(`rgba(125,215,217,${((1 - d / 55) * .34).toFixed(3)})`, x, 42 + d, 1, 1);
  }
}

export function paintMapIslandAmbience(rect, world, tick) {
  if (world === 'cave') flames(rect, tick);
  if (world === 'crystal') quartz(rect, tick);
  if (world === 'flooded') waterfall(rect, tick);
}
