import { HEIGHT, WIDTH, pickAgent } from './engine.js';

const TAP_SLOP = 14;

export function makeTap(event, level, tool) {
  const bounds = event.currentTarget.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const x = (event.clientX - bounds.left) * WIDTH / bounds.width;
  const y = (event.clientY - bounds.top) * HEIGHT / bounds.height;
  const touchRadius = Math.min(46, Math.max(29, 38 * WIDTH / bounds.width));
  const target = pickAgent(level, x, y, event.pointerType === 'touch' ? touchRadius : 23, tool);
  return { id: event.pointerId, x: event.clientX, y: event.clientY, targetId: target?.id };
}

export function finishTap(tap, event) {
  return tap?.id === event.pointerId && Math.hypot(tap.x - event.clientX, tap.y - event.clientY) <= TAP_SLOP
    ? tap.targetId
    : undefined;
}
