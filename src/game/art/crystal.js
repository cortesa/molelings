import { hash } from './noise.js';

export const CRYSTAL_THEME = {
  backdrop: ['#080e23', '#0d1530', '#131b3d', '#192448', '#202c56', '#273563', '#2c3c6b', '#334576', '#3a4e7e'],
  rock: ['#1a1733', '#262040', '#322a54', '#403662', '#504478', '#66568a', '#7b699e', '#917cb1', '#a58dc6'],
  moss: ['#39445d', '#4b5c76', '#5b7391', '#718caa'],
  shade: '#16152d',
};

// Veins have sharp facets and pale edges; purple stone is ordinary terrain.
export function crystalPixel(x, y, layer, seed) {
  const depth = y - layer.y;
  if (depth === 0) return '#b8fff6';
  const facet = ((x * 3 - y + seed) % 23 + 23) % 23;
  if (facet === 0 || (depth < 14 && facet === 14)) return '#85f7ed';
  if (facet === 1 || facet === 13) return '#4086aa';
  if (hash(Math.floor(x / 2), y, seed) > .97) return '#9cdfff';
  return facet < 8 ? '#50b5c8' : facet < 14 ? '#307395' : '#244d77';
}
