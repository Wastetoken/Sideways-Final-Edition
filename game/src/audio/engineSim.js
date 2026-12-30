// Engine + drivetrain simulation, ported from markeasting/engine-audio
// (src/Engine.ts + src/Drivetrain.ts) to plain JS. Runs as the game's RPM
// source: crank with real inertia, idle controller, soft/hard limiter, and
// a 6-speed box with timed shifts + rev-matched downshifts — PLUS a
// driveline load the reference doesn't have (it zeroes the load inertia).
// The pedal only ever sets throttle/air (torque); rpm is whatever the crank
// settles at against converter + lock-up load from the road, so launches
// flare to a stall, shifts dip, downshifts blip, and the limiter bounces,
// all of which the granular voice turns straight into sound.
// One port fix: rpm was (60*omega)/2*PI (~9.9x too high); it is
// 60*omega/(2*PI) here, so the limiter/bands trigger at the intended revs.
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function ratio01(value, start, end) {
  if (!(end > start)) return value >= end ? 1 : 0;
  return clamp01((value - start) / (end - start));
}

export class EngineSim {
  constructor() {
    this.init();
  }
  init(config) {
    this.idle = 1400;
    this.limiter = 9000;
    this.soft_limiter = 0;
    this.rpm = this.idle;
    // inertia of engine + clutch + flywheel [kg m^2]
    this.inertia = 1.0;
    this.limiter_ms = 0; // hard cutoff time
    this.limiter_delay = 100; // time while feeding throttle back in
    this.torque = 400; // Nm
    this.engine_braking = 200;
    this.throttle = 0;
    this.theta = 0;
    this.alpha = 0;
    this.omega = 0;
    this.prevTheta = 0;
    this.prevOmega = 0;
    this.dTheta = 0;
    this.omega_max = 0;
    // Driveline load (set per-frame by the gearbox, not a config curve):
    // the pedal only ever opens the throttle (torque above) — rpm is what
    // the crank settles at against THIS. loadOmega is the road-locked crank
    // speed for the current gear (wheel speed x total ratio); the lock-up
    // clutch pulls linearly toward it (stiff when hooked up) and the torque
    // converter pulls quadratically (fluid: weak at small slip, dominant at
    // large slip — so a stall speed EMERGES instead of being scripted).
    // loadScale is the clutch state: 1 engaged, 0 open (shifts), ~0.05
    // spinning tires. Zeros = legacy free dyno.
    this.loadOmega = 0;
    this.loadLockK = 0;
    this.loadConvC = 0;
    this.loadScale = 1;
    this.loadCap = 1200;
    if (config) Object.assign(this, config);
    if (!this.soft_limiter) this.soft_limiter = this.limiter * 0.99;
    this.omega_max = (2 * Math.PI * this.limiter) / 60;
    this.theta = 0;
    this.alpha = 0;
    this.omega = 0;
    this.prevTheta = 0;
    this.prevOmega = 0;
    this.dTheta = 0;
    this.rpm = 0;
    this._last_limiter = -1e9;
  }
  integrate(load_inertia, time, dt) {
    // limiter: soft-cut trims throttle in, hard-cut drops it, then feeds back
    if (this.rpm >= this.soft_limiter) {
      const r = ratio01(this.rpm, this.soft_limiter, this.limiter);
      this.throttle *= Math.pow(1 - r, 0.05);
    }
    if (this.rpm >= this.limiter) this._last_limiter = time;
    if (time - this._last_limiter >= this.limiter_ms) {
      const t = time - this._last_limiter;
      this.throttle *= ratio01(t, 0, this.limiter_delay);
    } else {
      this.throttle = 0.0;
    }
    // idle controller: holds the crank at idle off-throttle
    let idleTorque = 0;
    if (this.throttle < 0.1 && this.rpm < this.idle * 1.5) {
      const rIdle = ratio01(this.rpm, this.idle * 0.9, this.idle);
      idleTorque = (1 - rIdle) * this.engine_braking * 10;
    }
    const t1 = Math.pow(this.throttle, 1.2) * this.torque;
    const t2 = Math.pow(1 - this.throttle, 1.2) * this.engine_braking;
    // Driveline load: what the road does back to the crank through the
    // converter + lock-up clutch. Positive slip (crank leading the road)
    // resists, negative slip (road driving the crank, e.g. coasting) pushes.
    const ls = this.loadScale == null ? 1 : this.loadScale;
    const slip = this.omega - (this.loadOmega || 0);
    let load = (this.loadLockK || 0) * slip
      + (this.loadConvC || 0) * slip * Math.abs(slip);
    load *= ls;
    const cap = this.loadCap || 1200;
    if (load > cap) load = cap; else if (load < -cap) load = -cap;
    const torque = t1 - t2 + idleTorque - load;
    const I = load_inertia + this.inertia;
    const dAlpha = torque / I;
    this.prevTheta = this.theta;
    this.omega += dAlpha * dt;
    // Ear safety: the crank can never leave its physical envelope, and a
    // NaN (from any future coupling experiment) resets instead of
    // screaming through the voice at a million cents of detune.
    if (!Number.isFinite(this.omega) || !Number.isFinite(this.theta)) {
      this.omega = 0; this.theta = 0; this.prevTheta = 0;
    } else {
      this.omega = Math.min(1100, Math.max(-50, this.omega));
    }
    this.theta += this.omega * dt;
    this.dTheta = this.omega * dt;
    this.rpm = (60 * this.omega) / (2 * Math.PI);
  }
  update(h) {
    this.prevOmega = this.omega;
    const dTheta = (this.theta - this.prevTheta) / h;
    this.omega = dTheta;
  }
  solvePos(drivetrain, h) {
    if (drivetrain.gear === 0) return;
    const compliance = Math.max(0.0006 - 0.00015 * drivetrain.gear, 0.00007);
    const c = drivetrain.theta - this.theta;
    const corr1 = this.getCorrection(c, h, compliance);
    this.theta += corr1 * Math.sign(c);
  }
  solveVel(drivetrain, h) {
    let damping = 12;
    if (drivetrain.gear > 3) damping = 9;
    this.omega += (drivetrain.omega - this.omega) * damping * h;
  }
  getCorrection(corr, h, compliance = 0) {
    const w = corr * corr * 1 / this.inertia;
    const dlambda = -corr / (w + compliance / h / h);
    return corr * -dlambda;
  }
}

export class DrivetrainSim {
  constructor() {
    this.init();
  }
  init(config) {
    this.gear = 0;
    this.clutch = 1.0;
    this.downShift = false;
    this.gears = [3.4, 2.36, 1.85, 1.47, 1.24, 1.07];
    this.final_drive = 3.44;
    this.theta = 0;
    this.omega = 0;
    this.prevTheta = 0;
    this.prevOmega = 0;
    this.theta_wheel = 0;
    this.omega_wheel = 0;
    this.inertia = 0.15;
    this.damping = 12;
    this.compliance = 0.01;
    this.shiftTime = 50;
    // Real-box shift durations (ms): sequential dogbox is ~120 up / ~180
    // down. The reference road-car values (10/50/100) are arcade — a real
    // drift box takes longer, and the neutral window is the clutch-in time.
    this.upTime = 120;
    this.downTime = 180;
    if (config) Object.assign(this, config);
    this.theta = 0;
    this.omega = 0;
    this.prevTheta = 0;
    this.prevOmega = 0;
    this.theta_wheel = 0;
    this.omega_wheel = 0;
    this.gear = 0;
    this.downShift = false;
  }
  integrate(dt) {
    this.clutch = Math.min(1, Math.max(0, this.clutch));
    this.prevTheta = this.theta;
    this.theta += this.omega * dt;
  }
  update(h) {
    this.prevOmega = this.omega;
    const dTheta = (this.theta - this.prevTheta) / h;
    this.omega = dTheta;
  }
  solvePos(engine, h) {
    // Rigid clutch: conform as stiffly as the engine side (same per-gear
    // formula). The reference's soft 0.01 here let the engine-side
    // projection shred crank velocity through the velocity recompute
    // (2 s of full throttle made 375 rpm); symmetric stiffness revs true
    // (~3800 rpm in 2 s) with the structure untouched.
    const compliance = Math.max(0.0006 - 0.00015 * this.gear, 0.00007);
    const c = engine.theta - this.theta;
    const corr1 = this.getCorrection(c, h, compliance);
    this.theta += corr1 * Math.sign(c);
  }
  solveVel(engine, h) {
    let damping = this.damping;
    if (this.gear > 3) damping = this.damping * 0.75;
    this.omega += (engine.omega - this.omega) * damping * h;
  }
  getCorrection(corr, h, compliance = 0) {
    const w = corr * corr * 1 / this.inertia;
    const dlambda = -corr / (w + compliance / h / h);
    return corr * -dlambda;
  }
  getFinalDriveRatio() { return this.final_drive; }
  getGearRatio(gear) {
    gear = gear == null ? this.gear : gear;
    gear = Math.min(Math.max(0, gear), this.gears.length);
    return gear > 0 ? this.gears[gear - 1] : 0;
  }
  getTotalGearRatio() { return this.getGearRatio() * this.getFinalDriveRatio(); }
  changeGear(gear) {
    const prevRatio = this.getGearRatio(this.gear);
    const nextRatio = this.getGearRatio(gear);
    const ratioRatio = prevRatio > 0 ? nextRatio / prevRatio : 0;
    if (ratioRatio === 1) return;
    this.gear = 0; // neutral = clutch in
    const isDown = ratioRatio > 1;
    if (isDown) this.downShift = true;
    const dur = isDown ? (this.downTime || this.shiftTime)
                       : (this.upTime || this.shiftTime);
    // A car reset (R key / new run) bumps _gen and strands any in-flight
    // shift: the stale timeout must not engage its gear afterwards.
    const gen = this._gen || 0;
    setTimeout(() => {
      if ((this._gen || 0) !== gen) return;
      this.omega = this.omega * ratioRatio;
      this.gear = Math.min(Math.max(0, gear), this.gears.length);
      this.downShift = false;
    }, dur);
  }
  nextGear() { this.changeGear(this.gear + 1); }
  prevGear() { this.changeGear(this.gear - 1); }
}
