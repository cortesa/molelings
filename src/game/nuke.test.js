import { expect, it } from 'vitest';
import { createLevel, step } from './engine.js';
import { TURN } from './levels.js';
import { BLAST_TICKS, CRATER_RX, CRATER_RY, FUSE_TICKS, armNuke, craterSpan, detonate, makeCrater, removedAt } from './nuke.js';
import { SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js';
import { cutCrater } from './blastArt.js';
import { surfaceAt } from './terrain.js';

it('cuts a 4-by-2 topillo ellipse centered in the active sprite', () => {
  const agent = { x: 120, y: 106, id: 1 };
  const crater = makeCrater(agent, 20);
  expect(CRATER_RX * 2).toBe(SPRITE_WIDTH * 4);
  expect(CRATER_RY * 2).toBe(SPRITE_HEIGHT * 2);
  expect(crater.x).toBe(agent.x);
  expect(Math.abs(crater.y - (agent.y - SPRITE_HEIGHT / 2))).toBeLessThan(1);
  const rows = Array.from({ length: 60 }, (_, i) => craterSpan(crater, i + 70)).filter(Boolean);
  expect(rows).toHaveLength(30);
  expect(Math.max(...rows.map(([lo, hi]) => hi - lo))).toBe(52);
  expect(removedAt([crater], agent.x, agent.y)).toBe(true);
  expect(removedAt([crater], agent.x + 27, agent.y)).toBe(false);
});

it('cuts only a 1.5-by-1.5 topillo ellipse when the blast is individual', () => {
  const agent = { x: 120, y: 106, id: 1 };
  const crater = makeCrater(agent, 20, { individual: true });
  expect(crater.rx * 2).toBe(SPRITE_WIDTH * 1.5);
  expect(crater.ry * 2).toBe(SPRITE_HEIGHT * 1.5);
  expect(removedAt([crater], agent.x, agent.y)).toBe(true);
  expect(removedAt([crater], agent.x + 10, crater.y)).toBe(false);
  expect(removedAt([crater], agent.x, crater.y + 11)).toBe(false);

  const exposed = new Set();
  cutCrater((x, y, w) => { for (let i = 0; i < w; i++) exposed.add(`${x + i},${y}`); }, crater, 320, 156);
  for (let y = 80; y < 120; y++) for (let x = 90; x < 150; x++) {
    expect(exposed.has(`${x},${y}`)).toBe(Boolean(removedAt([crater], x, y)));
  }
});

it('changes support but does not directly injure characters inside the ellipse', () => {
  const level = createLevel(TURN);
  const first = { id: 1, x: 118, y: 106, dir: 1, role: 'walk' };
  const other = { id: 2, x: 119, y: 106, dir: 1, role: 'block' };
  level.crew = [first, other];
  level.spawned = 2;
  detonate(level, first);
  expect(level.lost).toBe(1);
  expect(other.role).toBe('block');
  expect(surfaceAt(null, 119, TURN.platforms, level.craters)).toBeGreaterThan(106);
  step(level);
  expect(other.role).toBe('fall');
  expect(level.lost).toBe(1);
});

it('counts down independently, staggers the blasts, then lets the particles finish', () => {
  const level = createLevel(TURN);
  level.crew = [
    { id: 1, x: 135, y: 107, dir: 1, role: 'block' },
    { id: 2, x: 118, y: 106, dir: 1, role: 'block' },
  ];
  level.spawned = 2;
  expect(armNuke(level)).toBe(true);
  expect(armNuke(level)).toBe(false);
  for (let i = 1; i < FUSE_TICKS; i++) step(level);
  expect(level.craters).toHaveLength(0);
  step(level);
  expect(level.craters).toHaveLength(1);
  expect(level.crew.map(a => a.id)).toEqual([2]);
  for (let i = 0; i < 9; i++) step(level);
  expect(level.craters).toHaveLength(2);
  for (const crater of level.craters) expect([crater.rx, crater.ry]).toEqual([CRATER_RX, CRATER_RY]);
  expect(level.crew).toHaveLength(0);
  expect(level.result).toBeNull();
  for (let i = 0; i < BLAST_TICKS; i++) step(level);
  expect(level.result).toBe('nuke');
  expect(level.spawned).toBe(2);
});


it('finishes every armed fuse even while the topos go over the fatal drop', () => {
  const level = createLevel(TURN), events = [];
  for (let i = 0; i < 101; i++) step(level);
  const targetCount = level.spawned;
  expect(armNuke(level)).toBe(true);
  for (let i = 0; i < 400 && !level.result; i++) step(level, (...event) => events.push(event));
  expect(level.craters).toHaveLength(targetCount);
  expect(events.filter(([event]) => event === 'fall').length).toBeGreaterThan(0);
  expect(events.filter(([event]) => event === 'lost')).toHaveLength(0);
  expect(level.result).toBe('nuke');
});
