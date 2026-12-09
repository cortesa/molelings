import { expect, it } from 'vitest';
import { createJourneyRoute, journeyDuration, JOURNEY_LEAD_MS, paintJourney, sampleJourney } from './mapJourney.js';
import { MAX_BRICKS, STAIR_RISE, STAIR_RUN } from '../game/terrain.js';

const layouts = [
  [{ id: 'cave', x: 183, y: 38, w: 97, h: 65 }, { id: 'crystal', x: 84, y: 145, w: 97, h: 65 }, { id: 'flooded', x: 283, y: 145, w: 97, h: 65 }],
  [{ id: 'cave', x: 58, y: 62, w: 76, h: 50 }, { id: 'crystal', x: 10, y: 142, w: 76, h: 50 }, { id: 'flooded', x: 109, y: 142, w: 76, h: 50 }],
];
const frames = route => Array.from({ length: Math.floor(journeyDuration(route.from, route.to) / 10) + 1 },
  (_, i) => sampleJourney(route, i * 10));

it.each(layouts.map(x => [x]))('leaves Cave to the left, opens the umbrella and walks to Crystal', islands => {
  const route = createJourneyRoute(islands, 'cave', 'crystal');
  const poses = frames(route);
  expect(JOURNEY_LEAD_MS).toBe(300);
  expect([...new Set(poses.map(p => p.phase))]).toEqual(['emerge', 'walk', 'jump', 'umbrella', 'enter', 'done']);
  expect(poses.every(p => p.built === 0)).toBe(true);
  expect(route.landing.x).toBeLessThan(route.edge.x);
  expect(route.landing.y).toBeGreaterThan(route.edge.y);
  expect(route.landing.x).toBeGreaterThan(route.entryStart.x);
  expect(poses.find(p => p.phase === 'umbrella').dir).toBe(-1);
});

it.each(layouts.map(x => [x]))('chains stairs from Crystal, lands on Flooded and enters the portal', islands => {
  const route = createJourneyRoute(islands, 'crystal', 'flooded');
  const poses = frames(route);
  expect([...new Set(poses.map(p => p.phase))]).toEqual(['emerge', 'walk', 'build', 'jump', 'umbrella', 'enter', 'done']);
  expect(route.count).toBeGreaterThan(MAX_BRICKS);
  expect(route.rise / route.run).toBeCloseTo(STAIR_RISE / STAIR_RUN);
  expect(poses.filter(p => p.phase === 'build' && p.built === MAX_BRICKS).length).toBeGreaterThan(1);
  expect(route.end.y).toBeLessThan(route.landing.y);
  expect(route.end.x).toBeLessThan(route.landing.x);
  expect(poses.find(p => p.phase === 'umbrella').built).toBe(route.count);
  expect(route.landing.x).toBeLessThan(route.entryStart.x);
});

it('draws the rescue hop in both directions and keeps every drawing coordinate finite', () => {
  for (const [from, to] of [['cave', 'crystal'], ['crystal', 'flooded']]) {
    const route = createJourneyRoute(layouts[0], from, to);
    let squares = 0;
    for (let t = 0; t < journeyDuration(from, to); t += 33) {
      paintJourney((_, ...bounds) => {
        if (!bounds.every(Number.isFinite)) throw new Error('Non-finite pixel');
        squares++;
      }, route, t);
    }
    expect(squares).toBeGreaterThan(100);
  }
});
