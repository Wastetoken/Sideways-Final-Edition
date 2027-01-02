import * as road95 from './ground95.js';
// Rapier chassis in SI units. Suspension, tire contact and aerodynamic drag
// produce all free-driving motion. The driver always commands steering direction.
// The public car fields retain the game's world-unit / fixed-step convention.
export const BUILD = '66.5';

export const IDLE_RPM = 1100;
export const REDLINE_RPM = 7500;

export const DRIFT_DEFAULTS = Object.freeze({
  maxSpeed: 4,
  maxReverseSpeed: -5,
  accelerationFactor: 0.26,
  driftFactor: 1.0,
  turnFactor: 0.53,
  steeringTravel: 47,
  oversteer: 2.75,
  decelerationFactor: 0.17,
  eBrakeDecay: 0.975,
  abs: 0,
  brakeBias: 72,
  diffLock: 100,
});
// Mechanical settings shared with the tuning readouts. Existing save keys
// remain valid. The hydraulic control previously ran from strong to weak.
export function setupValues(p) {
  return {
    rackRate: (p.turnFactor / .34) ** .8,
    gearing: p.maxSpeed / 5,
    reverse: Math.abs(p.maxReverseSpeed) * 2,
    drive: p.accelerationFactor / .18,
    axleTorque: (p.accelerationFactor / .18) ** .38,
    rearGrip: 1 - (p.driftFactor - 2.05) * .13,
    rearStiffness: 1 - (p.oversteer - 1.7) * .35,
    brake: p.decelerationFactor / .19,
    hand: Math.exp((.975-p.eBrakeDecay)*66)
  };
}

// Step-level tuning. Speeds are world-units/step at 1/60s unless noted.
export const PHYS = Object.freeze({
  FPS: 60,
  DT: 1 / 60,
  SCALE: 8, // world units per meter
  // legacy keys (kept so old imports never break; unused by rapier path)
  ANGULAR_DAMPING: 0.94,
  DRIFT_DAMPING: 0.94,
  COAST_DRAG: 0.98,
  TURN_DRAG: 0.94,
  MAX_SMOKE: 500,
  YAW_DAMP: 0.004,
  KU_BASE: 0.010,
  K_REAR: 0.085,
  WHEEL_A: 15,
  WHEEL_B: 15,
  C_FRONT: 0.06,
  C_REAR: 0.075,
  MU_FRONT: 1.2,
  MU_REAR: 0.85,
  DRAG_C0: 0.0009,
  DRAG_C1: 0.00012,
  SCRUB_K: 0.0028,
  STEER_T_A: 0.06,
  STEER_T_R: 0.07,
  LOAD_K: 0.9,
  SUSP_T_C: 0.07,
  SUSP_T_R: 0.16,
  ROLL_MAX: 0.055,
  PITCH_MAX: 0.06,
  // --- Rapier / Godot port constants (SI units) ---
  R_WHEEL_RADIUS: 0.33,
  R_REST_LENGTH: 0.42,
  R_MAX_TRAVEL: 0.44,
  R_SPRING: 28500.0,
  R_BUMP_DAMPING: 3450,
  R_REBOUND_DAMPING: 4250,
  R_FRONT_RATE: 36000,
  R_REAR_RATE: 34000,
  R_BUMP_STOP: 65000.0,
  R_ARB: 11200.0,
  R_MASS: 1280.0,
  R_LIN_DAMP: 0,
  R_ANG_DAMP: 0,
  R_BRAKE: 8900.0,
  R_AERO: 0.38,
  R_GRIP_F: 1.30,
  R_GRIP_R: 1.44,
});

// Godot hardpoints, body-local, meters: FL FR RL RR (front = -Z).
const WHEEL_OFFSETS = [
  { x: -0.79, y: 0.64, z: -1.38 },
  { x: 0.79, y: 0.64, z: -1.38 },
  { x: -0.79, y: 0.64, z: 1.35 },
  { x: 0.79, y: 0.64, z: 1.35 },
];
const RAPIER_URL =
  'https://esm.sh/@dimforge/rapier3d-compat@0.21.0';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
let S = 8; // active track's world-units per meter
const DT = 1 / 60;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function wrapDeg(a) {
  a %= 360;
  if (a > 180) a -= 360;
  else if (a < -180) a += 360;
  return a;
}
function wrapRad(a) {
  a %= Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  else if (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function moveToward(v, t, d) {
  if (v < t) return Math.min(t, v + d);
  if (v > t) return Math.max(t, v - d);
  return t;
}

// ---------------- Rapier world singleton ----------------
let _R = null;         // rapier module
let _world = null;     // physics world (meters, Y-up)
let _body = null;      // chassis rigid body
let _chassisCol = null; // chassis collider handle (excluded from camera rays)
let _groundBody = null; // static slab body (follows visual terrain height)
let _groundY = null;    // current slab-center Y (slab top = _groundY + 0.5)
let _rapierReady = false;
let _rapierFailed = false;
let _rapierPromise = null;
let _groundSampler = null; // optional (xWU, yWU) -> heightWU (render3d heightfield)

export function setGroundSampler(fn) {
  _groundSampler = (typeof fn === 'function') ? fn : null;
}
let _groundSamplerEx = null; // optional (xWU, yWU) -> {h, nx, ny, nz} (world units, up-normalized)
export function setGroundSamplerEx(fn) {
  _groundSamplerEx = (typeof fn === 'function') ? fn : null;
}
// World-units-per-meter of the active ground field. Normally it matches S;
// Sideways keeps its authored heightfield fit override for compatibility.
let _groundScale = 8;
let followMap=false;
export function setWorldScale(s,local=false) {
  followMap=local;
  const v = Number(s);
  S = (Number.isFinite(v) && v > 0.5 && v < 50) ? v : 8;
  _groundScale = S;
  return S;
}
export function setGroundScale(s) {
  const v = Number(s);
  _groundScale = (Number.isFinite(v) && v > 0.5 && v < 50) ? v : 8;
}
// Measured tire radius (meters), pushed by render3d after it Box3-measures
// the loaded GLB's wheel meshes. The suspension raycast, spawn equilibrium
// and longitudinal axle lever all read this — never PHYS.R_WHEEL_RADIUS
// directly — so ride height is always wheel radius minus compression.
// Default = stock constant until the first car reports (keeps headless/
// legacy paths working with no model loaded).
let _wheelRadiusM = PHYS.R_WHEEL_RADIUS;
let mounts=WHEEL_OFFSETS;
export function setWheelRadiusM(r,hubs) {
  // Model +X points left and +Z forward. Rapier uses right and rear.
  mounts=WHEEL_OFFSETS;
  if(hubs?.length===4 && hubs.every(h=>Math.abs(h.x)>.3 && Math.abs(h.x)<1.7 &&
    Math.abs(h.z)>.55 && Math.abs(h.z)<2.6)){
    // Center each measured axle on the rigid body. Small offsets in the
    // authored mesh (particularly the E46 rear) otherwise give left and
    // right drive forces unequal lever arms under straight acceleration.
    mounts=[0,2].flatMap(i=>{
      const left=hubs[i],right=hubs[i+1];
      const halfTrack=Math.abs(left.x-right.x)/2;
      const z=-(left.z+right.z)/2;
      return [{x:-halfTrack,y:.64,z},{x:halfTrack,y:.64,z}];
    });
  }
  const v = Number(r);
  if (Number.isFinite(v) && v > 0.15 && v < 0.9) _wheelRadiusM = v;
}
export function axleOffsetsM() { return [mounts[0].z, mounts[2].z]; }
export function getWheelRadiusM() { return _wheelRadiusM; }
// Rear axle hardpoints are in metres, with +X right and +Z rear.
// The renderer supplies measured wheel hubs when a model is installed.
// Project to map X/Z at the fixed simulation tick, after wall correction.
export function rearWheelEffectPoints(car) {
  const yaw = (car.angle + car.driftAngle) * D2R;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return mounts.slice(2, 4).map(({x, z}) => ({
    x: car.xPos + (c * x - s * z) * S,
    y: car.yPos + (s * x + c * z) * S,
  }));
}
export function isRapierReady() { return _rapierReady; }
export function getPhysicsBackend() {
  return _rapierReady ? 'rapier' : (_rapierFailed ? 'legacy-offline' : 'legacy-loading');
}
// Camera-rig data: live Rapier body pose/velocity (meters, Y-up).
// Presentation only — the renderer reads these, the sim never does. Null
// when Rapier isn't live (legacy fallback: the rig uses the sim's own
// velocity/heading with the same blend math).
export function getBodyState() {
  if (!_rapierReady || !_body) return null;
  try {
    const t = _body.translation(), q = _body.rotation(), v = _body.linvel();
    return {
      p: { x: t.x, y: t.y, z: t.z },
      q: { x: q.x, y: q.y, z: q.z, w: q.w },
      v: { x: v.x, y: v.y, z: v.z },
    };
  } catch { return null; }
}
// Short camera ray against the Rapier world (ground slab + anything else
// physical), IGNORING the chassis (the ray starts at the car body center).
// Returns the hit distance in meters, or null for a clear ray / no backend.
// Track barriers are NOT Rapier colliders (game.js positional walls), so the
// renderer pairs this with game.camBlocked() for the real wall pull-in.
// Hits inside the hull (toi <= 2.5m) are ignored so a failed collider-exclude
// can never slam the camera into the car.
export function castCameraRay(fx, fy, fz, dx, dy, dz, maxM) {
  if (!_rapierReady || !_world || !_R) return null;
  try {
    const len = Math.hypot(dx, dy, dz) || 1;
    const ray = new _R.Ray(
      { x: fx, y: fy, z: fz },
      { x: dx / len, y: dy / len, z: dz / len }
    );
    const maxToi = Math.max(0.1, maxM);
    let hit = null;
    try {
      hit = _chassisCol
        ? _world.castRay(ray, maxToi, true, undefined, undefined, _chassisCol)
        : _world.castRay(ray, maxToi, true);
    } catch {
      try { hit = _world.castRay(ray, maxToi, true); } catch { hit = null; }
    }
    let toi = null;
    if (hit) {
      // compat 0.21 shape: { collider, timeOfImpact } (older docs say .toi)
      if (Number.isFinite(hit.toi)) toi = hit.toi;
      else if (Number.isFinite(hit.timeOfImpact)) toi = hit.timeOfImpact;
      else if (typeof hit === 'number' && Number.isFinite(hit)) toi = hit;
    }
    try { if (ray.free) ray.free(); } catch {}
    return (toi !== null && toi > 2.5) ? toi : null;
  } catch { return null; }
}
function groundHeightM(xWU, yWU) {
  if(followMap && road95.active)return (road95.active.sample(xWU,yWU)?.h ?? road95.active.ref)/S;
  if (!_groundSampler) return 0;
  try {
    const h = _groundSampler(xWU, yWU);
    // True meters: world units / the ACTIVE ground scale (NOT the car SCALE).
    return Number.isFinite(h) ? h / _groundScale : 0;
  } catch { return 0; }
}

export function ensureRapier() {
  if (_rapierReady) return Promise.resolve(true);
  if (_rapierPromise) return _rapierPromise;
  _rapierPromise = (async () => {
    try {
      const R = await import(RAPIER_URL);
      await R.init();
      const world = new R.World({ x: 0.0, y: -9.81, z: 0.0 });
      world.timestep = DT;
      // Static ground slab under the whole 4096-unit world. Its
      // height FOLLOWS the visual terrain under the car (see rapierStep):
      // the mesh tracks have real elevation (banked ovals climb along
      // the start straight), so a fixed slab at y=0 is a wall the car drives
      // into — and below it an abyss the chassis falls down forever once the
      // suspension rays lose contact. The slab stays 0.5 below the visual
      // ground as a hull safety net; the springs carry the car.
      const gbody = world.createRigidBody(R.RigidBodyDesc.fixed());
      world.createCollider(
        R.ColliderDesc.cuboid(600, 0.5, 600).setTranslation(0, -0.5, 0)
          .setFriction(0.6).setRestitution(0.0),
        gbody
      );
      // Chassis: Godot hull (1.74 x 0.78 x 4.24 at y 0.62) with the exact
      // Godot mass, low center of mass and box inertia about the COM, so
      // contact-patch forces lever realistic pitch/roll instead of tipping.
      // Hull-local COM = COM - hullCenter = (0, 0.24-0.62, 0.05).
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(0, 0.1, 0)
          .setLinearDamping(PHYS.R_LIN_DAMP)
          .setAngularDamping(PHYS.R_ANG_DAMP)
          .setCanSleep(false)
          .setCcdEnabled(true)
      );
      // Beveled + ~8% smaller than the visual model (forgiving wall-tap
      // hitbox): a sharp box corner digs into wall seams when the tail
      // swings out; the rounded hull glances off. Radius < min half-extent.
      const hullFn = R.ColliderDesc.roundCuboid
        ? (w, h, d) => R.ColliderDesc.roundCuboid(w, h, d, 0.16)
        : (w, h, d) => R.ColliderDesc.cuboid(w, h, d);
      _chassisCol = world.createCollider(
        hullFn(0.80, 0.36, 1.95)
          .setTranslation(0, 0.62, 0)
          .setFriction(0.04)
          .setRestitution(0.0)
          .setMassProperties(
            PHYS.R_MASS,
            { x: 0, y: -0.14, z: 0.05 },
            { x: 2170, y: 2243, z: 573 },
            { x: 0, y: 0, z: 0, w: 1 }
          ),
        body
      );
      _R = R; _world = world; _body = body;
      _groundBody = gbody; _groundY = -0.5;
      _rapierReady = true;
      return true;
    } catch (e) {
      console.warn('[physics] rapier failed, legacy fallback', e);
      _rapierFailed = true;
      return false;
    }
  })();
  return _rapierPromise;
}

// Quaternion (x,y,z,w) helpers — body basis in world space.
function bodyBasis(q) {
  const x = q.x, y = q.y, z = q.z, w = q.w;
  const xx = x * x, yy = y * y, zz = z * z;
  const xy = x * y, xz = x * z, yz = y * z;
  const xw = x * w, yw = y * w, zw = z * w;
  // columns: X=right, Y=up, Z=rear(+Z); forward = -Z column.
  return {
    rx: 1 - 2 * (yy + zz), ry: 2 * (xy + zw), rz: 2 * (xz - yw),
    ux: 2 * (xy - zw), uy: 1 - 2 * (xx + zz), uz: 2 * (yz + xw),
    fx: -2 * (xz + yw), fy: -2 * (yz - xw), fz: -(1 - 2 * (xx + yy)),
  };
}
function yawFromBasis(b) {
  return Math.atan2(b.fx, -b.fz); // 0 = north(-Z), + = right/clockwise
}
function quatFromYaw(yawRad) {
  const h = -yawRad / 2; // body-forward -Z rotated to heading (see sim-doc)
  return { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) };
}
function rotVec(v, q) {
  // rotate vector v by quaternion q (x,y,z,w)
  const x = q.x, y = q.y, z = q.z, w = q.w;
  const tx = 2 * (y * v.z - z * v.y);
  const ty = 2 * (z * v.x - x * v.z);
  const tz = 2 * (x * v.y - y * v.x);
  return {
    x: v.x + w * tx + (y * tz - z * ty),
    y: v.y + w * ty + (z * tx - x * tz),
    z: v.z + w * tz + (x * ty - y * tx),
  };
}

// ---------------- car state ----------------
export function makeCar(x = 0, y = 0) {
  return {
    xPos: x, yPos: y,
    xSpeed: 0, ySpeed: 0, speed: 0,
    driftAngle: 0, angle: 0, angularVelocity: 0,
    isTurning: false, isReversing: false,
    width: 25, height: 50,
    // v2/rapier dynamic state (preserved across steps)
    yaw: 0,
    yawRate: 0,          // deg/step, + = turning right
    steer: 0,            // legacy deg mirror of _steerCur
    sAx: 0, sAy: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    susp: { fl: 0, fr: 0, rl: 0, rr: 0 },
    slipF: 0, slipR: 0,
    loadF: 0.5, loadR: 0.5,
    // rapier port state
    _rbReset: true,      // teleport body on next step (spawn)
    _steerCur: 0,        // front wheel angle, rad (+ = right)
    _thr: 0,             // smoothed throttle position 0..1 (keyboard -> analog pedal)
    _prevComp: [0.12, 0.12, 0.12, 0.12],
    _curComp: [0.12, 0.12, 0.12, 0.12],
    _lastX: x, _lastY: y, _lastYaw: 0, _lastYr: 0,
    _lastXs: 0, _lastYs: 0,
    rpm: IDLE_RPM, gear: 1, engineLoad: 0, enginePedal: 0, limiting: false,
    _revLatch: false,  // brake-held-at-stop means HOLD; reverse only on fresh press
    _brakePrev: false,
    isHandbraking: false,
    isDrifting: false,
    wheelSpin: 0,
    driftAngleDeg: 0,
  };
}

function ensureV2(car) {
  if (car.yaw === undefined) car.yaw = (car.angle || 0) + (car.driftAngle || 0);
  if (car.yawRate === undefined) car.yawRate = car.angularVelocity || 0;
  if (car.steer === undefined) car.steer = 0;
  if (car.sAx === undefined) car.sAx = 0;
  if (car.sAy === undefined) car.sAy = 0;
  if (car.bodyRoll === undefined) car.bodyRoll = 0;
  if (car.bodyPitch === undefined) car.bodyPitch = 0;
  if (!car.susp) car.susp = { fl: 0, fr: 0, rl: 0, rr: 0 };
  if (car.loadF === undefined) { car.loadF = 0.5; car.loadR = 0.5; }
  if (car.slipF === undefined) car.slipF = 0;
  if (car.slipR === undefined) car.slipR = 0;
  if (!car._slip) car._slip=[0,0,0,0];
  if (car._brakePressure===undefined) car._brakePressure=0;
  if (!car.treadSpeed) car.treadSpeed=[0,0,0,0];
  if (!car._prevComp) car._prevComp = [0.12, 0.12, 0.12, 0.12];
  if (!car._curComp) car._curComp = [0.12, 0.12, 0.12, 0.12];
  if (car._steerCur === undefined) car._steerCur = 0;
  if (car._thr === undefined) car._thr = 0;
  if (car._revLatch === undefined) car._revLatch = false;
  if (car._brakePrev === undefined) car._brakePrev = false;
  if (car.rpm === undefined) car.rpm = IDLE_RPM;
  if (car.gear === undefined) car.gear = 1;
}

// The catch surface follows a local tangent below the tires. Ignore isolated
// steps at rails and portal edges. Coordinates and offsets are in metres.
function support(x,z) {
  const h=groundHeightM(x,z), e=.8*S;
  function slope(a,b) {
    const l=(h-a)/.8, r=(b-h)/.8;
    if(Math.abs(l-r)<.34 && Math.abs(l+r)<2.2)return (l+r)/2;
    return Math.abs(l)<Math.abs(r)?clamp(l,-.55,.55):clamp(r,-.55,.55);
  }
  const dx=slope(groundHeightM(x-e,z),groundHeightM(x+e,z));
  const dz=slope(groundHeightM(x,z-e),groundHeightM(x,z+e));
  const k=1+Math.hypot(dx,1,dz), n=Math.hypot(k,dx,dz);
  return {h,dx,dz,q:{x:-dz/n,y:0,z:dx/n,w:k/n}};
}
function product(a,b) {
  return {x:a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,
    y:a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,
    z:a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,
    w:a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z};
}
function aligned(g,yaw) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=Math.atan(g.dx*s-g.dz*c),r=Math.atan((g.dx*c+g.dz*s)*Math.cos(p));
  return product(quatFromYaw(yaw),product({x:Math.sin(p/2),y:0,z:0,w:Math.cos(p/2)},
    {x:0,y:0,z:Math.sin(r/2),w:Math.cos(r/2)}));
}
function teleportBody(car, yawDeg) {
  const yawRad = yawDeg * D2R;
  const g=support(car.xPos,car.yPos), gx=g.h;
  // Spawn AT static equilibrium (comp ~0.11) so there is no drop transient
  // to seed porpoising. Body origin sits (wheelRadius - stockRadius) above
  // ground: stock 0.33 m reads ~0 (legacy behavior), larger measured tires
  // park the origin higher so the hardpoints (fixed 0.64 m mounts) sit at
  // REST + radius - comp above the contact patches.
  _body.setTranslation(
    { x: car.xPos / S, y: gx + (_wheelRadiusM - PHYS.R_WHEEL_RADIUS), z: car.yPos / S }, true);
  const initial=aligned(g,yawRad);
  _body.setRotation(initial,true);
  car.pose=null;
  _body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  _body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  car._prevComp = [0.11, 0.11, 0.11, 0.11];
  car._curComp = [0.11, 0.11, 0.11, 0.11];
  car._steerCur = 0;
  car.treadSpeed=[0,0,0,0];
  car._slip=[0,0,0,0];
  car._brakePressure=0;
  car._handPressure=0;
  car._valves=[1,1,1,1];
  car.absActive=false;
  car._clutchOpen=false;
  car._flywheel=0;
  car.rearSlipSpeed=0;
  car._highRevTime=0;
  car._revLatch = false; car._brakePrev = false;
  car._thr = 0;
  car._lastX = car.xPos; car._lastY = car.yPos;
  car._lastYaw = yawDeg; car._lastYr = 0;
  car._lastXs = 0; car._lastYs = 0;
  car.rpm = IDLE_RPM; car.gear = 1;
  car.engineLoad = car.enginePedal = 0; car.limiting = false;
}

// Re-seat the body after the game layer moved the car directly
// (wall clamps, world wrap, rival bumps, standstill spin-assist, impact
// bleeds). The walls stay authoritative; physics never fights them.
function externalSync(car) {
  let moved = false;
  const dx = car.xPos - car._lastX, dy = car.yPos - car._lastY;
  if (dx !== 0 || dy !== 0) {
    const t = _body.translation();
    _body.setTranslation({ x: car.xPos / S, y: t.y, z: car.yPos / S }, true);
    moved = true;
  }
  const dvx = (car.xSpeed || 0) - car._lastXs;
  const dvy = (car.ySpeed || 0) - car._lastYs;
  if (dvx !== 0 || dvy !== 0) {
    const lv = _body.linvel();
    // A rolling start from rest initializes the tires along with the body.
    if(Math.hypot(lv.x,lv.z)<.05 && Math.hypot(dvx,dvy)>.3){
      const b=bodyBasis(_body.rotation());
      car.treadSpeed.fill((car.xSpeed*b.fx-car.ySpeed*b.fz)/(S*DT));
    }
    // wu/step -> m/s is x60 steps/s /S wu/m (the inverse of the readback
    // lv*S*DT below). The old xS/60 underfed the body 56x, so every wall
    // touch that edited velocity nearly stopped the car — the snag.
    _body.setLinvel({
      x: (car.xSpeed || 0) * 60 / S,
      y: lv.y,
      z: -(car.ySpeed || 0) * 60 / S,
    }, true);
    moved = true;
  }
  const dyaw = wrapDeg((car.yaw || 0) - car._lastYaw);
  if (Math.abs(dyaw)>6 || Math.hypot(dx,dy)>S*2) car._slip.fill(0);
  if (Math.abs(dyaw) > 1e-9) {
    _body.setRotation(product(quatFromYaw(dyaw*D2R),_body.rotation()),true);
    const av = _body.angvel();
    _body.setAngvel({ x: av.x * 0.5, y: av.y, z: av.z * 0.5 }, true);
    moved = true;
  }
  const dyr = (car.yawRate || 0) - car._lastYr;
  if (Math.abs(dyr) > 1e-9) {
    const av = _body.angvel();
    _body.setAngvel({
      x: av.x * 0.5, y: -(car.yawRate || 0) * D2R * 60, z: av.z * 0.5,
    }, true);
    moved = true;
  }
  return moved;
}

const stockChassis={mass:1280,front:.51,yawRadius:1.32,spring:1,pedal:.15,bite:1,lowTorque:1,driveGrip:1.03,frontBite:.93,recovery:.155};
let currentSetup, currentMounts;
function fitChassis(setup){
  if(currentSetup===setup && currentMounts===mounts)return;
  const {mass,front,yawRadius}=setup;
  // Use measured axles even on scaled tracks. Collider-local origin is at y=.62.
  const z=mounts[0].z*front+mounts[2].z*(1-front);
  // The narrow circuits scale the wheel lever arms too. Scale the
  // yaw radius with that footprint, keeping the model's mass distribution.
  const scale=clamp((mounts[2].z-mounts[0].z)/2.52,.77,1.06);
  const yawInertia=mass*yawRadius*yawRadius*(.55+.45*scale*scale);
  // Scale CG height on narrow game models along with their contact track.
  const track=mounts[1].x-mounts[0].x;
  const height=.425*Math.min(1,track/1.48);
  _chassisCol.setMassProperties(mass,{x:0,y:height-.62,z},
    {x:mass*yawRadius*yawRadius*.96,y:yawInertia,z:mass*.45},{x:0,y:0,z:0,w:1});
  _body.recomputeMassPropertiesFromColliders();
  currentSetup=setup;
  currentMounts=mounts;
}

// All devices and both backends use the same steering geometry. A key
// sweeps progressively across the rack, a stick specifies its position.
// Rack travel and response do not depend on speed, yaw or throttle.
function steerRack(car,input,p,rateScale){
  const analog=Number.isFinite(input.steering);
  const axis=analog?clamp(input.steering,-1,1):Number(!!input.right)-Number(!!input.left);
  const lock=(p.steeringTravel??DRIFT_DEFAULTS.steeringTravel)*D2R;
  const winding=Math.abs(car._steerCur);
  const reversing=axis*car._steerCur<0;
  const rate=analog?9:reversing?8:!axis?6:1.65+3.1*clamp(winding/.36,0,1);
  const step=DT*rate*(1+(p.steeringBoost||0))*rateScale;
  const a=car._steerCur=moveToward(car._steerCur,axis*lock,step);
  car.isTurning=axis!==0;
  car.steer=a*R2D;
  const ratio=(mounts[1].x-mounts[0].x)/(mounts[2].z-mounts[0].z);
  car.outerSteer=Math.atan2(Math.sin(a),Math.cos(a)+ratio*Math.abs(Math.sin(a)))*R2D;
  return axis;
}

function rapierStep(car, input, p) {
  const setup=p.chassis||stockChassis;
  fitChassis(setup);
  const {mass,front,spring,bite,pedal,lowTorque}=setup;
  const tune=setupValues(p);
  const ratedKW=p.wheelKW??180;
  const baseKW=p.baseKW??ratedKW;
  const powerW=ratedKW*1000*tune.drive;
  const massRatio=mass/PHYS.R_MASS;
  const staticPatch=i=>mass*9.81*.5*(i<2?front:1-front);
  ensureV2(car);

  if (car._rbReset) {
    teleportBody(car, car.yaw || car.angle || 0);
    car._rbReset = false;
  } else {
    externalSync(car);
  }
  const floor=support(car.xPos,car.yPos);
  if (_groundBody) {
    _groundBody.setRotation(floor.q,true);
    _groundBody.setTranslation({x:car.xPos/S,y:floor.h-.10,z:car.yPos/S},true);
  }
  const hb=!!input.eBrake;
  const disconnected=!!input.clutch && !hb && !input.down;
  const throttle=hb?0:clamp(Number(input.up)||0,0,1);
  const brakePedal=clamp(Number(input.down)||0,0,1);
  const brakeIn=brakePedal>0;
  car.isHandbraking=hb;

  // --- read body state ---
  const t = _body.translation();
  const q = _body.rotation();
  const lv = _body.linvel();
  const av = _body.angvel();
  const B = bodyBasis(q);
  const fwd = { x: B.fx, y: B.fy, z: B.fz };
  const rgt = { x: B.rx, y: B.ry, z: B.rz };

  const fwdSpeed = lv.x * fwd.x + lv.y * fwd.y + lv.z * fwd.z;
  const flatSpeed = Math.hypot(lv.x, lv.z);

  // Brake-vs-reverse intent: holding brake down to a stop must HOLD the car,
  // not creep backwards — reverse latches only on a FRESH press while nearly
  // stopped; braking through into a continued hold stays a hold, and pressing
  // brake while rolling backwards brakes (never power-reverses).
  const brakeEdge = brakeIn && !car._brakePrev;
  car._brakePrev = brakeIn;
  if (!brakeIn || fwdSpeed > 0.5) car._revLatch = false;
  else if (brakeEdge && Math.abs(fwdSpeed) < 0.5) car._revLatch = true;

  // Separate pressure build-up from tire relaxation. No injected handbrake torque.
  car._thr=moveToward(car._thr,throttle,DT*(throttle>car._thr?1/pedal:6));
  car._brakePressure=moveToward(car._brakePressure,brakePedal,DT*9);
  const thr=car._thr;
  steerRack(car,input,p,tune.rackRate);
  const steerA=car._steerCur;
  const wheelbase=mounts[2].z-mounts[0].z;
  const sideSpeed=lv.x*rgt.x+lv.y*rgt.y+lv.z*rgt.z;
  const sideslip=Math.atan2(sideSpeed,Math.max(4,Math.abs(fwdSpeed)));

  // --- suspension + tire forces ---
  // NOTE: Rapier keeps SEPARATE force and torque accumulators — resetForces
  // does NOT clear torques. Every addTorque / addForceAtPoint lever torque
  // must be cleared here or angular impulses accumulate 1+2+...+n and the
  // car porpoises into orbit (verified: 6-step torque reply was 21 not 6).
  _body.resetForces(true);
  _body.resetTorques(true);
  const wheelR = _wheelRadiusM; // measured tire radius (m) — same value the visual model was seated with
  const RAY_LEN = PHYS.R_MAX_TRAVEL + wheelR;
  const springF = [0, 0, 0, 0];
  const grounded = [false, false, false, false];
  const contacts = [null, null, null, null];

  const surfN = [null, null, null, null]; // per-wheel surface normal (author ground), null = flat
  const loosePatch = [false,false,false,false]; // measured unpaved terrain
  
  for (let i = 0; i < 4; i++) {
    const o = mounts[i];
    const off = rotVec(o, q);
    const hw = { x: t.x + off.x, y: t.y + off.y, z: t.z + off.z };

    let gh = NaN;
    let sN = null;
    if (_groundSamplerEx || (followMap && road95.active)) {
      // Author single-layer ground (Sideways heightfield): per-wheel height
      // + smooth surface normal. Falls back to the scalar field per wheel.
      // NOTE: query coords use the CAR scale S (body meters -> world units);
      // only the returned HEIGHT converts with _groundScale (world -> true m).
      try {
        const g = followMap && road95.active ? road95.active.sample(hw.x*S,hw.z*S) : _groundSamplerEx(hw.x * S, hw.z * S);
        if (g && Number.isFinite(g.h)) {
          gh = g.h / _groundScale;
          loosePatch[i]=g.surface==='dirt';
          const gx = +g.nx || 0, gz = +g.nz || 0;
          const gy = (Number.isFinite(g.ny) && g.ny > 0.2) ? g.ny : 1;
          const l = Math.hypot(gx, gy, gz) || 1;
          sN = { x: gx / l, y: gy / l, z: gz / l };
        }
      } catch { sN = null; }
    }
    if(!Number.isFinite(gh))gh=groundHeightM(hw.x*S,hw.z*S);
    // Height-only tracks use the same tangent as the hull. Project each
    // mount onto the contact plane, including the offset on an incline.
    if(!sN){
      const inv=1/Math.hypot(floor.dx,1,floor.dz);
      sN={x:-floor.dx*inv,y:inv,z:-floor.dz*inv};
    }
    const depth=sN.y*(hw.y-gh);
    const compRaw = PHYS.R_REST_LENGTH - (depth - wheelR);
    if (depth < 0 || depth > RAY_LEN) {
      car._curComp[i] = compRaw;
      car._prevComp[i] = compRaw;
      continue;
    }
    grounded[i] = true;
    const G = { x: hw.x-sN.x*depth, y: hw.y-sN.y*depth, z: hw.z-sN.z*depth };
    contacts[i] = G;
    surfN[i] = sN;
    const suspLen = clamp(depth - wheelR, 0, PHYS.R_MAX_TRAVEL);
    const comp = PHYS.R_REST_LENGTH - suspLen;
    car._curComp[i] = comp;
    // compVel clamped: touchdown spikes otherwise cannon through the cap.
    const compVel = clamp((comp - car._prevComp[i]) / DT, -8, 8);
    car._prevComp[i] = comp;
    const rate = (i < 2 ? PHYS.R_FRONT_RATE : PHYS.R_REAR_RATE)*massRatio*spring;
    const damper = (compVel > 0 ? PHYS.R_BUMP_DAMPING : PHYS.R_REBOUND_DAMPING)*massRatio*Math.sqrt(spring);
    let F = Math.max(0, staticPatch(i) + (comp - .11) * rate) + compVel * damper;
    if (suspLen < 0.06) F += (0.06 - suspLen) * PHYS.R_BUMP_STOP;
    springF[i]=F;
  }

  // Transfer load across each axle before resolving compressive contact.
  // An unloaded strut cannot pull on the road or generate tire grip.
  for (const i of [0,2]) {
    if(!grounded[i] || !grounded[i+1])continue;
    const antiRoll=(car._curComp[i]-car._curComp[i+1])*PHYS.R_ARB*massRatio*spring;
    springF[i]+=antiRoll;
    springF[i+1]-=antiRoll;
  }
  // Water evacuation deteriorates as contact time drops with speed.
  const water=clamp(Number(p.weatherWetness)||0,0,1);
  const film=water*clamp(flatSpeed/32,0,1);
  // The front tires clear water from the tracks followed by the rears.
  // Once sideways the rear tires run in standing water again.
  const overlap=1-clamp(Math.abs(sideslip)*wheelbase/.24,0,1);
  const weatherGrip=1-.095*water-.24*film;
  // A quicker front response needs the full tire curve. Build force
  // early, then let a large steering input scrub past the peak. Standing
  // water softens the front and leaves a partially cleared rear path.
  const wet=Math.sqrt(water);
  const frontRate=12.6-2.5*wet, rearRate=(11.8-.9*wet)*tune.rearStiffness;
  const com=_body.worldCom();
  // The gearbox sees shaft speed. Bound the shift signal by ground
  // travel so a stationary burnout cannot walk through all five gears.
  const gears=[0,18,28,39,51,62.5].map(v=>v*tune.gearing);
  const roadSpeed=Math.abs(fwdSpeed);
  const rearSpeed=(car.treadSpeed[2]+car.treadSpeed[3])/2;
  const shiftSpeed=clamp(rearSpeed,roadSpeed,roadSpeed*1.12);
  while(car.gear<5 && shiftSpeed>gears[car.gear]*(.76+.075*thr))car.gear++;
  // An upshift during wheelspin needs enough chassis speed to pull
  // the next ratio. On corner exit allow a downshift under load only
  // when the rear wheels also fit below the lower gear's shift point.
  const highRev=rearSpeed>.858*gears[car.gear] && flatSpeed>.60*gears[car.gear];
  car._highRevTime=highRev?(car._highRevTime||0)+DT:0;
  if(car.gear<5 && car._highRevTime>=.14){
    car.gear++;
    car._highRevTime=0;
  }
  while(car.gear>1 && shiftSpeed<gears[car.gear-1]*(.47+.14*thr) &&
      rearSpeed<gears[car.gear-1]*.82)car.gear--;
  const gearLimit=gears[car.gear];
  // Torque coupling between the rear wheels, equal and opposite.
  const lockRatio=clamp((p.diffLock??DRIFT_DEFAULTS.diffLock)/100,0,1);
  const brakeBias=clamp((p.brakeBias??DRIFT_DEFAULTS.brakeBias)/100,.5,.8);
  car.absActive=false;
  const pedalBrake=car._brakePressure*PHYS.R_BRAKE*1.55*tune.brake*massRatio;
  // Hydraulic pressure bleeds down over a few ticks after the lever
  // is released. Wheel inertia then determines when the tire rolls again.
  car._handPressure=hb?1:Math.max(0,(car._handPressure||0)-DT*10);
  const handForce=car._handPressure*9500*tune.hand*massRatio;

  // Match clutch take-up to the chassis at launch. Fade to the loaded
  // gear as speed builds. Changing rear grip affects contact forces only.
  const axleRating=2*staticPatch(2)*setup.driveGrip*1.14;
  const boost=ratedKW/baseKW;
  const baseForce=axleRating*(.945+.115*clamp((baseKW/mass-.08)/.14,0,1))*lowTorque**.25;
  const launchForce=Math.min(axleRating*1.036,baseForce*tune.axleTorque*boost**.18/tune.gearing**.3);
  const couplingProgress=clamp((flatSpeed-8)/5,0,1);

  // Torque and peak power have different curves. The turbo kit adds
  // midrange pull in every gear even when the power ceiling isn't reached.
  const ratio=[0,1,.85,.82,.79,.76][car.gear];
  const midrange=tune.axleTorque*boost**.46;
  const rollingForce=baseForce*ratio*midrange/tune.gearing**.35;
  const coupledForce=launchForce+(rollingForce-launchForce)*couplingProgress;
  const rev=clamp(rearSpeed/gearLimit,0,1);
  const curve=.94+.06*Math.min(1,rev/.48)-.8*Math.pow(Math.max(0,(rev-.64)/.36),2);
  const powerLimit=powerW/Math.max(.735*gearLimit,15/lowTorque,Math.abs(rearSpeed));
  const wheelForce=curve*Math.min(coupledForce,powerLimit);
  const driveFraction=clamp((gearLimit-rearSpeed)/2,0,1);
  const reverseFraction=clamp((tune.reverse+rearSpeed)/2,0,1);
  // With the clutch open the engine can rev independently. Re-engaging
  // transfers finite flywheel energy through the current gear. Only tire
  // contact can turn that impulse into acceleration or rotation.
  const shaftRPM=clamp(rearSpeed/gearLimit*REDLINE_RPM,IDLE_RPM,REDLINE_RPM);
  if(car._clutchOpen && !disconnected && !hb && !brakeIn && roadSpeed>3){
    const inertia=.35*massRatio;
    car._flywheel=.5*inertia*(Math.PI/30)**2*Math.max(0,car.rpm**2-shaftRPM**2);
  }
  car._clutchOpen=disconnected;
  if(hb||brakeIn||disconnected)car._flywheel=0;
  const kick=Math.min(car._flywheel/(DT*Math.max(6,Math.abs(rearSpeed))),axleRating*1.4);
  car._flywheel=Math.max(0,car._flywheel-kick*DT*Math.max(6,Math.abs(rearSpeed)));
  const torque=disconnected ? 0 : (wheelForce*thr+kick)*driveFraction;
  // Clutch-pack LSD. A small preload on coast, more coupling under
  // drive. Opposite signs keep total delivered axle torque unchanged.
  const limitDiff=lockRatio*(560*massRatio+.44*torque);
  const diff=clamp((90+lockRatio*340)*(car.treadSpeed[3]-car.treadSpeed[2]),-limitDiff,limitDiff);
  let rearN=0,rearU=0,slipFDbg=0,slipRDbg=0;
  car.driveKW=0;
  car.rearSlipSpeed=0;
  for(let i=0;i<4;i++){
    const isFront=i<2;
    const load=springF[i]=clamp(springF[i],0,16000*massRatio);
    grounded[i]=load>0;
    const G=contacts[i]||com;
    const normal=surfN[i]||{x:0,y:1,z:0};
    const {x:nx,y:ny,z:nz}=normal;
    if(load)_body.addForceAtPoint({x:nx*load,y:ny*load,z:nz*load},G,true);
    // Build an orthonormal wheel basis in the local road plane.
    const outer=(i===0 && steerA>0)||(i===1 && steerA<0);
    const steer=isFront?(outer?car.outerSteer*D2R:steerA):0;
    const c=Math.cos(steer),s=Math.sin(steer);
    let fx=c*fwd.x+s*rgt.x,fy=c*fwd.y+s*rgt.y,fz=c*fwd.z+s*rgt.z;
    const dot=fx*nx+fy*ny+fz*nz;
    fx-=dot*nx;fy-=dot*ny;fz-=dot*nz;
    const norm=Math.hypot(fx,fy,fz)||1;
    fx/=norm;fy/=norm;fz/=norm;
    const rx=fy*nz-fz*ny,ry=fz*nx-fx*nz,rz=fx*ny-fy*nx;
    const dx=G.x-com.x,dy=G.y-com.y,dz=G.z-com.z;
    const vx=lv.x+av.y*dz-av.z*dy,vy=lv.y+av.z*dx-av.x*dz,vz=lv.z+av.x*dy-av.y*dx;
    const longitudinal=vx*fx+vy*fy+vz*fz;
    const lateral=vx*rx+vy*ry+vz*rz;
    const speed=Math.max(2.2,Math.abs(longitudinal));
    const alpha=Math.atan2(lateral,speed);
    const relaxation=(isFront?.20:.36)*Math.sqrt(setup.recovery/.155);
    car._slip[i]=load?car._slip[i]+(alpha-car._slip[i])*
      (1-Math.exp(-DT*Math.max(10,flatSpeed)/relaxation)):0;

    // The shared friction curve peaks then falls toward sliding friction.
    // Wheel inertia is expressed as equivalent tread mass I / radius².
    const inertia=((isFront?1.25:1.4)*massRatio+(!isFront&&!hb?1.4:0))/(wheelR*wheelR);
    const grip=load*Math.pow(Math.max(.25,load/staticPatch(i)),-.10)
      *(weatherGrip+(isFront?0:.16*film*overlap))*(loosePatch[i]?.64:1);
    // The rear adjustment changes cornering bite more than tread
    // traction. Water still reduces total grip through weatherGrip.
    const capX=grip*setup.driveGrip*(isFront?1:(1.30+.22*film)*Math.sqrt(tune.rearGrip));
    const capY=grip*(isFront?PHYS.R_GRIP_F*setup.frontBite*(1-.127*wet):
      PHYS.R_GRIP_R*bite*tune.rearGrip*(1+.09*water+.135*film));
    const sy=-Math.tan(car._slip[i])*(isFront?frontRate:rearRate);
    const service=car._revLatch?0:pedalBrake*.5*(isFront?brakeBias:1-brakeBias);
    const abs=service>0 && (p.abs??DRIFT_DEFAULTS.abs)!==0 && Math.abs(longitudinal)>2.5 && (isFront||!handForce);
    let valve=abs?car._valves[i]:1;
    const lever=isFront?0:handForce;
    // Combined braking and cornering leave less longitudinal capacity.
    // Work from measured patch slip, never the vehicle's heading.
    const targetSlip=.117-.054*clamp(Math.abs(sy)/1.65,0,1);
    const coupling=isFront?0:(i===2?diff:-diff);
    const reverse=!isFront && car._revLatch && brakeIn;
    const throttleForce=isFront||hb||reverse?0:torque*.5;
    const drive=reverse?-brakePedal*Math.min(powerW/45,.42*axleRating)*reverseFraction:throttleForce;
    const engineBrake=isFront||hb||reverse||disconnected?0:(1-thr)*(.012*mass*9.81+5*Math.abs(rearSpeed));
    let tread=car.treadSpeed[i],longForce=0,latForce=0;
    // Integrate the fast wheel mode separately from the 60 Hz chassis.
    // Shorter steps when an outside tire is heavily loaded at low speed.
    const steps=clamp(Math.ceil(DT*capX*19/(speed*inertia)),4,64);
    const tick=DT/steps/inertia;
    // Combined slip in the wheel frame. The same curve applies at all
    // rack angles and in both directions of travel. Tread speed and
    // contact velocity determine how much friction remains for cornering.
    const falloff=.16+.04*wet;
    for(let j=0;j<steps;j++){
      // A spinning tire sweeps its footprint faster. A locked tire
      // slides in the direction of travel, with no cornering stiffness.
      const rolling=Math.max(speed,Math.abs(tread));
      const sx=16*(tread-longitudinal)/rolling;
      if(abs){
        const brakingSlip=1-tread/longitudinal;
        const rate=brakingSlip>targetSlip+.01?-32:brakingSlip<targetSlip-.01?9:0;
        valve=clamp(valve+rate*DT/steps,0,1);
      }
      const brake=service*valve+lever;
      const lateralSlip=sy*speed/rolling;
      const slip=Math.hypot(sx,lateralSlip);
      const gain=slip<1e-6?1:Math.tanh(slip)/slip*
        (1-falloff*slip*slip/(16+slip*slip));
      const traction=capX*sx*gain;
      longForce+=traction/steps;
      latForce+=capY*lateralSlip*gain/steps;
      tread=moveToward(tread+(coupling+drive-traction)*tick,0,(brake+engineBrake)*tick);
    }
    car._valves[i]=valve;
    if(valve<.97)car.absActive=true;
    car.treadSpeed[i]=tread;
    if(!load)continue;
    const rolling=loosePatch[i]?.044:.012*clamp(p.surfaceRolling||1,1,2);
    longForce-=rolling*load*clamp(longitudinal,-1,1);
    _body.addForceAtPoint({x:fx*longForce+rx*latForce,
      y:fy*longForce+ry*latForce,z:fz*longForce+rz*latForce},G,true);
    if(!isFront){
      rearN++;
      car.rearSlipSpeed=Math.max(car.rearSlipSpeed,Math.hypot(tread-longitudinal,lateral));
      slipRDbg=car._slip[i];
      rearU=Math.max(rearU,clamp((tread-longitudinal)/speed-.08,0,1));
      car.driveKW+=drive*rearSpeed/1000;
    }else slipFDbg=car._slip[i];
  }

  // aero drag (central)
  if (flatSpeed > 0.5) {
    const D = PHYS.R_AERO * flatSpeed * flatSpeed;
    const il = 1 / (flatSpeed || 1);
    _body.addForce({ x: -lv.x * il * D, y: 0, z: -lv.z * il * D }, true);
  }
  _world.step();
  if(followMap && road95.active){
    const map=road95.active,pos=_body.translation(),x=pos.x*S,z=pos.z*S;
    const g=map.sample(x,z);
    if(!g || !Number.isFinite(pos.y)){
      const safe=map.last;
      car.xPos=safe.x;car.yPos=safe.z;car.yaw=safe.yaw;map.ref=safe.h;
      teleportBody(car,safe.yaw);map.recoveries++;
    }else{
      map.ref=g.h;
      const minY=g.h/S+_wheelRadiusM-PHYS.R_WHEEL_RADIUS;
      if(pos.y<minY-.24){
        const v=_body.linvel();
        _body.setTranslation({x:pos.x,y:minY,z:pos.z},true);
        _body.setLinvel({x:v.x,y:Math.max(0,v.y),z:v.z},true);
        map.corrections++;
      }else if(g.role===0 && Math.abs(pos.y-minY)<.18 && grounded.some(Boolean)){
        map.last={x,z,h:g.h,yaw:yawFromBasis(bodyBasis(_body.rotation()))*R2D};
      }
    }
  }


  // --- read back + convert to legacy fields ---
  const t2 = _body.translation();
  const q2 = _body.rotation();
  const lv2 = _body.linvel();
  const av2 = _body.angvel();
  const B2 = bodyBasis(q2);
  const yawDeg = yawFromBasis(B2) * R2D;
  car.xPos = t2.x * S;
  car.yPos = t2.z * S;
  car.xSpeed = lv2.x * S * DT;
  car.ySpeed = -lv2.z * S * DT;
  const fLon = lv2.x * B2.fx + lv2.z * B2.fz;
  // Keep scoring, HUD and audio speed units stable across world scales.
  car.speed = fLon * 8 * DT;
  car.isReversing = fLon < -0.05;
  const fSpd = Math.hypot(lv2.x, lv2.z);
  let drift;
  if (fSpd > 0.5) {
    // legacy convention: travel heading from world-step velocity,
    // reversing measured against the tail so backing up reads ~0.
    const nvx = car.xSpeed, nvn = car.ySpeed;
    const vh = Math.atan2(nvx, nvn) * R2D;
    drift = wrapDeg(yawDeg - vh);
    // Retain nose-relative slip for spin scoring even as the HUD switches
    // to a tail-relative reading when the car travels backwards.
    car.headingSlip=drift;
    if (fLon < -0.5) drift = wrapDeg(drift + 180);
  } else {
    car.headingSlip=0;
    drift = (car.driftAngle || 0) * 0.9;
  }
  car.driftAngle = drift;
  const driftDeg=Math.abs(drift);
  car.angle = yawDeg - drift;
  // yaw rate from the true body rotation (finite difference, deg/step).
  const yr = wrapDeg(yawDeg - car._lastYaw);
  car.yawRate = yr;
  car.yaw = yawDeg;
  car.angularVelocity = yr;

  // load transfer: REAL axle loads straight from the spring forces, plus
  // smoothed accel signals for the lean visuals.
  const fTot = springF[0] + springF[1] + springF[2] + springF[3];
  if (fTot > 1) {
    car.loadF = (springF[0] + springF[1]) / fTot;
    car.loadR = 1-car.loadF;
  }
  // Differentiate the world velocity before projecting. Rotating the
  // chassis through a drift alone must not register as braking.
  const gx=(lv2.x-lv.x)/(9.81*DT), gz=(lv2.z-lv.z)/(9.81*DT);
  const axG=gx*fwd.x+gz*fwd.z;
  const latG=gx*rgt.x+gz*rgt.z;
  car.sAx += (clamp(axG, -1.5, 1.5) - car.sAx) * (1 - Math.exp(-1 / 5));
  car.sAy += (clamp(latG, -1.5, 1.5) - car.sAy) * (1 - Math.exp(-1 / 5));

  // chassis tilt from the true body quaternion (relative to yaw frame)
  const pitch = Math.asin(clamp(B2.fy, -1, 1));
  // roll from the body X-axis height: turning right (centrifugal push left)
  // drops the right side, ry < 0 — same sign as the legacy lean it replaces.
  const roll = Math.asin(clamp(B2.ry, -1, 1));
  car.bodyPitch = clamp(pitch, -PHYS.PITCH_MAX, PHYS.PITCH_MAX);
  car.bodyRoll = clamp(roll, -PHYS.ROLL_MAX, PHYS.ROLL_MAX);

  // Keep the complete attitude separate from capped legacy HUD values.
  // Visual tires are seated at zero, so remove the measured tire radius offset.
  car.pose={pitch,roll:Math.atan2(B2.ry,B2.uy),
    height:(t2.y-(_wheelRadiusM-PHYS.R_WHEEL_RADIUS))*_groundScale,
    vy:lv2.y*_groundScale, scale:S, grounded:grounded.slice(), travel:car._curComp.map((v,i)=>
      grounded[i]?clamp(v-.11,-.13,.13):-.13)};
  // corner + slip debug (susp normalized from real spring compression)
  const keys = ['fl', 'fr', 'rl', 'rr'];
  for (let i = 0; i < 4; i++) {
    car.susp[keys[i]] = clamp((car._curComp[i] / PHYS.R_REST_LENGTH) * 0.5, -1, 1);
  }
  car.slipF = slipFDbg * R2D;
  car.slipR = slipRDbg * R2D;
  car.wheelSpin = rearU; // powered rear slip for wheel animation, 0..1

  // Use the same axle speed, gear and torque cut for pitch and exhaust.
  // The clutch holds modest launch revs until the axle takes up the load.
  const backing=car._revLatch && brakeIn;
  const revs=Math.max(0,backing ? -rearSpeed/tune.reverse : rearSpeed/gearLimit);
  const fraction=backing ? reverseFraction : driveFraction;
  car.enginePedal=hb ? 0 : backing ? brakePedal : throttle;
  // Throttle position and exhaust load diverge under clutch slip.
  // Blend combustion demand with transmitted power, including on lift.
  const work=clamp(car.driveKW*1000/Math.max(1,powerW),0,1);
  car.engineLoad=hb ? 0 : backing ? car._brakePressure*fraction :
    .78*thr*fraction+.22*work;
  const takeup=clamp(1-roadSpeed/5,0,1);
  const floorRpm=IDLE_RPM+(hb?0:(450+650*takeup)*(backing?car._brakePressure:thr)*fraction);
  const tgt=clamp(REDLINE_RPM*revs,floorRpm,REDLINE_RPM);
  // Engine braking and the ratio change should be audible immediately
  // after a lift. Slew the motor once, upstream of both sound and tach.
  const slew=(tgt>car.rpm ? 11500 : throttle<.08 || car.rpm-tgt>950 ? 11200 : 8400)*DT;
  car.rpm=disconnected ?
    moveToward(car.rpm,IDLE_RPM+(REDLINE_RPM-IDLE_RPM)*thr,DT*(thr>.2?12400:5100)) :
    moveToward(car.rpm,tgt,slew);
  car.limiting=car.enginePedal>.05 && fraction===0 && car.rpm>=REDLINE_RPM;

  car.isDrifting = flatSpeed >= 7 && driftDeg >= 12.5 && rearN > 0;
  car.driftAngleDeg = driftDeg;

  car._lastX = car.xPos; car._lastY = car.yPos;
  car._lastXs = car.xSpeed; car._lastYs = car.ySpeed;
  car._lastYaw = yawDeg; car._lastYr = yr;
}

// ---------------- legacy v2 fallback (offline only) ----------------
// Reduced momentum model. Used only when the Rapier
// WASM module cannot load; keeps the game drivable with the same contract.
function legacyStep(car, input, p) {
  const setup=p.chassis||stockChassis;
  ensureV2(car);
  const C = PHYS;
  // The fallback model is authored in the default 8u/m scale. Convert its
  // velocity state into that stable space for the step, then write position
  // deltas back in the active track's world units.
  const worldK = S / 8;
  const top = Math.max(1, p.maxSpeed || 10);
  const yawRad = car.yaw * D2R;
  const fx = Math.sin(yawRad), fn = Math.cos(yawRad);
  const rx = Math.cos(yawRad), rn = -Math.sin(yawRad);
  const vx = (car.xSpeed || 0) / worldK, vn = (car.ySpeed || 0) / worldK;
  let vLon = vx * fx + vn * fn;
  let vLat = vx * rx + vn * rn;
  void vLat;
  const spd = Math.hypot(vx, vn);
  const grip01 = clamp(Math.abs(vLon) / top, 0, 1);
  const sgn = vLon < -0.05 ? -1 : 1;
  const steerIn=steerRack(car,input,p,setupValues(p).rackRate);
  const throttle = input.up && !input.eBrake;
  const engine = (p.accelerationFactor || 0.2) * .62 * (p.wheelKW??180)/180 * PHYS.R_MASS/setup.mass;
  const taper = clamp(1 - Math.pow(clamp(vLon / top, -1, 1), 2) * 0.85, 0.18, 1);
  const launch = vLon < 0 ? 1 : clamp(0.65 + 0.35 * Math.min(1, Math.abs(vLon) / 1.5), 0.65, 1);
  let Fx = 0, FxR = 0;
  if (throttle && vLon < top) {
    const e = engine * (1+(setup.lowTorque-1)*(1-grip01)) * taper * launch * (vLon < 0 ? 1.6 : 1);
    Fx += e; FxR += e;
  }
  if (input.down) {
    // Same brake-vs-reverse intent as the rapier path: a continued hold at
    // ~0 is a HOLD (no reverse creep); reverse latches on a fresh press.
    const brakeEdge = input.down && !car._brakePrev;
    car._brakePrev = !!input.down;
    if (!input.down || vLon > 0.5) car._revLatch = false;
    else if (brakeEdge && Math.abs(vLon) < 0.5) car._revLatch = true;
    if (car._revLatch) {
      if (vLon > (p.maxReverseSpeed || -4)) {
        const revTop = Math.abs(p.maxReverseSpeed || -4);
        const revTaper = clamp(1 - Math.pow(clamp(Math.abs(vLon) / revTop, 0, 1), 2) * 0.85, 0.15, 1);
        const e = engine * 0.5 * revTaper;
        Fx -= e; FxR -= e * 0.5;
      }
    } else if (Math.abs(vLon) > 0.5) {
      const bite = clamp(Math.abs(vLon) / 3, 0.3, 1);
      Fx -= Math.sign(vLon) * (p.decelerationFactor || 0.1) * 0.55 * bite;
    } else {
      // HOLD: pull vLon toward zero (static-ish bite, legacy units).
      Fx += moveToward(vLon, 0, 0.15) * -0.6;
    }
  } else { car._brakePrev = false; car._revLatch = false; }
  const wPrev = car.yawRate * D2R;
  const axRaw = Fx, ayRaw = wPrev * vLon;
  const kL = 1 - Math.exp(-1 / 5);
  car.sAx += (axRaw - car.sAx) * kL;
  car.sAy += (ayRaw - car.sAy) * kL;
  const longShift = clamp(car.sAx * C.LOAD_K * 1.2, -0.2, 0.2);
  const latShift = clamp(car.sAy * C.LOAD_K * 1.2, -0.2, 0.2);
  const loadF = clamp(setup.front - longShift, 0.3, 0.7);
  const loadR = clamp(1-setup.front + longShift, 0.3, 0.7);
  car.loadF = loadF; car.loadR = loadR;
  const loosen = clamp(((p.oversteer || 1) * (p.driftFactor || 1.4)) / 1.4, 0.3, 3) / (1 + (p.stabilityBoost || 0));
  const hb = !!input.eBrake;
  const liftLoose = (!throttle && !hb && steerIn !== 0 && vLon > 3)
    ? clamp(0.18 + 0.12 * clamp(vLon / top, 0, 1), 0, 0.3) : 0;
  const burn = throttle
    ? clamp(0.48 + 0.30 * clamp(vLon / top, 0, 1) + 0.45 * (loosen - 1), 0.10, 0.80)
    : liftLoose;
  const brakeLoose = (input.down && vLon > 1) ? 0.25 : 0;
  const overK = 1 / (0.55 + 0.45 * clamp(p.oversteer || 1, 0.5, 2));
  const fade = clamp((spd - 0.2) / 1.0, 0, 1);
  const denom = Math.max(1.2, Math.abs(vLon));
  const w = car.yawRate * D2R;
  const a = C.WHEEL_A, b = C.WHEEL_B;
  const steerRad = car.steer * D2R * sgn;
  const alphaF = (Math.atan2(vLat + a * w, denom) - steerRad) * fade;
  void FxR;
  const alphaR = Math.atan2(vLat - b * w, denom) * fade;
  car.slipF = alphaF * R2D;
  car.slipR = alphaR * R2D;
  const satF = clamp((Math.abs(alphaF) - 0.14) / 0.30, 0, 1);
  const satR = clamp((Math.abs(alphaR) - 0.14) / 0.30, 0, 1);
  const weatherGrip = 1 - 0.38 * clamp(Number(p.weatherWetness) || 0, 0, 1);
  let kRear = C.K_REAR * setup.bite * weatherGrip * (1 - burn) * (1 - brakeLoose) * (1 - 0.35 * satR)
    * (0.75 + 0.5 * loadR / 0.5) * overK;
  if (hb) {
    const ebNorm = clamp(((p.eBrakeDecay || 0.995) - 0.9) / 0.099, 0, 1);
    kRear *= 0.05 + 0.25 * (1 - ebNorm);
  }
  kRear = clamp(kRear, 0.024, 0.14);
  const Ku = C.KU_BASE * (0.7 + 0.6 * loadF / 0.5) * (1 - burn * 0.55) * (1 + 0.8 * satF);
  const L = a + b, V = Math.abs(vLon);
  let yawTgt = (V > 0.05) ? (steerRad * vLon) / (L + Ku * vLon * vLon) * R2D : 0;
  if (hb && steerIn !== 0) yawTgt *= 1.5;
  const tau = (steerIn !== 0 ? 0.14 : 0.28) * 60 * (setup.yawRadius/1.32)**2;
  car.yawRate += (yawTgt - car.yawRate) * (1 - Math.exp(-1 / tau));
  car.yawRate *= (1 - C.YAW_DAMP);
  car.yaw = wrapDeg(car.yaw + car.yawRate);
  const yaw2 = car.yaw * D2R;
  const fx2 = Math.sin(yaw2), fn2 = Math.cos(yaw2);
  const rx2 = Math.cos(yaw2), rn2 = -Math.sin(yaw2);
  let nLon = vx * fx2 + vn * fn2;
  let nLat = vx * rx2 + vn * rn2;
  nLon += Fx;
  nLat *= (1 - kRear);
  let nvx = fx2 * nLon + rx2 * nLat;
  let nvn = fn2 * nLon + rn2 * nLat;
  if (hb) {
    const ebN = clamp(((p.eBrakeDecay || 0.995) - 0.9) / 0.099, 0, 1);
    const hbd = 1 - (0.08 * (1 - ebN) * (1 - ebN) + 0.0008);
    nvx *= hbd; nvn *= hbd;
  }
  const nspd = Math.hypot(nvx, nvn);
  const drag = 1 - (C.DRAG_C0 * clamp(p.surfaceRolling || 1, 1, 2) + C.DRAG_C1 * nspd);
  nvx *= drag; nvn *= drag;
  const yawNow = car.yaw * D2R;
  const lvLon = nvx * Math.sin(yawNow) + nvn * Math.cos(yawNow);
  const lvLat = nvx * Math.cos(yawNow) - nvn * Math.sin(yawNow);
  const slipNow = nspd > 0.5 ? Math.atan2(lvLat, Math.abs(lvLon) + 1e-6) : 0;
  const scrub = 1 - C.SCRUB_K * slipNow * slipNow;
  nvx *= scrub; nvn *= scrub;
  car.xSpeed = nvx * worldK; car.ySpeed = nvn * worldK;
  car.xPos += car.xSpeed;
  car.yPos -= car.ySpeed;
  const fLon2 = nvx * fx2 + nvn * fn2;
  car.speed = fLon2;
  car.isReversing = fLon2 < -0.05;
  const fSpd = Math.hypot(nvx, nvn);
  let drift;
  if (fSpd > 0.5) {
    const velH = Math.atan2(nvx, nvn) * R2D;
    drift = wrapDeg(car.yaw - velH);
    if (fLon2 < -0.5) drift = wrapDeg(drift + 180);
  } else {
    car.headingSlip=0;
    drift = (car.driftAngle || 0) * 0.9;
  }
  car.driftAngle = drift;
  car.angle = car.yaw - drift;
  car.angularVelocity = car.yawRate;
  const kC = 1 - Math.exp(-(1 / 60) / C.SUSP_T_C);
  const kR = 1 - Math.exp(-(1 / 60) / C.SUSP_T_R);
  const pitchTgt = clamp(car.sAx * .10 / setup.spring, -.021, .021);
  const rollTgt = clamp(-car.sAy * 0.35, -C.ROLL_MAX, C.ROLL_MAX);
  const pk = Math.abs(pitchTgt) > Math.abs(car.bodyPitch) ? kC : kR;
  const rk = Math.abs(rollTgt) > Math.abs(car.bodyRoll) ? kC : kR;
  car.bodyPitch += (pitchTgt - car.bodyPitch) * pk;
  car.bodyRoll += (rollTgt - car.bodyRoll) * rk;
  const fl = loadF * 0.5 - latShift / 2, fr = loadF * 0.5 + latShift / 2;
  const rl = loadR * 0.5 - latShift / 2, rr = loadR * 0.5 + latShift / 2;
  const ct = {
    fl: clamp((fl - 0.25) * 2.2, -1, 1),
    fr: clamp((fr - 0.25) * 2.2, -1, 1),
    rl: clamp((rl - 0.25) * 2.2, -1, 1),
    rr: clamp((rr - 0.25) * 2.2, -1, 1),
  };
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    const kk = Math.abs(ct[k]) > Math.abs(car.susp[k]) ? kC : kR;
    car.susp[k] += (ct[k] - car.susp[k]) * kk;
  }
}

// One fixed-timestep physics step. Mutates `car` in place.
export function stepCar(car, input, p) {
  if (_rapierReady && _body && _world) {
    return rapierStep(car, input, p);
  }
  car.pose=null;
  legacyStep(car, input, p);
}
