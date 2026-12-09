import { paintExitPortal, sampleLevelTerrain } from '../game/cave.js';
import { paintWater } from '../game/art/flooded.js';
import { WORLD_LEVELS } from '../game/levels.js';
import { createWorld } from '../game/world.js';
import { mapLakeCutsRock, paintMapLakeBed } from './mapOverflowLake.js';

export const ISLAND_WIDTH = 106;
export const ISLAND_HEIGHT = 71;
export const ISLAND_PORTAL = { x: 52, y: 33 };

const sampled = new WeakMap();
const worlds = Object.fromEntries(WORLD_LEVELS.map(({ id, levels }) => [id, levels[0]]));
export const islandPortal = world => ({ ...(worlds[world] ?? worlds.cave).exit, ...ISLAND_PORTAL });

// Only the shape is new. Every ground cell is sampled in the source stage's
// original coordinates, with its own seed, palette, materials and grass.
const bottomProfile = [42, 44, 44, 49, 48, 53, 56, 55, 60, 59, 64, 63, 67, 68,
  65, 64, 65, 60, 61, 58, 54, 55, 50, 47, 48, 43, 42, 40];
const left = 5, right = 101;
export const ISLAND_LEFT_EDGE = left;
const bottomAt = x => bottomProfile[Math.floor((x - left) * bottomProfile.length / (right - left))];

function layerFor(world) {
  const source = worlds[world] ?? worlds.cave;
  let terrain = sampled.get(source);
  if (terrain) return terrain;
  const deltaY = source.exit.y - ISLAND_PORTAL.y;
  const pixel = sampleLevelTerrain(source, deltaY + ISLAND_HEIGHT);
  const fragments = [];
  const water = world === 'flooded' ? source.water[0] : null;
  const pond = water ? { left: 9, right: 27, offset: water.left - 10, dy: water.surface - 34 } : null;
  for (let x = left; x < right; x++) {
    // When the source portal is near a level boundary, fold back into that
    // level's ground rather than inventing a texture to fill the margin.
    const realX = x + source.exit.x - ISLAND_PORTAL.x;
    const px = realX >= source.width ? 2 * source.width - realX - 1
      : realX < 0 ? -realX - 1 : realX;
    const usePond = pond && x >= pond.left && x < pond.right;
    for (let y = 0; y < bottomAt(x); y++) {
      const row = y + (usePond ? pond.dy : deltaY);
      if (row < 0) continue;
      const color = pixel(usePond ? x + pond.offset : px, row);
      if (color) fragments.push([color, x, y, 1, 1]);
    }
  }
  terrain = { source, fragments, pond, lake: pond ? createWorld(source, false) : null };
  sampled.set(source, terrain);
  return terrain;
}

export function paintWorldIslandTerrain(rect, world, overflow = false) {
  for (const fragment of layerFor(world).fragments) {
    if (!overflow || !mapLakeCutsRock(fragment[1], fragment[2])) rect(...fragment);
  }
  if (overflow) paintMapLakeBed(rect);
}

export function paintWorldIslandFeatures(rect, world, locked, tick = 0, overflow = false) {
  const { pond, lake } = layerFor(world);
  if (pond && !overflow) {
    // A real piece of Vado de musgo, drawn with the same liquid painter.
    paintWater((color, x, y, w, h) => {
      const x1 = Math.max(pond.left + 1, x - pond.offset);
      const x2 = Math.min(pond.right - 1, x - pond.offset + w);
      for (let px = x1; px < x2; px++) {
        const height = Math.min(h, bottomAt(px) - y + pond.dy);
        if (height > 0) rect(color, px, y - pond.dy, 1, height);
      }
    }, lake, tick);
  }
  paintExitPortal(rect, tick, islandPortal(world), { world, exitClosed: locked });
}

export function paintWorldIsland(rect, world, locked, tick = 0) {
  paintWorldIslandTerrain(rect, world);
  paintWorldIslandFeatures(rect, world, locked, tick);
}
