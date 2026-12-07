// Original cave loop: pulse lead, triangle bass, sparse second pulse.
const LEAD = [
  69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 67, 0, 64, 0, 0, 0,
  65, 0, 69, 0, 72, 0, 76, 77, 76, 0, 72, 0, 69, 0, 0, 0,
  67, 0, 71, 0, 74, 0, 79, 0, 77, 0, 74, 0, 71, 0, 67, 0,
  64, 0, 68, 0, 71, 0, 74, 72, 71, 0, 68, 0, 64, 0, 0, 0,
];
const BASS = [45, 41, 43, 40];
const EVENTS = {
  spawn: [['square', 76, 80, 0, .048, .17], ['triangle', 88, 88, .056, .07, .19]],
  rescue: [['triangle', 72, 72, 0, .12, .23], ['square', 76, 76, .07, .13, .11],
    ['triangle', 81, 81, .14, .22, .28]],
  fall: [['square', 76, 45, 0, .24, .12]],
  lost: [['triangle', 51, 42, 0, .14, .3], ['square', 43, 33, .09, .16, .15]],
};

const hz = note => 440 * 2 ** ((note - 69) / 12);
const key = 'lemmings-sound';

export function readSoundPreference() {
  try { return globalThis.localStorage.getItem(key) !== 'off'; } catch { return true; }
}
export function saveSoundPreference(enabled) {
  try { globalThis.localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* optional persistence */ }
}

export function createGameAudio(Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let context, music, effects, output;
  let enabled = true, playing = false;

  function configure() {
    if (!context) return;
    const at = context.currentTime;
    output.gain.setTargetAtTime(enabled ? .7 : 0, at, .012);
    music.gain.setTargetAtTime(playing ? .29 : 0, at, .016);
  }

  function tone(bus, at, type, note, endNote, duration, amount) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz(note), at);
    if (note !== endNote) oscillator.frequency.exponentialRampToValueAtTime(hz(endNote), at + duration * .85);
    envelope.gain.setValueAtTime(.001, at);
    envelope.gain.linearRampToValueAtTime(amount, at + .009);
    envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.start(at);
    oscillator.stop(at + duration + .008);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  return {
    // Must run in the Jugar / Continuar / Activar sonido gesture on mobile.
    unlock() {
      if (!enabled || !Audio) return;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          music = context.createGain();
          effects = context.createGain();
          effects.gain.value = .55;
          music.gain.value = 0;
          output.gain.value = 0;
          music.connect(output);
          effects.connect(output);
          output.connect(context.destination);
          configure();
        }
        if (context.state !== 'running') context.resume()?.catch(() => {});
      } catch { /* unavailable audio must never prevent play */ }
    },
    setEnabled(value) { enabled = value; configure(); },
    setPlaying(value) { playing = value; configure(); },
    tick(tick) {
      if (!enabled || !playing || context?.state !== 'running' || (tick - 1) % 8) return;
      const beat = Math.floor((tick - 1) / 8) % LEAD.length;
      const now = context.currentTime + .008;
      const melody = LEAD[beat];
      const root = BASS[Math.floor(beat / 16)];
      if (melody) tone(music, now, 'square', melody, melody, .1, .14);
      if (beat % 4 === 0) {
        const note = beat % 8 ? root + 7 : root;
        tone(music, now, 'triangle', note, note, .25, .27);
        if (beat % 8 === 4) tone(music, now, 'triangle', root + 24, root + 24, .12, .075);
      }
    },
    cue(event) {
      if (!enabled || context?.state !== 'running') return;
      const now = context.currentTime + .008;
      for (const [type, start, end, delay, duration, volume] of EVENTS[event] ?? []) {
        tone(effects, now + delay, type, start, end, duration, volume);
      }
    },
    dispose() {
      context?.close()?.catch(() => {});
      context = undefined;
    },
  };
}
