import { expect, it } from 'vitest';
import { paintCave, paintPortals } from './cave.js';
import { HEIGHT, WIDTH } from './engine.js';
import { GAP, surfaceAt } from './terrain.js';

it('renders two-pixel rock clusters without shifting the one-pixel ground contour', () => {
  const values = new Map();
  const ctx = { fillRect(x, y, w, h) {
    for (let dy = y; dy < y + h; dy++) for (let dx = x; dx < x + w; dx++) {
      values.set(`${dx},${dy}`, this.fillStyle);
    }
  } };
  paintCave(ctx, WIDTH, HEIGHT);
  const rock = values.get('50,130');
  expect(rock).not.toBe('#080707');
  for (const pixel of ['51,130', '50,131', '51,131']) expect(values.get(pixel)).toBe(rock);
  for (const x of [45, 46, 61, 62, 93, 94, GAP[1]]) {
    const y = surfaceAt(null, x);
    expect(['#566727', '#718035']).toContain(values.get(`${x},${y}`));
    expect(values.get(`${x},${y-3}`)).toBe('#080707');
  }
  const blades = ['#718035', '#a2a348'];
  const tuft = Array.from({ length: 60 }, (_, i) => 2 * i)
    .find(x => x > 20 && x < 42 && blades.includes(values.get(`${x},114`)));
  expect(tuft).toBeDefined();
  expect(values.get(`${tuft + 1},114`)).toBe(values.get(`${tuft},114`));
  expect(surfaceAt(null, tuft)).toBe(116);
  for (let x = GAP[0]; x < GAP[1]; x++) expect(values.get(`${x},116`)).toBe('#080707');
});

it('draws the portal details on the integer pixel grid', () => {
  const calls = [];
  paintPortals((color, ...bounds) => calls.push(bounds), 0);
  expect(calls.length).toBeGreaterThan(20);
  expect(calls.every(bounds => bounds.length === 4 && bounds.every(Number.isInteger))).toBe(true);
});
