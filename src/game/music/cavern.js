// Original score in D Dorian, with a darker turnaround. Sixteenth-note grid.
// A note tuple reads [step within the bar, MIDI note, length in steps, accent].
const THEME = [
  [[0, 74, 3], [4, 77, 2], [7, 81, 3, 1.1], [11, 79, 2], [14, 76, 2]],
  [[0, 77, 4], [6, 74, 2], [9, 72, 2], [12, 69, 3, .85]],
  [[0, 72, 3], [4, 76, 2], [7, 79, 3, 1.1], [11, 81, 2], [14, 76, 2]],
  [[0, 71, 4], [6, 74, 2], [9, 76, 2], [12, 79, 2], [15, 77, 1]],
  [[0, 74, 3], [4, 77, 2], [7, 81, 3], [11, 84, 2], [14, 81, 2]],
  [[0, 77, 3], [4, 81, 2], [8, 79, 2], [11, 76, 2], [14, 72, 2]],
  [[0, 69, 4], [5, 72, 2], [8, 76, 2], [11, 79, 2], [14, 77, 2]],
  [[0, 76, 4], [6, 74, 2], [9, 73, 2], [13, 69, 4, .8]],
];
const HARMONY = [
  [38, 45, [57, 60, 65]], [41, 48, [57, 60, 64]],
  [36, 43, [55, 59, 64]], [43, 50, [55, 59, 64]],
  [38, 45, [57, 60, 65]], [41, 48, [57, 60, 64]],
  [45, 52, [57, 60, 67]], [45, 52, [57, 61, 67]],
];
const BAR = 16;
export const STEP_SECONDS = 60 / 112 / 4;
export const SCORE_STEPS = THEME.length * BAR;

function arrange(index) {
  const pos = index % BAR;
  const bar = Math.floor(index / BAR);
  const [root, fifth, chord] = HARMONY[bar];
  const events = [];
  const play = (layer, instrument, note, length, volume, delay = 0) =>
    events.push({ layer, instrument, note, length: length * STEP_SECONDS, volume, delay: delay * STEP_SECONDS });
  const melody = THEME[bar].find(([when]) => when === pos);
  if (melody) {
    const [, note, length, accent = 1] = melody;
    play('theme', 'mallet', note - 12, length, .142 * accent);
    play('theme', 'echo', note - 12, 3.4, .041 * accent, 3); // a quiet, dotted-eighth-style cave reflection
  }
  if (pos === 0) {
    chord.forEach((note, i) => play('theme', 'pad', note, 16.8, .049, i * .12));
    play('theme', 'sub', root, 6, .108);
  }
  if (pos === 8) play('theme', 'sub', fifth, 6, .091);
  if (bar === THEME.length - 1 && pos === 15) play('theme', 'echo', 64, 4.1, .105);
  if (pos === 2 || pos === 10) play('rest', 'echo', chord[pos === 2 ? 0 : 1], 5, .091);
  if (pos === 0 || pos === 6 || pos === 8 || pos === 11 || pos === 14) {
    play('action', 'bass', pos === 6 || pos === 14 ? fifth : root, pos === 0 || pos === 8 ? 4.3 : 1.9, .17);
  }
  if (pos === 0 || pos === 8 || (bar % 2 === 1 && pos === 11)) play('action', 'kick', 43, 1.68, .25);
  if (pos === 4 || pos === 12) play('action', 'snare', 0, 1.03, .225);
  if (pos % 2 === 0 || (bar % 2 === 1 && pos === 15)) {
    play('action', 'hat', 0, pos % 4 === 2 ? .55 : .32, pos % 4 === 2 ? .083 : .043);
  }
  if (bar >= 4 && (pos === 3 || pos === 10 || pos === 13)) {
    play('action', 'counter', chord[(pos + bar) % 3], 2.7, .067);
  }
  return events;
}

export const SCORE = Array.from({ length: SCORE_STEPS }, (_, step) => arrange(step));
