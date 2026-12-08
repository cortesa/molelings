import hi from './samples/hi.wav?url';
import bye from './samples/bye.wav?url';

const clips = { spawn: hi, rescue: bye };
const pitchVariation = [1, 1.065, .962, 1.1];
const CUE_SPACING = .082;

export function loadMoleVoices(context, request = globalThis.fetch) {
  const buffers = new Map();
  if (typeof request === 'function' && typeof context.decodeAudioData === 'function') {
    for (const [event, clip] of Object.entries(clips)) {
      Promise.resolve()
        .then(() => request(clip))
        .then(response => response.ok ? response.arrayBuffer() : Promise.reject())
        .then(bytes => context.decodeAudioData(bytes))
        .then(buffer => buffers.set(event, buffer))
        .catch(() => { /* An unavailable clip keeps its original synth cue. */ });
    }
  }
  return buffers;
}

export function createMoleVoicePlayer(context, effects, buffers) {
  let lastAt = -Infinity;
  return (event, at, id = 0) => {
    const buffer = buffers.get(event);
    if (!buffer) return false;
    // In a crowd, don't stack several identical syllables at once.
    if (at - lastAt < CUE_SPACING) return true;
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = pitchVariation[id % pitchVariation.length] ?? 1;
    level.gain.value = event === 'spawn' ? .53 : .57;
    source.connect(level);
    level.connect(effects);
    source.start(at);
    lastAt = at;
    source.onended = () => { source.disconnect(); level.disconnect(); };
    return true;
  };
}
