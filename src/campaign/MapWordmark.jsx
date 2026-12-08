import React from 'react';
import { GAME_NAME } from '../i18n/index.js';
import { sampleLevelTerrain } from '../game/cave.js';
import { WORLD_LEVELS } from '../game/levels.js';

const glyphs = {
 M: ['###......###','####....####','#####..#####','.##########.','.##########.','.###.##.###.','.###....###.','.###....###.','####....####','####....####'],
 O: ['..######..','.########.','###....###','###....###','###....###','###....###','###....###','###....###','.########.','..######..'],
 L: ['######....','######....','.###......','.###......','.###......','.###......','.###......','.###...###','##########','##########'],
 E: ['##########','##########','.###......','.###......','.#######..','.#######..','.###......','.###......','##########','##########'],
 I: ['######','######','.####.','.####.','.####.','.####.','.####.','.####.','######','######'],
 N: ['####...####','#####..####','.#####.###.','.#########.','.#########.','.###.#####.','.###..####.','.###...###.','####...###.','####....##.'],
 G: ['..#######.','.#########','###....###','###.......','###.......','###..#####','###..#####','###....###','.#########','..######..'],
 S: ['..#######.','.#########','###....###','###.......','.#######..','..#######.','.......###','###....###','#########.','.#######..'],
};
// Bow the baseline like the cover, in whole pixels, without rotating the glyphs.
const arch = [2, 1, 1, 0, 0, 0, 1, 1, 2];
const pixels = [];
let cursor = 1;
for (const [index, ch] of [...GAME_NAME.toUpperCase()].entries()) {
  const offset = arch[index] ?? 0;
  const shape = glyphs[ch];
  shape.forEach((row, y) => [...row].forEach((value, x) => {
    if (value === '#') pixels.push([cursor + x, y + 1 + offset, y]);
  }));
  cursor += shape[0].length + 2;
}
const glyphPath = (dy = 0) => pixels.map(([x,y]) => `M${x} ${y + dy}h1v1h-1z`).join('');
const cave = WORLD_LEVELS.find(({id}) => id === 'cave').levels[0];
const rock = sampleLevelTerrain(cave);
// A continuous patch below the walkable surface of the first Cave level.
const floor = cave.platforms[0];
const rockLayers = new Map();
for (const [x, y, glyphRow] of pixels) {
  const sample = rock(floor.start + 28 + x, floor.y + 13 + y) ?? '#9c6247';
  const rgb = [1, 3, 5].map(i => parseInt(sample.slice(i, i + 2), 16));
  const color = glyphRow === 0 ? '#dba578'
    : `rgb(${rgb.map((v, i) => Math.round(v * .80 + [255, 205, 151][i] * .20)).join(',')})`;
  rockLayers.set(color, (rockLayers.get(color) ?? '') + `M${x} ${y}h1v1h-1z`);
}

export function MapWordmark() {
  return <svg className="map-wordmark" aria-hidden="true" focusable="false"
    shapeRendering="crispEdges" viewBox={`0 0 ${cursor} ${12 + Math.max(...arch)}`}>
    <path d={glyphPath(1)} fill="#784c38" />
    {[...rockLayers].map(([color, d]) => <path key={color} fill={color} d={d} />)}
  </svg>;
}
