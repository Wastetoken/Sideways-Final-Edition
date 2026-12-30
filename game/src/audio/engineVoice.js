// Granular engine voice (markeasting/engine-audio model): four looped
// real-engine recordings — on/off throttle x low/high rpm bands — plus a
// limiter rattle, all running continuously and mixed per frame:
//   pitch     — detune in cents from the sim's REAL rpm (gears + limiter
//               come straight out of physics): (rpm - voice.anchor) * 0.2,
//               the mapping each sample set was tuned for. Every recording
//               shifts together with the crank, so a gear drop at fixed road
//               speed reads as a real rpm jump, not a volume swap.
//   rpm band  — equal-power low<->high crossfade, full low <= bandLo,
//               full high >= bandHi
//   load      — equal-power off<->on crossfade over throttle 0..1, so lifts,
//               coasts and throttle-steer all read in the exhaust note
//   limiter   — fades in across limiterRange, no pitch (a rattle, not a tone)
// Each car carries its own sample set + anchors + levels (see audio.js).
// update({rpm, throttle}) only — no per-frame allocation, no restarts.
import { getBus } from './audioBus.js';

function seamlessLoop(ctx, src, xfSec) {
  // Click-free loop: crossfade the tail into the head with a raised cosine.
  const n = src.length, sr = src.sampleRate;
  const xf = Math.min(Math.floor(xfSec * sr), Math.floor(n / 4));
  const out = ctx.createBuffer(src.numberOfChannels, n - xf, sr);
  for (let c = 0; c < src.numberOfChannels; c++) {
    const si = src.getChannelData(Math.min(c, src.numberOfChannels - 1));
    const oo = out.getChannelData(c);
    oo.set(si.subarray(0, n - xf));
    for (let i = 0; i < xf; i++) {
      const t = i / xf, g = t * t * (3 - 2 * t);
      oo[i] = oo[i] * g + si[n - xf + i] * (1 - g);
    }
  }
  return out;
}

function peakNormalize(buf) {
  // Keep headroom for equal-power RPM and throttle layers. Their peaks can
  // overlap, so normalizing each sample near 0 dBFS made the engine bus clip.
  // The cached raw buffer is untouched; only this voice's copy is scaled.
  try {
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const v = Math.abs(d[i]);
        if (v > peak) peak = v;
      }
    }
    if (peak > 0.001) {
      const k = 0.45 / peak;
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < d.length; i++) d[i] *= k;
      }
    }
  } catch {}
  return buf;
}

export function rpmTargetFor(speed01, throttle01 = 0) {
  // Legacy speed-faked rpm model (kept for compat; the voice itself now
  // runs on the sim's real rpm).
  const GEARS = 10;
  const gp = Math.max(0, speed01) * GEARS;
  if (!(gp > 0.01)) return Math.min(0.55, 0.12 + throttle01 * 0.45); // launch rev
  const r = ((gp % 1) + Math.log(gp)) / 6;
  return Math.max(0, r) + throttle01 * 0.10 * (1 - Math.min(1, speed01));
}

// Equal-power pair: returns [a, b] with a^2 + b^2 == 1.
function eqPow(x) {
  const t = Math.min(1, Math.max(0, x));
  return [Math.cos(t * 0.5 * Math.PI), Math.cos((1 - t) * 0.5 * Math.PI)];
}

// ---- multi-point RPM sweep (S63B44): N on/off clips across the rev range.
// The RPM map is derived by parsing clip filenames (…_on_4097.mp3) — there
// is no hardcoded point list. The loader manifest (audio.js) is the only
// place that names files (static hosting has no directory listing to scan),
// and every file that decodes successfully joins the map, so adding or
// removing clips only touches that manifest.
const SWEEP_NAME_RE = /_(on|off)_(\d+)\.mp3$/i;
const SWEEP_TC = 0.07; // smoother RPM/load transitions without a hard layer handoff
const SWEEP_RATE_MIN = 0.25, SWEEP_RATE_MAX = 4; // ear-safety on playbackRate

// Nearest RPM points straddling r in a sorted axis: [below, above, x].
// Outside the axis both ends are the nearest clip and x = 0 (solo).
function bracket(arr, r) {
  if (!arr.length) return null;
  let lo = arr[0], hi = arr[arr.length - 1];
  for (const p of arr) { if (p <= r) lo = p; if (p >= r) { hi = p; break; } }
  const x = hi > lo ? (r - lo) / (hi - lo) : 0;
  return [lo, hi, Math.min(1, Math.max(0, x))];
}

const DETUNE_PER_RPM = 0.2; // cents per rpm above the voice's anchor

export class EngineVoice {
  // voices: { on_low: {buf, rpm, vol}, off_low, on_high, off_high }
  // limiter: {buf, vol} | null. band: [lo, hi] rpm. limiterRange: [in, full].
  // ...or sweep mode: { points: [{name, buf}], limiter, limiterRpm, vol }.
  constructor({ voices, limiter, band, limiterRange, points, limiterRpm, vol }) {
    const b = getBus();
    this.ctx = b.ctx;
    // Single sum output, same shape as before.
    this.out = b.ctx.createGain();
    this.out.gain.value = 1;
    this.output = this.out;
    if (points) {
      // Keep each recording on one continuous transport. Crossing its native
      // RPM changes its weight without restarting it as the new lower neighbor.
      this.mode = 'sweep';
      this.vol = vol ?? 1;
      this.limiterRpm = limiterRpm || 8200;
      this.axis = { on: [], off: [] };
      this.layers = { on: [], off: [] };
      for (const point of points) {
        const match = SWEEP_NAME_RE.exec(point.name);
        if (!match || !point.buf) continue;
        const kind = match[1].toLowerCase(), rpm = Number(match[2]);
        if (!rpm || this.axis[kind].includes(rpm)) continue;
        const src = this.ctx.createBufferSource();
        src.buffer = peakNormalize(seamlessLoop(this.ctx, point.buf, 0.10));
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0;
        src.connect(g).connect(this.out);
        this.axis[kind].push(rpm);
        this.layers[kind].push({rpm, src, g, target: 0});
      }
      this.axis.on.sort((a, b) => a - b);
      this.axis.off.sort((a, b) => a - b);
      this.limV = null;
      this.limVol = 0.5;
      if (limiter && limiter.buf) {
        const src = b.ctx.createBufferSource();
        src.buffer = peakNormalize(seamlessLoop(b.ctx, limiter.buf, 0.02));
        src.loop = true;
        const g = b.ctx.createGain();
        g.gain.value = 0;
        src.connect(g);
        g.connect(this.out);
        this.limV = { src, g };
        this.limVol = limiter.vol == null ? 0.5 : limiter.vol;
      }
      this.started = false;
      return;
    }
    this.mode = 'legacy';
    this.band = band || [3000, 6500];
    this.limiterRange = limiterRange || [7000, 7900];
    this.voices = {};
    const defs = voices || {};
    for (const key of Object.keys(defs)) {
      const d = defs[key];
      if (!d || !d.buf) continue;
      const src = b.ctx.createBufferSource();
      src.buffer = peakNormalize(seamlessLoop(b.ctx, d.buf, 0.45));
      src.loop = true;
      const g = b.ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.out);
      this.voices[key] = { src, g, anchor: d.rpm || 1000, vol: d.vol == null ? 0.5 : d.vol };
    }
    if (limiter && limiter.buf) {
      const src = b.ctx.createBufferSource();
      src.buffer = peakNormalize(seamlessLoop(b.ctx, limiter.buf, 0.02));
      src.loop = true;
      const g = b.ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.out);
      this.voices.limiter = { src, g, anchor: 0, vol: limiter.vol == null ? 0.4 : limiter.vol };
    }
    this.started = false;
  }
  start() {
    if (this.started) return;
    this.started = true;
    if (this.mode === 'sweep') {
      const t0 = this.ctx.currentTime;
      for (const layers of Object.values(this.layers)) {
        for (const layer of layers) layer.src.start(t0);
      }
      if (this.limV) this.limV.src.start(t0);
      this._updateSweep(this.axis.off[0] || 1000, 0, t0);
      return;
    }
    for (const k of Object.keys(this.voices)) {
      try { this.voices[k].src.start(); } catch {}
    }
  }
  _setPair(kind, pair, load, r, t) {
    if (!pair) return;
    const [lo, hi, blend] = pair;
    const [lowWeight, highWeight] = eqPow(blend);
    for (const layer of this.layers[kind]) {
      const weight = layer.rpm === lo ? lowWeight : layer.rpm === hi ? highWeight : 0;
      const target = weight * load * this.vol;
      if (target !== layer.target) {
        layer.g.gain.setTargetAtTime(target, t, SWEEP_TC);
        layer.target = target;
      }
      if (weight > 0 || layer.g.gain.value > 0.001) {
        const rate = Math.max(SWEEP_RATE_MIN, Math.min(SWEEP_RATE_MAX, r / layer.rpm));
        layer.src.playbackRate.setTargetAtTime(rate, t, 0.025);
      }
    }
  }
  _updateSweep(r, th, t, pedal, limiting) {
    const [offW, onW] = eqPow(th);
    // Limiter: rpm at/above the limiter with the DRIVER's foot in it (the
    // sim's post-limiter throttle is already trimming by now — gating on it
    // would flutter). The target is binary; the smoothing is the fade.
    const foot = Number.isFinite(pedal) ? pedal : th;
    // Gate on the sim's own limiter state (a cut fired within the last
    // 120 ms — a bounce in progress), not just frames that end above the
    // threshold: the cut bites intra-frame, so end-of-frame rpm usually
    // reads the trough and a pure threshold gate starves. The gain smoothing
    // below is the fade in/out.
    const limT = (limiting || (r >= this.limiterRpm && foot > 0.05)) ? 1 : 0;
    if (this.limV) {
      try { this.limV.g.gain.setTargetAtTime(limT * this.limVol, t, 0.05); } catch {}
    }
    const duck = 1 - 0.45 * limT; // limiter in: layers step back a little
    // (0.45, not a full duck-out) so a sustained bounce still sounds like
    // the engine bouncing, not a rattle loop taking over the mix.
    this._setPair('on', bracket(this.axis.on, r), onW * duck, r, t);
    this._setPair('off', bracket(this.axis.off, r), offW * duck, r, t);
  }
  update({ rpm, throttle, pedal, limiting }) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    const r = Number.isFinite(rpm) ? Math.max(0, rpm) : 1400;
    const th = Math.min(1, Math.max(0, throttle || 0));
    if (this.mode === 'sweep') { this._updateSweep(r, th, t, pedal, limiting); return; }
    const [offW, onW] = eqPow(th);
    const [blo, bhi] = this.band;
    let loW = 1, hiW = 0;
    if (r > blo && r < bhi) {
      const x = (r - blo) / (bhi - blo);
      loW = Math.cos(x * 0.5 * Math.PI);
      hiW = Math.cos((1 - x) * 0.5 * Math.PI);
    } else if (!(r <= blo)) { loW = 0; hiW = 1; }
    const [lin, lfull] = this.limiterRange;
    const lim = r <= lin ? 0 : r >= lfull ? 1 : (r - lin) / (lfull - lin);
    const set = (key, w, pitched) => {
      const v = this.voices[key];
      if (!v) return;
      if (pitched) {
        // Detune clamp: healthy revs never exceed ~1600 cents; without the
        // clamp a runaway sim number becomes ear-destroying garbage.
        const det = Math.min(2400, Math.max(-2400, (r - v.anchor) * DETUNE_PER_RPM));
        try { v.src.detune.setTargetAtTime(det, t, 0.03); } catch {}
      }
      v.g.gain.setTargetAtTime(w * v.vol, t, 0.05);
    };
    set('on_low', onW * loW, true);
    set('off_low', offW * loW, true);
    set('on_high', onW * hiW, true);
    set('off_high', offW * hiW, true);
    set('limiter', lim, false);
  }
  dispose() {
    // Car switches only: quick fade, then stop. Never called per frame.
    try {
      const t = this.ctx.currentTime;
      if (this.mode === 'sweep') {
        for (const layers of Object.values(this.layers)) {
          for (const layer of layers) {
            layer.g.gain.setTargetAtTime(0, t, 0.03);
            layer.src.stop(t + 0.15);
          }
        }
        if (this.limV) { try { this.limV.src.stop(t + 0.15); } catch {} }
        return;
      }
      for (const k of Object.keys(this.voices)) {
        const v = this.voices[k];
        try { v.g.gain.setTargetAtTime(0, t, 0.03); } catch {}
        try { v.src.stop(t + 0.15); } catch {}
      }
    } catch {}
  }
}
