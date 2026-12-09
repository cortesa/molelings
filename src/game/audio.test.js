import { expect, it, vi } from 'vitest';
import { createGameAudio } from './audio.js';
import { SCORE, SCORE_STEPS, STEP_SECONDS } from './music/cavern.js';
import { CAVE_MIX } from './music/mix.js';

it('arranges an original eight-bar loop with distinct waiting and playing layers', () => {
  expect(SCORE).toHaveLength(8 * 16);
  expect(SCORE_STEPS * STEP_SECONDS).toBeCloseTo(17.14, 2);
  const notes = SCORE.flat();
  expect(new Set(notes.map(note => note.layer))).toEqual(new Set(['theme', 'rest', 'action']));
  const lead = notes.filter(n => n.instrument === 'mallet');
  expect(lead.length).toBeGreaterThan(30);
  expect(Math.max(...lead.map(n => n.note))).toBeLessThanOrEqual(72);
  for (const drum of notes.filter(n => ['kick', 'snare'].includes(n.instrument))) {
    expect(drum.volume * CAVE_MIX.action).toBeGreaterThan(lead[0].volume * CAVE_MIX.lead);
  }
  expect(new Set(notes.filter(n => n.layer === 'action').map(n => n.instrument)))
    .toEqual(new Set(['bass', 'kick', 'snare', 'hat', 'counter']));
  for (const note of notes) {
    expect(note.length).toBeGreaterThan(0);
    expect(note.volume).toBeGreaterThan(0);
    expect(note.delay).toBeGreaterThanOrEqual(0);
  }
  expect(SCORE.slice(0, 16)).not.toEqual(SCORE.slice(-16));
});

it('keeps the common theme audible and fades layers without restarting the phrase', () => {
  vi.useFakeTimers();
  const oscillators = [], noiseHits = [], gains = [];
  let now = 0, starts = 0;
  const param = () => ({
    setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  class Audio {
    state = 'running';
    sampleRate = 44100;
    get currentTime() { return now; }
    destination = {};
    constructor() { starts++; }
    createGain() {
      const gain = { ...node(), gain: param() };
      gains.push(gain);
      return gain;
    }
    createOscillator() {
      const o = { ...node(), frequency: param(), start: vi.fn(), stop: vi.fn() };
      oscillators.push(o);
      return o;
    }
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    createBufferSource() {
      const source = { ...node(), start: vi.fn(), stop: vi.fn(), playbackRate: {} };
      noiseHits.push(source);
      return source;
    }
    createBiquadFilter() { return { ...node(), frequency: {}, Q: {} }; }
    close() { return Promise.resolve(); }
  }
  const clips = new Map();
  const audio = createGameAudio(Audio, () => clips);
  try {
    expect(starts).toBe(0);
    audio.unlock();
    expect(starts).toBe(1);
    expect(oscillators.length).toBeGreaterThan(10);
    expect(noiseHits).toHaveLength(1);
    const [out, effects, music, track, action, rest, theme] = gains;
    expect(theme.connect).toHaveBeenCalledWith(track);
    expect(track.connect).toHaveBeenCalledWith(music);
    expect(effects.connect).toHaveBeenCalledWith(out);
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, .28);
    expect(rest.gain.setTargetAtTime).toHaveBeenLastCalledWith(CAVE_MIX.rest, 0, CAVE_MIX.fade);
    expect(theme.gain.value).toBeGreaterThan(0);
    audio.setPlaying(true);
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(CAVE_MIX.action, 0, CAVE_MIX.fade);
    expect(rest.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, .28);
    expect(theme.gain.setTargetAtTime).not.toHaveBeenCalled();
    const before = oscillators.length;
    now = .1;
    vi.advanceTimersByTime(26);
    expect(oscillators).toHaveLength(before); // Step 1 is silent; it did not replay the downbeat.
    now = .20;
    vi.advanceTimersByTime(26);
    expect(oscillators).toHaveLength(before + 1);
    expect(noiseHits).toHaveLength(2);
    audio.setPlaying(false);
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, .20, .28);
    expect(rest.gain.setTargetAtTime).toHaveBeenLastCalledWith(CAVE_MIX.rest, .20, CAVE_MIX.fade);
    audio.unlock();
    expect(starts).toBe(1);
    for (const [cue, voices] of [['spawn', 0], ['hatch', 5], ['fuseWarning', 2], ['rescue', 3], ['buildTick', 3], ['impact', 3], ['fall', 1], ['mapSlab', 2], ['mapJump', 2], ['mapUmbrella', 2], ['mapLand', 2], ['lost', 2], ['blast', 2]]) {
      const count = oscillators.length;
      audio.cue(cue);
      expect(oscillators.length - count).toBe(voices);
    }
    const door = { duration: .46 }, greeting = { duration: .47 };
    clips.set('hatchDoor', door);
    clips.set('greeting', greeting);
    audio.cue('hatch');
    expect(noiseHits.at(-1).buffer).toBe(door);
    expect(music.gain.setTargetAtTime).not.toHaveBeenCalled();
    const hatchAt = now;
    now += .85;
    audio.cue('greeting');
    const [opening, following] = noiseHits.slice(-2);
    expect(opening.buffer).toBe(door);
    expect(following.buffer).toBe(greeting);
    expect(opening.start.mock.calls[0][0]).toBeCloseTo(hatchAt + .008);
    expect(following.start.mock.calls[0][0]).toBeCloseTo(now + .008);
    expect(music.gain.cancelScheduledValues.mock.calls[0][0]).toBeCloseTo(now);
    const [[low, duckAt], [restored, releaseAt]] = music.gain.setTargetAtTime.mock.calls;
    expect(low).toBe(.42);
    expect(duckAt).toBeCloseTo(now);
    expect(restored).toBe(1);
    expect(releaseAt).toBeCloseTo(now + .008 + greeting.duration);
    for (const [cue, time] of [['rescue', 1], ['buildTick', 2], ['impact', 3]]) {
      const sample = { duration: .14 };
      clips.set(cue, sample);
      now = time;
      const before = oscillators.length;
      audio.cue(cue, 2);
      const played = noiseHits.at(-1);
      expect(played.buffer).toBe(sample);
      expect(played.playbackRate.value).toBe(1);
      expect(played.start).toHaveBeenLastCalledWith(time + .008);
      expect(oscillators).toHaveLength(before);
    }
    const countBeforeChange = gains.length;
    const changeAt = now;
    audio.setWorld('crystal');
    expect(starts).toBe(1); // The world switch doesn't reload effect buffers or restart the audio context.
    expect(track.gain.setTargetAtTime).toHaveBeenCalledWith(0, changeAt, .12);
    const crystalTrack = gains[countBeforeChange];
    expect(crystalTrack.gain.setTargetAtTime).toHaveBeenCalledWith(1, changeAt, .12);
    expect(crystalTrack.connect).toHaveBeenCalledWith(music);
    const crystalNotes = oscillators.length;
    audio.setWorld('crystal');
    expect(oscillators).toHaveLength(crystalNotes);
    audio.cue('hatch');
    expect(noiseHits.at(-1).buffer).toBe(door);
    expect(effects.connect).toHaveBeenCalledTimes(1);

    audio.setEnabled(false);
    expect(out.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, now, .02);
    const mutedCount = oscillators.length;
    audio.cue('rescue');
    now += .5;
    vi.advanceTimersByTime(26);
    expect(oscillators.length).toBe(mutedCount);
  } finally {
    audio.dispose();
    vi.useRealTimers();
  }
});

it('has a bright original crystal score with independent tempo and continuous menu/game layers', async () => {
  const { CRYSTAL_SCORE, CRYSTAL_STEP_SECONDS } = await import('./music/crystal.js');
  const pitched = CRYSTAL_SCORE.flat().filter(note => note.instrument === 'glass');
  expect(CRYSTAL_STEP_SECONDS).not.toBe(STEP_SECONDS);
  expect(CRYSTAL_SCORE).toHaveLength(128);
  expect(pitched.length).toBeGreaterThanOrEqual(25);
  expect(Math.min(...pitched.map(({ note }) => note))).toBeGreaterThanOrEqual(71);
  expect(new Set(CRYSTAL_SCORE.flat().map(({ layer }) => layer))).toEqual(new Set(['theme', 'rest', 'action']));
});

it('loops an ambient map score using the same musical voices without combat percussion', async () => {
  const { ASTRAL_SCORE, ASTRAL_STEP_SECONDS, ASTRAL_MIX } = await import('./music/astral.js');
  const events = ASTRAL_SCORE.flat();
  expect(ASTRAL_STEP_SECONDS).toBeGreaterThan(STEP_SECONDS);
  expect(ASTRAL_SCORE).toHaveLength(128);
  expect(new Set(events.map(note => note.instrument))).toEqual(new Set(['glass', 'echo', 'pad', 'sub', 'mallet']));
  expect(events.some(note => note.delay > 0)).toBe(true);
  expect(ASTRAL_MIX.action).toBe(0);
});
