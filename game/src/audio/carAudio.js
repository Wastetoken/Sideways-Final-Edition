// Per-car composer: granular EngineVoice + SquealVoice + TurboVoice
// behind one carGain. This is the ONLY module that knows the game's car state.
//
// update(dt, carState) maps carState to the voices. carState:
//   { speed01, throttle01, slip01, airborne, stalled }
//   speed01   — |speed| / topSpeed, 0..1
//   throttle01— 0..1 driver throttle
//   slip01    — 0 below the slide threshold, rising to 1+ in a real drift
//   airborne/stalled — flags; BOV never fires while either is set
//
// Blow-off logic (lives HERE, not in TurboVoice): track the throttle.
// Fire when it was above 0.6 and drops below 0.2 within ~120ms — a quick
// lift, not a slow roll-off. Intensity = that throttle * rpm01. No fire
// below 25% of redline. Re-arm only after throttle exceeds 0.6 again.
import { getBus } from './audioBus.js';
import { SpatialCarAudio } from './spatialCarAudio.js';
import { EngineVoice } from './engineVoice.js';
import { SquealVoice } from './squealVoice.js';
import { TurboVoice } from './turboVoice.js';
import { BackfireVoice } from './backfireVoice.js';
import { EngineSim, DrivetrainSim } from './engineSim.js';

const LIFT_WINDOW = 0.12;
const SIM_SUB = 20; // substeps per physics step, verbatim from their Vehicle
const DOWN_RPM = 3000; // auto-downshift below this (their keys were manual)
const SHIFT_COOLDOWN = 0.12; // s between auto shifts (their setTimeout shifts)

export class CarAudio {
  constructor({ engine, squeal, bov, sim }) {
    const b = getBus();
    this.ctx = b.ctx;
    this.carGain = b.ctx.createGain();
    this.carGain.gain.value = 0;
    this.spatial = new SpatialCarAudio(b);
    this.carGain.connect(this.spatial.input);
    this.engine = new EngineVoice(engine);
    this.squeal = new SquealVoice(squeal);
    this.turbo = new TurboVoice(bov, this.carGain);
    this.backfire = new BackfireVoice(this.carGain);
    // THEIR drivetrain sim as the RPM source, with OUR driveline load: the
    // reference zeroes the load inertia (free dyno), but the pedal must only
    // set throttle/air — so road speed feeds back as converter + lock-up
    // load each frame and rpm is the equilibrium, never a script.
    this.simE = new EngineSim();
    this.simD = new DrivetrainSim();
    const s = sim || {};
    this.simE.init(s.engine);
    this.simD.init(s.drive);
    this.simD.gear = 1;
    this._simT = 0; // ms (their limiter times are milliseconds)
    this._lastShift = -9;
    this._blip = 0.8; // rev-match level for the next downshift window
    // The crank's pull follows the tune's power (carState.pull, normalized
    // 1.0 = stock): weak setup revs lazy, hot setup snaps. Applied to the
    // torque only, so shift points, dips, limiter and braking are untouched —
    // WOT still runs to the limiter, just slower or quicker getting there.
    this._baseTorque = this.simE.torque || 400;
    const lim = (s.engine && s.engine.limiter) || 9000;
    this._upRpm = lim * 0.96;
    this._upLatch = false; // set on upshift, cleared once revs fall back
    this.rpm = this.simE.idle || 1400;
    this.engine.output.connect(this.carGain);
    this.squeal.output.connect(this.carGain);
    this.engine.start();
    this.squeal.start();
    this.audible = false;
    this.t = 0;
    this.lastHighT = -10;
    this.lastHighVal = 0;
    this.armed = false;
    this.prevThrottle = 0;
  }
  // Road-true gear tops from the actual ratios: top speed in gear G is
  // proportional to 1/totalRatio(G), normalized so top gear tops at 1.0.
  // (Final drive cancels: top(G) = gears[N-1]/gears[G-1].) The old box
  // shifted on crank rpm alone, so the load-free dyno ran 1->6 in ~5 s and
  // then sat bouncing the limiter in 6th while crawling — short gears and a
  // permanent redline. Shifts are now gated on road speed, so gear length
  // follows the car, not the free crank.
  _gearTop(g) {
    const D = this.simD;
    const n = D.gears.length;
    if (!(g >= 1) || !(g <= n)) return 1;
    const topGear = D.gears[n - 1] || 1;
    const cur = D.gears[g - 1] || topGear;
    if (!(cur > 0)) return 1;
    return Math.min(1, topGear / cur);
  }
  setAudible(on) {
    this.audible = !!on;
    this.carGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.1);
    this.backfire.setAudible(this.audible && !!this.turboEnabled);
    if (!on) { this.armed = false; this.prevThrottle = 0; }
  }
  resetSim() {
    // A placed car starts in 1st at idle — like a real auto box at a
    // standstill. Without this, revving while parked runs the dyno up to
    // 6th, and the next launch starts stranded in top gear (no upshift
    // action until a sub-3000 coast drags it back down).
    const E = this.simE, D = this.simD;
    D._gen = (D._gen || 0) + 1; // strand any in-flight shift timeout
    const idle = E.idle || 1400;
    E.rpm = idle;
    E.omega = (2 * Math.PI * idle) / 60;
    E.theta = 0; E.alpha = 0; E.prevTheta = 0; E.prevOmega = 0; E.dTheta = 0;
    E.throttle = 0; E._last_limiter = -1e9;
    D.gear = 1; D.downShift = false;
    D.theta = 0; D.omega = 0; D.prevTheta = 0; D.prevOmega = 0;
    D.theta_wheel = 0; D.omega_wheel = 0;
    this._upLatch = false; this._lastShift = -9;
    this._blip = 0.8;
    E.torque = this._baseTorque || 400;
    E.loadOmega = 0; E.loadLockK = 0; E.loadConvC = 0; E.loadScale = 1;
    this.rpm = idle;
  }
  update(dt, carState) {
    this.t += dt;
    const thr = carState.throttle01;
    // Run THEIR simulation: auto-shift by rpm (their demo shifted manually),
    // rev-match blip on downshifts (verbatim from their Simulator), 20
    // substeps of integrate/solve/update per step (verbatim Vehicle).
    // Reverse holds its gear (no upshifting backwards); the foot brake
    // drags the geartrain like their S key, dt-scaled to the substep.
    const E = this.simE, D = this.simD;
    const rev = !!carState.reversing;
    E.torque = (this._baseTorque || 400) *
      Math.min(1.6, Math.max(0.4, carState.pull || 1));
    // Drifters hold the gear through the corner and ride the limiter —
    // upshifting mid-slide kills it. Slip past ~14 deg holds the box.
    const drifting = (carState.slip01 || 0) > 0.3;
    // Auto-shift with a re-arm latch: their box only rescales the geartrain
    // side on a shift, so the crank barely dips through the soft coupling
    // and the same threshold refires instantly (machine-gun 2-3-4-5-6). We
    // drop the crank by the same ratio immediately for a real shift dip,
    // and bar the next upshift until revs fall 1200 back — a human with
    // their manual buttons does this by feel; the auto-box needs it coded.
    if (E.rpm < this._upRpm - 1200 || E.rpm > this._upRpm) this._upLatch = false;
    // Road-appropriate gear from normalized road speed (already in carState).
    // The crank is a free dyno with no road load, so without this the box
    // only steps down under 3000rpm — a lift from a fast 6th never gets
    // there and it sits redlining. When revs have fallen clear of the
    // upshift dip zone (upRpm - 2000 clears every upshift dip except 1->2,
    // which the two-gear gap below covers) and the road wants at least two
    // gears fewer, step down toward it. Same cooldown/neutral/blip path as
    // a manual downshift, and it sets the upshift latch so the rev-match
    // flare can't instantly re-trigger an upshift.
    const roadGear = Math.min(D.gears.length,
      1 + Math.floor((carState.speed01 || 0) * D.gears.length));
    const speed01 = carState.speed01 || 0;
    if (!D.downShift && D.gear !== 0 && this.t - this._lastShift > SHIFT_COOLDOWN) {
      const topCur = this._gearTop(D.gear);
      const topPrev = D.gear > 1 ? this._gearTop(D.gear - 1) : 0;
      if (!rev && !drifting && !this._upLatch && E.rpm > this._upRpm && D.gear < D.gears.length &&
          speed01 >= topCur * 0.88) {
        E.omega *= D.getGearRatio(D.gear + 1) / D.getGearRatio(D.gear);
        D.nextGear(); this._lastShift = this.t; this._upLatch = true;
      }
      else if (!rev && thr < 0.5 && (carState.speed01 || 0) < 0.04 &&
               D.gear > 1 && E.rpm < this._upRpm - 2000) {
        D._gen = (D._gen || 0) + 1;
        D.gear = 1; D.downShift = false;
        this._lastShift = this.t; this._upLatch = false; this._blip = 0.8;
      }
      else if (E.rpm < DOWN_RPM && D.gear > 1) {
        E.omega *= D.getGearRatio(D.gear - 1) / D.getGearRatio(D.gear);
        D.prevGear(); this._lastShift = this.t; this._blip = 0.8;
      }
      // Too slow for this gear: the crank can sit at redline in 6th while
      // crawling (torque with nowhere to go), so revs never fall to the
      // pull-down below. Step down on road speed alone (no E.omega rescale —
      // the crank is already far above the road-locked rpm, so a ratio
      // step-up would over-rev past the limiter; the converter load below
      // glides it down to the new gear instead).
      else if (!rev && D.gear > 1 && speed01 < topPrev * 0.72) {
        D.prevGear(); this._lastShift = this.t; this._upLatch = true;
        this._blip = 0.2;
      }
      else if (E.rpm < this._upRpm - 2000 && D.gear > roadGear + 1) {
        E.omega *= D.getGearRatio(D.gear - 1) / D.getGearRatio(D.gear);
        D.prevGear(); this._lastShift = this.t; this._upLatch = true;
        // Whisper blip, not the full 0.8: this is a coasting downshift, so
        // the crank is already falling into the next gear and the flare
        // rescale does the rev-matching. A full blip on the load-free crank
        // adds ~1500rpm in the 180ms window, rockets past the upshift line,
        // and machine-guns 3<->4 for the whole coast-down.
        this._blip = 0.2;
      }
    }
    // Clutch + flat-shift, for real: the neutral window is clutch-in, so
    // the shaft solves are skipped (free crank); upshifts cut the throttle
    // to 0.05 (ignition cut — revs fall into the next gear), downshifts
    // keep their 0.8 rev-match blip. Re-engagement is the clutch dump.
    const shiftingUp = D.gear === 0 && !D.downShift;
    E.throttle = D.downShift ? (this._blip || 0.8) : (shiftingUp ? 0.05 : thr);
    // Driveline load for the substeps below (recomputed every frame — the
    // pedal only sets throttle/air; rpm is whatever the crank settles at
    // against this). Road-locked crank speed for the CURRENT gear: wheel
    // speed x total ratio, so it climbs with the car and drops across an
    // upshift by the ratio step. Converter (quadratic) always present;
    // lock-up clutch (linear) fades in 10->20% speed; open (0) in the
    // neutral window so flare/cut/blip live there untouched; ~0.05
    // mid-drift (spinning tires can't hold the crank — it rides up to the
    // limiter and the gear-hold above keeps it there).
    {
      const n = D.gears.length;
      const limR = E.limiter || 8200;
      const topR = D.gears[n - 1] || 1;
      const curR = (D.gear >= 1 && D.gear <= n) ? D.gears[D.gear - 1] : topR;
      E.loadOmega = (2 * Math.PI * Math.min(1, Math.max(0, speed01)) * limR * (curR / topR)) / 60;
      const lockBlend = Math.min(1, Math.max(0, (speed01 - 0.10) / 0.10));
      E.loadLockK = 18 * lockBlend;
      E.loadConvC = 0.003;
      E.loadScale = (D.gear === 0) ? 0 : (drifting ? 0.05 : 1);
    }
    const h = dt / SIM_SUB, hms = (dt * 1000) / SIM_SUB;
    for (let i = 0; i < SIM_SUB; i++) {
      const tt = this._simT + hms * (i + 1);
      E.integrate(0, tt, h);
      D.integrate(h);
      // No shaft velocity solves: the old mutual viscous pull had no road
      // reference and fought the converter balance, so the geartrain is now
      // just the gear-state machine + shift timing (D still tracks ratios
      // for the dip rescale on engagement). Neutral is clutch-in by
      // construction (loadScale 0 above).
      E.update(h);
      D.update(h);
    }
    this._simT += dt * 1000;
    // The voice runs on the SIM's rpm + post-limiter throttle — a gear drop
    // at fixed road speed, a blip, a limiter bounce all read in the exhaust.
    const rpm = E.rpm;
    this.rpm = rpm;
    const rpm01 = Math.min(1, Math.max(0.08, rpm / 7900));
    // Limiter state straight from the sim: a cut fired within the last
    // 120 ms means a bounce is in progress, even when this frame's rpm
    // reads the trough.
    const limiting = (this._simT - E._last_limiter) < 120;
    this.engine.update({ rpm, throttle: E.throttle, pedal: thr, limiting });
    const slipEff = (carState.airborne || carState.stalled) ? 0 : carState.slip01;
    this.squeal.update({ slip: slipEff });
    // Sideways turbo ownership gate: stock never arms BOV or backfire.
    if (!this.turboEnabled) {
      if (this._turboWasEnabled) this.backfire.setAudible(false);
      this._turboWasEnabled = false;
      this.armed = false; this.lastHighT = -10; this.prevThrottle = 0;
      return;
    }
    if (!this._turboWasEnabled) this.backfire.setAudible(this.audible);
    this._turboWasEnabled = true;
    this.backfire.update(dt, { throttle: thr, rpm01, speed01: carState.speed01, rpm });
    // blow-off on quick lift: previous frame above 0.6, this frame below 0.2
    if (thr > 0.6) {
      this.armed = true;
      this.lastHighT = this.t;
      this.lastHighVal = thr;
    } else if (this.armed && thr < 0.2 && this.prevThrottle > 0.6) {
      if (this.t - this.lastHighT <= LIFT_WINDOW && rpm01 >= 0.25 &&
          !carState.airborne && !carState.stalled && this.audible) {
        this.turbo.trigger(this.lastHighVal * rpm01);
      }
      // backfire wants a hotter motor than the BOV: hard lift at real revs
      // fires a crackle train, occasionally led by a big bang.
      if (this.t - this.lastHighT <= LIFT_WINDOW && rpm01 >= 0.3 &&
          !carState.airborne && !carState.stalled && this.audible) {
        this.backfire.trigger(this.lastHighVal * rpm01);
      }
      this.armed = false;
    }
    this.prevThrottle = thr;
  }
  dispose() {
    this.engine.dispose();
    this.squeal.dispose();
    this.turbo.dispose();
    this.backfire.dispose();
    try {
      const t = this.ctx.currentTime;
      this.carGain.gain.setTargetAtTime(0, t, 0.03);
      const g = this.carGain;
      setTimeout(() => { try { g.disconnect(); this.spatial.dispose(); } catch {} }, 200);
    } catch {}
  }
}
