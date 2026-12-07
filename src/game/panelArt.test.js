import { expect, it } from 'vitest';
import { paintPanel } from './panelArt.js';

it('paints active and inactive controls in their supplied positions', () => {
  const calls = [];
  const ctx = { fillRect(...rect) { calls.push([this.fillStyle, ...rect]); } };
  paintPanel(ctx, 150, 70, [
    { x: 4, y: 4, w: 60, h: 24, icon: 'build', iconX: 9, iconY: 10, variant: 'active' },
    { x: 69, y: 4, w: 65, h: 24, icon: 'block', iconX: 74, iconY: 10, variant: 'inactive' },
  ]);
  expect(calls).toContainEqual(['#325347', 5, 5, 58, 20]);
  expect(calls).toContainEqual(['#332829', 70, 5, 63, 20]);
  expect(calls).toContainEqual(['#e6ffc7', 15, 10, 1, 1]);
  expect(calls).toContainEqual(['#9c8476', 76, 10, 1, 1]);
});
