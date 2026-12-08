import { coversColumn as covers, isProtected, protectedIn } from './materials.js';
import { removedAt } from './nuke.js';
import { dugAt } from './dig.js';
import { tunnelAt, tunnelFloorAt } from './tunnel.js';

export const WORLD_HEIGHT = 156;
export const GROUND_Y = 116;
export const LEDGE_Y = 103;
export const GAP = [132, 156];
export const EXIT = { x: 286, y: LEDGE_Y };
export const BRICK = 4;
export const WALK_STEP = 1;
export const STAIR_RUN = 2;
export const STAIR_RISE = 1;
export const MAX_BRICKS = 16;
export const stairSpan = count => count > 0 ? BRICK + (count - 1) * STAIR_RUN : 0;
export const BUILD_ZONE_START = GAP[1] - stairSpan(MAX_BRICKS);

// Features are authored as short runs so the collision and art use the same silhouette.
export function profile(start, end, y, features) {
  const segments = [];
  let x = start;
  for (const [from, to, dy] of features) {
    if (x < from) segments.push({ start: x, end: from, y });
    segments.push({ start: from, end: to, y: y + dy });
    x = to;
  }
  if (x < end) segments.push({ start: x, end, y });
  return segments;
}

export const PLATFORMS = [
  ...profile(0, 20, GROUND_Y - 2, [[6, 12, 1]]),
  ...profile(20, 46, GROUND_Y, [[32, 38, -1]]),
  ...profile(46, 62, GROUND_Y - 1, [[53, 58, 1]]),
  ...profile(62, 78, GROUND_Y - 2, [[69, 73, -1]]),
  ...profile(78, 94, GROUND_Y - 1, [[83, 90, 1]]),
  ...profile(94, GAP[0], GROUND_Y, [[105, 113, -1], [116, 120, 1]]),
  ...profile(GAP[1], 320, LEDGE_Y, [
    [164, 173, 1], [181, 188, -1], [202, 207, 1], [214, 225, -1],
    [232, 245, 1], [250, 257, -1], [263, 270, 1], [298, 307, -1], [313, 318, 1],
  ]),
];

const stairTop = (stairs, i) => stairs.y - (i + 1) * STAIR_RISE;
const isCut = (craters, shafts, tunnels, x, y) =>
  removedAt(craters, x, y) || dugAt(shafts, x, y) || tunnelAt(tunnels, x, y);

export function solidAt(stairs, x, y, land, craters, shafts, height = WORLD_HEIGHT, tunnels = []) {
  if (y >= height) return false;
  if (isCut(craters, shafts, tunnels, x, y)) return protectedIn(land, x, y, x + 1, y + 1);
  if (land.some(p => covers(p, x) && y >= p.y && y < (p.bottom ?? height))) return true;
  return supportedStairPixel(stairs, x, y, land, craters, shafts, height, tunnels);
}

export function platesToCross(start, { gap, rise } = { gap: GAP, rise: GROUND_Y - LEDGE_Y }) {
  const horizontal = 1 + Math.ceil((gap[1] - start - BRICK) / STAIR_RUN);
  const vertical = Math.ceil(rise / STAIR_RISE);
  return Math.max(horizontal, vertical);
}

export function* stairBricks(stairs) {
  if (!stairs) return;
  for (let i = 0; i < stairs.count; i++) {
    const offset = i * STAIR_RUN;
    yield { x: brickStart(stairs, offset), y: stairTop(stairs, i) };
  }
}

const brickStart = (stairs, offset) => stairs.start + (stairs.dir === 1 ? offset : -BRICK - offset);

function visibleStairPixel(stairs, x, y, land, craters, shafts, height, tunnels) {
  const index = (stairs.y - y) / STAIR_RISE - 1;
  if (!Number.isInteger(index) || index < 0 || index >= stairs.count || y < 0 || y >= height) return false;
  const left = brickStart(stairs, index * STAIR_RUN);
  return x >= left && x < left + BRICK &&
    !land.some(p => covers(p, x) && p.y < y && y < (p.bottom ?? height)) &&
    !isCut(craters, shafts, tunnels, x, y);
}

function supportedStairPixel(stairs, x, y, land, craters, shafts, height, tunnels) {
  if (!stairs || !visibleStairPixel(stairs, x, y, land, craters, shafts, height, tunnels)) return false;
  // A single exposed fleck must not act as a tread or a tiny wall after a cut.
  // Keep fragments still connected to another visible plate pixel horizontally
  // or to an overlapping step vertically, using the same mask for art and feet.
  return visibleStairPixel(stairs, x - 1, y, land, craters, shafts, height, tunnels) ||
    visibleStairPixel(stairs, x + 1, y, land, craters, shafts, height, tunnels) ||
    visibleStairPixel(stairs, x, y - 1, land, craters, shafts, height, tunnels) ||
    visibleStairPixel(stairs, x, y + 1, land, craters, shafts, height, tunnels);
}

/** A thin horizontal plate overlaps the previous plate; there are no vertical connectors. */
export function* stairRects(stairs, land = PLATFORMS, craters = [], shafts = [], height = WORLD_HEIGHT, tunnels = []) {
  for (const { x, y } of stairBricks(stairs)) {
    for (let i = 0; i < BRICK;) {
      const visible = offset => supportedStairPixel(stairs, x + offset, y, land, craters, shafts, height, tunnels);
      if (!visible(i)) { i++; continue; }
      let end = i + 1;
      while (end < BRICK && visible(end)) end++;
      yield [x + i, y, end - i, 1];
      i = end;
    }
  }
}

/**
 * Top supporting pixel under the center of the lemming. Rock can block
 * movement, but stairs only catch feet coming from above or stepping up
 * by one pixel. Pass stairStep: 0 for a vertical fall.
 */
export function surfaceAt(stairs, x, land = PLATFORMS, craters = [], shafts = [],
  fromY = -Infinity, height = WORLD_HEIGHT, tunnels = [], { stairStep = WALK_STEP } = {}) {
  const footX = Math.floor(x);
  let ground = null;
  const corridor = tunnelFloorAt(tunnels, footX, fromY, WALK_STEP);
  for (const platform of land) {
    if (!covers(platform, footX)) continue;
    const bottom = platform.bottom ?? height;
    // A suspended ledge is no longer a wall once below its underside.
    if (platform.bottom !== undefined && fromY >= bottom) continue;
    const protectedLayer = isProtected(platform);
    let top = protectedLayer ? platform.y : Math.max(platform.y, corridor ?? -Infinity);
    while (!protectedLayer && top < bottom && isCut(craters, shafts, tunnels, footX, top)) top++;
    if (top < bottom && (ground === null || top < ground)) ground = top;
  }
  if (!stairs) return ground;
  const offset = stairs.dir === 1 ? footX - stairs.start : stairs.start - 1 - footX;
  for (let i = Math.min(stairs.count - 1, Math.floor(offset / STAIR_RUN)); i >= 0; i--) {
    if (offset - i * STAIR_RUN >= BRICK) break;
    const stair = stairTop(stairs, i);
    if (stair >= fromY - stairStep && (corridor === undefined || stair >= corridor) &&
      supportedStairPixel(stairs, footX, stair, land, craters, shafts, height, tunnels)) {
      return ground === null ? stair : Math.min(ground, stair);
    }
  }
  return ground;
}
