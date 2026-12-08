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

export function tunnelCutFloor(tunnel, x) {
  const slope = tunnel.slope;
  return slope ? tunnel.floor + Math.floor(Math.abs(x - slope.origin) / slope.run) * slope.rise : tunnel.floor;
}

// The roof follows the floor in sloped passages, so mining only opens
// the passage itself rather than exposing every cut column to the surface.
function tunnelCeiling(tunnel, floor) {
  return tunnel.top + (floor - tunnel.floor);
}

export function tunnelAt(tunnels, x, y) {
  return tunnels.some(t => {
    if (x < t.left || x >= t.right) return false;
    const floor = tunnelCutFloor(t, x);
    return y >= tunnelCeiling(t, floor) && y < floor;
  });
}

export function tunnelFloorAt(tunnels, x, feet, step) {
  for (const tunnel of tunnels) {
    if (x < tunnel.left || x >= tunnel.right) continue;
    const floor = tunnelCutFloor(tunnel, x);
    if (Math.abs(feet - floor) <= step) return floor;
  }
}

export function cutTunnel(expose, tunnel, width, height) {
  const left = Math.max(0, tunnel.left), right = Math.min(width, tunnel.right);
  for (let x = left; x < right;) {
    const floor = tunnelCutFloor(tunnel, x);
    const top = Math.max(0, tunnelCeiling(tunnel, floor));
    const bottom = Math.min(height, floor);
    let end = tunnel.slope ? x + 1 : right;
    while (end < right && tunnelCutFloor(tunnel, end) === floor) end++;
    if (bottom > top) expose(x, top, end - x, bottom - top);
    x = end;
  }
}

export function paintTunnelChips(rect, tunnel, tick) {
  if (tick - tunnel.startedAt < STRIKE_TICK || tick - tunnel.lastCut > 12) return;
  const age = (swingTime(tunnel, tick) - STRIKE_TICK + SWING_TICKS) % SWING_TICKS;
  if (age > 12) return;
  for (let i = 0; i < 6; i++) {
    const x = tunnel.face - tunnel.dir * (i % 3 + age * (.3 + (i % 4) * .17));
    const y = tunnelCutFloor(tunnel, tunnel.face) - (tunnel.slope ? 1 : 5) - i + (age - 4) ** 2 * .11;
    rect(i % 2 ? '#f0b976' : '#bb6b38', x, y, 1, 1);
  }
}
