// The cave fixtures mark real inlet/outlet cells; water itself is drawn from
// the shared collision grid and never added by this decoration.
export function paintLiquidFixtures(rect, { liquidInlets, liquidOutlets }) {
  for (const { x, y, width } of liquidInlets ?? []) {
    const stone = '#244750', face = '#3d6366', edge = '#638a83', shadow = '#142e39';
    for (let py = 9; py < y - 3; py++) {
      const t = (py - 9) / (y - 12);
      const half = Math.max(2, 10 - Math.floor(8 * t) + (py % 7 < 2 ? 1 : 0));
      const bend = Math.floor((1 - t) * 4);
      const left = x - half - bend;
      rect(shadow, left - 1, py, width + 2 * half + 2, 1);
      rect(stone, left, py, width + 2 * half, 1);
      if (py % 9 < 5) rect(face, left + 1, py, 1, 1);
      if (py % 13 < 3) rect('#34575d', x + half - bend, py, 1, 1);
    }
    rect(stone, x - 5, y - 5, width + 10, 3);
    rect(face, x - 4, y - 4, width + 7, 1);
    rect(edge, x - 4, y - 3, 3, 1);
    rect(stone, x - 3, y - 2, width + 6, 2);
    rect(shadow, x - 10, y - 10, width + 21, 5);
    rect(stone, x - 8, y - 11, width + 16, 5);
    rect(face, x - 9, y - 8, width + 17, 3);
    rect(stone, x - 6, y - 5, width + 12, 3);
    rect(face, x - 4, y - 3, width + 8, 2);
    rect(edge, x - 6, y - 8, 7, 1);
    rect(edge, x + width + 2, y - 6, 4, 1);
    rect(shadow, x - 1, y - 2, width + 2, 2);
    rect('#76bfbd', x, y - 1, width, 1);
  }
  for (const { x, y, width } of liquidOutlets ?? []) {
    rect('#14242c', x, y - 2, width, 3);
    rect('#547879', x, y - 2, width, 1);
    for (let dx = 1; dx < width; dx += 4) rect('#375960', x + dx, y - 1, 1, 2);
  }
}
