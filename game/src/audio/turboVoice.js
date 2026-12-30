// Blow-off-valve one-shot: alternates between two samples, NEVER looped.
// trigger(intensity 0..1) creates a fresh AudioBufferSource per shot —
// one-shots are the only place per-event node creation is allowed.
// Shots overlap naturally (never cut), with a ~250ms cooldown so lifts
// can't machine-gun it. Small random rate (0.95–1.05) per shot.
//
// Pass a single buffer or an array of two: with two, every trigger toggles
// to the other clip (round-robin), so back-to-back lifts alternate bov-1 /
// bov-2 instead of repeating the same sample.
import { getBus } from './audioBus.js';

const COOLDOWN = 0.25;

export class TurboVoice {
  constructor(buffer, dest) {
    const b = getBus();
    this.ctx = b.ctx;
    this.buffers = (Array.isArray(buffer) ? buffer : [buffer]).filter(Boolean);
    this._alt = 0;
    this.dest = dest || b.sfx || b.input;
    this.lastAt = -10;
  }
  trigger(intensity) {
    const now = this.ctx.currentTime;
    if (now - this.lastAt < COOLDOWN) return;
    const k = Math.min(1, Math.max(0, intensity));
    if (k <= 0.01) return;
    if (!this.buffers.length) return;
    this.lastAt = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[this._alt++ % this.buffers.length];
    src.playbackRate.value = 0.95 + Math.random() * 0.1;
    const g = this.ctx.createGain();
    g.gain.value = k;
    src.connect(g);
    g.connect(this.dest);
    src.onended = () => { try { src.disconnect(); g.disconnect(); } catch {} };
    src.start();
  }
  dispose() {
    // In-flight shots finish on their own; nothing to stop.
  }
}
