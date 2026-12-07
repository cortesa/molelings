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
  build: SPRITE_SHEETS.build[1],
  block: SPRITE_SHEETS.block[0],
  blast: SPRITE_SHEETS.walk[0],
  dig: SPRITE_SHEETS.dig[2],
  umbrella: SPRITE_SHEETS.fall[0],
  tunnel: SPRITE_SHEETS.tunnel[2],
};
const mutedSprites = Object.fromEntries(Object.entries(sprites).map(([skill, pixels]) => [
  skill, pixels.map(({ color, ...point }) => ({ ...point, color: dim(color) })),
]));

/** Small pictograms use the same bespoke topillos as the playable board. */
export function paintSkillArt(rect, skill, x, y, muted) {
  const pixels = (muted ? mutedSprites : sprites)[skill];
  if (!pixels) return false;
  const draw = (color, dx, dy, w = 1, h = 1) => rect(color, x + dx, y + dy, w, h);
  draw(muted ? '#20191a' : '#1f2624', 0, 0, SKILL_ART_WIDTH, SKILL_ART_HEIGHT);
  draw(muted ? '#493d3b' : '#5a756b', 1, SKILL_ART_HEIGHT - 2, SKILL_ART_WIDTH - 2, 1);
  for (const { color, x: sx, y: sy } of pixels) draw(color, 2 + sx, 1 + sy);
  if (skill === 'build') {
    for (let i = 0; i < 4; i++) {
      draw(muted ? '#777071' : '#c4cbd0', 15 + i * 2, 14 - i * 2, 5);
      draw(muted ? '#494445' : '#617780', 15 + i * 2, 15 - i * 2, 5);
    }
  } else if (skill === 'tunnel') {
    const ink = muted ? '#776445' : '#ffc76d';
    draw(ink, 15, 8, 9, 2);
    draw(ink, 21, 6, 3);
    draw(ink, 21, 11, 3);
    draw(ink, 24, 7, 1, 4);
    draw(ink, 25, 8, 1, 2);
  } else if (skill === 'umbrella') {
    paintUmbrella(draw, 20, 6, muted);
  } else if (skill === 'dig') {
    const ink = muted ? '#776445' : '#ffc76d';
    draw(ink, 21, 4, 2, 8);
    draw(ink, 19, 9, 6, 2);
    draw(ink, 20, 11, 4);
    draw(ink, 21, 12, 2);
  } else {
    (skill === 'blast' ? SPARK : TURN_ARROW).forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel === '#') draw(muted ? '#776445' : skill === 'blast' && dy % 2 ? '#f8944f' : '#ffc76d', 17 + dx, 5 + dy);
    }));
  }
  return true;
}
