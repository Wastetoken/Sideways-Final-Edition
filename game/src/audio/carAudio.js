// Per-car composer: granular EngineVoice + SquealVoice + TurboVoice
// behind one carGain. This is the ONLY module that knows the game's car state.
//
// RPM, gear, load and ignition cut come from the vehicle. Keep the raw
// pedal separate so a torque cut never masquerades as a driver lift.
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
import { IDLE_RPM, REDLINE_RPM } from '../physics.js';

const LIFT_WINDOW = 0.12;
export class CarAudio {
  constructor({ engine, squeal, bov }) {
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
    this.engine.output.connect(this.carGain);
    this.squeal.output.connect(this.carGain);
    this.engine.start();
    this.squeal.start();
    this.audible = false;
    this.t = 0;
    this.resetSim();
  }
  setAudible(on) {
    this.audible = !!on;
    this.carGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.1);
    this.backfire.setAudible(this.audible && !!this.turboEnabled);
    if (!on) { this.armed = false; this.prevThrottle = 0; }
  }
  resetSim() {
    this.gear = 1;
    this.rpm = IDLE_RPM;
    this.load = 0;
    this._lastShift = -Infinity;
    this.shifting = false;
    this.armed = false;
    this.lastHighT = -Infinity;
    this.lastHighVal = this.prevThrottle = 0;
    this.engine.update({rpm:this.rpm, throttle:0, limiting:false});
  }
  update(dt, carState) {
    this.t += dt;
    const {rpm,gear,load,limiting,throttle01:thr} = carState;
    if (gear !== this.gear) {
      this._lastShift = this.t;
      this.gear = gear;
    }
    // Briefly unload the exhaust during a shift. Pitch follows the
    // actual ratio change, including the time the engine takes to settle.
    this.shifting = this.t - this._lastShift < .095;
    this.rpm = rpm;
    const rpm01 = Math.min(1, Math.max(.08, rpm / REDLINE_RPM));
    this.load = this.shifting ? 0 : load;
    this.engine.update({rpm, throttle:this.load, limiting});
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
