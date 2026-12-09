// Portals drift in D Dorian: the opening three notes nod to the cave score,
// but the slow pads and double reflections leave the map unhurried.
const chords = [
  [38, [57, 60, 64, 65]], [43, [55, 59, 62, 69]],
  [40, [55, 59, 62, 66]], [45, [57, 60, 64, 71]],
  [38, [57, 60, 64, 65]], [41, [57, 60, 64, 67]],
  [43, [55, 59, 62, 69]], [45, [57, 60, 62, 64]],
];
const motif = [
  [[0, 74, 5], [6, 77, 4], [12, 81, 5]],
  [[2, 79, 5], [9, 74, 6]],
  [[1, 71, 5], [8, 76, 5], [14, 78, 4]],
  [[4, 76, 4], [10, 72, 7]],
  [[0, 74, 5], [6, 77, 4], [11, 84, 6]],
  [[2, 81, 5], [9, 79, 4], [14, 76, 4]],
  [[1, 74, 6], [10, 71, 6]],
  [[2, 72, 4], [7, 76, 4], [13, 69, 5]],
];
const BAR = 16;
export const ASTRAL_STEP_SECONDS = 60 / 78 / 4;
export const ASTRAL_MIX = Object.freeze({ lead: .49, rest: .27, action: 0, fade: .34 });

export const ASTRAL_SCORE = Array.from({ length: BAR * chords.length }, (_, i) => {
  const bar = Math.floor(i / BAR), step = i % BAR;
  const [bass, harmony] = chords[bar];
  const events = [];
  const play = (layer, instrument, note, beats, volume, delay = 0) => {
    events.push({ layer, instrument, note, length: beats * ASTRAL_STEP_SECONDS, volume,
      delay: delay * ASTRAL_STEP_SECONDS });
  };
  if (step === 0) {
    harmony.forEach((note, voice) => play('theme', 'pad', note, 18, .046, voice * .24));
    play('theme', 'sub', bass + 12, 14, .086);
  }
  const cue = motif[bar].find(([when]) => when === step);
  if (cue) {
    const [, note, length] = cue;
    play('theme', 'glass', note, length + 2.6, .088);
    play('theme', 'echo', note, length + 2, .029, 3);
    play('rest', 'echo', note + 12, 4, .024, 6);
  }
  if (step === 4 || step === 12) play('rest', 'mallet', harmony[step === 4 ? 1 : 2], 3.5, .045);
  return events;
});
