import { BRICK, MAX_BRICKS, platesToCross, solidAt, stairSpan, surfaceAt, WALK_STEP, WORLD_HEIGHT } from './terrain.js';
import { armBlast, BLAST_TICKS, detonate } from './nuke.js';
import { actionSpeed, brickWorkPerTick, digWorkPerTick } from './effort.js';

import { makeShaft } from './dig.js';
import { makeTunnel } from './tunnel.js';
import { shouldOpenUmbrella, UMBRELLA_SPEED_FACTOR } from './umbrella.js';
import { ENTRY_DROP } from './hatchArt.js';
import { RAVINE } from './levels.js';

export const WIDTH = 320;
export const HEIGHT = WORLD_HEIGHT;
export { GAP } from './terrain.js';
export const GOAL = RAVINE.goal;
export const TOTAL = RAVINE.releaseTicks.length;
export const LEVEL_SECONDS = RAVINE.seconds;
export const TICKS_PER_SECOND = 60;
export const STEP_MS = 1000 / TICKS_PER_SECOND;
export const HATCH_WAIT_TICKS = TICKS_PER_SECOND;
export const HATCH_OPEN_TICKS = 18;
const HATCH_READY_TICK = HATCH_WAIT_TICKS + HATCH_OPEN_TICKS;
export const MAX_SAFE_FALL = 32; // logical pixels, measured from ledge to impact
export const IMPACT_TICKS = 24;
const FALL_SPEED = 1.65;
const FALL_CUE_THRESHOLD = 3; // logical pixels, independent of display scale

export function hatchOpening(level) {
  return Math.max(0, Math.min(1, (level.introTick - HATCH_WAIT_TICKS) / HATCH_OPEN_TICKS));
}

export const isExitClosed = level => level.nuke || level.exitSealedByRescue || level.result === 'win';

export function createLevel(definition = RAVINE, { intro = false } = {}) {
  return {
    definition, width: definition.width ?? WIDTH, height: definition.height ?? HEIGHT, introTick: intro ? 0 : HATCH_READY_TICK, enterViaHatch: intro, tick: 0, crew: [], spawned: 0, saved: 0, lost: 0, leftBehind: 0,
    tools: { ...definition.tools }, stairs: null, result: null, craters: [], shafts: [], tunnels: [], nuke: false, exitSealedByRescue: false,
  };
}

const support = (level, x, y) => surfaceAt(level.stairs, x, level.definition.platforms, level.craters, level.shafts, y, level.height, level.tunnels);
const hasRock = (level, x, y) => solidAt(level.stairs, Math.floor(x), y, level.definition.platforms, level.craters, level.shafts, level.height, level.tunnels);

const faceColumn = agent => Math.floor(agent.x) + agent.dir;
const insideWalkingBounds = (level, x) => x >= 10 && x < level.width;
// The scene edge is a movement limit, not a cuttable wall.
const isTunnelFace = (level, agent, x) => insideWalkingBounds(level, x) &&
  hasRock(level, x, agent.y - 2) && hasRock(level, x, agent.y);

function tryStartTunnel(level, agent) {
  if (!agent.tunnelPending || agent.role !== 'walk' || level.nuke) return false;
  const inShaft = level.shafts.some(s => agent.x >= s.left && agent.x < s.right &&
    agent.y >= s.top && agent.y <= s.bottom + 1);
  if (inShaft || support(level, agent.x, agent.y) !== agent.y || !isTunnelFace(level, agent, faceColumn(agent))) return false;
  delete agent.tunnelPending;
  agent.role = 'tunnel';
  agent.tunnel = makeTunnel(agent, level.tick);
  level.tunnels.push(agent.tunnel);
  return true;
}

export function canAssign(level, agent, tool) {
  if (level.nuke || !agent || !level.tools[tool] || level.result) return false;
  if (tool === 'umbrella') return !agent.umbrella && (agent.role === 'walk' || agent.role === 'fall');
  if (tool === 'tunnel') return !agent.tunnelPending && (agent.role === 'walk' || agent.role === 'fall');
  if (agent.role !== 'walk') return false;
  if (tool === 'build') return !level.stairs && support(level, agent.x, agent.y) === agent.y;
  if (tool === 'block' || tool === 'blast' || tool === 'dig') return support(level, agent.x, agent.y) === agent.y;
  return false;
}

export function assign(level, id, tool) {
  const agent = level.crew.find(a => a.id === id);
  if (!canAssign(level, agent, tool)) return false;
  if (tool === 'build') {
    const { dir, y } = agent;
    // Begin at the builder's leading foot, with the first brick present even on pause.
    const start = dir === 1 ? Math.ceil(agent.x) : Math.floor(agent.x);
    const { crossing, entrance } = level.definition;
    const desired = crossing && dir === 1 && start <= crossing.gap[0] && y === (crossing.groundY ?? entrance.y)
      ? platesToCross(start, crossing) : MAX_BRICKS;
    const total = Math.min(MAX_BRICKS, desired);
    level.stairs = { start, dir, count: 1, total, work: 0, y, builderId: id };
    agent.role = 'build';
  } else if (tool === 'tunnel') {
    agent.tunnelPending = true;
    tryStartTunnel(level, agent);
  } else if (tool === 'umbrella') {
    agent.umbrella = true;
  } else if (tool === 'dig') {
    agent.role = 'dig';
    agent.shaft = makeShaft(agent);
    level.shafts.push(agent.shaft);
  } else if (tool === 'blast') {
    armBlast(agent, level.tick);
  } else {
    agent.role = 'block';
  }
  level.tools[tool]--;
  return true;
}

export function firstEligible(level, tool) {
  return level.crew.filter(agent => canAssign(level, agent, tool))
    .reduce((first, agent) => !first || agent.x > first.x ? agent : first, null);
}

function extendStairs(level) {
  const stairs = level.stairs;
  if (!stairs || stairs.count >= stairs.total) return;
  if (!level.crew.some(a => a.id === stairs.builderId && a.role === 'build')) return;
  stairs.work += brickWorkPerTick(BRICK);
  if (stairs.work >= 1) {
    stairs.work -= 1;
    stairs.count++;
  }
}

function startFall(agent) {
  agent.role = 'fall';
  agent.fallFrom = agent.y;
  delete agent.shaft;
  delete agent.tunnel;
}

function advanceDigger(level, agent) {
  if (!hasRock(level, agent.x, agent.y)) {
    startFall(agent);
    return;
  }
  const shaft = agent.shaft;
  shaft.work += digWorkPerTick();
  if (shaft.work < 1) return;
  shaft.work -= 1;
  shaft.bottom = ++agent.y;
  shaft.lastCut = level.tick;
  if (!hasRock(level, agent.x, agent.y)) startFall(agent);
}

function advanceTunneller(level, agent) {
  const floor = support(level, agent.x, agent.y);
  if (floor === null || floor > agent.y) {
    startFall(agent);
    return;
  }
  const face = faceColumn(agent);
  if (!isTunnelFace(level, agent, face)) {
    agent.role = 'walk';
    delete agent.tunnel;
    return;
  }
  const tunnel = agent.tunnel;
  tunnel.work += actionSpeed('tunnel');
  if (tunnel.work < 1) return;
  tunnel.work -= 1;
  tunnel.left = Math.min(tunnel.left, face);
  tunnel.right = Math.max(tunnel.right, face + 1);
  tunnel.face = face;
  tunnel.dir = agent.dir;
  tunnel.lastCut = level.tick;
  agent.x = face + .5;
}

function advanceAgent(level, agent, blockers, emit) {
  if (agent.role === 'tunnel' || tryStartTunnel(level, agent)) return advanceTunneller(level, agent);
  if (agent.role === 'dig') return advanceDigger(level, agent);
  if (agent.role === 'fuse') return;
  if (agent.role === 'block' || agent.role === 'armed') {
    const floor = support(level, agent.x, agent.y);
    if (floor === null || floor > agent.y) {
      // Losing support is ordinary gravity, not blast damage.
      startFall(agent);
    }
    return;
  }
  if (agent.role === 'impact') {
    if (level.tick - agent.impactTick >= IMPACT_TICKS) agent.role = 'lost';
    return;
  }
  const stairs = level.stairs;
  if (agent.role === 'fall') {
    // Gravity is vertical: use the same x for both the fall and landing check.
    const ground = support(level, agent.x, agent.y);
    if (shouldOpenUmbrella(agent, agent.y + FALL_SPEED, ground)) agent.umbrellaOpen = true;
    const y = agent.y + FALL_SPEED * (agent.umbrellaOpen ? UMBRELLA_SPEED_FACTOR : 1);
    const landing = ground !== null && agent.y <= ground && y >= ground;
    const fallFrom = agent.fallFrom ?? agent.y;
    const fallHeight = (landing ? ground : y) - fallFrom;
    // Use the real landing height rather than overshooting shallow ledges.
    if (agent.y - fallFrom <= FALL_CUE_THRESHOLD && fallHeight > FALL_CUE_THRESHOLD) {
      emit?.('fall', agent.id);
    }
    if (landing) {
      agent.y = ground;
      // The short introductory drop does not add to a terrain fall’s damage.
      const landingHeight = ground - (agent.entryFloor ?? fallFrom);
      delete agent.fallFrom;
      delete agent.entryFloor;
      const protectedLanding = agent.umbrellaOpen;
      delete agent.umbrellaOpen;
      if (agent.blastAt !== undefined) {
        detonate(level, agent, emit);
      } else if (!protectedLanding && landingHeight > MAX_SAFE_FALL) {
        agent.role = 'impact';
        agent.impactTick = level.tick;
        level.lost++;
        emit?.('lost', agent.id);
      } else {
        agent.role = 'walk';
      }
    } else {
      agent.y = y;
      if (agent.blastAt !== undefined && agent.y >= level.height - 1) {
        agent.y = level.height - 1;
        agent.role = 'fuse';
      } else if (agent.y >= level.height + 8) {
        agent.role = 'lost'; level.lost++; emit?.('lost', agent.id);
      }
    }
    return;
  }

  const building = agent.role === 'build' && stairs?.builderId === agent.id;
  const speed = actionSpeed(building ? 'build' : 'walk');
  const next = agent.x + agent.dir * speed;
  const distance = building ? (next - stairs.start) * stairs.dir : 0;
  if (building && stairs.count < stairs.total && distance >= stairSpan(stairs.count)) return;

  const ground = support(level, next, agent.y);
  if (!insideWalkingBounds(level, next) || (ground !== null && ground < agent.y - WALK_STEP) ||
      blockers.some(b => Math.abs(b.x - next) <= 6 && (b.x - agent.x) * agent.dir > 0 &&
        Math.abs(b.y - (ground ?? agent.y)) < 10)) {
    if (building) {
      stairs.total = stairs.count;
      agent.role = 'walk';
    }
    agent.dir *= -1;
    return;
  }
  agent.x = next;
  if (ground === null || ground > agent.y + WALK_STEP) {
    startFall(agent);
    return;
  }
  agent.y = ground;
  if (building && distance >= stairSpan(stairs.count)) agent.role = 'walk';
  const exit = level.definition.exit;
  if (!isExitClosed(level) && Math.abs(agent.x - exit.x) < 1 && agent.y === exit.y) { agent.role = 'saved'; level.saved++; emit?.('rescue', agent.id); }
}

export function step(level, emit) {
  if (level.result) return;
  if (level.introTick < HATCH_READY_TICK) {
    level.introTick++;
    if (level.introTick < HATCH_READY_TICK) return;
  }
  level.tick++;
  const { releaseTicks, entrance, goal, seconds } = level.definition;
  if (!level.nuke && level.tick === releaseTicks[level.spawned]) {
    const agent = { id: ++level.spawned, ...entrance, role: 'walk' };
    if (level.enterViaHatch) {
      agent.entryFloor = agent.y;
      agent.y -= ENTRY_DROP;
      startFall(agent);
    }
    level.crew.push(agent);
    emit?.('spawn', agent.id);
  }
  for (const agent of level.crew) {
    if (agent.blastAt !== undefined && level.tick >= agent.blastAt && agent.role !== 'impact') {
      detonate(level, agent, emit);
    }
  }
  const blockers = level.crew.filter(a => a.role === 'block');
  extendStairs(level);
  const previouslySaved = level.saved;
  for (const agent of level.crew) if (agent.role !== 'lost') advanceAgent(level, agent, blockers, emit);
  level.crew = level.crew.filter(a => a.role !== 'saved' && a.role !== 'lost');
  const unresolved = releaseTicks.length - level.saved - level.lost;
  if (unresolved === 0 && level.saved > previouslySaved) level.exitSealedByRescue = true;
  if (level.nuke) {
    if (level.crew.length === 0 && !level.craters.some(crater => level.tick - crater.tick < BLAST_TICKS)) {
      level.result = 'nuke';
      level.leftBehind = unresolved;
    }
    return;
  }
  const activeBlast = level.crew.some(a => a.blastAt !== undefined) ||
    level.craters.some(crater => level.tick - crater.tick < BLAST_TICKS);
  if (!activeBlast && ((unresolved === 0 && !level.crew.some(a => a.role === 'impact')) || level.tick >= TICKS_PER_SECOND * seconds)) {
    level.leftBehind = unresolved;
    level.result = level.saved >= goal ? 'win' : 'lose';
  }
}
