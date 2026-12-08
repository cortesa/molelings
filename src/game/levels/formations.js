// A narrow shelf of fractured rock plugs a downhill passage. Opening it does
// not require climbing out of both sides of the blast crater.
const CRACKED_ROCK_PROFILE = [-5, -6, -6];
export const CRACKED_ROCK_WIDTH = CRACKED_ROCK_PROFILE.length;
export const crackedRock = (x, y) => CRACKED_ROCK_PROFILE.map((offset, i) => ({
  start: x + i, end: x + i + 1, y: y + offset, fractured: true,
}));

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
