// Shared Web Audio bus: one AudioContext, one master gain, one low-pass
// for cabin/distance dulling. Singleton — every voice connects here.
// No game code, no voice code: just the context and the output chain.
//
// Chain: voices -> input -> cabin (lowpass) -> master -> destination.
// Game sounds (engine/skid/BOV/backfire/stingers) play through the `sfx`
// sub-bus so the game-volume slider scales them all; music keeps its own
// gain and meets them at `input`. Master mute covers everything.
let bus = null;

export function getBus() {
  if (bus) return bus;
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const input = ctx.createGain();
  input.gain.value = 1;
  const sfx = ctx.createGain();
  sfx.gain.value = 1;
  sfx.connect(input);
  const cabin = ctx.createBiquadFilter();
  cabin.type = 'lowpass';
  cabin.frequency.value = 19000; // fully open; dip it for cabin/distance FX
  cabin.Q.value = 0.4;
  const master = ctx.createGain();
  master.gain.value = 0.9;
  input.connect(cabin);
  cabin.connect(master);
  master.connect(ctx.destination);
  bus = { ctx, input, sfx, cabin, master, muted: false };
  return bus;
}

export function resumeBus() {
  const b = getBus();
  if (b.ctx.state === 'suspended') b.ctx.resume();
  return b;
}

export function setBusSfxVolume(f) {
  // Game-volume slider: 0..1 fraction of the designed mix (default 1).
  const b = getBus();
  const v = Math.max(0, Math.min(1, Number(f) || 0));
  b.sfx.gain.setTargetAtTime(v, b.ctx.currentTime, 0.05);
}

export function setBusMuted(m) {
  const b = getBus();
  b.muted = !!m;
  b.master.gain.setTargetAtTime(m ? 0 : 0.9, b.ctx.currentTime, 0.03);
}
