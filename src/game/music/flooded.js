const CHORDS = [[43, 55, 58, 62], [39, 55, 58, 65], [46, 57, 62, 65], [41, 53, 60, 63]];
const DROPS = [[0, 74], [5, 70], [9, 67], [15, 72]];
export const FLOODED_STEP_SECONDS = 60 / 89 / 4;

export const FLOODED_SCORE = Array.from({ length: 128 }, (_, step) => {
  const bar = Math.floor(step / 16);
  const pos = step % 16;
  const [bass, ...chord] = CHORDS[bar % CHORDS.length];
  const events = [];
  const play = (layer, instrument, note, length, volume, delay = 0) => {
    events.push({ layer, instrument, note, length: length * FLOODED_STEP_SECONDS, volume, delay: delay * FLOODED_STEP_SECONDS });
  };
  if (pos === 0) {
    chord.forEach((note, i) => play('theme', 'pad', note, 16, .035, i * .2));
    play('theme', 'sub', bass - 7, 8, .075);
  }
  const drop = DROPS.find(([beat]) => beat === pos);
  if (drop) {
    const n = drop[1] + (bar % 4 === 1 ? 3 : 0);
    play('theme', 'glass', n, 2, .08);
    play('theme', 'echo', n - 12, 4, .037, 2.4);
    play('rest', 'echo', n, 4, .02, 4.5);
  }
  if ([0, 6, 10].includes(pos)) play('action', 'bass', bass + (pos === 6 ? 7 : 0), 3, .11);
  if (pos === 0 || pos === 10) play('action', 'kick', 40, 1.5, .15);
  if (pos === 6 || pos === 14) play('action', 'snare', 0, .7, .08);
  if (pos % 4 === 2) play('action', 'hat', 0, .5, .043);
  return events;
});
