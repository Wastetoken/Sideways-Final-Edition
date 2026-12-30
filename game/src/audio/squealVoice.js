// Looped tire-screech voice built ONLY from the provided skid.mp3 sample.
// update({slip}) only — no per-frame allocation.
//
// Why it used to sound fake: a single static loop with a wide pitch-shift
// range (0.92–1.17) and flat gain reads as a synth whistle. Real squeal has
// beating partials, slip-dependent brightness, and constant shimmer. So:
//   - two looped copies of the same sample, detuned ~0.8% (beating partials)
//   - bandpass whose corner follows slip (dull scrub -> bright scream)
//   - audio-rate shimmer LFOs whose depth scales with gain (it breathes)
//   - tight playbackRate range (formants stay put), progressive gain curve
// Silent below the threshold.
import { getBus } from './audioBus.js';

function seamlessLoop(ctx, src, xfSec) {
  const n = src.length, sr = src.sampleRate;
  const xf = Math.min(Math.floor(xfSec * sr), Math.floor(n / 4));
  const out = ctx.createBuffer(src.numberOfChannels, n, sr);
  for (let c = 0; c < src.numberOfChannels; c++) {
    const si = src.getChannelData(Math.min(c, src.numberOfChannels - 1));
    const oo = out.getChannelData(c);
    for (let i = 0; i < n; i++) oo[i] = si[i];
    for (let i = 0; i < xf; i++) {
      const t = i / xf, g = t * t * (3 - 2 * t);
      oo[i] = oo[i] * g + oo[n - xf + i] * (1 - g);
    }
  }
  return out;
}

const THRESHOLD = 0.12;

export class SquealVoice {
  constructor(buffer) {
    const b = getBus();
    this.ctx = b.ctx;
    const looped = seamlessLoop(b.ctx, buffer, 0.2);
    // Twin detuned loop sources -> natural beating instead of a frozen tone.
    this.srcA = b.ctx.createBufferSource();
    this.srcA.buffer = looped;
    this.srcA.loop = true;
    this.srcB = b.ctx.createBufferSource();
    this.srcB.buffer = looped;
    this.srcB.loop = true;
    this.srcB.detune.value = 14; // ~0.8%, slow beat between the partials
    // Slip-driven brightness: scrub stays dull, hard slide screams.
    this.bp = b.ctx.createBiquadFilter();
    this.bp.type = 'bandpass';
    this.bp.frequency.value = 1100;
    this.bp.Q.value = 0.9;
    this.srcA.connect(this.bp);
    this.srcB.connect(this.bp);
    // Envelope gain.
    this.gain = b.ctx.createGain();
    this.gain.gain.value = 0;
    this.bp.connect(this.gain);
    this.output = this.gain;
    // Shimmer: two slow LFOs wobbling the envelope at audio rate. Depth is
    // driven per-update proportional to the target gain (never below zero).
    this.shimmer = b.ctx.createGain();
    this.shimmer.gain.value = 0;
    this.lfo1 = b.ctx.createOscillator();
    this.lfo1.type = 'sine';
    this.lfo1.frequency.value = 6.3;
    this.lfo2 = b.ctx.createOscillator();
    this.lfo2.type = 'sine';
    this.lfo2.frequency.value = 9.7;
    const mix = b.ctx.createGain();
    mix.gain.value = 0.5;
    this.lfo1.connect(mix);
    this.lfo2.connect(mix);
    mix.connect(this.shimmer);
    this.shimmer.connect(this.gain.gain);
    this.started = false;
  }
  start() {
    if (this.started) return;
    this.started = true;
    this.srcA.start();
    this.srcB.start();
    this.lfo1.start();
    this.lfo2.start();
  }
  update({ slip }) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    const s = Math.max(0, slip);
    // Progressive curve: eases in just past the threshold, saturates hard.
    const over = s < THRESHOLD ? 0 : Math.min(1.5, s - THRESHOLD);
    const target = over <= 0 ? 0 : Math.min(0.5, over * over * 1.1 + over * 0.28);
    const cur = this.gain.gain.value;
    const tau = target > cur ? 0.06 : 0.18;
    this.gain.gain.setTargetAtTime(target, t, tau);
    // Shimmer depth follows the envelope (<=40% of it, so it never inverts).
    this.shimmer.gain.setTargetAtTime(target * 0.4, t, 0.1);
    // Brightness follows slip; pitch stays in a tight band so the tire's
    // own formants — the actual recording — do the talking.
    const s1 = Math.min(1.2, s);
    this.bp.frequency.setTargetAtTime(750 + s1 * 1900, t, 0.09);
    this.bp.Q.setTargetAtTime(0.9 + Math.min(1, s) * 0.5, t, 0.09);
    const rate = 0.96 + Math.min(1, s) * 0.12;
    this.srcA.playbackRate.setTargetAtTime(rate, t, 0.08);
    this.srcB.playbackRate.setTargetAtTime(rate, t, 0.08);
  }
  dispose() {
    try {
      const t = this.ctx.currentTime;
      this.gain.gain.setTargetAtTime(0, t, 0.03);
      this.shimmer.gain.setTargetAtTime(0, t, 0.03);
      this.srcA.stop(t + 0.15);
      this.srcB.stop(t + 0.15);
      this.lfo1.stop(t + 0.15);
      this.lfo2.stop(t + 0.15);
    } catch {}
  }
}
