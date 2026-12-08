import { expect, it } from 'vitest';
import { paintWaterfall } from './waterfall.js';
import { createLevel } from '../engine.js';
import { FLOODED_LEVELS, FLOODED_PORTRAITS } from '../levels/flooded.js';
import { waterlineAt, waterSurface } from '../water.js';
import { hasTerrain } from '../world.js';

it.each([FLOODED_LEVELS[3], FLOODED_PORTRAITS[3]])('anchors the source to the ledge and pours into the rising pool on $width px boards', definition => {
  const level = createLevel(definition), zone = definition.water[0];
  const { x, top } = zone.waterfall;
  expect(hasTerrain(level, x, top - 1)).toBe(true);
  expect(hasTerrain(level, x, top)).toBe(false);
  const drawAt = tick => {
    level.tick = tick;
    const points = [];
    paintWaterfall((color, x, y, w, h) => {
      expect(hasTerrain(level, x, y)).toBe(false);
      points.push([color, x, y, w, h]);
    }, level, zone, tick);
    return points;
  };
  const still = drawAt(0);
  expect(still.some(([, px, py]) => px === x && py === top)).toBe(true);
  expect(still.some(([color, , py]) => color === '#cbf9e8' && py === waterSurface(level, x))).toBe(true);
  expect(drawAt(8)).not.toEqual(still);
  expect(waterlineAt(zone, 440)).toBe(zone.surface - 2);
  expect(waterSurface(level, x)).toBeLessThan(zone.surface + 1);
  expect(drawAt(900).length).toBeLessThan(still.length);
  expect(waterlineAt(zone, 1e5)).toBe(zone.rise.to);
});
