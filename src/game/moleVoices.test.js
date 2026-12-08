import { expect, it, vi } from 'vitest';
import { createMoleVoicePlayer, loadMoleVoices } from './moleVoices.js';

it('decodes the opening voice from the bundle even when a clip fails to download', async () => {
  const buffer = { duration: .956 };
  const decodeAudioData = vi.fn().mockResolvedValue(buffer);
  const fetch = vi.fn().mockResolvedValue({ ok: false });
  const clips = loadMoleVoices({ decodeAudioData }, fetch);
  expect(clips.size).toBe(0);
  await vi.waitFor(() => expect(clips.get('greeting')).toBe(buffer));
  expect(clips.has('fuseWarning')).toBe(false);
  expect(decodeAudioData).toHaveBeenCalledOnce();
  const wav = decodeAudioData.mock.calls[0][0];
  expect(String.fromCharCode(...new Uint8Array(wav, 0, 4))).toBe('RIFF');
  expect(fetch.mock.calls.map(([url]) => url.split('/').at(-1)).sort())
    .toEqual(['hatch-door.wav', 'oh-no.wav', 'splat.wav', 'ting.wav', 'yippee.wav']);
});

it('loads the whole sound pack with the default configuration', async () => {
  const request = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
  const buffer = { duration: .5 };
  const decodeAudioData = vi.fn().mockResolvedValue(buffer);
  const clips = loadMoleVoices({ decodeAudioData }, request);
  await vi.waitFor(() => expect([...clips.keys()].sort())
    .toEqual(['buildTick', 'fuseWarning', 'greeting', 'hatchDoor', 'impact', 'rescue']));
  expect(decodeAudioData).toHaveBeenCalledTimes(6);
});

it('links the hatch and fuses to voices without stacking warnings', () => {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const first = { ...node(), playbackRate: {}, start: vi.fn() };
  const second = { ...node(), playbackRate: {}, start: vi.fn() };
  const greeting = { duration: .472 }, warning = { duration: .337 };
  const effects = {};
  const createGain = vi.fn(() => ({ ...node(), gain: {} }));
  const createBufferSource = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
  const chirp = createMoleVoicePlayer({ createBufferSource, createGain }, effects, new Map([
    ['greeting', greeting], ['fuseWarning', warning],
  ]));
  expect(chirp('fall', 0)).toBe(false);
  expect(chirp('lost', 0)).toBe(false);
  expect(chirp('spawn', 0)).toBe(false);
  expect(chirp('rescue', 0)).toBe(false);
  expect(chirp('greeting', 1, 1)).toBe(true);
  expect(chirp('fuseWarning', 2, 2)).toBe(true);
  expect(chirp('fuseWarning', 2.03, 3)).toBe(true);
  expect(createBufferSource).toHaveBeenCalledTimes(2);
  expect(first.buffer).toBe(greeting);
  expect(second.buffer).toBe(warning);
  expect(first.start).toHaveBeenCalledExactlyOnceWith(1);
  expect(second.start).toHaveBeenCalledExactlyOnceWith(2);
  expect(first.playbackRate.value).toBeGreaterThan(second.playbackRate.value);
  const gain = createGain.mock.results[0].value;
  expect(gain.connect).toHaveBeenCalledWith(effects);
  expect(gain.gain.value).toBeGreaterThan(1);
  first.onended();
  expect(first.disconnect).toHaveBeenCalledOnce();
  expect(gain.disconnect).toHaveBeenCalledOnce();
});
