import { expect, it, vi } from 'vitest';
import { createGameAudio } from './audio.js';

it('keeps the transport playing and crossfades both tracks without restarting the phrase', () => {
  vi.useFakeTimers();
  const oscillators = [], gains = [];
  let now = 0;
  const param = () => ({
    setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  class Audio {
    state = 'running';
    get currentTime() { return now; }
    destination = {};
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
    close() { return Promise.resolve(); }
  }
  const audio = createGameAudio(Audio);
  try {
    expect(oscillators).toHaveLength(0);
    audio.unlock();
    expect(oscillators).toHaveLength(5); // Both arrangements at the same opening beat.
    const [out, action, wait] = gains;
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, .28);
    expect(wait.gain.setTargetAtTime).toHaveBeenLastCalledWith(.28, 0, .28);
    audio.setPlaying(true);
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(.29, 0, .28);
    expect(wait.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, .28);
    now = .10;
    vi.advanceTimersByTime(26);
    now = .20;
    vi.advanceTimersByTime(26);
    expect(oscillators).toHaveLength(6);
    audio.setPlaying(false);
    expect(action.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, .20, .28);
    expect(wait.gain.setTargetAtTime).toHaveBeenLastCalledWith(.28, .20, .28);
    now = .36;
    vi.advanceTimersByTime(26);
    now = .44;
    vi.advanceTimersByTime(26);
    expect(oscillators.length).toBeGreaterThan(6);
    for (const [cue, voices] of [['spawn', 2], ['rescue', 3], ['fall', 1], ['lost', 2]]) {
      const before = oscillators.length;
      audio.cue(cue);
      expect(oscillators.length - before).toBe(voices);
    }
    audio.setEnabled(false);
    const before = oscillators.length;
    expect(out.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, now, .02);
    audio.cue('rescue');
    expect(oscillators.length).toBe(before);
  } finally {
    audio.dispose();
    vi.useRealTimers();
  }
});
