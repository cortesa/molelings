import { expect, it, vi } from 'vitest';
import { createGameAudio } from './audio.js';

it('plays a looping score and four distinct cues, but respects pause and mute', () => {
  const oscillators = [];
  const param = () => ({
    setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  class Audio {
    state = 'running';
    currentTime = 0;
    destination = {};
    createGain() { return { ...node(), gain: param() }; }
    createOscillator() {
      const o = { ...node(), frequency: param(), start: vi.fn(), stop: vi.fn() };
      oscillators.push(o);
      return o;
    }
  }
  const audio = createGameAudio(Audio);
  audio.tick(1);
  expect(oscillators).toHaveLength(0);
  audio.unlock();
  audio.setPlaying(true);
  audio.tick(1);
  expect(oscillators.map(o => o.type)).toEqual(['square', 'triangle']);
  audio.tick(513); // next loop's opening beat
  expect(oscillators.map(o => o.type)).toEqual(['square', 'triangle', 'square', 'triangle']);
  for (const [cue, voices] of [['spawn', 2], ['rescue', 3], ['fall', 1], ['lost', 2]]) {
    const before = oscillators.length;
    audio.cue(cue);
    expect(oscillators.length - before).toBe(voices);
  }
  audio.setPlaying(false);
  audio.tick(1);
  expect(oscillators).toHaveLength(12);
  audio.setEnabled(false);
  audio.cue('rescue');
  expect(oscillators).toHaveLength(12);
});
