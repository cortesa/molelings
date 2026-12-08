import letsGo from './samples/lets-go.wav?inline';
import ohNo from './samples/oh-no.wav?url';

const clips = { greeting: letsGo, fuseWarning: ohNo };
const privatePack = import.meta.env.VITE_MOLELINGS_PRIVATE_SFX === '1';
const privateAudio = import.meta.env.BASE_URL + 'audio/';
if (privatePack || import.meta.env.VITE_MOLELINGS_DOOR_EFFECT === '1') {
  clips.hatchDoor = privateAudio + 'hatch-door.wav';
}
if (privatePack) Object.assign(clips, {
  rescue: privateAudio + 'yippee.wav',
  buildTick: privateAudio + 'ting.wav',
  impact: privateAudio + 'splat.wav',
});

const SPEECH = new Set(['greeting', 'fuseWarning']);
const gains = { hatchDoor: .43, greeting: 1.30, fuseWarning: .45, rescue: .50, buildTick: .44, impact: .55 };
const pitchVariation = [1, 1.065, .962, 1.1];
const FUSE_VOICE_SPACING = .14;

export function loadMoleVoices(context, request = globalThis.fetch) {
  const buffers = new Map();
  if (typeof context.decodeAudioData === 'function') {
    for (const [event, clip] of Object.entries(clips)) {
      Promise.resolve()
        .then(async () => {
          // The greeting starts on the first level even on a slow connection.
          if (clip.startsWith('data:')) {
            return Uint8Array.from(atob(clip.slice(clip.indexOf(',') + 1)), char => char.charCodeAt(0)).buffer;
          }
          if (typeof request !== 'function') throw new Error('No audio fetch');
          const response = await request(clip);
          if (!response.ok) throw new Error('Audio clip unavailable');
          return response.arrayBuffer();
        })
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
    source.playbackRate.value = SPEECH.has(event) ? (pitchVariation[id % pitchVariation.length] ?? 1) : 1;
    level.gain.value = gains[event];
    source.connect(level);
    level.connect(effects);
    source.start(at);
    source.onended = () => { source.disconnect(); level.disconnect(); };
    return true;
  };
}
