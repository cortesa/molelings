import { paintUmbrella } from './umbrella.js';
import { SPRITE_SHEETS } from './sprites.js';

export const SKILL_ART_WIDTH = 28;
export const SKILL_ART_HEIGHT = 18;

const TURN_ARROW = [
  '.....###.',
  '.......#.',
  '.......#.',
  '..#....#.',
  '.##...##.',
  '########.',
  '.##......',
  '..#......',
];

const SPARK = [
  '....#....',
  '.#..#..#.',
  '..#.#.#..',
  '...###...',
  '####.####',
  '...###...',
  '..#.#.#..',
  '.#..#..#.',
  '....#....',
];

const dim = color => {
  const values = color.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16));
  const luma = values[0] * .28 + values[1] * .6 + values[2] * .12;
  return '#' + values.map(value => Math.round(.48 * luma + .18 * value + 9).toString(16).padStart(2, '0')).join('');
};

const sprites = {
  swim: SPRITE_SHEETS.swim[1],
  build: SPRITE_SHEETS.build[1],
  block: SPRITE_SHEETS.block[0],
  blast: SPRITE_SHEETS.walk[0],
  dig: SPRITE_SHEETS.dig[2],
  umbrella: SPRITE_SHEETS.fall[0],
  tunnel: SPRITE_SHEETS.tunnel[2],
  climb: SPRITE_SHEETS.climb[0],
  mine: SPRITE_SHEETS.mine[2],
};
const mutedSprites = Object.fromEntries(Object.entries(sprites).map(([skill, pixels]) => [
  skill, pixels.map(({ color, ...point }) => ({ ...point, color: dim(color) })),
]));

const warm = (muted, hot = false) => muted ? '#776445' : hot ? '#f8944f' : '#ffc76d';
const pattern = (rows, flicker = false) => (draw, muted) =>
  rows.forEach((row, dy) => [...row].forEach((pixel, dx) => {
    if (pixel === '#') draw(warm(muted, flicker && dy % 2), 17 + dx, 5 + dy);
  }));
const glyph = boxes => (draw, muted) => {
  for (const box of boxes) draw(warm(muted), ...box);
};
const decorations = {
  swim(draw, muted) {
    for (let i = 0; i < 3; i++) draw(muted ? '#526869' : '#69ded7', 16 + i * 4, 10 + i % 2, 4);
  },
  build(draw, muted) {
    for (let i = 0; i < 4; i++) {
      draw(muted ? '#777071' : '#c4cbd0', 15 + i * 2, 14 - i * 2, 5);
      draw(muted ? '#494445' : '#617780', 15 + i * 2, 15 - i * 2, 5);
    }
  },
  block: pattern(TURN_ARROW),
  blast: pattern(SPARK, true),
  dig: glyph([[21, 4, 2, 8], [19, 9, 6, 2], [20, 11, 4], [21, 12, 2]]),
  umbrella: (draw, muted) => paintUmbrella(draw, 20, 6, muted),
  climb: glyph([[20, 5, 2, 10], [19, 6, 4], [18, 7, 6], [17, 8, 8]]),
  mine: glyph([[16, 7, 3, 2], [19, 9, 3, 2], [22, 11, 3, 2], [23, 13, 3], [25, 10, 1, 3]]),
  tunnel: glyph([[15, 8, 9, 2], [21, 6, 3], [21, 11, 3], [24, 7, 1, 4], [25, 8, 1, 2]]),
};

/** Small pictograms use the same bespoke topillos as the playable board. */
export function paintSkillArt(rect, skill, x, y, muted) {
  const pixels = (muted ? mutedSprites : sprites)[skill];
  if (!pixels) return false;
  const draw = (color, dx, dy, w = 1, h = 1) => rect(color, x + dx, y + dy, w, h);
  draw(muted ? '#20191a' : '#1f2624', 0, 0, SKILL_ART_WIDTH, SKILL_ART_HEIGHT);
  draw(muted ? '#493d3b' : '#5a756b', 1, SKILL_ART_HEIGHT - 2, SKILL_ART_WIDTH - 2, 1);
  for (const { color, x: sx, y: sy } of pixels) draw(color, 2 + sx, 1 + sy);
  decorations[skill]?.(draw, muted);
  return true;
}
