// Layered oscillators and short filtered-noise hits evoke a 16-bit sampled score.
// Recipes share the same envelope primitive; no samples or downloads are needed.
const hz = note => 440 * 2 ** ((note - 69) / 12);
const FLOOR = .0001;

function envelope(context, bus, at, duration, amount, attack, hold, sustain, floor = FLOOR) {
  const env = context.createGain();
  env.gain.setValueAtTime(floor, at);
  env.gain.linearRampToValueAtTime(amount, at + duration * attack);
  if (hold) env.gain.exponentialRampToValueAtTime(Math.max(amount * sustain, floor), at + duration * hold);
  env.gain.exponentialRampToValueAtTime(floor, at + duration);
  env.connect(bus);
  return env;
}

export function synthTone(context, bus, at, type, note, endNote, duration, amount,
  { attack = .065, hold = .55, sustain = .32, cents = 0, slide = .85, floor = FLOOR } = {}) {
  const oscillator = context.createOscillator();
  const env = envelope(context, bus, at, duration, amount, attack, hold, sustain, floor);
  const tune = 2 ** (cents / 1200);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(hz(note) * tune, at);
  if (note !== endNote) oscillator.frequency.exponentialRampToValueAtTime(hz(endNote) * tune, at + duration * slide);
  oscillator.connect(env);
  oscillator.start(at);
  oscillator.stop(at + duration + .008);
  oscillator.onended = () => { oscillator.disconnect(); env.disconnect(); };
}

const MALLET = { attack: .028, hold: .3, sustain: .26 };
const PAD = { attack: .24, hold: .72, sustain: .9 };
const BASS = { attack: .045, hold: .72, sustain: .57 };
const PLUCK = { attack: .04, hold: .32, sustain: .22 };

export function createMusicVoices(context) {
  let noise;
  function playNoise(bus, at, length, volume, frequency, type) {
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * .19), context.sampleRate);
      const samples = noise.getChannelData(0);
      let seed = 193;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const env = envelope(context, bus, at, length, volume, .04, .27, .33);
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .65;
    source.connect(filter);
    filter.connect(env);
    source.start(at);
    source.stop(at + length);
    source.onended = () => { source.disconnect(); filter.disconnect(); env.disconnect(); };
  }

  return (bus, at, { instrument, note, length, volume, delay }) => {
    const t = at + delay;
    const voice = (type, shift, amp, opts, duration = length) =>
      synthTone(context, bus, t, type, note + shift, note + shift, duration, volume * amp, opts);
    switch (instrument) {
      case 'mallet':
        voice('triangle', 0, 1, MALLET);
        voice('sine', 19, .22, PLUCK, length * .56);
        voice('sine', 24, .12, PLUCK, length * .42);
        break;
      case 'echo':
        voice('sine', 0, 1, { attack: .07, hold: .54, sustain: .33 });
        break;
      case 'pad':
        voice('sine', 0, 1, PAD);
        voice('triangle', 0, .32, { ...PAD, cents: -5 });
        break;
      case 'sub':
        voice('sine', 0, 1, { ...PAD, attack: .15 });
        break;
      case 'bass':
        voice('triangle', 0, 1, BASS);
        voice('sine', 12, .23, PLUCK, length * .61);
        break;
      case 'kick':
        synthTone(context, bus, t, 'sine', note + 4, note - 15, length, volume,
          { attack: .017, hold: .33, sustain: .43, slide: .39 });
        break;
      case 'snare':
        playNoise(bus, t, length, volume, 1800, 'bandpass');
        voice('triangle', 55, .28, PLUCK, length * .6);
        break;
      case 'hat':
        playNoise(bus, t, length, volume, 6200, 'highpass');
        break;
      case 'counter':
        voice('triangle', 0, 1, PLUCK);
        voice('sine', 12, .27, PLUCK, length * .65);
        break;
    }
  };
}
