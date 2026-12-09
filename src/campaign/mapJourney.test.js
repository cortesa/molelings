import { expect, it } from 'vitest';
import { createJourneyRoute, floodedStairOffset, journeyDuration, JOURNEY_LEAD_MS, journeySoundtrack, paintJourney, playJourneyCues, sampleJourney, slabHeight } from './mapJourney.js';
import { MAX_BRICKS, STAIR_RISE, STAIR_RUN } from '../game/terrain.js';

const layouts = [
  [{ id: 'cave', x: 183, y: 38, w: 97, h: 65 }, { id: 'crystal', x: 84, y: 145, w: 97, h: 65 }, { id: 'flooded', x: 283, y: 122, w: 97, h: 65 }],
  [{ id: 'cave', x: 58, y: 62, w: 76, h: 50 }, { id: 'crystal', x: 10, y: 142, w: 76, h: 50 }, { id: 'flooded', x: 109, y: 123, w: 76, h: 50 }],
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

it('still glides left on a narrow map where Cave overlaps the Crystal arch', () => {
  const [cave, crystal, flooded] = layouts[1];
  const route = createJourneyRoute([{ ...cave, x: 45 }, { ...crystal, x: 20 }, flooded], 'cave', 'crystal');
  expect(route.landing.x).toBeLessThan(route.edge.x);
  expect(route.landing.x).toBeLessThan(route.entryStart.x);
  expect(route.arrivalDir).toBe(1);
  expect(frames(route).find(p => p.phase === 'umbrella').dir).toBe(-1);
});

it.each(layouts.map(x => [x]))('continues the steps into Flooded without a jump or a gap', islands => {
  const [cave, crystal, originalFlooded] = islands;
  const flooded = { ...originalFlooded, y: originalFlooded.y + floodedStairOffset(crystal, originalFlooded) };
  const route = createJourneyRoute([cave, crystal, flooded], 'crystal', 'flooded');
  const poses = frames(route);
  expect([...new Set(poses.map(p => p.phase))]).toEqual(['emerge', 'walk', 'build', 'enter', 'done']);
  expect(route.count).toBeGreaterThan(MAX_BRICKS);
  expect(route.rise / route.run).toBeCloseTo(STAIR_RISE / STAIR_RUN);
  expect(poses.filter(p => p.phase === 'build' && p.built === MAX_BRICKS).length).toBeGreaterThan(1);
  expect(route.edge.x + route.run * route.count).toBeCloseTo(route.landing.x);
  expect(slabHeight(route, route.count)).toBeCloseTo(route.landing.y);
  expect(slabHeight(route, route.count - 1) - route.landing.y).toBeCloseTo(route.rise);
  for (let i = 1; i <= route.count; i++) {
    expect(slabHeight(route, i - 1) - slabHeight(route, i)).toBeCloseTo(route.rise);
  }
  expect(poses.find(p => p.phase === 'walk' && p.built).built).toBe(route.count);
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

it('synchronizes the jump, umbrella, landing, portal hops and each set of slabs', () => {
  const cave = createJourneyRoute(layouts[0], 'cave', 'crystal');
  const crystal = createJourneyRoute(layouts[0], 'crystal', 'flooded');
  expect(journeySoundtrack(cave).map(cue => cue.sound))
    .toEqual(['rescue', 'mapJump', 'mapUmbrella', 'mapLand', 'rescue']);
  const cues = journeySoundtrack(crystal);
  expect(cues.filter(cue => cue.sound === 'buildTick')).toHaveLength(Math.ceil(crystal.count / MAX_BRICKS));
  const hops = cues.filter(cue => cue.sound !== 'mapSlab' && cue.sound !== 'buildTick');
  expect(hops.map(cue => cue.sound)).toEqual(['rescue', 'rescue']);
  expect(hops.map(({ at }) => sampleJourney(crystal, at + .001).phase)).toEqual(['emerge', 'enter']);
  expect(journeySoundtrack(cave).map(({ at }) => sampleJourney(cave, at + .001).phase))
    .toEqual(['emerge', 'jump', 'umbrella', 'walk', 'enter']);
  expect(cues.every(({ at }, i) => !i || at >= cues[i - 1].at)).toBe(true);
});

it('does not repeat a cue or play a stale batch when animation resumes', () => {
  const route = createJourneyRoute(layouts[0], 'crystal', 'flooded');
  const cues = journeySoundtrack(route);
  const played = [];
  const first = cues[0].at;
  playJourneyCues(cues, -1, first + 12, sound => played.push(sound));
  playJourneyCues(cues, first + 12, first + 70, sound => played.push(sound));
  playJourneyCues(cues, first + 70, journeyDuration(route.from, route.to) + 600, sound => played.push(sound));
  expect(played).toEqual(['rescue']);
});
