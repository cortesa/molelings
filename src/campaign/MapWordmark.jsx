import React from 'react';
import { GAME_NAME } from '../i18n/index.js';
import { sampleLevelTerrain } from '../game/cave.js';
import { WORLD_LEVELS } from '../game/levels.js';
import { WordmarkMoles } from './WordmarkMoles.jsx';

// The letter silhouettes and their stone share one native pixel grid.
const shapes = {
  M: [36, '0,0 8,0 8,4 11,4 11,8 14,8 14,13 17,13 17,17 20,17 20,13 23,13 23,8 26,8 26,4 29,4 29,0 36,0 36,45 24,45 24,36 27,36 27,21 24,21 24,26 20,26 20,30 16,30 16,26 12,26 12,21 9,21 9,36 12,36 12,45 0,45'],
  O: [30, '7,0 23,0 23,2 26,2 26,5 28,5 28,8 30,8 30,37 28,37 28,40 26,40 26,43 23,43 23,45 7,45 7,43 4,43 4,40 2,40 2,37 0,37 0,8 2,8 2,5 4,5 4,2 7,2', '11,9 19,9 19,11 21,11 21,34 19,34 19,36 11,36 11,34 9,34 9,11 11,11'],
  L: [30, '0,0 17,0 17,8 13,8 13,36 22,36 22,31 30,31 30,45 0,45 0,37 3,37 3,8 0,8'],
  E: [30, '0,0 30,0 30,9 12,9 12,18 24,18 24,26 12,26 12,36 30,36 30,45 0,45 0,37 3,37 3,8 0,8'],
  I: [18, '0,0 18,0 18,9 14,9 14,36 18,36 18,45 0,45 0,36 4,36 4,9 0,9'],
  N: [33, '0,0 11,0 11,4 14,4 14,9 17,9 17,14 20,14 20,19 23,19 23,24 25,24 25,8 22,8 22,0 33,0 33,45 24,45 24,41 21,41 21,36 18,36 18,31 15,31 15,26 12,26 12,21 9,21 9,37 12,37 12,45 0,45'],
  G: [30, '7,0 25,0 25,2 28,2 28,5 30,5 30,13 21,13 21,10 19,10 19,8 11,8 11,10 9,10 9,35 11,35 11,37 19,37 19,35 21,35 21,28 16,28 16,20 30,20 30,40 28,40 28,43 25,43 25,45 7,45 7,43 4,43 4,40 2,40 2,37 0,37 0,8 2,8 2,5 4,5 4,2 7,2'],
  S: [30, '6,0 25,0 25,2 28,2 28,5 30,5 30,13 21,13 21,9 11,9 11,11 9,11 9,16 11,16 11,18 23,18 23,20 26,20 26,23 29,23 29,26 30,26 30,37 28,37 28,41 25,41 25,43 22,43 22,45 4,45 4,43 1,43 1,40 0,40 0,32 9,32 9,36 19,36 19,34 21,34 21,29 19,29 19,27 7,27 7,25 4,25 4,22 1,22 1,19 0,19 0,8 2,8 2,5 4,5 4,2 6,2'],
};
const arch = [9, 5, 5, 0, 0, 0, 5, 5, 9];
const grassHeadroom = 3, shadowDepth = 4;
const artHeight = grassHeadroom + 45 + Math.max(...arch) + shadowDepth;
const parse = str => str.split(' ').map(p => p.split(',').map(Number));
const contains = (polygon, x, y) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xa, ya] = polygon[i], [xb, yb] = polygon[j];
    if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
};
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;
const tops = [];
const runs = [];
const starts = new Map();
let cursor = 3;
for (const [index, ch] of [...GAME_NAME.toUpperCase()].entries()) {
  const offset = (arch[index] ?? 0) + grassHeadroom;
  if (!starts.has(ch)) starts.set(ch, cursor);
  const [width, outlines, cutout] = shapes[ch];
  const firstL = ch === 'L' && index === GAME_NAME.toUpperCase().indexOf('L');
  const stairs = '13,36 20,36 20,35 21,35 21,34 22,34 22,33 23,33 23,32 24,32 24,31 30,31';
  const outline = parse(firstL ? outlines.replace('13,36 22,36 22,31 30,31', stairs) : outlines);
  const hole = cutout ? parse(cutout) : null;
  const fills = (x, y) => contains(outline, x + .5, y + .5) && (!hole || !contains(hole, x + .5, y + .5));
  for (let y = 0; y < 45; y++) {
    for (let x = 0; x < width;) {
      if (!fills(x, y)) { x++; continue; }
      let end = x + 1;
      while (end < width && fills(end, y)) end++;
      runs.push([cursor + x, y + offset, end - x]);
      for (let covered = x; covered < end; covered++) tops[cursor + covered] ??= y + offset;
      x = end;
    }
  }
  cursor += width + 6;
}
// Use the contour as the floor: the top bar of S and the foot of the first L.
const perch = (ch, column) => {
  const x = starts.get(ch) + column;
  return { x, y: tops[x] };
};
const blockerPerch = perch('S', 15);
// Walk the contour itself so each foot position meets the stair underneath.
export const WALKER_ROUTE = Array.from({ length: 12 }, (_, i) => perch('L', 28 - i));
const glyphPath = (dy = 0) => runs.map(([x, y, w]) => rect(x, y + dy, w, 1)).join('');
const cave = WORLD_LEVELS.find(({id}) => id === 'cave').levels[0];
const floor = cave.platforms[0];
// A strip below the walkable surface of the first Cave level, without moss.
// Sample more source rock across the same title, keeping hard pixel edges.
const grainScale = .8;
const patchWidth = 200, patchHeight = Math.ceil(artHeight / grainScale);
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
const moss = [...new Set(cave.platforms.flatMap(platform =>
  Array.from({ length: platform.end - platform.start }, (_, n) =>
    rock(platform.start + n, platform.y))))
].filter(tone => {
  if (!tone) return false;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16));
  return g > r && g > b;
});
const mossLayers = new Map();
for (let start = 0; start < tops.length;) {
  const y = tops[start];
  let end = start + 1;
  while (end < tops.length && tops[end] === y) end++;
  if (Number.isFinite(y) && end - start >= 5 && moss.length) {
    // Replace the bright lip with an unbroken grass edge; vary just the blades.
    for (let x = start; x < end; x++) {
      const grain = (x * 29 + y * 71 + x * x * 7) % 17;
      const atEnd = x === start || x === end - 1;
      const h = atEnd || grain > 13 ? 0 : grain < 3 ? 3 : grain < 8 ? 2 : 1;
      const color = moss[(x + h) % moss.length];
      mossLayers.set(color, (mossLayers.get(color) ?? '') +
        rect(x, y - h, 1, h + 1));
    }
  }
  start = end;
}

export function MapWordmark({ className = "map-wordmark", animate = true } = {}) {
  // Include just enough headroom for the tallest blades at the heading inset.
  const textureId = React.useId();
  return <svg className={className} aria-hidden="true" focusable="false"
    shapeRendering="crispEdges"
    viewBox={`0 0 ${cursor} ${artHeight}`}>
    <defs>
      <pattern id={textureId} patternUnits="userSpaceOnUse" width={patchWidth} height={patchHeight}
        patternTransform={`scale(${grainScale})`}>
        {[...rockLayers].map(([tone, d]) => <path key={tone} fill={litRock(tone)} d={d} />)}
      </pattern>
    </defs>
    <path d={glyphPath(shadowDepth)} fill="#784c38" />
    <path d={glyphPath()} fill={`url(#${textureId})`} />
    {[...mossLayers].map(([color, d]) => <path key={color} fill={color} d={d} />)}
    {animate && <WordmarkMoles blocker={blockerPerch} walkerRoute={WALKER_ROUTE} />}
  </svg>;
}
