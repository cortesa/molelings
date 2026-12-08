import letsGo from './samples/lets-go.wav?url';
import ohNo from './samples/oh-no.wav?url';

const clips = { hatch: letsGo, fuseWarning: ohNo };
const pitchVariation = [1, 1.065, .962, 1.1];
const FUSE_VOICE_SPACING = .14;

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
  let lastWarningAt = -Infinity;
  return (event, at, id = 0) => {
    const buffer = buffers.get(event);
    if (!buffer) return false;
    // Nuke staggers the voices; avoid stacking warnings when events batch.
    if (event === 'fuseWarning') {
      if (at - lastWarningAt < FUSE_VOICE_SPACING) return true;
      lastWarningAt = at;
    }
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = pitchVariation[id % pitchVariation.length] ?? 1;
    level.gain.value = event === 'hatch' ? .59 : .45;
    source.connect(level);
    level.connect(effects);
    source.start(at);
    source.onended = () => { source.disconnect(); level.disconnect(); };
    return true;
  };
}
