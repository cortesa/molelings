import { expect, it, vi } from 'vitest';
import { paintStarfield, skyTwinkle } from './mapSceneArt.js';

it('varies independent, bounded glints while honoring a still sky', () => {
  const phase = Array.from({length: 21}, (_, i) => skyTwinkle(i * 240, 0));
  expect(phase.filter(v => v > 0).length).toBeGreaterThan(1);
  expect(phase.filter(v => v === 0).length).toBeGreaterThan(10);
  expect(Math.max(...phase)).toBeLessThanOrEqual(1);
  expect(skyTwinkle(3800, 0)).not.toBe(skyTwinkle(3800, 3));
  const at = (time, reduced) => {
    const drawn = [];
    const ctx = { fillRect: vi.fn((...args) => drawn.push([ctx.globalAlpha, ...args])) };
    paintStarfield(ctx, 420, 290, time, reduced);
    return drawn;
  };
  expect(at(0, true)).toEqual(at(3800, true));
  expect(at(0, false)).not.toEqual(at(3800, false));
});
