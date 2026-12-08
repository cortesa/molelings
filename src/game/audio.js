import { ASTRAL_SCORE, ASTRAL_STEP_SECONDS, ASTRAL_MIX } from './music/astral.js';
import { FLOODED_SCORE, FLOODED_STEP_SECONDS } from './music/flooded.js';
import { SCORE, STEP_SECONDS } from './music/cavern.js';
import { CRYSTAL_SCORE, CRYSTAL_STEP_SECONDS } from './music/crystal.js';
import { CAVE_MIX, CRYSTAL_MIX } from './music/mix.js';
import { createMoleVoicePlayer, loadMoleVoices } from './moleVoices.js';
import { createMusicVoices } from './music/voices.js';
import { playGameEffect } from './gameEffects.js';

const LOOKAHEAD_SECONDS = .12;
const WORLD_FADE = .12;
const CUE_SCORES = {
  map: { score: ASTRAL_SCORE, step: ASTRAL_STEP_SECONDS, mix: ASTRAL_MIX },
  cave: { score: SCORE, step: STEP_SECONDS, mix: CAVE_MIX },
  flooded: { score: FLOODED_SCORE, step: FLOODED_STEP_SECONDS, mix: CAVE_MIX },
  crystal: { score: CRYSTAL_SCORE, step: CRYSTAL_STEP_SECONDS, mix: CRYSTAL_MIX },
};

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
  let arrangement = CUE_SCORES.cave, track;
  let tails = [];

  function openTrack(gain) {
    track = context.createGain();
    track.gain.value = gain;
    track.connect(music);
    buses = { action: context.createGain(), rest: context.createGain(), theme: context.createGain() };
    buses.action.gain.value = playing ? arrangement.mix.action : 0;
    buses.rest.gain.value = playing ? 0 : arrangement.mix.rest;
    buses.theme.gain.value = arrangement.mix.lead;
    for (const bus of Object.values(buses)) bus.connect(track);
  }

  function setVolume() {
    if (context) output.gain.setTargetAtTime(enabled && audible ? .7 : 0, context.currentTime, .02);
  }

  function mixTracks() {
    if (!context) return;
    const at = context.currentTime;
    const mix = arrangement.mix;
    buses.action.gain.setTargetAtTime(playing ? mix.action : 0, at, mix.fade);
    buses.rest.gain.setTargetAtTime(playing ? 0 : mix.rest, at, mix.fade);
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
    if (context?.state !== 'running') return;
    const now = context.currentTime;
    tails = tails.filter(tail => {
      if (tail.until > now) return true;
      tail.track.disconnect();
      for (const bus of Object.values(tail.buses)) bus.disconnect();
      return false;
    });
    if (!audible) return;
    if (nextBeat == null || nextBeat < now) nextBeat = now + .012;
    while (nextBeat <= now + LOOKAHEAD_SECONDS) {
      if (enabled) {
        for (const event of arrangement.score[beat]) playVoice(buses[event.layer], nextBeat, event);
      }
      beat = (beat + 1) % arrangement.score.length;
      nextBeat += arrangement.step;
    }
  }

  return {
    // Bootstrap the shared musical clock from a real click or key press.
    unlock(onRunning) {
      if (!enabled || !Audio) return;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          effects = context.createGain();
          music = context.createGain();
          effects.gain.value = .57;
          output.gain.value = 0;
          music.connect(output);
          openTrack(1);
          playVoice = createMusicVoices(context);
          clips = loadVoices(context);
          playMole = createMoleVoicePlayer(context, effects, clips);
          effects.connect(output);
          output.connect(context.destination);
          setVolume();
          mixTracks();
          timer = setInterval(schedule, 26);
        }
        const started = () => {
          if (context?.state !== 'running') return;
          schedule();
          onRunning?.();
        };
        if (context.state !== 'running') context.resume()?.then(started, () => {});
        else started();
      } catch { /* unavailable audio must never prevent play */ }
    },
    setEnabled(value) { enabled = value; setVolume(); },
    setAudible(value) {
      audible = value;
      setVolume();
      if (value) schedule();
    },
    setWorld(world) {
      const next = CUE_SCORES[world] ?? CUE_SCORES.cave;
      if (arrangement === next) return;
      arrangement = next;
      beat = 0;
      nextBeat = undefined;
      if (!context) return;
      const at = context.currentTime;
      track.gain.setTargetAtTime(0, at, WORLD_FADE);
      tails.push({ track, buses, until: at + WORLD_FADE * 6 });
      openTrack(0);
      track.gain.setTargetAtTime(1, at, WORLD_FADE);
      schedule();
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
        return;
      }
      if (event === 'greeting') {
        if (playMole?.('greeting', now)) clearSpaceForGreeting(now, clips.get('greeting').duration);
        return;
      }
      if (!playMole?.(event, now, id)) playGameEffect(context, effects, event, now);
    },
    dispose() {
      clearInterval(timer);
      context?.close()?.catch(() => {});
      context = undefined;
      nextBeat = undefined;
      buses = music = playVoice = playMole = clips = effects = output = track = undefined;
      tails = [];
      beat = 0;
    },
  };
}
