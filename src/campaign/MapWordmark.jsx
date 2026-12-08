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
// Keep the grain independent of the letter pixels. These subdivisions make
// each sampled terrain pixel about 2 screen pixels at desktop size.
const grainX = 3, grainY = 5;
const artHeight = 11 + Math.max(...arch);
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;
const glyphPath = (dy = 0) => pixels.map(([x, y]) =>
  rect(x * grainX, (y + dy) * grainY, grainX, grainY)).join('');
const bevelPath = pixels.filter(([, , row]) => row === 0)
  .map(([x, y]) => rect(x * grainX, y * grainY, grainX, 1)).join('');
const cave = WORLD_LEVELS.find(({id}) => id === 'cave').levels[0];
const floor = cave.platforms[0];
// A strip below the walkable surface of the first Cave level, without moss.
const patchWidth = 180, patchHeight = artHeight * grainY;
const patchTop = floor.y + 9;
const rock = sampleLevelTerrain(cave, patchTop + patchHeight);
const sample = (x, y) => rock(floor.start + 26 + x, patchTop + y) ?? '#9c6247';
const rockLayers = new Map();
for (let y = 0; y < patchHeight; y++) {
  for (let x = 0; x < patchWidth;) {
    const tone = sample(x, y);
    let next = x + 1;
    while (next < patchWidth && sample(next, y) === tone) next++;
    rockLayers.set(tone, (rockLayers.get(tone) ?? '') + rect(x, y, next - x, 1));
    x = next;
  }
}
function litRock(tone) {
  const rgb = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16));
  return `rgb(${rgb.map((v, i) => Math.round(v * .76 + [255, 205, 151][i] * .24)).join(',')})`;
}

// Grow moss only on horizontal ledges that are exposed from above.
const tops = Array(cursor).fill(Infinity);
for (const [x, y] of pixels) tops[x] = Math.min(tops[x], y);
const moss = [...new Set(cave.platforms.flatMap(platform =>
  Array.from({ length: platform.end - platform.start }, (_, n) =>
    rock(platform.start + n, platform.y))))
].filter(tone => {
  if (!tone) return false;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16));
  return g > r && g > b;
});
const mossLayers = new Map();
const grassHeadroom = 3;
for (let start = 0; start < tops.length;) {
  const y = tops[start];
  let end = start + 1;
  while (end < tops.length && tops[end] === y) end++;
  if (Number.isFinite(y) && end - start >= 3 && moss.length) {
    for (let x = start * grainX + 1; x < end * grainX - 1; x++) {
      const grain = (x * 29 + y * 71 + x * x * 7) % 17;
      if (grain > 12) continue;
      const h = grain < 2 ? 3 : grain < 7 ? 2 : 1;
      const color = moss[(x + h) % moss.length];
      mossLayers.set(color, (mossLayers.get(color) ?? '') +
        rect(x, y * grainY - h, 1, h + 1));
    }
  }
  start = end;
}

export function MapWordmark() {
  // Include just enough headroom for the tallest blades at the heading inset.
  const textureId = React.useId();
  return <svg className="map-wordmark" aria-hidden="true" focusable="false"
    shapeRendering="crispEdges" preserveAspectRatio="none"
    viewBox={`0 ${grainY - grassHeadroom} ${cursor * grainX} ${artHeight * grainY + grassHeadroom}`}
    style={{ aspectRatio: `${cursor} / ${(artHeight + grassHeadroom / grainY) * 1.5}` }}>
    <defs>
      <pattern id={textureId} patternUnits="userSpaceOnUse" width={patchWidth} height={patchHeight}>
        {[...rockLayers].map(([tone, d]) => <path key={tone} fill={litRock(tone)} d={d} />)}
      </pattern>
    </defs>
    <path d={glyphPath(1)} fill="#784c38" />
    <path d={glyphPath()} fill={`url(#${textureId})`} />
    <path d={bevelPath} fill="#dba578" />
    {[...mossLayers].map(([color, d]) => <path key={color} fill={color} d={d} />)}
  </svg>;
}
