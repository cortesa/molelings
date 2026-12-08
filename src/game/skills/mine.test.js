import { describe, expect, it } from 'vitest';
import { assign, createLevel, firstEligible, step } from '../engine.js';
import { TWO_PATHS, TWO_PATHS_PORTRAIT } from '../levels/mine.js';
import { layoutForScreen } from '../portrait.js';
import { cutTunnel } from '../tunnel.js';
import { hasTerrain, support } from '../world.js';

describe('the diagonal miner', () => {
  it.each([1, -1])('cuts a continuous 1:2 floor in facing direction %i', dir => {
    const start = 80;
    const def = { ...TWO_PATHS, entrance: { x: start, y: 80, dir },
      platforms: [{ start: 10, end: 150, y: 80 }], releaseTicks: [1] };
    const level = createLevel(def);
    step(level);
    const worker = firstEligible(level, 'mine');
    const origin = Math.floor(worker.x);
    expect(assign(level, worker.id, 'mine')).toBe(true);
    for (let i = 0; i < 80; i++) step(level);
    const pixels = new Set();
    cutTunnel((x, y, w, h) => {
      for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < h; dy++) pixels.add(`${x + dx},${y + dy}`);
    }, level.tunnels[0], level.width, level.height);
    for (let n = 1; n <= 16; n++) {
      const col = origin + dir * n, floor = 80 + Math.floor(n / 2);
      expect(support(level, col, floor - 1)).toBe(floor);
      expect(hasTerrain(level, col, floor)).toBe(true);
      expect(hasTerrain(level, col, floor - 1)).toBe(false);
      expect(pixels.has(`${col},${floor - 1}`)).toBe(true);
      expect(pixels.has(`${col},${floor}`)).toBe(false);
    }
  });

  it('leaves a solid roof above the diagonal passage and clears only its interior', () => {
    const level = createLevel(TWO_PATHS);
    step(level);
    expect(assign(level, 1, 'mine')).toBe(true);
    for (let i = 0; i < 215; i++) step(level);
    const cut = level.tunnels[0];
    const x = cut.slope.origin + 50;
    const floor = cut.floor + 25;
    const ceiling = floor - (cut.floor - cut.top);
    expect(x).toBeLessThan(cut.right);
    expect(hasTerrain(level, x, ceiling - 1)).toBe(true);
    expect(hasTerrain(level, x, ceiling)).toBe(false);
    expect(hasTerrain(level, x, floor - 1)).toBe(false);
    expect(hasTerrain(level, x, floor)).toBe(true);
    expect(support(level, x, cut.floor - 1)).toBe(cut.floor);
    expect(support(level, x, floor - 1)).toBe(floor);
    const painted = [];
    cutTunnel((left, top, width, height) => {
      if (x >= left && x < left + width) painted.push([top, top + height]);
    }, cut, level.width, level.height);
    expect(painted).toEqual([[ceiling, floor]]);
  });

  it('does not spend a charge on the edge or over empty space', () => {
    const def = { ...TWO_PATHS, entrance: { x: 25.8, y: 80, dir: 1 },
      platforms: [{ start: 10, end: 26, y: 80 }], releaseTicks: [1] };
    const level = createLevel(def);
    level.crew.push({ id: 1, ...def.entrance, role: 'walk' });
    expect(assign(level, 1, 'mine')).toBe(false);
    expect(level.tools.mine).toBe(1);
    expect(level.tunnels).toHaveLength(0);
  });

  it.each([TWO_PATHS, TWO_PATHS_PORTRAIT])('offers two independent solutions at width $width', definition => {
    expect(layoutForScreen(TWO_PATHS, definition.width === 216)).toBe(definition);
    for (const [tool, x] of [['mine', definition.entrance.x + 3], ['build', definition.crossing.gap[0] - 3], [null, 0]]) {
      const level = createLevel(definition, { intro: true });
      let used = false;
      for (let i = 0; i < 2500 && !level.result; i++) {
        step(level);
        const first = !used && tool && firstEligible(level, tool);
        if (first?.x >= x) used = assign(level, first.id, tool);
      }
      expect(level.result).toBe(tool ? 'win' : 'lose');
      expect(level.saved).toBe(tool ? 6 : 0);
      if (tool) expect(used).toBe(true);
      if (tool === 'mine') expect(level.stairs).toBe(null);
      if (tool === 'build') expect(level.tunnels).toHaveLength(0);
    }
  });

  it('holds a close follower behind the active mine instead of running past the face', () => {
    const level = createLevel({ ...TWO_PATHS, releaseTicks: [1, 23, 45, 67, 89, 111] });
    step(level);
    expect(assign(level, 1, 'mine')).toBe(true);
    for (let i = 0; i < 950 && !level.result; i++) {
      step(level);
      const miner = level.crew.find(a => a.role === 'mine');
      if (miner) expect(level.crew.every(a => a.x <= miner.x)).toBe(true);
    }
    expect(level.saved).toBe(6);
    expect(level.lost).toBe(0);
  });
});
