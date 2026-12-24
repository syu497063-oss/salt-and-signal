// audio.js — tiny synthesized sound: pickup chimes, tower hum, scooter putter.
// No audio files; everything is oscillators, started on the first key press.

let ctx = null;
let engine = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  cell()  { tone(880, 0.16, 'sine', 0.14); tone(1318, 0.22, 'sine', 0.12, 0.09); },
  shell() { tone(1568, 0.14, 'triangle', 0.12); tone(2093, 0.2, 'triangle', 0.1, 0.07); },
  talk()  { tone(523, 0.1, 'triangle', 0.08); tone(659, 0.12, 'triangle', 0.08, 0.08); },
  mount() { tone(196, 0.25, 'sawtooth', 0.05, 0, 392); },
  tower() {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'sine', 0.13, i * 0.13));
    tone(196, 1.6, 'sine', 0.1, 0.2);
  },
  fanfare() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, i * 0.16));
  },
};

// A soft putter while riding; pitch follows speed. Stopped on foot.
export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engine) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 55; g.gain.value = 0.018;
    osc.connect(g).connect(ctx.destination); osc.start();
    engine = { osc, g };
  }
  if (engine) {
    if (on) engine.osc.frequency.value = 55 + speedRatio * 85;
    else { engine.osc.stop(); engine = null; }
  }
}
