export const GROUND_Y = 116;
export const LEDGE_Y = 68;
export const GAP = [132, 180];
export const EXIT = { x: 286, y: LEDGE_Y };
export const BRICK = 4;
export const PLATFORMS = [
  { start: 0, end: GAP[0], y: GROUND_Y },
  { start: GAP[1], end: 320, y: LEDGE_Y },
];

export function* stairBricks(stairs) {
  if (!stairs || stairs.start === null) return;
  for (let i = 0; i < stairs.count; i++) {
    yield { x: stairs.start + i * BRICK, y: stairs.y - (i + 1) * BRICK };
  }
}

/** Top surface at x. Early stairs can overlap the left bank. */
export function surfaceAt(stairs, x) {
  if (stairs?.start != null) {
    const i = Math.floor((x - stairs.start) / BRICK);
    if (i >= 0 && i < stairs.count) return stairs.y - (i + 1) * BRICK;
  }
  return PLATFORMS.find(p => x >= p.start && x < p.end)?.y ?? null;
}
