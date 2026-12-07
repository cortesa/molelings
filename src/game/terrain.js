export const GROUND_Y = 116;
export const LEDGE_Y = 68;
export const GAP = [132, 180];
export const EXIT = { x: 286, y: LEDGE_Y };
export const BRICK = 4;
export const MAX_BRICKS = 16;
export const BUILD_ZONE_START = GAP[1] - BRICK * MAX_BRICKS;
export const PLATFORMS = [
  { start: 0, end: GAP[0], y: GROUND_Y },
  { start: GAP[1], end: 320, y: LEDGE_Y },
];

const stairTop = (stairs, i) => stairs.y - (i + 1) * BRICK;

export function* stairBricks(stairs) {
  if (!stairs || stairs.start === null) return;
  for (let i = 0; i < stairs.count; i++) {
    yield { x: stairs.start + (stairs.dir === 1 ? i : -i - 1) * BRICK, y: stairTop(stairs, i) };
  }
}

/** Every tread meets the previous height through a one-pixel vertical riser. */
export function* stairRects(stairs) {
  for (const { x, y } of stairBricks(stairs)) {
    yield [x, y, BRICK, 1];
    yield [stairs.dir === 1 ? x : x + BRICK - 1, y + 1, 1, BRICK];
  }
}

/** Top solid pixel in the single column directly below the center of the lemming. */
export function surfaceAt(stairs, x) {
  const footX = Math.floor(x);
  if (stairs?.start != null) {
    const i = stairs.dir === 1 ? Math.floor((footX - stairs.start) / BRICK) : Math.floor((stairs.start - 1 - footX) / BRICK);
    if (i >= 0 && i < stairs.count) return stairTop(stairs, i);
  }
  return PLATFORMS.find(p => footX >= p.start && footX < p.end)?.y ?? null;
}
