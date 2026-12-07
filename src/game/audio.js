// Original cave loop: pulse lead, triangle bass, sparse second pulse.
const LEAD = [
  69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 67, 0, 64, 0, 0, 0,
  65, 0, 69, 0, 72, 0, 76, 77, 76, 0, 72, 0, 69, 0, 0, 0,
  67, 0, 71, 0, 74, 0, 79, 0, 77, 0, 74, 0, 71, 0, 67, 0,
  64, 0, 68, 0, 71, 0, 74, 72, 71, 0, 68, 0, 64, 0, 0, 0,
];
const BASS = [45, 41, 43, 40];
const WAIT = [
  69, 0, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 64, 0, 0, 0,
  69, 0, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 65, 0, 0, 0,
  71, 0, 0, 0, 0, 0, 74, 0, 0, 0, 0, 0, 67, 0, 0, 0,
  68, 0, 0, 0, 0, 0, 71, 0, 0, 0, 0, 0, 64, 0, 0, 0,
];
const BEAT_SECONDS = 8 / 60;
const LOOKAHEAD_SECONDS = .12;
const FADE = .28; // A gain time constant; the mix settles in roughly one second.
const EVENTS = {
  blast: [['sawtooth', 52, 27, 0, .13, .18], ['triangle', 47, 33, .045, .18, .24]],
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
  let context, actionBus, waitBus, effects, output, timer, nextBeat;
  let beat = 0, enabled = true, playing = false, audible = true;

  function setVolume() {
    if (context) output.gain.setTargetAtTime(enabled && audible ? .7 : 0, context.currentTime, .02);
  }

  function mixTracks() {
    if (!context) return;
    const at = context.currentTime;
    actionBus.gain.setTargetAtTime(playing ? .29 : 0, at, FADE);
    waitBus.gain.setTargetAtTime(playing ? 0 : .28, at, FADE);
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

  function schedule() {
    if (!audible || context?.state !== 'running') return;
    const now = context.currentTime;
    if (nextBeat == null || nextBeat < now) nextBeat = now + .012;
    while (nextBeat <= now + LOOKAHEAD_SECONDS) {
      const t = nextBeat;
      const root = BASS[Math.floor(beat / 16)];
      const melody = LEAD[beat], echo = WAIT[beat];
      if (melody) tone(actionBus, t, 'square', melody, melody, .1, .14);
      if (beat % 4 === 0) {
        const note = beat % 8 ? root + 7 : root;
        tone(actionBus, t, 'triangle', note, note, .25, .27);
        if (beat % 8 === 4) tone(actionBus, t, 'triangle', root + 24, root + 24, .12, .075);
      }
      if (echo) tone(waitBus, t, 'triangle', echo, echo, .29, .21);
      if (beat % 8 === 0) {
        tone(waitBus, t, 'triangle', root, root, .72, .24);
        tone(waitBus, t, 'square', root + 19, root + 19, .45, .05);
      }
      beat = (beat + 1) % LEAD.length;
      nextBeat += BEAT_SECONDS;
    }
  }

  return {
    // Bootstrap the shared musical clock from a real click or key press.
    unlock() {
      if (!enabled || !Audio) return;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          actionBus = context.createGain();
          waitBus = context.createGain();
          effects = context.createGain();
          effects.gain.value = .55;
          actionBus.gain.value = 0;
          waitBus.gain.value = .28;
          output.gain.value = 0;
          actionBus.connect(output);
          waitBus.connect(output);
          effects.connect(output);
          output.connect(context.destination);
          setVolume();
          mixTracks();
          timer = setInterval(schedule, 26);
        }
        if (context.state !== 'running') context.resume()?.then(schedule, () => {});
        else schedule();
      } catch { /* unavailable audio must never prevent play */ }
    },
    setEnabled(value) { enabled = value; setVolume(); },
    setAudible(value) {
      audible = value;
      setVolume();
      if (value) schedule();
    },
    setPlaying(value) {
      if (playing === value) return;
      playing = value;
      mixTracks();
    },
    cue(event) {
      if (!enabled || !audible || context?.state !== 'running') return;
      const now = context.currentTime + .008;
      for (const [type, start, end, delay, duration, volume] of EVENTS[event] ?? []) {
        tone(effects, now + delay, type, start, end, duration, volume);
      }
    },
    dispose() {
      clearInterval(timer);
      context?.close()?.catch(() => {});
      context = undefined;
      nextBeat = undefined;
      beat = 0;
    },
  };
}
