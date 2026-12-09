import { expect, it, vi } from 'vitest';
import { activeGlints, paintStarfield } from './mapSceneArt.js';

const key = ({x, y}) => `${x}:${y}`;

it('passes the brightest glints to other stars and keeps them visible on narrow screens', () => {
  const count = Array.from({length: 24}, (_, i) => activeGlints(i * 620));
  expect(count.flat().length).toBeGreaterThan(30);
  expect(new Set(count.flat().map(key)).size).toBeGreaterThan(20);
  expect(count.every(group => group.length <= 5 && group.every(g => g.strength > 0 && g.strength <= 1))).toBe(true);
  expect(count[0].map(key)).not.toEqual(count[10].map(key));
  const inside = ({x}) => x > 155 && x < 309;
  const narrow = Array.from({length: 16}, (_, i) => activeGlints(i * 629, inside)).flat();
  expect(narrow.length).toBeGreaterThan(12);
  expect(narrow.every(inside)).toBe(true);
});

it('does not animate the starfield with reduced motion', () => {
  const at = (time, reduced) => {
    const drawn = [];
    const ctx = { fillRect: vi.fn((...args) => drawn.push([ctx.globalAlpha, ...args])) };
    paintStarfield(ctx, 420, 290, time, reduced);
    return drawn;
  };
  expect(at(0, true)).toEqual(at(3800, true));
  expect(at(0, false)).not.toEqual(at(3800, false));
});
