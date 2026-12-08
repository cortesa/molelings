import { hash, noise } from './noise.js';

// The cool, narrow palette keeps the backdrop separate from the warm, solid rock.
// Colors are fully opaque: the low contrast is baked into the artwork.
export const BACKDROP_PALETTE = [
  '#0e0c17', '#131020', '#181326', '#1d172b',
  '#221b33', '#252039', '#29253f', '#2c2a43', '#303047',
];
const PIXEL = 3;
const COLUMNS = [
  // normalized position, width, reach from ceiling, reach from floor
  [.08, .11, .55, .42],
  [.27, .08, .31, .19],
  [.46, .06, .48, .24],
  [.68, .10, .38, .36],
  [.88, .10, .55, .40],
];
const clamp = (value, min, max) => Math.min(max, Math.max(value, min));

function formations(x, seed) {
  return COLUMNS.flatMap(([center, span, top, bottom], i) => {
    const shift = (hash(i, 3, seed) - .5) * .046;
    const c = center + shift;
    return [
      { hit: Math.abs(x - c) / span, reach: top },
      { hit: Math.abs(x - c - .04) / (span * 1.15), reach: -bottom },
    ];
  }).filter(({ hit }) => hit < 1).map(({ hit, reach }) => ({
    reach: Math.abs(reach) * (1 - hit) ** 1.55,
    top: reach > 0,
    shade: .95 + .9 * hit,
  }));
}

/** Paint an illustrated chamber behind the physics mask: fog, scalloped vault and stone silhouettes. */
export function createBackdrop(width, height, seed, palette = BACKDROP_PALETTE) {
  const tilesWide = Math.ceil(width / PIXEL), tilesHigh = Math.ceil(height / PIXEL);
  const texture = Array.from({ length: tilesWide }, (_, col) => {
    const x = col * PIXEL, u = (x + 1.5) / width;
    const shapes = formations(u, seed);
    return Array.from({ length: tilesHigh }, (_, row) => {
      const y = row * PIXEL, v = (y + 1.5) / height;
      const wobble = (noise(x, y, 16, seed + 52) - .5);
      const streak = noise(x * 1.5 + y * .19, y * .26, 19, seed + 62) - .5;
      const dust = noise(x, y, 8, seed + 65) - .5;
      const glowX = .58 + (hash(9, 0, seed) - .5) * .14;
      const haze = Math.exp(-((u - glowX) ** 2 * 11 + (v - .43) ** 2 * 10));
      const vault = Math.abs(v - (.43 + wobble * .095)) * (1.25 + .8 * Math.abs(u - .5));
      const silhouettes = shapes.reduce((shade, shape) => {
        const d = shape.top ? v : 1 - v;
        const edge = clamp((shape.reach - d - wobble * .08 + .052) / .12, 0, 1);
        return Math.max(shade, shape.shade * edge * edge * (3 - 2 * edge));
      }, 0);
      // Soft diagonal rock bands show depth instead of reading as walkable ledges.
      const strata = Math.sin(v * 26 + u * 4 + wobble * 1.8) * .53;
      const idx = Math.round(3.9 + haze * 3.1 - vault * 2.4 - silhouettes +
        wobble * 2.8 + streak * 2.3 + dust * .62 + strata);
      return palette[clamp(idx, 0, palette.length - 1)];
    });
  });
  return (x, y) => texture[Math.floor(x / PIXEL)][Math.floor(y / PIXEL)];
}
