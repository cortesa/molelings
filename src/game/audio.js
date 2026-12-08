import { SCORE, STEP_SECONDS } from './music/cavern.js';
import { CAVE_MIX } from './music/mix.js';
import { createMoleVoicePlayer, loadMoleVoices } from './moleVoices.js';
import { createMusicVoices, synthTone } from './music/voices.js';

const LOOKAHEAD_SECONDS = .12;
const EVENTS = {
  blast: [['sawtooth', 52, 27, 0, .13, .18], ['triangle', 47, 33, .045, .18, .24]],
  spawn: [['square', 76, 80, 0, .048, .17], ['triangle', 88, 88, .056, .07, .19]],
  rescue: [['triangle', 72, 72, 0, .12, .23], ['square', 76, 76, .07, .13, .11],
    ['triangle', 81, 81, .14, .22, .28]],
  fall: [['square', 76, 45, 0, .24, .12]],
  lost: [['triangle', 51, 42, 0, .14, .3], ['square', 43, 33, .09, .16, .15]],
};

const key = 'lemmings-sound';

export function readSoundPreference() {
  try { return globalThis.localStorage.getItem(key) !== 'off'; } catch { return true; }
}
export function saveSoundPreference(enabled) {
  try { globalThis.localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* optional persistence */ }
}

export function createGameAudio(Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext, loadVoices = loadMoleVoices) {
  let context, buses, playVoice, playMole, effects, output, timer, nextBeat;
  let beat = 0, enabled = true, playing = false, audible = true;

  function setVolume() {
    if (context) output.gain.setTargetAtTime(enabled && audible ? .7 : 0, context.currentTime, .02);
  }

  function mixTracks() {
    if (!context) return;
    const at = context.currentTime;
    buses.action.gain.setTargetAtTime(playing ? CAVE_MIX.action : 0, at, CAVE_MIX.fade);
    buses.rest.gain.setTargetAtTime(playing ? 0 : CAVE_MIX.rest, at, CAVE_MIX.fade);
  }

  function schedule() {
    if (!audible || context?.state !== 'running') return;
    const now = context.currentTime;
    if (nextBeat == null || nextBeat < now) nextBeat = now + .012;
    while (nextBeat <= now + LOOKAHEAD_SECONDS) {
      if (enabled) {
        for (const event of SCORE[beat]) playVoice(buses[event.layer], nextBeat, event);
      }
      beat = (beat + 1) % SCORE.length;
      nextBeat += STEP_SECONDS;
    }
  }

  return {
    // Bootstrap the shared musical clock from a real click or key press.
    unlock() {
      if (!enabled || !Audio) return;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          buses = { action: context.createGain(), rest: context.createGain(), theme: context.createGain() };
          effects = context.createGain();
          effects.gain.value = .57;
          buses.action.gain.value = 0;
          buses.rest.gain.value = CAVE_MIX.rest;
          buses.theme.gain.value = CAVE_MIX.lead; // Melody and harmony never fade out during a change of state.
          output.gain.value = 0;
          for (const bus of Object.values(buses)) bus.connect(output);
          playVoice = createMusicVoices(context);
          playMole = createMoleVoicePlayer(context, effects, loadVoices(context));
          effects.connect(output);
          output.connect(context.destination);
          setVolume();
          mixTracks();
          timer = setInterval(schedule, 26);
        }
        if (context.state !== 'running') context.resume()?.then(schedule, () => {});
        else schedule();
      } catch { /* unavailable audio must never prevent play */ }
    },
    setEnabled(value) { enabled = value; setVolume(); },
    setAudible(value) {
      audible = value;
      setVolume();
      if (value) schedule();
    },
    setPlaying(value) {
      if (playing === value) return;
      playing = value;
      mixTracks();
    },
    cue(event, id) {
      if (!enabled || !audible || context?.state !== 'running') return;
      const now = context.currentTime + .008;
      if (playMole?.(event, now, id)) return;
      for (const [type, start, end, delay, duration, volume] of EVENTS[event] ?? []) {
        synthTone(context, effects, now + delay, type, start, end, duration, volume,
          { attack: .009 / duration, hold: 0, floor: .001 });
      }
    },
    dispose() {
      clearInterval(timer);
      context?.close()?.catch(() => {});
      context = undefined;
      nextBeat = undefined;
      buses = playVoice = playMole = effects = output = undefined;
      beat = 0;
    },
  };
}
