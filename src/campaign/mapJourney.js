import { exitOpening, RESCUE_TICKS } from '../game/rescue.js';
import { paintRescue } from '../game/rescueArt.js';
import { paintLemming, SPRITE_HEIGHT } from '../game/sprites.js';
import { MAX_BRICKS, STAIR_RISE, STAIR_RUN } from '../game/terrain.js';
import { paintUmbrella } from '../game/umbrella.js';
import { islandPortal, ISLAND_WIDTH, ISLAND_HEIGHT } from './islandArt.js';

export const JOURNEY_LEAD_MS = 300;

const EMERGE_MS = 560, LEAVE_MS = 720, BUILD_MS = 5100;
const GLIDE_MS = 1450, ARRIVE_MS = 700, ENTER_MS = 570, HOLD_MS = 220;
const JUMP_HEIGHT = 10, UMBRELLA_AT = .17;
const fraction = (value, limit) => Math.min(1, Math.max(0, value / limit));
const mix = (a, b, t) => a + (b - a) * t;
const line = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
const ground = (tile, x) => ({ x: tile.x + tile.w * x, y: tile.y + tile.h * islandPortal(tile.id).y / ISLAND_HEIGHT });

const CRYSTAL_EDGE = .885, FLOODED_BANK = .33;
const buildsBetween = (from, to) => from === 'crystal' && to === 'flooded';

// Shift the destination island, not the staircase ratio. Apply this to
// measured stage tiles before computing the path at the new viewport size.
export function floodedStairOffset(crystal, flooded) {
  const edge = ground(crystal, CRYSTAL_EDGE), bank = ground(flooded, FLOODED_BANK);
  return edge.y - bank.y - (bank.x - edge.x) * STAIR_RISE / STAIR_RUN;
}

export function journeyDuration(from, to) {
  return EMERGE_MS + LEAVE_MS + (buildsBetween(from, to) ? BUILD_MS : GLIDE_MS)
    + ARRIVE_MS + ENTER_MS + HOLD_MS;
}

export function createJourneyRoute(islands, from, to) {
  const source = islands.find(tile => tile.id === from), target = islands.find(tile => tile.id === to);
  if (!source?.w || !target?.w || !source.h || !target.h) return null;
  const dir = from === 'cave' ? -1 : 1;
  const builds = buildsBetween(from, to);
  const exitStart = ground(source, (exitOpening(islandPortal(from)).x + dir * 15) / ISLAND_WIDTH);
  const targetCenter = exitOpening(islandPortal(to)).x;
  const edge = ground(source, dir < 0 ? .105 : CRYSTAL_EDGE);
  const rightApproach = ground(target, (targetCenter + 15) / ISLAND_WIDTH);
  // If Crystal sits under the takeoff edge, glide over its arch and land on
  // its left bank, rather than flying right against the direction of the jump.
  const arrivesFromLeft = builds || edge.x - rightApproach.x < 5;
  const arrivalDir = arrivesFromLeft ? 1 : -1;
  const entryStart = ground(target, (targetCenter - arrivalDir * 15) / ISLAND_WIDTH);
  const landing = ground(target, builds ? FLOODED_BANK : arrivesFromLeft ? .18 : .875);
  if (!builds && !arrivesFromLeft) landing.x = Math.min(landing.x, edge.x - 3);
  const scale = source.w / ISLAND_WIDTH;
  const span = Math.max(2, landing.x - edge.x);
  const count = builds ? Math.max(MAX_BRICKS + 3, Math.ceil(span / (STAIR_RUN * scale))) : 0;
  const run = builds ? span / count : 0;
  const rise = run * STAIR_RISE / STAIR_RUN;
  const end = { x: edge.x + count * run, y: edge.y - count * rise };
  return { source, target, from, to, dir, arrivalDir, builds, exitStart, entryStart, edge, landing, count, run, rise, end, scale };
}

export function slabHeight(route, index) {
  return route.edge.y - index * route.rise;
}

function buildCountAt(time, count) {
  // A beat between batches makes the next staircase assignment visible.
  const rests = Math.ceil(count / MAX_BRICKS) - 1;
  const beats = count + rests * 2;
  let beat = fraction(time, BUILD_MS) * beats;
  let laid = 0;
  while (laid < count) {
    const n = Math.min(MAX_BRICKS, count - laid);
    if (beat <= n) return laid + Math.floor(beat);
    laid += n;
    if (beat < n + 2) return laid;
    beat -= n + 2;
  }
  return laid;
}

export function sampleJourney(route, time) {
  const { dir, arrivalDir, exitStart, entryStart, edge, landing, end, count, run, builds } = route;
  if (time < EMERGE_MS) return { phase: 'emerge', progress: fraction(time, EMERGE_MS), built: 0 };
  time -= EMERGE_MS;
  if (time < LEAVE_MS) return { ...line(exitStart, edge, fraction(time, LEAVE_MS)), phase: 'walk', dir, built: 0 };
  time -= LEAVE_MS;
  if (builds) {
    if (time < BUILD_MS) {
      const built = buildCountAt(time, count);
      return { x: edge.x + run * built, y: slabHeight(route, built), phase: 'build', dir, built };
    }
    time -= BUILD_MS;
  } else if (time < GLIDE_MS) {
    const p = fraction(time, GLIDE_MS);
    const y = p < UMBRELLA_AT
      ? end.y - JUMP_HEIGHT * route.scale * (1 - (1 - p / UMBRELLA_AT) ** 2)
      : mix(end.y - JUMP_HEIGHT * route.scale, landing.y, ((p - UMBRELLA_AT) / (1 - UMBRELLA_AT)) ** 1.16);
    return { x: mix(end.x, landing.x, p), y, phase: p < UMBRELLA_AT ? 'jump' : 'umbrella', dir, built: count };
  }
  if (!builds) time -= GLIDE_MS;
  if (time < ARRIVE_MS) return { ...line(landing, entryStart, fraction(time, ARRIVE_MS)), phase: 'walk', dir: arrivalDir, built: count };
  time -= ARRIVE_MS;
  if (time < ENTER_MS) return { phase: 'enter', progress: fraction(time, ENTER_MS), built: count };
  return { phase: 'done', built: count };
}

// Use the very same phases/brick indices for movement and audio. No timers
// can outlive a skipped journey, and no pile of old sounds plays after a tab wakes.
export function journeySoundtrack(route) {
  const buildAt = EMERGE_MS + LEAVE_MS;
  const launchAt = buildAt + (route.builds ? BUILD_MS : 0);
  const cues = [{ at: EMERGE_MS * .68, sound: 'rescue' }];
  if (route.builds) {
    const beats = route.count + (Math.ceil(route.count / MAX_BRICKS) - 1) * 2;
    for (let plate = 1; plate <= route.count; plate++) {
      const ending = plate % MAX_BRICKS === 0 || plate === route.count;
      if (!ending && plate % 3 !== 2) continue;
      const beat = plate + Math.floor((plate - 1) / MAX_BRICKS) * 2;
      cues.push({ at: buildAt + BUILD_MS * beat / beats, sound: ending ? 'buildTick' : 'mapSlab' });
    }
  }
  if (!route.builds) cues.push(
    { at: launchAt, sound: 'mapJump' },
    { at: launchAt + GLIDE_MS * UMBRELLA_AT, sound: 'mapUmbrella' },
    { at: launchAt + GLIDE_MS, sound: 'mapLand' },
  );
  cues.push({ at: launchAt + (route.builds ? 0 : GLIDE_MS) + ARRIVE_MS, sound: 'rescue' });
  return cues;
}

export function playJourneyCues(cues, previous, current, emit) {
  if (!emit) return;
  for (const { at, sound } of cues) {
    if (at > previous && at <= current && current - at <= 130) emit(sound);
  }
}

function tileRect(rect, tile) {
  const sx = tile.w / ISLAND_WIDTH, sy = tile.h / ISLAND_HEIGHT;
  return (color, x, y, w, h) => {
    const left = Math.round(tile.x + x * sx), top = Math.round(tile.y + y * sy);
    rect(color, left, top, Math.round(tile.x + (x + w) * sx) - left,
      Math.round(tile.y + (y + h) * sy) - top);
  };
}

export function paintJourney(rect, route, time) {
  const pose = sampleJourney(route, time);
  const { edge, dir, run, scale } = route;
  for (let i = 0; i < pose.built; i++) {
    const x = Math.round(edge.x + i * run), y = Math.round(slabHeight(route, i + 1));
    const w = Math.max(2, Math.ceil(run * 2));
    rect('#aeb2b6', x, y, w, 1);
    // Last slab in each set is distinguishable without creating a gap.
    if ((i + 1) % MAX_BRICKS === 0) rect('#d5d9de', x, y, 1, 1);
  }
  const tick = Math.floor(time * .06);
  if (pose.phase === 'done') return pose.phase;
  if (pose.phase === 'emerge' || pose.phase === 'enter') {
    const entering = pose.phase === 'enter';
    const tile = entering ? route.target : route.source;
    const exit = islandPortal(tile.id);
    const facing = entering ? route.arrivalDir : dir;
    const side = entering ? -facing : facing;
    const age = Math.min(RESCUE_TICKS - .01, (entering ? pose.progress : 1 - pose.progress) * RESCUE_TICKS);
    paintRescue(tileRect(rect, tile), { x: exitOpening(exit).x + side * 15, y: exit.y,
      dir: facing, id: 0, tick: tick - age }, exit, tick);
    return pose.phase;
  }
  const draw = tileRect(rect, { x: pose.x, y: pose.y,
    w: scale * ISLAND_WIDTH, h: scale * ISLAND_HEIGHT });
  const role = pose.phase === 'build' ? 'build' : pose.phase === 'walk' ? 'walk' : 'fall';
  paintLemming(draw, { x: 0, y: 0, dir: pose.dir, id: 0, role }, tick, (time % 300) / 300);
  if (pose.phase === 'umbrella') paintUmbrella(draw, 1, -SPRITE_HEIGHT - 4);
  return pose.phase;
}
