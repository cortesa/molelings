import { expect, it } from 'vitest';
import { paintPanel } from './panelArt.js';

it('keeps skill art transparent while painting active and inactive icons in place', () => {
  const calls = [];
  const ctx = { fillRect(...rect) { calls.push([this.fillStyle, ...rect]); } };
  paintPanel(ctx, 150, 70, [
    { x: 4, y: 4, w: 60, h: 36, icon: 'build', iconX: 9, iconY: 10, variant: 'active' },
    { x: 69, y: 4, w: 65, h: 36, icon: 'block', iconX: 74, iconY: 10, variant: 'inactive' },
  ]);
  expect(calls).not.toContainEqual(['#325347', 5, 5, 58, 32]);
  expect(calls).not.toContainEqual(['#332829', 70, 5, 63, 32]);
  expect(calls.some(([color]) => color === '#1f2624' || color === '#20191a')).toBe(false);
  expect(calls).toContainEqual(['#c4cbd0', 24, 24, 5, 1]);
  expect(calls).toContainEqual(['#776445', 96, 15, 1, 1]);
});

it('uses a turn arrow for blocking and four plates for building', () => {
  const calls = [];
  const ctx = { fillRect(...rect) { calls.push([this.fillStyle, ...rect]); } };
  paintPanel(ctx, 100, 50, [
    { x: 0, y: 0, w: 42, h: 32, icon: 'block', iconX: 8, iconY: 4, variant: 'active' },
    { x: 48, y: 0, w: 42, h: 32, icon: 'build', iconX: 55, iconY: 4, variant: 'stone' },
  ]);
  expect(calls.filter(([color]) => color === '#ffc76d').length).toBeGreaterThan(12);
  expect(calls.filter(([color]) => color === '#c4cbd0')).toEqual([
    ['#c4cbd0', 70, 18, 5, 1], ['#c4cbd0', 72, 16, 5, 1],
    ['#c4cbd0', 74, 14, 5, 1], ['#c4cbd0', 76, 12, 5, 1],
  ]);
});
