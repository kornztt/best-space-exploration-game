// All sound is synthesized with WebAudio: no audio files, no network. A short
// blip for keys, a rising ping for a scan, a two-note chime for a discovery, a
// low thud for damage, and a soft filtered noise loop while thrusting.
let ctx = null;
let muted = false;
let thrustNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted) stopThrust();
}

export function isMuted() {
  return muted;
}

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function clickSound() {
  blip(660, 0.06, 'square', 0.04);
}

export function scanSound() {
  blip(520, 0.5, 'sine', 0.07, 1240);
}

export function discoverySound() {
  blip(523, 0.18, 'triangle', 0.09);
  setTimeout(() => blip(784, 0.32, 'triangle', 0.09), 140);
}

export function damageSound() {
  blip(140, 0.25, 'sawtooth', 0.1, 60);
}

export function coinSound() {
  blip(880, 0.1, 'triangle', 0.07);
  setTimeout(() => blip(1174, 0.16, 'triangle', 0.07), 90);
}

export function startThrust() {
  if (muted || thrustNodes) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(52, ac.currentTime);
  g.gain.setValueAtTime(0.035, ac.currentTime);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(320, ac.currentTime);
  osc.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  osc.start();
  thrustNodes = { osc, g };
}

export function stopThrust() {
  if (!thrustNodes) return;
  try {
    thrustNodes.g.gain.setValueAtTime(0.0001, ctx.currentTime);
    thrustNodes.osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Audio already torn down; nothing to stop.
  }
  thrustNodes = null;
}
