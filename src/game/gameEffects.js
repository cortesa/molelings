import { BUBBLE_TICKS } from './drowning.js';
import { synthTone } from './music/voices.js';

// Original sounds drawn from oscillators. Each row specifies wave, pitch
// endpoints, delay, length and level; there are no recorded instruments here.
const EFFECTS = {
  // A latch releases, two wooden hinges groan, and the leaves come to rest.
  hatchDoor: [
    ['triangle', 52, 33, 0, .060, .19],
    ['sawtooth', 43, 48, .034, .110, .068],
    ['triangle', 67, 55, .082, .098, .103],
    ['sawtooth', 47, 42, .150, .093, .050],
    ['sine', 43, 32, .233, .090, .22],
  ],
  // A rising little bounce and a quieter trailing sparkle.
  rescue: [
    ['triangle', 55, 74, 0, .096, .223],
    ['sine', 74, 65, .072, .132, .154],
    ['sine', 84, 84, .121, .075, .062],
  ],
  // Slab contact: a short knock, then two inharmonic mineral resonances.
  buildTick: [
    ['triangle', 65, 53, 0, .033, .144],
    ['sine', 90, 90, .006, .075, .139],
    ['sine', 101, 100, .009, .042, .061],
  ],
  // Quieter map effects: let the voice and the music stay in front.
  mapSlab: [['triangle', 65, 53, 0, .035, .09], ['sine', 91, 85, .007, .045, .06]],
  mapJump: [['triangle', 62, 77, 0, .095, .127], ['sine', 74, 81, .052, .08, .069]],
  mapUmbrella: [['triangle', 61, 75, 0, .066, .10], ['sine', 83, 91, .04, .115, .063]],
  mapLand: [['triangle', 54, 41, 0, .071, .12], ['sine', 68, 51, .01, .06, .066]],
  // Two low, differently pitched strikes give the fatal landing weight.
  impact: [
    ['triangle', 56, 35, 0, .069, .208],
    ['sine', 41, 28, .010, .153, .285],
    ['sawtooth', 67, 46, .017, .045, .059],
  ],
  fuseWarning: [['square', 71, 64, 0, .082, .095], ['triangle', 67, 55, .077, .11, .13]],
  blast: [['square', 57, 34, 0, .057, .12], ['sine', 48, 28, .006, .118, .31]],
  // Two rising bubble resonances, with a quick soft pop on each one.
  drown: BUBBLE_TICKS.flatMap((tick, i) => {
    const start = tick / 60;
    return [
      ['sine', 43 + i * 4, 63 + i * 5, start, .09, .40 - i * .06],
      ['triangle', 55 + i * 4, 76 + i * 6, start + .018, .06, .12],
      ['sine', 78 + i * 3, 66 + i * 3, start + .065, .04, .13],
    ];
  }),
  fall: [['square', 76, 45, 0, .24, .12]],
  lost: [['triangle', 51, 42, 0, .14, .3], ['square', 43, 33, .09, .16, .15]],
};

export function playGameEffect(context, bus, event, at) {
  const tones = EFFECTS[event];
  if (!tones) return;
  for (const [type, start, end, delay, duration, volume] of tones) {
    synthTone(context, bus, at + delay, type, start, end, duration, volume,
      { attack: Math.min(.009, duration / 5) / duration, hold: 0, floor: .001 });
  }
}
