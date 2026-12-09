import { PORTAL_FRAME_HEIGHT, PORTAL_FRAME_WIDTH } from '../geometry.js';
import { exitOpening } from '../rescue.js';

// Trim the underside only. An alcove never moves the walking surface of
// the shelf above the doorway, or the portal's trigger on the floor below.
export function withPortalAlcove(level) {
  const { x } = exitOpening(level.exit);
  const lip = level.exit.y - PORTAL_FRAME_HEIGHT - 1;
  const left = x - PORTAL_FRAME_WIDTH / 2 - 1;
  const right = x + PORTAL_FRAME_WIDTH / 2 + 1;
  const platforms = level.platforms.flatMap(layer => {
    const start = Math.max(left, layer.start), end = Math.min(right, layer.end);
    if (start >= end || layer.bottom === undefined || layer.bottom <= lip || layer.y >= level.exit.y - 2) return [layer];
    const pieces = [];
    if (layer.start < start) pieces.push({ ...layer, end: start });
    // The full-size portal must fit below a retained surface.
    if (layer.y < lip) pieces.push({ ...layer, start, end, bottom: lip });
    if (end < layer.end) pieces.push({ ...layer, start: end });
    return pieces;
  });
  return { ...level, platforms };
}
