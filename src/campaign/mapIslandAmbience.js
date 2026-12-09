// Map-only lake overflow. Portal lighting is painted by the shared exit renderer.
import { ISLAND_WIDTH, ISLAND_HEIGHT } from './islandArt.js';
import { MAP_LAKE, paintMapLake } from './mapOverflowLake.js';
export const MAP_ISLAND_TAIL = 45;
export function waterfallLanding(tile, progress) {
  const scaleX = ISLAND_WIDTH / tile.width, scaleY = ISLAND_HEIGHT / tile.height;
  const left = Math.round((progress.left - tile.left) * scaleX);
  return {
    left,
    x: left + 4,
    y: Math.round((progress.top - tile.top) * scaleY),
    bottom: Math.round((progress.bottom - tile.top) * scaleY),
  };
}

function waterfall(rect, tick, landing = { left: 9, x: 13, y: 73, bottom: 83 }) {
  const flow = Math.floor(tick / 2);
  const {left: bank, surface} = MAP_LAKE;
  const lip = bank - 1;
  const {left, x: hit, y: edge, bottom} = landing;
  // Continue the lake's surface over its left bank; there is no separate nozzle.
  rect('#99dbc1', lip, surface, 1, 1);
  for (let y = surface + 1; y < edge; y++) {
    const t = (y - surface) / (edge - surface);
    const bend = Math.sin(t * Math.PI) * 1.5;
    const x = Math.round(lip + (hit - lip) * t + bend);
    rect('#397c89', x - 1, y, 3, 1);
    rect((y - flow + 2048) % 13 < 5 ? '#91ddd6' : '#59aeb7', x, y, 1, 1);
  }

  // The flow fans out along the top edge; most spills over its left corner.
  // The DOM bar draws in front of this canvas, keeping the count unobscured.
  rect('#79c5c6', left - 1, edge - 1, hit - left + 3, 1);
  rect('#c5f7ea', hit - 1, edge - 1, 3, 1);
  for (let i = 0; i < 7; i++) {
    const age = (flow + 5 * i) % 17;
    if (age >= 13) continue;
    const dir = i % 2 ? 1 : -1;
    const dx = Math.round(age * (i % 3 + 2) / 4);
    const rise = Math.round(Math.sin(age / 13 * Math.PI) * (3 + i % 4));
    rect(age < 7 ? '#b9ece1' : '#649eaa', hit + dx * dir, edge - 2 - rise, 1, 1);
  }

  const end = Math.min(ISLAND_HEIGHT + MAP_ISLAND_TAIL - 2, bottom + 32);
  for (let y = edge; y < end; y++) {
    const depth = y - edge;
    const x = Math.max(0, left - 2 - Math.floor(depth / 17));
    const width = depth < 16 ? 2 : 1;
    const fade = Math.pow(1 - depth / (end - edge), .76);
    const bright = (depth - flow + 2048) % 15 < 5;
    rect(`rgba(54,158,174,${(.62 * fade).toFixed(3)})`, x, y, width, 1);
    if (bright) rect(`rgba(137,224,219,${(.79 * fade).toFixed(3)})`, x + width - 1, y, 1, 1);
  }
  for (let i = 0; i < 4; i++) {
    const d = (flow + 11 * i) % Math.max(1, end - bottom);
    const x = Math.max(0, left - 5 + i % 3 - Math.floor(d / 14));
    rect(`rgba(125,215,217,${((1 - d / Math.max(1, end - bottom)) * .34).toFixed(3)})`, x, bottom + d, 1, 1);
  }
}

export function paintMapIslandAmbience(rect, world, tick, landing) {
  if (world === 'flooded') {
    paintMapLake(rect, tick);
    waterfall(rect, tick, landing);
  }
}
