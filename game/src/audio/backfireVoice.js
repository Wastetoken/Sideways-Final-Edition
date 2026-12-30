// Exhaust popcorn, driven off the engine cycle rather than a wall clock.
//
// A backfire is an unburnt charge igniting in the hot exhaust — it happens on
// combustion events, so the cadence follows the firing order, not a timer.
// Chance is rolled once per firing event (rpm and cylinder count), pops land
// on that grid with small jitter, and a cluster counter gates them into bursts
// with real gaps between. The loud one is a discrete crack, not a swell.
//
// SOURCE: lift only. The limiter does not pop on its own — the latch only arms
// when the revs you lifted FROM were high (LIFT_RPM), so a lift off a lugging
// motor does nothing.
//
// POSITION: the exhaust is one source, so the whole voice goes through a
// single panner at the end of the chain. Only pitch and timbre vary between
// pops, never position.
import { getBus } from './audioBus.js';

function makeNoise(ctx, white) {
  const sr = ctx.sampleRate, len = Math.floor(sr);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  if (white) {
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.8;
    return buf;
  }
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    d[i] = (last * 3.5 + w * 0.18) * 0.7;
  }
  let peak = 0;
  for (let i = 0; i < len; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
  if (peak > 0.001) {
    const k = 0.9 / peak;
    for (let i = 0; i < len; i++) d[i] *= k;
  }
  return buf;
}

function makeCurve(n, drive) {
  const c = new Float32Array(n);
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(x * drive) / norm;
  }
  return c;
}

const LIFT_COOLDOWN = 0.06;
const POP_CAP = 70;
const OVERRUN_HOLD = 1.2;
const LIFT_RPM = 0.55;   // revs you must lift FROM before anything pops
const CYL = 4;

export class BackfireVoice {
  constructor(dest) {
    const b = getBus();
    const ctx = b.ctx;
    this.ctx = ctx;
    this.dest = dest || b.sfx || b.input;
    this.brown = makeNoise(ctx, false);
    this.white = makeNoise(ctx, true);
    this._chain = [];
    this.errs = 0;
    this.pops = 0;
    this.events = 0;
    this.tuned = true;

    // trim -> drive -> tone -> comp -> pan -> dest. One panner for the whole
    // voice: it is one pipe.
    this.trim = ctx.createGain();
    this.trim.gain.value = 2.0;
    this._chain.push(this.trim);
    let tail = this.trim;
    if (typeof ctx.createWaveShaper === 'function') {
      const drive = ctx.createWaveShaper();
      drive.curve = makeCurve(2048, 3.1);
      drive.oversample = '2x';
      tail.connect(drive);
      tail = drive;
      this._chain.push(drive);
    }
    if (typeof ctx.createBiquadFilter === 'function') {
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 7600;
      tail.connect(tone);
      tail = tone;
      this._chain.push(tone);
    }
    if (typeof ctx.createDynamicsCompressor === 'function') {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 6;
      comp.ratio.value = 3;
      comp.attack.value = 0.008;
      comp.release.value = 0.15;
      tail.connect(comp);
      tail = comp;
      this._chain.push(comp);
    }
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = 0;
      tail.connect(pan);
      tail = pan;
      this._chain.push(pan);
      this.pan = pan;
    } else {
      this.pan = null;
    }
    tail.connect(this.dest);

    this.lastTrain = -10;
    this.audible = true;
    this._phase = 0;
    this._cluster = 0;
    this._live = 0;
    this._overrun = 0;
    this._prevThr = 0;
    this._nextBang = 0;

    this._onState = () => {
      if (ctx.state === 'running') {
        this.lastTrain = -10; this._phase = 0; this._cluster = 0;
        this._live = 0; this._overrun = 0; this._nextBang = 0;
      }
    };
    ctx.addEventListener?.('statechange', this._onState);
  }
  _running() { return this.ctx.state === 'running'; }
  setAudible(on) {
    this.audible = !!on;
    this._phase = 0; this._cluster = 0;
    if (!on) { this._live = 0; this._overrun = 0; }
  }
  setPan(v) {
    if (this.pan) this.pan.pan.setTargetAtTime(
      Math.min(1, Math.max(-1, v)), this.ctx.currentTime, 0.05);
  }
  _release(ms) {
    setTimeout(() => { if (this._live > 0) this._live--; }, ms);
  }

  pop(when, amp, bodyCut, decay, bright) {
    if (!this._running()) return;
    if (this._live >= POP_CAP || !this.white || !this.brown) return;
    try {
      this._pop(when, amp, bodyCut, decay, bright);
    } catch (e) {
      this.errs++;
      try { this._pop(when, amp, bodyCut, decay, bright); } catch { }
    }
  }
  // one pop: hard bright crack, short low thump behind it. Position is the
  // chain's panner, so nothing here touches stereo.
  _pop(when, amp, bodyCut, decay, bright) {
    const ctx = this.ctx;
    this._live++;
    this.pops++;

    const cd = 0.003 + Math.random() * 0.008;
    const click = ctx.createBufferSource();
    click.buffer = this.white;
    click.playbackRate.value = 1.0 + Math.random() * 1.4;
    const cf = ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.value = 900 + Math.random() * 3100;
    cf.Q.value = 0.8 + Math.random() * 1.4;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, when);
    cg.gain.exponentialRampToValueAtTime(Math.max(0.0012, amp * bright), when + 0.0015);
    cg.gain.linearRampToValueAtTime(0.0001, when + cd);
    click.connect(cf); cf.connect(cg); cg.connect(this.trim);
    try { click.start(when, Math.random() * 0.5); click.stop(when + cd + 0.02); }
    catch { try { click.start(when); } catch { } }
    click.onended = () => { try { click.disconnect(); cf.disconnect(); cg.disconnect(); } catch { } };
    this._release((cd + 0.1) * 1000);

    const body = ctx.createBufferSource();
    body.buffer = this.brown;
    body.playbackRate.value = 0.55 + Math.random() * 0.6;
    const bf = ctx.createBiquadFilter();
    bf.type = 'lowpass';
    bf.frequency.value = bodyCut;
    bf.Q.value = 1.0 + Math.random() * 1.8;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.exponentialRampToValueAtTime(Math.max(0.0012, amp * 0.8), when + 0.003);
    bg.gain.linearRampToValueAtTime(0.0001, when + decay);
    body.connect(bf); bf.connect(bg); bg.connect(this.trim);
    try { body.start(when, Math.random() * 0.5); body.stop(when + decay + 0.03); }
    catch { try { body.start(when); } catch { } }
    body.onended = () => {
      if (this._live > 0) this._live--;
      try { body.disconnect(); bf.disconnect(); bg.disconnect(); } catch { }
    };
    this._release((decay + 0.1) * 1000);
  }
  // the loud one: one sharp crack, tiny sub, done in under 100 ms
  bang(when, k) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, when);
    o.frequency.exponentialRampToValueAtTime(46, when + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.7 * k + 0.06, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);
    o.connect(g); g.connect(this.trim);
    try { o.start(when); o.stop(when + 0.12); } catch { }
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch { } };
    this.pop(when, 0.75 * k + 0.3, 190 + Math.random() * 110, 0.075, 1.3);
  }
  selftest(n = 24) {
    const now = this.ctx.currentTime;
    for (let i = 0; i < n; i++) this.pop(now + 0.02 + i * 0.05, 0.5, 420, 0.02, 1.3);
    return {
      pops: this.pops, errs: this.errs, live: this._live,
      running: this._running(),
      white: this.white && this.white.length, brown: this.brown && this.brown.length,
    };
  }
  trigger(intensity, delay = 0) {
    if (!this._running()) return 0;
    const at = this.ctx.currentTime;
    if (at - this.lastTrain < LIFT_COOLDOWN) return 0;
    const k = Math.min(1, Math.max(0, intensity));
    if (k < 0.08) return 0;
    this.lastTrain = at;
    this._overrun = OVERRUN_HOLD * (0.6 + k * 0.4);
    this._cluster = 4 + Math.floor(k * 10);
    this._phase = 0;
    let bangK = 0;
    if (k > 0.5 && Math.random() < 0.7) {
      try { this.bang(at + 0.008 + delay, k); } catch { this.errs++; }
      bangK = k;
    }
    return bangK;
  }
  update(dt, { throttle, rpm01, speed01, rpm }) {
    if (dt <= 0) return;
    if (!this._running()) { this._phase = 0; this._prevThr = throttle; return; }
    if (!this.tuned) { this._prevThr = throttle; return; }

    const r = rpm > 0 ? rpm : rpm01 * 7900;
    const firing = 30 / Math.max(500, r);

    // lift detection — only arms if the revs being lifted from are high
    if (this._prevThr > 0.35 && throttle < 0.12) {
      if (rpm01 > LIFT_RPM) {
        this._overrun = OVERRUN_HOLD;
        this._phase = 0;
      } else {
        this._overrun = 0;
      }
    } else if (this._overrun > 0) {
      this._overrun = Math.max(0, this._overrun - dt);
    }
    this._prevThr = throttle;

    if (this._overrun <= 0) {
      this._phase = Math.min(this._phase, firing);
      return;
    }

    const now = this.ctx.currentTime;
    const hold = this._overrun / OVERRUN_HOLD;
    const chance = (0.18 + rpm01 * 0.42) * (0.3 + hold * 0.7);

    this._phase += dt;
    let guard = 0;
    while (this._phase >= firing && guard++ < 24) {
      this._phase -= firing;
      this.events++;
      if (this._cluster > 0) {
        this._cluster--;
        if (Math.random() < chance) {
          this._emit(now, firing, chance, rpm01);
        } else {
          this._cluster = 0;
        }
      } else if (Math.random() < chance * 0.4) {
        this._cluster = 1 + Math.floor(Math.random() * 4);
        this._emit(now, firing, chance, rpm01);
      }
    }
  }
  _emit(now, firing, chance, rpm01) {
    const jit = (Math.random() - 0.5) * firing * 0.5;
    const amp = (0.2 + Math.random() * 0.3) * (0.5 + chance * 0.8);
    this.pop(
      now + Math.max(0, jit),
      amp,
      200 + Math.random() * 500,
      0.01 + Math.random() * 0.022,
      1.1 + Math.random() * 0.6
    );
    if (rpm01 > 0.75 && now > this._nextBang && Math.random() < 0.1) {
      this._nextBang = now + 0.35 + Math.random() * 0.7;
      try { this.bang(now + 0.004, 0.45 + Math.random() * 0.4); } catch { this.errs++; }
    }
  }
  dispose() {
    this.ctx.removeEventListener?.('statechange', this._onState);
    for (const n of this._chain) { try { n.disconnect(); } catch { } }
  }
}
