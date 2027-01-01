# Current driving model

The regular game and Map Maker both start Rapier before a run. Each tick is 1/60 s.
The driver commands the full rack at every speed. Tire forces alone rotate the
free chassis. Signed wheel speeds and two-axis tire slip determine how much
grip is available under braking, coasting and power. A sustained steering input
can spin the car. Scoring pauses during a possible 360 and resumes on a catch.
The steering rate slider affects the rack independently of the angle setting.
The outer wheel follows the measured track and wheelbase through Ackermann geometry.

Drive torque is limited by the axle rating and the available power in each gear.
The rating depends on static rear load and tire package. Revs follow the driven
tires with an idle floor that eases off as the clutch engages. Rear tire grip
changes both traction and lateral capacity. Cornering stiffness controls how
fast lateral force builds with slip angle. The tuning settings apply across cars.
Reset stock tune restores the stock driveline.

Recorded engine audio reads the vehicle's RPM, gear, pedal, engine load and
limiter state on each physics tick. All current builds use a simulation idle
of 1,100 RPM and a cutoff at 7,500 RPM. The limiter sample requires both a
powered cut and actual redline RPM. Throttle release, handbrake and respawn
clear it. The engine-audio-test script checks this through the mixer.

Use C to cycle views. Hold V in Chase or Hood to look behind the car.
The chase rig smooths heading and height independently, follows the road grade
and widens its field of view with speed. High Chase retains an elevated view.
The Trackside camera holds a fixed position and cuts as the vehicle passes.

Standard gamepads use the left stick, right trigger
for throttle, left trigger for braking or reverse, and the bottom face button
for the handbrake. Keyboard and touch input remain available.

Each wheel has a signed tread speed in m/s. Power, braking and road friction
accelerate the wheels. Longitudinal slip and lateral slip share one tire curve.
Contact forces act on the road plane at the tires. A wheel with no normal load
produces no traction. Springs, dampers, anti-roll bars and chassis inertia determine
attitude and weight transfer. No torque targets a yaw rate or catches a slide.
Geometry recovery remains enabled when the car leaves a generated mesh.

Run the scripts in game/scripts with Node 24. The launch test checks
dry launches and held turns. The tuning test exercises each control at both
endpoints and checks for a measurable change in motion. The benchmark writes the garage
values from 32 vehicle profiles at two scales with three power configurations.
The values describe the simulation. The road test checks a deliberately missed
catch. The benchmark also runs an early countersteer with a shorter handbrake tap
and compares it to releasing the wheel. The direct-drive test checks steering,
trigger mapping, tire locking, coasting on slopes and the packaged Ridge profile.

## Historical notes for earlier versions

# Sim baseline — SIDEWAYS-DRIFT.JS movement model (frozen)

Source of truth: `components/GameCanvas.tsx` → `updatePhysics()` in
Wastetoken/SIDEWAYS-DRIFT.JS, `types.ts` (`CarState`, `DEFAULT_PARAMS`),
`constants.ts` (`PHYSICS`). Our port was `src/physics.js` (verbatim, DO NOT TUNE).

## v2 heavy-RWD model (Nov 2026, owner-approved handling upgrade)

With the owner's explicit permission ("you have permission to edit the
physics, regardless of what the file says"), `src/physics.js` was rewritten
in place as a heavy rear-wheel-drive drift model. Same external contract —
`makeCar / stepCar(car, input, p)`, same 8 `DRIFT_DEFAULTS` keys, same
legacy outputs (`xPos/yPos/xSpeed/ySpeed/speed/angle/driftAngle/
angularVelocity/isTurning/isReversing`), render nose still `angle+driftAngle`
— so scoring, collisions, audio, UI and tuning sliders are untouched.
What changed is HOW those fields are produced: 2D velocity vector
(momentum), front/rear slip angles + clamped lateral tire forces (bicycle),
yaw moments over a heavy inertia, rate-limited speed-sensitive steering,
smoothed longitudinal/lateral load transfer driving grip + body lean
(`car.bodyPitch/bodyRoll`, corner `car.susp`), progressive rear breakaway
under throttle with kinetic-falloff sustain and lift-off recovery.
`game.js` adapts at the edges only: the standstill spin-assist writes
`car.yaw` (canonical in v2) and impact bleeds scale the velocity vector +
yaw rate, not just the speed scalar. `render3d.js`: chase eye AND look point
ride smoothed state (slower heading/position constants, velocity-scaled
lead, accel dolly, whisper roll + initiation sway); saved-angle follow mode
trails a smoothed car frame instead of bolting to the body; body lean reads
the sim suspension state.

## Per-frame update order (called once per rendered frame gated to ~60 Hz)

```
0. gate: rAF loop runs render() only when delta > 1000/60 since last render.
   NOT an accumulator: a 33 ms frame = ONE step (game slows below 60 fps),
   a 120 Hz display = one step every other vsync. Frame-count-based tuning.
1. throttle  = up && !eBrake (blocked in arcade countdown)
   if throttle && speed < maxSpeed:            speed += accelerationFactor
2. if down && speed > maxReverseSpeed:         speed -= decelerationFactor
3. steering, only if |speed| > 0.1:
   left:  isTurning = true
          dir = up ? 1 : (speed > 0 ? 1 : -1)
          angularVelocity -= turnFactor * (up ? 1 : (speed/maxSpeed)*2) * dir
   right: mirror with +=
   (note: `dir` reads physical `up` even when eBrake cancels throttle)
4. isReversing = speed < 0
5. angularVelocity *= 0.94                      (angular damping)
6. if !isReversing:
      driftAngle += driftFactor * angularVelocity * oversteer
7. driftAngle *= 0.94                          (drift damping)
8. angle += angularVelocity
9. drag = eBrake ? eBrakeDecay : 0.98
   lateralFriction = eBrake ? 0.15 : 1.0
   speed = speed*drag - (isReversing ? -1 : 1) * (|driftAngle|*speed/1000) * lateralFriction
10. turnDrag = (isTurning && !eBrake) ? 0.94 : 1.0
11. xSpeed = sin((angle - driftAngle)°) * speed * turnDrag
    ySpeed = cos((angle - driftAngle)°) * speed * turnDrag
12. xPos += xSpeed;  yPos -= ySpeed
13. bounds: tile map  -> wrap around. no-tile image mode -> clamp + speed *= 0.5
```

## Defaults (DEFAULT_PARAMS / DRIFT_DEFAULTS — identical values)

maxSpeed 10, maxReverseSpeed -4, accelerationFactor 0.2, decelerationFactor 0.1,
driftFactor 1.4, turnFactor 0.24, oversteer 1.0, eBrakeDecay 0.995,
angularDamping 0.94, driftDamping 0.94, car 25 x 50 px. Zoom is presentation.

## Inputs

up (W/Up = throttle), down (S/Down = brake/reverse), left/right (A/D/arrows),
eBrake (Space/Shift/E). Keyup on W/Up also triggers turbo sound (audio only).
Our port adds: R reset, P pause, touch clusters. Same 6-field input otherwise.

## Visual orientation (MUST PRESERVE — verified, do not "fix")

- Motion direction uses **`angle - driftAngle`** (step 11).
- Car sprite is drawn rotated by **`angle + driftAngle`** (render + tire-mark
  offsets use the same + sign).
- So the rendered nose sits **2 x driftAngle away from the velocity vector**.
  That is the look players learned: nose points into/through the slide while the
  car travels the shallower line. The 3D model MUST yaw to `angle + driftAngle`
  (converted), never to the velocity vector.
- Heading convention: 0 = up/north on screen, positive = clockwise
  (steer-right while moving forward increases angle; x grows via sin).

## Found inconsistencies (REPORTED, not changed)

1. **`isTurning` is never reset to false** (original + our port). After the first
   steered frame, `turnDrag` stays 0.94 forever (except under eBrake). This is
   shipped behavior and part of the feel — changing it needs approval + retune.
2. **Spin rule**: |driftAngle| > 100 && |speed| > 2 wipes combo (scoring layer).
3. **Timing**: original drops time under 60 fps (slows down); our port uses a
   fixed 1/60 accumulator with catch-up (up to 4 steps) so it holds speed on
   slow devices. Kept: fixed-step simulation, decoupled from render rate.
4. 2D sprite art faces up at rotation 0; the Hoonicorn GLB nose faces **+Z**
   (verified by top render: wing at -Z). 3D yaw = PI - headingRad (see render3d).

## Preservation contract for the 3D migration

- `stepCar`, defaults, input mapping: byte-identical. No vehicle-model changes.
- Fixed 1/60 sim step; renderer reads state, never writes physics fields.
- Camera (position/zoom/tilt), model scale, ground textures: presentation only.
- Maps: road mask drives the grass ×0.3 rule; walls are a separate
  barrier layer in game.js (chamfer distance-to-road field, wall stands
  WALL_OFF past the road edge, nose/tail probes). Enforced as a post-step
  positional clamp + ZERO-friction glance (wall-normal velocity killed,
  tangential slide kept) in the _loop — physics.js frozen. Beveled hull
  (~8% under visual) + seamless rail walls (per-probe plane fit through
  same-side posts, segment fallback when sparse, deepest-of-layers only).
  Head-on hits (>WIPE) wipe the combo like a spin; scrapes feed "SCRAPE";
  clean rear-bumper proximity (tap band, no contact) feeds "WALL TAP +150".

## Baseline

`scratch/baseline/run-baseline.js` (via page_eval) drives the pure sim through
a scripted input timeline and saves per-frame
`{x, y, speed, angle, driftAngle, angularVelocity}` to
`scratch/baseline/trace-v1.json`. Re-run after ANY sim-adjacent change and
diff: any delta = regression. 3D work must keep the diff empty.

## v2 regression note

The v2 rewrite intentionally changes sim behavior (that IS the task), so
trace-v1 deltas are expected and approved. The v2 headless checks live in
the Nov 2026 task notes: progressive accel curve, coast retention ~88%/s,
~3s full stops, smooth yaw build (no step jumps), progressive drift
initiation + countersteer recovery, lazy reverse, no NaN/energy blowups.

## Rapier 3D chassis (Nov 21, BUILD rapier-14) — replaces v2 internals

Owner order: real 3D rigid-body vehicle physics via Rapier, porting the
Godot RigidBody3D drift controller. `src/physics.js` was rewritten; the
external contract is unchanged (`makeCar`/`stepCar`/`DRIFT_DEFAULTS`, same
8 keys, same legacy outputs incl. `angle = yaw - drift`), so `src/game.js`,
scoring, audio, UI and tune sliders are untouched. What changed is HOW the
fields are produced:

- Rapier dynamic rigid body (rapier3d-compat 0.21.0 pinned): mass 1280 kg,
  Godot COM (0,0.24,0.05), Godot box inertias (2170/2243/573), Godot linear
  (0.08) + angular (0.85) damping, beveled hull (roundCuboid r=0.16, ~8%
  under visual) @y0.62 with friction 0.04 / restitution 0 (scrape, never
  bounce). World is meters at S = 8 world-units/m.
- 4 analytic raycast suspensions (Godot hardpoints, rest 0.42 / travel 0.44
  / wheel R 0.33, spring 28500, damper 3600, bump stop 65000, ARB 9800)
  applied at the ground contact patches, so forces lever real pitch/roll.
- Per-wheel nonlinear tire curves (tanh slip, F/R grip split 1.42/1.04,
  throttle burn, handbrake cut, high-angle falloff), RWD engine taper
  (16800 N), brake bias (11500 N), reverse gear, rolling drag, aero 0.38v^2.
- Speed-sensitive steering + caster self-align, handbrake yaw bite (3400),
  excess-drift stabilizer (>42 deg, 7200), yaw-rate damping (2600).
- Fixed 1/60 Rapier step inside the game's accumulator; the renderer's
  prevPose/stepDelta extrapolation carries it to 120 Hz+ displays.
- Offline (CDN unreachable): same-contract legacy v2 momentum model.
- Tune mapping kept: Turn -> front bite + steer authority, Drift/Oversteer
  -> rear looseness, e-brake decay -> HB drag blend, Accel -> engine scale
  with a hard overspeed cut at 1.15x top. Max speed moves ONLY the top end
  + cut now: taper/burn normalize against the stock 37.5 m/s reference, so
  punch is identical across the slider (rapier-22; before, sliding right
  also de-tapered the engine, which is why the old 5..25 range was only
  drivable pinned left). Slider range is 4..12 (30..90 m/s).

Bugs found by headless testing (do NOT reintroduce):
1. Rapier keeps SEPARATE force and torque accumulators — `resetForces`
   does NOT clear torques. Missing `resetTorques` accumulates angular
   impulses 1+2+...+n (measured 21 vs 6 rad/s on a 6-step probe) and the
   car porpoises into orbit. Always call both every step.
2. ARB sign: with compression-difference coupling the stable pattern is
   +up*f on the MORE-compressed side (potential +1/2 k (cL-cR)^2). The
   flipped pattern is negative roll stiffness (verified by derivation).
3. Damper velocity must track true compression through liftoff (keep prev =
   raw comp when airborne); resetting prev to 0 fires a (comp/DT)*damping
   spike on every touchdown and pumps the bounce.
4. Chassis roll = asin(body-X height), not -asin(rx) (the latter reads -90
   deg when level).

Calibration (headless, stock tune unless noted): coast settles to static
equilibrium (F 2995 / R 3283 N — matches the COM-offset balance to 6 N);
straight launch tracks x to 0.0 with yaw/drift 0, 0-33 m/s in ~5 s, top
~39.8 m/s; full-lock hold settles owner 22 deg @ 24 m/s (was 44 before the
slider-spread fix), stock ~40 deg, wild fast tight donuts; wiggles hold
~0 deg; manji S-turns peak ~48 deg without spinning; e-brake from straight
holds line, from a slide rotates hard then drives out straight; brake
3.07->0 in ~1.2 s then lazy reverse; standstill steering dither-free.
Slider sweeps: turn min calm (peak 27) / max aggressive (peak 67), oversteer
20 vs 43 deg, drift 19 vs 44 deg, e-brake 0.9 strong / 0.999 icy, no NaN,
no flight (y stays 0) in any test.

## Slow-speed snap fix (Nov 23, physics rapier-15 + game.js assist)

Owner report: at slow speed the car "turns on a dime", ruining driving.
Two stacked causes, both fixed:
1. `game.js` hold-to-spin assist fired up to |speed| < 2u (~15 m/s) at up
   to turnFactor*9 = ~3 deg/step (~183 deg/s) — phantom yaw ON TOP of real
   steering through every slow corner. Now a ~42 deg/s unstick that fades
   by ~4.5 m/s (rapier-21; was 54 deg/s to 6 m/s in rapier-17, 33 deg/s
   dead-stop-only in rapier-15).
2. `physics.js` rapier path snapped at crawl: full 39° lock + fast rack +
   full tire grip + power-burn rear cut pivoted the car instantly. Now lock
   (floor 0.45, full ~18 m/s), rack (2.7 + 3.8 to 20 m/s) and rear cut
   (20% floor) ramp through the 8-15 m/s breakaway zone so slides build
   progressively (lock full ~18; power-burn full ~12 since rapier-24, see
   below). Handbrake rear cut stays instant.
   Verified live: crawl+lock ~17 deg/0.4s, breakaway ~21 deg/0.4s.

## Power-oversteer sustain (Nov 23, physics rapier-24/25; rapier-26 by owner)

Owner report: full steering pin at full throttle wouldn't kick the tail out
past a mild slide — a held WoT pin peaked ~63-70 deg then washed out to
~25 deg. rapier-24/25 fixed it in the throttle branch (deeper base cut +
faster ramp); rapier-25 landed stock settle ~35. Owner then replaced the
block (rapier-26): rear friction-ellipse traction circle (R_LONG_RATIO 1.45,
R_LAT_FLOOR 0.35, loosen-scaled with a crawl bonus) instead of the on/off
cut; smoothed analog throttle (~0.14 s up / ~0.10 s down); rear stiffer than
front (kLat 4.6/7.0) for straight-line stability; continuous caster ramp +
front slip limiter (~30°) + excess stabilizer at 34° + smooth 10..22° yaw
damping ramp. Headless: stock WoT hold peaks ~53 / settles ~44 (rides the
0.35 floor — raise it toward ~0.42 if stock feels wide), tight tunes settle
~36 at ANY entry speed (circle ends entry-speed runaway), taps peak ~53 and
recover, wild/manji safe, crawl/lift/launch unchanged, 0.1 s-tap stability
probe decays to 0. E-brake path untouched.

## Terrain-following safety slab (Nov 23, physics rapier-18)

The fixed y=0 Rapier ground slab fought the visual mesh tracks, which have
real elevation (banked circuits climb along the start straight; spawn sits
below the slab top). The car drove into the side of its own physics floor and,
once the suspension rays lost contact, fell hundreds of meters (suspension
readouts 80-1300 = body far below ground, drive stuck at ~2u/step). The
slab now follows the sampled terrain height under the car (lerped, 0.5
below the surface) as a hull safety net; the springs carry the car. Spawn
seats it as well. Live: straight launch 0.7->3.98 u/step over 4s, fence
pins escape with reverse, no sinking.

## Owner drop-in: sliders re-centered, wheels turn/roll, dead code out (Nov 24, physics rapier-28)

Owner shipped full-file replacements for physics/render3d/main (headless-tested
in Node, never in browser): Rapier dead code gone from the rapier path (burn,
liftLoose, brakeLoose, rearSlipTot, vy, R_COM, R_HB_DRAG, R_VERSION; stale
comments rewritten; legacyStep keeps its own), all 8 TUNE_DEFS ranges
re-centered on stock (maxSpeed 3-7, accel 0.10-0.30, reverse -8..-2, drift
0.6-3.5, turn 0.08-0.6, loosen 0.5-2.9, braking 0.04-0.34, e-brake 0.95-0.999),
looseness anchored so stock = 1.0 (Lx uses pow(1/loosen,0.7); stock rear Lx
1.45 vs old 2.61 — behavior change, owner-tested), e-brake default 0.975 with a
reshaped drag curve (same stock strength, mid-slider), new car.wheelSpin
output (rear traction-circle saturation 0..1, 0 under handbrake), and a wheel
rig (front meshes + combined rear mesh re-parented under hub pivots; fronts
steer from sim angle, all roll with ground speed, rears spin up with
wheelSpin and lock under handbrake).

Merge: the drop-ins predated rapier-27 (brake-hold latch) and the Nov-24b
audio wiring, so both were re-applied on top — physics went to rapier-28,
main.js kept its wiring with the owner's ranges. Old saves clamp into the new
ranges. Offline fallback still reads the e-brake on the old scale.

rapier-29 (same day): steering slip measured against the tail while
reversing (fwdSpeed < -0.5, same gate as the drift readback). Nose-referenced,
backing up reads ~±180°, which saturated the caster at full lock, flipped it
across the ±π branch cut, and parked the front slip-limiter window near ±150°
— front wheels snapped side-to-side reversing with lock. Straight reverse was
always fine (limiter/caster speed gates); only faster reverse+turn flapped.
rapier-30 (same day): low-speed lock ramp keyed on ROLLING speed |fwdSpeed|,
not total flatSpeed. Lateral slide velocity was opening the ramp mid-maneuver
— reverse+lock swung -18° to -36° with no input change as the car rotated,
positive feedback that whipped the car and visibly flopped the front wheels.
Now steer tracks rolling speed only (-24..-27 at ~-3.5, easing to the -18
crawl floor), yaw rate stays ~0-1°/step instead of spinning; forward turn-in
(progressive slide to ~-27), limiter countersteer in spins, and release
recovery to ~0 all confirmed intact live.

Wobble fix, round 1 (same day, SUPERSEDED — kept for the lesson): rolled
about each wheel's bbox-narrow-axis axle and zeroed an apparent ~30° static
front yaw. Wrong on both counts — see round 2. Backup at
scratch/backup-nov24f-render3d-axlefix.js. Debug view3d.debug.wheelRig() added
(per-wheel mesh/tris/axle/radius + rearSplit).
Wobble fix, round 2 (owner's render3d-2.js drop-in, verified live): the true
cause is vertex-baked camber the bbox heuristic cannot see — PCA of each
wheel's own vertices gives ~8° mirrored camber all round plus ~3° rear toe,
no static yaw anywhere. Each wheel now runs steer (vertical through the
PCA hub) -> axle frame (local X = cambered axle) -> roll; the one-piece rear
mesh splits at x=0 into two halves (19,662 tris each, single material so
dropping groups is safe) with one shared material, no fallback. modelFlip is
back but evaluates to 1 for the Levin (harmless). Live: axles audit
FL [0.990,0.138,0.026] / FR mirrored / rears with toe, BUILD unchanged,
no errors; straight at 0, yaw under lock, seated at speed, menu restored.

## Chevelle replaces the Levin (Nov 24, render3d)

Owner-supplied Chevrolet Chevelle Chibi (4 separate on-axis wheels, no camber
issues). Integrated as the drive car: CARS[0] = chevelle (levin entry + full builder kept for one-line revert), yaw = PI (nose -Z: low hood profile +
big-rear drag stance, verified visually nose-first), position-based wheel
find (names carry no FL/FR semantics; front = smaller model-z). Levin garage
mods don't fit — mountLevinMods no-ops (no matching nodes), shop untouched.
Fallback lamps seat on the bumper (generic raycasts; modeled lamps are
geometry, not mats). 44MB PNGs -> 6.8MB WebP repack (EXT_texture_webp,
q80 color / q92 normals), verified pixel-identical. PCA audit live:
all 4 axles ~[1,0,0] (<=0.4 deg), hubs at arches, straight/steer/roll/nose
verified. Garage parked car stays Levin (separate model) — SUPERSEDED Nov 24
by the owner's Stylized-Chevelle-Garage: shell + parked Chevelle + staged
mod kit + shop displays in one file (garage.js uses it as-is, no removal /
refit; shop ids/nodes unchanged so saves carry over; equipped state flips
the staged .001 kit visibility; no staged exhaust in the file so that item
tracks ownership with no visual — owner can add an Exhaust001 to enable it).
