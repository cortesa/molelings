import { exitOpening, RESCUE_TICKS } from '../game/rescue.js';
import { paintRescue } from '../game/rescueArt.js';
import { paintLemming, SPRITE_HEIGHT } from '../game/sprites.js';
import { MAX_BRICKS, STAIR_RISE, STAIR_RUN } from '../game/terrain.js';
import { paintUmbrella } from '../game/umbrella.js';
import { islandPortal, ISLAND_WIDTH, ISLAND_HEIGHT } from './islandArt.js';

export const JOURNEY_LEAD_MS = 300;

const EMERGE_MS = 560, LEAVE_MS = 720, BUILD_MS = 4200;
const GLIDE_MS = 1450, ARRIVE_MS = 700, ENTER_MS = 570, HOLD_MS = 220;
const JUMP_HEIGHT = 10;
const fraction = (value, limit) => Math.min(1, Math.max(0, value / limit));
const mix = (a, b, t) => a + (b - a) * t;
const line = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
const ground = (tile, x) => ({ x: tile.x + tile.w * x, y: tile.y + tile.h * islandPortal(tile.id).y / ISLAND_HEIGHT });

export function journeyDuration(from, to) {
  return EMERGE_MS + LEAVE_MS + (from === 'crystal' && to === 'flooded' ? BUILD_MS : 0)
    + GLIDE_MS + ARRIVE_MS + ENTER_MS + HOLD_MS;
}

export function createJourneyRoute(islands, from, to) {
  const source = islands.find(tile => tile.id === from), target = islands.find(tile => tile.id === to);
  if (!source?.w || !target?.w || !source.h || !target.h) return null;
  const dir = from === 'cave' ? -1 : 1;
  const builds = from === 'crystal' && to === 'flooded';
  const exitStart = ground(source, (exitOpening(islandPortal(from)).x + dir * 15) / ISLAND_WIDTH);
  const entryStart = ground(target, (exitOpening(islandPortal(to)).x - dir * 15) / ISLAND_WIDTH);
  const edge = ground(source, dir < 0 ? .105 : .885);
  const landing = ground(target, builds ? .33 : .875);
  // On narrow layouts the islands partially overlap. Keep the drop headed
  // left, but always leave enough ground to walk the last steps to the arch.
  if (!builds) landing.x = Math.max(entryStart.x + target.w * .02, Math.min(landing.x, edge.x - 3));
  const scale = source.w / ISLAND_WIDTH;
  const span = Math.max(2, (landing.x - edge.x) * .68);
  const count = builds ? Math.max(MAX_BRICKS + 3, Math.ceil(span / (STAIR_RUN * scale))) : 0;
  const run = builds ? span / count : 0;
  const rise = run * STAIR_RISE / STAIR_RUN;
  const end = { x: edge.x + count * run, y: edge.y - count * rise };
  return { source, target, from, to, dir, builds, exitStart, entryStart, edge, landing, count, run, rise, end, scale };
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
  const { dir, exitStart, entryStart, edge, landing, end, count, run, rise, builds } = route;
  if (time < EMERGE_MS) return { phase: 'emerge', progress: fraction(time, EMERGE_MS), built: 0 };
  time -= EMERGE_MS;
  if (time < LEAVE_MS) return { ...line(exitStart, edge, fraction(time, LEAVE_MS)), phase: 'walk', dir, built: 0 };
  time -= LEAVE_MS;
  if (builds) {
    if (time < BUILD_MS) {
      const built = buildCountAt(time, count);
      return { x: edge.x + run * built, y: edge.y - rise * built, phase: 'build', dir, built };
    }
    time -= BUILD_MS;
  }
  if (time < GLIDE_MS) {
    const p = fraction(time, GLIDE_MS);
    const y = p < .17
      ? end.y - JUMP_HEIGHT * route.scale * (1 - (1 - p / .17) ** 2)
      : mix(end.y - JUMP_HEIGHT * route.scale, landing.y, ((p - .17) / .83) ** 1.16);
    return { x: mix(end.x, landing.x, p), y, phase: p < .17 ? 'jump' : 'umbrella', dir, built: count };
  }
  time -= GLIDE_MS;
  if (time < ARRIVE_MS) return { ...line(landing, entryStart, fraction(time, ARRIVE_MS)), phase: 'walk', dir, built: count };
  time -= ARRIVE_MS;
  if (time < ENTER_MS) return { phase: 'enter', progress: fraction(time, ENTER_MS), built: count };
  return { phase: 'done', built: count };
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
  const { edge, dir, run, rise, scale } = route;
  for (let i = 0; i < pose.built; i++) {
    const x = Math.round(edge.x + i * run), y = Math.round(edge.y - (i + 1) * rise);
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
    const side = entering ? -dir : dir;
    const age = Math.min(RESCUE_TICKS - .01, (entering ? pose.progress : 1 - pose.progress) * RESCUE_TICKS);
    paintRescue(tileRect(rect, tile), { x: exitOpening(exit).x + side * 15, y: exit.y,
      dir, id: 0, tick: tick - age }, exit, tick);
    return pose.phase;
  }
  const draw = tileRect(rect, { x: pose.x, y: pose.y,
    w: scale * ISLAND_WIDTH, h: scale * ISLAND_HEIGHT });
  const role = pose.phase === 'build' ? 'build' : pose.phase === 'walk' ? 'walk' : 'fall';
  paintLemming(draw, { x: 0, y: 0, dir, id: 0, role }, tick, (time % 300) / 300);
  if (pose.phase === 'umbrella') paintUmbrella(draw, 1, -SPRITE_HEIGHT - 4);
  return pose.phase;
}
