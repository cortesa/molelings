import { expect, it } from 'vitest';
import { caveDropOffset, createJourneyRoute, floodedStairOffset, journeyDuration, JOURNEY_LEAD_MS, journeySoundtrack, paintJourney, playJourneyCues, sampleJourney, slabHeight } from './mapJourney.js';
import { islandPortal, ISLAND_LEFT_EDGE, ISLAND_WIDTH, ISLAND_HEIGHT } from './islandArt.js';
import { MAP_WATERFALL_LIP } from './mapOverflowLake.js';
import { paintRescue } from '../game/rescueArt.js';
import { RESCUE_TICKS } from '../game/rescue.js';
import { MAX_BRICKS, STAIR_RISE, STAIR_RUN } from '../game/terrain.js';

const layouts = [
  [{ id: 'cave', x: 183, y: 38, w: 97, h: 65 }, { id: 'crystal', x: 84, y: 145, w: 97, h: 65 }, { id: 'flooded', x: 283, y: 122, w: 97, h: 65 }],
  [{ id: 'cave', x: 58, y: 62, w: 76, h: 50 }, { id: 'crystal', x: 10, y: 142, w: 76, h: 50 }, { id: 'flooded', x: 109, y: 123, w: 76, h: 50 }],
];
const frames = route => Array.from({ length: Math.floor(journeyDuration(route.from, route.to) / 10) + 1 },
  (_, i) => sampleJourney(route, i * 10));

it.each(layouts.map(x => [x]))('walks off the actual Cave edge and drops vertically to Crystal', ([cave, crystal, flooded]) => {
  cave = { ...cave, x: cave.x + caveDropOffset(cave, crystal) };
  const route = createJourneyRoute([cave, crystal, flooded], 'cave', 'crystal');
  const poses = frames(route);
  expect(JOURNEY_LEAD_MS).toBe(300);
  expect([...new Set(poses.map(p => p.phase))]).toEqual(['emerge', 'walk', 'fall', 'umbrella', 'enter', 'done']);
  expect(poses.every(p => p.built === 0)).toBe(true);
  expect(route.edge.x).toBeCloseTo(cave.x + (ISLAND_LEFT_EDGE - 1) * cave.w / ISLAND_WIDTH);
  expect(route.landing.x).toBeCloseTo(crystal.x + 84 * crystal.w / ISLAND_WIDTH);
  expect(route.landing.y).toBeGreaterThan(route.edge.y);
  expect(route.landing.x).toBeGreaterThan(route.entryStart.x);
  const dropping = poses.filter(p => p.phase === 'fall' || p.phase === 'umbrella');
  expect(dropping.every((p, i) => p.x === route.edge.x && p.y >= (dropping[i - 1]?.y ?? route.edge.y))).toBe(true);
  expect(dropping.find(p => p.phase === 'umbrella').y - route.edge.y).toBeGreaterThanOrEqual(8 * route.scale);
});

it.each(layouts.map(x => [x]))('reaches the exact waterfall lip without a jump or a gap', islands => {
  const [cave, crystal, originalFlooded] = islands;
  const flooded = { ...originalFlooded, y: originalFlooded.y + floodedStairOffset(crystal, originalFlooded) };
  const route = createJourneyRoute([cave, crystal, flooded], 'crystal', 'flooded');
  const poses = frames(route);
  expect([...new Set(poses.map(p => p.phase))]).toEqual(['emerge', 'walk', 'build', 'enter', 'done']);
  expect(route.count).toBeGreaterThan(MAX_BRICKS);
  expect(route.landing.x).toBeCloseTo(flooded.x + flooded.w * MAP_WATERFALL_LIP.x / ISLAND_WIDTH);
  expect(route.landing.y).toBeCloseTo(flooded.y + flooded.h * MAP_WATERFALL_LIP.y / ISLAND_HEIGHT);
  const slabs = [];
  paintJourney((color, x, _y, width) => {
    if (color === '#aeb2b6') slabs.push({ x, width });
  }, route, journeyDuration(route.from, route.to) - 1);
  expect(slabs).toHaveLength(route.count);
  expect(slabs.at(-1).x + slabs.at(-1).width - 1).toBe(Math.round(route.landing.x));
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
    .toEqual(['rescue', 'fall', 'mapUmbrella', 'mapLand', 'rescue']);
  const cues = journeySoundtrack(crystal);
  expect(cues.filter(cue => cue.sound === 'buildTick')).toHaveLength(Math.ceil(crystal.count / MAX_BRICKS));
  const hops = cues.filter(cue => cue.sound !== 'mapSlab' && cue.sound !== 'buildTick');
  expect(hops.map(cue => cue.sound)).toEqual(['rescue', 'rescue']);
  expect(hops.map(({ at }) => sampleJourney(crystal, at + .001).phase)).toEqual(['emerge', 'enter']);
  expect(journeySoundtrack(cave).map(({ at }) => sampleJourney(cave, at + .001).phase))
    .toEqual(['emerge', 'fall', 'umbrella', 'walk', 'enter']);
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

it.each([['cave', 'crystal'], ['crystal', 'flooded']])(
  'walks to the %s → %s portal before playing the level’s exact rescue frames',
  (from, to) => {
    const route = createJourneyRoute(layouts[0], from, to);
    const exit = islandPortal(to), tile = route.target;
    const sx = tile.w / ISLAND_WIDTH, sy = tile.h / ISLAND_HEIGHT;
    const start = journeySoundtrack(route).at(-1).at;
    const before = sampleJourney(route, start - .01);
    expect(before).toMatchObject({ phase: 'walk', arriving: true });
    expect(before.x).toBeCloseTo(tile.x + exit.x * sx, 2);
    expect(before.y).toBeCloseTo(tile.y + exit.y * sy, 2);
    expect(sampleJourney(route, start + RESCUE_TICKS / .06 + .01).phase).toBe('done');
    for (const elapsed of [5, 65, 150, 265, 365]) {
      const actual = [], expected = [], age = elapsed * .06, tick = Math.floor((start + elapsed) * .06);
      expect(paintJourney((...pixel) => actual.push(pixel), route, start + elapsed)).toBe('enter');
      paintRescue((color, x, y, w, h) => {
        const left = Math.round(tile.x + x * sx), top = Math.round(tile.y + y * sy);
        expected.push([color, left, top, Math.round(tile.x + (x + w) * sx) - left,
          Math.round(tile.y + (y + h) * sy) - top]);
      }, { ...exit, id: 0, dir: route.arrivalDir, tick: tick - age }, exit, tick);
      expect(actual.slice(route.count + Math.floor(route.count / MAX_BRICKS))).toEqual(expected);
      if (elapsed === 5) expect(expected.length).toBeGreaterThan(0);
    }
  },
);
