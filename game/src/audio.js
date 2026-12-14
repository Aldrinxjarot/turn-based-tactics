// Emberfall Tactics — tiny WebAudio sound effects, synthesised, no assets.

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type = 'triangle', gain = 0.12, slideTo = null) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07),
  move: () => tone(330, 0.12, 'sine', 0.08, 440),
  hit: () => { tone(180, 0.16, 'square', 0.1, 90); tone(720, 0.08, 'triangle', 0.08); },
  crit: () => { tone(220, 0.22, 'sawtooth', 0.12, 60); tone(1180, 0.14, 'triangle', 0.1); },
  miss: () => tone(900, 0.14, 'sine', 0.07, 500),
  heal: () => { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 90); },
  fire: () => tone(140, 0.35, 'sawtooth', 0.11, 45),
  death: () => tone(300, 0.4, 'triangle', 0.12, 70),
  phase: () => { tone(440, 0.14); setTimeout(() => tone(587, 0.18), 110); },
  victory: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.11), i * 140)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.11), i * 170)),
};
