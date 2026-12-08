import { waterlineAt, waterSurface } from '../water.js';
import { hash } from './noise.js';

export const FLOODED_THEME = {
  rock: ['#0c1826', '#142837', '#1b3947', '#284e55', '#3a6260', '#4b746c', '#62837b', '#78968a', '#9cb2a0'],
  moss: ['#235f58', '#29776b', '#479384', '#75aea0'],
  shade: '#102531',
  backdrop: ['#061620', '#081e28', '#0a242e', '#0d3036', '#143940', '#1b474c', '#205253', '#29605b', '#316e61'],
};

export function basaltPixel(x, y, layer, seed) {
  const face = y - layer.y;
  if (!face) return '#acbdba';
  const seam = (x + (y >> 1)) % 8;
  if (seam === 0 || (face > 3 && (y + ((x / 8) | 0)) % 9 === 0)) return '#142027';
  return ['#324048', '#424f55', '#55666b'][Math.floor(hash(x >> 2, y >> 2, seed) * 3)];
}

export function paintWater(rect, level, visualTick) {
  for (const zone of level.definition.water ?? []) {
    const y = waterlineAt(zone, level.tick);
    const width = zone.right - zone.left;
    rect('rgba(17, 119, 142, .46)', zone.left, y, width, level.height - y);
    rect('rgba(84, 224, 214, .51)', zone.left, y, width, 1);
    const phase = Math.floor(visualTick / 12);
    for (let x = zone.left + 2, i = 0; x < zone.right - 2; x += 11, i++) {
      const offset = (phase + i * 3) % 7;
      const at = x + offset;
      if (at < zone.right) rect(i % 2 ? '#a7f1df' : '#50afa9', at, y, Math.min(3, zone.right - at), 1);
      const depth = 4 + (i * 13 + phase) % 23;
      if (at < zone.right && y + depth < level.height) rect('rgba(98, 188, 184, .44)', at, y + depth, 1, 1);
    }
  }
}

export function paintSplashes(rect, level) {
  for (const agent of level.crew) {
    if (agent.role !== 'walk' && agent.role !== 'swim') continue;
    const edge = waterSurface(level, agent.x);
    if (edge === null || agent.y <= edge) continue;
    const swim = agent.role === 'swim';
    const beat = (level.tick + agent.id * 3) % (swim ? 13 : 11);
    if (!swim && beat > 5) continue;
    const x = Math.floor(agent.x) - agent.dir * (swim ? 6 : 3);
    const y = edge - (swim ? beat % 3 : Math.min(beat, 5 - beat) + 1);
    rect('#b9f1e7', x - agent.dir * (beat >> 1), y, 1, 1);
    rect('#79cfc9', x - agent.dir * beat, edge + 1, swim ? 4 : 2, 1);
    if (!swim && beat < 4) rect('#d7ffec', x + agent.dir * 4, y - 1, 1, 1);
  }
}
