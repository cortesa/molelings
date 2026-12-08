// An original score in A Lydian. Unlike the low Cueva theme, the lead
// leaves space between bright glass notes and lets the reflections ring.
const MELODY = [
  [[0, 76, 4], [6, 80, 2], [9, 83, 4], [14, 81, 2]],
  [[2, 78, 4], [8, 75, 4], [14, 73, 2]],
  [[0, 73, 4], [5, 76, 2], [8, 80, 5], [14, 78, 2]],
  [[2, 75, 4], [9, 71, 5]],
  [[0, 76, 4], [6, 81, 3], [10, 85, 5]],
  [[2, 83, 4], [8, 78, 2], [12, 80, 3]],
  [[0, 81, 3], [5, 76, 3], [10, 78, 4]],
  [[0, 75, 4], [6, 73, 3], [11, 71, 4]],
];
const HARMONY = [
  [45, [57, 61, 64, 68]], [47, [59, 63, 66, 69]],
  [49, [61, 64, 68, 71]], [40, [56, 59, 63, 66]],
  [45, [57, 61, 64, 68]], [47, [59, 63, 66, 69]],
  [42, [57, 61, 64, 66]], [40, [56, 59, 63, 66]],
];
const BAR = 16;
export const CRYSTAL_STEP_SECONDS = 60 / 104 / 4;

export const CRYSTAL_SCORE = Array.from({ length: MELODY.length * BAR }, (_, index) => {
  const bar = Math.floor(index / BAR), pos = index % BAR;
  const [bass, chord] = HARMONY[bar];
  const events = [];
  const play = (layer, instrument, note, length, volume, delay = 0) =>
    events.push({ layer, instrument, note, length: length * CRYSTAL_STEP_SECONDS, volume, delay: delay * CRYSTAL_STEP_SECONDS });
  const note = MELODY[bar].find(([when]) => when === pos);
  if (note) {
    play('theme', 'glass', note[1], note[2] + 1.8, .10);
    play('theme', 'echo', note[1], 5.2, .027, 3);
  }
  if (pos === 0) {
    chord.forEach((tone, voice) => play('theme', 'pad', tone, 16.3, .035, voice * .16));
    play('theme', 'sub', bass - 12, 11, .069);
  }
  if (pos === 4 || pos === 12) play('rest', 'echo', chord[pos === 4 ? 1 : 3] + 12, 5, .033);
  if (pos === 0 || pos === 7 || pos === 10) play('action', 'bass', bass + (pos === 7 ? 7 : 0), 3.2, .115);
  if (pos === 0 || pos === 10) play('action', 'kick', 40, 1.35, .145);
  if (pos === 5 || pos === 13) play('action', 'snare', 0, .74, .105);
  if (pos % 4 === 2) play('action', 'hat', 0, .48, .052);
  if (pos === 3 || pos === 11) play('action', 'counter', chord[(pos + bar) % 4] + 12, 2.6, .039);
  return events;
});
