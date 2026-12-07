import { WIDTH, HEIGHT, firstEligible } from './engine.js';
import { BUILD_ZONE_START, GAP, EXIT, PLATFORMS, stairRects } from './terrain.js';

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
  rect('#11152d', 0, 0, WIDTH, HEIGHT);
  rect('#171c38', 0, 29, WIDTH, 127);
  rect('#242041', 0, 70, WIDTH, 86);
  for (let i = 0; i < 62; i++) {
    const x = (i * 43 + 17) % WIDTH;
    const y = (i * 29 + 7) % 91;
    rect(i % 7 === 0 ? '#99a8bd' : '#41496c', x, y, i % 7 === 0 ? 2 : 1, 1);
  }
  rect('#374161', 246, 21, 21, 2);
  rect('#59627b', 251, 17, 15, 2);
  rect('#9ca9a2', 254, 19, 13, 11);
  rect('#9ca9a2', 250, 22, 21, 5);
  rect('#657384', 260, 20, 7, 5);
  rect('#657384', 252, 25, 4, 3);

  for (let i = 0; i < 32; i++) {
    const x = i * 10, peak = 76 + Math.abs((i * 19) % 39 - 20);
    rect('#2a2847', x, peak, 10, HEIGHT - peak);
    rect('#22233e', x, peak + 19, 10, HEIGHT - peak - 19);
  }
  for (const { start, end, y } of PLATFORMS) {
    rect('#644034', start, y, end - start, HEIGHT - y);
    rect('#8c5937', start, y, end - start, 13);
    rect('#dcad61', start, y, end - start, 2);
    rect('#dffd74', start, y - 1, end - start, 1);
    const detail = (color, x, yy, w, h) => {
      const clipped = Math.min(w, end - x);
      if (clipped > 0) rect(color, x, yy, clipped, h);
    };
    for (let x = start; x < end; x += 8) {
      const n = Math.floor(x / 8);
      detail('#829845', x, y + 2, 4, 2 + n % 3);
      detail('#3f2a32', x + 1, y + 17 + n * 11 % 19, 5, 2);
      detail('#a16b41', x + 3, y + 8 + n * 7 % 17, 3, 2);
      if (y + 60 < HEIGHT) detail('#51323a', x + 2, y + 42 + n * 9 % 27, 4, 3);
    }
  }
  rect('#1a1725', GAP[0], 149, GAP[1] - GAP[0], 7);
  for (let x = GAP[0] + 1; x < GAP[1] - 2; x += 5) {
    rect('#b64b48', x, 152 + (level.tick + x) % 3, 3, 2);
  }

  // Entrance and exit are composed from pixel rectangles, with no external sprites.
  rect('#343f64', 17, 98, 21, 18);
  rect('#777e9e', 15, 96, 25, 3);
  rect('#11182b', 22, 101, 12, 15);
  rect('#b88756', 18, 98, 2, 18);
  rect('#b88756', 36, 98, 2, 18);
  const exitY = EXIT.y;
  rect('#474371', 278, exitY - 23, 21, 23);
  rect('#9182ae', 281, exitY - 27, 15, 4);
  rect('#b2a1c8', 284, exitY - 29, 9, 2);
  rect('#ffe995', 284, exitY - 18, 9, 18);
  rect('#ffaf58', 284, exitY - 13, 2, 13);
  rect('#6b547e', 277, exitY - 3, 24, 3);
  rect('#ffe995', 296, exitY - 22, 2, 2 + Math.floor(level.tick / 20) % 2);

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
