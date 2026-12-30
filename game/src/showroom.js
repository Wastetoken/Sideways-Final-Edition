/* showroom-garage-v3 */
/* showroom-garage-v4 */
/* warehouse-v5 track-only */
import { assembleSidewaysCar, loadModularChoices, modularAssetURL, modularSelectionKey } from './modularCars.js';
import { showroomAnchor, makeShowroomMount } from './showroomFit.js';
// Car-select showroom — the MAIN MENU. Scene: src/models/showroom.glb
// (Track-Select-fixed.glb) — the owner's staged car room (east, x~90..130)
// PLUS the track-select room (west) with the TrackSelect clip: the dragon
// character pulls the lever and the track-map boards cycle past him.
//
// Two modes, same canvas:
//   cars   — walkable first-person (WASD/arrows, Shift sprint, mouse-look on
//            hover, wheel glide, touch halves). Eye sits at the in-scene character's
//            eye height (~4.0 — the staged cars are chibi monsters, a 1.6 eye
//            felt like a midget). Crosshair aims (cursor hidden over the canvas)
//            — click / E takes the aimed car to the tracks.
//   tracks — fixed cinematic camera behind the character: lever + map boards,
//            clean post (bloom + color grade, DoF rack-focus on the
//            centered map) plus a lit preview monitor showing the selected
//            track's screenshot. ◀ ▶ fires ONE baked transition per press —
//            never auto-loops. E / RACE races, Esc / BACK walks back.
//   Room changes are a first-person turn + two-step walk wobble with head
//   bob (standard FPS recipe: double-bounce Y on the stride, counter-sway X,
//   tiny roll), hidden by a blink-dip cut — no fly-through, no clipping.
//   Track steps are re-timed so the pull LEADS: idle gaps play fast-forward,
//   the lever window plays slow (weight), the board slide whips through.
// Lighting is a motivated cinematic rig, not flat AI slop: warm key vs cool
// fill/rim (color-temperature contrast), practicals (lever lamp, monitor
// glow), slot-light shafts in the car room, exponential fog for depth.
//
// Same menu API the wiring expects: setMods (no-op), getAim,
// setSelectedCar, setQuality, setVisible, dispose + mode/fly/step/track calls.
import * as THREE from 'https://esm.sh/three@0.187.0';
import { GLTFLoader } from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'https://esm.sh/three@0.187.0/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/OutputPass.js';
import { GodraysShader, makeGodraysTargets, renderGodraysDepth, updateGodraysUniforms } from './godrays.js';
import { qualityCaps, fitPixelRatioCap } from './hardware.js';
import {releaseMenuGPU, menuPixelRatio} from './menuGpu.js';

const SHOWROOM_URL = 'src/models/showroom.glb';
const CARS = [
  { id: 'cheby', group: 'Cheby', name: 'CHEBY' },
  { id: 'fard', group: 'Fard', name: 'FARD' },
  { id: 'bmv', group: 'BMV', name: 'BMV' },
];
// in-scene character stands 4.3 tall -> eye ~4.0 (a 1.6 eye felt midget-small
// next to the chibi cars, whose roofs sit at 4.6-5.7)
const EYE = 4.0;
const WALK = 4.5;
const SPRINT = 1.9;
const SPAWN = { x: 88, z: 4, yaw: 5.24, pitch: -0.02 };
const FENCE = { x0: 88, x1: 130, z0: -50, z1: 18 }; // car room only
// track-select station: tight over-the-shoulder of the character — him, the
// lever, and the current map board filling the frame
const STATION_POS = new THREE.Vector3(3.6, 5.2, -10.5);
const STATION_LOOK = new THREE.Vector3(0.2, 3.2, 5.0);
// dwell order of the baked clip (what sits centered at the station):
// A=Sideways B=Short C=Raceway D=Backwoods E=Japanese Drift Circuit (appended at runtime:
// the baked 10.333s clip is extended to 15.275s by extendTrackClip below)
const STATION_ORDER = ['sideways', 'short', 'race', 'backwoods', 'japanese'];
const DWELL = [0.4792, 2.5208, 5.5, 8.6458, 12.9583];
const CLIP_LEN = 15.275;
// baked-transition windows, measured from the TrackSelect clip (lever motion
// energy vs board position energy): every forward transition is
// lever window [L0..B0] THEN board slide [B0..B1], then dead idle to the next
// dwell. Stepping plays idle fast, the pull slow, the slide fast — so the
// pull visibly causes the slide instead of trailing it.
const TRANS_FWD = [
  { L0: 0, B0: 1.0, B1: 1.375 },
  { L0: 2.833, B0: 3.708, B1: 4.167 },
  { L0: 5.958, B0: 6.875, B1: 7.375 },
  { L0: 8.958, B0: 9.958, B1: 10.333 },
  { L0: 13.9, B0: 14.9, B1: 15.275 },
];
const RATE_PULL = 0.75, RATE_SLIDE = 1.7, RATE_IDLE = 4.0;
// rack-focus distances: station cam -> centered board, per STATION_ORDER
const FOCUS_D = [15.65, 15.9, 15.9, 15.8, 15.9];
// room-change feel: turn toward the door, two walk steps, blink cut, settle
const FACE_TARGET = { x: 60, z: -10 }; // down the lane mouth from the car room
const WALKIN_DUR = 1.05, SETTLE_DUR = 0.55;
// standard FPS head bob (don't overdo it): double-bounce Y per stride,
// counter-sway X, whisper of roll
const BOB_Y = 0.032, BOB_X = 0.02, BOB_ROLL = 0.0035, BOB_FREQ = 1.9;
// lit preview monitor: owner screenshots, swapped per selected track
const PREVIEWS = { sideways: 'sideways.png', short: 'short.png', race: 'race.png', backwoods: 'backwoods.png', japanese: 'japanese.png' };

// ---- 5th dwell (Japanese Drift Circuit): extend the baked 4-station TrackSelect clip ----
// (convoy data: scratch/showroom-convoy.txt). The owner clip (10.333s) runs
// dwells A..D, then whips the rigid 7-node board convoy BACK D->A (-29.68u).
// The extension (to 15.275s) re-aims that whip as a D->E slide, holds an
// idle at E (dwell E = 12.9583), then replays the lever pull + a fast E->A
// rewind that lands exactly on A rest for a seamless loop:
//   S1: span [1.375,4.167] copied +8.9583 -> [10.333,13.125]: convoy pinned
//       at E, lever + lever-piston pinned to rest, dragon ambient copied.
//   S2: span [8.958,10.333] copied +4.942 -> [13.9,15.275]: lever pull
//       replayed verbatim, convoy rewind remapped to land exactly on A.
// E = D + mean(D-C) keeps the convoy rigid; k closes the loop per node, so
// the wrap lands on A exactly even if the GLB drifts from these numbers.
const CONVOY_5 = [
  'Backwoods.position', 'Sketchfab_model001.position',
  'working_cam_n3d.position', 'Raceway.position',
  'Short_Circuit.position', 'vdc_wallstadium_2021012.position',
  'Sideways.position',
];
const MT_NEW_DUR = 15.275, MT_S1 = 8.9583, MT_S2 = 4.942;
function extendTrackClip(clip) {
  try {
    if (!clip || !(clip.duration > 0) || clip.duration > 11) return false;
    if (!Array.isArray(clip.tracks) || !clip.tracks.length) return false;
    const byName = new Map();
    for (const t of clip.tracks) byName.set(t.name, t);
    for (const n of CONVOY_5) if (!byName.has(n)) return false;
    const keyIdx = (times, t, tol) => {
      for (let i = 0; i < times.length; i++) if (Math.abs(times[i] - t) <= tol) return i;
      return -1;
    };
    const P = {};
    for (const n of CONVOY_5) {
      const tr = byName.get(n);
      if (!tr.times || tr.times.length < 40) return false;
      const iA = keyIdx(tr.times, 10.333, 0.01), iD = keyIdx(tr.times, 9.92, 0.011), iC = keyIdx(tr.times, 4.167, 0.01);
      if (iA < 0 || iD < 0 || iC < 0) return false;
      P[n] = {
        A: [tr.values[iA * 3], tr.values[iA * 3 + 1], tr.values[iA * 3 + 2]],
        D: [tr.values[iD * 3], tr.values[iD * 3 + 1], tr.values[iD * 3 + 2]],
        C: [tr.values[iC * 3], tr.values[iC * 3 + 1], tr.values[iC * 3 + 2]],
      };
    }
    // rigid step E-D = mean(D-C); sanity: ~10u on x, ~0 elsewhere
    const delta = [0, 0, 0];
    for (const n of CONVOY_5) for (let k = 0; k < 3; k++) delta[k] += (P[n].D[k] - P[n].C[k]) / CONVOY_5.length;
    if (!(Math.abs(delta[0]) > 8 && Math.abs(delta[0]) < 12 && Math.abs(delta[1]) < 1 && Math.abs(delta[2]) < 1)) return false;
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
    const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
    const E = {}, KA = {}, KB = {};
    for (const n of CONVOY_5) {
      E[n] = add(P[n].D, delta);
      const dDA = vlen(sub(P[n].D, P[n].A));
      if (!(dDA > 20)) return false;
      KA[n] = vlen(sub(E[n], P[n].D)) / dDA; // (a): D->A whip re-aimed D->E
      KB[n] = vlen(sub(E[n], P[n].A)) / dDA; // (b): S2 rewind lands on A
    }
    // lever + piston rest = pre-pull pose (idle region before the 2.833
    // pull; the screws track has no key at exactly 0, so sample near 2.0).
    // NOTE: runtime track names use three property-binding form
    // (node.position / node.quaternion, sanitized), not glTF channel paths.
    const leverTr = byName.get('Alavanca_Lever_0.quaternion');
    const screwTr = clip.tracks.find((t) => /screws/i.test(t.name) && /\.position$/.test(t.name));
    if (!leverTr || !screwTr) return false;
    const nearT = (times, t, tol) => {
      let best = -1, bd = 1e9;
      for (let i = 0; i < times.length; i++) {
        const d = Math.abs(times[i] - t);
        if (d <= tol && d < bd) { bd = d; best = i; }
      }
      return best;
    };
    const li0 = nearT(leverTr.times, 2.0, 1.1), si0 = nearT(screwTr.times, 2.0, 1.5);
    if (li0 < 0 || si0 < 0) return false;
    const leverRest = [leverTr.values[li0 * 4], leverTr.values[li0 * 4 + 1], leverTr.values[li0 * 4 + 2], leverTr.values[li0 * 4 + 3]];
    const screwRest = [screwTr.values[si0 * 3], screwTr.values[si0 * 3 + 1], screwTr.values[si0 * 3 + 2]];
    const isConvoy = (t) => CONVOY_5.includes(t.name);
    const isLever = (t) => t === leverTr || t === screwTr;
    const restOf = (t) => (t === leverTr ? leverRest : screwRest);
    for (const tr of clip.tracks) {
      const times = tr.times, values = tr.values;
      if (!times || times.length < 2) continue;
      const ncomp = values.length / times.length;
      if (!(ncomp === 3 || ncomp === 4)) continue;
      const last = times[times.length - 1];
      if (!(last > 10 && last < 10.5)) continue; // only full-span baked tracks
      const nt = [], nv = [];
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (isConvoy(tr) && t > 9.93) {
          // (a) re-aim the D->A whip as a D->E slide (slide starts at D)
          nt.push(t);
          const nw = add(P[tr.name].D, scl(sub(P[tr.name].D, [values[i * 3], values[i * 3 + 1], values[i * 3 + 2]]), KA[tr.name]));
          nv.push(nw[0], nw[1], nw[2]);
        } else {
          nt.push(t);
          for (let k = 0; k < ncomp; k++) nv.push(values[i * ncomp + k]);
        }
      }
      // S1: idle at E (convoy pinned, lever/piston at rest, rest copied)
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (t > 1.376 && t <= 4.1675) {
          nt.push(t + MT_S1);
          if (isConvoy(tr)) nv.push(E[tr.name][0], E[tr.name][1], E[tr.name][2]);
          else if (isLever(tr)) nv.push(...restOf(tr));
          else for (let k = 0; k < ncomp; k++) nv.push(values[i * ncomp + k]);
        }
      }
      // S2: lever-pull replay + convoy rewind remapped to land on A
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (t >= 8.957 && t <= 10.3335) {
          nt.push(t + MT_S2);
          if (isConvoy(tr)) {
            const nw = add(E[tr.name], scl(sub([values[i * 3], values[i * 3 + 1], values[i * 3 + 2]], P[tr.name].D), KB[tr.name]));
            nv.push(nw[0], nw[1], nw[2]);
          } else for (let k = 0; k < ncomp; k++) nv.push(values[i * ncomp + k]);
        }
      }
      tr.times = new Float32Array(nt);
      tr.values = new Float32Array(nv);
    }
    clip.duration = MT_NEW_DUR;
    return true;
  } catch (e) { console.warn('[showroom] extendTrackClip failed', e); return false; }
}

export async function createShowroom(canvas, opts = {}) {
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  } catch (e) {
    // Constrained GPU (too many tabs, software GL, blocked D3D): retry cheap.
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: false, stencil: false, powerPreference: 'low-power' });
    } catch (e2) {
      throw new Error('WebGL unavailable: close other tabs/windows, enable hardware acceleration, then reload. (' + (e2 && e2.message ? e2.message : 'context creation failed') + ')');
    }
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // The menu is a fixed studio scene. Keep its exposure independent from
  // track time-of-day/lighting controls and protect the paint highlights.
  renderer.toneMappingExposure = 0.72;
  renderer.setClearColor(0x0b0d0e, 1);
  // Keep oblique roof, wall, and foliage textures stable at a modest cost.
  let showroomAniso = 4;
  try {
    const mobile = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
    showroomAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? 4 : 8);
  } catch {}
  function tuneShowroomTextures(material) {
    if (!material) return;
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      const tex = material[key];
      if (tex && tex.isTexture) tex.anisotropy = Math.max(tex.anisotropy || 1, showroomAniso);
    }
  }
  function repairIvyAlpha(material) {
    if (!material || !/^Ivy_Leaf(?:\.|$)/i.test(material.name || '') || material.userData.ivyAlphaRepair) return;
    material.userData.ivyAlphaRepair = true;
    // The GLB marks these leaves BLEND, but its diffuse WebP is RGB-only:
    // the painted #4f8034 backdrop therefore renders as a solid card. Key
    // that authored backdrop in linear space, then use MSAA alpha coverage.
    material.transparent = false;
    material.depthWrite = true;
    material.alphaTest = 0.18;
    material.alphaToCoverage = true;
    const originalCompile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, rendererArg) => {
      if (originalCompile) originalCompile(shader, rendererArg);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          '  float ivyBackdrop = distance(diffuseColor.rgb, vec3(0.0802, 0.2159, 0.0343));',
          '  diffuseColor.a *= smoothstep(0.005, 0.035, ivyBackdrop);',
        ].join('\n')
      );
    };
    material.customProgramCacheKey = () => 'ivy-rgb-backdrop-alpha-v1';
    material.needsUpdate = true;
  }
  // real sun through the slotted car-room roof: the roof slab casts true
  // light bars onto the cars and floor (one 2048 shadow map over the room)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Static room, static sun: three re-renders every shadow map every frame
  // by default (2x2048 + 2x1024 here) even when nothing moved. Freeze them
  // and refresh only while something shadow-relevant animates (station
  // steps, fly transitions, car/monitor changes) — the single biggest menu
  // frame-time win after the pixel-ratio cap.
  renderer.shadowMap.autoUpdate = false;
  let shadowWarm = 6; // refresh a few frames on show/wake so maps exist
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x171c24, 0.00065);
  let envTarget=null;
  function rebuildEnvironment(){try{envTarget?.dispose();const pm=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();envTarget=pm.fromScene(room,.04);scene.environment=envTarget.texture;room.dispose();pm.dispose();}catch{}}
  renderer.setSize(1,1,false);
  // Keep shared fill deliberately low. The car bay and track station each
  // have their own local key/rim/practical lights below, so neither room's
  // look is driven by the other's lighting or by the driving-track rig.
  scene.add(new THREE.HemisphereLight(0xcfd8e6, 0x3a2c1c, 0.12));
  const sun = new THREE.DirectionalLight(0xf2f6ff, 0.82);
  sun.position.set(45, 80, -5);
  sun.target.position.set(109, 0, -16);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
  sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.15;
  scene.add(sun);
  // ---- motivated cinematic rig: warm key vs cool fill/rim ----
  // car room: warm slot-light key raking down the car line (casts the long
  // soft shadows) + cool steel rim from the back so paint edges separate.
  const carKey = new THREE.SpotLight(0xfff3de, 370, 90, 0.75, 0.6, 1.8);
  carKey.position.set(109, 17, -2);
  carKey.target.position.set(109, 0, -16);
  scene.add(carKey.target);
  carKey.castShadow = true;
  carKey.shadow.mapSize.set(1024, 1024);
  carKey.shadow.camera.near = 4;
  carKey.shadow.camera.far = 60;
  carKey.shadow.bias = -0.0003;
  carKey.shadow.normalBias = 0.05;
  scene.add(carKey);
  const carRim = new THREE.DirectionalLight(0x9db8ff, 0.22);
  carRim.position.set(140, 9, 14);
  scene.add(carRim);
  const carPractical = new THREE.PointLight(0xffb45e, 28, 40, 1.8);
  carPractical.position.set(96, 6.5, -30); // warm practical, far end
  scene.add(carPractical);
  // track station: warm key on the character + boards (shadow-caster),
  // cool rim from behind the boards for edge separation, amber practical
  // at the lever, cool glow thrown by the preview monitor.
  const stKey = new THREE.SpotLight(0xffd9a8, 280, 55, 0.72, 0.85, 1.8);
  stKey.position.set(6.5, 9.5, -6.5);
  stKey.target.position.set(1.0, 3.0, 5.0);
  scene.add(stKey.target);
  stKey.castShadow = true;
  stKey.shadow.mapSize.set(1024, 1024);
  stKey.shadow.camera.near = 2;
  stKey.shadow.camera.far = 40;
  stKey.shadow.bias = -0.0004;
  stKey.shadow.normalBias = 0.05;
  scene.add(stKey);
  const stRim = new THREE.DirectionalLight(0x9db8ff, 0.26);
  stRim.position.set(-12, 7, 12);
  scene.add(stRim);
  const camFill = new THREE.PointLight(0x8fa3c7, 4, 26, 1.8);
  camFill.position.set(4.2, 5.0, -9.0);
  scene.add(camFill);
  const leverLamp = new THREE.PointLight(0xff9a3c, 9, 11, 1.8);
  leverLamp.position.set(-0.95, 1.7, -1.4);
  scene.add(leverLamp);
  const monitorGlow = new THREE.PointLight(0xbfd9ff, 7, 13, 1.8);
  monitorGlow.position.set(-3.6, 1.9, 2.2);
  scene.add(monitorGlow);

  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 2000);
  camera.rotation.order = 'YXZ';

  const draco = new DRACOLoader();
  draco.setDecoderPath('../draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const shell = await loader.loadAsync(SHOWROOM_URL);
  scene.add(shell.scene);
  shell.scene.updateMatrixWorld(true);
  // keep the RoomEnvironment IBL as fill only — full strength flattens
  // everything into gray AI-looking soup under the warm/cool rig
 try {
   shell.scene.traverse((o) => {
     if (!o.isMesh || !o.material) return;
     for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
       if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.18;
       tuneShowroomTextures(m);
       repairIvyAlpha(m);
     }
   });
 } catch {}
  // Keep the GLB's authored alpha mode. Promoting blended leaf cards to a
  // hard alpha cutout made their edges visibly jagged in the room.
  try {
    shell.scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m) continue;
        try {
          if (m.side === THREE.DoubleSide && m.transparent !== true) m.forceSinglePass = true;
        } catch {}
      }
    });
  } catch {}

  // ---- the TrackSelect clip (character + lever + map convoy) ----
  let mixer = null, clipLen = CLIP_LEN;
  try {
    const clip = (shell.animations || []).find((c) => c.name === 'TrackSelect') || shell.animations[0];
    if (clip) {
      // 5th dwell: grow the baked clip before the mixer + freeze read it.
      // If the surgery bails (foreign clip), drop back to 4 stations.
      const extOK = extendTrackClip(clip);
      if (!extOK) {
        try { console.warn('[showroom] 5th-board extension bailed — 4 stations'); } catch {}
        STATION_ORDER.pop(); DWELL.pop(); TRANS_FWD.pop(); FOCUS_D.pop();
        delete PREVIEWS.japanese;
      }
      clipLen = clip.duration || CLIP_LEN;
      mixer = new THREE.AnimationMixer(shell.scene);
      mixer.clipAction(clip).play();
    }
  } catch (e) { console.warn('[showroom] mixer failed', e); }
  // Static-scene matrix freeze: 1300 nodes re-composing matrices every frame
  // is pure CPU overhead on a mostly-static room. Nodes the TrackSelect clip
  // touches keep updating; everything else (cars, rails, ivy, walls) freezes
  // its local matrix once — world matrices still follow animated parents.
  try {
    const animated = new Set();
    const clip = (shell.animations || []).find((c) => c.name === 'TrackSelect') || shell.animations[0];
    if (clip) for (const tr of clip.tracks || []) {
      const dot = tr.name.indexOf('.');
      if (dot > 0) animated.add(tr.name.slice(0, dot));
    }
    let frozen = 0;
    shell.scene.traverse((o) => {
      if ((o.isMesh || o.isLight) && o.name && !animated.has(o.name)) {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
        frozen++;
      }
    });
    if (frozen) shell.scene.updateMatrixWorld(true);
  } catch {}
  let stationIdx = 0;
  {
    const want = typeof opts.track === 'string' ? opts.track : null;
    const i = STATION_ORDER.indexOf(want);
    if (i >= 0) stationIdx = i;
  }
  let mixT = DWELL[stationIdx];
  function applyMix() {
    if (!mixer) return;
    const t = ((mixT % clipLen) + clipLen) % clipLen;
    try { mixer.setTime(t); } catch {}
    shell.scene.updateMatrixWorld(true);
  }
  applyMix();

  // ---- track-board anchors (for rack-focus) + lit preview monitor ----
  const boardNodes = {
    sideways: shell.scene.getObjectByName('Sideways'),
    short: shell.scene.getObjectByName('Short_Circuit'),
    race: shell.scene.getObjectByName('Raceway'),
    backwoods: shell.scene.getObjectByName('Backwoods'),
  };
  // ---- 5th board: Japanese Drift Circuit mini diorama, riding the convoy ----
  // The baked order along the convoy is Sideways, Short, Raceway, Backwoods
  // (bases 2.33, -8.46, -18.53, -28.55 — one station step apart); every step
  // brings the next board in from the left. The mini hangs one step past
  // Backwoods (rest x = -28.55 - step) as a child of the Backwoods node, so
  // it rides every slide rigidly and centers exactly at dwell E. Attitude
  // copies the Backwoods poster frame (tilted map-table: poster-up is local
  // -Y, normal is local +Z); the model lays into that frame north-up
  // (rotX +90°: +Y->+Z, -Z->+Y, +X->+X). Fire and forget: the menu must not
  // wait on a compact compressed textured board GLB.
  try {
    const bwNode = boardNodes.backwoods;
    if (mixer && bwNode) {
      bwNode.updateWorldMatrix(true, false);
      const me = bwNode.matrixWorld.elements;
      const sx = Math.hypot(me[0], me[1], me[2]) || 1;
      const sy = Math.hypot(me[4], me[5], me[6]) || 1;
      const sz = Math.hypot(me[8], me[9], me[10]) || 1;
      // poster frame columns: right = -X_local, up = -Y_local, normal = +Z_local
      // (negated X keeps the basis right-handed: with up=-Y and normal=+Z
      // as measured, +X would make a reflection and corrupt the quaternion.
      // poster-right lands on world -X = viewer-right, so maps read correctly)
      const xP = new THREE.Vector3(-me[0] / sx, -me[1] / sx, -me[2] / sx);
      const yP = new THREE.Vector3(-me[4] / sy, -me[5] / sy, -me[6] / sy);
      const zP = new THREE.Vector3(me[8] / sz, me[9] / sz, me[10] / sz);
      const qBasis = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(xP, yP, zP));
      const qParent = new THREE.Quaternion();
      bwNode.getWorldQuaternion(qParent);
      const qLay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      const qLocal = qParent.invert().multiply(qBasis).multiply(qLay);
      const JAPAN_FIT = { minX: -230, minZ: -214, sizeX: 340, sizeZ: 305 };
      const STEP = 10.06; // convoy station step (mean D-C, scratch data)
      loader.loadAsync('src/models/japanese-track-board.glb').then((g) => {
        try {
          const mini = new THREE.Group();
          const inner = new THREE.Group();
          inner.add(g.scene);
          // center on the authored track rect for x/z: the raw bbox
          // includes far outliers (access strip) that would offset the map.
          // y stays bbox-centered.
          const bb = new THREE.Box3().setFromObject(g.scene);
          const c = bb.getCenter(new THREE.Vector3());
          c.x = JAPAN_FIT.minX + JAPAN_FIT.sizeX / 2;
          c.z = JAPAN_FIT.minZ + JAPAN_FIT.sizeZ / 2;
          g.scene.position.set(-c.x, 0, -c.z);
          inner.scale.setScalar((10.5 / JAPAN_FIT.sizeX) / sx);
          // cancel the GLB root's own rotation (Z-up authored files carry
          // rotX(-90°), which would otherwise neutralise qLay and stand the
          // model up as an edge-on blade): land the GEOMETRY in the poster
          // attitude regardless of what the root carries.
          inner.quaternion.copy(qLocal).multiply(g.scene.quaternion.clone().invert());
         inner.traverse((o) => {
           if (!o.isMesh) return;
           if (/collider/i.test(o.name || '')) { o.visible = false; return; }
           o.castShadow = true; o.receiveShadow = true;
           // the shell gets IBL at 0.5 (warm/cool rig owns the look); the
           // mini loads later, so pin it too or the drive tune blows out.
           try {
             for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
               if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.18;
               tuneShowroomTextures(m);
               repairIvyAlpha(m);
             }
           } catch {}
         });
          try {
            inner.traverse((o) => {
              if (!o.isMesh || !o.material) return;
              for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
                if (!m) continue;
                try {
                  if (m.side === THREE.DoubleSide && m.transparent !== true) m.forceSinglePass = true;
                } catch {}
              }
            });
          } catch {}
          mini.add(inner);
          // local offset: the parent scales children by sx, so divide
          // the world step out (raw -STEP lands 0.17u away, not 10u).
          mini.position.set(-STEP / sx, 0, 0);
          bwNode.add(mini);
          boardNodes.japanese = mini;
          // room partition lives further below (needs mode/trans declared):
          // the mini rides the Backwoods convoy = track side.
          try { const meshes=miniMeshes(mini); trackSide.push(...meshes); for(const mesh of meshes)mesh.visible=roomTrack; refreshRoom(); } catch {}
          try { window.__showroomDbg.boardNodes = boardNodes; } catch {}
           shadowWarm = 4;
        } catch (e) { console.warn('[showroom] mini place failed', e); }
      }).catch((e) => console.warn('[showroom] mini load failed', e));
    }
  } catch (e) { console.warn('[showroom] mini measure failed', e); }
  const previewTex = {};
  try {
    const texLoader = new THREE.TextureLoader();
    // same-origin src/ art needs no CORS; 'anonymous' gets blocked when the
    // file is served without ACAO headers (black screen), so don't ask
    try { texLoader.setCrossOrigin(''); } catch {}
    for (const [id, file] of Object.entries(PREVIEWS)) {
      const tx = texLoader.load('src/track-previews/' + file);
      tx.colorSpace = THREE.SRGBColorSpace;
      previewTex[id] = tx;
    }
  } catch (e) { console.warn('[showroom] preview textures failed', e); }
  // monitor on a stand, front-left of the centered board — a real mesh with
  // an unlit (glowing) screen, which is also what motivates monitorGlow
  const monitor = new THREE.Group();
  const monFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 1.85, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.55, metalness: 0.6 })
  );
  monitor.add(monFrame);
  const monScreenMat = new THREE.MeshBasicMaterial({
    map: previewTex[STATION_ORDER[stationIdx]] || null, toneMapped: true,
  });
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.62), monScreenMat);
  monScreen.position.z = 0.051;
  monitor.add(monScreen);
  const monPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 1.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x1c2023, roughness: 0.5, metalness: 0.7 })
  );
  monPole.position.y = -1.4;
  monitor.add(monPole);
  const monBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.12, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x1c2023, roughness: 0.5, metalness: 0.7 })
  );
  monBase.position.y = -1.92;
  monitor.add(monBase);
  monitor.position.set(-3.9, 1.95, 3.0);
  monitor.lookAt(STATION_POS.x, 2.2, STATION_POS.z);
  scene.add(monitor);
  try { window.__showroomDbg = { monitor, previewTex, monScreenMat, boardNodes }; } catch {}
  function setMonitor(id) {
    try {
      if (previewTex[id]) {
        monScreenMat.map = previewTex[id];
        monScreenMat.needsUpdate = true;
      }
    } catch {}
  }

  // ---- clean color grade: bloom + subtle vignette; no film grain ----
  const GradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      vig: { value: 0.34 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float vig;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec4 c = texture2D(tDiffuse, vUv);',
      '  vec3 v = c.rgb;',
      '  v = (v - 0.5) * 1.06 + 0.5;',            // gentle S-curve (contrast)
      '  v *= vec3(1.03, 1.0, 0.97);',             // faint warm highlights
      '  v += (vec3(0.02, 0.03, 0.045)) * (1.0 - clamp(dot(v, vec3(0.333)), 0.0, 1.0)); // cool shadows',
      '  vec2 d = vUv - 0.5;',
      '  v *= 1.0 - vig * dot(d, d) * 2.2;',       // vignette
      '  gl_FragColor = vec4(v, c.a);',
      '}',
    ].join('\n'),
  };
  let composer = null, bokehPass = null, bloomPass = null, gradePass = null, godPass = null;
  const godTargets = makeGodraysTargets();
  try {
    if (!opts.trackOnly) {
    composer = new EffectComposer(renderer);
    // MSAA on the composer targets (same drive bug: antialias:true alone
    // does nothing once the chain renders offscreen — targets default to
    // samples=0, so menu geometry was unsmoothed too).
    try {
      if (composer && 'samples' in composer.renderTarget1) {
        composer.renderTarget1.samples = opts.trackOnly ? 0 : 2;
        composer.renderTarget2.samples = opts.trackOnly ? 0 : 2;
      }
    } catch {}
    composer.addPass(new RenderPass(scene, camera));
    bokehPass = new BokehPass(scene, camera, { focus: FOCUS_D[stationIdx] || 15.8, aperture: 0.00008, maxblur: 0.004 });
    bokehPass.enabled = false;
    composer.addPass(bokehPass);
    // godrays drink from the sun's own shadow frustum (roof slots included)
    godPass = new ShaderPass(GodraysShader);
    godPass.enabled = false;
    composer.insertPass(godPass, 1); // right after RenderPass, before DoF/bloom
    bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.07, 0.48, 1.5);
    composer.addPass(bloomPass);
    gradePass = new ShaderPass(GradeShader);
    composer.addPass(gradePass);
    composer.addPass(new OutputPass());
    }
  } catch (e) { console.warn('[showroom] post chain failed, direct render', e); composer = null; }
  try { window.__godraysDbg = { get godPass() { return godPass; }, godTargets, sun, renderer }; } catch {}
  let focusCur = FOCUS_D[stationIdx] || 15.8, focusTarget = focusCur;

  // ---- the 3 drive cars: aimable groups + name tags ----
  const cars = new Map(); // id -> {grp}
  for (const def of CARS) {
    const grp = shell.scene.getObjectByName(def.group);
    if (!grp) { console.warn('[showroom] car group missing:', def.group); continue; }
    if (opts.trackOnly) { grp.removeFromParent(); continue; }
    // Remove the pre-upgraded baked body and wheels from both rendering
    // and collision. Keep only a measured station anchor.
    let anchor;
    try { anchor = showroomAnchor(THREE, grp, def.id); }
    catch (e) { console.warn('[showroom] wheel anchor unavailable', def.id, e); }
    grp.removeFromParent();
    const car = { def, grp: new THREE.Group(), anchor, raw: null, key: null };
    car.grp.name = 'Owned_' + def.id;
    scene.add(car.grp);
    cars.set(def.id, car);
  }
  const tagCvs = {}, tagTex = {}, tagSp = {};
  let selectedId = (typeof opts.selectedCar === 'string' && cars.has(opts.selectedCar))
    ? opts.selectedCar : (cars.has('cheby') ? 'cheby' : [...cars.keys()][0]);
  function carTop(id) {
    const car = cars.get(id);
    if (!car) return 6;
    const bb = new THREE.Box3().setFromObject(car.grp);
    return bb.isEmpty() ? 6 : bb.max.y;
  }
  function drawTags() {
    for (const [id, car] of cars) {
      let cv = tagCvs[id];
      if (!cv) {
        cv = document.createElement('canvas');
        cv.width = 512; cv.height = 128;
        tagCvs[id] = cv;
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tagTex[id] = tex;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        sp.scale.set(4.6, 1.15, 1);
        sp.renderOrder = 50;
        tagSp[id] = sp;
        scene.add(sp);
      }
      const sel = selectedId === id;
      const g2 = cv.getContext('2d');
      g2.clearRect(0, 0, 512, 128);
      g2.fillStyle = 'rgba(0,0,0,0.72)';
      g2.beginPath(); g2.roundRect(6, 20, 500, 88, 22); g2.fill();
      g2.strokeStyle = sel ? '#4ade80' : '#ffb020';
      g2.lineWidth = 5;
      g2.beginPath(); g2.roundRect(6, 20, 500, 88, 22); g2.stroke();
      g2.textAlign = 'center';
      g2.fillStyle = sel ? '#4ade80' : '#ffb020';
      g2.font = '900 38px ui-sans-serif, system-ui';
      g2.fillText(sel ? `${car.def.name} ★` : car.def.name, 256, 62);
      g2.fillStyle = '#fff';
      g2.font = '700 28px ui-sans-serif, system-ui';
      g2.fillText(sel ? 'CLICK / E FOR TRACKS' : 'CLICK TO SELECT', 256, 96);
      tagTex[id].needsUpdate = true;
      if (!car.key) tagSp[id].visible = false;
      tagSp[id].position.set(tagSp[id].position.x, carTop(id) + 1.6, tagSp[id].position.z);
    }
  }
  function placeTags() {
    for (const [id, car] of cars) {
      const bb = new THREE.Box3().setFromObject(car.grp);
      const c = bb.isEmpty() ? new THREE.Vector3() : bb.getCenter(new THREE.Vector3());
      if (tagSp[id]) tagSp[id].position.set(c.x, carTop(id) + 1.6, c.z);
    }
  }
  // ---- selection ring on the floor under the selected car ----
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 3;
  scene.add(ring);
  function carFoot(id) {
    const car = cars.get(id);
    if (!car) return null;
    const bb = new THREE.Box3().setFromObject(car.grp);
    if (bb.isEmpty()) return null;
    const c = bb.getCenter(new THREE.Vector3());
    return { x: c.x, y: bb.min.y + 0.07, z: c.z, r: Math.max(3.2, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.42) };
  }
  function placeRing() {
    // Selection ring removed per owner request (no floor paint): the tags
    // above the cars already show the pick. Keep the mesh (frame pulses its
    // opacity) but never show it.
    ring.visible = false;
  }
  drawTags();
  placeTags();
  placeRing();

  // ---- collision: every staged mesh blocks; the floor carries the eye ----
  const colliders = [];
  try { shell.scene.traverse((o) => { if (o.isMesh) { colliders.push(o); o.castShadow = true; o.receiveShadow = true; } }); } catch {}
  ring.castShadow = false; // selection ring never blocks the sun
  const _hv = new THREE.Vector3(), _ho = new THREE.Vector3();
  const hRay = new THREE.Raycaster();
  hRay.far = 1.6;
  function blocked(x, z, dx, dz) {
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) return false;
    _ho.set(x, 0, z);
    _hv.set(dx / len, 0, dz / len);
    // chest + knee rays at character scale
    for (const y of [eyeY - 0.6, eyeY - 2.6]) {
      _ho.y = y;
      hRay.set(_ho, _hv);
      if (hRay.intersectObjects(colliders, false).length) return true;
    }
    return false;
  }
  const dRay = new THREE.Raycaster();
  dRay.far = 30;
  const _dd = new THREE.Vector3(0, -1, 0), _do = new THREE.Vector3();
  // highest solid surface below the roof slab (roof sits ~15, floor ~0)
  function groundAt(x, z, fromY) {
    _do.set(x, fromY, z);
    dRay.set(_do, _dd);
    const hits = dRay.intersectObjects(colliders, false);
    for (const h of hits) {
      if (h.point.y < 8) return h.point.y;
    }
    return null;
  }

  // ---- black blink veil: masks the room-change cut (a blink, not a fade) ----
  const fade = document.createElement('div');
  fade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:9;transition:none;';
  try {
    const p = canvas.parentElement;
    if (p && getComputedStyle(p).position === 'static') p.style.position = 'relative';
  } catch {}
  try { canvas.parentElement.appendChild(fade); } catch {}

  // ---- modes: 'cars' walk | 'fly' room-change/settle | 'tracks' station ----
  let mode = 'cars';
  const player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: SPAWN.pitch };
  const savedWalk = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: SPAWN.pitch };
  let eyeY = SPAWN_EYE(), floorY = 0;
  function SPAWN_EYE() { return EYE; }
  {
    const g = groundAt(player.x, player.z, 20);
    floorY = g === null ? 0 : g;
    eyeY = floorY + EYE;
  }
  let stepping = false, stepDir = 1, stepDead = 0, stepNext = 0;
  let segs = [], segI = 0; // pull-first rate segments in unwrapped clip time
  let trans = null; // room change: {kind:'in'|'settle'|'out'|'settleback',...}
  let bobPhase = 0, bobAmp = 0; // head-bob state (walk + transitions)
  let impulse = 0, slideShake = 0; // lever-grab push + board-slide shudder
  function setMode(m) {
    mode = m;
    try { refreshRoom(); } catch {}
    try { opts.onMode && opts.onMode(m); } catch {}
  }
  function stationPose() {
    const d = new THREE.Vector3().subVectors(STATION_LOOK, STATION_POS).normalize();
    return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(Math.max(-1, Math.min(1, d.y))) };
  }
  function yawTo(tx, tz) {
    return Math.atan2(-(tx - player.x), -(tz - player.z));
  }
  function angLerp(a, b, k) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }
  // room change: from wherever the player stands, turn toward the track
  // door, take two bobbing walk steps with a small forward drift, blink-cut
  // to the station, settle with one footstep. No flight, no clipping.
  function flyToTracks() {
    if (mode !== 'cars' || trans) return;
    savedWalk.x = player.x; savedWalk.z = player.z;
    savedWalk.yaw = player.yaw; savedWalk.pitch = player.pitch;
    trans = {
      kind: 'in', t: 0, dur: WALKIN_DUR,
      yaw0: player.yaw, yaw1: yawTo(FACE_TARGET.x, FACE_TARGET.z),
      pitch0: player.pitch, pitch1: -0.03,
    };
    bobPhase = 0; bobAmp = 1;
    setMode('fly');
  }
  function flyToCars(instant) {
    if (opts.trackOnly && opts.onBackToWarehouse) { opts.onBackToWarehouse(); return; }
    if (trans || mode === 'cars') {
      if (mode === 'tracks' && instant) {} else if (mode === 'cars') return;
    }
    if (instant) {
      trans = null; stepping = false;
      player.x = savedWalk.x; player.z = savedWalk.z;
      player.yaw = savedWalk.yaw; player.pitch = savedWalk.pitch;
      const g = groundAt(player.x, player.z, eyeY + 0.5);
      if (g !== null && Math.abs(g - floorY) < 3) floorY = g;
      eyeY = floorY + EYE;
      try { fade.style.opacity = '0'; } catch {}
      setMode('cars');
      return;
    }
    if (mode !== 'tracks' || trans) return;
    trans = { kind: 'out', t: 0, dur: 0.5, yaw0: player.yaw, pitch0: player.pitch };
    bobPhase = 0; bobAmp = 1;
    setMode('fly');
  }
  // ---- room partitioning: manual occlusion culling ----
  // The car room (x>=63) and the track-select room (x<=47) sit ~90m apart
  // with walls between, but three.js has no occlusion culling: staring down
  // the lane rendered BOTH rooms (1400+ calls / 4M+ tris in the worst view
  // = single-digit fps on phones the moment you turn). Meshes are bucketed
  // by home-x at load; directly-animated clip nodes stay always-visible
  // (they move), the lane band (47..63) stays visible from both sides so the
  // doorway vista never shows a hole, and fly transitions show both rooms
  // through the blink cut. refreshRoom() is cheap (only touches meshes when
  // the room set actually changes) and is called from setMode.
  const X_TRACK = 47, X_CAR = 63;
  const carSide = [], trackSide = [];
  let roomCar = true, roomTrack = true;
  function miniMeshes(root) {
    const out = [];
    try { root.traverse((o) => { if (o.isMesh) out.push(o); }); } catch {}
    return out;
  }
  function refreshRoom() {
    const both = !!trans; // fly transitions show both rooms through the cut
    const showCar = both || mode !== 'tracks';
    const showTrack = both || mode === 'tracks';
    let changed = false;
    try {
      if (showCar !== roomCar) {
        for (const o of carSide) o.visible = showCar;
        for (const [id,car] of cars) if(tagSp[id]) tagSp[id].visible=showCar&&!!car.key;
        roomCar = showCar; changed = true;
      }
      if (showTrack !== roomTrack) {
        for (const o of trackSide) o.visible = showTrack;
        roomTrack = showTrack; changed = true;
      }
    } catch {}
    // shadow maps froze the other room's casters: refresh once on switch
    if (changed) { try { shadowWarm = 4; } catch {} }
  }
  try {
    const animatedNames = new Set();
    const clip0 = (shell.animations || []).find((c) => c.name === 'TrackSelect') || shell.animations[0];
    if (clip0) for (const tr of clip0.tracks || []) {
      const dot = tr.name.indexOf('.');
      if (dot > 0) animatedNames.add(tr.name.slice(0, dot));
    }
    shell.scene.updateMatrixWorld(true);
    const _bb = new THREE.Box3();
    shell.scene.traverse((o) => {
      if (!o.isMesh) return;
      if (animatedNames.has(o.name)) return; // moves — never bucket
      if (o === ring) return; // owner removed the ring: keep it hidden
      _bb.setFromObject(o);
      if (_bb.isEmpty()) return;
      const cx = (_bb.min.x + _bb.max.x) / 2;
      if (cx >= X_CAR) carSide.push(o);
      else if (cx <= X_TRACK) trackSide.push(o);
      // lane band between: always visible (door vista from both sides)
    });
    // runtime props: tags ride with the cars, the monitor with the station
    try {
      for (const id in tagSp) if (tagSp[id]) carSide.push(tagSp[id]);
      trackSide.push(monFrame, monScreen, monPole, monBase);
    } catch {}
    refreshRoom();
  } catch (e) { console.warn('[showroom] room partition failed', e); }
  // pull-first stepping: idle gaps play fast, the lever window plays slow
  // (weight — the grab reads), the board slide whips through. Reverse plays
  // the mirrored windows so both directions stay tight with zero dead air.
  function stepTrack(dir) {
    if (mode !== 'tracks' || trans || stepping || !mixer) return;
    mixT = ((mixT % clipLen) + clipLen) % clipLen;
    stepDir = dir >= 0 ? 1 : -1;
    segs = [];
    if (stepDir > 0) {
      const i = stationIdx, w = TRANS_FWD[i];
      stepNext = (i + 1) % DWELL.length;
      const dwellNext = DWELL[stepNext] + (i === DWELL.length - 1 ? clipLen : 0);
      let a = mixT;
      if (a < w.L0 - 1e-6) { segs.push({ t0: a, t1: w.L0, rate: RATE_IDLE }); a = w.L0; }
      segs.push({ t0: a, t1: w.B0, rate: RATE_PULL });
      segs.push({ t0: w.B0, t1: w.B1, rate: RATE_SLIDE });
      segs.push({ t0: w.B1, t1: dwellNext, rate: RATE_IDLE });
    } else {
      const p = (stationIdx + DWELL.length - 1) % DWELL.length, w = TRANS_FWD[p];
      stepNext = p;
      let fromN = mixT, toN = DWELL[p];
      if (toN > fromN) fromN += clipLen; // wrapped A->D reverse
      const hi = Math.max(toN, w.B1);
      if (fromN > hi + 1e-6) { segs.push({ t0: fromN, t1: hi, rate: RATE_IDLE }); fromN = hi; }
      const mid = Math.max(toN, w.B0);
      if (fromN > mid + 1e-6) { segs.push({ t0: fromN, t1: mid, rate: RATE_SLIDE }); fromN = mid; }
      segs.push({ t0: fromN, t1: toN, rate: RATE_PULL });
    }
    segI = 0;
    stepping = true;
    stepDead = performance.now() + 9000; // stuck-step insurance: snap
    impulse = 1; // lever-grab push into the lens
    focusTarget = FOCUS_D[stepNext] || 15.8;
  }
  const easeIO = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const sstep = (a, b, k) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };

  const keys = {};
  const sticks = new Map(); // pointerId -> {x0,y0,x,y,left}
  let firstTouch = false;

  const ray = new THREE.Raycaster();
  ray.far = 90;
  const center = new THREE.Vector2(0, 0);
  let aim = null; // {kind:'drivecar', id} under the crosshair
  function pollAim() {
    if (mode !== 'cars') {
      if (aim !== null) { aim = null; try { opts.onAim && opts.onAim(aim); } catch {} }
      return aim;
    }
    ray.setFromCamera(center, camera);
    let best = null;
    for (const [id, car] of cars) {
      const hits = ray.intersectObject(car.grp, true);
      if (hits.length && (!best || hits[0].distance < best.d)) best = { d: hits[0].distance, id };
    }
    const next = best ? { kind: 'drivecar', id: best.id } : null;
    if (JSON.stringify(next) !== JSON.stringify(aim)) {
      aim = next;
      try { opts.onAim && opts.onAim(aim); } catch {}
    }
    return aim;
  }
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(
      ((clientX - r.left) / r.width) * 2 - 1,
      -((clientY - r.top) / r.height) * 2 + 1
    ), camera);
    let best = null;
    for (const [id, car] of cars) {
      const hits = ray.intersectObject(car.grp, true);
      if (hits.length && (!best || hits[0].distance < best.d)) best = { d: hits[0].distance, id };
    }
    return best ? best.id : null;
  }

  let downX = 0, downY = 0, downT = 0, moved = false;
  let lastLX = 0, lastLY = 0; // mouse-look cursor tracker (clientX deltas —
  // movementX/Y read 0 on some browsers/stacks, which starved the spin)
  let mouseAnchored = false; // first hover move only anchors (lastLX/LY start at 0,0)
  const LOOK_MOUSE = 0.0085, LOOK_TOUCH = 0.0095; // rad/px: a full 360° in one long drag
 const lookPitch = (p) => Math.max(-1.25, Math.min(1.25, p));
  // tracks room is a parked camera: clamp drag-look around the station
  // framing so a 360 spin can't stare into the void (1477 calls staring at
  // a wall). Cars room keeps free yaw.
  const TRACK_YAW_LIM = 1.0, TRACK_PITCH_LIM = 0.4;
  function clampTrackLook() {
    if (mode !== 'tracks') return;
    try {
      const sp = stationPose();
      let d = (player.yaw - sp.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      player.yaw = sp.yaw + Math.max(-TRACK_YAW_LIM, Math.min(TRACK_YAW_LIM, d));
      player.pitch = Math.max(sp.pitch - TRACK_PITCH_LIM, Math.min(sp.pitch + TRACK_PITCH_LIM, player.pitch));
    } catch {}
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!firstTouch) {
      firstTouch = true;
      try { opts.onFirstTouch && opts.onFirstTouch(); } catch {}
    }
    // Clicking/tapping the 3D canvas means "I want to walk/look": drop focus
    // from any text field or slider so WASD/arrows drive the player again
    // instead of typing into (or being eaten by) the field.
    try {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) a.blur();
    } catch {}
    downX = e.clientX; downY = e.clientY; downT = performance.now();
    lastLX = e.clientX; lastLY = e.clientY;
    mouseAnchored = true;
    moved = false;
    if (e.pointerType !== 'mouse') {
      const r = canvas.getBoundingClientRect();
      // per-finger origin/time: walk (left half) + look (right half) are
      // tracked independently so two thumbs work AT THE SAME TIME.
      sticks.set(e.pointerId, {
        x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
        left: (e.clientX - r.left) < r.width / 2,
        downT: performance.now(), moved: false,
      });
    }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (mode === 'fly') return; // transitions own the camera
    // Dual-stick: left thumb walks + right thumb looks SIMULTANEOUSLY.
    // Only a 3rd+ finger is ignored (pinch/zoom is disabled on this canvas
    // anyway via touch-action:none) — the old `size >= 2` gate froze BOTH
    // sticks the moment the second thumb touched, making walk+look impossible.
    if (e.pointerType !== 'mouse' && sticks.size > 2) {
      const ids = [...sticks.keys()];
      if (ids.indexOf(e.pointerId) >= 2) return;
    }
    if (mode !== 'cars' && mode !== 'tracks') return;
    if (e.pointerType === 'mouse') {
      // hover looks: moving the mouse turns the view with no buttons held
      // (car room only — the track room is a parked camera with a real
      // cursor for the buttons, so hover just re-anchors there; drag still
      // looks in both rooms). The 6px gate only decides click-to-select.
      if (!mouseAnchored) {
        lastLX = e.clientX; lastLY = e.clientY;
        mouseAnchored = true;
        return;
      }
      let dx = e.clientX - lastLX, dy = e.clientY - lastLY;
      lastLX = e.clientX; lastLY = e.clientY;
      if (mode === 'tracks' && e.buttons === 0) return;
      if (dx === 0 && dy === 0) { dx = e.movementX || 0; dy = e.movementY || 0; }
      // re-entry jumps (cursor was outside the canvas) just re-anchor
      if (Math.abs(dx) > 200 || Math.abs(dy) > 200) return;
      if (e.buttons !== 0 && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
     // look applies from the first pixel and yaw is unclamped: spin freely
     player.yaw -= dx * LOOK_MOUSE;
     player.pitch = lookPitch(player.pitch - dy * LOOK_MOUSE);
      clampTrackLook();
     return;
    }
    const st = sticks.get(e.pointerId);
    if (!st) return;
    // touch movementX/Y is 0 on several mobile stacks: diff stored positions
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    st.x = e.clientX; st.y = e.clientY;
    if (Math.hypot(st.x - st.x0, st.y - st.y0) > 6) st.moved = true;
    // cars: left half is the walk stick, right half looks; tracks: the
    // camera is parked, so any single-finger drag looks around
    if (mode !== 'tracks' && st.left) return;
    player.yaw -= dx * LOOK_TOUCH;
    player.pitch = lookPitch(player.pitch - dy * LOOK_TOUCH);
    clampTrackLook();
  });
  const endTouch = (e) => {
    const st = sticks.get(e.pointerId);
    if (st) sticks.delete(e.pointerId);
    // dropping from pinch back to one finger must not inherit the old
    // origin — otherwise the survivor teleports the player on next move
    for (const [, r] of sticks) { r.x0 = r.x; r.y0 = r.y; }
    // per-pointer tap detection: with two thumbs down, the shared
    // downT/moved globals belong to the wrong finger (lifting the look
    // thumb must never count as a tap from the walk thumb, and vice versa).
    const quick = e.pointerType === 'mouse'
      ? performance.now() - downT < 500
      : st ? performance.now() - st.downT < 500 : false;
    const still = e.pointerType === 'mouse' ? !moved : !(st && st.moved);
    if (quick && still && mode === 'cars') {
      if (e.pointerType === 'mouse') {
        // cursor is hidden over the canvas (the crosshair IS the cursor):
        // a click acts on whatever the crosshair aims at, not the pointer spot
        if (aim) {
          api.setSelectedCar(aim.id);
          try { opts.onSelect && opts.onSelect(aim.id); } catch {}
          try { opts.onAction && opts.onAction(); } catch {}
        }
      } else {
        // touch taps only SELECT (look-swipes constantly start/end on cars —
        // racing straight into onAction yanked players to tracks mid-steer).
        // The DRIVE button / E races the aimed-or-selected car instead.
        const id = pickAt(e.clientX, e.clientY);
        if (id) {
          api.setSelectedCar(id);
          try { opts.onSelect && opts.onSelect(id); } catch {}
        }
      }
    }
    moved = false;
  };
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') mouseAnchored = false; // re-enter must not spin
  });
  // no page-zoom/pinch gestures on the 3D canvas, ever
  try { canvas.style.touchAction = 'none'; } catch {}
  try { canvas.addEventListener('gesturestart', (e) => e.preventDefault()); } catch {}
  let lastWheel = 0;
  canvas.addEventListener('wheel', (e) => {
    if (!visible || mode !== 'cars') return;
    e.preventDefault();
    // trackpad pinch-zoom (and ctrl+wheel) is a camera gesture, not a
    // walk command — it used to teleport the player across the room
    if (e.ctrlKey || e.metaKey) return;
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 16; // Firefox lines -> px
    else if (e.deltaMode === 2) d *= 400;
    if (!isFinite(d) || Math.abs(d) < 2) return;
    const now = performance.now();
    if (now - lastWheel < 32) return; // event-storm clamp, not per-tick teleport
    lastWheel = now;
    d = Math.max(-60, Math.min(60, d));
    const sp = (d > 0 ? -1 : 1) * (0.03 + (Math.abs(d) / 60) * 0.09); // max ~12cm
    const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    stepMove(-sy * sp, -cy * sp);
  }, { passive: false });

  const onKey = (e) => {
    if (!visible || document.querySelector('.sw-upgrades[open]')) return;
    // Typing in a field must never walk/step/race the menu: WASD would both
    // type AND move. Chat inputs already stopPropagation, but range sliders,
    // buttons and any other focusable field still bubble to window. Escape
    // drops focus so WASD resumes immediately.
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      if (e.code === 'Escape') { try { t.blur(); } catch {} }
      return;
    }
    if (mode === 'tracks') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { stepTrack(-1); e.preventDefault(); return; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { stepTrack(1); e.preventDefault(); return; }
      // Full WASD works in the parked track room: A/D step, W races (forward
      // = go), S backs out (back = return). W/S previously did nothing, which
      // read as "WASD doesn't work in the menu".
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
        try { opts.onRace && opts.onRace(); } catch {}
        e.preventDefault(); return;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Escape') { flyToCars(false); e.preventDefault(); return; }
      return;
    }
    if (mode !== 'cars') { if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); return; }
    keys[e.code] = true;
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      try { opts.onAction && opts.onAction(); } catch {}
      e.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  };
  const onKeyUp = (e) => { keys[e.code] = false; };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);

  // gamepad: dpad steps tracks, A = action/race, B = back
  let padPrev = {};
  function pollPad() {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let gp = null;
      for (const p of pads) { if (p && p.connected) { gp = p; break; } }
      if (!gp) { padPrev = {}; return; }
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const edge = (name, down) => {
        const was = !!padPrev[name];
        padPrev[name] = down;
        return down && !was;
      };
      if (edge('l', b(14)) && mode === 'tracks') stepTrack(-1);
      if (edge('r', b(15)) && mode === 'tracks') stepTrack(1);
      if (edge('a', b(0))) {
        if (mode === 'tracks') { try { opts.onRace && opts.onRace(); } catch {} }
        else if (mode === 'cars') { try { opts.onAction && opts.onAction(); } catch {} }
      }
      if (edge('b', b(1)) && mode === 'tracks') flyToCars(false);
    } catch {}
  }

  function stepMove(mx, mz) {
    // axis-separated glide against the staged meshes + the room fence
    let nx = player.x + mx;
    nx = Math.max(FENCE.x0, Math.min(FENCE.x1, nx));
    if (!blocked(player.x, player.z, nx - player.x, 0)) player.x = nx;
    let nz = player.z + mz;
    nz = Math.max(FENCE.z0, Math.min(FENCE.z1, nz));
    if (!blocked(player.x, player.z, 0, nz - player.z)) player.z = nz;
  }

  let quality = 'high';
  // Pixel-ratio caps mirror the drive tiers (render3d prCapFor): the old
  // min(2, dpr) shaded 4.4M pixels on high-dpi displays (Bokeh + bloom +
  // dual depth prepasses on top), which is what made look-around chug.
  function prCap() {
    let mobile = false;
    try { mobile = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches; } catch {}
    // Budgets live in hardware.js qualityCaps (detect-gpu tier aware); the
    // literals below are fallback only (hardware.js failed to load).
    try { return qualityCaps(quality, mobile).pr; } catch {}
    if (quality === 'low') return 0.8;
    if (quality === 'med') return mobile ? 1 : 1.2;
    return mobile ? 1.2 : 1.5;
  }
  let sleeping = true, contextLost = false;
  function resize() {
    if (sleeping || contextLost) return;
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    // absolute megapixel guard on top of the tier cap (see render3d): High
    // desktop gets the roomy 6MP budget like the drive — the old default
    // 3.2MP clamped HIGH to ~0.6 PR on 4K screens, so the button said HIGH
    // while the room rendered at LOW res (blocky vines, stair-stepped bars).
    let mobileR = false;
    try { mobileR = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches; } catch {}
    const pr = menuPixelRatio(w,h,prCap(),opts.trackOnly?2.0:3.2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (composer && !opts.trackOnly) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const _look = new THREE.Vector3();
  const _tmpV = new THREE.Vector3();
  let visible = false, raf = 0, last = 0;
  function frame(t) {
    raf = 0;
    if (!visible || contextLost) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    pollPad();
    if (mode === 'fly' && trans) {
      trans.t += dt;
      if (trans.kind === 'in') {
        // turn toward the door first, then two walk steps + drift through it
        const k = Math.min(1, trans.t / trans.dur);
        const e = easeIO(Math.min(1, k / 0.55));
        player.yaw = angLerp(trans.yaw0, trans.yaw1, e);
        player.pitch = trans.pitch0 + (trans.pitch1 - trans.pitch0) * e;
        bobPhase += dt * Math.PI * 2 * BOB_FREQ;
        const sw = Math.min(1, k * 1.15);
        const by = Math.abs(Math.sin(bobPhase)) * BOB_Y * 1.7 * sw;
        const bx = Math.cos(bobPhase) * BOB_X * sw;
        const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
        stepMove(-sy * (0.7 * dt / trans.dur), -cy * (0.7 * dt / trans.dur));
        const g = groundAt(player.x, player.z, eyeY + 0.5);
        if (g !== null && Math.abs(g - floorY) < 3) floorY = g;
        eyeY += ((floorY + EYE - by) - eyeY) * Math.min(1, dt * 10);
        camera.position.set(player.x + cy * bx, eyeY, player.z - sy * bx);
        camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase) * BOB_ROLL * sw);
        try { fade.style.opacity = k > 0.8 ? String(Math.min(1, (k - 0.8) / 0.2)) : '0'; } catch {}
        if (k >= 1) {
          // blink cut: arrive just behind the station, settle forward in
          trans = {
            kind: 'settle', t: 0, dur: SETTLE_DUR,
            from: STATION_POS.clone().add(new THREE.Vector3(0.55, 0.3, -0.95)),
          };
          const sp = stationPose();
          player.yaw = sp.yaw; player.pitch = sp.pitch;
          mixT = DWELL[stationIdx];
          applyMix();
          bobPhase = 0; bobAmp = 1;
        }
      } else if (trans.kind === 'settle') {
        const k = Math.min(1, trans.t / trans.dur);
        const e = 1 - Math.pow(1 - k, 3);
        bobPhase += dt * Math.PI * 2 * BOB_FREQ * 0.8;
        const dk = Math.pow(1 - k, 2);
        camera.position.lerpVectors(trans.from, STATION_POS, e);
        camera.position.y += Math.abs(Math.sin(bobPhase)) * BOB_Y * 1.4 * dk;
        camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase) * BOB_ROLL * dk);
        try { fade.style.opacity = String(Math.max(0, 1 - k / 0.6)); } catch {}
        focusCur += ((FOCUS_D[stationIdx] || 15.8) - focusCur) * Math.min(1, dt * 4);
        if (k >= 1) {
          trans = null;
          bobAmp = 0;
          try { fade.style.opacity = '0'; } catch {}
          camera.position.copy(STATION_POS);
          camera.rotation.set(player.pitch, player.yaw, 0);
          setMonitor(STATION_ORDER[stationIdx]);
          focusTarget = focusCur = FOCUS_D[stationIdx] || 15.8;
          setMode('tracks');
          try { opts.onTrack && opts.onTrack(STATION_ORDER[stationIdx]); } catch {}
        }
      } else if (trans.kind === 'out') {
        // beat toward the lever, one step in place, blink back home
        const k = Math.min(1, trans.t / trans.dur);
        bobPhase += dt * Math.PI * 2 * BOB_FREQ;
        player.yaw = trans.yaw0 + Math.sin(k * Math.PI) * 0.05;
        const by = Math.abs(Math.sin(bobPhase)) * BOB_Y * 1.5;
        camera.position.copy(STATION_POS);
        camera.position.y += -by * 0.5;
        camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase) * BOB_ROLL);
        try { fade.style.opacity = k > 0.7 ? String(Math.min(1, (k - 0.7) / 0.3)) : '0'; } catch {}
        if (k >= 1) {
          player.x = savedWalk.x; player.z = savedWalk.z;
          player.yaw = savedWalk.yaw; player.pitch = savedWalk.pitch;
          const g2 = groundAt(player.x, player.z, eyeY + 0.5);
          if (g2 !== null && Math.abs(g2 - floorY) < 3) floorY = g2;
          eyeY = floorY + EYE;
          trans = { kind: 'settleback', t: 0, dur: 0.45 };
          bobPhase = 0; bobAmp = 1;
        }
      } else if (trans.kind === 'settleback') {
        const k = Math.min(1, trans.t / trans.dur);
        bobPhase += dt * Math.PI * 2 * BOB_FREQ * 0.8;
        const dk = Math.pow(1 - k, 2);
        camera.position.set(player.x, eyeY + Math.abs(Math.sin(bobPhase)) * BOB_Y * 1.4 * dk, player.z);
        camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase) * BOB_ROLL * dk);
        try { fade.style.opacity = String(Math.max(0, 1 - k / 0.6)); } catch {}
        if (k >= 1) {
          trans = null; bobAmp = 0;
          try { fade.style.opacity = '0'; } catch {}
          setMode('cars');
        }
      }
    } else if (mode === 'tracks') {
      if (stepping) {
        const sg = segs[segI];
        if (!sg || performance.now() > stepDead) {
          // stuck-step insurance: snap to the target dwell
          stepping = false;
          stationIdx = stepNext;
          mixT = DWELL[stationIdx];
          applyMix();
          setMonitor(STATION_ORDER[stationIdx]);
          focusTarget = focusCur = FOCUS_D[stationIdx] || 15.8;
          try { opts.onTrack && opts.onTrack(STATION_ORDER[stationIdx]); } catch {}
        } else {
          mixT += stepDir * sg.rate * dt;
          const done = stepDir > 0 ? mixT >= sg.t1 : mixT <= sg.t1;
          if (sg.rate === RATE_SLIDE) slideShake = 1;
          if (done) {
            mixT = sg.t1;
            segI++;
            if (segI >= segs.length) {
              stepping = false;
              stationIdx = stepNext;
              mixT = DWELL[stationIdx]; // re-anchor on the dwell
              applyMix();
              setMonitor(STATION_ORDER[stationIdx]);
              focusTarget = focusCur = FOCUS_D[stationIdx] || 15.8;
              bobAmp = 0.22; // restrained settle as the boards dock
              try { opts.onTrack && opts.onTrack(STATION_ORDER[stationIdx]); } catch {}
            } else applyMix();
          } else applyMix();
        }
      }
      // living camera: rack-focus pull, lever-grab push, slide shudder,
      // footstep bob decaying back to a locked-off frame
      focusCur += (focusTarget - focusCur) * Math.min(1, dt * 3.5);
      impulse *= Math.exp(-5 * dt);
      slideShake *= Math.exp(-7 * dt);
      bobAmp *= Math.exp(-3 * dt);
      bobPhase += dt * Math.PI * 2 * BOB_FREQ * (0.4 + bobAmp);
      _tmpV.subVectors(STATION_LOOK, STATION_POS).normalize();
      camera.position.copy(STATION_POS);
      camera.position.addScaledVector(_tmpV, impulse * 0.12);
      // Keep the station camera composed: the old t*0.04/t*0.033 terms
      // were 6 Hz handheld vibration (t is milliseconds), which read as
      // image shimmer and made foliage/board edges crawl. Use a slow,
      // damped settle only while the boards are actually sliding.
      const settleTime = t * 0.001;
      camera.position.y += Math.abs(Math.sin(bobPhase)) * BOB_Y * bobAmp
        + Math.sin(settleTime * 1.8) * 0.004 * slideShake;
      camera.position.x += Math.cos(bobPhase) * BOB_X * 0.6 * bobAmp
        + Math.cos(settleTime * 1.45) * 0.004 * slideShake;
      camera.rotation.set(player.pitch, player.yaw,
        Math.sin(bobPhase) * BOB_ROLL * bobAmp + impulse * 0.004);
      clampTrackLook();
      // hold the authored station framing (lever/rig drift is in the clip)
      pollAim();
    } else {
      // walk (keys + left-half touch stick)
      let f = 0, s = 0;
      if (keys.KeyW || keys.ArrowUp) f += 1;
      if (keys.KeyS || keys.ArrowDown) f -= 1;
      if (keys.KeyA || keys.ArrowLeft) s -= 1;
      if (keys.KeyD || keys.ArrowRight) s += 1;
      for (const st of sticks.values()) {
        if (!st.left) continue;
        let dx = (st.x - st.x0) / 60, dy = (st.y - st.y0) / 60;
        if (Math.hypot(dx, dy) < 0.12) continue;
        dx = Math.min(1, Math.max(-1, dx));
        dy = Math.min(1, Math.max(-1, dy));
        s += dx;
        f += -dy;
      }
      {
        const m = Math.hypot(f, s);
        if (m > 1) { f /= m; s /= m; }
      }
      if (f || s) {
        const sp = WALK * ((keys.ShiftLeft || keys.ShiftRight) ? SPRINT : 1) * dt;
        const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
        stepMove((-sy * f + cy * s) * sp, (-cy * f - sy * s) * sp);
      }
      const moving = !!(f || s);
      bobAmp = Math.max(0, Math.min(1, bobAmp + (moving ? dt * 5 : -dt * 3)));
      if (moving) bobPhase += dt * Math.PI * 2 * BOB_FREQ;
      const sy2 = Math.sin(player.yaw), cy2 = Math.cos(player.yaw);
      const wby = Math.abs(Math.sin(bobPhase)) * BOB_Y * bobAmp;
      const wbx = Math.cos(bobPhase) * BOB_X * bobAmp * (moving ? 1 : 0);
      // ride the floor (down-ray from just above the eye: the roof deck
      // above never counts, and brushing a plinth only lifts briefly)
      const g = groundAt(player.x, player.z, eyeY + 0.5);
      if (g !== null && Math.abs(g - floorY) < 3) floorY = g;
      eyeY += ((floorY + EYE) - eyeY) * Math.min(1, dt * 10);
      camera.position.set(player.x + cy2 * wbx, eyeY + wby, player.z - sy2 * wbx);
      camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase) * BOB_ROLL * bobAmp);
      pollAim();
    }
    ring.material.opacity = 0.45 + Math.sin(t / 1000 * 2.4) * 0.15;
    if (bokehPass) {
      bokehPass.enabled = (quality === 'high'
        && (mode === 'tracks' || (mode === 'fly' && trans && trans.kind === 'settle')));
      if (bokehPass.enabled && bokehPass.uniforms && bokehPass.uniforms.focus) {
        bokehPass.uniforms.focus.value = focusCur;
      }
    }
    if (composer && quality !== 'low' && !opts.trackOnly) {
      if (bloomPass) bloomPass.enabled = quality === 'high';
      // Static-room shadow freeze (see renderer setup): animate maps only
      // while boards/cars actually move, else reuse last frame's.
      renderer.shadowMap.needsUpdate = !!((typeof stepping !== 'undefined' && stepping) || trans || shadowWarm > 0);
      if (shadowWarm > 0) shadowWarm--;
      // volumetric sun shafts: depth from camera + depth from the sun's
      // shadow frustum, marched and added before bloom so shafts bloom.
      // High only, matching qualityCaps (Med disables godrays).
      // This room has a sealed roof and no visible sun disc. Screen-space
      // shafts were washing the whole menu scene and made both rooms look
      // alike; keep the showroom lighting local and authored instead.
      const godOn = false;
      if (godPass) godPass.enabled = godOn;
      if (godOn) {
        renderGodraysDepth(renderer, scene, camera, sun.shadow.camera, godTargets);
        updateGodraysUniforms(godPass.uniforms, {
          camera, light: sun, lightCam: sun.shadow.camera, targets: godTargets,
          density: 0.00065, intensity: 0.55, farFade: 24, steps: 16,
        });
      }
      composer.render();
    } else {
      renderer.shadowMap.needsUpdate = !!((typeof stepping !== 'undefined' && stepping) || trans || shadowWarm > 0);
      if (shadowWarm > 0) shadowWarm--;
      renderer.render(scene, camera);
    }
  }

  const host=canvas.parentElement;
  const lostLabel=document.createElement('div');
  lostLabel.style.cssText='position:absolute;top:20%;left:50%;transform:translateX(-50%);z-index:4;padding:12px;background:#181b1e;color:#ffd0b6;text-align:center;pointer-events:none';
  lostLabel.textContent='Graphics memory exhausted. Waiting for WebGL recovery; reload this tab if it does not recover.';
  lostLabel.hidden=true;host.append(lostLabel);
  function handleLost(e){e.preventDefault();contextLost=true;if(raf)cancelAnimationFrame(raf);raf=0;canvas.style.visibility='hidden';lostLabel.hidden=!visible;}
  function handleRestore(){contextLost=false;canvas.style.visibility='';lostLabel.hidden=true;if(visible){rebuildEnvironment();shadowWarm=6;resize();if(!raf)raf=requestAnimationFrame(frame);}}
  canvas.addEventListener('webglcontextlost',handleLost);
  canvas.addEventListener('webglcontextrestored',handleRestore);
  function setVisible(v) {
    v=!!v;if(v===visible)return;
    visible=v;sleeping=!v;lostLabel.hidden=!v||!contextLost;
    if(v){
      if(contextLost)return;
      if(!scene.environment)rebuildEnvironment();
      shadowWarm=6;last=performance.now();resize();
      if(!raf)raf=requestAnimationFrame(frame);
    }else{
      if(raf)cancelAnimationFrame(raf);raf=0;
      if(!contextLost){composer?.setSize(1,1);renderer.setSize(1,1,false);}
      releaseMenuGPU(scene);envTarget?.dispose();envTarget=null;scene.environment=null;
    }
  }

  let showroomDisposed = false;
  function replaceOwnedCar(car) {
    if (!car.raw || !car.anchor || showroomDisposed) return;
    const choices = loadModularChoices(car.def.id), key = modularSelectionKey(choices);
    if (car.key === key) return;
    const fitted = assembleSidewaysCar(car.raw, choices);
    const mount = makeShowroomMount(THREE, car.raw.scene, car.anchor);
    mount.add(fitted);
    // Remove detached parts from selection, collision and room visibility lists.
    const old = new Set();
    car.grp.traverse(o => { if (o.isMesh) old.add(o); });
    for (const bucket of [colliders, carSide, trackSide]) {
      for (let i=bucket.length-1;i>=0;i--) if (old.has(bucket[i])) bucket.splice(i,1);
    }
    car.grp.clear();
    car.grp.add(mount);
    car.grp.updateWorldMatrix(true,true);
    fitted.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.visible = roomCar;
      carSide.push(o); colliders.push(o);
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m) continue;
        tuneShowroomTextures(m);
        if ('envMapIntensity' in m) m.envMapIntensity = 0.85;
      }
    });
    car.key = key;
    // Tag placement uses this car's actual geometry, not the discarded model.
    drawTags(); placeTags(); placeRing(); if(tagSp[car.def.id]) tagSp[car.def.id].visible = roomCar; shadowWarm = 6;
  }
  function refreshUpgrades(id) {
    for (const [key,car] of cars) if (!id || id===key) {
      try { replaceOwnedCar(car); } catch(e) { console.warn('[showroom] equipment update failed', key,e); }
    }
  }
  async function loadOwnedCars() {
    const all = [...cars.values()].map(async car => {
      try {
        if (!car.anchor) throw Error('Wheel anchor missing');
        car.raw = await loader.loadAsync(modularAssetURL(car.def.id));
        if (!showroomDisposed) replaceOwnedCar(car);
      } catch(e) {
        // Never put the fully upgraded baked car back as a fallback.
        console.error('[showroom] catalog load failed', car.def.id,e);
        const msg=document.getElementById('loadMsg');
        if(msg) msg.textContent='Car catalog unavailable: '+car.def.name+'. Check modular GLBs.';
      }
    });
    const result=await Promise.allSettled(all);
    const missing=CARS.filter(def=>!cars.get(def.id)?.key).map(def=>def.name);
    if(missing.length) {
      const error='Garage: '+missing.join(', ')+' could not load. Check console.';
      const label=document.getElementById('garageLoadState');
      if(label){label.hidden=false;label.textContent=error;}
      console.error('[Sideways]',error);
    }
    return result;
  }
  const api = {
    refreshUpgrades,
    garageAudit() { return { version: 4, cars: [...cars.values()].map(c=>({id:c.def.id,loaded:!!c.key,choices:loadModularChoices(c.def.id),bakedRemoved:true})) }; },
    setMods() { refreshUpgrades(); },
    getAim: () => aim,
    mode: () => mode,
    pos: () => ({ x: +player.x.toFixed(2), z: +player.z.toFixed(2), yaw: +player.yaw.toFixed(2), eye: +eyeY.toFixed(2), mode, track: STATION_ORDER[stationIdx] }),
    teleport: (x, z, yaw, pitch) => {
      if (typeof x === 'number') player.x = Math.max(FENCE.x0, Math.min(FENCE.x1, x));
      if (typeof z === 'number') player.z = Math.max(FENCE.z0, Math.min(FENCE.z1, z));
      if (typeof yaw === 'number') player.yaw = yaw;
      if (typeof pitch === 'number') player.pitch = pitch;
      const g = groundAt(player.x, player.z, eyeY + 0.5);
      if (g !== null && Math.abs(g - floorY) < 3) { floorY = g; eyeY = g + EYE; }
    },
    setSelectedCar(id) {
      if (!cars.has(id) || id === selectedId) return;
      selectedId = id;
      shadowWarm = 4; // tag/ring repaints move shadow-casting paint
      drawTags();
      placeRing();
      try { opts.onAim && opts.onAim(aim); } catch {}
    },
    setTrack(id) {
      const i = STATION_ORDER.indexOf(id);
      if (i < 0) return;
      stationIdx = i;
      if (mode === 'tracks' && !stepping && !trans) {
        shadowWarm = 4; // boards jump to the new dwell
        mixT = DWELL[stationIdx];
        applyMix();
      }
    },
    getTrack: () => STATION_ORDER[stationIdx],
    flyToTracks,
    jumpToTracks() {
      trans=null; stepping=false; bobAmp=0; impulse=0; slideShake=0;
      const sp=stationPose(); player.x=STATION_POS.x; player.z=STATION_POS.z;
      player.yaw=sp.yaw; player.pitch=sp.pitch;
      camera.position.copy(STATION_POS); camera.rotation.set(sp.pitch,sp.yaw,0);
      mixT=DWELL[stationIdx]; applyMix(); setMonitor(STATION_ORDER[stationIdx]);
      focusTarget=focusCur=FOCUS_D[stationIdx]||15.8; shadowWarm=6;
      fade.style.opacity='0'; setMode('tracks');
    },
    flyToCars,
    stepTrack,
    setQuality(q) {
      quality = (q === 'low' || q === 'med') ? q : 'high';
      resize();
    },
    setVisible,
    dispose() {
      showroomDisposed = true;
      setVisible(false);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', resize);
      try { fade.remove(); } catch {}
      canvas.removeEventListener('webglcontextlost',handleLost);canvas.removeEventListener('webglcontextrestored',handleRestore);lostLabel.remove();envTarget?.dispose();composer?.dispose();renderer.dispose();
    },
  };
  try { window.__showroom = api; } catch {}
  if (!opts.trackOnly) await loadOwnedCars();
  console.info("[Sideways] showroom v4", api.garageAudit());
  return api;
}
