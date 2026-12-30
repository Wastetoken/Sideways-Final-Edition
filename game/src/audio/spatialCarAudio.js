// Camera-relative HRTF emitter. Listener stays at origin facing -Z; the source
// is transformed by the inverse of the real rendered camera orientation.
// Coordinates are metres, including Map Maker's per-track scale correction.
// Only the vehicle stack uses this chain; music, weather beds and HUD do not.
export class SpatialCarAudio {
  constructor(bus) {
    this.ctx = bus.ctx;
    this.input = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 14000;
    this.filter.Q.value = 0.35;
    this.panner = this.ctx.createPanner();
    this.panner.panningModel = 'HRTF';
    this.panner.distanceModel = 'inverse';
    this.panner.refDistance = 2.7;
    this.panner.maxDistance = 1000;
    this.panner.rolloffFactor = 0.9;
    this.panner.coneInnerAngle = 360;
    this.panner.coneOuterAngle = 360;
    this.input.connect(this.filter);
    this.filter.connect(this.panner);
    this.panner.connect(bus.sfx || bus.input);
    this.state = { distance: 2.7, filterHz: 14000, view: '2d' };
    this.panner.positionZ.value = -2.7;
  }
  update(debug, unitsPerMeter, view = '2d') {
    let x = 0, y = 0, z = -2.7;
    const camera = debug?.camera, car = debug?.carGroup, T = debug?.THREE;
    if (camera && car && T && Number.isFinite(unitsPerMeter) && unitsPerMeter > 0) {
      // Car root and actual render camera both live in the same world space.
      if (!this.source) {
        this.source = new T.Vector3(); this.eye = new T.Vector3();
        this.carQ = new T.Quaternion(); this.eyeQ = new T.Quaternion();
        this.delta = new T.Vector3();
      }
      car.getWorldPosition(this.source);
      car.getWorldQuaternion(this.carQ);
      // Position of the engine area, in metres relative to the car root.
      this.delta.set(0, 0.45 * unitsPerMeter, 0.9 * unitsPerMeter).applyQuaternion(this.carQ);
      this.source.add(this.delta);
      camera.getWorldPosition(this.eye);
      camera.getWorldQuaternion(this.eyeQ).invert();
      this.delta.copy(this.source).sub(this.eye).divideScalar(unitsPerMeter).applyQuaternion(this.eyeQ);
      if (Number.isFinite(this.delta.x + this.delta.y + this.delta.z)) {
        ({x, y, z} = this.delta);
      }
    }
    const distance = Math.hypot(x,y,z);
    // Cabin/close-mic sound is less bright than exposed hood/exterior audio.
    // Air absorption is approximated separately from distance attenuation.
    const nearHz = view === 'gopro' ? 6500 : 17000;
    const filterHz = Math.max(900, nearHz / (1 + Math.max(0, distance - 3) * 0.045));
    const t = this.ctx.currentTime;
    const snap = this.state.view !== view || Math.hypot(x - (this.state.x ?? 0), y - (this.state.y ?? 0), z - (this.state.z ?? -2.7)) > 30;
    const tc = snap ? 0.012 : 0.025;
    this.panner.positionX.setTargetAtTime(x,t,tc);
    this.panner.positionY.setTargetAtTime(y,t,tc);
    this.panner.positionZ.setTargetAtTime(z,t,tc);
    this.filter.frequency.setTargetAtTime(filterHz,t,0.06);
    this.state = { distance, filterHz, view, x, y, z };
  }
  dispose() {
    this.input.disconnect(); this.filter.disconnect(); this.panner.disconnect();
  }
}
