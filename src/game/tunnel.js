import { SPRITE_HEIGHT } from './geometry.js';

const SWING_TICKS = 24;
const STRIKE_TICK = 14;
const swingTime = (tunnel, tick) => (tick - tunnel.startedAt) % SWING_TICKS;

// The pixel-cut rate and the visible swing are deliberately independent.
export function tunnelSwingProgress(tunnel, tick) {
  const phase = swingTime(tunnel, tick);
  if (phase < 10) return 0;
  if (phase >= STRIKE_TICK && phase < 18) return .85;
  return .5;
}

export function makeTunnel(agent, tick) {
  const edge = Math.floor(agent.x) + (agent.dir === 1 ? 1 : 0);
  return { left: edge, right: edge, floor: agent.y, top: agent.y - SPRITE_HEIGHT - 2, work: 0, startedAt: tick, lastCut: -Infinity };
}

export function tunnelAt(tunnels, x, y) {
  return tunnels.some(t => x >= t.left && x < t.right && y >= t.top && y < t.floor);
}

export function tunnelFloorAt(tunnels, x, feet, step) {
  return tunnels.find(t => x >= t.left && x < t.right && Math.abs(feet - t.floor) <= step)?.floor;
}

export function paintTunnel(rect, tunnel, width, height) {
  const left = Math.max(0, tunnel.left), right = Math.min(width, tunnel.right);
  const top = Math.max(0, tunnel.top), bottom = Math.min(height, tunnel.floor);
  if (right > left && bottom > top) rect('#080707', left, top, right - left, bottom - top);
}

export function paintTunnelChips(rect, tunnel, tick) {
  if (tick - tunnel.startedAt < STRIKE_TICK || tick - tunnel.lastCut > 12) return;
  const age = (swingTime(tunnel, tick) - STRIKE_TICK + SWING_TICKS) % SWING_TICKS;
  if (age > 12) return;
  for (let i = 0; i < 6; i++) {
    const x = tunnel.face - tunnel.dir * (i % 3 + age * (.3 + (i % 4) * .17));
    const y = tunnel.floor - 5 - i + (age - 4) ** 2 * .11;
    rect(i % 2 ? '#f0b976' : '#bb6b38', x, y, 1, 1);
  }
}
