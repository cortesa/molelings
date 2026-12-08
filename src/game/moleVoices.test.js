import { expect, it, vi } from 'vitest';
import { createMoleVoicePlayer, loadMoleVoices } from './moleVoices.js';

it('loads only the two local recordings and falls back on a failed clip', async () => {
  const hiBytes = new ArrayBuffer(16);
  const buffer = { duration: .176 };
  const decodeAudioData = vi.fn().mockResolvedValue(buffer);
  const fetch = vi.fn()
    .mockResolvedValueOnce({ ok: true, arrayBuffer: async () => hiBytes })
    .mockResolvedValueOnce({ ok: false });
  const clips = loadMoleVoices({ decodeAudioData }, fetch);
  expect(clips.size).toBe(0);
  await vi.waitFor(() => expect(clips.get('spawn')).toBe(buffer));
  expect(clips.has('rescue')).toBe(false);
  expect(decodeAudioData).toHaveBeenCalledExactlyOnceWith(hiBytes);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    expect.stringMatching(/\/hi\.wav/), expect.stringMatching(/\/bye\.wav/),
  ]);
});

it('links the hatch and exit to different chirps without stacking the crowd', () => {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const first = { ...node(), playbackRate: {}, start: vi.fn() };
  const second = { ...node(), playbackRate: {}, start: vi.fn() };
  const hi = { duration: .176 }, bye = { duration: .227 };
  const effects = {};
  const createGain = vi.fn(() => ({ ...node(), gain: {} }));
  const createBufferSource = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
  const chirp = createMoleVoicePlayer({ createBufferSource, createGain }, effects, new Map([
    ['spawn', hi], ['rescue', bye],
  ]));
  expect(chirp('fall', 0)).toBe(false);
  expect(chirp('lost', 0)).toBe(false);
  expect(chirp('spawn', 1, 1)).toBe(true);
  expect(chirp('spawn', 1.03, 2)).toBe(true);
  expect(chirp('rescue', 2, 2)).toBe(true);
  expect(createBufferSource).toHaveBeenCalledTimes(2);
  expect(first.buffer).toBe(hi);
  expect(second.buffer).toBe(bye);
  expect(first.start).toHaveBeenCalledExactlyOnceWith(1);
  expect(second.start).toHaveBeenCalledExactlyOnceWith(2);
  expect(first.playbackRate.value).toBeGreaterThan(second.playbackRate.value);
  const gain = createGain.mock.results[0].value;
  expect(gain.connect).toHaveBeenCalledWith(effects);
  first.onended();
  expect(first.disconnect).toHaveBeenCalledOnce();
  expect(gain.disconnect).toHaveBeenCalledOnce();
});
