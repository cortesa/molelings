import { SCORE, STEP_SECONDS } from './music/cavern.js';
import { CAVE_MIX } from './music/mix.js';
import { createMoleVoicePlayer, loadMoleVoices } from './moleVoices.js';
import { createMusicVoices } from './music/voices.js';
import { playGameEffect } from './gameEffects.js';

const LOOKAHEAD_SECONDS = .12;
const HATCH_GREETING_DELAY = .18;

const key = 'lemmings-sound';

export function readSoundPreference() {
  try { return globalThis.localStorage.getItem(key) !== 'off'; } catch { return true; }
}
export function saveSoundPreference(enabled) {
  try { globalThis.localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* optional persistence */ }
}

export function createGameAudio(Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext, loadVoices = loadMoleVoices) {
  let context, buses, music, playVoice, playMole, clips, effects, output, timer, nextBeat;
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

  function clearSpaceForGreeting(at, duration) {
    if (!Number.isFinite(duration) || duration <= 0) return;
    const gain = music.gain;
    const start = Math.max(context.currentTime, at - .045);
    gain.cancelScheduledValues(start);
    gain.setTargetAtTime(.42, start, .021);
    gain.setTargetAtTime(1, at + duration, .092);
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
          music = context.createGain();
          effects.gain.value = .57;
          buses.action.gain.value = 0;
          buses.rest.gain.value = CAVE_MIX.rest;
          buses.theme.gain.value = CAVE_MIX.lead; // Melody and harmony never fade out during a change of state.
          output.gain.value = 0;
          for (const bus of Object.values(buses)) bus.connect(music);
          music.connect(output);
          playVoice = createMusicVoices(context);
          clips = loadVoices(context);
          playMole = createMoleVoicePlayer(context, effects, clips);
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
      if (event === 'hatch') {
        if (!playMole?.('hatchDoor', now)) playGameEffect(context, effects, 'hatchDoor', now);
        const greetingAt = now + HATCH_GREETING_DELAY;
        // The hatch greeting has no per-character pitch variation.
        if (playMole?.('hatch', greetingAt)) clearSpaceForGreeting(greetingAt, clips.get('hatch').duration);
        return;
      }
      if (!playMole?.(event, now, id)) playGameEffect(context, effects, event, now);
    },
    dispose() {
      clearInterval(timer);
      context?.close()?.catch(() => {});
      context = undefined;
      nextBeat = undefined;
      buses = music = playVoice = playMole = clips = effects = output = undefined;
      beat = 0;
    },
  };
}
