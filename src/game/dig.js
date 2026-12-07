import { SPRITE_WIDTH } from './geometry.js';

export const DIG_WIDTH = SPRITE_WIDTH;
export const DIG_DUST_TICKS = 16;

export function makeShaft(agent) {
  const x = Math.floor(agent.x);
  return { left: x - Math.floor(DIG_WIDTH / 2), right: x + Math.ceil(DIG_WIDTH / 2),
    top: agent.y, bottom: agent.y, work: 0, lastCut: -Infinity };
}

export function dugAt(shafts, x, y) {
  return shafts.some(s => s.left <= x && x < s.right && s.top <= y && y < s.bottom);
}

/** Draw the same row cuts that affect collision, then a short burst of chips. */
export function paintShaft(rect, shaft, width, height) {
  const left = Math.max(0, shaft.left), top = Math.max(0, shaft.top);
  const w = Math.min(width, shaft.right) - left, h = Math.min(height, shaft.bottom) - top;
  if (w > 0 && h > 0) rect('#080707', left, top, w, h);
}

export function paintDigChips(rect, shaft, tick) {
  const age = tick - shaft.lastCut;
  if (age < 0 || age >= DIG_DUST_TICKS) return;
  const x = (shaft.left + shaft.right - 1) / 2;
  for (let i = 0; i < 7; i++) {
    const vx = (i - 3) * .28;
    const y = shaft.bottom - 1 - age * (.7 + (i % 3) * .32) + .064 * age * age;
    rect(i % 2 ? '#f0b976' : '#bb6b38', x + (i - 3) + age * vx, y, 1, 1);
  }
}
