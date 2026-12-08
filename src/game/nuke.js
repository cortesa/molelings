import { SPRITE_HEIGHT, SPRITE_WIDTH } from './geometry.js';

export const CRATER_RX = SPRITE_WIDTH * 2;
export const CRATER_RY = SPRITE_HEIGHT;
export const INDIVIDUAL_CRATER_RX = SPRITE_WIDTH * .75;
export const INDIVIDUAL_CRATER_RY = SPRITE_HEIGHT * .75;
export const FUSE_TICKS = 180;
export const FUSE_WARNING_TICKS = 24;
export const BLAST_TICKS = 38;
const STAGGER_TICKS = 9;

export function makeCrater(agent, tick, { individual = false } = {}) {
  const x = Math.floor(agent.x), y = Math.round(agent.y - SPRITE_HEIGHT / 2);
  return { x, y, tick, id: agent.id,
    rx: individual ? INDIVIDUAL_CRATER_RX : CRATER_RX,
    ry: individual ? INDIVIDUAL_CRATER_RY : CRATER_RY };
}

/** One pixel-accurate mask for the artist and the collision engine. */
export function craterSpan(crater, y) {
  const ratio = (y + .5 - crater.y) / (crater.ry ?? CRATER_RY);
  if (Math.abs(ratio) >= 1) return null;
  const half = (crater.rx ?? CRATER_RX) * Math.sqrt(1 - ratio * ratio);
  const left = Math.ceil(crater.x - half - .5);
  const right = Math.floor(crater.x + half - .5);
  return right >= left ? [left, right + 1] : null;
}

export function removedAt(craters, x, y) {
  return craters.some(crater => {
    if (Math.abs(x + .5 - crater.x) > (crater.rx ?? CRATER_RX)) return false;
    const span = craterSpan(crater, y);
    return span && x >= span[0] && x < span[1];
  });
}

export function armBlast(agent, tick) {
  agent.role = 'armed';
  agent.blastAt = tick + FUSE_TICKS;
}

const terminalRoles = new Set(['impact', 'saved', 'lost']);
const aliveOnBoard = agent => !terminalRoles.has(agent.role);

export const canNuke = level => !level.nuke && !level.result && level.crew.some(aliveOnBoard);

export function armNuke(level) {
  if (!canNuke(level)) return false;
  const targets = level.crew.filter(aliveOnBoard);
  targets.sort((a, b) => b.x - a.x || a.id - b.id);
  targets.forEach((agent, i) => { agent.blastAt ??= level.tick + FUSE_TICKS + i * STAGGER_TICKS; });
  level.nuke = true;
  return true;
}

/** A blast affects the detonating character and the terrain, not nearby characters. */
export function detonate(level, agent, emit) {
  level.craters.push(makeCrater(agent, level.tick, { individual: !level.nuke }));
  agent.role = 'lost';
  level.lost++;
  emit?.('blast', agent.id);
}
