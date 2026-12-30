import * as road95 from './ground95.js';
// ============================================================
// RAPIER 3D VEHICLE MODEL — heavy planted RWD drift car.
// Port of the owner's Godot RigidBody3D drift controller onto a Rapier
// dynamic rigid body (chassis), with analytic raycast suspension +
// per-wheel tire forces applied at the contact patches so they generate
// real torque about the center of mass.
//
// External contract (UNCHANGED — game.js / scoring / audio / UI untouched):
//   makeCar / stepCar(car, input, p) / DRIFT_DEFAULTS (same 8 keys)
//   legacy outputs: xPos/yPos, xSpeed/ySpeed, speed (signed fwd),
//   angle, driftAngle, angularVelocity, isTurning, isReversing.
// Render still yaws the model to angle+driftAngle. Scoring, collisions,
// audio, UI and tuning sliders all read the same fields.
//
// What changed is HOW those fields are produced:
//   - Rapier dynamic rigid body (mass 1280 kg, Godot COM (0,0.24,0.05),
//     Godot linear/angular damping, hull cuboid + friction/restitution)
//   - 4 raycast spring/damper suspensions vs ground (+ bump stops, ARBs)
//   - per-wheel nonlinear lateral tire curves (tanh slip, F/R grip split,
//     handbrake cut, rear traction circle, high-angle kinetic falloff)
//   - RWD engine torque taper, brake bias, reverse gear, rolling drag
//   - speed-sensitive steering + caster self-align, aero drag,
//     handbrake yaw torque, excess-drift stabilizer, yaw-rate damping
//   - fixed 1/60 Rapier timestep, stepped once per stepCar call inside the
//     game's existing fixed-accumulator loop (render-rate independent);
//     the renderer's existing prevPose/stepDelta extrapolation carries the
//     body to 120Hz+ displays (see render3d.js draw()).
//
// Physics runs in meters and converts at the world boundary. Most tracks use
// 8 world-units per meter; Mt.Drift supplies its own measured scale so its
// rendered car, chassis and GLB geometry share the same dimensions.
// Tune mapping (same 8 slider keys, same ranges as the v2 model):
//   maxSpeed -> top speed (m/s) = maxSpeed * 7.5   (5 = 37.5 m/s).
//   Punch does NOT scale with it: the engine taper normalizes against the stock
//   37.5 m/s reference, so the slider only moves the top end plus the 1.15x
//   overspeed cut. (It used to de-taper the engine too — more force
//   everywhere AND a higher ceiling — which is why the whole right side of
//   the old 5..25 range was undrivable.)
//   accelerationFactor -> engine scale vs 0.2 stock (Godot 16800 N)
//   maxReverseSpeed -> reverse top (m/s) = |it| * 7.5
//   decelerationFactor -> brake scale vs 0.1 stock (Godot 11500 N)
//   driftFactor + oversteer -> rear looseness (size of the traction-circle budget)
//   turnFactor -> steering authority + max wheel angle (<= 1.05 rad cap, angle kit)
//   eBrakeDecay -> handbrake drag blend (0.95 stops dead .. 0.999 icy)
//
// Backend: @dimforge/rapier3d-compat pinned at 0.21.0 (registry latest,
// verified: init + world step + force-at-point + ray + mass properties).
// If the WASM module cannot load (offline CDN), stepCar falls back to the
// legacy v2 momentum model in this same file so the game never bricks.
// ============================================================

// physics build tag — bump on every edit so headless tests can assert freshness.
// rapier-26: stable straight-line balance (rear stiffer than front), rear
// friction ellipse replaces the on/off power-burn grip cut, smoothed throttle,
// continuous caster / yaw-damp / excess-drift ramps, front slip-angle limiter.
// rapier-28: brake-hold at ~0 HOLDS (no reverse creep); reverse latches only
// on a fresh press (re-applied over the cleaned 26: dead-code removal,
// stock-anchored looseness, reshaped e-brake, wheelSpin output).
// rapier-29: steering slip measured against the tail while reversing —
// nose-referenced ±180° was saturating the caster and parking the front
// slip-limiter window near ±150°, flapping the front wheels in reverse+turn.
// rapier-30: low-speed lock ramp keyed on ROLLING speed |fwdSpeed|, not total
// flatSpeed — lateral slide velocity was opening the ramp mid-maneuver
// (reverse+lock swung -18° to -36° hands-off as the car rotated), positive
// feedback that whipped the car and visibly flopped the front wheels.
// rapier-31: beveled hull (roundCuboid, ~8% smaller than visual) so the rear
// glances off barriers instead of snagging a sharp box corner mid-slide.
// rapier-32: fixed externalSync velocity units (x60/S, was xS/60) — every
// wall touch that edited velocity used to nearly stop the body. The snag.
// rapier-33: hull restitution 0 (was 0.18) — walls must scrape, never bounce.
// rapier-37: per-wheel author ground (Sideways heightfield): tire forces +
// contact velocity projected into the surface tangent plane, normal force
// scaled by n.y (spec rules 2 + 5), airborne hold-skip (rule 3).
// rapier-38: banked-grade fixes — (a) TRUE ground scale: the Sideways mesh
// fit is S=8.421 wu/m, not the car-tuning SCALE=8, so heights/slopes read
// 5% tall/steep through the old /8 path (rule: H/Sg, set per-track from
// main.js via setGroundScale, default 8 = legacy behavior everywhere
// else); (b) rear traction-circle bank assist: on cross-slope part of the
// rear lateral budget permanently holds the car against downhill gravity,
// so binary keyboard throttle + a 12 deg camber used to swing the tail
// downhill and rotate the car hands-off. Lx now grows with |lateral grade|
// (flat behavior identical), i.e. a throttle-modulation assist that only
// exists on banking.
// rapier-39: wall-aware attitude target — stencil legs climbing >0.5 m over
// 0.8 m are rail tops/wall bases, not terrain (nose-against-barrier used to
// read "ground rising ahead" and the hold stood the car on its tail).
// rapier-40: measured wheel radius — the visual GLBs ship ~0.44-0.48 m tires
// (world 3.5-3.8u), not the fixed 0.33 m guess. render3d measures each car's
// true tire radius at load (lowest wheel-vertex Box3) and pushes it here via
// setWheelRadiusM; the suspension raycast, spawn height and axle lever all
// read it, so ride height = wheel radius minus compression with no per-car
// hand-tuning. Default stays 0.33 until the first model reports.
// Drift tune with progressive front slip control and separate bump and rebound damping.
export const BUILD = 'rapier-49-haruna-surfaces';

export const DRIFT_DEFAULTS = Object.freeze({
  maxSpeed: 5,
  maxReverseSpeed: -5,
  accelerationFactor: 0.18,
  driftFactor: 2.05,
  turnFactor: 0.34,
  oversteer: 1.7,
  decelerationFactor: 0.19,
  eBrakeDecay: 0.975,
});
// Rear looseness is judged against this: stock Drift factor x Oversteer = 1.0.
const STOCK_LOOSE = DRIFT_DEFAULTS.driftFactor * DRIFT_DEFAULTS.oversteer;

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
  YAW_TGT_MAX: 1.15,
  YAW_MAX: 2.0,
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
  R_LIN_DAMP: 0.08,
  R_ANG_DAMP: 0.85,
  R_MAX_STEER: 1.02, // angle kit: ~58 deg lock (was 0.66 / 38 deg stock)
  R_ENGINE: 16800.0,
  R_BRAKE: 11500.0,
  R_AERO: 0.38,
  R_YAW_HB: 2500.0,
  R_YAW_EXCESS: 6400.0, // was 7200 — stop fighting 40-50 deg holds
  R_YAW_DAMP: 2250.0, // was 2600 — let the nose answer the fronts
  R_ATT_P_KP: 60000.0, // body attitude hold: stiff level spring (pitch about
  R_ATT_P_KD: 20500.0, // the body-right axis). The tire/suspension forces that
  R_ATT_R_KP: 66000.0, // used to stand the car on its tail (full-lock power)
  R_ATT_R_KD: 11000.0, // or park it tilted now read as a SLIGHT lean — the
  R_ATT_MAX: 25000.0,  // only lean the model is allowed (yaw is untouched).
  R_YAW_EXCESS_DEG: 42.0, // was 34 — angle kit needs room to hold 40-50 deg
  R_FZ_MIN: 1200.0,
  R_FZ_MAX: 6200.0,
  R_GRIP_F: 2.28, // stronger front axle; tighten the actual travel line
  R_GRIP_R: 1.04,
  R_LONG_RATIO: 1.34,   // rear friction ellipse: longitudinal capacity / lateral capacity
  R_LAT_FLOOR: 0.35,    // rear lateral grip never drops below this fraction under power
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
// Stock top speed in m/s (DRIFT_DEFAULTS.maxSpeed * 7.5 = 37.5). Engine taper
// normalizes against THIS, never the tunable top, so the
// Max speed slider only changes legs + cut, never punch.
const STOCK_TOP_MS = DRIFT_DEFAULTS.maxSpeed * 7.5;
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
    rpm: 1600, gear: 1,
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
  if (!car._prevComp) car._prevComp = [0.12, 0.12, 0.12, 0.12];
  if (!car._curComp) car._curComp = [0.12, 0.12, 0.12, 0.12];
  if (car._steerCur === undefined) car._steerCur = 0;
  if (car._thr === undefined) car._thr = 0;
  if (car._revLatch === undefined) car._revLatch = false;
  if (car._brakePrev === undefined) car._brakePrev = false;
  if (car.rpm === undefined) car.rpm = 1600;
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
  car._terrP=Math.asin(bodyBasis(initial).fy);
  car._terrR=Math.asin(bodyBasis(initial).ry);
  car.pose=null;
  _body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  _body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  car._prevComp = [0.11, 0.11, 0.11, 0.11];
  car._curComp = [0.11, 0.11, 0.11, 0.11];
  car._steerCur = 0;
  car._turnGrace=0;car._driftCarry=false;car._driftRelease=0;
  car._straightHeading=null;car._straightIntegral=0;
  car._spinHold=0;car._spinCarry=0;car._spinDir=0;car._spinBlend=0;car._spinTravel=0;
  car._revLatch = false; car._brakePrev = false;
  car._thr = 0;
  car._lastX = car.xPos; car._lastY = car.yPos;
  car._lastYaw = yawDeg; car._lastYr = 0;
  car._lastXs = 0; car._lastYs = 0;
  car.rpm = 1600; car.gear = 1;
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
  // Respect collision/wrap/respawn corrections instead of fighting them
  // with the previous neutral heading target.
  if (Math.abs(dyaw)>6 || Math.hypot(dx,dy)>S*2) {
    car._straightHeading=null;
    car._straightIntegral=0;
    car._spinHold=0;car._spinCarry=0;car._spinDir=0;car._spinBlend=0;car._spinTravel=0;
  }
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

// One Rapier physics step (DT = 1/60). Mutates `car` in place.
function rapierStep(car, input, p) {
  ensureV2(car);
  const top = Math.max(1, p.maxSpeed || 10);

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
  let throttle = !!(input.up && !input.eBrake);
  const brakeIn = !!input.down;
  const hb = !!input.eBrake;
  const steerIn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  car.isTurning = steerIn !== 0;
  car.isHandbraking = hb;
  // Keyboard throttle is 0/1. A binary pedal slams the rear tires from full
  // lateral grip to wheelspin in one step (and back on lift) — that on/off
  // switch is most of what made slides feel snappy and unpredictable. Run it
  // through a pedal/engine response: ~0.14 s up, ~0.10 s down.

  // --- read body state ---
  const t = _body.translation();
  const q = _body.rotation();
  const lv = _body.linvel();
  const av = _body.angvel();
  const B = bodyBasis(q);
  const fwd = { x: B.fx, y: B.fy, z: B.fz };
  const rgt = { x: B.rx, y: B.ry, z: B.rz };
  const up = { x: B.ux, y: B.uy, z: B.uz };
  const fwdSpeed = lv.x * fwd.x + lv.y * fwd.y + lv.z * fwd.z;
  const flatSpeed = Math.hypot(lv.x, lv.z);
  const yawDeg0 = yawFromBasis(B) * R2D;
  // Brake-vs-reverse intent: holding brake down to a stop must HOLD the car,
  // not creep backwards — reverse latches only on a FRESH press while nearly
  // stopped; braking through into a continued hold stays a hold, and pressing
  // brake while rolling backwards brakes (never power-reverses).
  const brakeEdge = brakeIn && !car._brakePrev;
  car._brakePrev = brakeIn;
  if (!brakeIn || fwdSpeed > 0.5) car._revLatch = false;
  else if (brakeEdge && Math.abs(fwdSpeed) < 0.5) car._revLatch = true;

  // --- speed-sensitive steering + caster self-align (Godot) ---
  // ANGLE KIT: ~58 deg max lock (was 38 deg). Drift cars run cut knuckles +
  // extended arms — the lead wheel flops to ~60 deg while the trailing wheel
  // runs ~8-10 deg less Ackermann. Speed falloff relaxed so countersteer
  // stays alive at pace (~32 deg at flat-out vs ~15 before); low-speed ramp
  // keeps 65% lock at a standstill so it still turns in progressively.
  const authT = clamp((p.turnFactor || 0.24) / 0.24, 0.2, 2.4);
  // Hardware affects rack travel per second and front bite, even when
  // speed-sensitive steering has already limited the maximum lock.
  const rack = 1 + (p.steeringBoost || 0);
  const stability = p.stabilityBoost || 0;
  const authority = (0.75 + 0.25 * authT) * rack;
  const speedFactor = clamp(1 - flatSpeed / 78, 0.50, 1);
  // Low-speed manners: at a crawl the full 58° lock + instant rack + full
  // tire grip pivots the car on the spot ("turns on a dime"). Ramp the lock
  // in with ROLLING speed and slow the rack down low so turn-in is progressive.
  // The ramp runs full-length through the breakaway zone (full by ~15 m/s) so
  // the slide builds progressively; top-end steering is unchanged.
  // Keyed on |fwdSpeed| (rolling), NOT flatSpeed (total): in a slide or a
  // reverse arc the lateral velocity inflates flatSpeed, and the ramp would
  // grant MORE lock the more sideways the car gets — positive feedback that
  // whipped the car around and visibly swung the front wheels mid-maneuver
  // (reverse+lock went -18° to -36° hands-off). Rolling speed stays honest.
  const lonAbs = Math.abs(fwdSpeed);
  const lowRamp = clamp((lonAbs - 1.0) / 14.0, 0.65, 1);
  const steerCap = clamp(PHYS.R_MAX_STEER * speedFactor * authority * lowRamp, 4 * D2R, 1.05);
  // slip angle for the caster term (velocity vs nose, horizontal)
  let signedSlip = 0, driftDeg = 0;
  if (flatSpeed > 2) {
    const vl = Math.hypot(lv.x, lv.z) || 1;
    const vhx = lv.x / vl, vhz = lv.z / vl;
    const fxh = Math.hypot(fwd.x, fwd.z) || 1;
    const fx0 = fwd.x / fxh, fz0 = fwd.z / fxh;
    const dot = clamp(fx0 * vhx + fz0 * vhz, -1, 1);
    // cross = fx0*vhz - fz0*vhx; negated so + = slide to the right,
    // matching the legacy driftAngle convention.
    signedSlip = -Math.atan2(fx0 * vhz - fz0 * vhx, dot);
    driftDeg = Math.abs(signedSlip) * R2D;
  }
  const rawSlipDeg=driftDeg;
  if (fwdSpeed < -0.5) {
    // Reversing: measure slip against the TAIL (same convention as the
    // drift readback below). Nose-referenced, backing up reads ~±180°,
    // which saturated the caster at full lock, flipped it across the ±π
    // branch cut, and parked the front-slip limiter window near ±150° —
    // the front wheels snapped side-to-side when reversing with lock.
    signedSlip = wrapRad(signedSlip + Math.PI);
    driftDeg = Math.abs(signedSlip) * R2D;
  }
  // Full-lock handbrake held deliberately is a spin request, distinct
  // from a quick drift-initiation tap. Let that manoeuvre carry through
  // backwards travel without the normal recovery aids snapping it to 180.
  const spinRequest=hb&&Math.abs(steerIn)>.72&&(flatSpeed>2.5||((car._spinCarry||0)>0&&Math.abs(av.y)>.7));
  car._spinHold=spinRequest?(car._spinHold||0)+DT:0;
  if(car._spinHold>.18 && (rawSlipDeg>25 || Math.abs(av.y)>.8)){
    if(!(car._spinCarry>0)){car._spinDir=Math.sign(-av.y)||steerIn;car._spinTravel=0;}
    car._spinCarry=2.25;
  }else car._spinCarry=Math.max(0,(car._spinCarry||0)-DT);
  // Same-direction lock or a backwards-phase steering reversal can carry
  // the spin. Neutral steering and ordinary countersteer restore recovery.
  if(car._spinCarry>0)car._spinTravel=(car._spinTravel||0)-av.y*DT*car._spinDir;
  const spinPhase=(car._spinTravel||0)%(2*Math.PI);
  const throughReverse=spinPhase>Math.PI*.45&&spinPhase<Math.PI*1.5;
  const carryInput=steerIn!==0&&(steerIn===car._spinDir||throughReverse);
  if(brakeIn||(!hb&&(!carryInput||(flatSpeed<1.2&&Math.abs(av.y)<.7))))car._spinCarry=0;
  const spinTarget=(car._spinCarry>0&&(spinRequest||carryInput))?1:0;
  car._spinBlend=moveToward(car._spinBlend||0,spinTarget,DT*(spinTarget?6:4));
  const spinMix=car._spinBlend;
  const intentionalSpin=spinMix>.05;
  // Only a deliberate spin unlocks overlap of gas and hydro; normal
  // handbrake taps keep their previous behaviour.
  throttle=!!(input.up&&(!hb||intentionalSpin));
  car._thr=moveToward(car._thr,throttle?1:0,DT*(throttle?7:10));
  const thr=car._thr;
  // A drift tune is allowed to break traction only after a driver's
  // steering/handbrake request. A straight-line throttle press must not
  // turn a tiny camber or lateral impulse into a self-sustaining slide.
  const driverTurning=steerIn!==0||hb;
  if(driverTurning){
    car._turnGrace=.25;
    car._driftRelease=.65;
    car._driftCarry=driftDeg>9||car._driftCarry===true;
    car._straightHeading=null;car._straightIntegral=0;
  }else{
    car._turnGrace=Math.max(0,(car._turnGrace||0)-DT);
    car._driftRelease=Math.max(0,(car._driftRelease||0)-DT);
    if(car._turnGrace>0&&driftDeg>9)car._driftCarry=true;
    // Short neutral intervals are useful in a transition; never let
    // an abandoned drift keep steering itself indefinitely.
    if(driftDeg<6||flatSpeed<3||!car._driftRelease)car._driftCarry=false;
  }
  const straightMode=!driverTurning&&!car._driftCarry&&!(car._turnGrace>0)&&!intentionalSpin;
  if(!straightMode||flatSpeed<2){
    car._straightHeading=null;car._straightIntegral=0;
  }else if(!Number.isFinite(car._straightHeading)||Math.abs(wrapRad(yawDeg0*D2R-car._straightHeading))>.65){
    // Rebase after major external impacts, not to an old route or world axis.
    car._straightHeading=yawDeg0*D2R;
    car._straightIntegral=0;
  }
  let targetSteer = steerIn * steerCap;
  {
    // Caster self-align, now CONTINUOUS (was a hard on/off at 8 deg slip and
    // 6.5 m/s — the nose jumped to the caster angle the moment it crossed).
    const casterW = clamp((Math.abs(signedSlip) - 0.07) / 0.14, 0, 1)
      * clamp((flatSpeed - 4.5) / 3.5, 0, 1);
    if (casterW > 0) {
      const caster = clamp(-signedSlip * 0.85, -PHYS.R_MAX_STEER, PHYS.R_MAX_STEER);
      if (Math.abs(steerIn) < 0.1) targetSteer += (caster - targetSteer) * casterW;
      else targetSteer = targetSteer + caster * 0.176 * casterW;
    }
  }
  {
    // Preserve useful front slip through entry and high-angle corrections,
    // without allowing the full rack to scrub against the direction of travel.
    const correcting = steerIn * signedSlip < 0;
    if (correcting) targetSteer -= signedSlip * .46 * clamp((flatSpeed-4)/4,0,1);
    const limW = clamp((flatSpeed - 4) / 4, 0, 1);
    if (limW > 0) {
      const aMax = correcting ? .70 : .55 - .30 * clamp((driftDeg-15)/30,0,1);
      const lim = clamp(targetSteer, -aMax - signedSlip, aMax - signedSlip);
      targetSteer += (lim - targetSteer) * limW;
    }
  }
  // Rack: faster to swing the big lock for transitions (flicks), still
  // progressive at crawl. Full speed by 20 m/s.
  // Quicker rack on deliberate transitions. Keep caster recovery progressive.
  // With neutral controls the steering rack centers. Self-alignment is
  // still available during intentional drift carry and countersteer.
  // During an intentional rotation, steering remains driver commanded.
  targetSteer+=(steerIn*steerCap-targetSteer)*spinMix;
  if(straightMode)targetSteer=0;
  targetSteer=clamp(targetSteer,-PHYS.R_MAX_STEER,PHYS.R_MAX_STEER);
  const rackRate = (steerIn && steerIn*car._steerCur<0 ? 9 : 4.5) + 3.5 * clamp(flatSpeed / 20, 0, 1);
  car._steerCur = moveToward(car._steerCur, targetSteer, DT * rackRate * rack);
  const steerA = car._steerCur;
  car.steer = steerA * R2D;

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
  const hardW = [null, null, null, null];
  const surfN = [null, null, null, null]; // per-wheel surface normal (author ground), null = flat
  const loosePatch = [false,false,false,false]; // only Haruna's measured unpaved terrain
  
  for (let i = 0; i < 4; i++) {
    const o = mounts[i];
    const off = rotVec(o, q);
    const hw = { x: t.x + off.x, y: t.y + off.y, z: t.z + off.z };
    hardW[i] = hw;
    let gh = NaN;
    let sN = null;
    if (_groundSamplerEx) {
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
    // depth of the hardpoint above ground, measured along the surface
    // normal when known (body-up otherwise). G sits on the ground directly
    // below the hardpoint.
    const depth = (sN ? sN.y : up.y) * (hw.y - gh);
    // Godot-faithful: a buried hardpoint reads as NO hit (the ray starts
    // behind the ground plane). The hull collider, not the spring, takes
    // the hit — firing bump force here seesaw-launches the chassis.
    // True (unclamped) compression — tracked on EVERY step so the damper
    // velocity stays continuous across liftoff/touchdown. Resetting prev to
    // 0 while airborne fires a (comp/DT)*damping spike (up to the 16000 N
    // cap) on every re-touchdown, pumping the bounce.
    const compRaw = PHYS.R_REST_LENGTH - (depth - wheelR);
    if (depth < 0 || depth > RAY_LEN) {
      car._curComp[i] = compRaw;
      car._prevComp[i] = compRaw;
      continue;
    }
    grounded[i] = true;
    const G = { x: hw.x, y: gh, z: hw.z };
    contacts[i] = G;
    surfN[i] = sN;
    const suspLen = clamp(depth - wheelR, 0, PHYS.R_MAX_TRAVEL);
    const comp = PHYS.R_REST_LENGTH - suspLen;
    car._curComp[i] = comp;
    // compVel clamped: touchdown spikes otherwise cannon through the cap.
    const compVel = clamp((comp - car._prevComp[i]) / DT, -8, 8);
    car._prevComp[i] = comp;
    // Real dampers pull both ways mid-travel. Godot's maxf(0, .) drops all
    // rebound damping, which rectifies the damper into a bounce pump (free
    // rise + kicked fall = net energy every cycle). Limited rebound pull
    // kills it — BUT a drooping wheel can't pull the chassis once the strut
    // tops out (real wheel goes airborne, force -> 0). Fade the pull to zero
    // over the last 0.15m of droop so unloaded/banking-inside wheels go
    // slack instead of yanking the body down into roll.
    // Spring pushes only (no pull at full droop); damper works both ways
    // while the wheel touches, with velocity continuous across touchdowns.
    // Keep static ride height. Add wheel rate beyond static sag and control rebound.
    const rate = i < 2 ? PHYS.R_FRONT_RATE : PHYS.R_REAR_RATE;
    const damper = compVel > 0 ? PHYS.R_BUMP_DAMPING : PHYS.R_REBOUND_DAMPING;
    let F = Math.max(0, .11 * PHYS.R_SPRING + (comp - .11) * rate) + compVel * damper;
    if (suspLen < 0.06) F += (0.06 - suspLen) * PHYS.R_BUMP_STOP;
    if (F < 0) {
      const droopFade = clamp((PHYS.R_MAX_TRAVEL - suspLen) / 0.15, 0, 1);
      F *= droopFade;
    }
    F = clamp(F, -8000, 16000);
    springF[i] = F;
    // Vertical (not body-up): on banking the tilted strut axes plus
    // downhill load asymmetry fed a CONSTANT yaw moment through the
    // horizontal spring components (left/right loads differ, so the
    // r x F moments never cancel) — with no heading stiffness in the
    // tire model that integrates into a steady hands-off yaw rate
    // (~0.7 deg/s at rest, far worse loaded). Vertical springs keep
    // identical bump/pitch/roll behavior with exactly zero yaw moment.
    // Author-ground builds keep this VERTICAL (rapier-37 live test: pushing
    // along the surface normal reintroduced the same ~0.7 deg/s hands-off
    // yaw the rapier-36 fix killed — even an attitude-independent normal
    // leaves a load-asymmetry yaw moment with no heading stiffness to trim
    // it). Bump/pitch/roll are identical; only the yaw moment is zero.
    _body.addForceAtPoint({ x: 0, y: F, z: 0 }, G, true);
  }
  // anti-roll bars: torsion coupling resists left/right compression
  // DIFFERENCE. Potential V = +1/2 k (cL-cR)^2 gives body forces +up*f on
  // the more-compressed side and -up*f on the other (f = (cL-cR)*k), which
  // resists roll. The flipped pattern AMPLIFIES roll (negative stiffness).
  const applyArb = (a, b) => {
    if (grounded[a] && grounded[b]) {
      const f = (car._curComp[a] - car._curComp[b]) * PHYS.R_ARB;
      // Vertical, always (see spring note above — same yaw-moment reason).
      _body.addForceAtPoint(
        { x: 0, y: f, z: 0 }, hardW[a], true);
      _body.addForceAtPoint(
        { x: 0, y: -f, z: 0 }, hardW[b], true);
    }
  };
  applyArb(0, 1); applyArb(2, 3);

  // --- tire lateral / longitudinal forces (Godot model, SI) ---
  // Rear looseness, 1.0 = stock Drift factor x Oversteer.
  const loosen = clamp(((p.oversteer || DRIFT_DEFAULTS.oversteer)
    * (p.driftFactor || DRIFT_DEFAULTS.driftFactor)) / STOCK_LOOSE, 0.25, 3);
  // Wet pavement reduces the shared tire-force budget before cornering,
  // braking and drive forces are split, so rain also makes wheelspin easier.
  const weatherGrip = 1 - 0.38 * clamp(Number(p.weatherWetness) || 0, 0, 1);
  let rearN = 0, rearU = 0;
  let gripPreC = 1; // per-wheel pre-circle grip (hill-hold top-up reference)
  let slipFDbg = 0, slipRDbg = 0;
  for (let i = 0; i < 4; i++) {
    if (!grounded[i]) continue;
    const isFront = i < 2;
    // Normal force, not m*g (spec rule 5): scale the friction budget by the
    // surface pitch. Banking to 14.5 deg trims ~3% — small but systematic.
    const wN = surfN[i];
    // Sublinear load sensitivity preserves front bite under power.
    const staticLoad=PHYS.R_MASS * 9.81 / 4;
    const patchLoad=clamp(springF[i], PHYS.R_FZ_MIN, PHYS.R_FZ_MAX);
    const Fz = staticLoad * Math.pow(patchLoad / staticLoad, .60)
      * (wN ? clamp(wN.y, 0.85, 1) : 1);
    const G = contacts[i];
    // lever: contact - COM(world)
    const com = _body.worldCom();
    const rx = G.x - com.x, ry = G.y - com.y, rz = G.z - com.z;
    // wheel-point velocity = linvel + angvel x r, projected into the
    // tangent plane (spec rule 2) so downhill velocity on banking never
    // fakes slip. Wheel axes stay yaw-frame (steering is about world Y).
    const vx = lv.x + (av.y * rz - av.z * ry);
    const vy = lv.y + (av.z * rx - av.x * rz);
    const vz = lv.z + (av.x * ry - av.y * rx);
    let vtx = vx, vtz = vz;
    if (wN) {
      const dn = vx * wN.x + vy * wN.y + vz * wN.z;
      vtx = vx - wN.x * dn; vtz = vz - wN.z * dn;
    }
    // steered wheel frame: heading = body yaw + wheel angle (exact).
    // Angle-kit Ackermann (matches the visual): inner wheel runs full lock,
    // outer ~14% less so the pair doesn't scrub against itself at 60 deg.
    // Single shared angle at big lock turns the front axle into a plow.
    let wfx = fwd.x, wfz = fwd.z, wrx = rgt.x, wrz = rgt.z;
    if (isFront) {
      let sA = steerA;
      if (sA > 0.02) { if (i !== 1) sA *= 0.86; }       // right turn: FR inner
      else if (sA < -0.02) { if (i !== 0) sA *= 0.86; }  // left turn: FL inner
      const y0 = yawDeg0 * D2R + sA;
      wfx = Math.sin(y0); wfz = -Math.cos(y0);
      wrx = Math.cos(y0); wrz = Math.sin(y0);
    }
    const vLong = vtx * wfx + vtz * wfz;
    const vLat = vtx * wrx + vtz * wrz;
    const slipArg = vLat / Math.max(Math.abs(vLong), 2.8);
    // Rear drive/brake demand for THIS wheel (N), computed before the lateral
    // force so the two share one friction budget (friction ellipse below).
    const engineScale = (p.accelerationFactor || 0.2) / 0.2;
    const brakeScale = (p.decelerationFactor || 0.1) / 0.1;
    let engF = 0;
    if (!isFront && throttle && (!hb||intentionalSpin)) {
      // Taper against the STOCK top: punch is identical at every Max
      // speed setting — the slider only moves the ceiling (cut below).
      const sr = clamp(fwdSpeed / STOCK_TOP_MS, 0, 1);
      // Hard overspeed cut (v2 gated throttle at vLon < top): the taper
      // alone cannot hold back big Acceleration-slider engines, which then
      // blow hundreds of m/s past top speed and drive nearly straight
      // (tires cannot turn that much velocity). Stock never reaches this.
      if (fwdSpeed < top * 7.5 * 1.15) {
        engF = PHYS.R_ENGINE * 0.5 * (1 - 0.55 * sr * sr) * engineScale * thr * (hb?.52:1);
      }
    }
    const rearBrakeF = (!isFront && brakeIn && fwdSpeed > 1.5)
      ? PHYS.R_BRAKE * 0.36 * 0.5 * brakeScale : 0;
    // Front bite follows the Turn slider (anchored: stock authT≈1.42 → ×1.0).
    // More steering = more front grip = keener turn-in and bigger rotation;
    // low tunes push wide and stay calm. Rear looseness follows the
    // Drift/Oversteer loosen (see the traction circle below).
    let grip;
    if (isFront) {
      grip = PHYS.R_GRIP_F * clamp(0.6 + 0.28 * authT, 0.5, 1.3) * (1 + .7 * (rack-1));
    } else {
      // Apply the tune to lateral capacity even on lift; previously the
      // sliders only changed the power ellipse and did nothing off-throttle.
      grip = PHYS.R_GRIP_R * clamp(Math.pow(loosen,-.14),.86,1.21);
      // Add lateral reserve in a catch. Keep the initial flick and
      // handbrake breakaway accessible even on a fully built car.
      const catching = !steerIn || steerIn*signedSlip < 0;
      if(!hb)grip *= 1 + stability * (catching ? 1 : .25);
    }
    // Stable front/rear cornering stiffness at neutral steering; turning
    // immediately restores the exact existing drift tune, including grip.
    if(straightMode)grip=isFront?Math.min(grip,1.30):Math.max(grip,1.45);
    grip *= weatherGrip * (loosePatch[i] ? .78 : 1);
    const spinSlide=spinMix*clamp((rawSlipDeg-20)/55,0,1);
    grip *= 1-spinSlide*(isFront?.78:.87);
    gripPreC = grip;
    if (!isFront) {
      // Handbrake: locked rears still bite sideways (they resist lateral
      // motion while sliding straight), so the cut stays mild — the tail
      // follows the nose and velocity comes around instead of the nose
      // spinning without the car. Swept 0.22->0.9 headless: deep cuts swap
      // ends, 0.9 gives the biggest no-swap velocity turn. Yaw kick comes
      // from R_YAW_HB, not from gutting the rear.
      if (hb) grip *= 0.9;
      // High-angle kinetic falloff (applied BEFORE the traction circle so the
      // circle works off the capacity that is actually left).
      if (driftDeg > 38)
        grip *= 1 - 0.22 * clamp((driftDeg - 38) / 35, 0, 1);
      if (!hb) {
        // Rear traction circle (friction ellipse). Drive + brake force and
        // lateral force share ONE grip budget per tire: the more of it the
        // engine eats, the less the rear can hold sideways. This replaces the
        // old step-function "power burn" (grip x0.2..0.5 the instant throttle
        // AND steering were both held, x2 back the instant you lifted), which
        // made power-over a switch instead of a slider and is why the tail
        // snapped out and snapped back. Now throttle modulates the slide
        // continuously. Drift/Oversteer sliders scale the ellipse (looser =
        // wheelspin sooner), and the budget is larger at a crawl so launches
        // with some lock stay calm (old burnMix did that).
        const capL = grip * Fz * 1.18;
        const crawl = 1 - clamp((flatSpeed - 2) / 12, 0, 1);
        // Bank assist: part of the rear lateral budget permanently holds the
        // car against downhill gravity on cross-slope, so the engine must not
        // eat it the way it does on flat ground. Lx grows with |lateral
        // grade| (0 on flat = legacy behavior exactly). Throttle-modulation
        // assist that only exists on banking; drift balance on flat untouched.
        const latGrade = wN ? Math.abs(wN.x * wrx + wN.z * wrz) : 0;
        const Lx = Math.min(3.2, PHYS.R_LONG_RATIO * clamp(Math.pow(1 / loosen, 0.7), 0.55, 1.8)
          * (1 + 0.9 * crawl) * (1 + 2.5 * clamp(latGrade, 0, 0.3)));
        const u = clamp((engF + rearBrakeF) / Math.max(1, capL * Lx), 0, 1);
        rearU = Math.max(rearU, u);
        gripPreC = grip; // pre-circle grip: hill-restore below tops up ONLY
        // A rear axle with virtually no lateral authority under full
        // throttle is directionally unstable even with the rack centered.
        const cuttingFloor=straightMode?.94:PHYS.R_LAT_FLOOR;
        grip *= Math.max(cuttingFloor, Math.sqrt(1 - u * u)); // what the circle removed
      }
    }
    // Cornering stiffness. Front runs stronger now (was 4.6) so the nose
    // can actually LEAD the rear at angle-kit lock — the old soft front
    // washed out past ~35 deg and the driver had no way to guide the tail.
    // The front builds force sooner; the rear is progressive as it breaks
    // away. Both still use the same continuous tire force curve.
    const kLat = straightMode ? (isFront?6.2:7.3) : (isFront?7.8:6.6);
    const mu = Math.tanh(slipArg * kLat) * grip;
    const flatMag = -mu * Fz * 1.18;
    let Flat;
    if (flatSpeed < 2.2 && !throttle && !hb) {
      // low-speed lateral stop: keep a parked car parked (Godot). Lifted
      // while the handbrake is held so hb+lock can pivot/donut at a crawl
      // instead of glueing the car straight the moment it slows down.
      const c = clamp(vLat * 2200, -4000, 4000);
      Flat = { x: wrx * -c, y: 0, z: wrz * -c };
    } else {
      Flat = { x: wrx * flatMag, y: 0, z: wrz * flatMag };
    }
    // Tangent plane (spec rule 2): steering/drive/lateral forces live in the
    // surface plane, not world-XZ. On 14.5 deg banking the correction is ~3%.
    if (wN) {
      const dn = Flat.x * wN.x + Flat.z * wN.z; // Flat.y is 0
      Flat = { x: Flat.x - wN.x * dn, y: -wN.y * dn, z: Flat.z - wN.z * dn };
    }
    if (!isFront && wN) {
      // Hill-hold priority: the rear traction circle above scales the WHOLE
      // rear lateral force down under power — including the standing force
      // that holds the car against downhill gravity. The front (never cut)
      // then takes over hill duty, and front hill-holding force ahead of the
      // COM yaws the car uphill into a hands-off weathervane (~30 deg down
      // the home straight at full throttle). Top up ONLY what the circle
      // removed (current * (pre/cut - 1)): zero at standstill (both ~0) and
      // zero on flat (no cut), full hill share restored on banking. Bank
      // slides still work — only the gravity component is topped back up.
      const gR = wN.x * wrx + wN.z * wrz; // + = normal tilts right = downhill right
      const hillW = flatSpeed > 1 ? clamp(Math.abs(gR) * 6, 0, 1) : 0;
      const circleK = clamp(grip / Math.max(1e-6, gripPreC), 0.3, 1);
      if (hillW > 0 && circleK < 0.999) {
        const curUp = Flat.x * wrx + Flat.z * wrz;
        const short = curUp * (1 / circleK - 1) * hillW;
        Flat = { x: Flat.x + wrx * short, y: Flat.y, z: Flat.z + wrz * short };
        const dn2 = Flat.x * wN.x + Flat.y * wN.y + Flat.z * wN.z;
        Flat = { x: Flat.x - wN.x * dn2, y: Flat.y - wN.y * dn2, z: Flat.z - wN.z * dn2 };
      }
    }
    _body.addForceAtPoint(Flat, G, true);

    // longitudinal: RWD engine / brakes / reverse / rolling drag
    let Flong = 0;
    if (!isFront) {
      Flong += engF;
      if (hb && flatSpeed > 1.5) {
        const sgn = vLong >= 0 ? 1 : -1;
        // Speed-proportional handbrake drag: strong at speed, fades to zero
        // so it can never reverse the car. Low eBrakeDecay ("stop") bites
        // ~18x harder than max ("ice"), which keeps icy momentum; the stock
        // value sits mid-slider.
        const ebN = clamp(((p.eBrakeDecay || DRIFT_DEFAULTS.eBrakeDecay) - 0.95) / 0.049, 0, 1);
        Flong -= sgn * (1-spinMix*.90) * Math.min(9000, 150 * flatSpeed * (0.1 + 1.7 * Math.pow(1 - ebN, 2.5))) * 0.5;
      }
    }
    if (brakeIn) {
      if (car._revLatch) {
        // Reversing: the pedal is the gas here — rear reverse drive only,
        // fronts stay out of it.
        if (!isFront && fwdSpeed > -Math.abs(p.maxReverseSpeed || -4) * 7.5) {
          const revTop = Math.abs(p.maxReverseSpeed || -4) * 7.5;
          const rt = clamp(1 - Math.pow(clamp(Math.abs(fwdSpeed) / revTop, 0, 1), 2) * 0.85, 0.15, 1);
          Flong -= PHYS.R_ENGINE * 0.36 * rt * engineScale;
        }
      } else if (Math.abs(fwdSpeed) > 0.5) {
        // Moving: brake force opposes travel, either direction (pressing brake
        // while rolling backwards brakes — it never powers further backwards).
        const sgn = fwdSpeed >= 0 ? 1 : -1;
        const bias = isFront ? 0.64 : 0.36;
        Flong -= sgn * PHYS.R_BRAKE * bias * 0.5 * brakeScale;
      } else {
        // HOLD: brake held at ~0 without reverse intent — static + viscous
        // bite at every grounded wheel, clamped so it can stop the car but
        // never push it the other way. Holds hills, kills reverse creep.
        const holdF = -(vLong * 2000 + Math.sign(vLong) * 800);
        const maxStop = Math.abs(vLong) * PHYS.R_MASS / DT / 4;
        Flong += clamp(holdF, -maxStop, maxStop);
      }
    }
    if(loosePatch[i]){
      // Loose soil limits longitudinal tire bite as well as lateral grip.
      // It is still rideable: no wall, no zeroing speed, no tune overwrite.
      Flong=clamp(Flong,-Fz*1.45,Fz*1.45);
      Flong-=Math.sign(vLong)*Fz*.012*clamp(Math.abs(vLong),0,1);
    }
    Flong -= vLong * 11 * (loosePatch[i]?1.85:clamp(p.surfaceRolling || 1, 1, 2));
    // Apply traction at the patch. A force above the COM reverses brake dive.
    let FlongV = { x: wfx * Flong, y: 0, z: wfz * Flong };
    if (wN) {
      const dn = FlongV.x * wN.x + FlongV.z * wN.z;
      FlongV = { x: FlongV.x - wN.x * dn, y: -wN.y * dn, z: FlongV.z - wN.z * dn };
    }
    _body.addForceAtPoint(
      FlongV,
      G, true);

    if (!isFront) {
      rearN++;
      slipRDbg = slipArg;
    } else {
      slipFDbg = slipArg;
    }
  }

  // Bounded neutral stability: never set position, rotation or velocity.
  // Counteract terrain/traction yaw only while all controls are neutral
  // (throttle and service brake are allowed) and tires touch the road.
  // The hold target is the driver's own heading, never the track direction.
  if(straightMode&&flatSpeed>2&&Number.isFinite(car._straightHeading)&&grounded.filter(Boolean).length>=3){
    const heading=car._straightHeading;
    const err=wrapRad(yawDeg0*D2R-heading);
    car._straightIntegral=clamp((car._straightIntegral||0)+err*DT,-.3,.3);
    const yawTorque=clamp(12000*err+6500*car._straightIntegral-5200*av.y,-4800,4800);
    _body.addTorque({x:0,y:yawTorque,z:0},true);
    const rx=Math.cos(heading),rz=Math.sin(heading);
    const side=lv.x*rx+lv.z*rz;
    const lateral=clamp(-PHYS.R_MASS*2.4*side,-2800,2800);
    _body.addForce({x:rx*lateral,y:0,z:rz*lateral},true);
  }

  // aero drag (central)
  if (flatSpeed > 0.5) {
    const D = PHYS.R_AERO * flatSpeed * flatSpeed;
    const il = 1 / (flatSpeed || 1);
    _body.addForce({ x: -lv.x * il * D, y: 0, z: -lv.z * il * D }, true);
  }
  // handbrake yaw bite + excess-drift stabilizer + drift yaw damping (Godot)
  // handbrake yaw bite: +steer (right) must yaw the nose right
  // (heading+ <=> negative torque about +Y). Reaches down to 4 m/s so taps
  // stay useful as the car slows mid-corner.
  if(hb && flatSpeed>4 && Math.abs(steerIn)>.15 && grounded.some(Boolean)){
    _body.addTorque({x:0,y:-steerIn*PHYS.R_YAW_HB*(1-spinMix),z:0},true);
  }
  if(intentionalSpin && !brakeIn && carryInput && grounded.filter(Boolean).length>=2){
    const rotating=-av.y*car._spinDir;
    // While the hydro is held, sustain the requested rotation, with a
    // speed gate so releasing the controls cannot start a stationary spin.
    // On release, only support existing angular momentum in the reverse
    // phase; never force the car toward a predetermined heading.
    const holdGain=hb?1.9*clamp(flatSpeed/4+Math.max(0,rotating)*.35,0,1):0;
    const carryGain=!hb && throughReverse && rawSlipDeg>65 && rotating>.35
      ?.85*clamp(rotating/.8,0,1):0;
    _body.addTorque({x:0,y:-car._spinDir*PHYS.R_YAW_HB*spinMix*(holdGain+carryGain),z:0},true);
  }
  if (spinMix<1 && driftDeg > PHYS.R_YAW_EXCESS_DEG && flatSpeed > 6) {
    // Excess-drift stabilizer: was kicking in at 34 deg and fighting the
    // driver just when the angle kit gets working (40-50 deg holds).
    // Leave normal angles alone; progressively catch extreme slip before
    // the more responsive front axle can rotate the car past recovery.
    const ex = clamp((driftDeg - PHYS.R_YAW_EXCESS_DEG) / 20, 0, 1);
    _body.addTorque({ x: 0, y: Math.sign(signedSlip || 1) * ex * (1-spinMix) * PHYS.R_YAW_EXCESS * (1 + 1.75 * clamp((driftDeg - 48) / 20, 0, 1)), z: 0 }, true);
  }
  {
    // Drift yaw damping: checks the yaw rate in big slides so the tail swings
    // instead of swapping ends. Smooth ramp over 10..22 deg (no hard switch,
    // so crossing the threshold doesn't kick the yaw). Applies WITH the
    // handbrake too — without it, e-brake taps spun freely and every
    // correction ended backwards. Softened (was 2600) so front inputs bite
    // faster at angle instead of getting damped out.
    const yd = clamp((driftDeg - 10) / 12, 0, 1);
    if (yd > 0 && spinMix<1) {
      _body.addTorque({ x: 0, y: -av.y * PHYS.R_YAW_DAMP * yd * (1-spinMix) * (1 + stability), z: 0 }, true);
    }
  }
  {
    // Bank stability (Sideways velodrome): on cross-slope the body-fixed RWD
    // thrust plus the crab angle needed to hold the hill form a weathervane
    // loop — full throttle with locked steering slowly rotates the car
    // (coast holds heading fine; only thrust drives it), until the tail is
    // downhill and the driver is in the wall. Extra yaw-RATE damping
    // proportional to |rear lateral grade| x throttle kills the slow growth:
    // zero on flat (identical feel), never touches drift ANGLE (a held slide
    // has ~zero yaw rate), transitions only slightly calmer on banks.
    let bankGrade = 0;
    try {
      const n2 = surfN[2], n3 = surfN[3];
      if (n2 || n3) {
        const nx = ((n2 ? n2.x : 0) + (n3 ? n3.x : 0)) / 2;
        const nz = ((n2 ? n2.z : 0) + (n3 ? n3.z : 0)) / 2;
        const rl = Math.hypot(rgt.x, rgt.z) || 1;
        bankGrade = Math.abs(nx * rgt.x / rl + nz * rgt.z / rl);
      }
    } catch { bankGrade = 0; }
    if (bankGrade > 0.02 && thr > 0.05) {
      _body.addTorque(
        { x: 0, y: -av.y * 6000 * Math.min(0.3, bankGrade) * thr * (1-spinMix), z: 0 }, true);
    }
  }
  {
    // Attitude hold: stiff PD on body pitch (about the body-right axis) and
    // roll (about the body-forward axis) toward the TERRAIN plane, not world
    // level. The old level target fought banked ground (notably the Sideways
    // camber): springs pushed the body to lie on the slope while this spring
    // stood it upright, unloading the uphill wheels until the tail snapped
    // at the slightest steering — the track drove like an ice rink. Now the
    // hold keeps the body composed AND planted on whatever grade is under
    // it. Sign convention — pitch p = asin(F.up) is + nose-up, and +torque
    // about +X noses up, so the pitch torque is plain -KP*p-KD*w. Roll
    // r = asin(X.up) is + when the RIGHT side is up, and +torque about +F
    // (forward) pushes the right side back down, so the roll torque is
    // +KP*r-KD*w. Yaw is untouched: the drift balance, spin recovery and
    // steering feel are identical — only the body can no longer stand up,
    // flop over, or fight the banking.
    const target=bodyBasis(aligned(floor,yawFromBasis(bodyBasis(q))));
    const tk=1-Math.exp(-DT*14);
    car._terrP+=(Math.asin(clamp(target.fy,-1,1))-car._terrP)*tk;
    car._terrR+=(Math.asin(clamp(target.ry,-1,1))-car._terrR)*tk;
    const pitch0 = Math.asin(clamp(fwd.y, -1, 1)) - car._terrP;
    const roll0 = Math.asin(clamp(rgt.y, -1, 1)) - car._terrR;
    const wPitch = av.x * rgt.x + av.y * rgt.y + av.z * rgt.z;
    const wRoll = av.x * fwd.x + av.y * fwd.y + av.z * fwd.z;
    let tP = -(pitch0 * PHYS.R_ATT_P_KP + wPitch * PHYS.R_ATT_P_KD);
    let tR = roll0 * PHYS.R_ATT_R_KP - wRoll * PHYS.R_ATT_R_KD;
    tP = clamp(tP, -PHYS.R_ATT_MAX, PHYS.R_ATT_MAX);
    tR = clamp(tR, -PHYS.R_ATT_MAX, PHYS.R_ATT_MAX);
    // Airborne (spec rule 3): with no wheel on the ground there is no snap
    // and no tire force — gravity only. The hold stays parked too.
    const anyGrounded = grounded[0] || grounded[1] || grounded[2] || grounded[3];
    if ((tP !== 0 || tR !== 0) && anyGrounded) {
      // Yaw-free projection: torque about the tilted body axes carries a
      // world-Y component on banking (rgt.y/fwd.y != 0) that yaws the car
      // hands-off. Project both axes onto the horizontal plane (re-scaled
      // to preserve loop gain) so the hold corrects pitch/roll only.
      const rHx = rgt.x, rHz = rgt.z;
      const fHx = fwd.x, fHz = fwd.z;
      const rH2 = rHx * rHx + rHz * rHz;
      const fH2 = fHx * fHx + fHz * fHz;
      const rS = rH2 > 1e-4 ? tP / rH2 : 0;
      const fS = fH2 > 1e-4 ? tR / fH2 : 0;
      _body.addTorque({
        x: rHx * rS + fHx * fS,
        y: 0,
        z: rHz * rS + fHz * fS,
      }, true);
    }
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
    if (fLon < -0.5) drift = wrapDeg(drift + 180);
  } else {
    drift = (car.driftAngle || 0) * 0.9;
  }
  car.driftAngle = drift;
  car.angle = yawDeg - drift;
  // yaw rate from the true body rotation (finite difference, deg/step).
  let yr = wrapDeg(yawDeg - car._lastYaw);
  if (Math.abs(yr) > 30) yr = clamp(yr, -30, 30);
  car.yawRate = yr;
  car.yaw = yawDeg;
  car.angularVelocity = yr;

  // load transfer: REAL axle loads straight from the spring forces, plus
  // smoothed accel signals for the lean visuals.
  const fTot = springF[0] + springF[1] + springF[2] + springF[3];
  if (fTot > 1) {
    car.loadF = clamp((springF[0] + springF[1]) / fTot, 0.3, 0.7);
    car.loadR = clamp((springF[2] + springF[3]) / fTot, 0.3, 0.7);
  }
  const axG = (fLon - (car._lastFLon || 0)) / DT / 9.81; // longitudinal g
  car._lastFLon = fLon;
  const latG = (-av2.y * fLon) / 9.81; // yaw-rate x speed lateral g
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
    height:t2.y*_groundScale-(_wheelRadiusM-PHYS.R_WHEEL_RADIUS)*S,
    vy:lv2.y*_groundScale, scale:S, grounded:grounded.slice(), travel:car._curComp.map((v,i)=>
      grounded[i]?clamp(v-.11,-.13,.13):-.13)};
  // corner + slip debug (susp normalized from real spring compression)
  const keys = ['fl', 'fr', 'rl', 'rr'];
  for (let i = 0; i < 4; i++) {
    car.susp[keys[i]] = clamp((car._curComp[i] / PHYS.R_REST_LENGTH) * 0.5, -1, 1);
  }
  car.slipF = slipFDbg * R2D;
  car.slipR = slipRDbg * R2D;
  car.wheelSpin = rearU; // rear traction-circle use 0..1 (render: wheelspin)

  // gearbox / rpm sim (Godot, for HUD + engine audio evolution)
  const gearSpeeds = [0, 11, 19, 28, 37, 48];
  const absFwd = Math.abs(fLon);
  let ng = 1;
  for (let g = 1; g < 6; g++) if (absFwd >= gearSpeeds[g - 1] * 0.85) ng = g;
  car.gear = ng;
  const lowS = gearSpeeds[ng - 1] * 0.72, highS = gearSpeeds[ng];
  const gr = clamp((absFwd - lowS) / Math.max(highS - lowS, 1), 0.05, 1);
  const wob = throttle && gr > 0.94 ? -260 * (0.5 + 0.5 * Math.sin(Date.now() * 0.045)) : 0;
  const tgt = clamp(1500 + gr * 5800 + (throttle ? 650 : 0) + (driftDeg > 12 && throttle ? 1600 : 0) + wob, 1400, 7900);
  const slew = (tgt > car.rpm ? 11500 : 7200) * DT;
  car.rpm = moveToward(car.rpm, tgt, slew);

  car.spinAssist=spinMix;
  car.isDrifting = flatSpeed >= 7 && driftDeg >= 12.5 && rearN > 0;
  car.driftAngleDeg = driftDeg;

  car._lastX = car.xPos; car._lastY = car.yPos;
  car._lastXs = car.xSpeed; car._lastYs = car.ySpeed;
  car._lastYaw = yawDeg; car._lastYr = yr;
}

// ---------------- legacy v2 fallback (offline only) ----------------
// Verbatim heavy-RWD momentum model (Nov 2026). Used only when the Rapier
// WASM module cannot load; keeps the game drivable with the same contract.
function legacyStep(car, input, p) {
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
  const steerIn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const authority = (0.75 + 0.25 * clamp((p.turnFactor || 0.24) / 0.24, 0.2, 2.4)) * (1 + (p.steeringBoost || 0));
  const maxSteer = clamp(60 - 35 * grip01, 10, 60) * authority;
  const steerTgt = steerIn * maxSteer;
  const steerTc = (steerTgt !== 0 ? C.STEER_T_A : C.STEER_T_R) * 60;
  car.steer += (steerTgt - car.steer) * (1 - Math.exp(-1 / Math.max(1, steerTc)));
  car.isTurning = steerIn !== 0;
  const throttle = input.up && !input.eBrake;
  const engine = (p.accelerationFactor || 0.2) * 0.62;
  const taper = clamp(1 - Math.pow(clamp(vLon / top, -1, 1), 2) * 0.85, 0.18, 1);
  const launch = vLon < 0 ? 1 : clamp(0.65 + 0.35 * Math.min(1, Math.abs(vLon) / 1.5), 0.65, 1);
  let Fx = 0, FxR = 0;
  if (throttle && vLon < top) {
    const e = engine * taper * launch * (vLon < 0 ? 1.6 : 1);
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
  const loadF = clamp(0.5 - longShift, 0.3, 0.7);
  const loadR = clamp(0.5 + longShift, 0.3, 0.7);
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
  let kRear = C.K_REAR * weatherGrip * (1 - burn) * (1 - brakeLoose) * (1 - 0.35 * satR)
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
  const yawCap = C.YAW_TGT_MAX * clamp((p.turnFactor || 0.24) / 0.24, 0.7, 1.9);
  yawTgt = clamp(yawTgt, -yawCap, yawCap);
  const tau = (steerIn !== 0 ? 0.14 : 0.28) * 60;
  car.yawRate += (yawTgt - car.yawRate) * (1 - Math.exp(-1 / tau));
  car.yawRate *= (1 - C.YAW_DAMP);
  car.yawRate = clamp(car.yawRate, -C.YAW_MAX, C.YAW_MAX);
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
    drift = (car.driftAngle || 0) * 0.9;
  }
  if (steerIn === 0) {
    car.yawRate *= 0.99;
    drift *= throttle ? 0.99 : 0.985;
  } else if (!throttle) drift *= 0.995;
  car.driftAngle = drift;
  car.angle = car.yaw - drift;
  car.angularVelocity = car.yawRate;
  const kC = 1 - Math.exp(-(1 / 60) / C.SUSP_T_C);
  const kR = 1 - Math.exp(-(1 / 60) / C.SUSP_T_R);
  const pitchTgt = clamp(car.sAx * 0.4, -C.PITCH_MAX, C.PITCH_MAX);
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
    try {
      rapierStep(car, input, p);
      return;
    } catch (e) {
      console.warn('[physics] rapier step failed, legacy once', e);
      _rapierReady = false;
      _rapierFailed = true;
    }
  }
  car.pose=null;
  legacyStep(car, input, p);
}
