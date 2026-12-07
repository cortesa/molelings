// A narrow shelf of fractured rock plugs a downhill passage. Opening it does
// not require climbing out of both sides of the blast crater.
export const crackedRock = (x, y) => [
  { start: x, end: x + 3, y: y - 5 },
  { start: x + 3, end: x + 8, y: y - 6 },
  { start: x + 8, end: x + 10, y: y - 4 },
].map(segment => ({ ...segment, fractured: true }));

// Chipped overhangs share their underside data with the excavation engine.
export function suspended(segments, bottom, salt) {
  return segments.flatMap(segment => {
    const runs = [];
    for (let x = segment.start; x < segment.end; x++) {
      const col = x - x % 2;
      const y = bottom + Math.round(1.7 * Math.sin((col + salt) / 7) + 1.2 * Math.sin((col + salt * 2) / 3));
      const prev = runs.at(-1);
      if (prev?.bottom === y) prev.end++;
      else runs.push({ start: x, end: x + 1, y: segment.y, bottom: y });
    }
    return runs;
  });
}
