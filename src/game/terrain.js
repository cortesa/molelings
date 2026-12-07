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

export const PLATFORMS = [
  { start: 0, end: 20, y: GROUND_Y - 2 },
  { start: 20, end: 46, y: GROUND_Y },
  { start: 46, end: 62, y: GROUND_Y - 1 },
  { start: 62, end: 78, y: GROUND_Y - 2 },
  { start: 78, end: 94, y: GROUND_Y - 1 },
  { start: 94, end: GAP[0], y: GROUND_Y },
  { start: GAP[1], end: 320, y: LEDGE_Y },
];

const stairTop = (stairs, i) => stairs.y - (i + 1) * STAIR_RISE;
const platformAt = x => PLATFORMS.find(p => x >= p.start && x < p.end)?.y ?? null;

export function platesToCross(start) {
  const horizontal = 1 + Math.ceil((GAP[1] - start - BRICK) / STAIR_RUN);
  const vertical = Math.ceil((GROUND_Y - LEDGE_Y) / STAIR_RISE);
  return Math.max(horizontal, vertical);
}

export function* stairBricks(stairs) {
  if (!stairs) return;
  for (let i = 0; i < stairs.count; i++) {
    const offset = i * STAIR_RUN;
    yield { x: stairs.start + (stairs.dir === 1 ? offset : -BRICK - offset), y: stairTop(stairs, i) };
  }
}

/** A thin horizontal plate overlaps the previous plate; there are no vertical connectors. */
export function* stairRects(stairs) {
  for (const { x, y } of stairBricks(stairs)) {
    for (let i = 0; i < BRICK;) {
      const visible = offset => (platformAt(x + offset) ?? Infinity) >= y;
      if (!visible(i)) { i++; continue; }
      let end = i + 1;
      while (end < BRICK && visible(end)) end++;
      yield [x + i, y, end - i, 1];
      i = end;
    }
  }
}

/** Top solid pixel in the single column directly below the center of the lemming. */
export function surfaceAt(stairs, x) {
  const footX = Math.floor(x);
  const ground = platformAt(footX);
  if (!stairs) return ground;
  const offset = stairs.dir === 1 ? footX - stairs.start : stairs.start - 1 - footX;
  const i = Math.min(stairs.count - 1, Math.floor(offset / STAIR_RUN));
  if (i < 0 || offset - i * STAIR_RUN >= BRICK) return ground;
  const stair = stairTop(stairs, i);
  return ground === null ? stair : Math.min(ground, stair);
}
