import { WIDTH, HEIGHT, firstEligible } from './engine.js';
import { BUILD_ZONE_START, GAP, stairRects } from './terrain.js';
import { paintCave, paintPortals } from './cave.js';

const sprite = [
  '  gggg  ',
  ' gggggg ',
  '  sgs   ',
  '  sss   ',
  '  bbb   ',
  ' sb b   ',
  '  bbbb  ',
  '   bb   ',
  '  w  w  ',
];
const colors = { g: '#71ef4e', s: '#ffcf9c', b: '#446ff5', w: '#c4e7fd' };

export function paint(ctx, level, tool) {
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  paintCave(ctx, WIDTH, HEIGHT);
  paintPortals(rect, level.tick);

  if (tool === 'build' && level.tools.build && !level.result) {
    rect('#b9e768', BUILD_ZONE_START, 113, GAP[0] - BUILD_ZONE_START, 1);
    rect('#e1ff9d', GAP[0] - 4, 111, 4, 1);
  }
  for (const slab of stairRects(level.stairs)) rect('#aeb2b6', ...slab);
  const target = firstEligible(level, tool);
  for (const a of level.crew) {
    if (a.role === 'block') rect('#f2cf66', a.x - 4, a.y - 17, 8, 2);
    if (a === target) {
      rect('#c4ee61', a.x - 7, a.y - 13, 4, 1);
      rect('#c4ee61', a.x + 4, a.y - 13, 4, 1);
      rect('#c4ee61', a.x - 7, a.y + 2, 4, 1);
      rect('#c4ee61', a.x + 4, a.y + 2, 4, 1);
    }
    const stride = a.role === 'block' ? 0 : (Math.floor(level.tick / 7) + a.id) % 2;
    sprite.forEach((row, y) => [...row].forEach((c, i) => {
      if (!colors[c]) return;
      const x = a.dir === 1 ? i : 7 - i;
      rect(a.role === 'build' && c === 'b' ? '#ef9d4e' : colors[c], a.x - 4 + x, a.y - 10 + y + (y === 8 && i > 4 ? stride : 0), 1, 1);
    }));
  }
}
