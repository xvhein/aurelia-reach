// Synthesised sound effects with WebAudio — no audio files are loaded.
// The context is created on the first user gesture (browsers require it);
// every effect is a short oscillator or noise burst, so there is nothing to
// download and nothing to license.
export function createAudio() {
  return { ctx: null, muted: false };
}

function context(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, gain, when = 0, slideTo = null) {
  const ctx = context(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  pickup(audio) { tone(audio, 880, 0.12, 'sine', 0.12, 0, 1320); },
  scanTick(audio) { tone(audio, 1200, 0.05, 'square', 0.04); },
  charted(audio) {
    tone(audio, 523, 0.14, 'sine', 0.12);
    tone(audio, 659, 0.14, 'sine', 0.12, 0.09);
    tone(audio, 784, 0.22, 'sine', 0.12, 0.18);
  },
  fuel(audio) { tone(audio, 440, 0.1, 'sine', 0.09, 0, 660); },
  thud(audio) { tone(audio, 90, 0.18, 'triangle', 0.2, 0, 55); },
  warn(audio) { tone(audio, 220, 0.16, 'square', 0.06, 0, 180); },
  win(audio) {
    [523, 659, 784, 1047].forEach((f, i) => tone(audio, f, 0.3, 'sine', 0.12, i * 0.13));
  },
  over(audio) {
    [392, 330, 262].forEach((f, i) => tone(audio, f, 0.3, 'triangle', 0.12, i * 0.16));
  },
};
