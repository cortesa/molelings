import { SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js';

export const CRATER_RX = SPRITE_WIDTH * 2;
export const CRATER_RY = SPRITE_HEIGHT;
export const FUSE_TICKS = 180;
export const BLAST_TICKS = 38;
const STAGGER_TICKS = 9;

export function makeCrater(agent, tick) {
  return { x: Math.floor(agent.x), y: Math.round(agent.y - SPRITE_HEIGHT / 2), tick, id: agent.id };
}

/** One pixel-accurate mask for the artist and the collision engine. */
export function craterSpan(crater, y) {
  const ratio = (y + .5 - crater.y) / CRATER_RY;
  if (Math.abs(ratio) >= 1) return null;
  const half = CRATER_RX * Math.sqrt(1 - ratio * ratio);
  const left = Math.ceil(crater.x - half - .5);
  const right = Math.floor(crater.x + half - .5);
  return right >= left ? [left, right + 1] : null;
}

export function removedAt(craters, x, y) {
  return craters.some(crater => {
    if (Math.abs(x + .5 - crater.x) > CRATER_RX) return false;
    const span = craterSpan(crater, y);
    return span && x >= span[0] && x < span[1];
  });
}

export function armBlast(agent, tick) {
  agent.role = 'armed';
  agent.blastAt = tick + FUSE_TICKS;
}

export function armNuke(level) {
  if (level.nuke || level.result) return false;
  const targets = level.crew.filter(agent => ['walk', 'build', 'block', 'fall', 'armed', 'fuse', 'dig', 'tunnel'].includes(agent.role));
  if (!targets.length) return false;
  targets.sort((a, b) => b.x - a.x || a.id - b.id);
  targets.forEach((agent, i) => { agent.blastAt ??= level.tick + FUSE_TICKS + i * STAGGER_TICKS; });
  level.nuke = true;
  return true;
}

/** A blast affects the detonating character and the terrain, not nearby characters. */
export function detonate(level, agent, emit) {
  level.craters.push(makeCrater(agent, level.tick));
  agent.role = 'lost';
  level.lost++;
  emit?.('blast', agent.id);
}
