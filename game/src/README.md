# SIDEWAYS — 5-track 3D drift game

Vanilla JS port of SIDEWAYS-DRIFT.JS (React) for Perchance. No build step.
Five 3D tracks: Sideways, Backwoods, Raceway, Short Circuit, Mt. Drift.
Three owner-supplied drive cars (identical handling — tune lives in the
settings, so no per-car performance): Chevelle SS, Fard Mustang, BMV E30.
Pick one in the car room, then a map in the track room. The SHOWROOM is the
main menu — the owner's staged scene `src/models/showroom.glb`
(Track-Select-fixed: chibi car room + track-select room with the baked
TrackSelect clip, see `src/showroom.js`): walk the car room at the in-scene
character's eye height, click a car (or aim + E) to turn and take two
head-bobbed walk steps, blink-cut to the track room, where the dragon pulls
the lever and one map board per ◀ ▶ press slides center (arrow keys, dpad,
on-screen buttons — never auto-loops; pull plays slow so it leads, slide
whips, idle fast-forwards). A glowing preview monitor shows the selected
track's screenshot; the station camera uses a clean post chain (bloom, subtle
vignette, rack-focus DoF; no animated film grain). E / RACE! drives, Esc / ‹ CARS walks back. Every bolt-on
ships equipped on all 3 cars, so there is no shop (mod mounts in
`src/levin.js`). Volumetrics in `src/godrays.js`: screen-space sun/moon
shafts (camera + light depth prepasses, raymarched, before bloom) — roof
slots in the car room, tree/banner occlusion on the maps, moon air at
night; High tier only, on the maps and in the menu (matches qualityCaps:
Med disables godrays).

The drive sky is a per-track Polyhaven 360° panorama (CC0, equirect JPGs in src/sky/: Sideways=Kloofendal rocky ridge, Backwoods=Misty Pines foggy forest, Raceway=Green Point Park city/mountain, Short=Umhlanga beach sunrise) on the r=3500 camera-centered dome (fits inside the mesh-track far=6000). Each photo's recorded sun is rotated onto the fixed rig sun SUN_DIR (texture offset = sunU - 0.4477, measured per file), so the source glare sprites (tight glow + one thin streak, cool-retinted at night) and god rays sit on the visible sun. Fog + ground-skirt tint follow each panorama's horizon haze; night dims the dome to a moonlit blue (material color, rebaked into the PMREM env). No backdrop wall — the dome owns the horizon. Depth prepass excludes non-occluders (sprites, depthWrite:false, sky) — including the glare sprites, which are plain additive billboards (never three's Lensflare: its 16x16 occlusion readback stamps a black block on the sun under MSAA). Menu pricing: PR caps mirror drive tiers, shadow maps frozen except while boards/cars move, mesh warming only after 8s idle (main.js). Harness note: readRenderTargetPixels readback is unreliable here — verify depth in-shader (depth-viz), never via pixel reads.

## Files
- `index.html` — showroom main menu (car-room HUD + track-room HUD:
-   track name, prev/next, RACE!, back) + game screens + HUD + touch
-   controls. Modes/missions/legends live in the EVENT panel.
- `src/main.js` — boot (straight into the showroom), car/track-room logic,
-   track overlay, leaderboard, keyboard + slide-touch input
- `src/game.js` — canvas engine: camera, particles, clips, popups, minimap, arcade/freeroam
- `src/physics.js` — Rapier 3D rigid-body drift model (Godot port, BUILD rapier-39):
-   beveled dynamic chassis (roundCuboid hull ~8% under visual, 1280 kg,
-   Godot COM/inertia/damping), analytic raycast suspension + per-wheel tire
-   forces in the surface TANGENT plane (author-heightfield normals), friction
-   budget scaled by surface pitch (N, not m*g), contact velocity projected so
-   downhill flow never fakes slip; springs/ARBs stay WORLD-VERTICAL (a
-   normal-aligned push reintroduced the ~0.7 deg/s hands-off yaw), stiff
-   pitch/roll attitude hold (yaw-free, terrain-targeted — hands-off yaw is
-   zero), longitudinal at axle height = anti-squat, RWD/brake/
-   handbrake/aero/yaw-stabilizer, fixed 1/60 step. Banked-grade fixes
-   (Sideways velodrome): TRUE ground scale per track (mesh fit 8.421 wu/m,
-   not the car-tuning 8 — heights/slopes now real meters), rear
-   traction-circle bank assist + hill-hold top-up (rear keeps its gravity
-   share under power instead of handing hill duty to the front and
-   weathervaning ~30 deg down the straight), bank-proportional yaw-rate
-   damping (throttle-gated, flat-identical). Same makeCar/stepCar/
-   DRIFT_DEFAULTS contract as the old 2D model, so game/scoring/audio/UI are
-   untouched. Offline fallback: legacy v2 momentum model in the same file.
- `src/scoring.js` — Formula-Drift-style judged scoring (angle/speed/clip/streak/line)
- `src/tracks.js` — 5 tracks (owner/user 3D: baked art + mask + live GLB mesh)
- `src/zones-sideways.js` — Sideways's single owner-authored CLIP band (w=11), converted from the
  Track-2 GLB ZONE_Clipping polyline (regenerate from GLB extras, do not hand-edit).
- `src/zones-bw.js` — Backwoods' 5 centerline corner bands (w=100 capsule),
  auto-generated from the baked mask skeleton (Zhang-Suen -> branches ->
  curvature windows). Regenerate via worker script (see CURRENT_TASK).
- `src/render3d.js` — 3D presentation (three.js): reads sim state, never writes it.
  ONE smoothed chase rig (the only camera — all angles/modes were deleted):
  yaw from a blend of the Rapier body's rotation() forward and its linvel()
  direction (2–10 m/s fade, 0.75 cap), shortest-path yaw damping (6.5), eye
  6.5m behind / 2.4m up on position damping (15), speed-scaled look-ahead +
  slide offset so drifts frame the road ahead, drift-kicked 60-82 FOV, wall
  pull-in (Rapier castRay + visible fence rails via game.camBlocked; invisible
  mask/red walls never move the camera; 4 m floor + lift when pulled).
  Click-drag on the drive canvas orbits the eye around the car (±150° yaw,
  height) ON TOP of the live rig; release eases back to chase (~0.3s), and
  teleports clear any stale orbit. Orbit feel is FPS-style (drag-right pans the view right, drag-down tips it down — same directions as the menu mouse-look; verified live on Backwoods: 200px right = +1.5 rad yaw, 150px up = pitch to the -0.55 clamp, release snaps back to exactly 0). Touch drags are ignored (touch drives).
  Runs on the interpolated visual pose.
  Ride height = blurred road/terrain fields + temporal smoothing.
   Graphics (presentation only): ACES tone mapping, PMREM sky environment,
   shadow-casting sun on a car-following frustum, clearcoat car paint (all
   authored maps/side/alpha preserved) + brake/headlight emissives (emissive-
   name + emissive evidence only, so body panels never glow), no-SSAO post
   chain (bloom/grade on Med/High, 4x MSAA on the composer render targets +
   SMAA before the OutputPass on High desktop, direct render on Low) with
   wind-swaying instanced pines, puff smoke (tan on dirt), spark bursts on
   wall contact, and a procedural FBM cloud dome on every map (Med/High):
   analytic fronts shared verbatim between the dome shader and the CPU cover
   model, so the same phase that piles cloud over the sun/moon dims the
   rig/discs/flare and swells the god rays at the cloud margins. Track
   foliage emissive lift (canopy-black lift so pines keep shape under a dim
   moon). Night stadium rig:
   tracks with no authored masts get 8 procedural floodlight towers ringing
   the outside of the longest wall loop: dark steel mast + crossarm + twin
   LED-matrix panels drawn from the reference close-up (8x5 lens grid,
   lit/dark day-night swap), one narrow soft volumetric shaft per head
   (length + fresnel rim fade, alpha 1), real spotlights on a quality-budgeted subset
   aimed at the nearest lit asphalt, and every lamp halo on every track shares
   one tight photographic starburst texture (small hot core + short dim
   diffraction spikes, almost no wide skirt — the old wide texture blew every
   head into a white blob under bloom; lens-sized sprites + HDR-1.3 bulbs +
   0.6-scaled lens emissive, all of it tunable live in the LIGHTS
   panel (floods on/off, spot intensity, beam, halo glow and lens brightness —
   works on every map, persisted in settings.light; fresh defaults Dec 2026:
   moon 1.0 / amb 0.45 / fog 0.00026 / stad 1200 / beam 0.16 / glow 0.3 /
   lamp 3 — hit Reset lighting to pick them up over old saved values).
   Glow texture fades to exactly 0 at the sprite border (a ~3% residual
   used to draw a hard quad edge against dark sky when the camera turned)
   and the beam shader softens the cone tip (degenerate apex normals drew
   a bright seam at the lamp).
   Owner-rig trees (Yorkshire/Winter/ASH/BROAD/LIME billboards) are converted
   from alpha-blend to alphaTest cutout on install — blended whole-quad
   sorting is what flashed squares around the lamps when the camera moved. (Night lamp rebuild Dec 2026: Raceway's
   own 11 masts carry the night — every pole-top fixture found by top-band
   vertex clustering gets bulb + halo + shaft + real spot, no procedural
   towers there; Sideways lights the owner's own poles in place.
   The full file ships as-is: towers, traffic lights, 14 live leaderboard boards, rocks,
   tarp — everything renders as authored. Every lens in the 13 Light.* heads lights up
   as their own light sources (emissive lens + halo, 47 total), one real spot + shaft per pole, zero new geometry. The boards are live
   canvas textures fed from the local legends, and the traffic lamps follow
   race state (RED countdown / GREEN racing). It installs as a VISUAL-ONLY
   sibling of trackGroup (gameplay data is extracted from the current build
   first — visibility changes pixels only), so collision/rails/heightfields
   are untouched). Procedural masts only where a track has no authored
   hardware (Mt.Drift excepted — it hangs its night on the owner's labelled lamps), with bases validated off the road. Sun/moon
   are big billboards on the rig sun dir, glare ghosts deleted. Procedural
   heads are double-sided (rear twin panels + halo) so towers read lit from
   outside the bowl too — single-sided heads looked dead from behind.)
   (pixel-ratio caps — High desktop gets a 6MP megapixel budget so the 1.5
   tier cap survives 1080p, rest 3.2MP — shadows, stadium spots with
   invisible lights excluded from the shader, foliage detail steps) via
   `setQuality`. AUTO is the
   default on fresh installs: `src/hardware.js` classifies the visitor with
   pmndrs/detect-gpu (GPU benchmark tables VENDORED at `src/benchmarks/` —
   no unpkg dependency; tier 0-3 + measured fps, cached in localStorage,
   8s timeout, local renderer-string fallback) fused with cores/RAM/render
   megapixels/network-saveData/reduced-motion into low/med/high
   (`resolveQuality`, reasons on `window.__hw`). A rolling-FPS governor owns
   runtime steps (down fast <26fps, up slowly >55fps in auto only, never above
   the detected ceiling). Manual Low/Med/High pins still exist and only step
   down. Existing installs keep their saved pin (update never moves it).
- `src/sim-doc.md` — movement equations, heading conventions, baseline +
  preservation contract for the 3D migration (read before touching sim/render)
 - `src/store.js` — localStorage: settings, leaderboard
 - Multiplayer (server-plugin): authoritative paddock server in index.html
   (`<script type="text/x-server-plugin">`, binary versioned state: users,
   per-track boards, chat ring). Unique usernames (uuid-bound), live roster
   with per-track champ trophies, chat with track tags + travel-to-player,
   5Hz ghost relay. State VER=2 (NTRACK=5: track-4 scores at
    20240..21200, chat ring moved to 21200, STATE_END 34000; v1->v2 keeps
    users + tracks 0-3 scores, resets chat). Client `src/net.js` (reconnect, presence heartbeat,
   boards/champs cache); live rivals render in render3d as the rival's real
   car model (per car id + track scale; box + name-tag fallback only until
   the model loads) and game.js 2D. UI: chat FAB/panel, LOCAL/WORLD tabs, server-enforced names on save.
   Emulator state is temporary — saving publishes production multiplayer.
- `src/showroom.js` — two-room main menu in the one staged scene
  `src/models/showroom.glb` (Track-Select-Textured-v1.glb, 28.7MB: 24 hero
  textures kept at 1024, the other 1024s halved to 512 + webp q80 — geometry
  and the 486-track TrackSelect clip are byte-identical to the source).
  Static-scene matrix freeze: nodes the clip doesn't target get
  matrixAutoUpdate=false after load (world matrices still follow animated
  parents). Car room: walkable
  first-person (WASD/arrows, Shift sprint, mouse-look on hover, wheel glide, touch
  halves, mesh collision + floor ride), OS cursor hidden over the canvas (the
  crosshair is the cursor — mouse clicks act on the aimed car, touch taps
  still pick by position; track room restores the OS cursor), eye at the in-scene character's
  height (4.0 — the chibi cars' roofs sit 4.6-5.7), sun through the
  slotted roof with real shadows. Choose a car -> indoor cinematic
  flight (collision-safe glide + fixed spline down the scanned-clear
  z=-10 lane, never leaves the building) to the track room: fixed camera
  behind the dragon, amber footlight raking the map boards so their 3D
  relief throws shadows. ◀ ▶ (keys/dpad/buttons) fires ONE baked
  TrackSelect transition per press (re-anchored dwell clock + 6s
  stuck-step insurance, wraps both ways); E / RACE! drives, Esc flies
  back. 5th dwell (Mt.Drift) is appended at RUNTIME by extendTrackClip:
  the baked 10.333s clip is re-timed in memory to 15.275s (D->E slide +
  E idle at 12.9583 + lever-pull replay + E->A rewind landing exactly on
  A; convoy/lever/piston/dragon key surgery, see the function comment;
  bails back to 4 stations on a foreign clip) and the 5th board is a live
  10.5u Mt.Drift mini diorama riding the Backwoods node one step past it
  (rest x≈-38.61; poster-frame attitude, IBL pinned to 0.5). Renders only in menus. The Perchance gallery listing thumbnail ($meta image) is an animated webp made from the owner's 3-car drift clip: src/media/gallery-thumb.webp (8.05s loop: 2.2-10.2s, 38 frames @12fps + 49 @10fps, 640x360 landscape center-crop, ~893KB, uploaded to user.uploads.dev). Recipe: capture frames in-page (fetch mp4 -> blob URL video, seek + draw cover-fit to 640x360 canvas, toDataURL webp), then mux VP8X(flags 0x02)+ANIM+ANMF per the WebP container spec — each ANMF carries the frame as a FULL 'VP8 ' subchunk (FourCC+size header included, not raw payload) or Chrome decodes frame 0 but never advances.
- `src/levin.js` — Levin mod catalog (6 bolt-ons, all equipped; Car-space staged
  mounts replayed verbatim — spoiler untouched, tow X-centered) + mount
  helpers shared by the drive model and ghosts in render3d.js.
- `src/audio.js` — game audio glue: owns one `CarAudio` stack for the selected
-   car, folds sim numbers (speed/drift/throttle/topSpeed/real rpm) into
-   carState, and keeps the short synth UI stingers for score events.
-   Mute-safe. Each car carries its own granular engine sample set
-   (Cheby = 458 V8, Fard = BAC Mono screamer, BMV = Procar I6).
- `src/audio/engineSim.js` — their Engine + Drivetrain ported verbatim
-   (integrate/solvePos/solveVel/update, torque/braking/idle/limiter,
-   6-speed box, timed shifts, downshift rev-match flag) with two fixes:
-   rpm is 60*omega/(2*PI) (theirs reads ~9.9x high), and the drivetrain
-   position constraint uses the engine's stiff per-gear compliance (their
-   soft 0.01 let the engine-side projection shred crank velocity: 2 s of
-   full throttle made 375 rpm; now ~3800).
- `src/audio/` — modular Web Audio voices (no libraries): `audioBus.js`
-   (shared context/master/cabin low-pass), `engineVoice.js` (granular:
-   looped on/off-throttle x low/high-rpm recordings pitched by the sim's
-   real rpm, equal-power rpm/load crossfades + limiter rattle),
-   `squealVoice.js` (skid.mp3 looped as twin detuned sources for
-   beating partials, slip-driven bandpass + tight rate band + shimmer LFOs,
-   slip-gated), `turboVoice.js`
-   (one-shot blow-off alternating both BOV clips, cooldown, no cutting),
-   `carAudio.js` (composes all five + lift-off BOV/backfire triggers,
-   auto-shift logic, brake drag, reverse handling),
-   `backfireVoice.js` (exhaust popcorn on the firing grid, not a timer:
-   lift-only latch (lifts from above 55% revs only), chance per firing
-   event, cluster-gated bursts, single panner — no particles, no flash
-   quads, no camera shake),
-   `reverseVoice.js` (silent compatibility module for older builds). Clips
-   in `src/audio/clips/` (3 per-car engine sets: eng458/engbac/engpro
-   on/off x low/high + limiters, skid, 2 BOVs).
- `src/car.png` — 2D fallback car sprite (only drawn if WebGL fails)
- `src/menu-bg.png` — AE86 menu backdrop (owner asset, shipped local)
- `src/models/` — GLBs: drift/backwoods/race/short track meshes, drive
  cars (`cheby.glb`, `fard.glb`, `bmv.glb` — owner 5-part builds: 1 body +
  4 wheels, nose +Z; generic rig in render3d.js groups multi-mesh corners by
  FLW/FRW/RLW/RRW name and grounds on the wheel contact patches).
  Taillights
  are per-car, not a shared cluster, and never authored boxes (a box version
  rendered floating off the body): Cheby wears a red clone of its glass tail
  panel, BMV its author's own lit lens polygons (e30_LAMPS_ON emissiveMap
  rear band, extracted into a dedicated brake mesh, retried until textures
  decode); Fard wears red clones of its 5 flat tail-face trim films
  (last-resort trim rule — real geometry, same mesh, never boxes).
  Per-track `carScale` in tracks.js (Sideways 0.8 for its narrow comp-oval
  lanes; Mt.Drift 0.5 — the 796m mountain GLB is squashed into the 3200u
  world rect so the car shrinks to match the bays/roads; visual model +
  collision probes + 2D sprite shrink together there, speeds/tune/chassis
  untouched, chase cam pulls in proportionally below 0.8), baked top-down art + road masks. Race/short track credits:
  sketchfang (Sketchfab). Billboard vegetation with fully-opaque textures
  (BB_1, Tree_Large_3) and the solid FenceGrill mesh are hidden in live 3D
  (bakes keep them); race/short get seeded instanced-pine replacement forests
  (`plantPines` in render3d.js).
- Drive cars: Cheby (red, white stripes), Fard (black notchback, exposed
  engine, big wing), BMV (orange widebody, gold rims) — all owner-supplied GLBs (author unlisted — add
  credit if known). Car credit: red Chevelle SS garage combo (car + staged
  mod kit + 6 shop part displays + garage interior) is also owner-supplied.
  Picker photos: `src/car-{cheby,fard,bmv}.jpg` (cropped thirds of the
  front-3/4 lineup render). The same 3 cars stand parked OUTSIDE the garage
  on the east apron (x=14.2 row, fronts toward the shop, name tags overhead
  with the current selection marked): walk to one, aim, E — it becomes the
  drive car and the track overlay opens. The file's two staged cars
  (SketchfabRoot red Chevelle + SketchfabRoot.001 2nd car) are removed at
  load — they boxed the player in (owner call Nov 28). The Outside-Ground
  plane is lumpy, so the lineup parks on a flat asphalt slab (built at
  load, driveway from the roller door to past the cars) with blob shadows;
  outside walking is fenced to that driveway corridor.

## Controls (owner's layout, do not rearrange)
Touch: steering L/R bottom-left; brake + stacked E-over-gas bottom-right;
slide-between-buttons multitouch. Keyboard: WASD/arrows, Space E-brake, R reset, P pause.

## Scoring (all in scoring.js)
Formula-Drift-style judged scoring (angle/speed/clip/streak/line). Excitement
is presentation-only (main.js HUD + audio stingers + speed-mapped chase FOV): SCORE shows
the live total, tiny green 1,000 pops tick under SCORE + above the car,
center-screen splashes for milestones/banks/spins/wall hits,
combo riser tone, and drift-scaled chase-camera tremble in render3d. No big
drift panel, no telemetry, no on-screen zoom (zoom lives in pause settings).
Rear-tire clip model: while sliding (drift >15°, speed >3), if EITHER rear
tire touches a clip line the score rate DOUBLES (×2). First touch of a new
line in the same combo pays +200 and grows the streak. base = |drift| ×
speed × 0.1/frame × angleFactor (sweet 22–40°) × speedFactor × momentum
× clipMult (×2 on a line) × line (×0.3 grass). Bank after ~1s straight;
spin (>100° @ speed) wipes combo; flicking the car the other way mid-drift
(transition) pays +200.

## Barriers (wall collision — game.js, physics.js untouched by the response)
Road mask (or sprite alpha) builds a 256² distance-to-road field at track
load. Nose/tail/center probes clamp the car positionally every step; walls
are ZERO restitution — exact depenetration (no pop) and the wall-normal
velocity killed, the tangential slide kept whole (0.999/step scrape,
0.99 head-on), so a shallow grind keeps momentum and only a head-on hit
stops the car, never rebounding. Only hard head-on hits touch rotation. Hard
head-on hits wipe the combo like a spin ("WALL HIT!" feed); brushes feed
"SCRAPE" with no speed cut beyond the glance. Starts on grass snap to road.
Body radii are ~8% under the visual model (hull + probes), so close wall
taps fit without phantom contact. Visible GLB fences/rails/walls own the
wall where they exist: render3d collects their world XZ into a point cloud
(triangle-EDGE sampling at ~8u so long walls stay continuous, ancestor node
names included so generically-named Object_* meshes still classify,
decimated to a 12u grid, cap 4000) after each mesh install; game.setFences()
spatial-hashes it (100u cells) and resolveWalls collides each probe with a
plane fit through the same-side rail posts (flat rail = scrape, segment
fallback when sparse, post circle at rail ends), deepest-of-layers only,
same glance/combo rules. Sideways rails pass a ground-clearance gate
(RAIL_MIN_CLEAR=2u vs the author heightfield): flat painted tire/rubber
decals at grade (caucho* sheets) once projected 1600+ rail points onto open
track — invisible walls; only faces rising 2u+ become rails now. Near a modeled rail the mask-apron clamp defers to
the rail (40u look-up) so the car can slide out to the real fence line; away
from rails the mask wall stands as before. Missing mesh = apron wall only.
Clean rear-bumper proximity (no contact) inside a 14u rail-side band while
drifting scores "WALL TAP +150" — a separate trigger volume, never a crash.
Owner red fence lines (Sideways, `src/walls-sideways.js`): loop 0 is the
owner's ZONE_Drivable_Terrain outer ring transcribed verbatim (model XZ ->
world via the Sideways geo fit), single hole = the owner's pocket — car
clamped INSIDE (evenodd raster → distance-outside, `game.redWall`, bumper
stops at the drawn line). Forecourt/pit boxes/pit building/bench stay
fence-bound (owner ZONE_Collision lines in FENCES_SW + modeled mesh rails).
The road mask (`src/models/sideways-mask.png`) is baked from the SAME
corridor (white = inside), so the mask-apron wall (`game.collide`) and the
red corridor agree everywhere — a stale mask once walled off the whole west
paddock no matter what the loops said; if the owner extends the pavement,
re-transcribe the polygon AND rebake the mask (recipe in the walls header). The car is clamped
INSIDE the corridor with only its body radius as margin, so the bumper
stops AT the drawn line; parking lot, infield and all outer areas are hard
no-go. A touching rail owns the probe (mask/red skipped there, no
double-push pop); other tracks unaffected (no loops → null field). 2D fallback draws the loops as thin red outlines.
Menu preloads never supersede a drive's mesh install, the shared 3D creation
promise is awaited (no 2D-fallback-then-ownerless-view race), and drive re-reads
fence points after track readiness before starting.

## Modes + ghost (main.js, game.js, store.js)
Three driving modes on the track-select seg (all touch-tappable; chat FAB
parks top-right on mobile so it never covers the seg or LEGENDS tabs):
FREEROAM (untimed practice, pause-menu 💾 Save score writes the live total
to Local + World boards without leaving the run), ARCADE 60S (timed,
leaderboard-eligible), GHOST 👻 (60s timed like arcade + personal-best
replay ghost for that track). Timed runs record car pose at ~20Hz (every 3rd
step, start pose first); a new best replaces `sd_ghost_<track>` ({score, car,
rate, samples≤2400}). Playback lerps between samples every physics step
(shortest-arc angle) so the ghost glides at 60fps; legacy 10Hz ghosts carry
no rate and play correctly. Playback is visual only (no collision); live
multiplayer rivals stay solid. First ghost run shows "NO GHOST YET — SET IT
👻" and records the mark.
