import {collectE46Lights} from './e46Lights.js';
import {splitChevelleGlass} from './chevelleGlass.js';
import {releaseMenuGPU} from './menuGpu.js';
import * as road95 from './ground95.js';
import { assembleSidewaysCar, loadModularChoices, modularSelectionKey, modularAssetURL } from './modularCars.js';
import { createRoadsideGrass, harunaTerrainMaterial } from './grass95.js';
import { captureRenderPose, sampleRenderPose } from './motion95.js';
import {prepareContacts,plantLibrary} from './contacts.js';
import {makeRainSurface} from './rainSurface.js';
import {rainVertex, rainFragment} from './typhoonRain.js';
// Orthographic 3D presentation for SIDEWAYS DRIFT. (Phase 1 of the 3D migration.)
//
// CONTRACT: this file is presentation only. It READS authoritative 2D sim state
// (car.xPos/yPos/angle/driftAngle, zones, track art, tire/smoke pools, zoom)
// and draws it with three.js. It NEVER writes physics fields, never steps the
// sim, never changes tuning. See src/sim-doc.md.
//
// Mapping (verified against the 2D view):
//   world (x, y2d, 4096-space)  ->  three (x, 0, y2d)      (north = -Z)
//   visual heading phi = (angle + driftAngle) in deg, 0 = north, clockwise+
//   Hoonicorn GLB nose faces +Z  ->  model.rotation.y = PI - phiRad
// Ground art uses the same images as the 2D map (identical layout, no drift).
//
// Usage (wired in main.js, branched in game.js render()):
//   const v = await createView3D({ canvas, onFail });
//   v.setTrack(track, mapCanvas);   // mapCanvas = game.mapCv (top-down art)
//   v.setZoom(z);
//   game.view3d = v;                 // game.render() calls v.draw(game), else 2D
//   v.resize(); v.dispose();

import * as THREE from 'https://esm.sh/three@0.187.0';
import { Reflector } from 'https://esm.sh/three@0.187.0/examples/jsm/objects/Reflector.js';
import { GLTFLoader } from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/DRACOLoader.js';
import { EffectComposer } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'https://esm.sh/three@0.187.0/examples/jsm/postprocessing/OutputPass.js';
import { GodraysShader, makeGodraysTargets, renderGodraysDepth, updateGodraysUniforms } from './godrays.js';
import { ActionCameraShader } from './actionCamera.js';
import { createWeatherVolume } from './weatherVolume.js';
import { mountLevinMods, setLevinModsVisible, captureCarStaged, LEVIN_MODS } from './levin.js';
import { castCameraRay, setWheelRadiusM } from './physics.js';
import { qualityCaps, fitPixelRatioCap } from './hardware.js';
import { weatherProfile } from './weather.js';
// Exact ground contact: raycast the real track meshes (BVH) instead of the
// blurred 12u heightfield splat. The splat reads decal/line layers as ground
// (max-wins) and ramps sharp curb steps over ~30wu of blur — so the car
// floats on paint in some spots and ramps curbs in others. BVH hits the
// rendered triangles exactly: every tire, every track, every spot.
import { MeshBVH, acceleratedRaycast } from 'https://esm.sh/three-mesh-bvh@0.10.0?deps=three@0.187.0';
try {
  if (THREE.Mesh.prototype.raycast !== acceleratedRaycast) {
    THREE.Mesh.prototype.raycast = acceleratedRaycast;
  }
} catch {}

const WORLD = 4096;
const CAR_LEN = 34; // sim car height; model scaled to match (was 50 — car read ~40% of road width, now ~28%)
const MARK_MAX = 1024;
const SMOKE_MAX = 48;

export async function createView3D(opts) {
  const { canvas } = opts;
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', // captures stay readable
    });
  } catch (e) {
    // Same constrained-GPU retry as the showroom: cheap context or clean fail
    // so main.js can fall back to 2D instead of an unhandled rejection.
    try {
      renderer = new THREE.WebGLRenderer({
        canvas, antialias: false, preserveDrawingBuffer: false, stencil: false, powerPreference: 'low-power',
      });
    } catch (e2) {
      throw new Error('WebGL unavailable: close other tabs/windows, enable hardware acceleration, then reload. (' + (e2 && e2.message ? e2.message : 'context creation failed') + ')');
    }
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // texture sharpness: max anisotropic filtering on every texture we upload
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const ANISO = Math.min(16, maxAniso);
  function anisoTex(t) { if (t && t.isTexture) t.anisotropy = ANISO; return t; }

  const scene = new THREE.Scene();
  // flat background color stays as the fallback the ortho top camera sees
  // (its far plane clips the sky dome); perspective views see the dome.
  scene.background = new THREE.Color(0x0c130c);

  // ---- sky: gradient dome + exponential fog + sun/hemi, day & night ----
  // Day used to be murky green ("poison gas") — now a clean blue sky; night
  // is a dark moonlit rig (headlights, brake glow, stadium spots carry it).
  const DAY = {
    top: 0x2f6fd0, mid: 0xc4d9e6, bot: 0x27312a, fog: 0xb9cdd8, fogD: 0.00016,
    hemiSky: 0xbcd6ff, hemiGnd: 0x51604a, hemiI: 1.1,
    sun: 0xfff1d6, sunI: 2.4, expo: 1.15,
  };
  const DAY_BASE = { ...DAY };
  const NIGHT = {
    top: 0x04070f, mid: 0x0d1728, bot: 0x020304, fog: 0x101c30, fogD: 0.00026,
    hemiSky: 0x1a2438, hemiGnd: 0x030507, hemiI: 0.45,
    sun: 0xa8c0ff, sunI: 1.0, expo: 1.0,
  };
  let timeOfDayPreset = (opts && ['day', 'dawn', 'sunset', 'night'].includes(opts.timeOfDay))
    ? opts.timeOfDay : ((opts && opts.night) ? 'night' : 'day');
  let isNight = timeOfDayPreset === 'night';
  // ---- user-tunable night lighting (LIGHTING panel in the tune modal) ----
  // Every intensity in the night rig reads from here, so the owner can dial
  // the washed-out-shadow tradeoff themselves: ambient fill (hemi) is what
  // lifts shadowed surfaces toward grey — drop `amb` for ink-black shadows,
  // raise `moon` to keep lit asphalt readable. Persisted in settings.light.
  const LIGHT_DEFAULTS = {
    moon: 1.0, amb: 0.45, expo: 1.0, shadows: 1, fog: 0.00026,
    head: 2000, cone: 0.6, stad: 1200,
    floods: 1, beam: 0.16, glow: 0.3, lamp: 3,
    bloom: 0.35, bloomT: 1.6, brake: 4, brakeIdle: 0.7,
  };
  let light = { ...LIGHT_DEFAULTS };
  if (opts && opts.light && typeof opts.light === 'object') {
    for (const k of Object.keys(LIGHT_DEFAULTS)) {
      const v = Number(opts.light[k]);
      if (Number.isFinite(v)) light[k] = v;
    }
  }
  // ---- sky: per-track Polyhaven panorama domes (CC0, files in src/sky/) ----
  // The old procedural gradient dome + green haze-wall backdrop are gone:
  // each track gets its own real 360° sky (equirect JPG on the same
  // camera-following 3500 dome). MeshBasicMaterial ignores scene lights, so
  // day/night is a material-color dim; fog:false is load-bearing (fog would
  // flatten the whole panorama to the fog color). toneMapped stays on so
  // ACES grades the photo like the rest of the scene. Fog + skirt tint
  // follow each panorama's horizon haze so the ground melts into it.
  // SUN_ALIGN: three SphereGeometry maps u around the equator as
  // x=-cos(2PI u), z=+sin(2PI u), so a world dir shows at
  // u = atan2(dz,-dx)/2PI; SUN_DIR lands at u≈0.4477 and offset.x =
  // sunU - 0.4477 rotates each photo's recorded sun onto the rig sun,
  // keeping the lens flare + god rays glued to the visible sun.
  const SUN_U = 0.4477;
  const SKYBOX = {
    sideways: { url: 'src/sky/kloofendal-2k.jpg', sunU: 0.5962, haze: 0x9a9d9c, name: 'Kloofendal' },
    backwoods: { url: 'src/sky/misty-pines-2k.jpg', sunU: 0.1006, haze: 0xabac99, name: 'Misty Pines' },
    race: { url: 'src/sky/green-point-park-2k.jpg', sunU: 0.5825, haze: 0x94967f, name: 'Green Point Park' },
    short: { url: 'src/sky/umhlanga-sunrise-2k.jpg', sunU: 0.6001, haze: 0xb3aca8, name: 'Umhlanga' },
    japanese: { url: 'src/sky/green-point-park-2k.jpg', sunU: 0.5825, haze: 0x94967f, name: 'Green Point Park' },
  };
  const SKY_NIGHT_DIM = 0x232b3d; // moonlit blue dim (multiplies the panorama)
  let weatherMode = (opts && ['clear', 'damp', 'rain', 'storm'].includes(opts.weather)) ? opts.weather : 'clear';
  let weatherStormTarget = weatherMode === 'storm' ? 1 : (weatherMode === 'rain' ? 0.62 : (weatherMode === 'damp' ? 0.18 : 0));
  const windLevel = { value: weatherProfile(weatherMode).wind };
  let windTarget = windLevel.value;
  const roadWeatherMats = new Set();
  const DAY_PRESETS = {
    day: {},
    dawn: { fog: 0xb5a9ae, fogD: 0.00020, hemiSky: 0xa8b8d0, hemiGnd: 0x51463e, hemiI: 0.92, sun: 0xffb98f, sunI: 1.35, expo: 1.02 },
    sunset: { fog: 0xc8a391, fogD: 0.00021, hemiSky: 0xd2a994, hemiGnd: 0x554235, hemiI: 0.90, sun: 0xffa35f, sunI: 1.65, expo: 1.04 },
  };
  function timeSkyTint() {
    if (timeOfDayPreset === 'night') return SKY_NIGHT_DIM;
    if (timeOfDayPreset === 'dawn') return 0xe3e7f0;
    if (timeOfDayPreset === 'sunset') return 0xffe5d3;
    return 0xffffff;
  }
  function timeFogColor(base) {
    if (timeOfDayPreset !== 'dawn' && timeOfDayPreset !== 'sunset') return base;
    const tint = new THREE.Color(timeOfDayPreset === 'dawn' ? 0xc6b8c3 : 0xe2ad8e);
    return new THREE.Color(base).lerp(tint, timeOfDayPreset === 'dawn' ? 0.30 : 0.38).getHex();
  }
  function timeSkirtColor(base) {
    if (timeOfDayPreset !== 'dawn' && timeOfDayPreset !== 'sunset') return base;
    return new THREE.Color(base).lerp(new THREE.Color(timeOfDayPreset === 'dawn' ? 0x625357 : 0x694738), 0.28).getHex();
  }
  const skyDomeMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  skyDomeMat.color.setHex(0x9fc0e0); // flat loading sky until a panorama arrives
  let fogDayHex = DAY.fog, skirtDayHex = 0x1d3018, skyKey = null;
  const _hazeC = new THREE.Color();
  const skyLoader = new THREE.TextureLoader();
  const skyTexCache = new Map(); // url -> Texture (load-once, shared across tracks)
  function skyLoad(key) {
    const spec = SKYBOX[key];
    if (!spec) return Promise.resolve(null);
    const hit = skyTexCache.get(spec.url);
    if (hit) return hit.isTexture ? Promise.resolve(hit) : hit; // cache holds textures AND pending loads — always hand back a promise
    const p = skyLoader.loadAsync(spec.url).then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      skyTexCache.set(spec.url, tex);
      return tex;
    }).catch((err) => {
      try { console.warn('[sky] panorama failed: ' + spec.url, err); } catch {}
      // don't poison the cache: a later setTrack retries the download
      if (skyTexCache.get(spec.url) === p) skyTexCache.delete(spec.url);
      return null;
    });
    skyTexCache.set(spec.url, p);
    return p;
  }
  function applySky(id) {
    const key = SKYBOX[id] ? id : 'sideways';
    const spec = SKYBOX[key];
    skyKey = key;
    // horizon-haze match: fog a touch lighter than the photo band, skirt dark ground-haze
    _hazeC.setHex(spec.haze);
    fogDayHex = new THREE.Color(_hazeC).lerp(new THREE.Color(0xffffff), 0.12).getHex();
    skirtDayHex = new THREE.Color(_hazeC).multiplyScalar(0.30).getHex();
    if (!isNight) {
      scene.fog.color.setHex(timeFogColor(fogDayHex));
      try { skirt.material.color.setHex(timeSkirtColor(skirtDayHex)); } catch {}
    }
    skyLoad(key).then((tex) => {
      if (!tex || skyKey !== key) return; // superseded by a newer track
      tex.offset.x = spec.sunU - SUN_U;
      if (skyDomeMat.map !== tex) {
        skyDomeMat.map = tex;
        skyDomeMat.needsUpdate = true;
      }
      skyDomeMat.color.setHex(timeSkyTint());
      // per-map cloud character: Backwoods hangs heavy, Raceway stays open
      try { cloudUni.uCover.value = CLOUD_COVER[key] || 0.44; } catch {}
      bakeEnv(); // reflections follow the new sky
    });
  }
  // Depth precision: the old 30000-radius dome + far 200000 + near 5 gave the
  // depth buffer ~5u of slop at chase distance — clip ribbons (0.6–3u above
  // road) z-fought and flashed. Smaller dome + tighter far/near = stable.
  // The dome must ALSO fit inside the mesh-track far plane (16000 — set in
  // loadTrackMesh/setTrack): the old 15000 dome was clipped on every mesh
  // track. 3500 rides the camera (copied every frame) so it stays centered
  // + inside far on any track.
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3500, 24, 12), skyDomeMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);
  // Skies load on demand in applySky (drive's setTrack): only the driven
  // track's panorama downloads + decodes — the other four wait until chosen.
  // The flat loading-sky color above covers the gap, then pops in like art.
  scene.fog = new THREE.FogExp2(DAY.fog, DAY.fogD);
  const weatherFogBase = new THREE.Color();
  const weatherFogStorm = new THREE.Color(0x55595c);
  const weatherFogTarget = new THREE.Color();
  // image-based lighting baked from that same sky (reflections only — the
  // baked-art ground is MeshBasicMaterial and ignores the environment).
  // Re-baked on every day/night switch so reflections follow the sky.
  const pmrem = new THREE.PMREMGenerator(renderer);
  let bakedEnv = null, environmentTarget = null, bakedSky = null, bakedTint = null;
  function bakeEnv() {
    const tint=timeSkyTint();
    if (environmentTarget && bakedSky===skyDomeMat.map && bakedTint===tint) return;
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(skyDome.geometry, skyDomeMat));
    const old = environmentTarget;
    environmentTarget = pmrem.fromScene(es, 0.04, 1, 30000);
    bakedSky=skyDomeMat.map; bakedTint=tint;
    bakedEnv = environmentTarget.texture;
    scene.environment = bakedEnv;
    if (old) old.dispose();
  }
  bakeEnv();

  // Flat, cheap lighting: art is pre-shaded, model gets hemi + key light.
  const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGnd, DAY.hemiI);
  scene.add(hemi);
  // Fixed world-space sun/moon direction. The shadow light keeps a
  // car-following POSITION (tight frustum = crisp shadows) with this exact
  // constant offset, so the light vector — and the sky disc + flare reading
  // it — never translates with driving. Turning the camera still sweeps the
  // disc across the sky, which is correct: the sun is at infinity, so
  // rotation moves it but translation must not.
  const SUN_DIR = new THREE.Vector3(880, 380, 300).normalize();
  const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunI);
  // Low, raking sun (~22 deg): visible in-frame on crests so the god rays,
  // the disc and the flare all read from the same source. High noon would
  // hide the sun above the chase cam and flatten every shadow.
  sun.position.set(880, 380, 300);
  // Shadow coverage is camera-relative (fixed for every pinned shot).
  // Snap in light-space to whole texels to prevent subpixel swimming.
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -170; sun.shadow.camera.right = 170;
  sun.shadow.camera.top = 170; sun.shadow.camera.bottom = -170;
  sun.shadow.camera.near = 50; sun.shadow.camera.far = 2600;
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 2.0;
  scene.add(sun);
  scene.add(sun.target);
  const shadowDir=new THREE.Vector3(880,380,300).normalize();
  const shadowRight=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),shadowDir).normalize();
  const shadowUp=new THREE.Vector3().crossVectors(shadowDir,shadowRight).normalize();
  const shadowEye=new THREE.Vector3(),shadowForward=new THREE.Vector3(),shadowAnchor=new THREE.Vector3();
  // Smooth the border of the orthographic shadow map (rather than let
  // an advancing shadow frustum switch an entire patch of road on/off).
  // The installed Three r187 PCF/VSM/basic branches use this exact return.
  const chunk=THREE.ShaderChunk.shadowmap_pars_fragment;
  if(chunk && !chunk.includes('sidewaysBorderFade')){
    THREE.ShaderChunk.shadowmap_pars_fragment=chunk.replace(
      /return mix\( 1\.0, shadow, shadowIntensity \);/g,
      (line,offset)=>{
        // Point/spot sampling functions below the standard getShadow()
        // variants must keep their existing cube-map semantics.
        if(offset>chunk.indexOf('float getPointShadow(')&&chunk.includes('float getPointShadow('))return line;
        return 'float sidewaysBorderFade = smoothstep(0.0, 0.12, min(min(shadowCoord.x,1.0-shadowCoord.x),min(shadowCoord.y,1.0-shadowCoord.y)));\nreturn mix( 1.0, shadow, shadowIntensity * sidewaysBorderFade );';
      }
    );
  }
  function updateSunShadow(replay, groundY){
    const fixed = replay ? replay.shot > 0 : cameraControl.mode==='pinned';
    const fly = !replay && cameraControl.mode==='fly';
    camP.getWorldPosition(shadowEye);camP.getWorldDirection(shadowForward);
    // Wide, fixed coverage of a camera's foreground AND background. Chase
    // coverage is smaller to preserve detailed car shadows at 4096px.
    const half=(fixed?115:fly?95:66)*CAM_S;
    const lead=(fixed?42:fly?35:24)*CAM_S;
    shadowAnchor.copy(shadowEye).addScaledVector(shadowForward,lead);
    // Fixed shots must never inherit the passing car's elevation.
    if(!fixed&&!fly)shadowAnchor.y=groundY;
    const texel=2*half/sun.shadow.mapSize.x;
    const x=shadowAnchor.dot(shadowRight),y=shadowAnchor.dot(shadowUp);
    shadowAnchor.addScaledVector(shadowRight,Math.round(x/texel)*texel-x);
    shadowAnchor.addScaledVector(shadowUp,Math.round(y/texel)*texel-y);
    sun.target.position.copy(shadowAnchor);
    sun.position.copy(shadowAnchor).addScaledVector(shadowDir,260*CAM_S);
    const sc=sun.shadow.camera;
    if(sc.right!==half || sc.far!==520*CAM_S){
      sc.left=-half;sc.right=half;sc.top=half;sc.bottom=-half;
      sc.near=.5*CAM_S;sc.far=520*CAM_S;sc.updateProjectionMatrix();
    }
    sun.shadow.normalBias=.075*CAM_S;
    sun.shadow.radius=1.5;
    sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
    // God rays use the shadow camera BEFORE the main renderer's shadow pass.
    sun.shadow.updateMatrices(sun);
  }

  // ---- source glare: tight glow + hot core + one thin anamorphic streak ----
  // (Mid-screen ghost discs used to float across the sky reading as
  // bulbs/moons — deleted; the real sun/moon billboards own the sky now.)
  // Plain additive sprites riding the rig SUN_DIR (translation-stable like
  // the discs: only camera rotation sweeps them, as at infinity). Deliberately
  // NOT three's Lensflare: its 16x16 occlusion readback (copyFramebufferTo-
  // Texture from the composer's MSAA target) fails and leaves a black block
  // stamped on the sun — the "square sun" bug. Sprites need no readback and
  // hide from the god-ray depth prepass via the generic depthWrite:false rule.
  function flareTexture(kind, size) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    if (kind === 'glow') {
      // A lens-source glint with directional spikes and a small hot core.
      // Avoid the broad filled discs that previously read as floating rings.
      const img = c.createImageData(size, size), d = img.data, half = size * 0.5;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const dx = (x + 0.5 - half) / half, dy = (y + 0.5 - half) / half;
        const r2 = dx * dx + dy * dy;
        const core = 0.90 * Math.exp(-r2 * 150);
        const veil = 0.055 * Math.exp(-r2 * 10);
        const horizontal = 0.56 * Math.exp(-dy * dy * 1500) * Math.exp(-dx * dx * 2.4);
        const vertical = 0.20 * Math.exp(-dx * dx * 1500) * Math.exp(-dy * dy * 3.0);
        const diag = 0.07 * (Math.exp(-Math.pow(dy - dx * 0.48, 2) * 950) + Math.exp(-Math.pow(dy + dx * 0.48, 2) * 950)) * Math.exp(-r2 * 1.4);
        const edge = Math.max(Math.abs(dx), Math.abs(dy));
        const a = Math.min(1, (core + veil + horizontal + vertical + diag) * (1 - Math.pow(edge, 8)));
        const i = (y * size + x) * 4;
        d[i] = 255; d[i + 1] = 250; d[i + 2] = 238; d[i + 3] = Math.round(a * 255);
      }
      c.putImageData(img, 0, 0);
    } else if (kind === 'ghost') {
      // coated-optics ghost: faint filled disc with a soft brighter rim
      const g = c.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.16)');
      g.addColorStop(0.85, 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    } else { // streak: thin horizontal anamorphic bar
      const g = c.createLinearGradient(0, 0, size, 0);
      g.addColorStop(0, 'rgba(255,244,226,0)');
      g.addColorStop(0.5, 'rgba(255,250,240,0.5)');
      g.addColorStop(1, 'rgba(255,244,226,0)');
      c.fillStyle = g;
      c.fillRect(0, size*0.47, size, size*0.06);
      const v = c.createLinearGradient(0, 0, 0, size);
      v.addColorStop(0, 'rgba(255,244,226,0)');
      v.addColorStop(0.5, 'rgba(255,250,240,0.3)');
      v.addColorStop(1, 'rgba(255,244,226,0)');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = v;
      c.fillRect(0, 0, size, size);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function flareSprite(map, scale, color) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map, transparent: true, depthWrite: false, fog: false,
      blending: THREE.AdditiveBlending, color,
    }));
    sp.scale.setScalar(scale);
    sp.renderOrder = 2; // over the discs, under the clouds (clouds dim it)
    scene.add(sp);
    return sp;
  }
  // veiling glare + hot core + one restrained streak, all at the source
  const flareSrc = {
    elHalo: flareSprite(flareTexture('glow', 256), 150, new THREE.Color(0.55, 0.48, 0.38)),
    elCore: flareSprite(flareTexture('glow', 128), 60, new THREE.Color(1.0, 0.97, 0.90)),
    elStreak: flareSprite(flareTexture('streak', 256), 190, new THREE.Color(0.30, 0.28, 0.25)),
  };
  // per-frame cloud dimming scales these (captured again on every setNight)
  const flareBase = {
    halo: new THREE.Color(0.55, 0.48, 0.38),
    core: new THREE.Color(1.0, 0.97, 0.90),
    streak: new THREE.Color(0.30, 0.28, 0.25),
  };
  // ---- sun + moon discs: real celestial bodies, not bulb-dots ----
  // The old mid-screen flare ghosts (small translucent circles strung along
  // the sun->center axis) read as floating bulbs/moons, so they are gone:
  // only source glare (halo + core + streak) stays. The bodies themselves
  // are big billboards on the rig SUN_DIR (~4-6 deg across — an order of
  // magnitude larger than any lamp), sun by day, cratered moon by night.
  function discTexture(kind) {
    const S = 256;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    if (kind === 'sun') {
      const grad = g.createRadialGradient(S/2, S/2, S*0.1, S/2, S/2, S*0.5);
      grad.addColorStop(0, 'rgba(255,252,244,1)');
      grad.addColorStop(0.82, 'rgba(255,240,210,1)');
      grad.addColorStop(0.94, 'rgba(255,220,170,0.55)');
      grad.addColorStop(1, 'rgba(255,210,150,0)');
      g.fillStyle = grad; g.fillRect(0, 0, S, S);
    } else {
      const base = g.createRadialGradient(S*0.42, S*0.42, S*0.1, S/2, S/2, S*0.5);
      base.addColorStop(0, '#f4f1e4');
      base.addColorStop(0.8, '#d9d5c2');
      base.addColorStop(0.93, '#b9b5a2');
      base.addColorStop(1, 'rgba(180,176,160,0)');
      g.fillStyle = base;
      g.beginPath(); g.arc(S/2, S/2, S*0.47, 0, 7); g.fill();
      g.save();
      g.beginPath(); g.arc(S/2, S/2, S*0.47, 0, 7); g.clip();
      g.fillStyle = 'rgba(150,146,132,0.55)';
      const blobs = [[0.40,0.42,0.10],[0.58,0.55,0.13],[0.52,0.36,0.07],[0.63,0.40,0.06],[0.44,0.62,0.08]];
      for (const [bx, by, br] of blobs) { g.beginPath(); g.arc(S*bx, S*by, S*br, 0, 7); g.fill(); }
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: discTexture('sun'), transparent: true, depthWrite: false, fog: false,
    color: new THREE.Color(2.4, 2.1, 1.75),
  }));
  sunSpr.scale.setScalar(230);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: discTexture('moon'), transparent: true, depthWrite: false, fog: false,
    // near-1.0 gain: the maria survive instead of blowing out to a white
    // blob under the flare core stacked on top.
    color: new THREE.Color(1.12, 1.18, 1.32),
  }));
  moonSpr.scale.setScalar(300);
  sunSpr.visible = !isNight; moonSpr.visible = isNight;
  scene.add(sunSpr, moonSpr);
  sunSpr.renderOrder = 1; moonSpr.renderOrder = 1;

  // ---- clouds: one procedural dome on every map, day and night ----
  // A camera-following BackSide sphere (r=2800: inside the sun/moon
  // billboards at 3000 so puffs visibly cross the discs, outside everything
  // else) with analytic fronts + FBM detail scrolling on the wind. The big
  // fronts are CLOSED-FORM sines shared verbatim with cloudCoverAtSun()
  // below (constants interpolated into the GLSL so they can't drift apart):
  // the same phase that piles cloud over the sun on screen is what dims the
  // sun/hemi/flare and swells the god rays that frame. FBM detail is visual
  // texture only. depthWrite:false keeps it out of the god-ray depth prepass
  // (which hides every depthWrite:false object as phantom-occluder hygiene),
  // and the alpha fades to zero at the horizon so the ground seal never pops.
  const CLOUD_COVER = { sideways: 0.44, backwoods: 0.56, race: 0.40, short: 0.42, japanese: 0.42 };
  const cloudUni = {
    uTime: { value: 0 },
    uCover: { value: 0.44 },
    uNight: { value: isNight ? 1 : 0 },
    uSunDir: { value: SUN_DIR.clone() },
    uStorm: { value: weatherStormTarget },
    uFlash: { value: 0 },
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUni,
    transparent: true, depthWrite: false, fog: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = clip.xyww; }',
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uCover;',
      'uniform float uNight;',
      'uniform vec3 uSunDir;',
      'uniform float uStorm; uniform float uFlash;',
      'varying vec3 vDir;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',
      'float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'float fbm(vec2 p){ float a = 0.5; float s = 0.0; for(int i = 0; i < 4; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; } return s; }',
      'void main(){',
      '  vec3 d = normalize(vDir);',
      '  vec2 sky = d.xz / (1.0 + abs(d.y));',
      '  float t = uTime;',
      '  vec2 drift = vec2(t*.0018,t*.0048);',
      '  float clouds = fbm(sky*4.3 - drift);',
      '  float over = clamp(uStorm,0.,1.);',
      '  float cover = smoothstep(uCover-.14,uCover+.28,clouds);',
      '  float haze = smoothstep(-.16,.2,d.y);',
      '  vec3 fair = mix(vec3(.48,.52,.57),vec3(.87,.91,.96),clouds)*mix(1.,.13,uNight);',
      '  vec3 wet = mix(vec3(.032,.034,.038),vec3(.14,.145,.15),clouds)*mix(1.,.43,uNight);',
      '  vec3 col = mix(fair,wet,over) + vec3(.68,.76,.94)*uFlash*(.23+.76*clouds);',
      '  gl_FragColor=vec4(col,mix(cover*haze,mix(.88,1.,haze),over));',
      '}',
    ].join('\n'),
  });
  const cloudDome = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 16), cloudMat);
  cloudDome.frustumCulled = false;
  cloudDome.renderOrder = 5; // after the sun/moon sprites: puffs cover the discs
  scene.add(cloudDome);
  let lastCoverSun = 0; // 0..1 analytic cover over the sun dir (drives dim + rays)
  function cloudCoverAtSun() {
    return Math.min(1, .32 + .6*cloudUni.uStorm.value);
  }

  // ---- camera: ONE smoothed chase rig (the only camera — no angles/modes).
  // Driven by a blend of the Rapier body's rotation() forward and its
  // linvel() direction (sim velocity/heading fallback when Rapier is
  // unavailable). Runs every rendered frame on the INTERPOLATED visual pose
  // (see draw), so a 60Hz sim stays smooth on 120Hz+ displays. The camera
  // never bolts to the body: yaw, position, look point and FOV all ride on
  // frame-rate-independent exponential damping. Reads only — nothing here
  // feeds back into the sim.
  const camP = new THREE.PerspectiveCamera(62, 1, 2, 40000);
  const cameraWorldPos = new THREE.Vector3();
  let CAM_S = 8; // active track's world units per meter
  let metricTrack = false; // local imports already encode physical scale in CAM_S
  // Rain volume and depth test mirror the standalone's world-space field.
  let rainSeedState = 0x6d2b79f5;
  const rainRand = () => { rainSeedState = (rainSeedState * 1664525 + 1013904223) >>> 0; return rainSeedState / 4294967296; };
  const rainLightRefs = [];
  let rainVolumePass = null;
  const rainForward = new THREE.Vector3(), rainToLamp = new THREE.Vector3();
  const rainCameraWorldPos = new THREE.Vector3();
  const rainLampTarget = new THREE.Vector3();
  const rainLampSlots = new Array(8);
  const rainLampDistances = new Float64Array(8);
  // Two tiled fields use the terminal's shutter-tail construction in world metres.
  const previousRainVP = new THREE.Matrix4();
  const currentRainVP = new THREE.Matrix4();
  const previousRainEye = new THREE.Vector3(Infinity, 0, 0);
  function rainDeck(count, span, height) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.setIndex(quad.index); geo.setAttribute('position', quad.attributes.position);
    geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(Float32Array.from({length: count*4}, rainRand), 4));
    const uniforms = {
      rainSurfaceDepth:{value:rainSurface.depth}, rainSurfaceProjection:{value:rainSurface.projection},
      uBox: {value: new THREE.Vector3(span,height,span)}, uFar: {value: span/2},
      uOut: {value: new THREE.Vector2()}, uCam: {value: new THREE.Vector3()},
      uPrevVP: {value: new THREE.Matrix4()}, uWindV: {value: new THREE.Vector3()}, uWindTravel: {value: new THREE.Vector3()},
      uAmbient: {value: new THREE.Vector3()}, units: {value: 8}, uTime: {value: 0},
      uShutter: {value: 1/30}, uFlash: {value: 0}, uRain: {value: 0}, uLCount: {value: 0},
      lamps: {value: []}, dirs: {value: []}, colors: {value: []}, powers: {value: []}, cones: {value: []},
    };
    const mat = new THREE.ShaderMaterial({uniforms, vertexShader:rainVertex, fragmentShader:rainFragment,
      transparent:true, side:THREE.DoubleSide, forceSinglePass:true, depthWrite:false, blending:THREE.AdditiveBlending});
    const mesh = new THREE.Mesh(geo,mat);
    mesh.frustumCulled=false; mesh.visible=false; mesh.renderOrder=7; scene.add(mesh);
    return {mesh, uniforms, count};
  }
  const rainSurface = makeRainSurface(THREE,renderer,scene);
  const rainDecks = [rainDeck(22000,9,7),rainDeck(20000,34,24)];
  const prevailingWind = new THREE.Vector3(4.5, 0, 12.45);
  let rainElapsed = 0;
  function updateRain(dt, carSpeed) {
    if (!rainVolumePass) return;
    rainElapsed += dt;
    const U = rainVolumePass.uniforms;
    const profile = weatherProfile(weatherMode);
    const gust = 1 + 0.18 * Math.sin(rainElapsed * 0.31) + 0.08 * Math.sin(rainElapsed * 0.83);
    const wind = profile.wind * gust;
    const wx = wind * prevailingWind.x, wz = wind * prevailingWind.z;
    U.uTime.value = rainElapsed;
    U.uFrame.value += 1;
    U.uScale.value = CAM_S;
    U.uWindV.value.set(wx, 0, wz);
    U.uWindTravel.value.addScaledVector(U.uWindV.value, dt);
    U.uRainV.value.set(wx, -9, wz);
    U.uRainDir.value.copy(U.uRainV.value).normalize();
    U.uDensity.value = profile.rainRate > 0 ? 0.0045 * profile.rainRate * (weatherMode === 'storm' ? 1.5 : 1) : 0;
    U.uFlash.value = lightningPower;
    U.uEnginePos.value.copy(carGroup.position).divideScalar(CAM_S);
    U.uHeat.value = Math.min(1, 0.23 + carSpeed * 0.075);
    U.uSteps.value = quality === 'low' ? 6 : (quality === 'med' ? 8 : 12);
    U.uAmbient.value.setRGB(isNight ? 0.018 : 0.09, isNight ? 0.019 : 0.095, isNight ? 0.021 : 0.10);
    camP.updateMatrixWorld();
    U.uProjInv.value.copy(camP.projectionMatrixInverse);
    U.uCamWorld.value.copy(camP.matrixWorld);
    U.uViewProj.value.multiplyMatrices(camP.projectionMatrix, camP.matrixWorldInverse);
    camP.getWorldPosition(U.uCamPos.value);
    if (profile.rainRate > 0 && trackGroup?.visible) {
      rainSurface.update(U.uCamPos.value,U.uRainV.value,CAM_S);
      rainSurface.updateRipples(rainElapsed);
    }
    const lampPositions = U.uLampPos.value, lampDirections = U.uLampDir.value;
    const lampColors = U.uLampColor.value, lampPowers = U.uLampPower.value, lampCosines = U.uLampCos.value;
    camP.getWorldDirection(rainForward);
    rainLampSlots.fill(null);
    rainLampDistances.fill(Infinity);
    for (const lamp of rainLightRefs) {
      if (!lamp.visible && !lamp.userData?.hasOwnProperty("lampIdx")) continue;
      lamp.getWorldPosition(rainCameraWorldPos);
      rainToLamp.subVectors(rainCameraWorldPos,U.uCamPos.value);
      const d2 = rainToLamp.lengthSq() * (rainToLamp.dot(rainForward) < 0 ? 6 : 1);
      for (let slot = 0; slot < rainLampSlots.length; slot++) {
        if (d2 >= rainLampDistances[slot]) continue;
        for (let move = rainLampSlots.length - 1; move > slot; move--) {
          rainLampSlots[move] = rainLampSlots[move - 1];
          rainLampDistances[move] = rainLampDistances[move - 1];
        }
        rainLampSlots[slot] = lamp;
        rainLampDistances[slot] = d2;
        break;
      }
    }
    lampPowers.fill(0);
    let lampCount = 0;
    for (let li = 0; li < rainLampSlots.length; li++) {
      const lamp = rainLampSlots[li];
      if (!lamp) continue;
      lamp.getWorldPosition(rainCameraWorldPos);
      lampPositions[li].copy(rainCameraWorldPos).multiplyScalar(1 / CAM_S);
      lamp.target.getWorldPosition(rainLampTarget);
      lampDirections[li].copy(rainLampTarget).sub(rainCameraWorldPos).normalize();
      lampColors[li].copy(lamp.color);
      const headlight = lamp === headL || lamp === headR;
      const gain = headlight ? light.head / 2000 : light.stad / 1200;
      lampPowers[li] = gain * (headlight ? 420 : lamp.color.b > lamp.color.r ? 18000 : 62000);
      lampCosines[li] = Math.cos(headlight ? lamp.angle : Math.max(lamp.angle, 1.05));
      lampCount++;
    }
    currentRainVP.multiplyMatrices(camP.projectionMatrix, camP.matrixWorldInverse);
    if (previousRainEye.distanceTo(U.uCamPos.value) > CAM_S * 4) previousRainVP.copy(currentRainVP);
    for (const deck of rainDecks) {
      deck.mesh.visible = profile.rainRate > 0 && !!trackGroup?.visible;
      deck.mesh.geometry.instanceCount = Math.floor(deck.count * (quality === 'low' ? 0.32 : quality === 'med' ? 0.65 : 1));
      const u = deck.uniforms;
      renderer.getDrawingBufferSize(u.uOut.value);
      u.uCam.value.copy(U.uCamPos.value).divideScalar(CAM_S);
      u.uPrevVP.value.copy(previousRainVP);
      u.uWindV.value.copy(U.uWindV.value);
      u.uWindTravel.value.copy(U.uWindTravel.value);
      u.units.value = CAM_S; u.uTime.value = rainElapsed;
      u.uFlash.value = lightningPower; u.uRain.value = profile.rainRate;
      u.uAmbient.value.setScalar(isNight ? 0.65 : 1.1);
      u.lamps.value = lampPositions; u.dirs.value = lampDirections;
      u.colors.value = lampColors; u.cones.value = lampCosines;
      u.powers.value = lampPowers; u.uLCount.value = lampCount;
    }
    const lens = actionCameraPass.uniforms;
    lens.uInvVP.value.copy(currentRainVP).invert();
    lens.uPrevVP.value.copy(previousRainVP);
    lens.uShutterWeight.value = Math.min(2, 1 / (30 * Math.max(dt, 0.001)));
    camP.getWorldQuaternion(lensOrientation).invert();
    lensWind.copy(U.uWindV.value).applyQuaternion(lensOrientation);
    lens.uLensFlow.value.set(lensWind.x * 0.022, -0.75 + lensWind.y * 0.015);
    previousRainVP.copy(currentRainVP); previousRainEye.copy(U.uCamPos.value);
    U.uLampCount.value = lampCount;
    rainVolumePass.enabled = !!(trackGroup && trackGroup.visible && profile.rainRate > 0);
  }
  function applyRainQuality() {
    const profile = weatherProfile(weatherMode);
    if (rainVolumePass) {
      rainVolumePass.enabled = !!(trackGroup && trackGroup.visible && profile.rainRate > 0);
      rainVolumePass.uniforms.uSteps.value = quality === 'low' ? 6 : (quality === 'med' ? 8 : 12);
    }
  }
  let weatherClock = 0, nextLightning = 12, lastLightning = -100, lightningPower = 0;
  function advanceWeather(dt) {
    weatherClock += dt;
    windLevel.value += (windTarget - windLevel.value) * (1 - Math.exp(-1.8 * dt));
    if (weatherProfile(weatherMode).lightning && weatherClock >= nextLightning) {
      lastLightning = weatherClock;
      nextLightning = weatherClock + 9 + rainRand() * 15;
      try { opts.onLightning && opts.onLightning(); } catch {}
    }
    const age = weatherClock - lastLightning;
    if (!weatherProfile(weatherMode).lightning || age < 0 || age > 0.42) lightningPower = 0;
    else if (age < 0.055) lightningPower = 1;
    else if (age < 0.105) lightningPower = 0.05;
    else if (age < 0.17) lightningPower = 0.58;
    else lightningPower = 0.22 * Math.exp(-(age - 0.17) * 9);
  }
  const rig = { yaw: 0, fov: 62, init: false, ax: 0, az: 0 };
  const CAMERA_PRESETS = [
    { id: 'chase', label: 'CHASE', distance: 8, height: 2.4, lead: null, fov: null, collision: true },
    { id: 'drone', label: 'CHASE DRONE', distance: 12, height: 5, lead: 6, fov: 65, collision: true },
    { id: 'highDrone', label: 'HIGH DRONE', distance: 16, height: 10, lead: 7, fov: 62, collision: true },
    { id: 'hood', label: 'HOOD', distance: -0.8, height: 1.25, lead: 9, fov: 76, collision: false },
    { id: 'gopro', label: 'GOPRO', distance: 0, height: 1.3, lead: 0, fov: 96, collision: false },
    { id: 'side', label: 'SIDE', distance: 1.5, height: 3.0, side: 6.5, lead: 6, fov: 68, collision: false },
    { id: 'overhead', label: 'OVERHEAD', distance: 0.5, height: 12, lead: 2, fov: 58, collision: false },
  ];
  let viewMode = 'chase';
  const cameraPreset = () => CAMERA_PRESETS.find((p) => p.id === viewMode) || CAMERA_PRESETS[0];
  const CAMERA_PIN_COUNT = 12;
  const cameraControl = { mode: 'chase', yaw: 0, pitch: 0, keys: new Set(), selectedSlot: 1, activePinSlot: 0, trackId: 'unknown', pins: [], lens: true, flySpeed: 1 };
  let captureSize = null;
  let trailerFrameSink = null;
  function trailerCameraPose() {
    const p = cameraWorldPose();
    return {x:p.position.x,y:p.position.y,z:p.position.z,q:p.quaternion.toArray(),fov:camP.fov,near:camP.near,lens:lensActive()};
  }
  function trailerPins() {
    return Array.from({length:CAMERA_PIN_COUNT},(_,i)=>{
      const p=cameraControl.pins[i];
      if(!p || p.relative || ![p.x,p.y,p.z,p.fov,...(p.q||[])].every(Number.isFinite) || p.q?.length!==4 || Math.hypot(...p.q)<0.001) return null;
      return {...p,q:[...p.q],fov:Math.max(30,Math.min(110,p.fov)),lens:p.lens!==false};
    });
  }
  function applyTrailerCamera(p) {
    cameraControl.mode='pinned'; cameraControl.lens=!!p.lens;
    camP.position.set(p.x,p.y,p.z); camP.quaternion.fromArray(p.q).normalize();
    camP.fov=p.fov; camP.near=p.near??(metricTrack?0.18:0.0625)*CAM_S;camP.aspect=cameraAspect();camP.updateProjectionMatrix(); camP.updateMatrixWorld(true);
  }
  const lensActive = () => cameraControl.mode === 'chase' ? viewMode === 'gopro' : cameraControl.lens;
  const cameraAspect = () => captureSize ? captureSize.w / captureSize.h : canvas.clientWidth / Math.max(1, canvas.clientHeight);
  const _UP = new THREE.Vector3(0, 1, 0);
  const CAMERA_PIN_KEY = 'sideways-drift.camera-pins.v1';
  function readCameraPins() {
    try {
      const all = JSON.parse(localStorage.getItem(CAMERA_PIN_KEY) || '{}');
      const pins = all[cameraControl.trackId];
      cameraControl.pins = Array.isArray(pins) ? pins.slice(0, CAMERA_PIN_COUNT) : [];
    } catch { cameraControl.pins = []; }
  }
  function writeCameraPins() {
    try {
      const all = JSON.parse(localStorage.getItem(CAMERA_PIN_KEY) || '{}');
      all[cameraControl.trackId] = cameraControl.pins;
      localStorage.setItem(CAMERA_PIN_KEY, JSON.stringify(all));
    } catch {}
  }
  function cameraControlState() {
    return { mode: cameraControl.mode, active: cameraControl.mode === 'fly', selectedSlot: cameraControl.selectedSlot,
      slots: Array.from({ length: CAMERA_PIN_COUNT }, (_, i) => !!cameraControl.pins[i]),
      lens: lensActive(), fov: camP.fov, flySpeed: cameraControl.flySpeed, trackId: cameraControl.trackId };
  }
  function cameraWorldPose() {
    camP.updateWorldMatrix(true, false);
    return {
      position: camP.getWorldPosition(new THREE.Vector3()),
      quaternion: camP.getWorldQuaternion(new THREE.Quaternion()),
    };
  }
  const mountRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.018, Math.PI, 0, 'YXZ'));
  function resetCameraHistory() {
    previousRainEye.set(Infinity, 0, 0);
    rig.init = false;
    resetFrameCheck();
  }
  function attachCameraToPin(pin) {
    resetCameraHistory();
    camP.position.set(pin.x, pin.y, pin.z);
    if (pin.q) camP.quaternion.fromArray(pin.q);
    else camP.quaternion.setFromEuler(new THREE.Euler(pin.pitch || 0, pin.yaw || 0, 0, 'YXZ'));
    if (pin.relative) {
      const rotation = cameraControl.selectedSlot === 3 ? carGroup.quaternion :
        new THREE.Quaternion().setFromAxisAngle(_UP, carGroup.rotation.y);
      camP.position.applyQuaternion(rotation).add(carGroup.position);
      camP.quaternion.premultiply(rotation);
      Object.assign(pin, { x: camP.position.x, y: camP.position.y, z: camP.position.z, q: camP.quaternion.toArray(), relative: false });
      writeCameraPins();
    }
    camP.updateMatrixWorld(true);
  }
  // click-drag free-look (drive only): holding the mouse button on the drive
  // canvas orbits the chase eye around the car (yaw + height); releasing the
  // button eases back to the chase rig (snap-back in frameRig). Touch is
  // ignored — touch drives with the on-screen controls, not the canvas.
  const freeLook = { yaw: 0, pitch: 0, drag: false, lx: 0, ly: 0 };
  const FREE_SENS = 0.0075; // rad/px, a touch gentler than the menu look
  function freeLookReset() { freeLook.yaw = 0; freeLook.pitch = 0; freeLook.drag = false; }
  function onLookDown(e) {
    if (e.pointerType !== 'mouse' && cameraControl.mode !== 'fly') return;
    if (e.button !== undefined && e.button !== 0) return;
    freeLook.drag = true; freeLook.lx = e.clientX; freeLook.ly = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  }
  function onLookMove(e) {
    if (!freeLook.drag || (e.pointerType !== 'mouse' && cameraControl.mode !== 'fly')) return;
    if (e.buttons === 0) { freeLook.drag = false; return; } // missed the up
    const dx = e.clientX - freeLook.lx, dy = e.clientY - freeLook.ly;
    freeLook.lx = e.clientX; freeLook.ly = e.clientY;
    if (Math.abs(dx) > 200 || Math.abs(dy) > 200) return; // re-entry jump
    if (cameraControl.mode === 'fly') {
      cameraControl.yaw -= dx * FREE_SENS;
      cameraControl.pitch = Math.max(-1.52, Math.min(1.52, cameraControl.pitch - dy * FREE_SENS));
      camP.rotation.set(cameraControl.pitch, cameraControl.yaw, 0, 'YXZ');
    } else {
      // Drag right looks right; drag up looks up.
      freeLook.yaw = Math.max(-2.6, Math.min(2.6, freeLook.yaw + dx * FREE_SENS));
      freeLook.pitch = Math.max(-0.55, Math.min(0.9, freeLook.pitch + dy * FREE_SENS));
    }
  }
  function onLookEnd(e) {
    if (e && e.pointerType && e.pointerType !== 'mouse' && cameraControl.mode !== 'fly') return;
    freeLook.drag = false;
  }
  try {
    canvas.addEventListener('pointerdown', onLookDown);
    canvas.addEventListener('pointermove', onLookMove);
    canvas.addEventListener('pointerup', onLookEnd);
    canvas.addEventListener('pointercancel', onLookEnd);
  } catch {}
  let zoneLift = 6;
  let frameDt = 1 / 60, lastZoom = 0.55, lastT = 0;
  // The camera rig reads sm.h from the interpolated chassis pose.
  const sm = { x: 0, y: 0, z: 0, phi: 0, h: 0, hInit: false, init: false };
  // Tire contact sits exactly ON the sampled surface (offset 0). The old
  // RIDE=2.0 hand-tuned lift parked every car 2wu above the road on every
  // map — the float in the bug report. Wheel bottoms are Box3-measured at
  // load (seatDriveOnTires) so the drive origin IS the contact patch; the
  // car group rides at sm.h with no extra lift. Heightfield noise (±1.5u on
  // hills/curbs) is handled by the same blurred field the physics grounds
  // to — lifting only the visual re-opens the physics/visual split.
  let RIDE = 0.0;
  // The single smoothed chase rig. Yaw comes from a blend of the Rapier
  // body's rotation() forward and its linvel() direction (sim
  // velocity/heading fallback when Rapier isn't live), all on
  // frame-rate-independent exponential damping (yaw 6.5, eye 15, FOV 4):
  // 8m behind, 2.4m up, speed-scaled look-ahead + slide offset so drifts
  // frame the road ahead, drift-kicked 60-82 FOV. Wall pull-in pairs a short
  // Rapier ray (world.castRay, chassis excluded) with the game's visible
  // fence rails.
  function frameRig(rc, game) {
    const dt = Math.max(1e-3, Math.min(0.1, frameDt));
    if (cameraControl.mode === 'chase' && (viewMode === 'gopro' || viewMode === 'hood')) {
      camP.position.set(0, 1.28 * CAM_S, 2.18 * CAM_S);
      carGroup.localToWorld(camP.position);
      carGroup.getWorldQuaternion(camP.quaternion).multiply(mountRotation);
      camP.fov = viewMode === 'hood' ? 76 : 96;
      camP.near = 0.045 * CAM_S;
      const a = cameraAspect();
      camP.aspect = a; camP.updateProjectionMatrix();
      return;
    }
    if (cameraControl.mode === 'pinned') {
      camP.near = (metricTrack ? 0.18 : 0.0625) * CAM_S;
      const a = cameraAspect();
      camP.aspect = a; camP.updateProjectionMatrix();
      return;
    }
    if (cameraControl.mode === 'fly') {
      camP.near = (metricTrack ? 0.18 : 0.0625) * CAM_S;
      const move = cameraControl.keys;
      const forward = (move.has('KeyW') || move.has('ArrowUp') ? 1 : 0) - (move.has('KeyS') || move.has('ArrowDown') ? 1 : 0);
      const strafe = (move.has('KeyD') || move.has('ArrowRight') ? 1 : 0) - (move.has('KeyA') || move.has('ArrowLeft') ? 1 : 0);
      const vertical = (move.has('Space') ? 1 : 0) - (move.has('ControlLeft') || move.has('ControlRight') ? 1 : 0);
      const fast = move.has('ShiftLeft') || move.has('ShiftRight');
      const speed = (fast ? 24 : 8) * cameraControl.flySpeed * CAM_S * dt;
      const len = Math.hypot(forward, strafe, vertical) || 1;
      const fx = -Math.sin(cameraControl.yaw), fz = -Math.cos(cameraControl.yaw);
      const rx = Math.cos(cameraControl.yaw), rz = -Math.sin(cameraControl.yaw);
      camP.position.x += (fx * forward + rx * strafe) * speed / len;
      camP.position.z += (fz * forward + rz * strafe) * speed / len;
      camP.position.y += vertical * speed / len;
      camP.rotation.set(cameraControl.pitch, cameraControl.yaw, 0, 'YXZ');
      const a = cameraAspect();
      camP.aspect = a; camP.updateProjectionMatrix();
      return;
    }
    // free-look release: ease the orbit offsets back to the chase rig
    if (!freeLook.drag && (freeLook.yaw !== 0 || freeLook.pitch !== 0)) {
      const k = 1 - Math.exp(-10 * dt); // ~95% home in 0.3s: a snap, not a cut
      freeLook.yaw -= freeLook.yaw * k;
      freeLook.pitch -= freeLook.pitch * k;
      if (Math.abs(freeLook.yaw) < 1e-4) freeLook.yaw = 0;
      if (Math.abs(freeLook.pitch) < 1e-4) freeLook.pitch = 0;
    }
    camP.near = 0.12 * CAM_S; // tight near plane keeps depth precision at chase distance
    // (far is track-dependent: 6000 on mesh tracks, 40000 on baked-art —
    // the 3500 sky dome fits inside either).
    // Rig tuning (spec ranges): VELBLEND_MAX 0.65-0.85 (road-ahead vs side
    // profile), YAW_LAMBDA 5.0-8.0 (heavy head vs quick catch-up).
    const VELBLEND_MAX = 0.75, YAW_LAMBDA = 6.5;
    // Use the interpolated heading and velocity, not the latest raw body.
    // Mixing a 60 Hz camera target with an interpolated car shakes the lens.
    const nosePhi=(rc.angle+rc.driftAngle)*Math.PI/180;
    const fx=Math.sin(nosePhi),fz=-Math.cos(nosePhi);
    const vx=rc.xSpeed*60/CAM_S,vz=-rc.ySpeed*60/CAM_S;
    const speed=Math.hypot(vx,vz);
    // velocity-direction blend: fades in from 2 m/s, capped at VELBLEND_MAX
    // (0.65-0.85: higher points down the road at full lock, lower keeps more
    // of the car's side profile in frame) — no snapping at standstill.
    const velBlend = Math.max(0, Math.min(1, (speed - 2) / 8)) * VELBLEND_MAX;
    let dx = fx, dz = fz;
    if (speed > 0.1) {
      const il = 1 / speed;
      const ux = vx * il, uz = vz * il;
      dx = fx + (ux - fx) * velBlend;
      dz = fz + (uz - fz) * velBlend;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
    }
    // shortest-path yaw smooth (no +/-PI spin). Heavy head, not a GoPro.
    const targetYaw = Math.atan2(dx, -dz); // phi convention: 0 = north, += right
    if (!rig.init || Math.hypot(rc.xPos - rig.ax, rc.yPos - rig.az) > 150 * (CAM_S / 8)) {
      rig.yaw = targetYaw; rig.init = true; rig.pull = 1;
      freeLookReset(); // teleports never inherit a stale orbit
      rig.fov = 60 + 18 * Math.max(0, Math.min(1, speed / 38));
      const snapK = (!metricTrack && trackCarScale < 0.8) ? trackCarScale / 0.8 : 1;
      camP.position.set(
        rc.xPos - dx * 8 * snapK * CAM_S,
        sm.h + RIDE + 2.4 * snapK * CAM_S,
        rc.yPos - dz * 8 * snapK * CAM_S);
    }
    rig.ax = rc.xPos; rig.az = rc.yPos;
    let d = targetYaw - rig.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    rig.yaw += d * (1 - Math.exp(-YAW_LAMBDA * dt));
    // free-look orbits ON TOP of the chase yaw (the rig keeps following the
    // car underneath, so release always has a live rig to snap back to)
    const yawE = rig.yaw + freeLook.yaw;
    const fwx = Math.sin(yawE), fwz = -Math.cos(yawE);
    // eye: 8m behind, 2.4m up. The pause-menu zoom slider breathes the
    // distance slightly (1.0x at the 55% default). Sub-0.8 cars (Mt.Drift
    // 0.5 — squashed world, half-size car) pull the eye in proportionally
    // so the car keeps its on-screen size: 0.5 -> 5m, not a distant speck at
    // 8m. 0.8+ tracks are untouched.
    const preset = cameraPreset();
    const zoomK = Math.pow(0.55 / Math.max(0.3, lastZoom || 0.55), 0.7);
    // Local carScale = CAM_S / 8; applying it here would shrink a metre-based camera twice.
    const camK = (!metricTrack && trackCarScale < 0.8) ? trackCarScale / 0.8 : 1;
    const distM = preset.distance * zoomK * camK, hM = preset.height * zoomK * camK;
    const ax = rc.xPos, az = rc.yPos, ay = sm.h + RIDE;
    const sideM = (preset.side || 0) * zoomK * camK;
    const rightX = Math.cos(yawE), rightZ = Math.sin(yawE);
    let ex = ax - fwx * distM * CAM_S + rightX * sideM * CAM_S;
    let ez = az - fwz * distM * CAM_S + rightZ * sideM * CAM_S;
    let ey = ay + (hM + freeLook.pitch * distM * 0.9) * CAM_S;
    // keep the eye out of the dirt on crests
    try {
      const g = sampleH(ex, ez, game);
      if (Number.isFinite(g) && ey < g + 0.75 * CAM_S) ey = g + 0.75 * CAM_S;
    } catch {}
    // wall pull-in: the eye pulls in only for REAL geometry — visible fence
    // rails (game.camBlocked) and the Rapier mesh ray below. Gameplay-only
    // walls (mask apron, red corridor) are invisible and must never move the
    // camera: pulling for them is what parked the eye on the trunk. Floor is
    // 4 m from the anchor (2.1 m hull half-length + margin) so a full pull
    // still frames the car instead of sitting inside it; when pulled the eye
    // also rises, so a rail grind reads as a high chase, not a trunk close-up.
    // If the anchor itself is blocked (car leaning on a rail) there is no
    // valid closer eye, so hold the current framing. The pull fraction is
    // damped (fast in, slow out) so rails can't whip the camera.
    const MIN_EYE_M = 4.0 * camK, PULL_LIFT_M = 2.0 * camK;
    let pull = 1;
    try {
      if (preset.collision && game && typeof game.camBlocked === 'function' && !game.camBlocked(ax, az)) {
        for (let k = 1; k <= 10; k++) {
          const tt = k / 10;
          if (game.camBlocked(ax + (ex - ax) * tt, az + (ez - az) * tt)) { pull = (k - 1) / 10; break; }
        }
      }
    } catch {}
    if (preset.collision) {
      try {
        const hx = ax / CAM_S, hy = (ay + CAM_S) / CAM_S, hz = az / CAM_S;
        const rx = ex / CAM_S - hx, ry = ey / CAM_S - hy, rz = ez / CAM_S - hz;
        const maxM = Math.hypot(rx, ry, rz);
        if (maxM > 0.5) {
          const toi = castCameraRay(hx, hy, hz, rx, ry, rz, maxM);
          if (toi !== null && Number.isFinite(toi) && toi < maxM) {
            pull = Math.min(pull, (toi - 1.0) / maxM);
          }
        }
      } catch {}
      pull = Math.max(pull, MIN_EYE_M / Math.max(0.5, distM));
      const prev = (rig.pull === undefined) ? 1 : rig.pull;
      const rate = pull < prev ? 12 : 2.5; // dive fast, ease back out slowly
      rig.pull = prev + (pull - prev) * (1 - Math.exp(-rate * dt));
      if (rig.pull < 0.999) {
        const tt = Math.max(MIN_EYE_M / Math.max(0.5, distM), rig.pull);
        ex = ax + (ex - ax) * tt; ez = az + (ez - az) * tt;
        ey = ay + (ey - ay) * tt + (1 - tt) * PULL_LIFT_M * CAM_S;
      }
    } else {
      rig.pull = 1;
    }
    const followRate = viewMode === 'highDrone' ? 2.8 : viewMode === 'drone' ? 4.2 : 15;
    const px = 1 - Math.exp(-followRate * dt);
    camP.position.x += (ex - camP.position.x) * px;
    camP.position.y += (ey - camP.position.y) * px;
    camP.position.z += (ez - camP.position.z) * px;
    // look: car center +1.0m, pushed down the blended direction with a
    // speed-scaled lead (~0.35 s of foresight, capped) so a drift frames the
    // road you're sliding toward, plus a lateral shift off the slide (the old
    // chase rule, drift*0.35wu, here in meters) so the car reads as moving
    // under the lens instead of the world jerking.
    const driftDeg = rc.driftAngle || 0;
    const leadM = preset.lead === null ? Math.min(14, 3 + speed * 0.35) : preset.lead;
    const slideM = Math.max(-3, Math.min(3, driftDeg * 0.35 / (metricTrack ? 8 : CAM_S)));
    camP.up.set(0, 1, 0);
    camP.lookAt(ax + (dx * leadM - Math.cos(rig.yaw) * slideM) * CAM_S,
      ay + 1 * CAM_S, az + (dz * leadM + Math.sin(rig.yaw) * slideM) * CAM_S);
    // dynamic FOV: 60 cruise -> 78 flat out, plus a drift kick (up to +14,
    // 82 cap) so big slides read fast instead of polite. Damped.
    const fovT = preset.fov === null ? Math.min(82, 60 + 18 * Math.max(0, Math.min(1, speed / 38))
      + Math.min(14, Math.abs(driftDeg) * 0.22)) : preset.fov;
    rig.fov += (fovT - rig.fov) * (1 - Math.exp(-4 * dt));
    const wantA = cameraAspect();
    if (Math.abs(rig.fov - camP.fov) > 0.01 || Math.abs(wantA - camP.aspect) > 0.001) {
      camP.fov = rig.fov;
      camP.aspect = wantA;
      camP.updateProjectionMatrix();
    }
  }
  // ---- ground: the same top-down art the 2D view uses (identical layout) ----
  const groundTex = new THREE.CanvasTexture(document.createElement('canvas'));
  groundTex.colorSpace = THREE.SRGBColorSpace;
  anisoTex(groundTex);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD, WORLD),
    new THREE.MeshBasicMaterial({ map: groundTex })
  );
  ground.rotation.x = -Math.PI / 2; // canvas-top (north) -> -Z, west -> -X
  ground.position.set(WORLD / 2, 0, WORLD / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  // skirt: endless ground far beyond the 4096 ground plane, tinted per-track
  // (applySky) to the panorama's horizon haze so it melts into the photo.
  let skirt;
  {
    skirt = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD * 16, WORLD * 16),
      new THREE.MeshBasicMaterial({ color: 0x1d3018 })
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.set(WORLD / 2, -2, WORLD / 2);
    scene.add(skirt);
  }
  // (no backdrop wall anymore — the per-track panorama dome owns the horizon)
  // ---- clip zones: flat ribbons hugging the same centerlines as 2D ----
  // Visual widths match game.js exactly (thin curb look, not scoring width).
  const zoneGroup = new THREE.Group();
  // Hide the track-space scoring ribbons for a cleaner presentation; the
  // gameplay zones and their scoring remain active independently.
  zoneGroup.visible = false;
  scene.add(zoneGroup);
  // depthWrite off + polygonOffset + renderOrder: ribbons never z-fight the
  // road deck (the old flat 0.6u lift flickered every frame on hills).
  const zoneIdleMat = new THREE.MeshBasicMaterial({ color: 0x6faf3e, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  zoneIdleMat.toneMapped = false;
  const zoneHotMat = new THREE.MeshBasicMaterial({ color: 0xaadc6e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  zoneHotMat.toneMapped = false;

  // thin bands use the same on-screen width formula as the 2D renderer
  // Narrow neon highlight ON the painted edge (matches the thin selector /
  // minimap lines). Scoring still uses the full z.w capsule — this is visual
  // only. Wide translucent carpets caught the bloom pass and swallowed the
  // road, and depth-fighting a 30u sheet over a hilly deck flickers.
  // Widened 4–8u → 7–14u: the old 8u max vanished past 200u in chase cam
  // (the "missing/incorrect clipping points" report) while scoring stayed
  // 220u wide, so drivers scored ×2 nowhere near the visible line.
  function bandHalfW(w) { return Math.max(7, Math.min(14, (w || 44) * 0.32)); }
  function subdivPts(pts) {
    // Split long spans to ~8u steps so liftZones can drape hills: a single
    // 30u straight quad over a crest clipped straight through the mesh and
    // flashed as the camera moved. Cheap (zones are ≤20 pts).
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.min(8, Math.ceil(len / 8)));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  function bandGeometry(ptsIn, halfW) {
    const pts = subdivPts(ptsIn);
    const n = pts.length;
    const pos = new Float32Array(n * 2 * 3);
    const idx = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const nx = -dy * halfW, ny = dx * halfW;
      const o = i * 6;
      pos[o] = pts[i][0] + nx; pos[o + 1] = 1.5; pos[o + 2] = pts[i][1] + ny;
      pos[o + 3] = pts[i][0] - nx; pos[o + 4] = 1.5; pos[o + 5] = pts[i][1] - ny;
      if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  }
  function polyGeometry(poly) {
    const shape = new THREE.Shape();
    poly.forEach((p, i) => i ? shape.lineTo(p[0], -p[1]) : shape.moveTo(p[0], -p[1]));
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2); // (x,y,0) -> (x,0,y)... note shape used -py so lands +py
    g.translate(0, 1.5, 0);
    return g;
  }
  // ---- live track mesh (all mesh tracks): the actual GLB, laid flat, registered to
  // the same world coords as the baked art/zones (see tracks.js mesh fit).
  // Heights come from TWO vertex-splat fields: road (road/kerb only) and
  // ground (terrain only). Mixing them in one average dragged road cells
  // down toward the terrain (up to ~7u of sink + edge noise), so the car
  // gets the road surface on-road and blends to terrain past the shoulder.
  // Both fields are blurred; the car height is ALSO temporally smoothed in
  // draw(). No per-frame raycast.
  let trackGroup = null, trackMeshUrl = null;
  let trackMixers = []; // per-track AnimationMixers (animated track props) — ticked in draw()
  let hRoad = null, hGround = null; // {x0,z0,cell,nx,ny,vals} in WORLD x/z
  let fencePoints = null; // [[x,y]...] world XZ of fence/rail lines for game.setFences()
  let fenceSrc = null; // parallel mesh|material attribution for debug only
  // Exact ride meshes (BVH): the same road/ground meshes the splat reads,
  // minus paint overlays (^lines$, skidmarks — coplanar decals that read as
  // ground in max-wins and float the car on paint). Raycast per wheel.
  let rideMeshes = []; // meshes with boundsTree ready
  let ridePending = []; // collected, BVH building async
  let rideReady = false;
  const _gRay = new THREE.Raycaster();
  _gRay.firstHitOnly = true;
  const _gDir = new THREE.Vector3(0, -1, 0);
  const _gOrg = new THREE.Vector3();
  function meshGroundH(x, z) {
    if(road95.active)return road95.active.sample(x,z)?.h ?? NaN;
    if (!rideReady || !rideMeshes.length) return NaN;
    try {
      _gOrg.set(x, 2000, z);
      _gRay.set(_gOrg, _gDir);
      _gRay.far = 4000;
      const hits = _gRay.intersectObjects(rideMeshes, false);
      if (hits && hits.length) return hits[0].point.y;
    } catch {}
    return NaN;
  }
  // Driving height logger: sampleH-vs-mesh error on the real racing line.
  const heightLog = { on: false, n: 0, sum: 0, min: 1e9, max: -1e9, minAt: null, maxAt: null, samples: [] };
  // Grid height audit: err = sampleH - meshTop per 24u cell over the field
  // footprint. meshTop raycasts ONLY visible road/ground ride meshes (rails,
  // trees, lamps, paint overlays excluded at collect time) so the map can't
  // lie. Chunked across frames — the 46MB race mesh would freeze the tab in
  // one go. Layers: blend / road / ground / nan mask. Red = floats (+),
  // blue = sinks (-), white = within ±0.5u.
  async function runHeightAudit(game, opts) {
    opts = opts || {};
    const step = opts.step || 24;
    const g = hRoad || hGround;
    if (!g) return { error: 'no heightfield loaded' };
    if (!rideReady || !rideMeshes.length) return { error: 'BVH not ready yet — drive a lap first, then re-run' };
    const x1 = g.x0, z1 = g.z0, x2 = g.x0 + g.nx * g.cell, z2 = g.z0 + g.ny * g.cell;
    const cw = Math.ceil((x2 - x1) / step), ch = Math.ceil((z2 - z1) / step);
    const mk = () => ({ mn: 1e9, mx: -1e9, sum: 0, n: 0, nanF: 0, nanM: 0 });
    const stB = mk(), stR = mk(), stG = mk();
    let nanBoth = 0, okCells = 0;
    const errB = new Float32Array(cw * ch).fill(NaN);
    const errR = new Float32Array(cw * ch).fill(NaN);
    const errG = new Float32Array(cw * ch).fill(NaN);
    const nanM = new Uint8Array(cw * ch); // 1 = mesh hit, field missing
    const acc = (st, e) => {
      if (!Number.isFinite(e)) return;
      if (e < st.mn) st.mn = e; if (e > st.mx) st.mx = e;
      st.sum += e; st.n++;
    };
    for (let j = 0; j < ch; j++) {
      for (let i = 0; i < cw; i++) {
        const x = x1 + (i + 0.5) * step, z = z1 + (j + 0.5) * step;
        let hR = NaN, hG2 = NaN, hB = NaN, hM = NaN;
        try { hR = bilin(hRoad, x, z); } catch { hR = NaN; }
        try { hG2 = bilin(hGround, x, z); } catch { hG2 = NaN; }
        try { hB = sampleH(x, z, game); } catch { hB = NaN; }
        try { hM = meshGroundH(x, z); } catch { hM = NaN; }
        const k = j * cw + i;
        const hasM = Number.isFinite(hM);
        const hasB = Number.isFinite(hB);
        if (!hasM && !hasB) { nanBoth++; continue; }
        if (hasM && !hasB) { nanM[k] = 1; stB.nanF++; okCells++; continue; }
        if (!hasM) { stB.nanM++; okCells++; continue; }
        okCells++;
        const eB = hB - hM;
        errB[k] = eB; acc(stB, eB);
        if (Number.isFinite(hR)) { const e = hR - hM; errR[k] = e; acc(stR, e); }
        else stR.nanF++;
        if (Number.isFinite(hG2)) { const e = hG2 - hM; errG[k] = e; acc(stG, e); }
        else stG.nanF++;
      }
      if ((j & 7) === 7) {
        try { if (opts.onProgress) opts.onProgress(j / ch); } catch {}
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    const fin = (st) => ({
      min: st.n ? +st.mn.toFixed(2) : null, max: st.n ? +st.mx.toFixed(2) : null,
      mean: st.n ? +(st.sum / st.n).toFixed(2) : null, n: st.n,
      fieldNaN: st.nanF, meshNaN: st.nanM,
    });
    const paint = (arr, isNan) => {
      const cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      const c = cv.getContext('2d');
      const img = c.createImageData(cw, ch);
      for (let k = 0; k < cw * ch; k++) {
        const o = k * 4;
        if (isNan) {
          if (nanM[k]) { img.data[o] = 220; img.data[o + 1] = 60; img.data[o + 2] = 60; img.data[o + 3] = 255; }
          else if (Number.isFinite(errB[k])) { img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 255; img.data[o + 3] = 255; }
          else { img.data[o] = 20; img.data[o + 1] = 20; img.data[o + 2] = 20; img.data[o + 3] = 255; }
          continue;
        }
        const e = arr[k];
        if (!Number.isFinite(e)) { img.data[o + 3] = 0; continue; }
        const a = Math.abs(e);
        if (a <= 0.5) { img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 255; img.data[o + 3] = 255; }
        else {
          const t = Math.min(1, (a - 0.5) / 4.5);
          if (e > 0) { img.data[o] = 255; img.data[o + 1] = Math.round(255 * (1 - t)); img.data[o + 2] = Math.round(255 * (1 - t)); }
          else { img.data[o] = Math.round(255 * (1 - t)); img.data[o + 1] = Math.round(255 * (1 - t)); img.data[o + 2] = 255; }
          img.data[o + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      return cv;
    };
    return {
      step, cw, ch, x0: x1, z0: z1,
      canvases: { blend: paint(errB), road: paint(errR), ground: paint(errG), nan: paint(null, true) },
      stats: { blend: fin(stB), road: fin(stR), ground: fin(stG), cells: cw * ch, okCells, nanBoth },
      pick(x, z) {
        let hR = NaN, hG2 = NaN, hB = NaN, hM = NaN;
        try { hR = bilin(hRoad, x, z); } catch {}
        try { hG2 = bilin(hGround, x, z); } catch {}
        try { hB = sampleH(x, z, game); } catch {}
        try { hM = meshGroundH(x, z); } catch {}
        return { x: +x.toFixed(1), z: +z.toFixed(1), field: hB, mesh: hM, err: (Number.isFinite(hB) && Number.isFinite(hM)) ? +(hB - hM).toFixed(2) : null, road: hR, ground: hG2 };
      },
    };
  }
  // One-command panel: runs the audit, shows blend/road/ground/nan layers
  // with toggles, min/max/mean + hover readout. Console:
  //   await __view3d.debug.showHeightAudit(__game)
  async function showHeightAudit(game, opts) {
    const res = await runHeightAudit(game, {
      step: (opts && opts.step) || 24,
      onProgress: (f) => {
        try {
          const el = document.querySelector('#hauditProg');
          if (el) el.textContent = 'scanning ' + Math.round(f * 100) + '%';
        } catch {}
      },
    });
    try { document.querySelector('#hauditPanel')?.remove(); } catch {}
    const panel = document.createElement('div');
    panel.id = 'hauditPanel';
    panel.style.cssText = 'position:fixed;left:10px;top:10px;z-index:9999;background:#0b0d0e;border:1px solid #3a4243;border-radius:8px;padding:10px;color:#d8dcda;font:12px monospace;max-width:92vw;';
    if (res.error) {
      panel.innerHTML = '<b>height audit:</b> ' + res.error;
      document.body.appendChild(panel);
      setTimeout(() => { try { panel.remove(); } catch {} }, 4000);
      return res;
    }
    const layers = ['blend', 'road', 'ground', 'nan'];
    let cur = 'blend';
    panel.innerHTML = '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">'
      + '<b>height audit</b><span id="hauditProg"></span>'
      + layers.map((l) => '<button data-l="' + l + '" style="padding:4px 8px">' + l + '</button>').join('')
      + '<button id="hauditX">x</button></div>'
      + '<div id="hauditStats" style="white-space:pre;margin-bottom:6px"></div>'
      + '<div style="position:relative"><canvas id="hauditCv" style="image-rendering:pixelated;max-width:80vw;max-height:60vh;border:1px solid #333"></canvas>'
      + '<div id="hauditHover" style="position:absolute;left:0;bottom:0;background:rgba(0,0,0,.8);padding:2px 6px"></div></div>'
      + '<div style="opacity:.7;margin-top:4px">red=float(+), blue=sink(-), white=+/-0.5u - hover for values</div>';
    document.body.appendChild(panel);
    const cv = panel.querySelector('#hauditCv');
    const statsEl = panel.querySelector('#hauditStats');
    const hov = panel.querySelector('#hauditHover');
    const drawLayer = () => {
      const src = res.canvases[cur];
      cv.width = src.width * 2; cv.height = src.height * 2;
      const c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.drawImage(src, 0, 0, cv.width, cv.height);
      statsEl.textContent = cur + ': ' + JSON.stringify(res.stats[cur] || res.stats.blend)
        + '\ncells: ' + res.stats.cells + ' ok: ' + res.stats.okCells + ' void: ' + res.stats.nanBoth
        + '\nstep: ' + res.step + 'u origin: ' + res.x0.toFixed(0) + ',' + res.z0.toFixed(0);
    };
    panel.querySelectorAll('[data-l]').forEach((b) => {
      b.onclick = () => { cur = b.dataset.l; drawLayer(); };
    });
    panel.querySelector('#hauditX').onclick = () => panel.remove();
    cv.onmousemove = (e) => {
      try {
        const r = cv.getBoundingClientRect();
        const ix = Math.floor((e.clientX - r.left) / r.width * res.cw);
        const iz = Math.floor((e.clientY - r.top) / r.height * res.ch);
        const x = res.x0 + (ix + 0.5) * res.step, z = res.z0 + (iz + 0.5) * res.step;
        const p = res.pick(x, z);
        const f = (v) => (Number.isFinite(v) ? v.toFixed(1) : 'NaN');
        hov.textContent = 'x ' + p.x + ' z ' + p.z + ' err ' + p.err + ' field ' + f(p.field) + ' mesh ' + f(p.mesh);
      } catch {}
    };
    drawLayer();
    return res;
  }
  // Author heightfield (Sideways comp oval): 913 cols x 657 rows float32LE,
  // x = -300+col*0.5, z = -130+row*0.5, value = ground Y meters (smoothed,
  // single layer). Cached by URL.
  let hfCache = { url: null, data: null };
  async function loadAuthorHf(url) {
    if (hfCache.url === url && hfCache.data) return hfCache.data;
    const res = await fetch(url);
    if (!res.ok) throw new Error('heightfield fetch ' + res.status);
    const data = new Float32Array(await res.arrayBuffer());
    if (data.length !== 913 * 657) throw new Error('heightfield len ' + data.length);
    hfCache = { url, data };
    return data;
  }
  function authorHfAt(data, xm, zm) {
    const c = (xm + 300) * 2, r = (zm + 130) * 2; // 0.5 m cells
    if (!(c >= 0 && r >= 0 && c <= 912 && r <= 656)) return NaN;
    const c0 = Math.floor(c), r0 = Math.floor(r);
    const c1 = Math.min(912, c0 + 1), r1 = Math.min(656, r0 + 1);
    const fx = c - c0, fz = r - r0;
    const i = r0 * 913 + c0;
    return data[i] * (1 - fx) * (1 - fz) + data[i + (c1 - c0)] * fx * (1 - fz)
      + data[i + (r1 - r0) * 913] * (1 - fx) * fz + data[i + (r1 - r0) * 913 + (c1 - c0)] * fx * fz;
  }
  function bilin(g, x, z) {
    if (!g) return NaN;
    const gx = (x - g.x0) / g.cell, gz = (z - g.z0) / g.cell;
    if (gx < 0 || gz < 0 || gx > g.nx - 1 || gz > g.ny - 1) return NaN;
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const v = g.vals, nx = g.nx;
    // NaN-aware: unfilled (no-data) corners are skipped, weights renormalized
    let s = 0, w = 0, q;
    q = v[iz * nx + ix];                 if (q === q) { const wt = (1 - fx) * (1 - fz); s += q * wt; w += wt; }
    q = v[iz * nx + ix + 1];             if (q === q) { const wt = fx * (1 - fz);       s += q * wt; w += wt; }
    q = v[(iz + 1) * nx + ix];           if (q === q) { const wt = (1 - fx) * fz;       s += q * wt; w += wt; }
    q = v[(iz + 1) * nx + ix + 1];       if (q === q) { const wt = fx * fz;             s += q * wt; w += wt; }
    return w > 0 ? s / w : NaN;
  }
  function heightAt(x, z) {
    // road surface (zones drape on this; debug). 0 when no mesh loaded.
    const v = bilin(hRoad, x, z);
    return Number.isNaN(v) ? 0 : v;
  }
  // Ground normal from the heightfield (world units per world unit),
  // central differences. Null when no field or at no-data edges.
  function groundNormalAt(x, z) {
    const g = hRoad || hGround;
    if (!g) return null;
    const e = g.cell;
    const hx1 = bilin(g, x + e, z), hx0 = bilin(g, x - e, z);
    const hz1 = bilin(g, x, z + e), hz0 = bilin(g, x, z - e);
    if (!Number.isFinite(hx1) || !Number.isFinite(hx0)
      || !Number.isFinite(hz1) || !Number.isFinite(hz0)) return null;
    const nx = -(hx1 - hx0) / (2 * e), nz = -(hz1 - hz0) / (2 * e);
    const l = Math.hypot(nx, 1, nz) || 1;
    return { nx: nx / l, ny: 1 / l, nz: nz / l };
  }
  // Authoritative ground query (Sideways physics): height + surface normal
  // in one call. Null when the car is off the sampled field (airborne).
  function sampleGround(x, z) {
    if(road95.active)return road95.active.sample(x,z);
    const g = hRoad || hGround;
    if (!g) return null;
    const h = bilin(g, x, z);
    if (!Number.isFinite(h)) return null;
    const n = groundNormalAt(x, z) || { nx: 0, ny: 1, nz: 0 };
    return { h, nx: n.nx, ny: n.ny, nz: n.nz };
  }
  function sampleH(x, z, game) {
    if(road95.active)return road95.active.sample(x,z)?.h ?? road95.active.ref;
    // blended ride height: road on-road, terrain off it (10..30u blend band
    // driven by the game's barrier distance; falls back to sampleRoad).
    const r = bilin(hRoad, x, z), t2 = bilin(hGround, x, z);
    // Mask-grass always reads the terrain field: the scoring mask runs
    // wider than the rendered road, so shoulders past the mesh edge must
    // use dirt height, never extrapolated road level (float over ditches).
    // NaN-safe fallbacks: missing terrain falls back to road, then 0.
    let onRoadMask = true;
    try { onRoadMask = game ? game.sampleRoad(x, z) : true; } catch {}
    if (!onRoadMask) {
      if (!Number.isNaN(t2)) return t2;
      if (!Number.isNaN(r)) return r;
      return 0;
    }
    let d = NaN;
    try { d = (game && game.distAt) ? game.distAt(x, z) : NaN; } catch {}
    if (Number.isNaN(d)) {
      let onR = true;
      try { onR = game ? game.sampleRoad(x, z) : true; } catch {}
      d = onR ? 0 : 50;
    }
    const t = Math.max(0, Math.min(1, (d - 10) / 20));
    let h;
    if (Number.isNaN(r)) h = t2;
    else if (Number.isNaN(t2)) h = r;
    else h = r * (1 - t) + t2 * t;
    return Number.isNaN(h) ? 0 : h;
  }
  function blurField(g, passes) {
    if (!g) return;
    const nx = g.nx, ny = g.ny;
    let src = g.vals;
    for (let p = 0; p < passes; p++) {
      const out = new Float32Array(src.length);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        let s = 0, c = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const xx = x + ox, yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue;
          const vv = src[yy * nx + xx];
          if (Number.isNaN(vv)) continue; // no-data stays no-data
          s += vv; c++;
        }
        out[y * nx + x] = c ? s / c : NaN;
      }
      src = out;
    }
    g.vals = src;
  }
  function liftZones() {
    // mesh tracks: drape ribbons over the heightfield; flat tracks: pin to lift.
    for (const m of zoneMeshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setY(i, trackGroup ? heightAt(p.getX(i), p.getZ(i)) + zoneLift : zoneLift);
      }
      p.needsUpdate = true;
    }
  }
  // Camera presets retain the same damped follow rig and only change its
  // local framing; omitted/invalid values cycle for the HUD button.
  function setViewMode(mode) {
    resetCameraHistory();
    if (mode && CAMERA_PRESETS.some((p) => p.id === mode)) viewMode = mode;
    else {
      const i = CAMERA_PRESETS.findIndex((p) => p.id === viewMode);
      viewMode = CAMERA_PRESETS[(i + 1) % CAMERA_PRESETS.length].id;
    }
    cameraControl.mode = 'chase'; cameraControl.keys.clear();
    actionCameraPass.enabled = lensActive();
    rig.pull = 1;
    freeLookReset();
    return cameraPreset().label;
  }
  function setCustomCam(slot) {
    const n = Math.max(1, Math.min(CAMERA_PIN_COUNT, Number(slot) || cameraControl.selectedSlot));
    cameraControl.selectedSlot = n;
    const pin = cameraControl.pins[n - 1];
    if (!pin) { if (n <= 4) setViewMode(['chase','drone','hood','highDrone'][n - 1]); return false; }
    cameraControl.mode = 'pinned'; cameraControl.activePinSlot = n; cameraControl.keys.clear();
    cameraControl.lens = pin.lens !== false; actionCameraPass.enabled = lensActive();
    attachCameraToPin(pin);
    camP.fov = Math.max(30, Math.min(110, pin.fov || 62)); camP.updateProjectionMatrix();
    return true;
  }
  function pinCustomCam(slot = cameraControl.selectedSlot) {
    const n = Math.max(1, Math.min(CAMERA_PIN_COUNT, Number(slot) || 1));
    cameraControl.selectedSlot = n;
    const pose = cameraWorldPose();
    const pin = cameraControl.pins[n - 1] = {
      x: pose.position.x, y: pose.position.y, z: pose.position.z,
      q: pose.quaternion.toArray(), relative: false, fov: camP.fov, lens: cameraControl.mode === 'chase' ? true : cameraControl.lens,
    };
    cameraControl.lens = pin.lens;
    writeCameraPins();
    cameraControl.mode = 'pinned'; cameraControl.activePinSlot = n;
    actionCameraPass.enabled = lensActive();
    cameraControl.keys.clear();
    attachCameraToPin(pin);
    return cameraControlState();
  }
  function flyCam(force) {
    const active = cameraControl.mode === 'fly';
    const enable = force === undefined ? !active : !!force;
    cameraControl.keys.clear(); freeLookReset();
    if (enable) {
      const dir = cameraWorldPose().quaternion;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(dir);
      resetCameraHistory();
      cameraControl.yaw = Math.atan2(-forward.x, -forward.z);
      cameraControl.pitch = Math.asin(Math.max(-1, Math.min(1, forward.y)));
      cameraControl.mode = 'fly';
      actionCameraPass.enabled = lensActive();
    } else {
      resetCameraHistory();
      cameraControl.mode = 'chase'; rig.init = false;
      actionCameraPass.enabled = viewMode === 'gopro';
    }
    return cameraControlState();
  }
  function flyState() { return cameraControlState(); }
  function flyMove(code, down) {
    if (cameraControl.mode !== 'fly') return false;
    if (down) cameraControl.keys.add(code); else cameraControl.keys.delete(code);
    return true;
  }
  function setFlyFov(value) {
    if (cameraControl.mode !== 'fly' && cameraControl.mode !== 'pinned') return camP.fov;
    camP.fov = Math.max(30, Math.min(110, Number(value) || camP.fov)); camP.updateProjectionMatrix();
    if (cameraControl.mode === 'pinned') { const p = cameraControl.pins[cameraControl.activePinSlot - 1]; if (p) { p.fov = camP.fov; writeCameraPins(); } }
    resetCameraHistory(); return camP.fov;
  }
  function selectTrailerSlot(slot) {
    cameraControl.selectedSlot = Math.max(1, Math.min(CAMERA_PIN_COUNT, Math.floor(Number(slot) || 1)));
    return cameraControlState();
  }
  function deleteTrailerPin(slot) {
    const n = Math.max(1, Math.min(CAMERA_PIN_COUNT, Math.floor(Number(slot) || 1)));
    cameraControl.pins[n - 1] = null; writeCameraPins();
    return cameraControlState();
  }
  function setTrailerLens(on) {
    cameraControl.lens = !!on;
    if (cameraControl.mode === 'pinned') { const p = cameraControl.pins[cameraControl.activePinSlot - 1]; if (p) { p.lens = cameraControl.lens; writeCameraPins(); } }
    actionCameraPass.enabled = lensActive(); resetCameraHistory(); return lensActive();
  }
  function setTrailerFlySpeed(value) { cameraControl.flySpeed = Math.max(0.2, Math.min(12, Number(value) || 1)); return cameraControl.flySpeed; }
  function setTrailerCaptureSize(w, h) {
    if (w == null) captureSize = null;
    else {
      if (![[1920,1080],[2560,1440],[3840,2160]].some(([a,b])=>a===w&&b===h)) throw new Error('Unsupported capture resolution');
      const gl = renderer.getContext();
      if (Math.max(w,h) > Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))) throw new Error('Capture resolution exceeds GPU limits');
      captureSize = {w,h};
    }
    resize(); resetCameraHistory();
    return {width:canvas.width,height:canvas.height};
  }
  // ---- wind: foliage shaders plus a lightweight pinned cloth solve for flags ----
  const windTime = { value: 0 };
  const flagClothStates = [];
  const flagWorldWind = prevailingWind.clone().normalize();
  const flagA = new THREE.Vector3(), flagB = new THREE.Vector3(), flagC = new THREE.Vector3();
  const bannerWindMaterials = new WeakSet();
  function addBannerWind(mat) {
    if (!mat || bannerWindMaterials.has(mat)) return;
    bannerWindMaterials.add(mat);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = windTime;
      sh.uniforms.uWind = windLevel;
      sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#if defined(USE_MAP) || defined(USE_UV)',
          '  float clothU = clamp(uv.x, 0.0, 1.0);',
          '  float clothV = clamp(uv.y, 0.0, 1.0);',
          '  float pinnedEdge = smoothstep(0.015, 0.38, clothU);',
          '  vec3 worldCloth = (modelMatrix * vec4(position, 1.0)).xyz;',
          '  float gust = 0.78 + 0.22 * sin(uTime * 0.53) + 0.14 * sin(uTime * 1.47 + 0.9);',
          '  float phase = uTime * 4.2 - clothU * 6.6 + clothV * 2.6 + worldCloth.x * 0.031 + worldCloth.z * 0.024;',
          '  float billow = (sin(phase) + 0.38 * sin(phase * 1.9 + clothV * 2.2)) * 0.34 * pinnedEdge * gust * (0.35 + uWind * 0.65);',
          '  transformed += normal * billow;',
          '  transformed.y += sin(phase * 0.8 + 1.2) * 0.055 * pinnedEdge * uWind;',
          '#endif',
        ].join('\n')
      );
    };
    mat.customProgramCacheKey = () => 'sideways-banner-cloth-wind-v1';
    mat.needsUpdate = true;
  }
  function addWind(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = windTime;
      sh.uniforms.uWind = windLevel;
      sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          '  vec4 ipos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
          '  float swayPh = ipos.x * 0.05 + ipos.z * 0.043;',
          '  float swayAmt = smoothstep(6.0, 70.0, position.y) * (0.45 + uWind * 0.55);',
          '  transformed.x += sin(uTime * 1.4 + swayPh) * swayAmt * 2.0;',
          '  transformed.z += cos(uTime * 1.1 + swayPh * 1.3) * swayAmt * 1.5;',
          '#endif',
        ].join('\n')
      );
    };
  }
  // Low-poly GLB flags need a little tessellation before vertex displacement;
  // otherwise whole triangles fold as rigid cards. Only subdivide small flag
  // meshes, once, so the cost stays bounded and the authored UVs are retained.
  function tessellateFlagGeometry(source) {
    const pos = source?.attributes?.position;
    const uv = source?.attributes?.uv;
    if (!pos || !uv || pos.count > 128 || source.morphAttributes?.position?.length) return source;
    let faces = [];
    const index = source.index;
    const count = index ? index.count : pos.count;
    const attrs = Object.entries(source.attributes);
    const readVertex = (i) => Object.fromEntries(attrs.map(([name, attr]) => [name, Array.from({ length: attr.itemSize }, (_, k) => k === 0 ? attr.getX(i) : k === 1 ? attr.getY(i) : k === 2 ? attr.getZ(i) : attr.getW(i))]));
    for (let i = 0; i + 2 < count; i += 3) faces.push([readVertex(index ? index.getX(i) : i), readVertex(index ? index.getX(i + 1) : i + 1), readVertex(index ? index.getX(i + 2) : i + 2)]);
    if (!faces.length || faces.length > 128) return source;
    for (let level = 0; level < 2; level++) {
      const next = [];
      const mid = (a, b) => Object.fromEntries(attrs.map(([name]) => [name, a[name].map((v, k) => (v + b[name][k]) * 0.5)]));
      for (const [a, b, c] of faces) {
        const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      }
      faces = next;
    }
    const out = new THREE.BufferGeometry();
    for (const [name, attr] of attrs) {
      const data = [];
      for (const face of faces) for (const vertex of face) data.push(...vertex[name]);
      out.setAttribute(name, new THREE.BufferAttribute(new Float32Array(data), attr.itemSize));
    }
    out.computeBoundingBox(); out.computeBoundingSphere();
    return out;
  }
  function isClothFlagGeometry(geometry) {
    if (!geometry) return false;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    const dims = [size.x, size.y, size.z].sort((a, b) => b - a);
    // A mast and its cloth can share a thin mesh. Merged track-wide signs use the material path.
    return size.y > 0.25 && dims[0] <= 16 && dims[1] >= 0.25
      && dims[2] <= Math.min(size.y, dims[1]) * 0.14
      && Math.max(size.y / Math.max(1e-4, dims[1]), dims[1] / Math.max(1e-4, size.y)) <= 8;
  }
  function makeFlagClothState(mesh) {
    const geometry = mesh && mesh.geometry;
    const pos = geometry && geometry.attributes.position;
    if (!pos || pos.count < 12) return null;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const size = box.getSize(new THREE.Vector3());
    const axisU = size.x >= size.z ? 0 : 2;
    const axisV = 1;
    const axisN = size.z < size.x ? 2 : 0;
    const low = box.min.getComponent(axisU), high = box.max.getComponent(axisU);
    const minV = box.min.y, height = Math.max(1e-4, box.max.y - minV);
    // A narrow footprint below the fabric identifies the rigid mast and
    // its side of attachment, even when both use the same material.
    let footLow = Infinity, footHigh = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > minV + height * 0.01) continue;
      const x = axisU === 0 ? pos.getX(i) : pos.getZ(i);
      footLow = Math.min(footLow, x); footHigh = Math.max(footHigh, x);
    }
    const mast = footHigh - footLow < (high - low) * 0.16;
    const minU = mast ? (footHigh + footLow) / 2 : low;
    const sign = high - minU >= minU - low ? 1 : -1;
    const width = Math.max(1e-4, high - minU, minU - low);
    const fixedWidth = (mast ? (footHigh - footLow) / 2 : 0) + width * 1e-4;
    const ids = new Uint32Array(pos.count);
    const lookup = new Map();
    const restList = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
      let id = lookup.get(key);
      if (id === undefined) {
        id = restList.length / 3;
        lookup.set(key, id);
        restList.push(x, y, z);
      }
      ids[i] = id;
    }
    const rest = new Float32Array(restList);
    const current = rest.slice(), previous = rest.slice();
    const pinned = new Uint8Array(rest.length / 3);
    for (let i = 0; i < pinned.length; i++) {
      pinned[i] = Math.abs(rest[i * 3 + axisU] - minU) <= fixedWidth ? 1 : 0;
    }
    const edgeMap = new Map();
    const faceCount = geometry.index ? geometry.index.count : pos.count;
    const vertexAt = (i) => geometry.index ? geometry.index.getX(i) : i;
    for (let i = 0; i + 2 < faceCount; i += 3) {
      const va = vertexAt(i), vb = vertexAt(i + 1), vc = vertexAt(i + 2);
      const tri = [ids[va], ids[vb], ids[vc]];
      for (const [a, b] of [[tri[0], tri[1]], [tri[1], tri[2]], [tri[2], tri[0]]]) {
        if (a === b) continue;
        const lo = Math.min(a, b), hi = Math.max(a, b), key = lo * pinned.length + hi;
        if (edgeMap.has(key)) continue;
        const dx = rest[lo * 3] - rest[hi * 3];
        const dy = rest[lo * 3 + 1] - rest[hi * 3 + 1];
        const dz = rest[lo * 3 + 2] - rest[hi * 3 + 2];
        const diagonal = Math.abs(dx) > width * 1e-5 && Math.abs(dy) > height * 1e-5;
        edgeMap.set(key, [lo, hi, Math.hypot(dx, dy, dz), diagonal ? 0.42 : 1]);
      }
    }
    const constraints = [...edgeMap.values()];
    if (!constraints.length || !pinned.some(Boolean)) return null;
    const edge = new Int32Array(constraints.length * 2);
    const lengths = new Float32Array(constraints.length);
    const stiffness = new Float32Array(constraints.length);
    constraints.forEach(([a, b, len, k], i) => { edge[i * 2] = a; edge[i * 2 + 1] = b; lengths[i] = len; stiffness[i] = k; });
    const normalSums = new Float32Array(rest.length);
    const state = { mesh, geometry, ids, rest, current, previous, pinned, edge, lengths, stiffness, width, height, minU, minV, sign, axisU, axisV, axisN, normalSums, accumulator: 0, time: 0 };
    mesh.updateWorldMatrix(true, false);
    const anchor = box.getCenter(new THREE.Vector3());
    anchor.setComponent(axisU, minU);
    const worldAnchor = mesh.localToWorld(anchor.clone());
    const along = new THREE.Vector3().setComponent(axisU, sign).transformDirection(mesh.matrixWorld);
    const yaw = Math.atan2(flagWorldWind.x, flagWorldWind.z) - Math.atan2(along.x, along.z);
    const pivot = new THREE.Matrix4().makeTranslation(worldAnchor.x, worldAnchor.y, worldAnchor.z);
    state.stream = mesh.matrixWorld.clone().invert().multiply(pivot)
      .multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(pivot.clone().invert()).multiply(mesh.matrixWorld);
    state.normalStream = new THREE.Matrix3().getNormalMatrix(state.stream);
    const seed = Math.sin(worldAnchor.x * 0.137 + worldAnchor.z * 0.193) * 43758.5453;
    const variation = seed - Math.floor(seed);
    state.flutterPhase = variation * Math.PI * 2;
    state.flutterRate = 3.5 + 1.6 * variation;
    state.gustDelay = worldAnchor.dot(flagWorldWind) / (CAM_S * prevailingWind.length());
    pos.setUsage(THREE.DynamicDrawUsage);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    return state;
  }
  function updateFlagCloth(dt) {
    if (!trackGroup || !trackGroup.visible || !flagClothStates.length) return;
    const fixed = 1 / 60, dt2 = fixed * fixed;
    for (const s of flagClothStates) {
      s.accumulator = Math.min(0.05, s.accumulator + Math.min(0.05, dt));
      let steps = 0;
      while (s.accumulator >= fixed && steps++ < 3) {
        s.accumulator -= fixed;
        s.time += fixed;
        const gustTime = s.time - s.gustDelay;
        const gust = 1 + 0.18 * Math.sin(gustTime * 0.31) + 0.08 * Math.sin(gustTime * 0.83);
        const strength = s.width * (1.5 + windLevel.value * 4.5);
        for (let i = 0; i < s.pinned.length; i++) {
          if (s.pinned[i]) continue;
          const k = i * 3;
          const u = Math.max(0, Math.min(1, (s.rest[k + s.axisU] - s.minU) * s.sign / s.width));
          const v = Math.max(0, Math.min(1, (s.rest[k + s.axisV] - s.minV) / s.height));
          const reach = u * (0.35 + 0.65 * u);
          const phase = s.time * s.flutterRate + s.flutterPhase - u * 6.6;
          // Tension from the hoist keeps the sheet extended. Gusts send
          // ripples towards the fly while gravity sags the unsupported end.
          const ripple = Math.sin(phase + v * 1.3) + 0.33 * Math.sin(phase * 1.7 + v * 3.1);
          const cross = s.width * reach * gust * ripple * (0.08 + 0.10 * windLevel.value);
          const sag = reach * Math.min(s.width, s.height) * (0.10 + 0.07 * Math.sin(phase * 0.8 + v));
          const fn = (s.rest[k + s.axisN] + cross - s.current[k + s.axisN]) * 72;
          const fv = (s.rest[k + s.axisV] - sag - s.current[k + s.axisV]) * 26;
          const fu = (s.rest[k + s.axisU] - s.current[k + s.axisU]) * 28 + s.sign * 1.5 * reach * strength * gust;
          for (let axis = 0; axis < 3; axis++) {
            const j = k + axis;
            const accel = axis === s.axisU ? fu : axis === s.axisV ? fv : fn;
            const velocity = (s.current[j] - s.previous[j]) * 0.953;
            s.previous[j] = s.current[j];
            s.current[j] += velocity + accel * dt2;
          }
        }
        for (let iteration = 0; iteration < 4; iteration++) {
          for (let e = 0; e < s.lengths.length; e++) {
            const a = s.edge[e * 2], b = s.edge[e * 2 + 1], ia = a * 3, ib = b * 3;
            let dx = s.current[ib] - s.current[ia], dy = s.current[ib + 1] - s.current[ia + 1], dz = s.current[ib + 2] - s.current[ia + 2];
            const d = Math.hypot(dx, dy, dz) || 1e-6;
            const factor = (d - s.lengths[e]) / d * 0.5 * s.stiffness[e];
            dx *= factor; dy *= factor; dz *= factor;
            if (!s.pinned[a] && !s.pinned[b]) {
              s.current[ia] += dx; s.current[ia + 1] += dy; s.current[ia + 2] += dz;
              s.current[ib] -= dx; s.current[ib + 1] -= dy; s.current[ib + 2] -= dz;
            } else if (s.pinned[a] && !s.pinned[b]) {
              s.current[ib] -= dx * 2; s.current[ib + 1] -= dy * 2; s.current[ib + 2] -= dz * 2;
            } else if (!s.pinned[a] && s.pinned[b]) {
              s.current[ia] += dx * 2; s.current[ia + 1] += dy * 2; s.current[ia + 2] += dz * 2;
            }
          }
        }
        for (let i = 0; i < s.pinned.length; i++) if (s.pinned[i]) {
          const k = i * 3;
          s.current[k] = s.previous[k] = s.rest[k];
          s.current[k + 1] = s.previous[k + 1] = s.rest[k + 1];
          s.current[k + 2] = s.previous[k + 2] = s.rest[k + 2];
        }
      }
      if (!steps) continue;
      const position = s.geometry.attributes.position, normal = s.geometry.attributes.normal;
      s.normalSums.fill(0);
      for (let i = 0; i < s.ids.length; i++) {
        const id = s.ids[i], k = id * 3;
        flagA.fromArray(s.current, k);
        if (!s.pinned[id]) flagA.applyMatrix4(s.stream);
        position.setXYZ(i, flagA.x, flagA.y, flagA.z);
      }
      const indices = s.geometry.index?.array;
      const vertexCount = indices ? indices.length : s.ids.length;
      for (let i = 0; i + 2 < vertexCount; i += 3) {
        const a = s.ids[indices ? indices[i] : i] * 3;
        const b = s.ids[indices ? indices[i + 1] : i + 1] * 3;
        const c = s.ids[indices ? indices[i + 2] : i + 2] * 3;
        flagA.set(s.current[b] - s.current[a], s.current[b + 1] - s.current[a + 1], s.current[b + 2] - s.current[a + 2]);
        flagB.set(s.current[c] - s.current[a], s.current[c + 1] - s.current[a + 1], s.current[c + 2] - s.current[a + 2]);
        flagC.crossVectors(flagA, flagB);
        s.normalSums[a] += flagC.x; s.normalSums[a + 1] += flagC.y; s.normalSums[a + 2] += flagC.z;
        s.normalSums[b] += flagC.x; s.normalSums[b + 1] += flagC.y; s.normalSums[b + 2] += flagC.z;
        s.normalSums[c] += flagC.x; s.normalSums[c + 1] += flagC.y; s.normalSums[c + 2] += flagC.z;
      }
      for (let i = 0; i < s.ids.length; i++) {
        const id = s.ids[i], k = id * 3;
        flagA.set(s.normalSums[k], s.normalSums[k + 1], s.normalSums[k + 2]).normalize();
        if (!s.pinned[id]) flagA.applyNormalMatrix(s.normalStream);
        normal.setXYZ(i, flagA.x, flagA.y, flagA.z);
      }
      position.needsUpdate = true; normal.needsUpdate = true;
    }
  }
  // ---- foliage models: owner-supplied GLB trees/bushes (src/models/foliage),
  // one cached part list per model, instanced per GLB mesh at plant time.
  const FOLIAGE = [
    { id: 'pine1', url: 'src/models/foliage/pine1.glb', kind: 'pine', s: 1.0, w: 0.30 },
    { id: 'pine2', url: 'src/models/foliage/pine2.glb', kind: 'pine', s: 1.0, w: 0.30 },
    { id: 'pine3', url: 'src/models/foliage/pine3.glb', kind: 'pine', s: 0.9, w: 0.08 },
    { id: 'oak1', url: 'src/models/foliage/oak1.glb', kind: 'oak', s: 0.72, w: 0.10 },
    { id: 'oak2', url: 'src/models/foliage/oak2.glb', kind: 'oak', s: 0.72, w: 0.09 },
    { id: 'oak3', url: 'src/models/foliage/oak3.glb', kind: 'oak', s: 0.72, w: 0.08 },
    { id: 'bush1', url: 'src/models/foliage/bush1.glb', kind: 'bush', s: 1.15, w: 0.02 },
    { id: 'bush2', url: 'src/models/foliage/bush2.glb', kind: 'bush', s: 1.15, w: 0.02 },
    { id: 'bush3', url: 'src/models/foliage/bush3.glb', kind: 'bush', s: 1.15, w: 0.01 },
  ];
  const foliageCache = new Map(); // id -> [{geo, mat}] (baked world transform, wind-hooked)
  const foliageLoading = new Map(); // id -> promise
  const foliageDraco = new DRACOLoader();
  foliageDraco.setDecoderPath('../draco/');
  const foliageLoader = new GLTFLoader();
  foliageLoader.setDRACOLoader(foliageDraco);
  function foliageParts(id) {
    const got = foliageCache.get(id);
    if (got) return Promise.resolve(got);
    let p = foliageLoading.get(id);
    if (!p) {
      const def = FOLIAGE.find(f => f.id === id);
      p = new Promise((res, rej) => foliageLoader.load(def.url, (gltf) => {
        try {
          const parts = [];
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((o) => {
            if (!o.isMesh) return;
            const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
            let m = o.material;
            if (Array.isArray(m)) m = m[0];
            m = m.clone();
            if (m.map) anisoTex(m.map);
            if (m.normalMap) anisoTex(m.normalMap);
            // Smooth the authored leaf-mask edges when the renderer has MSAA.
            // This keeps cutout foliage from turning into jagged polygons.
            if (m.alphaTest > 0 && 'alphaToCoverage' in m) m.alphaToCoverage = true;
            // night legibility: unlit black foliage reads as flat cardboard
            // cutouts under a dim moon. A whisper of green-grey emissive
            // lifts the canopy blacks so shape survives without flattening
            // the day shading (emissive adds, it never washes).
            try {
              if (m.emissive && m.emissive.getHex() === 0) {
                m.emissive.setHex(0x141c14);
                m.emissiveIntensity = 0.5;
              }
            } catch {}
            addWind(m);
            m.needsUpdate = true;
            parts.push({ geo: g, mat: m });
          });
          foliageCache.set(id, parts);
          res(parts);
        } catch (e) { rej(e); }
      }, undefined, (e) => rej(e)));
      foliageLoading.set(id, p);
      p.catch(() => foliageLoading.delete(id));
    }
    return p;
  }
  // preload all foliage next to the car (fire and forget — trees pop in)
  function preloadFoliage() { for (const f of FOLIAGE) foliageParts(f.id).catch(() => {}); }
  // live detail sets for the quality toggle (bushes off + half trees on Low)
  const foliageSets = [];
  function applyFoliageDetail() {
    // Low shows a quarter of trees (heavy 1M+ tri tracks need the vertex
    // budget for the mesh itself); Med 80%, High full.
    // Low hides ALL planted forest (each oak/pine GLB is 1–2MB / tens of
    // thousands of tris; 120 of them dwarf the track mesh itself and sank
    // backwoods to ~38fps). Med 80%, High full.
    const f = quality === 'low' ? 0 : quality === 'med' ? 0.8 : 1;
    for (const s of foliageSets) {
      for (const m of s.bushes) m.visible = quality !== 'low' && f > 0;
      for (const m of s.bushes) m.castShadow = quality === 'high';
      for (const [mesh, full] of s.treeFull) {
        if (quality === 'low') { mesh.visible = false; continue; }
        mesh.visible = true;
        mesh.count = Math.max(1, Math.floor(full * f));
        mesh.castShadow = quality === 'high';
      }
    }
    // Low skips image-based lighting (PMREM env on every Standard material
    // is a per-fragment cost; the baked art + hemi/sun carry Low fine).
    try { scene.environment = quality === 'low' ? null : bakedEnv; } catch {}
  }
  async function plantFoliage(track, cntR, nx, ny, X0, Z0, CELL) {
    // Seeded scatter of owner-supplied GLB trees/bushes on grass cells.
    // (world space -> parented under trackGroup via worldToLocal, so it
    // follows track visibility/registration, same as the old cone pines).
    let seed = 0;
    for (const c of String(track.id)) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const MIX = {
      sideways: { pine: 0.45, oak: 0.20, bush: 0.35, trees: 100, bushes: 30 },
      backwoods: { pine: 0.55, oak: 0.15, bush: 0.30, trees: 120, bushes: 40 },
      // Heavy sketchfang meshes (race 46MB/1.4M tris, short 26MB): fewer
      // trees keeps frame time down where the mesh itself is the cost.
      race: { pine: 0.45, oak: 0.20, bush: 0.35, trees: 80, bushes: 24 },
      short: { pine: 0.45, oak: 0.20, bush: 0.35, trees: 70, bushes: 20 },
    }[track.id] || { pine: 0.40, oak: 0.25, bush: 0.35, trees: 120, bushes: 50 };
    // weighted model table: track kind-mix x within-kind model weight
    const kindSum = {};
    for (const f of FOLIAGE) kindSum[f.kind] = (kindSum[f.kind] || 0) + f.w;
    const table = [];
    let total = 0;
    for (const f of FOLIAGE) { total += (MIX[f.kind] || 0) * f.w / kindSum[f.kind]; table.push([total, f]); }
    const pick = () => {
      const r = rnd() * total;
      for (const [a, f] of table) if (r <= a) return f;
      return table[table.length - 1][1];
    };
    const tg = trackGroup, url = trackMeshUrl; // supersede guard for the awaits below
    const sx = track.start ? track.start.x : 1e9, sz = track.start ? track.start.y : 1e9;
    function scatter(count, apron, pad) {
      const out = [];
      let guard = 0;
      while (out.length < count && guard++ < count * 60) {
        const cx = 1 + Math.floor(rnd() * (nx - 2));
        const cz = 1 + Math.floor(rnd() * (ny - 2));
        // reject road cells + apron (trees 3 cells/60u, bushes 2 cells/40u)
        let bad = false;
        for (let oz = -apron; oz <= apron && !bad; oz++) for (let ox = -apron; ox <= apron; ox++) {
          const xx = cx + ox, zz = cz + oz;
          if (xx < 0 || zz < 0 || xx >= nx || zz >= ny) continue;
          if (cntR[zz * nx + xx] > 0) { bad = true; break; }
        }
        if (bad) continue;
        const x = X0 + (cx + 0.5) * CELL, z = Z0 + (cz + 0.5) * CELL;
        const dx = x - sx, dz = z - sz;
        if (dx * dx + dz * dz < pad * pad) continue; // keep the start pad clear
        const h = bilin(hGround, x, z);
        if (!Number.isFinite(h)) continue;
        out.push([x, h, z, 0.75 + rnd() * 0.7, pick()]);
      }
      return out;
    }
    const slots = scatter(MIX.trees, 3, 160).concat(scatter(MIX.bushes, 2, 120));
    if (!slots.length) return;
    // load the used models (cached across tracks), then build
    const need = [...new Set(slots.map(s => s[4].id))];
    try { await Promise.all(need.map(id => foliageParts(id))); }
    catch (e) { console.warn('[3d] foliage load failed', e); }
    if (trackGroup !== tg || trackMeshUrl !== url || !trackGroup) return; // superseded
    const group = new THREE.Group();
    group.name = 'planted-foliage';
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const pv = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
    const set = { bushes: [], treeFull: new Map() };
    for (const def of FOLIAGE) {
      const list = slots.filter(s => s[4] === def);
      if (!list.length) continue;
      const parts = foliageCache.get(def.id);
      if (!parts) continue;
      for (const part of parts) {
        const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
        im.castShadow = true; im.receiveShadow = true;
        im.userData.sharedFoliage = true; // cached geo/mat survive track switches
        list.forEach((s, i) => {
          const sc = s[3] * def.s;
          pv.set(s[0], s[1] + (def.kind === 'bush' ? -0.5 : -1), s[2]);
          e.set(0, rnd() * Math.PI * 2, 0); q.setFromEuler(e);
          sv.set(sc, sc * (0.92 + rnd() * 0.16), sc);
          m4.compose(pv, q, sv);
          im.setMatrixAt(i, m4);
          col.setScalar(0.85 + rnd() * 0.25); // subtle per-tree brightness
          im.setColorAt(i, col);
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        // instance matrices are world-space; expand culling spheres to cover them
        im.computeBoundingSphere();
        group.add(im);
        if (def.kind === 'bush') set.bushes.push(im);
        else set.treeFull.set(im, list.length);
      }
    }
    if (!group.children.length) return;
    // world -> track-local (trackGroup carries scale + offset registration)
    trackGroup.updateMatrixWorld(true);
    group.updateMatrixWorld(true);
    const inv = trackGroup.matrixWorld.clone().invert();
    group.matrixAutoUpdate = false;
    group.matrix.copy(inv);
    group.matrixWorldNeedsUpdate = true;
    trackGroup.add(group);
    foliageSets.push(set);
    applyFoliageDetail();
  }
  // ---- mesh classification for height + shadow work. Mesh names are
  // reliable on some tracks (Circuit_Road_0, Road_Part_xx) and generic on
  // others (backwoods: Object_1..N), but MATERIAL names stay meaningful
  // (Asphalt / Ground / Leafs_Mat / ...), so both are tested. Mesh-name
  // hits always win; material names only ADD neutrally-named meshes.
  function matStrOf(o) {
    const mt = o.material;
    const ms = Array.isArray(mt) ? mt : (mt ? [mt] : []);
    return ms.map(m => (m && m.name) || '').join(' ');
  }
  // Node names carry meaning mesh names don't: backwoods (and some sketchfab
  // tracks) name every MESH generically (Object_1..N) while the meaningful
  // labels (Barrier.001, FenceGrill, lamp poles...) live on ancestor NODES.
  // Match against the whole chain so rails/walls/lamps classify correctly.
  function chainStrOf(o) {
    const parts = [o.name || '', matStrOf(o)];
    let p = o.parent, depth = 0;
    while (p && p !== trackGroup && depth++ < 8) {
      if (p.name) parts.push(p.name);
      p = p.parent;
    }
    return parts.join(' ');
  }
  // Map Maker is a structured export, not a legacy hand-authored venue.
  // GLTFLoader may put node extras on a Group containing multiple primitives.
  function importedRole(o, root) {
    for (let p = o; p; p = p.parent) {
      const kind = p.userData?.kind;
      if (typeof kind === 'string' && kind.trim()) return kind.trim().toUpperCase();
      if (p === root) break;
    }
    return 'PROP';
  }
  const importedFoliage = /^(TREE|GRASS|GRASS_DETAIL|BUSH|ROCK|FLOWER)$/;
  const importedSurface = /^(ROAD|SIDE_ROAD|TERRAIN|VERGE|GROUND|BACKDROP|KERB|CURB|GUTTER|SIDEWALK|FOOTPATH|DRIVEWAY|ROAD_MARKING)$/;
  const importedArchitecture = /^(BUILDING|STRUCTURE|WALL|RETAINING_WALL|FURNITURE|SIGN|GUIDEPOSTS|GUARDRAIL|BARRIER|FENCE|KERB|CURB|GUTTER|SIDEWALK|FOOTPATH|DRIVEWAY|ROAD_MARKING)$/;
  const importedHelper = /^(COLLISION|COLLIDER|SPAWN|CHECKPOINT|HELPER)$/;
  // No legacy substring-based hiding here: STREET contains TREE, and
  // architectural glass is not a parked-car windshield. Keep unknown roles.
  function importedVisualPolicy(role) {
    return {
      visible: !importedHelper.test(role),
      foliage: importedFoliage.test(role),
      surface: importedSurface.test(role),
      doubleSided: importedArchitecture.test(role),
      marking: role === 'ROAD_MARKING',
    };
  }
  const ROAD_MESH_RE = /road|kerb|curb|tarmac|parking|white_line|pitlane|startline|oval/i;
  const ROAD_MAT_RE = /asphalt|road|kerb|curb|tarmac|white_line/i;
  const GND_MESH_RE = /terrain|ground|runoff/i;
  const GND_MAT_RE = /ground|grass|dirt|sand|terrain/i;
  const SKIP_MESH_RE = /wall|collid|rail|flag|tent|tower|tree|stand|pit|building|bridge/i;
  const SKIP_MAT_RE = /leaf|foliage|tree|glass|banner|brand|decal|metal|fabric|tent|tower|pole|stand|pit|building|bridge|fence|rail|sign|lamp|light|rmagic|mazda|subaru|varis|wheel|calip/i;
  // Sideways comp oval names EVERY mesh vdc_wallstadium_2021.NNN (the name
  // carries no meaning: the same label sits on asphalt, fences, buildings
  // and trees), so mesh-name evidence is void there — classify by material
  // alone. Without this carve-out the generic mesh regexes nuke all 105
  // meshes via /wall/ (no road, no ground, every triangle a fence rail).
  const SIDEWAYS_MESH_RE = /wallstadium/i;
  const SW_ROAD_MAT = /asphalt_center|^lines$|^meta$|skidmarksstart|park_9_ladeada|park_7_vertical|park_5|park_6|bajadita|gravelac|centro_pasto/i;
  const SW_GND_MAT = /pasto|borde_pasto|centro_pasto|ground|grass|dirt|sand|terrain/i;
  // Fence-worthy sideways materials: ground-hugging barrier rings, the cone
  // lines, and the start-light pylons. neumaticosL is flat painted tire art
  // (51k verts at y<1 site-wide) — railing it would wall off the track, so it
  // stays out. Overhead-only spans (signs, elevated decor) are dropped by the
  // height filter in the collector below. Buildings stay visual-only.
  // CONES (conoroj2/conoama) are visual-only, NOT fences: the owner rows
  // them across the straight as decoration and a solid 29-dot cone line
  // sealed the racing line in two places. Smashable, like real VDC.
  const SW_FENCE_MAT = /reja|barrera|muro|caucho|rail01|tronco|madera|nrja|grid 01|puas|metalcolor|luces_prncpal/i;
  // Mt.Drift (owner Cougar mountain GLB): meshes carry cougarctNNN_DFF_
  // prefixes but the names alone don't say road vs ground (the 'black'
  // vertical sign would otherwise classify as roadside furniture at best,
  // scenery at worst), so mesh-name evidence decides inside this carve-out.
  // Road: roadmd/road05c/roadmdgrav/skid ribbons + roaddecals + Untitled
  // slabs ('black' matches nothing and stays structural). Ground: grass /
  // grasstrs / cliff / bgrad / perilla002 terrain. Sand-bowl meshes
  // (Sand_*) sit top-level and fall through to the generic sand rules.
  const MT_MESH_RE = /cougarct/i;
  const MT_ROAD_MESH = /roadmd|road05c|roadmdgrav|skid|roaddecals|untitled/i;
  const MT_GND_MESH = /grass|grasstrs|cliff|bgrad|perilla002/i;
  // The authored Mt.Drift sand is a real textured driving surface, not a
  // helper overlay or a lamp. GLTFLoader sanitizes spaces/punctuation in names.
  function isMtSandMesh(o) {
    if (!/mtdrift-track/i.test(trackMeshUrl || '')) return false;
    for (let n = o; n && n !== trackGroup; n = n.parent) {
      const name = (n.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (/^sand slightly slower driving(?: |$)|^driftable sand zones(?: |$)/.test(name)) return true;
    }
    return false;
  }
  function isRoadMesh(o, nm, ms) {
    // Put sand in the ride/support field, but never in the wet-asphalt material pass.
    if (isMtSandMesh(o)) return true;
    if(o.userData.mmRole)return /^(ROAD|SIDE_ROAD)$/.test(o.userData.mmRole);
    if (SIDEWAYS_MESH_RE.test(nm)) return SW_ROAD_MAT.test(ms);
    if (MT_MESH_RE.test(nm)) return MT_ROAD_MESH.test(nm);
    if (ROAD_MESH_RE.test(nm)) return true;
    if (SKIP_MESH_RE.test(nm)) return false;
    return ROAD_MAT_RE.test(ms) && !SKIP_MAT_RE.test(ms);
  }
  function isGroundMesh(o, nm, ms) {
    if(o.userData.mmRole)return /^(TERRAIN|VERGE|GROUND)$/.test(o.userData.mmRole);
    if (SIDEWAYS_MESH_RE.test(nm)) return SW_GND_MAT.test(ms);
    if (MT_MESH_RE.test(nm)) return MT_GND_MESH.test(nm) && !MT_ROAD_MESH.test(nm);
    if (GND_MESH_RE.test(nm)) return true;
    if (SKIP_MESH_RE.test(nm)) return false;
    return GND_MAT_RE.test(ms) && !SKIP_MAT_RE.test(ms);
  }
  // ---- night stadium lights: real spotlights (no shadows — perf) hung on
  // the track's own lamp/floodlight meshes, plus their glass flared up.
  // Rebuilt per track (positions are world-space, track is static).
  const stadiumGroup = new THREE.Group();
  scene.add(stadiumGroup);
  // Owner's full Sideways map (src/models/sideways-lights.glb): retextured
  // track + placed towers + traffic lights + leaderboard, all in the track
  // frame. Added as a VISUAL-ONLY sibling of trackGroup with the track fit
  // copied onto it — collision, rails, fences, zones, mask and heightfields
  // all come from the CURRENT build (sideways-track.glb + walls/fences/
  // zones/mask/.f32, extracted before this runs) and never see this group.
  const lightsGroup = new THREE.Group();
  scene.add(lightsGroup);
  const SW_LIGHTS_URL = 'src/models/sideways-lights.glb';
  let swLightsCache = null; // Promise<GLTF|null>, shared across rebuilds
  function loadSidewaysLights() {
    if (!swLightsCache) {
      swLightsCache = (async () => {
        try {
          const draco = new DRACOLoader();
          draco.setDecoderPath('../draco/');
          const loader = new GLTFLoader();
          loader.setDRACOLoader(draco);
          return await loader.loadAsync(SW_LIGHTS_URL);
        } catch (e) { console.warn('[3d] sideways lights failed', e); return null; }
      })();
    }
    return swLightsCache;
  }
  let stadiumToken = 0; // async owner-rig builds: only the latest may land
  let stadiumPromise = Promise.resolve(); // install awaits it: no half-lit first frame
  let lampSeq = 0, lampLi = 0;
  const tag = (o) => { o.userData.lampIdx = lampLi; return o; };
  // ---- owner-map Sideways rig state (visuals + wired boards/traffic) ----
  let swRigOn = false; // owner visuals installed for this track
  let swBoards = []; // {kind, cv, ctx, tex} live leaderboard canvases
  let swPoles = []; // debug: authored pole groups {x,y,z,top,lenses[]} from the last SW install
  let swBoardRows = []; // [{name, score}] from main.js (dirty-flagged)
  let swBoardsDirty = true;
  let swTraffic = null; // cloned mats: {red, green, orange, beac1, beac2, lbR, lbO, lbG}
  let swClockLast = '', swScoreAccum = 1;
  let stadiumMats = [];
  let haloMats = []; // every lamp-glow SpriteMaterial, so the panel owns them
  // Forward-renderer light budget: every SpotLight in the scene adds
  // per-fragment cost to ALL materials, even at intensity 0 (three.js keeps
  // it in the shader while visible). Med/High died partly on 8 stadium
  // spots + 2 headlights + sun + hemi = 12 lights. Gate the count by
  // quality and fully hide (visible=false) what is off — invisible lights
  // are excluded from the shader entirely.
  // ---- owner-map Sideways install: full visual swap, zero gameplay change
  // The whole owner scene (retextured map, towers, traffic lights,
  // leaderboard, rocks, tarp) renders as authored; every lens in the owner's
  // 13 Light.* heads gets its own light source, one spot + shaft per pole;
  // our mast + bulb/halo/shaft/spot kit (the file ships floating heads);
  // blank leaderboard displays become live canvas textures; traffic-light
  // materials are cloned and driven by race state in updateSidewaysRig.
  // Collision/rails/fences/zones/mask/heightfields are the CURRENT build's
  // (extracted from sideways-track.glb + data files) — this group is never
  // scanned for any of it (sibling of trackGroup, not a child).
  function installSidewaysVisuals(g) {
    if (!trackGroup) return;
    swRigOn = false; swBoards = []; swPoles = []; swTraffic = null; swBoardsDirty = true;
    lightsGroup.position.copy(trackGroup.position);
    lightsGroup.scale.copy(trackGroup.scale);
    lightsGroup.rotation.set(0, 0, 0);
    lightsGroup.clear();
    // hide the old look: gameplay data is already extracted, so visibility
    // changes nothing but pixels
    trackGroup.traverse((o) => { if (o.isMesh) o.visible = false; });
    const key = (n) => (n || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const child of g.scene.children) lightsGroup.add(child.clone(true));
    lightsGroup.updateMatrixWorld(true);
    lightsGroup.traverse(o => {
      if (o.isMesh && isRoadMesh(o,chainStrOf(o),matStrOf(o))) {
        const materials=wetRoadMaterials([].concat(o.material));
        o.material=Array.isArray(o.material) ? materials : materials[0];
      }
      if (!o.isMesh || !/flag|banner/i.test(chainStrOf(o) + matStrOf(o))) return;
      if (isClothFlagGeometry(o.geometry)) {
        o.geometry = tessellateFlagGeometry(o.geometry.clone());
        const cloth = makeFlagClothState(o);
        if (cloth) flagClothStates.push(cloth);
      } else for (const m of [].concat(o.material)) addBannerWind(m);
    });
    // tree cutout conversion: the owner's canopy billboards ship alpha-BLEND,
    // so three sorts them per-object-center and blends whole quads —
    // overlapping canopies flip order on slight camera moves, flashing
    // veil-like squares around the lamps, and their translucent texels haze
    // everything behind. Cutout (same leaf pixels, hard edge) keeps the
    // trees and kills the popping; ground decals/banners stay blended.
    try {
      const treeDone = new Set();
      lightsGroup.traverse((o) => {
        if (!o.isMesh) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) {
          if (!m || treeDone.has(m)) continue;
          if (/^(yorkshire|wintertrees|ash_\d|broad_\d|lime_\d|tronco)/i.test(m.name || '')) {
            treeDone.add(m);
            m.transparent = false;
            m.alphaTest = 0.45;
            m.depthWrite = true;
            m.side = THREE.DoubleSide;
            m.needsUpdate = true;
          }
        }
      });
    } catch {}
    // shadows: everything receives, only tall stuff casts
    const bb = new THREE.Box3();
    lightsGroup.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      try {
        bb.setFromObject(o);
        o.castShadow = isFinite(bb.min.y) && isFinite(bb.max.y) && (bb.max.y - bb.min.y) > 25;
      } catch { o.castShadow = false; }
    });
    applyWetRoad();
    // sort nodes: tower heads vs leaderboard boards vs traffic lights
    const headNodes = [], boardNodes = {};
    const trafficNodes = { red: [], green: [], orange: [], beac1: [], beac2: [], lbR: [], lbO: [], lbG: [] };
    for (const child of lightsGroup.children) {
      const k = key(child.name);
      if (/^light\d+$/.test(k) || k === 'cylinder') { headNodes.push(child); continue; }
      if (k === 'topreadoutsideways') boardNodes.top = child;
      else if (k === 'middlereadoutdriftday') boardNodes.mid = child;
      else if (k === 'localtimezoneactualtime') boardNodes.clock = child;
      else if (k === 'lapdriftpointsreadout') boardNodes.lap = child;
      else if (/^pos\d+driftpoints$/.test(k)) {
        const n = parseInt(k.slice(3), 10);
        if (n >= 1 && n <= 10) boardNodes['pos' + n] = child;
      }
      else if (k === 'redlights') trafficNodes.red.push(child);
      else if (k === 'greenlights') trafficNodes.green.push(child);
      else if (k === 'orangelights') trafficNodes.orange.push(child);
      else if (k.indexOf('smallorangelightontopoftrafficlights1') === 0) trafficNodes.beac1.push(child);
      else if (k.indexOf('smallorangelightontopoftrafficlights2') === 0) trafficNodes.beac2.push(child);
      else if (k === 'leaderboardredlight') trafficNodes.lbR.push(child);
      else if (k === 'leaderboardorangelight') trafficNodes.lbO.push(child);
      else if (k === 'leaderboardgreenlight') trafficNodes.lbG.push(child);
    }
    // blank displays -> live canvas textures (unlit: readable day and night)
    const boardDefs = [
      ['top', 512, 128], ['mid', 512, 128], ['clock', 256, 64], ['lap', 256, 64],
      ['pos1', 256, 64], ['pos2', 256, 64], ['pos3', 256, 64], ['pos4', 256, 64],
      ['pos5', 256, 64], ['pos6', 256, 64], ['pos7', 256, 64], ['pos8', 256, 64],
      ['pos9', 256, 64], ['pos10', 256, 64],
    ];
    for (const [kind, W, H] of boardDefs) {
      const node = boardNodes[kind];
      if (!node) continue;
      const meshes = [];
      node.traverse((o) => { if (o.isMesh) meshes.push(o); });
      if (!meshes.length) continue;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      for (const m of meshes) m.material = new THREE.MeshBasicMaterial({ map: tex });
      swBoards.push({ kind, cv, ctx: cv.getContext('2d'), tex });
    }
    // traffic: clone materials (never fight shared mats), drive emissive
    const grab = (nodes) => {
      const mats = [];
      for (const nd of nodes) {
        nd.traverse((o) => {
          if (!o.isMesh) return;
          const wasArr = Array.isArray(o.material);
          const src = wasArr ? o.material : [o.material];
          const cl = src.map((m) => m.clone());
          o.material = wasArr ? cl : cl[0];
          for (const c of cl) mats.push(c);
        });
      }
      return mats;
    };
    if (trafficNodes.red.length || trafficNodes.green.length) {
      swTraffic = {
        red: grab(trafficNodes.red), green: grab(trafficNodes.green),
        orange: grab(trafficNodes.orange),
        beac1: grab(trafficNodes.beac1), beac2: grab(trafficNodes.beac2),
        lbR: grab(trafficNodes.lbR), lbO: grab(trafficNodes.lbO), lbG: grab(trafficNodes.lbG),
      };
    }
    // lamp kit on the AUTHORed multi-lens heads: a real light source on
    // EVERY lens where the owner's meshes are (each Light.* node carries
    // its own 3-6 lamp lenses). No new poles — the map models its own.
    const ctr = new THREE.Vector3();
    const lv = new THREE.Vector3();
    const poles = []; // {x,y,z,top,lenses:[{x,y,z,s}]}
    for (const h of headNodes) {
      h.updateMatrixWorld(true);
      const lenses = [];
      h.traverse((o) => {
        if (!o.isMesh) return;
        // drive the authored lens glass itself (clone per mesh; day keeps
        // the authored texture at emissive 1.0, night flares via stadiumMats)
        const wasArr = Array.isArray(o.material);
        const src = wasArr ? o.material : [o.material];
        const cl = src.map((m) => {
          const c = m.clone();
          // floodlights punch through haze in real life: no fog on the lens
          // glass either, or distant heads fog out to black with the sky
          c.fog = false;
          if (c.emissive) { c.emissive.setRGB(1.0, 0.85, 0.62); c.emissiveIntensity = 1.0; }
          if (!stadiumMats.includes(c)) stadiumMats.push(c);
          return c;
        });
        o.material = wasArr ? cl : cl[0];
        // one light source per lens primitive (geometry groups = lenses)
        const pos = o.geometry.attributes.position, idx = o.geometry.index;
        const groups = o.geometry.groups.length ? o.geometry.groups : [{ start: 0, count: idx ? idx.count : pos.count }];
        for (const gr of groups) {
          let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9, n = 0;
          for (let i = gr.start; i < gr.start + gr.count; i++) {
            const vi = idx ? idx.getX(i) : i;
            lv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
            if (lv.x < mnx) mnx = lv.x; if (lv.y < mny) mny = lv.y; if (lv.z < mnz) mnz = lv.z;
            if (lv.x > mxx) mxx = lv.x; if (lv.y > mxy) mxy = lv.y; if (lv.z > mxz) mxz = lv.z;
            n++;
          }
          if (!n) continue;
          lenses.push({ x: (mnx + mxx) / 2, y: (mny + mxy) / 2, z: (mnz + mxz) / 2, s: Math.max(mxx - mnx, mxy - mny, mxz - mnz) });
        }
      });
      if (!lenses.length) continue;
      let px = 0, py = 0, pz = 0, ptop = -1e9;
      for (const L of lenses) { px += L.x; py += L.y; pz += L.z; if (L.y > ptop) ptop = L.y; }
      ctr.set(px / lenses.length, py / lenses.length, pz / lenses.length);
      poles.push({ x: ctr.x, y: ctr.y, z: ctr.z, top: ptop, lenses });
    }
    if (poles.length) {
      let ccx = 0, ccz = 0;
      for (const it of poles) { ccx += it.x; ccz += it.z; }
      ccx /= poles.length; ccz /= poles.length;
      poles.sort((a, b) => Math.atan2(a.x - ccx, a.z - ccz) - Math.atan2(b.x - ccx, b.z - ccz));
      const order2 = [];
      for (let k = 0; k < poles.length; k += 2) order2.push(k);
      for (let k = 1; k < poles.length; k += 2) order2.push(k);
      const glowMat = new THREE.SpriteMaterial({
        map: rebuildStadium.glowTex, transparent: true, opacity: 0.45,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      });
      // Do not add a single billboard at the fixture center. At distance it
      // reads as a glowing ball and hides the actual stadium lamp array.
      // Every authored lens gets its own small emitter and restrained halo.
      if (!rebuildStadium.authoredLensGeo) {
        rebuildStadium.authoredLensGeo = new THREE.SphereGeometry(1, 8, 6);
        rebuildStadium.authoredLensMat = new THREE.MeshBasicMaterial({
          color: 0xfff4dc, fog: false, toneMapped: false,
        });
      }
      haloMats.push(glowMat);
      for (const p of poles) {
        // Render one distinct warm-white emitter per modeled lens. The old
        // head-wide sprite merged the whole array into one white orb.
        for (const L of p.lenses) {
          const bulb = new THREE.Mesh(rebuildStadium.authoredLensGeo, rebuildStadium.authoredLensMat);
          const r = Math.max(0.42, Math.min(1.15, L.s * 0.28));
          bulb.scale.set(r, r, r * 0.45);
          bulb.position.set(L.x, L.y, L.z);
          bulb.userData.lampBulb = true; tag(bulb);
          stadiumGroup.add(bulb);
          const halo = new THREE.Sprite(glowMat);
          halo.material = glowMat;
          halo.scale.setScalar(Math.min(3.4, Math.max(1.1, L.s * 0.9)));
          halo.position.set(L.x, L.y, L.z);
          tag(halo);
          stadiumGroup.add(halo);
        }
      }
      for (const oi of order2) {
        const it = poles[oi];
        lampLi = lampSeq++;
        const target = aimNear(it.x, it.z) || new THREE.Vector3(it.x * 0.7, 0.5, it.z * 0.7);
        const sp = new THREE.SpotLight(0xdfe9ff, 0, 3000, 0.55, 0.9, 1.0);
        sp.position.set(it.x, it.top, it.z);
        sp.target.position.copy(target);
        tag(sp);
        stadiumGroup.add(sp);
        stadiumGroup.add(sp.target);
        const dir = target.clone().sub(sp.position);
        const len = dir.length();
        const rad = Math.tan(0.5) * len * 0.68;
        const beam = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 20, 6, true), rebuildStadium.beamMat);
        beam.position.copy(sp.position).addScaledVector(dir, 0.5);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
        tag(beam);
        stadiumGroup.add(beam);
      }
    } else if (!headNodes.length) {
      // file without heads: procedural fallback keeps the night lit
      buildProceduralTowers(towerRing());
    }
    swRigOn = true;
    swPoles = poles;
    swBoardsDirty = true;
    applyNightLights();
  }
  // leaderboard rows from main.js (local legends): redrawn on dirty
  function setSidewaysBoards(rows) {
    swBoardRows = Array.isArray(rows) ? rows.slice(0, 10) : [];
    swBoardsDirty = true;
  }
  function swPaint(b, title, lines, titleColor) {
    const { ctx, cv, tex } = b;
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#031304'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,255,150,0.28)'; ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (title) {
      ctx.fillStyle = titleColor || '#ffd27a';
      ctx.font = '900 ' + Math.floor(H * 0.34) + 'px ui-monospace, monospace';
      ctx.fillText(title, W / 2, lines && lines.length ? H * 0.26 : H / 2);
    }
    if (lines && lines.length) {
      ctx.fillStyle = '#9df2a8';
      ctx.font = '700 ' + Math.floor(H * (title ? 0.2 : 0.3)) + 'px ui-monospace, monospace';
      const y0 = title ? H * 0.52 : H * 0.3, step = (H - y0 - 6) / Math.max(1, lines.length);
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, y0 + step * (i + 0.5)));
    }
    tex.needsUpdate = true;
  }
  // per-frame: traffic states + clock + live score. Never throws into draw.
  function updateSidewaysRig(dt, game) {
    if (!swRigOn) return;
    try {
      const cd = game ? game.countdown : null;
      const counting = cd !== null && cd !== undefined && cd > 0.2;
      const t = performance.now() / 1000;
      const flash = (t % 0.8) < 0.4;
      const set = (mats, hex, on) => {
        if (!mats) return;
        for (const m of mats) {
          if (!m || !m.emissive) continue;
          if (on) { m.emissive.setHex(hex); m.emissiveIntensity = 2.6; }
          else { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
        }
      };
      if (swTraffic) {
        set(swTraffic.red, 0xff2a1a, counting);
        set(swTraffic.green, 0x2aff4a, !counting);
        set(swTraffic.orange, 0xff9a1a, false);
        set(swTraffic.beac1, 0xff9a1a, counting && flash);
        set(swTraffic.beac2, 0xff9a1a, counting && !flash);
        set(swTraffic.lbR, 0xff2a1a, counting);
        set(swTraffic.lbO, 0xff9a1a, false);
        set(swTraffic.lbG, 0x2aff4a, !counting);
      }
      if (swBoardsDirty) {
        swBoardsDirty = false;
        for (const b of swBoards) {
          if (b.kind === 'top') swPaint(b, 'SIDEWAYS', ['TOP 10']);
          else if (b.kind === 'mid') swPaint(b, 'DRIFT DAY', null);
          else if (b.kind.indexOf('pos') === 0) {
            const n = parseInt(b.kind.slice(3), 10);
            const r = swBoardRows[n - 1];
            swPaint(b, null, [r ? ('#' + n + ' ' + String(r.name || '?').slice(0, 12) + ' ' + Number(r.score || 0).toLocaleString()) : ('#' + n + ' ---')]);
          }
        }
      }
      const now = new Date();
      const stamp = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
      if (stamp !== swClockLast) {
        swClockLast = stamp;
        for (const b of swBoards) if (b.kind === 'clock') swPaint(b, null, [stamp]);
      }
      swScoreAccum += dt;
      if (swScoreAccum > 0.2) {
        swScoreAccum = 0;
        let total = 0;
        try {
          const s = game && game.score;
          if (s) total = Math.floor((s.banked || 0) + (s.combo || 0) * (s.multiplier || 1));
        } catch {}
        for (const b of swBoards) if (b.kind === 'lap') swPaint(b, 'SCORE', [String(total)]);
      }
    } catch {}
  }
  let stadiumActive = 8;
  function stadiumBudget() {
    const base = quality === 'low' ? 2 : quality === 'med' ? 4 : 6;
    // Heavy tracks carry 46MB/26MB of geometry already — cap floods so the
    // forward shader stays cheap where the mesh is the bottleneck.
    // (Authored masts carry many fixtures: every bulb/halo/shaft renders
    // regardless of budget — this only gates the real SpotLights.)
    const heavy = trackMeshUrl && (trackMeshUrl.includes('drift-race') || trackMeshUrl.includes('drift-short'));
    return heavy ? Math.min(base, 6) : base;
  }
  function applyStadiumDetail() {
    stadiumActive = stadiumBudget();
    applyNightLights();
  }
  // ---- night floodlight towers (reference: stadium corner masts) ----
  // Raceway ships its own masts in-GLB; Sideways lights the owner's 13
  // placed multi-lens poles in place (same track frame, zero new geometry).
  // Mt.Drift hangs its night on the owner's labelled lamp fixtures (same
  // frame, zero new geometry — never procedural towers there).
  // Everywhere else we erect procedural towers around the OUTSIDE of the
  // track, modeled on the reference photos: dark steel mast, crossarm, twin
  // LED-matrix panels (individual lenses, not a white ball), a soft
  // volumetric shaft per head, real spotlights on a budgeted subset.
  // Placement is pure wall-loop math (longest track.walls loop + 80u
  // outward) — no mesh-name guessing, so phantoms are impossible.
  let stadiumWalls = null; // set in setTrack: loops of [x, z] world pairs
  const TOWER_H = 250, TOWER_N = 8, TOWER_OUT = 80;
  // On-road test for tower bases: the road heightfield is finite on/near the
  // asphalt and NaN past the mesh edge (see buildField), so finite = mast
  // would stand in the driving line (validated failure: masts on the apex).
  function onRoadAt(x, z) {
    if (!hRoad) return false;
    try { return Number.isFinite(bilin(hRoad, x, z)); } catch { return false; }
  }
  function towerRing() {
    const loops = stadiumWalls;
    if (!loops || !loops.length) return [];
    let outer = loops[0];
    for (const l of loops) if (l.length > outer.length) outer = l;
    if (!outer || outer.length < 8) return [];
    let cx = 0, cz = 0;
    for (const p of outer) { cx += p[0]; cz += p[1]; }
    cx /= outer.length; cz /= outer.length;
    let baseY = 0;
    try {
      const bb0 = new THREE.Box3().setFromObject(trackGroup);
      if (isFinite(bb0.min.y)) baseY = bb0.min.y;
    } catch {}
    const pts = [];
    for (let i = 0; i < TOWER_N; i++) {
      const p = outer[Math.floor(i * outer.length / TOWER_N) % outer.length];
      let dx = p[0] - cx, dz = p[1] - cz;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      // Concave loops fold back on themselves: +OUT from one leg lands on
      // another leg's asphalt. Push outward until the base is off the road;
      // a slot with no clear ground is dropped (fewer towers beats a mast
      // standing in the driving line).
      let x = p[0] + dx * TOWER_OUT, z = p[1] + dz * TOWER_OUT;
      let pushes = 0;
      while (onRoadAt(x, z) && pushes < 12) { x += dx * 40; z += dz * 40; pushes++; }
      if (onRoadAt(x, z)) continue;
      let gy = baseY;
      try { const s = sampleGround(x, z); if (s && isFinite(s.h)) gy = s.h; } catch {}
      pts.push({ x, z, gy });
    }
    return pts;
  }
  // nearest lit zone point to (x, z): floods wash the asphalt next to
  // their own tower, never the infield grass
  const _aimV = new THREE.Vector3();
  function aimNear(x, z) {
    let target = null, best = Infinity;
    try {
      zoneGroup.updateMatrixWorld(true);
      for (const zg of zoneGroup.children) {
        const pos = zg.geometry && zg.geometry.attributes && zg.geometry.attributes.position;
        if (!pos) continue;
        const step = Math.max(1, Math.floor(pos.count / 24));
        for (let i = 0; i < pos.count; i += step) {
          _aimV.fromBufferAttribute(pos, i).applyMatrix4(zg.matrixWorld);
          const d = (_aimV.x - x) * (_aimV.x - x) + (_aimV.z - z) * (_aimV.z - z);
          if (d < best) { best = d; target = new THREE.Vector3(_aimV.x, 0.5, _aimV.z); }
        }
      }
    } catch {}
    return target;
  }
  // LED-matrix head texture, drawn from the reference close-up: dark
  // housing, 8x5 grid of round lenses. Lit = near-white cores; day =
  // dark glass. One shared texture per state for all towers.
  function ledPanelTex(lit) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 168;
    const g = c.getContext('2d');
    g.fillStyle = lit ? '#05070a' : '#14181d'; g.fillRect(0, 0, 256, 168);
    g.strokeStyle = lit ? '#232b34' : '#1f262d'; g.lineWidth = 6;
    g.strokeRect(3, 3, 250, 162);
    const cols = 8, rows = 5, cw = 256 / cols, ch = 168 / rows;
    for (let ix = 0; ix < cols; ix++) for (let iy = 0; iy < rows; iy++) {
      const x = ix * cw + cw / 2, y = iy * ch + ch / 2, r = Math.min(cw, ch) * 0.32;
      let grad;
      if (lit) {
        const v = 0.88 + Math.random() * 0.12;
        grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, 'rgba(255,255,255,' + v.toFixed(2) + ')');
        grad.addColorStop(0.45, 'rgba(225,238,255,' + (0.95 * v).toFixed(2) + ')');
        grad.addColorStop(1, 'rgba(160,190,235,0)');
      } else {
        grad = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
        grad.addColorStop(0, '#3a4550');
        grad.addColorStop(0.6, '#232b33');
        grad.addColorStop(1, '#10141a');
      }
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  // stadium starburst: photographic diffraction spikes (blown white core,
  // long horizontal streak + shorter vertical) over a soft round haze.
  // ONE shared texture, so every lamp on every track gets the reference
  // floodlight look. Per-pixel ImageData for full falloff control, built once.
  function stadiumGlowTex() {
    const S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const img = g.createImageData(S, S);
    const d = img.data, H = S / 2;
    for (let y = 0; y < S; y++) {
      const dy = (y - H + 0.5) / H;
      for (let x = 0; x < S; x++) {
        const dx = (x - H + 0.5) / H;
        const r2 = dx * dx + dy * dy;
        // Floodlight glare: broad veiling halo, hot lamp core, and long
        // directional diffraction streaks. Keep the texture centered on each
        // authored lamp so the glare stays in the world instead of following
        // camera motion as a screen overlay.
        const base = 0.82 * Math.exp(-r2 * 48) + 0.12 * Math.exp(-r2 * 8.5);
        const hs = Math.exp(-dy * dy * 900) * Math.exp(-dx * dx * 1.5);
        const vs = Math.exp(-dx * dx * 900) * Math.exp(-dy * dy * 5.5);
        const diagA = Math.exp(-Math.pow(dy - dx * 0.52, 2) * 1200) * Math.exp(-r2 * 1.2);
        const diagB = Math.exp(-Math.pow(dy + dx * 0.52, 2) * 1200) * Math.exp(-r2 * 1.2);
        let a = base + 0.95 * hs + 0.32 * vs + 0.22 * (diagA + diagB);
        if (a > 1) a = 1;
        // quad-edge kill: the horizontal spike still carries ~3% alpha at
        // the texture border, which reads as a hard square cutoff the moment
        // the sprite swings against dark sky. Force exactly 0 at the rim so
        // the quad boundary can never pop in/out with camera rotation.
        const eb = Math.max(Math.abs(dx), Math.abs(dy));
        a *= 1 - Math.pow(eb, 8);
        const i = (y * S + x) * 4;
        // white-hot core cooling to blue-white in the skirt
        const cool = Math.min(1, r2 * 2.2);
        d[i] = 255;
        d[i + 1] = Math.round(255 - 12 * cool);
        d[i + 2] = Math.round(255 - 30 * cool);
        d[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }
  if (!rebuildStadium.glowTex) rebuildStadium.glowTex = stadiumGlowTex();
  // Raceway's pole meshes share a metal atlas. Only this UV island covers the
  // outward-facing glass quads on its small and large floodlights. Copy those
  // exact triangles so the emission follows each housing's position and tilt.
  let raceLampFaces = null;
  function installRaceLampFaces() {
    const positions = [], texcoords = [];
    const point = new THREE.Vector3();
    trackGroup.traverse(mesh => {
      if (!mesh.isMesh || !/^Poles?_(M|XL)/i.test(mesh.name)) return;
      const { position, uv } = mesh.geometry.attributes;
      const indices = mesh.geometry.index;
      if (!indices || !uv) return;
      for (let i = 0; i < indices.count; i += 3) {
        const a = indices.getX(i), b = indices.getX(i + 1), c = indices.getX(i + 2);
        if (!onLampGlass(uv, a) || !onLampGlass(uv, b) || !onLampGlass(uv, c)) continue;
        for (const corner of [a, b, c]) {
          point.fromBufferAttribute(position, corner).applyMatrix4(mesh.matrixWorld);
          positions.push(point.x, point.y, point.z);
          texcoords.push((uv.getX(corner) - 0.767) / 0.2185, (uv.getY(corner) - 0.301) / 0.1696);
        }
      }
    });
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
    // One warm lamp and reflector inside each glass face. Black at the gasket
    // contributes zero light under additive blending, preserving the metal rim.
    const lens = document.createElement('canvas');
    lens.width = 128; lens.height = 96;
    const ctx = lens.getContext('2d');
    ctx.scale(128, 96);
    const glow = ctx.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.56);
    glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.18, '#fff5de');
    glow.addColorStop(0.42, '#d7c8a8'); glow.addColorStop(0.74, '#817968');
    glow.addColorStop(0.95, '#282620'); glow.addColorStop(1, '#000000');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1, 1);
    const map = new THREE.CanvasTexture(lens);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({map, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true,
      polygonOffsetFactor: -1, polygonOffsetUnits: -1});
    raceLampFaces = new THREE.Mesh(geometry, material);
    raceLampFaces.name = 'Raceway floodlight glass';
    stadiumGroup.add(raceLampFaces);
  }
  function onLampGlass(uv, corner) {
    const u = uv.getX(corner), v = uv.getY(corner);
    return u >= 0.766 && u <= 0.986 && v >= 0.300 && v <= 0.472;
  }
  function releaseRaceLampFaces() {
    if (!raceLampFaces) return;
    raceLampFaces.removeFromParent();
    raceLampFaces.geometry.dispose();
    raceLampFaces.material.map.dispose();
    raceLampFaces.material.dispose();
    raceLampFaces = null;
  }
  // Owner scenery is a sibling of the physics track, including the entire stadium.
  // Invalidate outstanding lighting loads even for tracks with no stadium.
  const localBatches=[];
  function detachVenue(){
    ++stadiumToken;
    stadiumPromise=Promise.resolve();
    swRigOn=false; swBoards=[]; swPoles=[]; swTraffic=null; swBoardsDirty=true;
    releaseRaceLampFaces();
    stadiumGroup.clear(); lightsGroup.clear();
    stadiumMats=[]; haloMats=[]; rainLightRefs.length=0;
  }
  function cullLocal(eye){
    const scale=quality==='low'?.6:quality==='med'?.8:1;
    for(const b of localBatches){
      const range=b.radius+scale*b.limit;
      b.mesh.visible=b.center.distanceToSquared(eye)<=range*range;
      if(b.shadowRange) b.mesh.castShadow=quality==='high'&&b.mesh.visible; // shadow frustum performs caster culling, never car proximity
    }
  }
  function rebuildStadium() {
    releaseRaceLampFaces();
    while (stadiumGroup.children.length) stadiumGroup.remove(stadiumGroup.children[0]);
    lightsGroup.clear(); // owner rig is rebuilt per track, same as stadiumGroup
    stadiumMats = [];
    haloMats = [];
    if (!trackGroup) return;
    trackGroup.updateMatrixWorld(true);
    // Sideways: the owner's placed multi-lens poles (exact positions, zero
    // new geometry) replace both the pole scan and the procedural ring.
    // Mt.Drift: the owner's labelled lamp fixtures (see collectLampFixtures)
    // replace the procedural ring — no new poles on that map, ever.
    const isSW = !!trackMeshUrl && trackMeshUrl.indexOf('sideways-track') >= 0;
    const isMT = !!trackMeshUrl && trackMeshUrl.indexOf('mtdrift-track') >= 0;
    // ---- authored floodlight hardware: pole-top fixture clusters ----
    // Tracks whose GLB ships its own masts (Raceway Pole_M/Poles_XL runs)
    // get their lamps hung on the author geometry: world-space top-band
    // vertex clustering finds every head fixture (merged multi-pole runs
    // included: clusters are per-fixture, not per-mesh), whatever the node
    // transforms or naming. Near-neighbor cells merge (shaft-top + head-bar
    // of one mast share XZ); the survivor keeps the highest position.
    function collectPoleClusters() {
      const out = [];
      if (!trackGroup) return out;
      try {
        trackGroup.updateMatrixWorld(true);
        const v = new THREE.Vector3();
        trackGroup.traverse((o) => {
          if (!o.isMesh) return;
          const both = chainStrOf(o);
          if (!/pole/i.test(both)) return;
          if (/stand|building|bridge|tent|billboard|zone/i.test(both)) return;
          const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
          if (!pos || !pos.count) return;
          const idx = o.geometry.index;
          const n = idx ? idx.count : pos.count;
          if (n > 400000) return;
          let yT = -1e9, yB = 1e9;
          const step = n > 120000 ? 3 : 1;
          for (let i = 0; i < n; i += step) {
            const vi = idx ? idx.getX(i) : i;
            v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
            if (v.y > yT) yT = v.y;
            if (v.y < yB) yB = v.y;
          }
          if (!(yT > yB)) return;
          const cut = yT - Math.max(25, (yT - yB) * 0.15);
          const cells = new Map();
          for (let i = 0; i < n; i += step) {
            const vi = idx ? idx.getX(i) : i;
            v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
            if (v.y < cut) continue;
            const k = Math.floor(v.x / 12) + ',' + Math.floor(v.z / 12);
            let c = cells.get(k);
            if (!c) { c = { n: 0, x: 0, y: 0, z: 0 }; cells.set(k, c); }
            c.n++; c.x += v.x; c.y += v.y; c.z += v.z;
          }
          for (const c of cells.values()) {
            if (c.n < 6) continue;
            out.push({ x: c.x / c.n, y: c.y / c.n, z: c.z / c.n });
          }
        });
      } catch (e) { console.warn('[3d] pole scan failed', e); }
      const merged = [];
      for (const c of out) {
        let hit = null;
        for (const m of merged) {
          const dx = m.x - c.x, dz = m.z - c.z;
          if (dx * dx + dz * dz < 30 * 30) { hit = m; break; }
        }
        if (hit) { if (c.y > hit.y) { hit.x = c.x; hit.y = c.y; hit.z = c.z; } }
        else merged.push({ x: c.x, y: c.y, z: c.z });
      }
      merged.sort((a, b) => b.y - a.y);
      return merged.slice(0, 64);
    }
    // ---- owner-labelled lamp fixtures (Mt.Drift: "Green/Red Pit Light", ----
    // "lights_64HV"): hang real light sources on the map's own fixtures
    // instead of erecting new poles. Node/mesh-name only, never materials
    // (shared structural mats would false-positive); structural names
    // excluded; oversize meshes (the giant "Lights" rust structure) dropped
    // by the extent cap. Top-center of each head becomes the lamp point;
    // co-located heads (pit gantry green + red) merge into one.
    function collectLampFixtures() {
      const out = [];
      if (!trackGroup) return out;
      try {
        trackGroup.updateMatrixWorld(true);
        const bb = new THREE.Box3();
        trackGroup.traverse((o) => {
          if (!o.isMesh) return;
          const parts = [o.name || ''];
          let p = o.parent, depth = 0;
          while (p && p !== trackGroup && depth++ < 8) { if (p.name) parts.push(p.name); p = p.parent; }
          const nm = parts.join(' ');
          if (!/lamp|light|flood|lantern|neon|glow|pit/i.test(nm)) return;
          if (/pole|stand|tower|building|bridge|tent|elec|rusty|tire|wood|smallpost|concrete|zone|sand|collis/i.test(nm)) return;
          bb.setFromObject(o);
          if (!isFinite(bb.min.x) || !isFinite(bb.max.x)) return;
          const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
          if (Math.max(sx, sy, sz) > 120) return; // structures, not heads
          if (sy < 1) return;
          out.push({ x: (bb.min.x + bb.max.x) / 2, y: bb.max.y, z: (bb.min.z + bb.max.z) / 2 });
        });
      } catch (e) { console.warn('[3d] lamp scan failed', e); }
      const merged = [];
      for (const c of out) {
        let hit = null;
        for (const m of merged) {
          const dx = m.x - c.x, dz = m.z - c.z;
          if (dx * dx + dz * dz < 8 * 8 && Math.abs(m.y - c.y) < 12) { hit = m; break; }
        }
        if (hit) { if (c.y > hit.y) hit.y = c.y; }
        else merged.push({ x: c.x, y: c.y, z: c.z });
      }
      return merged.slice(0, 32);
    }
    // shared tower assets: dark steel, LED panels (lit/dark), glow, shaft
    if (!rebuildStadium.mastMat) {
      rebuildStadium.mastMat = new THREE.MeshStandardMaterial({ color: 0x232a32, roughness: 0.55, metalness: 0.6 });
      const mg = new THREE.CylinderGeometry(1.7, 2.8, TOWER_H, 10);
      mg.translate(0, TOWER_H / 2, 0); // base at group origin
      rebuildStadium.mastGeo = mg;
      rebuildStadium.baseGeo = new THREE.BoxGeometry(9, 7, 9);
      rebuildStadium.armGeo = new THREE.BoxGeometry(37, 2, 2);
      rebuildStadium.backGeo = new THREE.BoxGeometry(32, 11.5, 1.2);
      rebuildStadium.panelGeo = new THREE.PlaneGeometry(14.5, 9.5);
      rebuildStadium.ledLit = ledPanelTex(true);
      rebuildStadium.ledDark = ledPanelTex(false);
      rebuildStadium.panelMat = new THREE.MeshBasicMaterial({ map: rebuildStadium.ledDark });
      // view-soft shaft (NOT a solid triangle): bright at the lamp fading
      // out before the ground + fresnel rim fade. Alpha stays 1 because
      // AdditiveBlending weights by src alpha (alpha < 1 squares the falloff
      // and kills the shaft). Peak 0.12 stays under the 1.6 bloom threshold.
      rebuildStadium.beamMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { color: { value: new THREE.Color(0xd8d5ce) }, opacity: { value: 0.3 } },
        vertexShader: [
          'varying vec2 vUv; varying vec3 vN; varying vec3 vV;',
          'void main(){',
          '  vUv = uv;',
          '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  vN = normalMatrix * normal;',
          '  vV = -mv.xyz;',
          '  gl_Position = projectionMatrix * mv;',
          '}',
        ].join('\n'),
        fragmentShader: [
          'varying vec2 vUv; varying vec3 vN; varying vec3 vV;',
          'uniform vec3 color; uniform float opacity;',
          'void main(){',
          // ConeGeometry uv.y: 1 at the apex (lamp), 0 at the ground disc
          '  float along = vUv.y * vUv.y;',
          // apex kill: the cone tip is degenerate triangles with garbage
          // normals, which render as a hard bright vertical seam exactly at
          // the lamp. Soften the top few percent where the halo already owns
          // the source brightness.
          '  along *= smoothstep(1.0, 0.93, vUv.y);',
          '  float ndv = abs(dot(normalize(vN), normalize(vV)));',
          '  float across = pow(ndv, 1.6);',
          '  gl_FragColor = vec4(color * (opacity * along * across), 1.0);',
          '}',
        ].join('\n'),
      });
    }
    const mastMat = rebuildStadium.mastMat, panelMat = rebuildStadium.panelMat;
    // soft radial glow sprite shared by every lamp head (sells the source so
    // the ground wash reads as light, not a floating disc)
    const glowMat = new THREE.SpriteMaterial({
      map: rebuildStadium.glowTex, transparent: true, opacity: 0.45,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    haloMats.push(glowMat);
    // Every lamp gets a sequential budget index (authored hardware first, so
    // the track's own masts win the spotlight budget over procedural ones).
    // NOTE: one index per FIXTURE (all four parts share it) — the budget
    // gate is `li < stadiumActive`, so per-part indices would starve fixtures.
    // (lampSeq/lampLi/tag live in outer scope: the async Sideways installer
    // shares them. Reset per rebuild.)
    lampSeq = 0; lampLi = 0;
    // ---- the track's OWN floodlight hardware (Raceway Pole_M/Poles_XL) ----
    // Each pole-top fixture cluster found on an authored mast gets a full
    // lamp: emissive bulb + halo + volumetric shaft + real spotlight aimed
    // at the nearest asphalt. Tracks with their own masts (>=3 fixtures)
    // get NO procedural towers — the author's hardware carries the night.
    // (Sideways skips the mesh scan: its towers arrive as placed nodes from
    // sideways-lights.glb via buildSidewaysRig, same lamp kit + budget.
    // Mt.Drift skips procedural via its labelled lamps below, same kit.)
    // Mt.Drift uses the fixtures authored in its GLB. Do not infer lamps
    // from pole-shaped meshes there: the owner has a dedicated Lights
    // collection, and synthetic heads on scenery poles duplicate the setup.
    if ((trackMeshUrl || '').includes('drift-race-track')) installRaceLampFaces();
    const authored = (isSW || isMT) ? [] : collectPoleClusters();
    for (const c of authored) {
      lampLi = lampSeq++;
      const target = aimNear(c.x, c.z) || new THREE.Vector3(c.x * 0.7, 0.5, c.z * 0.7);
      const sp = new THREE.SpotLight(0xffecd5, 0, 3000, 0.55, 0.9, 1.0);
      sp.position.set(c.x, c.y, c.z);
      sp.target.position.copy(target);
      tag(sp);
      stadiumGroup.add(sp);
      stadiumGroup.add(sp.target);
      const dir = target.clone().sub(sp.position);
      const len = dir.length();
      // Broad rain-visible shafts like the supplied storm reference; the
      // shared shader fades the cone softly, so the larger footprint reads
      // as air scattering rather than a hard spotlight triangle.
      const rad = Math.tan(0.5) * len * 0.68;
      const beam = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 20, 6, true), rebuildStadium.beamMat);
      beam.position.copy(sp.position).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
      tag(beam);
      stadiumGroup.add(beam);
    }
    // ---- owner-labelled lamps (Mt.Drift): the map's own fixtures carry ----
    // the night — same bulb/halo/shaft/spot kit as authored masts, hung at
    // each labelled head. No new poles are ever erected for this map (see
    // the procedural call below).
    const mtLamps = isMT ? collectLampFixtures() : [];
    for (const c of mtLamps) {
      lampLi = lampSeq++;
      const target = aimNear(c.x, c.z) || new THREE.Vector3(c.x * 0.7, 0.5, c.z * 0.7);
      const sp = new THREE.SpotLight(0xffecd5, 0, 3000, 0.55, 0.9, 1.0);
      sp.position.set(c.x, c.y, c.z);
      sp.target.position.copy(target);
      tag(sp);
      stadiumGroup.add(sp);
      stadiumGroup.add(sp.target);
      const dir = target.clone().sub(sp.position);
      const len = dir.length();
      const rad = Math.tan(0.5) * len * 0.68;
      const beam = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 20, 6, true), rebuildStadium.beamMat);
      beam.position.copy(sp.position).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
      tag(beam);
      stadiumGroup.add(beam);
    }
    // Procedural ring builder (extracted: Sideways falls back to it when the
    // owner file can't load). Spread order lights the ring evenly, not one arc.
    function buildProceduralTowers(spots) {
    // light the towers evenly around the ring, not one contiguous arc:
    // even ring slots first, then the gaps
    const order = [];
    for (let k = 0; k < spots.length; k += 2) order.push(k);
    for (let k = 1; k < spots.length; k += 2) order.push(k);
    for (const ti of order) {
      lampLi = lampSeq++;
      const tw = spots[ti];
      const tower = new THREE.Group();
      tower.position.set(tw.x, tw.gy - 8, tw.z); // sunk 8u: no floating bases
      stadiumGroup.add(tower);
      tower.add(tag(new THREE.Mesh(rebuildStadium.mastGeo, mastMat)));
      const base = tag(new THREE.Mesh(rebuildStadium.baseGeo, mastMat));
      base.position.y = 3.5;
      tower.add(base);
      // head: crossarm + backing + twin LED-matrix panels, yawed at the
      // track, panels pitched down at the asphalt (nested: yaw then pitch)
      const headYaw = new THREE.Group();
      headYaw.position.y = TOWER_H;
      tower.add(headYaw);
      const arm = tag(new THREE.Mesh(rebuildStadium.armGeo, mastMat));
      headYaw.add(arm);
      const tilt = new THREE.Group();
      tilt.rotation.x = 0.30;
      tilt.position.y = -1;
      headYaw.add(tilt);
      const backing = tag(new THREE.Mesh(rebuildStadium.backGeo, mastMat));
      backing.position.z = -0.9;
      tilt.add(backing);
      for (const px of [-7.6, 7.6]) {
        const panel = tag(new THREE.Mesh(rebuildStadium.panelGeo, panelMat));
        panel.position.set(px, 0, 0.1);
        tilt.add(panel);
      }

      // rear face: mirrored twin panels + halo so the tower reads lit from
      // OUTSIDE the bowl too. From behind, the backing box otherwise hides
      // every emitter and the whole mast looks dead (night-report failure).
      // Emissive only — the one real spot stays aimed at the track.
      const rear = new THREE.Group();
      rear.rotation.y = Math.PI;
      headYaw.add(rear);
      const tiltR = new THREE.Group();
      tiltR.rotation.x = 0.30;
      tiltR.position.y = -1;
      rear.add(tiltR);
      for (const px of [-7.6, 7.6]) {
        const panel = tag(new THREE.Mesh(rebuildStadium.panelGeo, panelMat));
        panel.position.set(px, 0, 0.1);
        tiltR.add(panel);
      }

      // aim the head level at the asphalt (the nested tilt group cants the
      // panels down at the road), then build spotlight + shaft in world
      tower.updateMatrixWorld(true);
      const hw = new THREE.Vector3();
      headYaw.getWorldPosition(hw);
      const target = aimNear(tw.x, tw.z) || new THREE.Vector3(tw.x * 0.7, 0.5, tw.z * 0.7);
      headYaw.lookAt(target.x, hw.y, target.z);
      const sp = new THREE.SpotLight(0xdfe9ff, 0, 3000, 0.5, 0.9, 1.0);
      sp.position.copy(hw);
      sp.target.position.copy(target);
      tag(sp);
      stadiumGroup.add(sp);
      stadiumGroup.add(sp.target);
      const dir = target.clone().sub(hw);
      const len = dir.length();
      // visual core only: the real SpotLight throws 0.5 rad, but drawing the
      // full cone is a fog horn — the eye reads the bright core as the beam
      const rad = Math.tan(0.5) * len * 0.68;
      const beamGeo = new THREE.ConeGeometry(rad, len, 20, 6, true);
      const beam = new THREE.Mesh(beamGeo, rebuildStadium.beamMat);
      beam.position.copy(hw).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
      tag(beam);
      stadiumGroup.add(beam);
    }
    } // buildProceduralTowers
    // Mt.Drift never gets generated tower geometry, even if a future GLB
    // edit renames its fixtures and the authored-lamp scan finds none.
    buildProceduralTowers((authored.length >= 3 || isSW || isMT) ? [] : towerRing());
    if (isSW) {
      const my = ++stadiumToken;
      stadiumPromise = loadSidewaysLights().then((built) => {
        if (my !== stadiumToken || !trackGroup || (trackMeshUrl || '').indexOf('sideways-track') < 0) return;
        if (built) installSidewaysVisuals(built);
        else buildProceduralTowers(towerRing());
      });
    }
    const seen = new Set();
    trackGroup.traverse((o) => {
      if (!o.isMesh || isMtSandMesh(o)) return;
      const both = chainStrOf(o);
      if (!/lamp|light|flood|lantern|neon|glow/i.test(both)) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const mm of ms) {
        if (mm && mm.emissive && !seen.has(mm)) { seen.add(mm); stadiumMats.push(mm); }
      }
    });
    applyNightLights();
  }
  function applyNightLights() {
    // Every number here is user-tunable (see LIGHT_DEFAULTS + the LIGHTING
    // panel): moon/ambient/exposure/fog/headlights/floods/bloom/shadows.
    // Invisible lights are excluded from the forward shader entirely, so day
    // (and over-budget lamps) hide instead of sitting at intensity 0.
    // Tower parts are nested (tower group -> head yaw -> tilt -> panels),
    // so walk the whole subtree: spots obey the light budget, shafts and
    // halos are night-only, steel/panels stay physical day and night (the
    // shared panel texture swaps lit/dark). floods is the master kill switch
    // for the whole floodlight rig on every map.
    const floodsOn = (isNight || weatherMode === 'storm') && light.floods !== 0;
    if (raceLampFaces) {
      raceLampFaces.visible = floodsOn;
      raceLampFaces.material.color.setScalar(Math.max(0, light.lamp));
    }
    stadiumGroup.traverse((c) => {
      const li = (c.userData && c.userData.lampIdx !== undefined) ? c.userData.lampIdx : 0;
      if (c.isSpotLight) {
        // Alternate warm sodium and cooler metal-halide banks around each venue.
        c.color.setRGB(li % 3 === 1 ? .82 : 1, li % 3 === 1 ? .90 : .52, li % 3 === 1 ? 1 : .19);
        const on = floodsOn && li < stadiumActive; c.visible = on; c.intensity = on ? light.stad : 0; }
      else if (c.isSprite) c.visible = floodsOn;
      else if (c.isMesh && c.geometry && c.geometry.type === 'ConeGeometry') c.visible = floodsOn && weatherProfile(weatherMode).rainRate < 0.2;
      else if (c.userData && c.userData.lampBulb) c.visible = floodsOn;
    });
    // Rain makes bright fixtures bloom into the atmosphere. Preserve the
    // authored light slider, but let storm moisture create the broad shafts
    // and glare visible in the supplied reference.
    const stormBeam = weatherMode === 'storm' ? 3.1 : (weatherMode === 'rain' ? 2.35 : 1);
    try { rebuildStadium.beamMat.uniforms.opacity.value = light.beam * stormBeam; } catch {}
    const weatherGlare = weatherMode === 'storm' ? 2.25 : (weatherMode === 'rain' ? 1.8 : 1);
    for (const hm of haloMats) hm.opacity = Math.min(1, light.glow * weatherGlare);
    try { rebuildStadium.panelMat.color.setScalar(floodsOn ? Math.max(1, light.lamp) : 1); rebuildStadium.panelMat.map = floodsOn ? rebuildStadium.ledLit : rebuildStadium.ledDark; } catch {}
    const headsOn = isNight;
    headL.visible = headR.visible = headsOn;
    headL.intensity = headR.intensity = headsOn ? light.head : 0;
    headL.angle = headR.angle = light.cone;
    rainLightRefs.length = 0;
    stadiumGroup.traverse((c) => { if (c.isSpotLight && floodsOn) rainLightRefs.push(c); });
    if (headsOn) rainLightRefs.push(headL, headR);
    // Day reads the same sliders as scales around the authored day rig, so
    // the LIGHTING panel stays live in daylight (defaults reproduce the old
    // look exactly). Only the true light sources stay night-only.
    hemi.intensity = isNight ? (light.amb * 1.35) : DAY.hemiI * (light.amb / 0.35);
    sun.intensity = isNight ? light.moon : DAY.sunI * (light.moon / 0.9);
    // Lamp glass at authored levels by day: driving it at 3.0 in sunlight
    // pushed every white fitting over the bloom threshold (the giant white
    // spikes). Night flares it to the lamp slider, scaled: raw slider values
    // (fresh default 3, up to 10) would otherwise blow every lens to pure
    // white under bloom. The slider still owns the look, just in a sane band.
    for (const mm of stadiumMats) mm.emissiveIntensity = floodsOn ? light.lamp * 0.6 : 1.0;
    renderer.toneMappingExposure = isNight ? light.expo : DAY.expo * light.expo;
    scene.fog.density = isNight ? light.fog : DAY.fogD * (light.fog / 0.00032);
    const weatherHaze = weatherProfile(weatherMode).haze;
    // Keep track detail readable; heavier mist belongs around ground and lamps,
    // not as a uniform grey veil over the whole camera view.
    scene.fog.density *= 1 + weatherHaze * 0.3;
    try {
      bloomPass.strength = light.bloom * (weatherMode === 'storm' ? 1.6 : (weatherMode === 'rain' ? 1.4 : 1));
      bloomPass.threshold = Math.max(1.3, light.bloomT - (weatherMode === 'storm' ? 0.18 : (weatherMode === 'rain' ? 0.10 : 0)));
      bloomPass.radius = weatherMode === 'storm' ? 0.92 : (weatherMode === 'rain' ? 0.82 : 0.5);
    } catch {}
    // Night keeps real moon shadows (restored — nights have shadows in
    // real life). They read dark instead of grey because the night
    // hemisphere fill is kept low (see NIGHT preset); the panel's ambient
    // slider owns that tradeoff now, and the checkbox kills them entirely.
    // High-only (see setQuality): Med/Low skip the shadow pass on heavy meshes.
    sun.castShadow = quality === 'high' && (!isNight || !!light.shadows);
  }
  function setLight(key, value) {
    if (!(key in LIGHT_DEFAULTS)) return null;
    const v = Number(value);
    if (!Number.isFinite(v)) return { ...light };
    light[key] = v;
    applyNightLights();
    return { ...light };
  }
  function setLights(obj) {
    if (obj && typeof obj === 'object') {
      for (const k of Object.keys(LIGHT_DEFAULTS)) {
        const v = Number(obj[k]);
        if (Number.isFinite(v)) light[k] = v;
      }
    }
    applyNightLights();
    return { ...light };
  }
  function getLights() { return { ...light }; }
  function resetLights() {
    light = { ...LIGHT_DEFAULTS };
    applyNightLights();
    return { ...light };
  }
  function setTimeOfDay(mode) {
    timeOfDayPreset = ['day', 'dawn', 'sunset', 'night'].includes(mode) ? mode : 'day';
    Object.assign(DAY, DAY_BASE, DAY_PRESETS[timeOfDayPreset] || {});
    isNight = timeOfDayPreset === 'night';
    const P = isNight ? NIGHT : DAY;
    // Time presets tint the existing track panorama; they do not download
    // extra sky textures or alter the menu room's independent lighting.
    skyDomeMat.color.setHex(timeSkyTint());
    scene.fog.color.setHex(isNight ? P.fog : timeFogColor(fogDayHex));
    scene.fog.density = P.fogD;
    try { skirt.material.color.setHex(isNight ? 0x0a120b : timeSkirtColor(skirtDayHex)); } catch {}
    hemi.color.setHex(P.hemiSky);
    hemi.groundColor.setHex(P.hemiGnd);
    hemi.intensity = isNight ? (light.amb * 1.35) : DAY.hemiI;
    sun.color.setHex(P.sun);
    sun.intensity = isNight ? light.moon : DAY.sunI;
    // celestial swap: big sun disc by day, big cratered moon by night
    try { sunSpr.visible = !isNight; moonSpr.visible = isNight; } catch {}
    // flare follows the rig: warm low sun by day, cool moon by night
    // (same light, same direction — only the look changes)
    if (isNight) {
      try {
        if (flareSrc) {
          // dimmer than day: the core stacks on the moon disc, and full
          // strength nukes the maria into a white blob.
          flareSrc.elHalo.material.color.setRGB(0.22, 0.27, 0.38);
          flareSrc.elCore.material.color.setRGB(0.50, 0.55, 0.68);
          flareSrc.elStreak.material.color.setRGB(0.14, 0.16, 0.22);
          flareBase.halo.setRGB(0.22, 0.27, 0.38);
          flareBase.core.setRGB(0.50, 0.55, 0.68);
          flareBase.streak.setRGB(0.14, 0.16, 0.22);
        }
      } catch {}
    } else if (timeOfDayPreset === 'sunset' || timeOfDayPreset === 'dawn') {
      try {
        if (flareSrc) {
          const dawn = timeOfDayPreset === 'dawn';
          const h = dawn ? [0.55, 0.45, 0.48] : [0.76, 0.40, 0.22];
          const c = dawn ? [0.98, 0.83, 0.78] : [1.0, 0.74, 0.50];
          const st = dawn ? [0.34, 0.27, 0.29] : [0.48, 0.24, 0.12];
          flareSrc.elHalo.material.color.setRGB(...h);
          flareSrc.elCore.material.color.setRGB(...c);
          flareSrc.elStreak.material.color.setRGB(...st);
          flareBase.halo.setRGB(...h); flareBase.core.setRGB(...c); flareBase.streak.setRGB(...st);
        }
      } catch {}
    } else {
      try {
        if (flareSrc) {
          flareSrc.elHalo.material.color.setRGB(0.55, 0.48, 0.38);
          flareSrc.elCore.material.color.setRGB(1.0, 0.97, 0.90);
          flareSrc.elStreak.material.color.setRGB(0.30, 0.28, 0.25);
          flareBase.halo.setRGB(0.55, 0.48, 0.38);
          flareBase.core.setRGB(1.0, 0.97, 0.90);
          flareBase.streak.setRGB(0.30, 0.28, 0.25);
        }
      } catch {}
    }
    bakeEnv();
    try { if (quality === 'low') scene.environment = null; } catch {}
    applyNightLights();
  }
  function setNight(n) { return setTimeOfDay(n ? 'night' : 'day'); }
  const roadMirror = new Reflector(new THREE.PlaneGeometry(1,1), { textureWidth:512, textureHeight:288, multisample:0, clipBias:0.001 });
  roadMirror.rotation.x=-Math.PI/2;
  const mirrorInverse=new THREE.Matrix4();
  let mirrorUpdatedAt=-Infinity;
  const mirrorSample={value:null}, mirrorProjection={value:new THREE.Matrix4()}, waterAmount={value:0};
  function wetRoadMaterials(materials) {
    return materials.map((source) => {
            if (!source || !('roughness' in source)) return source;
            const clone = source.clone();
            clone.userData = { ...clone.userData, sdWeatherDry: {
              color: clone.color ? clone.color.clone() : null,
              roughness: clone.roughness, metalness: clone.metalness,
              clearcoat: clone.clearcoat, clearcoatRoughness: clone.clearcoatRoughness,
              envMapIntensity: clone.envMapIntensity,
            } };
            reflectRoadMaterial(clone);
            roadWeatherMats.add(clone);
            return clone;
          });
  }
  function reflectRoadMaterial(material) {
    const previous=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,renderer) {
      previous.call(this,shader,renderer);
      const lights = rainVolumePass.uniforms;
      Object.assign(shader.uniforms,{mirrorSample,mirrorProjection,waterAmount,waterTime:windTime,roadUnits:{value:CAM_S},
        rippleTile:{value:rainSurface.ripples},roadLamps:lights.uLampPos,roadColors:lights.uLampColor,roadPowers:lights.uLampPower,roadDirs:lights.uLampDir,roadCones:lights.uLampCos,roadCount:lights.uLampCount});
      shader.vertexShader='varying vec3 roadWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n roadWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 roadWorld; uniform mat4 mirrorProjection; uniform sampler2D mirrorSample; uniform float waterAmount,waterTime,roadUnits; uniform vec3 roadLamps[8], roadColors[8]; uniform float roadPowers[8],roadCones[8]; uniform vec3 roadDirs[8]; uniform int roadCount;uniform sampler2D rippleTile;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 p=roadWorld.xz*.018;
          float basin=sin(p.x+.7*sin(.6*p.y))+sin(.76*p.y+.4*p.x)+.3*sin(3.*p.x-p.y);
          float puddle=smoothstep(1.-waterAmount,1.65-waterAmount,basin)*waterAmount;
          vec4 reflected=mirrorProjection*vec4(roadWorld,1.);
          vec2 uvMirror=reflected.xy/max(.001,reflected.w);
          vec2 metres = roadWorld.xz / roadUnits;
          float footprint=max(fwidth(metres.x),fwidth(metres.y));
          vec2 rip=vec2(0.);
          if (waterAmount > 0.0 && footprint < .14) {
            rip=(texture2D(rippleTile,metres*5.5/16.).rg+texture2D(rippleTile,(metres*8.+3.)/16.).gr-1.)*1.5;
            rip*=1.-smoothstep(.06,.14,footprint);
          }
          uvMirror+=rip*vec2(.05,.16)*waterAmount;
          vec3 roadMirrorColor=vec3(0.);
          if (waterAmount > 0.) {
            float breakup=.6+.8*(.5+.5*sin(metres.x*3.+sin(metres.y)));
            for (int i=0;i<10;i++) {
              float offset=(float(i)/9.-.35)*(.05+.1*waterAmount)*breakup;
              roadMirrorColor+=texture2D(mirrorSample,clamp(uvMirror+vec2(0.,offset),.001,.999)).rgb;
            }
            roadMirrorColor*=.1;
          }
          float fresnel=pow(clamp(1.-abs(normalize(cameraPosition-roadWorld).y),0.,1.),3.);
          outgoingLight=mix(outgoingLight,roadMirrorColor,puddle*(.22+.70*fresnel));
          if (waterAmount > 0.01) {
            vec3 geomNormal=normalize(cross(dFdx(roadWorld),dFdy(roadWorld)));
            if(geomNormal.y<0.) geomNormal=-geomNormal;
            vec3 n=normalize(geomNormal + vec3(rip.x,0.,rip.y)*.12);
            vec3 viewRay=normalize(cameraPosition-roadWorld);
            for(int l=0;l<8;l++) {
              if(l>=roadCount) break;
              vec3 delta=roadLamps[l]-roadWorld/roadUnits;
              float d2=max(dot(delta,delta),1.);
              vec3 L=delta*inversesqrt(d2);
              vec3 H=normalize(viewRay+L);
              float NoH=max(dot(n,H),0.);
              float rough=mix(.24,.075,puddle);
              float a2=rough*rough;
              float den=1.+NoH*NoH*(a2-1.);
              float lobe=a2/(3.14159*den*den);
              float cone=smoothstep(roadCones[l],min(.999,roadCones[l]+.10),dot(-L,roadDirs[l]));
              float spec=cone*(roadPowers[l]/d2)*lobe*max(dot(n,L),0.)*
                (.002+.010*fresnel)*waterAmount*(.08+puddle);
              outgoingLight+=roadColors[l]*spec/(1.+spec/2.5);
            }
          }
          #include <opaque_fragment>`);
    };
  }
  function applyWetRoad() {
    const wet = weatherProfile(weatherMode).wetness;
    for (const m of roadWeatherMats) {
      const dry = m.userData && m.userData.sdWeatherDry;
      if (!dry) continue;
      if (m.color && dry.color) m.color.copy(dry.color).multiplyScalar(1 - 0.10 * wet);
      if (Number.isFinite(dry.roughness)) m.roughness = THREE.MathUtils.clamp(dry.roughness * (1 - 0.62 * wet), 0.12, 1);
      if (Number.isFinite(dry.metalness)) m.metalness = dry.metalness;
      if (Number.isFinite(dry.clearcoat)) m.clearcoat = Math.max(dry.clearcoat, wet * 0.42);
      if (Number.isFinite(dry.clearcoatRoughness)) m.clearcoatRoughness = THREE.MathUtils.lerp(dry.clearcoatRoughness, 0.10, wet);
      if (Number.isFinite(dry.envMapIntensity)) m.envMapIntensity = dry.envMapIntensity * (1 + wet * 0.25);
    }
  }
  function setWeather(mode) {
    weatherMode = ['clear', 'damp', 'rain', 'storm'].includes(mode) ? mode : 'clear';
    windTarget = weatherProfile(weatherMode).wind;
    const storm = weatherMode === 'storm' ? 1 : (weatherMode === 'rain' ? 0.62 : (weatherMode === 'damp' ? 0.18 : 0));
    weatherStormTarget = storm;
    godPass.enabled = quality === 'high' && weatherMode !== 'storm';
    // In this shader uCover is the density threshold, so lower means MORE
    // cloud. The old sign was backwards and selected storms cleared the sky.
    cloudUni.uCover.value = Math.max(0.12, (CLOUD_COVER[skyKey] || 0.44) - storm * 0.30);
    try { cloudDome.visible = quality !== 'low' || storm > 0; } catch {}
    applyRainQuality();
    applyWetRoad();
    applyNightLights();
    return { mode: weatherMode, wetness: weatherProfile(weatherMode).wetness };
  }
  let pendingMeshUrl = null; // url currently being loaded (supersede guard)
  let roadsideGrass = null;
  let warmTrailerGrass=false;
  let activeMeshTrackId = null;
  let meshPromise = Promise.resolve(); // resolves when the current track mesh is installed
  async function loadTrackMesh(track) {
    const spec = track.mesh;
    if (!spec || !spec.url) return;
    if (trackMeshUrl === spec.url && trackGroup && activeMeshTrackId===track.id) {
      pendingMeshUrl=null;
      trackGroup.visible = true;
      rainSurface.include(trackGroup); rainSurface.include(lightsGroup);
      ground.visible = false; skirt.visible = true;
      camP.far = 40000; camP.updateProjectionMatrix();
      applyWetRoad();
      liftZones();
      // mesh was pre-warmed (menu idle): the lighting rig still needs
      // (re)building — install-time already ran with stale/no walls
      if (!track.local && stadiumWalls) { try { rebuildStadium(); } catch {} }
      if (track && track.id === 'sideways') {
        try { await stadiumPromise; } catch {}
      }
      return;
    }
    // New mesh starting: drop the previous track's heightfields NOW
    // (synchronous — the old code only cleared them after the download,
    // so the whole load window drove on the WRONG track's heights).
    // The baked ground stays visible until the mesh installs (see
    // setTrack), so the car always has something correct to sit on.
    pendingMeshUrl = spec.url;
    roadWeatherMats.clear();
    hRoad = null; hGround = null;
    fencePoints = null; fenceSrc = null;
    let loadPhase='visual track',draco;
    try {
      draco = new DRACOLoader();
      // Resolve against the game entry point, not a Blob URL or imported module.
      draco.setDecoderPath(new URL('../draco/',document.baseURI).href);
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      // Map Maker already validated and retained the local File. Parse bytes
      // directly rather than making a second fetch against its object URL.
      const gltf = track.visualFile
        ? await loader.parseAsync(await track.visualFile.arrayBuffer(),'')
        : await new Promise((res, rej) => loader.load(spec.url, res, undefined, rej));
      let physicsRoot=null;
      if(track.local){
        if(track.collisionFile){
          loadPhase='collision.glb';
          physicsRoot=(await loader.parseAsync(await track.collisionFile.arrayBuffer(),'')).scene;
        }
        if(track.vegetation){
          loadPhase='vegetation-library.glb';
          const lib=await loader.parseAsync(await track.vegetation.lib.arrayBuffer(),'');
          plantLibrary(gltf.scene,lib.scene,track.vegetation.instances);
        }
      }
      loadPhase='mesh and road installation';
      if (pendingMeshUrl !== spec.url) { if(track.local)throw Error('Selected map load was superseded');return; }
      if (trackMeshUrl === spec.url && trackGroup) return; // double-load guard
      detachVenue();
      roadsideGrass?.dispose(); roadsideGrass=null;
      localBatches.length=0;
      ridePending=[]; rideMeshes=[];rideReady=false;
      if (trackGroup) {
        scene.remove(trackGroup);
        // free GPU memory: repeated track switches re-ran this loader
        trackGroup.traverse((o) => {
          if (o.isMesh) {
            // planted-foliage geos/mats are cached and shared across tracks
            // — only drop their per-track instance buffers here
            if (o.userData.sharedFoliage) { o.dispose(); return; }
            if(o.isInstancedMesh)o.dispose();
            if (o.geometry) o.geometry.dispose();
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of ms) {
              for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
                if (m[k] && m[k].dispose) m[k].dispose();
              }
              m.dispose();
            }
          }
        });
        for (const m of trackMixers) { try { m.stopAllAction(); } catch {} }
        trackMixers.length = 0;
        flagClothStates.length = 0;
        trackGroup = null;
        foliageSets.length = 0; // planted forest died with the old group
        hRoad = null; hGround = null; fencePoints = null; fenceSrc = null;
      }
      trackGroup = new THREE.Group();
      if(track.local)gltf.scene.traverse(o=>{if(o.isMesh)o.userData.mmRole=importedRole(o,gltf.scene)});
      trackGroup.add(gltf.scene);
      // No rotation of our own: the file's root node already lays the track
      // flat (applying another -90° stood it up vertically). Auto-register:
      // fit the road mesh bbox to the mask-derived world rect from tracks.js.
      trackGroup.rotation.x = 0;
      trackGroup.scale.setScalar(1);
      trackGroup.position.set(0, 0, 0);
      scene.add(trackGroup);
      trackMeshUrl = spec.url;
      activeMeshTrackId = track.id;
      pendingMeshUrl = null;
      trackGroup.updateMatrixWorld(true);
      // Road geometry for registration: exact node, regex union (multi-part
      // tracks), mesh-or-material union (generic Object_* node names), or
      // whole group fallback.
      let roadObj = (spec.roadObject && gltf.scene.getObjectByProperty('name', spec.roadObject))
        || gltf.scene.getObjectByProperty('name', 'Circuit_Road_0');
      let roadList = roadObj ? [roadObj] : null;
      if (!roadList && spec.roadMatch) {
        const re = new RegExp(spec.roadMatch);
        roadList = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && re.test(o.name || '')) roadList.push(o);
        });
        if (!roadList.length) roadList = null;
      }
      // Material-name union for tracks whose mesh names carry no meaning
      // (Sideways: every mesh is vdc_wallstadium_2021.NNN). Pins the y-rest
      // to the real road top instead of the whole-mesh bbox.
      if (!roadList && spec.roadMatchMaterial) {
        const reM = new RegExp(spec.roadMatchMaterial);
        roadList = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && reM.test(matStrOf(o))) roadList.push(o);
        });
        if (!roadList.length) roadList = null;
      }
      if (!roadList) {
        roadList = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && isRoadMesh(o, chainStrOf(o), matStrOf(o))) roadList.push(o);
        });
        if (!roadList.length) roadList = [trackGroup];
      }
      let rb = new THREE.Box3();
      for (const o of roadList) rb.expandByObject(o);
      // Parked show cars (backwoods GLB ships RX-7 + wheels) must not render:
      // they would sit on the drivable pad. Track meshes never match this.
      // BB_1 / Tree_Large_3 billboard trees have fully-opaque dark textures
      // (0% alpha) and render as black glass slabs; FenceGrill's mesh texture
      // likewise has no alpha, so it draws as a solid black band above the
      // rails. All three are hidden in live 3D (rails/posts stay; the
      // top-down bakes keep everything and look fine).
      trackGroup.traverse((o) => {
        if (!o.isMesh) return;
        if (track.local) { o.visible = importedVisualPolicy(o.userData.mmRole).visible; return; }
        const mn = Array.isArray(o.material) ? '' : (o.material ? o.material.name || '' : '');
        if (isMtSandMesh(o)) { o.visible = true; return; }
        if (/collider/i.test(o.name || '')) { o.visible = false; return; } // authoring aids: invisible, unfenced
        // Mt. Drift ships its authoring overlays as real GLB meshes. They
        // must feed gameplay through the extracted wall/zone data, not render
        // as a second map surface on top of the road.
        if (/mtdrift-track/i.test(trackMeshUrl || '')
          && /all collision|colission zones|driftable zones|driftable sand zones/i.test(chainStrOf(o))) {
          o.visible = false; return;
        }
        // Sideways comp helper geometry (single-layer ground source + zone
        // data live in the GLB extras / heightfield file): never scenery.
        if (/SIDEWAYS_ZONES/i.test(chainStrOf(o))) { o.visible = false; return; }
        if (/rmagic|glass|calip|wheels_|varis|mazda|subaru/i.test(mn) || /mazda|rx7|subaru|wheel/i.test(o.name || '')) o.visible = false;
        if (mn === 'BB_1' || mn === 'Tree_Large_3' || mn === 'FenceGrill') o.visible = false;
      });
      const rsize = rb.getSize(new THREE.Vector3());
      const fit = spec.fit;
      let ox, oz;
      if (fit && fit.kind === 'geo') {
        // Direct model-space rect -> world rect mapping (backwoods): the baked
        // art/mask cameras frame exactly [minX,minX+sizeX]x[minZ,minZ+sizeZ],
        // which maps to a centered w-wide world rect. No pixel-bbox analysis.
        const S = fit.w / fit.sizeX;
        ox = (WORLD - fit.w) / 2;
        oz = (WORLD - fit.sizeZ * S) / 2;
        trackGroup.scale.setScalar(S);
        trackGroup.updateMatrixWorld(true);
        // Pin the framing rect corner: worldX = ox + (modelX - minX) * S.
        // (rb is pre-scale; road top y=0 rests the surface at ~0.5.)
        trackGroup.position.set(
          ox - fit.minX * S,
          0.5 - rb.max.y * S,
          oz - fit.minZ * S
        );
        trackGroup.updateMatrixWorld(true);
        trackGroup.userData = { s: S };
      } else {
        const k = fit.w / fit.maskW;
        const tXmin = (WORLD - fit.w) / 2 + fit.mx0 * k;
        const tH = fit.w * fit.maskH / fit.maskW;
        const tZmin = (WORLD - tH) / 2 + fit.my0 * k;
        const sFit = ((fit.mx1 - fit.mx0) * k) / rsize.x;
        trackGroup.scale.setScalar(sFit);
        trackGroup.updateMatrixWorld(true);
        const rb2 = new THREE.Box3();
        for (const o of roadList) rb2.expandByObject(o);
        // road top (max y) rests at ~0.5; min x/z pinned to the rect corner.
        // Note min.z is the north edge (root maps north to -z): pin it to tZmin.
        trackGroup.position.set(
          tXmin - rb2.min.x,
          0.5 - rb2.max.y,
          tZmin - rb2.min.z
        );
        trackGroup.updateMatrixWorld(true);
        trackGroup.userData = { s: sFit };
      }
      if(physicsRoot)prepareContacts(physicsRoot,trackGroup,track);
      if(track.local)road95.install(physicsRoot||trackGroup,trackGroup,track);
      // graphics: shadow flags + material tuning for the live mesh
      // (presentation only — registration above and the splat below are
      // untouched). Road/ground receive (never cast: avoids self-acne);
      // structures cast + receive.
      // Imported architecture must not pass through legacy foliage/car filters
      // or material-name-driven weather edits. Preserve the visual GLB and use
      // its explicit kind for presentation; collision remains a separate scene.
      const importedMaterialCache = new Map();
      const importedRoleCounts = Object.create(null);
      trackGroup.traverse((o) => {
        if (!o.isMesh) return;
        if (track.local) {
          const role = o.userData.mmRole;
          const policy = importedVisualPolicy(role);
          const count = importedRoleCounts[role] ||= { meshes: 0, visible: 0, hidden: 0 };
          count.meshes++;
          o.visible = policy.visible;
          if (!policy.visible) { count.hidden++; return; }
          count.visible++;
          o.receiveShadow = true;
          o.castShadow = !policy.surface && !policy.foliage && o.userData.shadow !== false;
          const original = o.material;
          let materials = Array.isArray(original) ? original : [original];
          if (isRoadMesh(o, o.name || '', matStrOf(o))) materials = wetRoadMaterials(materials);
          materials = materials.map(source => {
            if (!source) return source;
            // Blender's usual solid view draws both sides. Match that for
            // exported architectural shells and thin roadside/paint surfaces.
            // Clone only the changed policy, never mutate a shared GLB material.
            let mat = source;
            if (policy.doubleSided || policy.marking) {
              let variants = importedMaterialCache.get(source);
              if (!variants) importedMaterialCache.set(source, variants = new Map());
              const key = policy.marking ? 'marking' : 'architecture';
              if (!variants.has(key)) {
                mat = source.clone();
                if (policy.doubleSided) mat.side = THREE.DoubleSide;
                if (policy.marking) {
                  mat.polygonOffset = true;
                  mat.polygonOffsetFactor = -2;
                  mat.polygonOffsetUnits = -4;
                }
                mat.needsUpdate = true;
                variants.set(key, mat);
              } else mat = variants.get(key);
            }
            for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(mat[k])anisoTex(mat[k]);
            return mat;
          });
          if (road95.isHarunaTrack(track)&&/^(TERRAIN|VERGE|GROUND)$/.test(role)) {
            materials=materials.map(source=>{
              if(!source)return source;
              let variants=importedMaterialCache.get(source);
              if(!variants)importedMaterialCache.set(source,variants=new Map());
              const names=(o.name||'')+' '+(source.name||''),key='haruna-ground:'+(names.replace(/\d+/g,'#'));
              if(!variants.has(key))variants.set(key,harunaTerrainMaterial(THREE,source,role,names,trackGroup.userData.s));
              return variants.get(key);
            });
          }
          o.material = Array.isArray(original) ? materials : materials[0];
          if (policy.marking) o.renderOrder = 2;
          if (policy.foliage) {
            o.castShadow = false;
            if (o.isInstancedMesh) o.computeBoundingSphere();
            else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            const bounds = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
            if (bounds) {
              const sphere = bounds.clone().applyMatrix4(o.matrixWorld);
              const reach = { TREE: 280, GRASS: 65, GRASS_DETAIL: 65, BUSH: 120, ROCK: 160, FLOWER: 65 }[role];
              const mapScale=trackGroup.userData.s||track.physicsScale;
              localBatches.push({ mesh: o, center: sphere.center, radius: sphere.radius, limit: reach * mapScale, shadowRange: /^(TREE|BUSH)$/.test(role)&&o.userData.shadow!==false ? Math.min(220,55*mapScale):0 });
            }
          }
          return; // never fall through to legacy track rules
        }
        // 'Slightly' contains 'light': the old name-based lamp pass turned
        // the actual sand mesh into a lamp. Give it its own non-emitting PBR
        // material, retaining the authored sand texture and UVs.
        if (isMtSandMesh(o)) {
          const original = o.material;
          const sand = [].concat(original).map(source => {
            if (!source) return source;
            const m = source.clone();
            if (m.emissive) m.emissive.setHex(0x000000);
            if ('emissiveIntensity' in m) m.emissiveIntensity = 0;
            if ('emissiveMap' in m) m.emissiveMap = null;
            if ('metalness' in m) m.metalness = 0;
            if ('roughness' in m) m.roughness = Math.max(0.87, m.roughness);
            if ('envMapIntensity' in m) m.envMapIntensity = 0.4;
            if ('clearcoat' in m) m.clearcoat = 0;
            if (m.map) anisoTex(m.map);
            m.needsUpdate = true;
            return m;
          });
          o.material = Array.isArray(original) ? sand : sand[0];
          o.visible = true; o.receiveShadow = true; o.castShadow = false;
          return;
        }
        const nm = o.name || '';
        const ms = matStrOf(o);
        const both = chainStrOf(o);
        const mt = o.material;
        let mats = Array.isArray(mt) ? mt : (mt ? [mt] : []);
        if (roadList.includes(o) || isRoadMesh(o,nm,ms)) {
          mats = wetRoadMaterials(mats);
          o.material = Array.isArray(mt) ? mats : mats[0];
        }
        const clothFlag = /flag|banner/i.test(both) && isClothFlagGeometry(o.geometry);
        if (clothFlag) {
          if (o.geometry) {
            if (!o.userData.flagClothTessellated) {
              o.geometry = tessellateFlagGeometry(o.geometry.clone());
              o.userData.flagClothTessellated = true;
            }
            const cloth = makeFlagClothState(o);
            if (cloth) flagClothStates.push(cloth);
          }
        } else if (/banner/i.test(both)) {
          // Track GLBs often merge many cloth boards into one material mesh;
          // deform their vertices in the shared shader instead of rejecting
          // them because their combined bounds cover the whole circuit.
          for (const mm of mats) addBannerWind(mm);
        }
        for (const mm of mats) {
          if (!mm) continue;
          if (mm.map) anisoTex(mm.map);
          if ('roughness' in mm && /road|kerb|curb|terrain|ground|grass|dirt|sand|cliff|asphalt/i.test(both)) {
            mm.roughness = 0.95;
            mm.metalness = 0;
            if ('envMapIntensity' in mm) mm.envMapIntensity = 0.4;
          }
          // floodlights / lamps / neon: push the emissive so bloom catches it
          // at night. Poles, posts, rails and signs are structural, never
          // light sources — boosting them blew whole fences out white.
          if (mm.emissive && /lamp|light|flood|lantern|neon|glow/i.test(both)) {
            const er = mm.emissive.r, eg = mm.emissive.g, eb = mm.emissive.b;
            if (er > 0.01 || eg > 0.01 || eb > 0.01) {
              mm.emissiveIntensity = Math.max(mm.emissiveIntensity || 1, 3.0);
            }
          }
          // Mt.Drift lamp glass (Lights / Green+Red_Pit_Light / lights_64HV
          // meshes): the owner ships every material with BLACK emissive, so
          // the boost above never fires and the night flare (stadiumMats)
          // has nothing to scale. Seed warm amber here — day reads as lit
          // glass, night flares via the normal lamp slider path. Mesh-name
          // only (never chain): poles/stands/towers stay structural.
          if (/mtdrift-track/i.test(trackMeshUrl || '')
            && /lamp|light|flood|lantern|neon|glow|pit_light/i.test(nm)
            && !/pole|stand|tower|building|elec/i.test(nm)) {
            for (const mm2 of mats) {
              if (!mm2 || !mm2.emissive) continue;
              if ((mm2.emissive.r + mm2.emissive.g + mm2.emissive.b) < 0.03) {
                mm2.emissive.setHex(0xffb45c);
                if ('emissiveIntensity' in mm2) mm2.emissiveIntensity = 1.0;
              }
            }
          }
          // Sideways catch-fence scrims (black fabric by design) rendered as
          // a lightless void: metallic Grid with no env + unlit backs. Keep
          // them dark fabric, but kill the metalness and add a breath of
          // emissive so weave and seams read in daylight. Presentation only.
          if (/sideways-track/i.test(trackMeshUrl || '') && /vdc_tela|^reja$|^grid 01$|^puas$/i.test(mm.name || '')) {
            if ('metalness' in mm) mm.metalness = 0;
            if ('roughness' in mm) mm.roughness = 0.92;
            if (mm.emissive && (mm.emissive.r + mm.emissive.g + mm.emissive.b) < 0.03) {
              mm.emissive.setHex(0x2e2e2e);
              mm.emissiveIntensity = 0.6;
            }
          }
        }
        if (/road|kerb|curb|terrain|ground|grass|sand|cliff/i.test(both)) {
          o.receiveShadow = true; o.castShadow = false;
        } else if (/tree|bush|shrub|leaf|foliage|palm|hedge|plant|vegetation/i.test(both)) {
          // embedded track foliage is fully replaced by the planted GLB
          // forest (plantFoliage) — hide it so nothing doubles up.
          o.visible = false;
          o.castShadow = false; o.receiveShadow = false;
          for (const mm of mats) {
            if (!mm) continue;
            if ('roughness' in mm) mm.roughness = 0.9;
            if ('envMapIntensity' in mm) mm.envMapIntensity = 0.5;
          if (mm.emissive && (mm.emissive.r + mm.emissive.g + mm.emissive.b) < 0.03) {
            mm.emissive.setHex(0x14240e);
            mm.emissiveIntensity = 0.4;
          }
          }
        } else if (/tent|stand|tower|bridge|building|pit|rail|fence|post/i.test(both)) {
          o.castShadow = true; o.receiveShadow = true;
        }
      });
      if (track.local) {
        // Mesh counts, not building counts: one exported batch can contain
        // hundreds of structures. Exposed for debugging without changing UI.
        globalThis.__sidewaysImportAudit = {
          roles: importedRoleCounts,
          inspect: () => {
            const live = Object.create(null);
            if (!trackGroup || trackMeshUrl !== spec.url) return live;
            trackGroup.traverse(o => {
              if (!o.isMesh) return;
              const r = o.userData.mmRole || 'PROP';
              const v = live[r] ||= { meshes: 0, visible: 0, hidden: 0 };
              v.meshes++;
              let shown = true;
              for (let p = o; p; p = p.parent) if (!p.visible) { shown = false; break; }
              if (shown) v.visible++; else v.hidden++;
            });
            return live;
          },
        };
        console.info('[Map Maker] Imported visual mesh audit');
        console.table(importedRoleCounts);
        // Never paint vegetation onto unclassified imagery. Only explicit grass/verge meshes.
        try { roadsideGrass=createRoadsideGrass(THREE,trackGroup,track,scene);
          globalThis.__sidewaysGrass=()=>roadsideGrass?.stats();
          // Worldgen's sparse baked grass is useful for external GLB exports,
          // but running both layers here wastes triangles and gives hard batch edges.
          if(roadsideGrass.stats().grassTriangles){
            for(let i=localBatches.length-1;i>=0;i--){const b=localBatches[i];
              if(b.mesh.userData.mmRole==='GRASS_DETAIL'&&/^GRASS_DETAIL_WG_/i.test(b.mesh.name||'')){
                b.mesh.visible=false;localBatches.splice(i,1);
              }
            }
          }
          console.info('[Sideways grass]',roadsideGrass.stats());
        } catch(err){console.error('[Sideways grass initialization]',err);}
      }
      // Embedded track animations (if the GLB ships clips): one mixer per load,
      // all clips playing. Cleared when the track unloads (above).
      for (const m of trackMixers) { try { m.stopAllAction(); } catch {} }
      trackMixers.length = 0;
      if (gltf.animations && gltf.animations.length) {
        try {
          const mixer = new THREE.AnimationMixer(gltf.scene);
          for (const clip of gltf.animations) mixer.clipAction(clip).play();
          trackMixers.push(mixer);
        } catch (e) { console.warn('[3d] track anim failed', e); }
      }
      // Far-field skirt: the baked ground hides under mesh tracks, so past
      // the GLB terrain edge there was sky-void (the "cut off" surround).
      // Park the endless grass skirt just below this track's lowest point so
      // it can never poke through dips, and show it under mesh tracks.
      try {
        const bb = new THREE.Box3().setFromObject(trackGroup);
        if (isFinite(bb.min.y)) skirt.position.y = bb.min.y - 8;
      } catch {}
      skirt.visible = true;
      // Visible-fence colliders: XZ point cloud for game.setFences().
      // Matches rails/walls/fences/barriers (incl. hidden FenceGrill — its
      // line IS the fence line). tire/pole/post/wood/metaledge/toolwall are
      // the owner's hand-placed Mt.Drift boundary pieces (tire stacks, posts,
      // poles, wooden rails, edge metal): without them the car drives straight
      // past the boundary onto the mountain. Overhead signs (KugaText etc.)
      // deliberately match nothing so they never wall the road. World-space,
      // decimated to a grid so the tight sim body radius sees a continuous
      // line, not dotted posts.
      // Vertex-only sampling left gaps on long walls (a 200u rail quad has
      // 4 verts => 50u+ holes the 16u probe tunneled through). Sample every
      // triangle edge at ~8u steps so sparse long rails become continuous.
      // Fair-share collection: per-mesh budgets interleaved round-robin, so
      // the first meshes in traverse order can no longer eat the whole point
      // budget and leave later barrier rings (concrete/tire/log) with none.
      try {
        trackGroup.updateMatrixWorld(true);
        const FENCE_RE = /fence|rail|wall|barrier|guard|gate|grill|tyre|tire|cone|pole|post|wood/i;
        // Mesh-name ONLY (never chain/material): the edge-metal and tool-wall
        // rails share ab_metaledge* materials with the pit buildings — matching
        // the chain would fence the buildings themselves.
      // Sideways fence allowlist (same wallstadium-name problem above):
      // only ground-hugging barrier materials become modeled rails.
      // No height filter: fences follow banked terrain (their bases can sit
      // several u up), and every allowed mesh is ground-following — even its
      // tall parts project to the fence line's XZ. Flat exceptions (painted
      // decals/skirts lying at grade) are dropped by the clearance gate
      // below instead. Pure overhead spans
      // (signs, screens) are excluded from the allowlist instead. ConoRoj1 is
      // out too (elevated decor over the west lobe, not driveline cones).
        const railMesh = [], dotMesh = []; // per-mesh {pts, src} entries
        let fineGrid = false; // Sideways narrow lanes -> 8u decimation grid
        // Ground-clearance gate (Sideways): rail triangles lying flat on the
        // author ground (painted tire/rubber decals like caucho*, sub-2u
        // skirts) project rail lines onto open pavement — invisible walls.
        // Real barriers rise 3u+; a face is skipped only when ALL THREE of
        // its verts sit below RAIL_MIN_CLEAR. Needs the author heightfield;
        // without it (or off Sideways) everything is kept, as before.
        const RAIL_MIN_CLEAR = 2;
        let railHf = null, railSg = 0, railPy = 0;
        if (spec && spec.heightfield && spec.heightfield.url && fit && fit.kind === 'geo') {
          try {
            railHf = await loadAuthorHf(spec.heightfield.url);
            railSg = fit.w / fit.sizeX;
            railPy = trackGroup.position.y;
          } catch { railHf = null; }
        }
        const railVertClear = (x, y, z) => {
          if (!railHf) return 99;
          const hm = authorHfAt(railHf, fit.minX + (x - ox) / railSg, fit.minZ + (z - oz) / railSg);
          if (!Number.isFinite(hm)) return 99; // outside survey: keep, never strand
          return y - (railPy + hm * railSg);
        };
        const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
        const pushPt = (arr, v, r) => {
          if (!isFinite(v.x) || !isFinite(v.z)) return;
          // world X -> sim x, world Z -> sim y (see file header mapping)
          if (r) arr.push([Math.round(v.x), Math.round(v.z), r]);
          else arr.push([Math.round(v.x), Math.round(v.z)]);
        };
        const pushEdge = (arr, A, B, r) => {
          const dx = B.x - A.x, dz = B.z - A.z;
          const len = Math.hypot(dx, dz);
          const steps = Math.max(1, Math.min(32, Math.ceil(len / (track.local?track.physicsScale:8))));
          const _t = new THREE.Vector3();
          for (let s = 0; s <= steps; s++) {
            _t.set(A.x + dx * (s / steps), (A.y + B.y) / 2, A.z + dz * (s / steps));
            pushPt(arr, _t, r);
          }
        };
        trackGroup.traverse((o) => {
          if (!o.isMesh) return;
          const both = chainStrOf(o);
          if(physicsRoot || isMtSandMesh(o))return;
          if(track.local && !["GUARDRAIL","BARRIER"].includes(o.userData.mmRole))return;
          if (/SIDEWAYS_ZONES/i.test(both)) return; // helper data, not rails
          // Overhead signs span the road (KugaText arch reads distRoad 0) but
          // must never wall it — the car drives UNDER them.
          if (/kuga|banner|billboard|gantry/i.test(both)) return;
          if (!FENCE_RE.test(both) && !/metaledge|toolwall/i.test(o.name || '')) return;
          // Sideways: every mesh name matches /wall/ — require the fence
          // allowlist on the material, else the whole track becomes rails.
          const msof = matStrOf(o);
          if (/wallstadium/i.test(o.name || '')) {
            if (!SW_FENCE_MAT.test(msof)) return;
            fineGrid = true; // narrow lanes: decimate at 8u so small stacks
          }
          const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
          if (!pos) return;
          const idx = o.geometry.index;
          const triCount = idx ? idx.count / 3 : pos.count / 3;
          // Isolated posts/cones/pylons become small dot colliders (their own
          // radius); everything else is rail line (default rail radius).
          const small = /luces_prncpal/i.test(msof);
          // per-mesh face budget so one giant wall mesh can't starve the rest
          const faceStep = Math.max(1, Math.floor(triCount / 600));
          const arr = [];
          let seen = 0;
          for (let f = 0; f < triCount && seen < 600; f += faceStep) {
            const a = idx ? idx.getX(f * 3) : f * 3;
            const b = idx ? idx.getX(f * 3 + 1) : f * 3 + 1;
            const c = idx ? idx.getX(f * 3 + 2) : f * 3 + 2;
            _a.fromBufferAttribute(pos, a).applyMatrix4(o.matrixWorld);
            _b.fromBufferAttribute(pos, b).applyMatrix4(o.matrixWorld);
            _c.fromBufferAttribute(pos, c).applyMatrix4(o.matrixWorld);
            if (railVertClear(_a.x, _a.y, _a.z) < RAIL_MIN_CLEAR &&
                railVertClear(_b.x, _b.y, _b.z) < RAIL_MIN_CLEAR &&
                railVertClear(_c.x, _c.y, _c.z) < RAIL_MIN_CLEAR) { seen++; continue; }
            pushEdge(arr, _a, _b, small ? 5.5 : 0);
            pushEdge(arr, _b, _c, small ? 5.5 : 0);
            pushEdge(arr, _c, _a, small ? 5.5 : 0);
            seen++;
          }
          if (arr.length) {
            const src = ((o.name || '') + '|' + msof).slice(0, 140);
            (small ? dotMesh : railMesh).push({ pts: arr, src });
          }
        });
        // Round-robin interleave across rail meshes, then decimate to the grid
        // (16u default; 8u on narrow Sideways lanes so small stacks stop
        // projecting oversized blobs), cap 2900. Small dots ride along
        // un-decimated (few, and they must not be eaten by nearby rail cells).
        const GCELL = track.local ? track.physicsScale : fineGrid ? 8 : 16;
        // Sources ride alongside for debug attribution
        // (game.setFences ignores the extra field).
        const inter = [];
        let ii = 0, active = true;
        while (active && inter.length < (track.local?250000:24000)) {
          active = false;
          for (const e of railMesh) {
            if (ii < e.pts.length) { active = true; inter.push({ p: e.pts[ii], src: e.src }); }
          }
          ii++;
        }
        const seenF = new Set();
        const pts = [], srcs = [];
        for (const e of inter) {
          const p = e.p;
          const k = Math.floor(p[0] / GCELL) + ',' + Math.floor(p[1] / GCELL);
          if (seenF.has(k)) continue;
          seenF.add(k);
          pts.push(p);
          srcs.push(e.src);
          if (pts.length >= (track.local?16000:2900)) break;
        }
        for (const e of dotMesh) {
          const step = Math.max(1, Math.floor(e.pts.length / 200));
          for (let k = 0; k < e.pts.length && pts.length < 3100; k += step) { pts.push(e.pts[k]); srcs.push(e.src); }
        }
        fencePoints = pts;
        fenceSrc = srcs;
      } catch (e) { fencePoints = null; fenceSrc = null; console.warn('[3d] fence collect failed', e); }
      // splat road/kerb and terrain vertex heights into SEPARATE world-space
      // grids (world-space splat: node transforms are baked in matrixWorld,
      // so no model-space back-conversion is needed).
      // Splat rect: the track's world footprint plus a 600u apron.
      let X0, X1, Z0, Z1;
      if (fit && fit.kind === 'geo') {
        const Sg = trackGroup.userData.s;
        X0 = ox - 600; X1 = ox + fit.w + 600;
        Z0 = oz - 600; Z1 = oz + fit.sizeZ * Sg + 600;
      } else {
        const kg = fit.w / fit.maskW;
        const tXg = (WORLD - fit.w) / 2 + fit.mx0 * kg;
        const tHg = fit.w * fit.maskH / fit.maskW;
        const tZg = (WORLD - tHg) / 2 + fit.my0 * kg;
        X0 = tXg - 600; X1 = tXg + (fit.mx1 - fit.mx0) * kg + 600;
        Z0 = tZg - 600; Z1 = tZg + (fit.my1 - fit.my0) * kg + 600;
      }
      // CELL 12 (was 10): heightfield build on the 46MB race mesh drops ~30%
      // with no visible ride change (track wavelength is hundreds of units).
      const CELL = track.local ? Math.max(12,(X1-X0)/1800,(Z1-Z0)/1800) : 12;
      const nx = Math.ceil((X1 - X0) / CELL), ny = Math.ceil((Z1 - Z0) / CELL);
      const sumR = new Float32Array(nx * ny).fill(-Infinity), cntR = new Float32Array(nx * ny);
      const sumG = new Float32Array(nx * ny).fill(-Infinity), cntG = new Float32Array(nx * ny);
      const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
      // Rasterize each triangle's plane into the covered cells (max wins):
      // vertex-only splats undersample big sparse polys (a cell in the
      // middle of a 100u triangle gets nothing and gap-fills from far
      // away), which reads slopes/ditches wrong by several units.
      const rasterTri = (A, B, C, sum, cnt) => {
        const rx0 = Math.min(A.x, B.x, C.x), rx1 = Math.max(A.x, B.x, C.x);
        const rz0 = Math.min(A.z, B.z, C.z), rz1 = Math.max(A.z, B.z, C.z);
        const minIx = Math.max(0, Math.floor((rx0 - X0) / CELL));
        const maxIx = Math.min(nx - 1, Math.floor((rx1 - X0) / CELL));
        const minIz = Math.max(0, Math.floor((rz0 - Z0) / CELL));
        const maxIz = Math.min(ny - 1, Math.floor((rz1 - Z0) / CELL));
        if (maxIx < minIx || maxIz < minIz) return;
        const e1x = B.x - A.x, e1z = B.z - A.z, e1y = B.y - A.y;
        const e2x = C.x - A.x, e2z = C.z - A.z, e2y = C.y - A.y;
        const area2 = e1x * e2z - e1z * e2x;
        const putCell = (ix, iz, y) => {
          const i = iz * nx + ix;
          if (y > sum[i]) sum[i] = y;
          cnt[i]++;
        };
        if (Math.abs(area2) < 1e-9) return; // plan-sliver: nothing to drape
        // plane: n = e1 x e2; y(x,z) from n.x*(x-A.x)+n.y*(y-A.y)+n.z*(z-A.z)=0
        const pnx = e1y * e2z - e1z * e2y, pny = e1z * e2x - e1x * e2z, pnz = e1x * e2y - e1y * e2x;
        // Up-facing surfaces only (normal.y > 0.3): walls, side skirts and
        // undersides are never ridden. A road deck's skirt dropping past
        // the mask edge would otherwise read as road level and sink the
        // car on the shoulder.
        const nLen = Math.sqrt(pnx * pnx + pny * pny + pnz * pnz);
        if (nLen < 1e-9 || pny / nLen < 0.3) return;
        for (let iz = minIz; iz <= maxIz; iz++) {
          for (let ix = minIx; ix <= maxIx; ix++) {
            const wx = X0 + (ix + 0.5) * CELL, wz = Z0 + (iz + 0.5) * CELL;
            // inside-triangle test (same-sign edge half-planes)
            const d1 = (wx - B.x) * (A.z - B.z) + (wz - B.z) * (B.x - A.x);
            const d2 = (wx - C.x) * (B.z - C.z) + (wz - C.z) * (C.x - B.x);
            const d3 = (wx - A.x) * (C.z - A.z) + (wz - A.z) * (A.x - C.x);
            const neg = (d1 < 0) || (d2 < 0) || (d3 < 0);
            const pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
            if (neg && pos) continue;
            let y;
            if (Math.abs(pny) < 1e-9) {
              y = Math.max(A.y, B.y, C.y); // near-vertical: top wins
            } else {
              y = A.y - (pnx * (wx - A.x) + pnz * (wz - A.z)) / pny;
            }
            putCell(ix, iz, y);
          }
        }
      };
      (physicsRoot||trackGroup).traverse((o) => {
        if (!o.isMesh) return;
        const nm = chainStrOf(o);
        if (/SIDEWAYS_ZONES/i.test(nm)) return; // helper data has no ride surface
        const ms = matStrOf(o);
        const isRoad = isRoadMesh(o, nm, ms);
        const isGround = isGroundMesh(o, nm, ms);
        if (!isRoad && !isGround) return;
        const pos = o.geometry.attributes.position;
        if (!pos) return;
        const sum = isRoad ? sumR : sumG, cnt = isRoad ? cntR : cntG;
        const idx = o.geometry.index;
        const tri = (a, b, c) => {
          vA.fromBufferAttribute(pos, a).applyMatrix4(o.matrixWorld);
          vB.fromBufferAttribute(pos, b).applyMatrix4(o.matrixWorld);
          vC.fromBufferAttribute(pos, c).applyMatrix4(o.matrixWorld);
          rasterTri(vA, vB, vC, sum, cnt);
        };
        if (idx) {
          for (let f = 0; f + 2 < idx.count; f += 3) tri(idx.getX(f), idx.getX(f + 1), idx.getX(f + 2));
        } else {
          for (let f = 0; f + 2 < pos.count; f += 3) tri(f, f + 1, f + 2);
        }
      });
      const buildField = (sum, cnt, maxFill) => {
        const vals = new Float32Array(nx * ny);
        // Per-cell TOP surface (max), not the mean: overlapping layers
        // (base slab under detail mesh, road over terrain fill) must read
        // as the visible top the car sits on — the mean buries the car
        // under hidden layers or floats it over dips.
        for (let i = 0; i < vals.length; i++) vals[i] = cnt[i] ? sum[i] : NaN;
        // fill gaps: iterative neighbor average, LIMITED radius (maxFill
        // cells). Road fill must NOT bleed far past the road mesh: the
        // scoring mask often runs wider than the rendered road, and on dirt
        // shoulders past the mesh edge the car must read the TERRAIN height
        // (via the NaN fallback in sampleH), not extrapolated road level —
        // otherwise it floats above ditches / sinks over banks.
        // fill gaps: neighbor average, HONEST radius (Jacobi iterations —
        // double-buffered so each pass spreads exactly one cell; the old
        // in-place sweep leaked across the whole map in one pass). Road fill
        // must NOT bleed far past the road mesh: on dirt shoulders and over
        // mesh holes the car must read the TERRAIN height (via the NaN
        // fallback in sampleH), not road level extrapolated from 100u away
        // — otherwise it floats above ditches / sinks over banks.
        let src = vals;
        for (let pass = 0; pass < maxFill; pass++) {
          const out = new Float32Array(src);
          let filled = 0;
          for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
            const i = y * nx + x;
            if (!Number.isNaN(src[i])) continue;
            let s2 = 0, c2 = 0;
            if (x > 0 && !Number.isNaN(src[i - 1])) { s2 += src[i - 1]; c2++; }
            if (x < nx - 1 && !Number.isNaN(src[i + 1])) { s2 += src[i + 1]; c2++; }
            if (y > 0 && !Number.isNaN(src[i - nx])) { s2 += src[i - nx]; c2++; }
            if (y < ny - 1 && !Number.isNaN(src[i + nx])) { s2 += src[i + nx]; c2++; }
            if (c2) { out[i] = s2 / c2; filled++; }
          }
          if (!filled) break;
          src = out;
        }
        // Unfilled cells stay NaN (no-data): bilin skips NaN corners and
        // sampleH falls back to the other field (or 0 when both lack data).
        // A 0 here would read as a real surface at y=0 and bury/float the car.
        return { x0: X0, z0: Z0, cell: CELL, nx, ny, vals: src };
      };
      hRoad = buildField(sumR, cntR, 4); // road: ~40u past the mesh, then NaN
      hGround = buildField(sumG, cntG, 200);
      // spatial smoothing: kills cell-quantization jitter, keeps real hills
      // (track elevation wavelength is hundreds of units vs 20u cells)
      blurField(hRoad, 2);
      blurField(hGround, 2);
      // Exact ride meshes: collect AFTER the splat (same classification) so
      // the BVH and the field agree on what counts as road vs dirt — then
      // the wheels raycast triangles, not blurred cells. Sideways skips this
      // (author .f32 is already single-layer exact; its visuals live in
      // lightsGroup, not trackGroup).
      rideMeshes = []; ridePending = []; rideReady = false;
      if (!track.local && track.id !== 'sideways') {
        try {
          const overlayRe = /^(lines|line)$|skidmarks|white_line|roaddecals/i;
          trackGroup.updateMatrixWorld(true);
          (physicsRoot||trackGroup).traverse((o) => {
            if (!o.isMesh) return;
            const nm = chainStrOf(o);
            if (/SIDEWAYS_ZONES/i.test(nm)) return;
            const ms = matStrOf(o);
            const isRoad = isRoadMesh(o, nm, ms);
            const isGround = isGroundMesh(o, nm, ms);
            if (!isRoad && !isGround) return;
            // Paint overlays ride 0.3-1wu above the asphalt to avoid z-fight;
            // max-wins reads them as ground and floats the car on paint.
            // The car rides the base beneath, never the paint.
            try {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              const allOverlay = mats.length && mats.every((m) => m && overlayRe.test(m.name || ''));
              if (allOverlay) return;
            } catch {}
            ridePending.push(o);
          });
          // Async BVH build (one chunk per frame — a 46MB mesh builds in
          // ~1-2s without freezing the drive). Wheels use the field until
          // each mesh lands, then cut over to exact automatically.
          (async () => {
            try {
              const batch=ridePending;
              for (const m of batch) {
                if(batch!==ridePending)return;
                try {
                  const g = m.geometry;
                  if (!g) continue;
                  if (!g.boundsTree) g.boundsTree = new MeshBVH(g, { verbose: false });
                  rideMeshes.push(m);
                } catch (e) { console.warn('[3d] BVH build failed', e); }
                await new Promise((r) => setTimeout(r, 0));
              }
              if (batch===ridePending && rideMeshes.length) rideReady = true;
            } catch {}
          })();
        } catch (e) { console.warn('[3d] ride mesh collect failed', e); }
      }
      // Sideways comp oval: the owner ships a SINGLE-LAYER author ground
      // (ground-heightfield.f32, glTF world meters) plus a GROUND_Collider
      // mesh. The visual track is stacked layers (asphalt/rubber/decals/
      // barriers/4.2m grass plane/paddock lot) — sampling it reads the wrong
      // layer. Override both fields from the author heightfield here so the
      // car, camera, zones AND the physics sampler all read one surface.
      if (track.id === 'sideways' && spec.heightfield && spec.heightfield.url) {
        try {
          const hf = await loadAuthorHf(spec.heightfield.url);
          const Sg = trackGroup.userData.s, py = trackGroup.position.y;
          const fm = spec.fit;
          const vals = new Float32Array(nx * ny);
          for (let j = 0; j < ny; j++) {
            const zm = fm.minZ + ((Z0 + (j + 0.5) * CELL) - oz) / Sg;
            for (let i = 0; i < nx; i++) {
              const xm = fm.minX + ((X0 + (i + 0.5) * CELL) - ox) / Sg;
              const hm = authorHfAt(hf, xm, zm);
              vals[j * nx + i] = Number.isFinite(hm) ? py + hm * Sg : NaN;
            }
          }
          hRoad = { x0: X0, z0: Z0, cell: CELL, nx, ny, vals };
          hGround = { x0: X0, z0: Z0, cell: CELL, nx, ny, vals: vals.slice() };
        } catch (e) { console.warn('[3d] author heightfield failed, keeping splat', e); }
      }
      // Planted GLB forest on every mesh track: the embedded billboards /
      // track trees are hidden above, so scatter the owner-supplied oaks,
      // pines + bushes on grass (road cells dilated by the apron are
      // rejected; heights from the terrain field). Seeded per track so the
      // forest is stable. Async — trees pop in when their models arrive.
      if(!track.local)plantFoliage(track, cntR, nx, ny, X0, Z0, CELL);
      // Lighting rigs build HERE, on finished heightfields: tower bases
      // sample ride height and the off-road validation reads hRoad. (The
      // old install-start call ran on the previous track's/no fields, so
      // bases floated and validation was blind.)
      if(track.local)applyNightLights();
      else try { rebuildStadium(); } catch (e) { console.warn('[3d] stadium failed', e); }
      // Sideways: install awaits the owner map (cached after first load),
      // so the drive opens on the finished look — no half-lit first frame.
      if (track && track.id === 'sideways') {
        try { await stadiumPromise; } catch {}
      }
      // Authored stock grass uses explicit material names, not a guess from a photograph.
      if (!track.local && (track.id==='sideways'||track.id==='mtdrift')) {
        const source=track.id==='sideways'&&swRigOn?lightsGroup:trackGroup;
        try { roadsideGrass=createRoadsideGrass(THREE,source,track,scene,(o,names)=>{
          if(/(?:^|[ _])(?:centro_pasto|borde_pasto|pasto)(?:$|[ _])|DFF_grasstrs/i.test(names))return 'TERRAIN';
          if(isRoadMesh(o,chainStrOf(o),matStrOf(o)))return 'ROAD';
          if(isGroundMesh(o,chainStrOf(o),matStrOf(o)))return 'GROUND';
          return '';
        });globalThis.__sidewaysGrass=()=>roadsideGrass?.stats(); }
        catch(err){console.error('[Sideways stock grass]',err);}
      }
      rainSurface.include(trackGroup); rainSurface.include(lightsGroup);
      ground.visible = false; skirt.visible = true;
      camP.far = 40000; camP.updateProjectionMatrix();
      applyWetRoad();
      liftZones();
    } catch (e) {
      if(track.local){
        pendingMeshUrl=null;trackMeshUrl=null;activeMeshTrackId=null;
        throw new Error(track.name+' / '+loadPhase+': '+(e?.message||e),{cause:e});
      }
      console.warn('[3d] track mesh failed, keeping baked-art ground', e);
      // Flat-earth fallback: no mesh, no heights — the baked ground plane
      // (y=0) stays visible and the car rides at 0.7. Never leave the car
      // sitting on another track's heights or floating over the void.
      if (pendingMeshUrl === spec.url) { pendingMeshUrl = null; trackMeshUrl = null; }
      hRoad = null; hGround = null;
      ground.visible = true; skirt.visible = true;
    } finally { draco?.dispose(); }
  }
  let zoneMeshes = [];
  // Returns a promise that resolves when the track mesh (GLB + heightfield
  // + planted forest) is installed. Drive awaits it BEFORE showing the game
  // screen, so the first frame is the finished track — no half-loaded pop-in.
  function setTrack(track, mapCanvas) {
    road95.select(track);
    resetFrameCheck();
    sm.init = false; sm.hInit = false; // re-snap chase smoothing on track switch
    const nextTrackId = (track && track.id) || 'unknown';
    CAM_S = (track && Number.isFinite(track.physicsScale) && track.physicsScale > 0)
      ? track.physicsScale : 8;
    metricTrack = !!track?.local;
    // The sky is a background, not a 3500-world-unit occluding surface.
    // Draw it before imported scenery, even if buildings lie outside its radius.
    skyDome.renderOrder = metricTrack ? -10000 : 0;
    skyDomeMat.depthTest = !metricTrack;
    if (!metricTrack) delete globalThis.__sidewaysImportAudit;
    if (metricTrack) resetCameraHistory();
    if (cameraControl.trackId !== nextTrackId) {
      cameraControl.trackId = nextTrackId;
      readCameraPins();
      resetCameraHistory();
      cameraControl.mode = 'chase'; cameraControl.keys.clear();
    }
    trackCarScale = (track && track.carScale) || 1;
    fallback.scale.setScalar(metricTrack ? trackCarScale : 1);
    stadiumWalls = (track && track.walls) || null; // floodlight tower ring
    try { applySky(track && track.id); } catch {} // panorama + haze match
    try { blob.scale.set(trackCarScale, trackCarScale, 1); } catch {} // shadow matches the car
    // mesh tracks show the live GLB instead of the baked-art plane — but
    // only once it has actually loaded. While a new mesh downloads (or if
    // it fails), the baked ground stays visible and heights stay cleared,
    // so the car sits on the flat baked earth instead of floating over the
    // void or riding the previous track's heights.
    if (track.mesh && track.mesh.url) {
      if (trackMeshUrl !== track.mesh.url || !trackGroup) {
        if (trackGroup) trackGroup.visible = false;
        ground.visible = true; skirt.visible = true;
      }
      camP.far = 40000; camP.updateProjectionMatrix();
      meshPromise = loadTrackMesh(track);
    } else {
      pendingMeshUrl = null;
      roadsideGrass?.dispose(); roadsideGrass=null;delete globalThis.__sidewaysGrass;
      meshPromise = Promise.resolve();
      hRoad = null; hGround = null; fencePoints = null; fenceSrc = null;
      if (trackGroup) trackGroup.visible = false;
      ground.visible = true; skirt.visible = true;
      camP.far = 40000; camP.updateProjectionMatrix();
    }
    // ground texture follows the current track art (same pixels as 2D map)
    groundTex.image = mapCanvas;
    groundTex.needsUpdate = true;
    for (const m of zoneMeshes) { zoneGroup.remove(m); m.geometry.dispose(); }
    zoneMeshes = (track.zones || track.clips || []).map((z, zi) => {
      let geo;
      if (z.kind === 'poly') geo = polyGeometry(z.poly);
      else geo = bandGeometry(z.pts, bandHalfW(z.w));
      const mesh = new THREE.Mesh(geo, zoneIdleMat);
      // Keep the render id in sync with game.js/normalizeZone when extracted
      // zone records only contain an authored name and no explicit id.
      mesh.userData.zoneId = z.id || ('z' + zi);
      mesh.renderOrder = 2;
      mesh.frustumCulled = false;
      zoneGroup.add(mesh);
      zoneMeshes.push(mesh);
      return mesh;
    });
    liftZones();
    return meshPromise;
  }
  // Background warm-up for menu idle: parses + installs the GLB heightfield
  // without touching ground texture/zones, so RACE! is instant. Safe to call
  // repeatedly; the cached-track early return makes re-warmups free.
  function preloadTrack(track) {
    if (!track || !track.mesh || !track.mesh.url) return Promise.resolve();
    if (trackMeshUrl === track.mesh.url && trackGroup && activeMeshTrackId===track.id) return Promise.resolve();
    meshPromise = loadTrackMesh(track);
    return meshPromise;
  }

  // ---- cars: 3 owner-supplied 5-part GLBs (1 body + 4 wheels each).
  // All three are verified nose +Z (front wheels at +Z: FLW/FRW names on
  // Fard + BMV, staggered small-front drag pair on Cheby — checked Nov 28),
  // so every build uses yaw 0. the modular rig handles camber per wheel;
  // BMV corners are 3 meshes each (tyre + rim + brake), grouped by name
  // prefix, Fard/Cheby corners are single meshes. Authoring frames are baked
  // into the geometry at build (Fard/Cheby Z-up roots, BMV non-uniform root
  // scale), so the rig always works in clean uniform drive-local space.
  // Per-track car scale (tracks.js carScale, stored by setTrack): the cartoon
  // tracks run narrower roads, so the whole normalized model builds smaller
  // there. Wheel-rig radii, lamps and shadows all derive from the built
  // model, so they follow automatically. The model cache key includes the
  // scale, so a track switch rebuilds once on the loading screen.
  let trackCarScale = 1;
  const CARS = [
    { id: 'subie', name: 'Subie', url: 'src/models/subie-modular.glb' },
    { id: 'cheby', name: 'Chevelle', url: 'src/models/cheby-modular.glb' },
    { id: 'fard', name: 'Fard', url: 'src/models/fard-modular.glb' },
    { id: 'bmv', name: 'BMV', url: 'src/models/bmv-modular.glb' },
    { id: 'e46', name: 'BMW M3 E46', url: 'src/models/e46-modular.glb' },
  ];
  const carRaw = new Map(); // id -> loaded GLB scene, cloned per model build
  let pendingMods = null; // latest setMods() state, applied on (re)build
  function levinState() { return pendingMods || {}; }
  const carGroup = new THREE.Group();
  carGroup.rotation.order = 'YXZ'; // yaw, then terrain pitch/roll in car frame
  scene.add(carGroup);
  // +1 always: the Levin drive model is built nose +Z (probed at build).
  let modelFlip = 1;
  const fallback = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.BoxGeometry(17, 9, CAR_LEN),
      new THREE.MeshLambertMaterial({ color: 0xe11d48 }));
    // Seated like the GLB builds: box bottom at the group origin (tire
    // contact), so the fallback never floats when a model fails to load.
    body.position.y = 4.5;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 14),
      new THREE.MeshLambertMaterial({ color: 0x181820 }));
    cabin.position.set(0, 10.5, 1);
    fallback.add(body, cabin);
  }
  carGroup.add(fallback);
  // night headlights: twin spots riding the car group (aimed by its yaw +
  // terrain pitch/roll), lighting road/rails/grass/trees wherever aimed
  const headL = new THREE.SpotLight(0xfff3d0, 0, 1200, 0.6, 0.8, 1.6);
  headL.position.set(-13, 10, 12);
  headL.target.position.set(-20, 0, 200);
  const headR = new THREE.SpotLight(0xfff3d0, 0, 1200, 0.6, 0.8, 1.6);
  headR.position.set(13, 10, 12);
  headR.target.position.set(20, 0, 200);
  carGroup.add(headL, headL.target, headR, headR.target);
  // ---------- per-car taillights: real lens geometry only ----------
  // The old shared 4-box cluster put identical rectangles on all three cars
  // and parked them under the bumper; the authored-box sequel (tri-bar /
  // panel boxes seated in drive space) rendered offset from the body as big
  // floating orange squares. So: NO authored boxes, ever. Brake light comes
  // only from the author's own lens geometry — bmv's lit lens polygons
  // extracted into a dedicated brake mesh, everything else via red-material
  // evidence (name pass) and red clones of rear lamp materials (positional
  // pass in collectCarLights). New geometry is only ever parented to a body
  // mesh it was taken from, so it cannot float off the car.
  // Brake-animated through carLightMats like any other lamp material.
  function makeBrakeMat(mul) {
    const m = new THREE.MeshStandardMaterial({
      color: 0x1a0202, roughness: 0.35, metalness: 0,
      emissive: 0xff2211, emissiveIntensity: 0.7,
    });
    m.envMapIntensity = 0.15; // lamps are light sources: must not mirror the sky
    m.userData.brakeMul = mul || 1; // big lenses need less drive or they bloom white
    return m;
  }
  // (no authored lamp boxes: they rendered offset from the body as big
  // floating orange squares. Brake light comes only from real lens
  // geometry via the passes in collectCarLights.)
  const _emiCanvas = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const _emiCache = { key: null, d: null };
  function emiBright(m, u, v) {
    try {
      const t = m.emissiveMap;
      if (!t || !t.image || !_emiCanvas) return 0;
      const img = t.image;
      // GLTFLoader hands us ImageBitmap (no complete/naturalWidth — always
      // decoded) or HTMLImageElement (decode later): handle both.
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) return -1; // not decoded yet
      const key = m.name + w + 'x' + h;
      if (_emiCache.key !== key) {
        _emiCanvas.width = w; _emiCanvas.height = h;
        _emiCanvas.getContext('2d').drawImage(img, 0, 0);
        _emiCache.key = key;
        _emiCache.d = _emiCanvas.getContext('2d').getImageData(0, 0, w, h);
      }
      const dd = _emiCache.d;
      const x = Math.min(dd.width - 1, Math.max(0, Math.floor(u * dd.width)));
      const yy = Math.min(dd.height - 1, Math.max(0, Math.floor((1 - v) * dd.height)));
      const i = (yy * dd.width + x) * 4;
      return Math.max(dd.data[i], dd.data[i + 1], dd.data[i + 2]) / 255;
    } catch { return 0; }
  }
  // BMV real lenses: copy the author's own glowing rear polygons into a
  // dedicated opaque brake mesh (offset a hair rearward so it covers the
  // shared material's white head-glow underneath). Meshes without an
  // emissiveMap are skipped before touching triangles; the band test runs
  // in raw space (mesh-local == raw; normalized = raw*k + drive.position).
  // Returns false when the textures aren't decoded yet — caller retries
  // once they're in (see the bmv retry in draw).
  function extractBmvLenses(drive, brake) {
    let missingTex = false;
    try {
      const k = drive.scale.x || 1;
      const ox = drive.position.x, oy = drive.position.y, oz = drive.position.z;
      // normalized rear band -> raw thresholds
      const zMax = (-8 - oz) / k, zMin = (-20 - oz) / k;
      const xMax = 8 / k, yMin = (4 - oy) / k, yMax = (9 - oy) / k;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      drive.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry;
        const pos = g.attributes.position, uvA = g.attributes.uv, idx = g.index;
        if (!pos || !uvA) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        if (!ms.some((m) => m && m.emissiveMap)) return; // 95% of geometry skipped here
        const nT = idx ? idx.count / 3 : pos.count / 3;
        const myP = [], myN = [], myIX = [], myMap = new Map();
        const myPush = (vi) => {
          let id = myMap.get(vi);
          if (id === undefined) {
            id = myP.length / 3;
            myMap.set(vi, id);
            // extraction mesh is a child of o (identity): store RAW coords
            myP.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
            const n = g.attributes.normal;
            if (n) myN.push(n.getX(vi), n.getY(vi), n.getZ(vi));
            else myN.push(0, 0, -1);
          }
          return id;
        };
        for (let t = 0; t < nT; t++) {
          const ia = idx ? idx.getX(3 * t) : 3 * t, ib = idx ? idx.getX(3 * t + 1) : 3 * t + 1, ic = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
          const m = ms[0];
          if (!m || !m.emissiveMap) continue;
          a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib); c.fromBufferAttribute(pos, ic);
          const cx = (a.x + b.x + c.x) / 3;
          if (cx < -xMax || cx > xMax) continue;
          const cy = (a.y + b.y + c.y) / 3;
          if (cy < yMin || cy > yMax) continue;
          const cz = (a.z + b.z + c.z) / 3;
          if (cz > zMax || cz < zMin) continue;
          const u = (uvA.getX(ia) + uvA.getX(ib) + uvA.getX(ic)) / 3, v = (uvA.getY(ia) + uvA.getY(ib) + uvA.getY(ic)) / 3;
          const e = emiBright(m, u, v);
          if (e < 0) { missingTex = true; continue; }
          if (e < 0.4) continue;
          myIX.push(myPush(ia), myPush(ib), myPush(ic));
        }
        if (!myIX.length) return;
        const hg = new THREE.BufferGeometry();
        hg.setAttribute('position', new THREE.Float32BufferAttribute(myP, 3));
        hg.setAttribute('normal', new THREE.Float32BufferAttribute(myN, 3));
        hg.setIndex(myIX);
        const mm = makeBrakeMat();
        const mesh = new THREE.Mesh(hg, mm);
        mesh.position.z = -0.08 / k; // raw units: a hair rearward
        mesh.userData.isTailLamp = true;
        o.add(mesh); // o is identity: lands exactly on source polys
        brake.push(mm);
      });
      if (missingTex && !brake.length) return false;
      return brake.length > 0;
    } catch { return brake.length > 0; }
  }
  // The name pass found no red evidence: try the author's own lens
  // geometry (bmv extraction). Anything else is covered by the positional
  // pass below — never authored boxes (they floated off the car).
  function buildTailLamps(id, drive, brake) {
    if (id === 'bmv') extractBmvLenses(drive, brake);
  }
  // (positional pass in collectCarLights clones real rear lamp materials
  // red — the only other brake-light source; nothing authored.)
  let model = null, modelId = null;
  let bmvRetry = 0; // extraction needs decoded textures; retry a few seconds
  const carCache = new Map(); // id -> scene (reused across switches)
  const dracoCar = new DRACOLoader();
  dracoCar.setDecoderPath('../draco/');
  const carLoader = new GLTFLoader();
  carLoader.setDRACOLoader(dracoCar);
  function normalizeCar(scene3, yaw, groundY, stockBox = null) {
    const exactE46=scene3.userData.sidewaysCar==='e46';
    const box = stockBox || new THREE.Box3().setFromObject(scene3);
    const size = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const s = CAR_LEN / Math.max(size.x, size.z);
    const k = s * trackCarScale; // per-track fit (cartoon tracks run small)
    scene3.scale.setScalar(k);
    // Ground = wheel bottoms when the builder measured them (stray body verts
    // below the contact patches — e.g. BMV's interior tub — must not lift the
    // car off its tires); otherwise the whole-scene bbox, as before.
    const gy = (groundY !== undefined && isFinite(groundY)) ? groundY : box.min.y;
    scene3.position.set(-ctr.x * k, -gy * k, -ctr.z * k);
    scene3.rotation.y = yaw;
    // graphics: max-aniso maps, shadow flags, and a clearcoat physical
    // conversion for painted bodywork (authored look kept).
    // Runs once per model — the normalized scene is cached and reused.
    // The conversion MUST preserve every authored channel: the old code
    // built a bare MeshPhysicalMaterial with only color+map, dropping
    // normal/metalness-roughness/AO/emissive maps AND side/transparent/
    // opacity/alphaTest — so double-sided paint lost backfaces (holes that
    // read as missing textures) and glass/decals turned opaque. .copy()
    // carries all of it, then we only add clearcoat paint response.
    scene3.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mt = o.material;
      const mats = Array.isArray(mt) ? mt : (mt ? [mt] : []);
      for (let mi = 0; mi < mats.length; mi++) {
        const mm = mats[mi];
        if (!mm || !mm.isMeshStandardMaterial) continue;
        const nm = ((mm.name || '') + ' ' + (o.name || '')).toLowerCase();
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
          if (mm[k]) anisoTex(mm[k]);
        }
        if(exactE46||mm.userData.customFinish||mm.userData.chevelleGlass||mm.userData.chevelleHead)continue;
        if (/tire|wheel|rim/.test(nm)) {
          mm.roughness = 0.9;
          mm.metalness = 0;
        } else if (/glass|window|shield/.test(nm) || mm.transparent) {
          mm.roughness = 0.06;
          mm.metalness = 0.1;
          mm.envMapIntensity = 1.8;
        } else if (mm.roughness < 0.75) {
          // NOTE: MeshPhysicalMaterial.copy(standardMat) crashes on r160
          // (it blindly copies clearcoatNormalScale from the source, which
          // a Standard material lacks) — so transfer the authored channels
          // field by field instead.
          const phys = new THREE.MeshPhysicalMaterial();
          phys.color.copy(mm.color);
          phys.map = mm.map || null;
          phys.normalMap = mm.normalMap || null;
          if (mm.normalScale && phys.normalScale) phys.normalScale.copy(mm.normalScale);
          phys.roughnessMap = mm.roughnessMap || null;
          phys.metalnessMap = mm.metalnessMap || null;
          phys.aoMap = mm.aoMap || null;
          phys.emissiveMap = mm.emissiveMap || null;
          phys.alphaMap = mm.alphaMap || null;
          if ('aoMapIntensity' in phys && mm.aoMapIntensity !== undefined) phys.aoMapIntensity = mm.aoMapIntensity;
          phys.roughness = mm.roughness;
          if (mm.emissive) phys.emissive.copy(mm.emissive);
          phys.emissiveIntensity = (mm.emissiveIntensity !== undefined) ? mm.emissiveIntensity : 1;
          phys.side = mm.side;
          phys.transparent = mm.transparent;
          phys.opacity = mm.opacity;
          phys.alphaTest = mm.alphaTest;
          phys.depthWrite = mm.depthWrite;
          if ('alphaToCoverage' in phys && mm.alphaToCoverage !== undefined) phys.alphaToCoverage = mm.alphaToCoverage;
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
            if (phys[k]) anisoTex(phys[k]);
          }
          phys.metalness = 0.45;
          phys.clearcoat = 0.5;
          phys.clearcoatRoughness = 0.08;
          if (!phys.envMapIntensity || phys.envMapIntensity < 1) phys.envMapIntensity = 1.0;
          mats[mi] = phys;
        }
      }
      if (Array.isArray(mt)) o.material = mats;
      else if (mats.length) o.material = mats[0];
    });
    return s;
  }
  // per-car emissive refs: red emissives (or red lamp plastics) are brake
  // lights (brighten under braking), the rest are headlights (constant).
  // Filled in setCarModel, after the physical conversion in normalizeCar.
  const carLightMats = new Map(); // id -> { brake: [], head: [] }
  function collectCarLights(id, root) {
    if(String(id).split('|')[0]==='e46'){
      carLightMats.set(id,collectE46Lights(root));return;
    }
    const brake = [], head = [];
    const seen = new Set();
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData && o.userData.isTailLamp) return; // our own lamps, not evidence
      const mt = o.material;
      const mats = Array.isArray(mt) ? mt : (mt ? [mt] : []);
      for (const mm of mats) {
        if (!mm || !mm.emissive || mm.userData.chevelleGlass || seen.has(mm)) continue;
        seen.add(mm);
        const e = mm.emissive;
        const lit = e.r > 0.01 || e.g > 0.01 || e.b > 0.01;
        const nm = ((mm.name || '') + ' ' + (o.name || '')).toLowerCase();
        const lampy = /tail|brake|lamp|light|head/.test(nm);
        const c = mm.color;
        const redPlastic = lampy && c && c.r > 0.35 && c.r > c.g * 1.4 && c.r > c.b * 1.4;
        if ((lit && e.r > e.g && e.r > e.b) || (!lit && redPlastic)) {
          if (!lit) { mm.emissive.copy(c); }
          brake.push(mm);
        } else if (lit) {
          head.push(mm);
        }
      }
    });
    // Per-car rears first: the author's own lenses (bmv extraction).
    // NOTE: id here is the model cache key (`bmv|1`) — strip the scale.
    if (!brake.length) buildTailLamps(String(id).split('|')[0], root, brake);
    if (!brake.length || !head.length) {
      // generically-named models (Object_*) slip past the name pass — do a
      // positional pass: small lampy meshes past either bumper are lights.
      // Root is normalized but not yet parented, so world pos == model
      // space with the nose at +Z. A white rear bar (DRL-style shared lens)
      // gets a red CLONE so the front can stay white.
      root.updateMatrixWorld(true);
      // NOTE: mesh origins all sit at the model root (transforms are baked
      // into the geometry), so lamps are located by bbox CENTER, not origin.
      const bb = new THREE.Box3(), sz = new THREE.Vector3(), bc = new THREE.Vector3();
      const use = new Map(); // mm -> {f, r, rear: [{o, i}]}
      root.traverse((o) => {
        if (!o.isMesh) return;
        if (o.userData && o.userData.isTailLamp) return;
        bb.setFromObject(o);
        bb.getCenter(bc);
        bb.getSize(sz);
        // full-width light bars run ~20u — keep the gates wider than them
        // but tighter than glass/bumpers; wheels fail the name test below.
        // Lamps live ON the bumper faces: 18u (not 11) so boot/spoiler/
        // fender parts halfway down the car can't file as lamps.
        if (Math.abs(bc.z) < 18 || Math.abs(bc.x) > 20) return;
        if (Math.max(sz.x, sz.y, sz.z) > 22) return;
        const mt = o.material;
        const ms = Array.isArray(mt) ? mt : (mt ? [mt] : []);
        ms.forEach((mm, i) => {
          if (!mm || !mm.emissive || mm.userData.chevelleGlass) return;
          if (mm.metalness > 0.6) return; // chrome/exhaust, not a lamp
          // Cabin glass is transparent + smooth but NOT a lamp: the rear
          // window was being forced red + filed as a brake light, so the
          // whole cabin glowed red. Skip plain glass panes — but keep
          // actual lamp lenses (their names say light/lamp/tail/head/brake,
          // e.g. taillights_glass).
          const gnm = ((mm.name || '') + ' ' + (o.name || '')).toLowerCase();
          const isGlass = /glass|windscreen|windshield|window/.test(gnm);
          const isLens = /light|lamp|tail|head|brake|indicator/.test(gnm);
          if (isGlass && !isLens) return;
          // Wheels are parked past both bumpers and tiny enough to pass the
          // gates — but calipers/rim decals are transparent/smooth, so they
          // passed the lampy test and glowed red as "brake lights" (pink
          // speckle on all four wheels). Real lamp names never contain
          // these; real brake lamps ("..._Brake_lamp") don't match either.
          // (Bare /rim/ would also hit "trim"/"primary", so anchor it.)
          if (/tire|tyre|wheel|rim_|_rim|rimb|calip|rotor|disc|hub|spoke|lug/.test(gnm)) return;
          // A lamp must present lamp evidence: a lampy MATERIAL name or its
          // own emissive. Mesh names carry assembly paths (bumper light
          // MOUNTS are named ..._M_Light_...), so mesh names alone prove
          // nothing — and the old transparent/smooth-only heuristic filed
          // every small smooth rear part (bumper trim, diffuser, badges,
          // exhaust surrounds) as a lamp, so the whole rear bumper glowed
          // red. Material names don't lie: lenses say lens.
          const matNm = (mm.name || '').toLowerCase();
          const isLensMat = /light|lamp|tail|head|brake|indicator|lens|optic/.test(matNm);
          const hasGlow = mm.emissive.r > 0.01 || mm.emissive.g > 0.01 || mm.emissive.b > 0.01;
          if (!isLensMat && !hasGlow) return;
          // Exhaust tips sit on the bumper face and are small: exclude by
          // name so hot exhausts never read as brake lights.
          if (/exhaust|muffler|tailpipe|downpipe/.test(gnm)) return;
          let u = use.get(mm);
          if (!u) { u = { f: false, r: false, rear: [] }; use.set(mm, u); }
          if (bc.z < 0) { u.r = true; u.rear.push({ o, i }); } else u.f = true;
        });
      });
      const forceRed = (mm) => {
        const e = mm.emissive;
        if (!(e.r > 0.5 && e.r > e.g && e.r > e.b)) e.setHex(0xff2222);
      };
      for (const [mm, u] of use) {
        // Rear meshes ALWAYS get their own red clone — the original material
        // is never mutated. The old code forceRed()ed shared materials, so a
        // lens cover sharing its material with cabin glass (GLASS_V2 on both
        // the taillight cover and the windscreen) painted the whole cabin red.
        if (u.r) {
          for (const { o, i } of u.rear) {
            const cl = mm.clone();
            forceRed(cl);
            if (Array.isArray(o.material)) { const a = o.material.slice(); a[i] = cl; o.material = a; }
            else o.material = cl;
            if (!brake.includes(cl)) brake.push(cl);
          }
        }
        if (u.f && !head.includes(mm)) {
          head.push(mm);
        }
      }
    }
    // Nothing passed as brake evidence (generic names, no emissive — the
    // Fox lenses): clone the flat tail-face trim films instead. Real lens
    // geometry only, still no authored boxes.
    if (!brake.length) cloneTailTrimAsBrake(root, brake);
    carLightMats.set(id, { brake, head });
  }
  // Last-resort tail trim: flat unmapped dark/grey plastic films ON the
  // tail face (Fox tri-bar lenses have generic names and no emissive, so
  // every evidence pass misses them). Raw-frame thin/flat/rear/small gate;
  // new clones are assigned onto the SAME body mesh (never new geometry in
  // drive space — authored boxes placed there rendered floating off the car).
  // Only runs when nothing else found brake evidence, so cars with real
  // lens materials are untouched.
  const _trimExcludeRe = /glass|window|windscreen|windshield|wheel|tyre|tire|rim|calip|rotor|disc|hub|spoke|lug|wing|spoiler|exhaust|muffler|tailpipe|mirror|plate|badge|decal/i;
  function cloneTailTrimAsBrake(root, brake) {
    try {
      const k = root.scale.x || 1, oz = root.position.z;
      root.updateMatrixWorld(true);
      const wb = new THREE.Box3().setFromObject(root);
      if (wb.isEmpty() || !isFinite(wb.min.z)) return;
      const rawMinZ = (wb.min.z - oz) / k;
      const v = new THREE.Vector3();
      root.traverse((o) => {
        if (!o.isMesh) return;
        if (o.userData && o.userData.isTailLamp) return;
        const g = o.geometry;
        if (!g || !g.attributes.position) return;
        if (!g.boundingBox) g.computeBoundingBox();
        // body meshes sit identity post-bake: mesh matrix == raw frame.
        // (Rigged wheels don't: they're name-excluded below regardless.)
        const rb = g.boundingBox.clone().applyMatrix4(o.matrix);
        if (rb.isEmpty()) return;
        rb.getCenter(v);
        if (v.z > rawMinZ + 2.0) return; // on the tail face only
        const s = new THREE.Vector3(); rb.getSize(s);
        if (s.z > 0.7 || s.x > 6.5 || s.x < 0.1) return; // flat film, not a panel
        if (v.y > 4.2) return; // tail band, not roof wing
        const mt = o.material;
        const ms = Array.isArray(mt) ? mt : (mt ? [mt] : []);
        ms.forEach((mm, i) => {
          if (!mm || !mm.emissive || !mm.color) return;
          if (mm.transparent || mm.map) return;
          if (mm.metalness > 0.6) return;
          const gnm = ((mm.name || '') + ' ' + (o.name || '')).toLowerCase();
          if (_trimExcludeRe.test(gnm)) return;
          const c = mm.color;
          if (Math.max(c.r, c.g, c.b) > 0.88) return; // no white/chrome paint
          if (!(c.r + 0.05 >= c.g && c.r + 0.05 >= c.b)) return; // red-ish or neutral
          const cl = mm.clone();
          const e = cl.emissive;
          if (!(e.r > 0.5 && e.r > e.g && e.r > e.b)) e.setHex(0xff2222);
          if (Array.isArray(o.material)) { const a = o.material.slice(); a[i] = cl; o.material = a; }
          else o.material = cl;
          if (!brake.includes(cl)) brake.push(cl);
        });
      });
    } catch {}
  }
  // Aligned modular wheels share a measured hub across all primitives.
  // Only untagged legacy builds need the PCA fallback.
  // steer pivot (vertical) -> axle frame -> roll. Multi-mesh corners (the
  // BMV's tyre+rim+brake) share one rig. Nose +Z. Rigs live in a WeakMap,
  // not userData: Object3D.clone() JSON-copies userData and these are cyclic.
  const wheelRigs = new WeakMap();
  function wheelAxle(mesh, drive) {
    const pos = mesh.geometry.attributes.position;
    const pts = [];
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      pts.push(drive.worldToLocal(v.clone()));
    }
    const n = pts.length, mean = new THREE.Vector3();
    for (const p of pts) mean.add(p);
    mean.divideScalar(n);
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const p of pts) {
      const d = [p.x - mean.x, p.y - mean.y, p.z - mean.z];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += d[i] * d[j] / n;
    }
    // Jacobi eigen-decomposition of the 3x3 covariance
    const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let it = 0; it < 60; it++) {
      let p = 0, q = 1, m = Math.abs(A[0][1]);
      if (Math.abs(A[0][2]) > m) { p = 0; q = 2; m = Math.abs(A[0][2]); }
      if (Math.abs(A[1][2]) > m) { p = 1; q = 2; m = Math.abs(A[1][2]); }
      if (m < 1e-12) break;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), sn = t * c;
      for (let k = 0; k < 3; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - sn * y; A[k][q] = sn * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - sn * y; A[q][k] = sn * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - sn * y; V[k][q] = sn * x + c * y; }
    }
    const vecs = [0, 1, 2].map((i) => new THREE.Vector3(V[0][i], V[1][i], V[2][i]));
    const vals = [A[0][0], A[1][1], A[2][2]];
    const ord = [0, 1, 2].sort((x, y) => vals[x] - vals[y]);
    const axle = vecs[ord[0]].clone();
    if (axle.x < 0) axle.negate();
    // hub = center of the bounds in the wheel's own frame; radius from the disc
    const fr = [axle, vecs[ord[1]], vecs[ord[2]]];
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of pts) {
      const d = p.clone().sub(mean);
      for (let i = 0; i < 3; i++) { const t = d.dot(fr[i]); if (t < mn[i]) mn[i] = t; if (t > mx[i]) mx[i] = t; }
    }
    const hub = mean.clone();
    for (let i = 0; i < 3; i++) hub.addScaledVector(fr[i], (mn[i] + mx[i]) / 2);
    const rad = Math.max(mx[1] - mn[1], mx[2] - mn[2]) / 2;
    return { axle, hub, rad };
  }
  // Split a one-piece two-wheel mesh into left/right meshes by triangle x.
  function splitLR(mesh, drive) {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const names = Object.keys(g.attributes);
    const tri = [[], []];
    const pos = g.attributes.position, v = new THREE.Vector3();
    for (let t = 0; t < pos.count; t += 3) {
      let cx = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, t + k).applyMatrix4(mesh.matrixWorld);
        cx += drive.worldToLocal(v).x;
      }
      tri[cx > 0 ? 0 : 1].push(t);
    }
    return tri.map((list) => {
      const ng = new THREE.BufferGeometry();
      for (const nm of names) {
        const src = g.attributes[nm], is = src.itemSize;
        const arr = new src.array.constructor(list.length * 3 * is);
        let o = 0;
        for (const t of list) for (let k = 0; k < 3; k++) for (let c = 0; c < is; c++) arr[o++] = src.array[(t + k) * is + c];
        ng.setAttribute(nm, new THREE.BufferAttribute(arr, is, src.normalized));
      }
      const m = new THREE.Mesh(ng, mesh.material);
      m.name = mesh.name;
      m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
      m.renderOrder = mesh.renderOrder;
      m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale);
      mesh.parent.add(m);
      return m;
    });
  }
  // pre: optional {fl,fr,rl,rr} mesh (or mesh-array, for multi-part corners
  // like the BMV's tyre+rim+brake) assigned by the car builder. Without it
  // the legacy Levin name-pattern + rear-split path runs.
  function setupWheels(drive, pre) {
    try {
      drive.updateMatrixWorld(true);
      const find = (re) => {
        let hit = null;
        drive.traverse((o) => { if (!hit && o.isMesh && re.test(o.name || '')) hit = o; });
        return hit;
      };
      const X = new THREE.Vector3(1, 0, 0);
     const rig = (meshes) => {
       const list = Array.isArray(meshes) ? meshes : [meshes];
       const aligned = list[0].userData.wheelAlignment;
       const { axle, hub, rad } = aligned ? {
         axle: new THREE.Vector3(Math.cos(aligned.angle),Math.sin(aligned.angle),0),
         hub: new THREE.Vector3().fromArray(aligned.hub), rad: aligned.radius
       } : wheelAxle(list[0], drive);
       const st = new THREE.Group();  // steer about the vertical, through the hub
       const ax = new THREE.Group();  // axle frame: local X = the cambered axle
       const sp = new THREE.Group();  // roll about the axle
       st.position.copy(hub);
       ax.quaternion.setFromUnitVectors(X, axle);
       st.add(ax); ax.add(sp);
       drive.add(st);
       drive.updateMatrixWorld(true);
       for (const mesh of list) sp.attach(mesh); // keeps each mesh exactly where it was
        return { st, sp, r: Math.max(0.5, rad * drive.scale.x), base: hub.clone(), sus: 0 };
     };
      // pre: builder-assigned corners (all 3 owner cars: name/position based).
      // else: name patterns + one-piece rear split (legacy Levin path).
      let mfl, mfr, mrl, mrrR;
      if (pre && pre.fl && pre.fr && pre.rl && pre.rr) {
        mfl = pre.fl; mfr = pre.fr; mrl = pre.rl; mrrR = pre.rr;
      } else {
        mfl = find(/^front_left_wheel/i); mfr = find(/^front_right_wheel/i);
        const mrr = find(/^rear_wheels/i);
        if (!mfl || !mfr || !mrr) return;
        [mrl, mrrR] = splitLR(mrr, drive);
        mrr.parent.remove(mrr);          // geometry is shared with the source: do not dispose
        drive.updateMatrixWorld(true);
      }
      if (!mfl || !mfr || !mrl || !mrrR) return;
      wheelRigs.set(drive, {
        fl: rig(mfl), fr: rig(mfr), rl: rig(mrl), rr: rig(mrrR), spinF: 0, spinR: 0,
      });
    } catch (e) { console.warn('[3d] wheel rig failed', e); }
  }
  function setMods(mods) {
    pendingMods = { ...(mods || {}) };
    if (model && model.userData.levinMods) {
      try { setLevinModsVisible(model.userData.levinMods, levinState()); } catch {}
    }
  }
  // Seat the drive so the lowest tire-vertex sits exactly at the drive
  // origin (y=0 in carGroup space): measure ALL wheel meshes with a Box3
  // (per the bug report — never a hand-tuned RIDE constant), shift the
  // drive so tire bottoms touch y=0, and derive the true tire radius for
  // the physics suspension raycast. Runs at load time, per car + per
  // track scale (the cache key includes scale, so each variant is seated
  // once). Returns the world-unit radius; stores it on drive.userData.
  // Safe to call on rigged (player) and unrigged (ghost) drives — it only
  // reads world boxes and shifts drive.position.y.
  const _seatBox = new THREE.Box3();
  const _seatV = new THREE.Vector3();
  function seatDriveOnTires(drive) {
    try {
      if (!drive) return 0;
      // Collect wheel meshes: prefer the live rig (player model, post-
      // setupWheels — sp groups hold the exact corner meshes), else fall
      // back to a name/position scan (ghost builds, pre-rig).
      let meshes = [];
      try {
        const rig = wheelRigs.get(drive);
        if (rig) {
          for (const k of ['fl', 'fr', 'rl', 'rr']) {
            const r = rig[k];
            if (r && r.sp) r.sp.traverse((o) => { if (o.isMesh) meshes.push(o); });
          }
        }
      } catch {}
      if (!meshes.length) {
        drive.updateMatrixWorld(true);
        drive.traverse((o) => {
          if (o.isMesh && /wheel(?!house)|FLW|FRW|RLW|RRW/i.test(o.name || '')) meshes.push(o);
        });
      }
      if (!meshes.length) return 0;
      // Measure in CAR-GROUP space: neutralize the group's live yaw/lean
      // (they don't change Y much, but seating must be exact, not "close").
      const savedPos = carGroup.position.clone();
      const savedRot = carGroup.rotation.clone();
      const wasParent = drive.parent;
      try {
        if (wasParent !== carGroup) carGroup.add(drive);
      } catch {}
      carGroup.position.set(0, 0, 0);
      carGroup.rotation.set(0, 0, 0);
      carGroup.updateMatrixWorld(true);
      let minY = Infinity;
      // Per-wheel diameter: track each mesh's own height so a stray brake
      // disc or multi-mesh corner can't inflate the radius.
      let radSum = 0, radN = 0;
      for (const m of meshes) {
        _seatBox.setFromObject(m);
        if (_seatBox.isEmpty()) continue;
        // world corners -> carGroup space (== world now, group at origin)
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < 8; i++) {
          _seatV.set(
            (i & 1) ? _seatBox.max.x : _seatBox.min.x,
            (i & 2) ? _seatBox.max.y : _seatBox.min.y,
            (i & 4) ? _seatBox.max.z : _seatBox.min.z);
          carGroup.worldToLocal(_seatV);
          if (_seatV.y < lo) lo = _seatV.y;
          if (_seatV.y > hi) hi = _seatV.y;
        }
        if (lo < minY) minY = lo;
        const h = hi - lo;
        if (h > 0.5 && h < 30) { radSum += h / 2; radN++; }
      }
      if (!isFinite(minY)) minY = 0;
      // Shift the drive so the lowest tire vertex sits at y=0 (carGroup
      // origin = the physics ground contact after draw() places the group
      // at sm.h). drive.position is in carGroup units (no group scale).
      drive.position.y -= minY;
      carGroup.updateMatrixWorld(true);
      // Radius: prefer the rig radii (axle-plane discs, immune to
      // camber/brake-disc outliers); else the bbox average above.
      let radiusWorld = 0;
      try {
        const rig2 = wheelRigs.get(drive);
        if (rig2) {
          let s = 0, n = 0;
          for (const k of ['fl', 'fr', 'rl', 'rr']) {
            const r = rig2[k];
            if (r && isFinite(r.r) && r.r > 0.5 && r.r < 30) { s += r.r; n++; }
          }
          if (n) radiusWorld = s / n;
        }
      } catch {}
      if (!radiusWorld && radN) radiusWorld = radSum / radN;
      if (!radiusWorld || !isFinite(radiusWorld)) radiusWorld = 0;
      drive.userData.wheelBottomY = 0;
      drive.userData.wheelRadiusWorld = radiusWorld;
      // Restore the group; draw() re-places it every frame anyway.
      try {
        carGroup.position.copy(savedPos);
        carGroup.rotation.copy(savedRot);
        carGroup.updateMatrixWorld(true);
        if (wasParent !== carGroup && drive.parent === carGroup) {
          // ghost pre-builds measured detached: leave the drive unparented
          // exactly as it was (the caller adds/clones it).
          carGroup.remove(drive);
          if (wasParent) { try { wasParent.add(drive); } catch {} }
        }
      } catch {}
      return radiusWorld;
    } catch (e) { console.warn('[3d] seatDriveOnTires failed', e); return 0; }
  }
  function pushWheelRadiusToPhysics(drive) {
    try {
      const rW = drive && drive.userData && drive.userData.wheelRadiusWorld;
      if (rW && isFinite(rW) && rW > 0.5 && rW < 30) {
        // World units -> meters (physics SCALE = 8 wu/m). The world radius
        // already includes trackCarScale, so scaled tracks correctly run
        // smaller tires in both the visual seating and the raycast.
        const rig=wheelRigs.get(drive);
        const hubs=rig && ['fl','fr','rl','rr'].map(key=>
          rig[key].base.clone().multiplyScalar(drive.scale.x).add(drive.position).divideScalar(CAM_S));
        setWheelRadiusM(rW / CAM_S,hubs);
        return rW / CAM_S;
      }
    } catch {}
    return 0;
  }
  async function ensureCarRaw(def) {
    let raw = carRaw.get(def.id);
    if (raw) return raw;
    // Default scene is the clean stock model; optional parts are in scene two.
    raw = await carLoader.loadAsync(modularAssetURL(def.id));
    carRaw.set(def.id, raw);
    return raw;
  }
  // Bake every authoring transform (Blender Z-up roots, cm scales, the BMV's
  // non-uniform root scale) into the geometry, then work in clean uniform
  // drive-local space. Must run BEFORE any bbox/PCA measurement.
  function bakeAuthoring(carClone) {
    carClone.updateMatrixWorld(true);
    carClone.traverse((o) => {
      if (o.isMesh) {
        const negative=o.matrixWorld.determinant()<0;
        o.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld);
        if(negative){
          // Reflections have reversed winding after baking. Keep source normals
          // and reverse triangle winding, whether or not the mesh was indexed.
          const g=o.geometry,n=g.attributes.position.count;
          if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));
          const a=g.index.array;
          for(let i=0;i<a.length;i+=3){const z=a[i+1];a[i+1]=a[i+2];a[i+2]=z;}
          g.index.needsUpdate=true;
        }
      }
    });
    carClone.traverse((o) => {
      if (o !== carClone) { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); }
    });
    carClone.updateMatrixWorld(true);
  }
  const WHEEL_RE = /wheel(?!house)|FLW|FRW|RLW|RRW/i;
  const CORNER_RE = { FL: /FLW|FRONT.?LEFT/i, FR: /FRW|FRONT.?RIGHT/i, RL: /RLW|REAR.?LEFT/i, RR: /RRW|REAR.?RIGHT/i };
  // Split the wheel meshes into 4 corners. Name-tagged meshes (Fard FLW001..,
  // BMV FLW_1..) group by tag; untagged ones (Cheby ChCh_wheel*) are assigned
  // by position: front = larger z (all three cars are nose +Z), L = x >= 0.
  function findWheelsGeneric(drive) {
    const tagged = { FL: [], FR: [], RL: [], RR: [] };
    const untagged = [];
    const bb = new THREE.Box3(), bc = new THREE.Vector3();
    drive.traverse((o) => {
      if (!o.isMesh || !WHEEL_RE.test(o.name || '')) return;
      // Geometry center, NOT object position: bakeAuthoring resets every
      // mesh transform to identity (vertices carry the placement), so
      // getWorldPosition reports the same point for all four wheels.
      bb.setFromObject(o);
      if (bb.isEmpty()) return;
      bb.getCenter(bc);
      const m = { o, x: bc.x, z: bc.z };
      let tag = null;
      for (const k of ['FL', 'FR', 'RL', 'RR']) {
        if (CORNER_RE[k].test(o.name || '')) { tag = k; break; }
      }
      if (tag) tagged[tag].push(m);
      else untagged.push(m);
    });
    const groups = { FL: tagged.FL, FR: tagged.FR, RL: tagged.RL, RR: tagged.RR };
    if (untagged.length) {
      const zs = untagged.map((m) => m.z).sort((a, b) => a - b);
      const zMed = (zs[(zs.length - 1) >> 1] + zs[zs.length >> 1]) / 2;
      for (const m of untagged) {
        const front = m.z > zMed, left = m.x >= 0;
        groups[front ? (left ? 'FL' : 'FR') : (left ? 'RL' : 'RR')].push(m);
      }
    }
    for (const k of ['FL', 'FR', 'RL', 'RR']) {
      if (!groups[k].length) return null;
    }
    const pick = (k) => groups[k].map((m) => m.o);
    const one = (k) => { const a = pick(k); return a.length > 1 ? a : a[0]; };
    return { fl: one('FL'), fr: one('FR'), rl: one('RL'), rr: one('RR') };
  }
  // Generic 5-part owner car: clone, bake, rig wheels, normalize to CAR_LEN.
  // Levin mod nodes don't exist in these files, so the mount call no-ops and
  // just keeps the equipped-state pipeline intact.
  function buildGenericCar(raw) {
    const carClone = raw.clone(true);
    const drive = new THREE.Group();
    drive.add(carClone);
    bakeAuthoring(carClone);
    if(raw.userData.sidewaysCar==='cheby')splitChevelleGlass(carClone);
    const refs = raw.userData.sidewaysCatalog === 2 ? {} : mountLevinMods(carClone, levinState(), raw); // no nodes -> {}
    drive.userData.levinMods = refs;
    drive.userData.sidewaysCar=raw.userData.sidewaysCar;
    drive.updateMatrixWorld(true);
    const wheels = findWheelsGeneric(drive);
    // Ground from the wheel contact patches (body outliers below them must
    // not lift the car off its tires).
    let groundY;
    if (wheels) {
      const bb = new THREE.Box3();
      groundY = Infinity;
      for (const k of ['fl', 'fr', 'rl', 'rr']) {
        const list = Array.isArray(wheels[k]) ? wheels[k] : [wheels[k]];
        for (const m of list) {
          bb.setFromObject(m);
          if (bb.min.y < groundY) groundY = bb.min.y;
        }
      }
      if (!isFinite(groundY)) groundY = undefined;
    }
    return { drive, refs, yaw: 0, wheels, groundY };
  }
  let modularRequest = 0;
  async function setCarModel(id) {
    const request = ++modularRequest;
    const def = CARS.find((c) => c.id === id) || CARS[0];
    modelFlip = 1;
    bmvRetry = 0;
    const choices = loadModularChoices(def.id);
    const ck = def.id + '|' + trackCarScale + '|player|' + modularSelectionKey(choices);
    if (model && modelId === ck) { setMods(pendingMods); if (metricTrack) pushWheelRadiusToPhysics(model); return modelId; }
    if (carCache.has(ck)) {
      if (model) carGroup.remove(model);
      model = carCache.get(ck);
      modelId = ck;
      carGroup.add(model);
      fallback.visible = false;
      setMods(pendingMods);
      // Cached build: re-push its measured tire radius (a track switch may
      // have changed the physics radius since this variant was seated).
      try { pushWheelRadiusToPhysics(model); } catch {}
      return modelId;
    }
    try {
      const raw = await ensureCarRaw(def);
      if (request !== modularRequest) return modelId;
      if (carCache.has(ck)) return modelId; // raced: another call won
      const { drive, yaw, wheels, groundY } = buildGenericCar(assembleSidewaysCar(raw, choices));
      // Roll sense: the axle frame maps local X onto the measured +X axle,
      // so positive rotation.x carries the tire top (+Y) toward the +Z nose
      // = forward. +1 is correct for all three owner cars.
      normalizeCar(drive, yaw, groundY, new THREE.Box3().setFromObject(raw.scene));
      setupWheels(drive, wheels || null);
      // Measure the true tire contact: lowest wheel vertex -> drive origin,
      // true radius -> physics raycast. No hand-tuned ride height.
      try { seatDriveOnTires(drive); } catch {}
      try { pushWheelRadiusToPhysics(drive); } catch {}
      collectCarLights(ck, drive);
      carCache.set(ck, drive);
      if (modelId !== ck) {
        if (model) carGroup.remove(model);
        model = drive;
        modelId = ck;
        carGroup.add(model);
        fallback.visible = false;
      } else setMods(pendingMods);
      // Limit memory to one player variant per car; ghost caches untouched.
      for (const [k, oldDrive] of carCache) {
        if (k !== ck && k.startsWith(def.id + '|') && k.includes('|player|') && oldDrive !== model) {
          carCache.delete(k); carLightMats.delete(k);
          const geometries = new Set();
          oldDrive.traverse(o => { if (o.isMesh && o.geometry) geometries.add(o.geometry); });
          geometries.forEach(g => g.dispose());
        }
      }
    } catch (e) {
      console.warn('[3d] car model failed, keeping current', def.id, e);
      if (!model && opts.onFail) opts.onFail(e);
    }
    return modelId;
  }

  // blob shadow (no shadow maps: cheap + always 60fps)
  const blobTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.12;
  scene.add(blob);

  // ---- tire marks: ONE draw call, per-vertex alpha pool ----
  const markGeo = new THREE.BufferGeometry();
  const markPos = new Float32Array(MARK_MAX * 4 * 3);
  const markCol = new Float32Array(MARK_MAX * 4 * 4);
  const markIdx = new Uint32Array(MARK_MAX * 6);
  for (let i = 0; i < MARK_MAX; i++) {
    const v = i * 4, q = i * 6;
    markIdx[q] = v; markIdx[q + 1] = v + 1; markIdx[q + 2] = v + 2;
    markIdx[q + 3] = v + 1; markIdx[q + 4] = v + 3; markIdx[q + 5] = v + 2;
  }
  markGeo.setAttribute('position', new THREE.BufferAttribute(markPos, 3).setUsage(THREE.DynamicDrawUsage));
  markGeo.setAttribute('color', new THREE.BufferAttribute(markCol, 4).setUsage(THREE.DynamicDrawUsage));
  markGeo.setIndex(new THREE.BufferAttribute(markIdx, 1));
  const marks = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }));
  marks.renderOrder = 1;
  marks.frustumCulled = false;
  scene.add(marks);

  // ---- smoke: small sprite pool (auto-billboarded, soft round puffs) ----
  const smokeTex = (() => {
    // puffier_MOT: layered blobs under a soft round mask so the square edge
    // never shows and overlapping sprites read as one evolving cloud.
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = 14 + Math.random() * 36, y = 14 + Math.random() * 36, r = 6 + Math.random() * 12;
      const g = c.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    const m = c.createRadialGradient(32, 32, 10, 32, 32, 31);
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = m; c.fillRect(0, 0, 64, 64);
    c.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dustTex = (() => {
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const c=cv.getContext('2d'),im=c.createImageData(128,128),px=im.data;
    const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
    const noise=(x,y)=>{let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const u=(x+0.5)/64-1,v=(y+0.5)/64-1,r=Math.hypot(u,v);
      const n=.51*noise(u*4+9,v*4+8)+.30*noise(u*9,v*9)+.19*noise(u*19,v*19);
      const a=Math.max(0,1-r*(1.10+.25*(n-.5)));
      const i=(x+y*128)*4;px[i]=px[i+1]=px[i+2]=255;px[i+3]=Math.round(255*Math.pow(a,1.65)*(.34+.9*n));
    }
    c.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
  })();
  const smokePool = [];
  for (let i = 0; i < SMOKE_MAX; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: smokeTex, color: 0xd7d7d7, transparent: true, opacity: 0, depthWrite: false, depthTest: true,
    }));
    sp.visible = false;
    scene.add(sp);
    smokePool.push(sp);
  }
  let smokeCursor = 0;
  // Moving contact sparks: each embers has its own velocity, gravity, surface
  // hit, bounce, and fade. A small light pool gives the burst a real local
  // warm wash without allocating a shadowed light per particle.
  const sparkTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 16;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,120,20,0)'); g.addColorStop(0.30, 'rgba(255,150,35,0.42)');
    g.addColorStop(0.78, 'rgba(255,225,130,0.95)'); g.addColorStop(1, 'rgba(255,255,235,1)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(1, 8); c.lineTo(54, 5.8);
    c.quadraticCurveTo(61, 8, 54, 10.2); c.closePath(); c.fill();
    const core = c.createRadialGradient(56, 8, 0, 56, 8, 7);
    core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.32, 'rgba(255,220,145,0.9)'); core.addColorStop(1, 'rgba(255,100,0,0)');
    c.fillStyle = core; c.fillRect(48, 0, 16, 16);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const SPARK_MAX = 48;
  const sparkPool = [];
  for (let i = 0; i < SPARK_MAX; i++) {
    const ssp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sparkTex, color: 0xffad48, transparent: true, opacity: 0,
      depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    }));
    ssp.name = 'Collision spark';
    ssp.material.color.setRGB(2.5, 1.1, 0.34);
    ssp.visible = false;
    ssp.userData.life = 0; ssp.userData.velocity = new THREE.Vector3(); ssp.userData.bounces = 0;
    scene.add(ssp);
    sparkPool.push(ssp);
  }
  const sparkLights = [];
  const sparkViewRotation = new THREE.Quaternion(), sparkViewVelocity = new THREE.Vector3();
  for (let i = 0; i < 2; i++) {
    const l = new THREE.PointLight(0xff8533, 0, 90, 1.7);
    l.castShadow = false; scene.add(l); sparkLights.push(l);
  }
  let sparkCursor = 0, lastSparkContact = null;
   // online ghosts: other players on this track (positions arrive via net
   // into game.netGhosts). Simple colored boxes + name tags — presence only,
   // never sim.
   // Solo best-replay ghost (game.soloGhost) leads the list so it always has
   // a slot even when the lobby is full. Magenta label; live rivals stay cyan.
   const GHOST_MAX = 9;
   const ghostPool = [];
    function makeGhostLabel() {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
      sp.scale.set(84, 21, 1);
      sp.renderOrder = 999;
      return { cv, tex: t, sp };
    }
    // Rivals drive the owner's car for their own car id (built on demand at
    // the current track scale, no wheel rig — ghosts never steer/roll).
    const ghostLoading = new Set();
    function ensureGhostCar(carId) {
      carId = String(carId).split('|')[0]; // bare id only (callers pass ids, never cache keys)
      const def = CARS.find((c) => c.id === carId) || CARS[0];
      const key = def.id + '|' + trackCarScale;
      if (carCache.has(key) || ghostLoading.has(key)) return;
      ghostLoading.add(key);
      ensureCarRaw(def).then((raw) => {
        ghostLoading.delete(key);
        if (carCache.has(key)) return;
        try {
          const { drive, yaw, groundY } = buildGenericCar(assembleSidewaysCar(raw));
          normalizeCar(drive, yaw, groundY);
          // Ghosts ride the same seated builds (tire bottoms at the holder
          // origin) so they touch the same ground the player does.
          try { seatDriveOnTires(drive); } catch {}
          collectCarLights(key, drive);
          carCache.set(key, drive);
        } catch (e) { console.warn('[3d] ghost model failed', e); }
      }, () => { ghostLoading.delete(key); });
    }
    for (let i = 0; i < GHOST_MAX; i++) {
      const grp = new THREE.Group();
      const holder = new THREE.Group(); // real car model clone lives here
      const bm = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.55, metalness: 0.25, emissive: 0x22d3ee, emissiveIntensity: 0.25 });
      const gbody = new THREE.Mesh(new THREE.BoxGeometry(17, 8, 34), bm);
      // Seated: box bottom at the holder origin (same ground as the player).
      gbody.position.y = 4;
      gbody.castShadow = true;
      const gcab = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x181820, roughness: 0.4, metalness: 0.3 }));
      gcab.position.set(0, 10, 1);
      const boxFallback = new THREE.Group();
      boxFallback.add(gbody, gcab);
      const lab = makeGhostLabel();
      lab.sp.position.y = 38;
      lab.sp.scale.set(60, 15, 1);
      grp.add(holder, boxFallback, lab.sp);
      grp.visible = false;
      grp.userData = { mat: bm, lab: lab, for: '', carId: '', holder: holder, box: boxFallback, model: null };
      scene.add(grp);
      ghostPool.push(grp);
    }
    // mission finish beacon: gold ring + light beam at the finish circle.
    // Visible only while a mission run is live (hidden after fail/finish).
    const beacon = new THREE.Group();
    const bring = new THREE.Mesh(
      new THREE.RingGeometry(120, 165, 48),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    bring.rotation.x = -Math.PI / 2;
    bring.position.y = 3;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(90, 90, 500, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 250;
    beacon.add(bring, beam);
    beacon.visible = false;
    scene.add(beacon);
    // Live-rival smoothing: wire samples arrive at ~5-8Hz but draw runs at
    // display rate. Render each rival at (now - RENDER_DELAY) on its
    // prev->latest segment (interpolation), extrapolating along its wire
    // velocity briefly past the latest sample to cover network unevenness,
    // then holding. Angle lerps shortest-arc while interpolating and
    // freezes while extrapolating (a lagging pivot reads as spinning).
    // Replay/solo ghosts carry no history and render raw.
    const GHOST_RENDER_DELAY = 120, GHOST_EXTRA_SPANS = 0.6;
    function ghostRenderPose(g, now) {
      const x1 = g.x, y1 = g.y, a1 = g.a || 0;
      const t1 = g.t || now;
      const t0 = isFinite(g.ht) ? g.ht : t1;
      const x0 = isFinite(g.hx) ? g.hx : x1, y0 = isFinite(g.hy) ? g.hy : y1;
      const a0 = isFinite(g.ha) ? g.ha : a1;
      const span = Math.max(50, t1 - t0);
      const rt = now - GHOST_RENDER_DELAY;
      if (rt <= t0) return { x: x0, y: y0, a: a0 };
      if (rt <= t1) {
        const k = (rt - t0) / span;
        let d = (a1 - a0) % 360;
        if (d > 180) d -= 360; else if (d < -180) d += 360;
        return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, a: a0 + d * k };
      }
      const over = Math.max(0, Math.min(rt - t1, span * GHOST_EXTRA_SPANS));
      const vx = (x1 - x0) / span, vy = (y1 - y0) / span;
      return { x: x1 + vx * over, y: y1 + vy * over, a: a1 };
    }
    function drawGhosts(gm) {
      const live = (gm && gm.netGhosts) || [];
      const solo = (gm && gm.soloGhost && isFinite(gm.soloGhost.x) && isFinite(gm.soloGhost.y)) ? [gm.soloGhost] : [];
      const list = solo.concat(live).slice(0, GHOST_MAX);
      const now = performance.now();
      for (let i = 0; i < GHOST_MAX; i++) {
        const grp = ghostPool[i], g = list[i];
        if (!g || !isFinite(g.x) || !isFinite(g.y)) { grp.visible = false; continue; }
        grp.visible = true;
        const rp = ghostRenderPose(g, now);
        // Seated builds carry tire bottoms at the holder origin: park the
        // group exactly on the sampled ground (the old +0.7 was the same
        // hand-tuned float as the player RIDE).
        grp.position.set(rp.x, sampleH(rp.x, rp.y, gm), rp.y);
        grp.rotation.y = Math.PI - rp.a * Math.PI / 180;
        // swap in the rival's actual car (built per car id at this scale)
        // (carId stays bare: ensureGhostCar keys it with scale itself — passing
        // the composite "id|scale" key used to miss CARS.find and strand every
        // non-default rival on the box fallback forever.)
        const carId = (g.car && CARS.some((c) => c.id === g.car)) ? g.car : CARS[0].id;
        const want = carId + '|' + trackCarScale;
        if (grp.userData.carId !== want) {
          const H = grp.userData.holder;
          while (H.children.length) H.remove(H.children[0]);
          grp.userData.model = null;
          grp.userData.carId = want;
          if (carCache.has(want)) {
            try {
              const cl = carCache.get(want).clone(true);
              H.add(cl);
              grp.userData.model = cl;
            } catch {}
          } else ensureGhostCar(carId);
          grp.userData.box.visible = !grp.userData.model;
        } else if (!grp.userData.model && carCache.has(want)) {
          // model finished loading after the swap — pick it up now
          try {
            const cl = carCache.get(want).clone(true);
            grp.userData.holder.add(cl);
            grp.userData.model = cl;
            grp.userData.box.visible = false;
          } catch {}
        }
        if (grp.userData.for !== g.name + '|' + (g.color || '')) {
          grp.userData.for = g.name + '|' + (g.color || '');
          try { grp.userData.mat.color.set(g.color || '#22d3ee'); grp.userData.mat.emissive.set(g.color || '#22d3ee'); } catch {}
          const L = grp.userData.lab, c = L.cv.getContext('2d');
          c.clearRect(0, 0, 256, 64);
          // dark pill + white text: readable over grass, road and sky
          c.fillStyle = 'rgba(0,0,0,0.68)';
          c.beginPath();
          if (c.roundRect) c.roundRect(8, 6, 240, 52, 14); else c.rect(8, 6, 240, 52);
          c.fill();
          c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = '#fff';
          c.fillText(String(g.name).slice(0, 12), 128, 34);
          L.tex.needsUpdate = true;
        }
      }
   }

  // ---- quality-aware pixel-ratio caps (resize must respect them: the old
  // resize() reset PR to min(2,dpr) on every window resize, undoing setQuality
  // and tanking Med/High back to full-res shading after any resize/orient).
  function prCapFor(q, mobile) {
    // Budgets live in hardware.js qualityCaps (detect-gpu tier aware); the
    // literals below are fallback only (hardware.js failed to load).
    try { return qualityCaps(q, mobile).pr; } catch {}
    if (q === 'low') return 0.8;
    if (q === 'med') return mobile ? 1 : 1.2;
    return mobile ? 1.2 : 1.5;
  }
  // Absolute-megapixel budget for the tier-cap guard: High desktop has the
  // headroom (discrete GPUs laugh at 1080p), everything else stays lean.
  function maxMPFor(q, mobile) {
    return (q === 'high' && !mobile) ? 6.0 : 2.4;
  }
  function currentMobile() {
    // Same rule as the garage touch UI (main.js coarsePointer): touch-only
    // devices get the softer pixel-ratio caps, hybrids get desktop quality.
    try {
      if (!window.matchMedia) return false;
      return matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
    } catch { return false; }
  }
  // quality hoisted here so resize() (called immediately below) never hits
  // the let-TDZ; setQuality further down assigns to this same binding.
  let quality = 'high', suspended=false;
  function resize() {
    if(suspended)return;
    const w = captureSize?.w || canvas.clientWidth || window.innerWidth;
    const h = captureSize?.h || canvas.clientHeight || window.innerHeight;
    // absolute megapixel guard on top of the tier cap: a huge canvas (4K, or
    // dpr-3 emulation) melts even strong GPUs — fitPixelRatioCap holds it.
    // High desktop gets a roomier 6MP budget so the 1.5 tier cap actually
    // survives 1080p (2.07MP * 1.5^2 = 4.7MP used to clamp back to ~1.24).
    const mobile0 = currentMobile();
    const pr = captureSize ? 1 : fitPixelRatioCap(Math.min(window.devicePixelRatio || 1, prCapFor(quality, mobile0)), maxMPFor(quality, mobile0));
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    }
  }
  let composer = null;
  window.addEventListener('resize', resize);
  resize();

  // ---- post-processing: subtle bloom (emissives only), AA, grade ----
  // Chain: scene -> godrays -> bloom -> grade -> SMAA ->
  // OutputPass (tone map + sRGB). Render targets carry 4x MSAA (see below).
  const GradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      uVig: { value: 0.32 },
      uSat: { value: 1.08 },
      uCon: { value: 1.06 },
      uBlur: { value: 0 },
      uAspect: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse;',
      'uniform float uVig; uniform float uSat; uniform float uCon; uniform float uBlur; uniform float uAspect;',
      'varying vec2 vUv;',
      'void main(){',
      '  vec2 dir = vUv - vec2(0.5);',
      '  dir.x *= uAspect;',
      '  float d = length(dir);',
      '  vec3 c = vec3(0.0);',
      '  float b = uBlur * 0.035 * (0.35 + d);',
      '  c += texture2D(tDiffuse, vUv - dir * b * 0.7).rgb * 0.16;',
      '  c += texture2D(tDiffuse, vUv - dir * b * 0.4).rgb * 0.20;',
      '  c += texture2D(tDiffuse, vUv).rgb * 0.28;',
      '  c += texture2D(tDiffuse, vUv + dir * b * 0.4).rgb * 0.20;',
      '  c += texture2D(tDiffuse, vUv + dir * b * 0.7).rgb * 0.16;',
      '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
      '  c = mix(vec3(l), c, uSat);',
      '  c *= mix(1.0, uCon, smoothstep(.03, .8, l));',
      '  c *= 1.0 - uVig * smoothstep(0.35, 1.05, d);',
      '  gl_FragColor = vec4(c, 1.0);',
      '}',
    ].join('\n'),
  };
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthBuffer: false,
  }));
  const sceneFrame = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const weatherVolume = createWeatherVolume(THREE);
  rainVolumePass = weatherVolume.pass;
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(canvas.clientWidth || 800, canvas.clientHeight || 600),
    0.35, 0.5, 1.6 // strength, radius, threshold (true emissives/glints only — sun-lit white paint peaks ~1.5, so 1.0 bloomed the whole fence)
  );
  bloomPass.strength = light.bloom * (weatherMode === 'storm' ? 1.6 : (weatherMode === 'rain' ? 1.4 : 1));
  bloomPass.threshold = Math.max(1.3, light.bloomT - (weatherMode === 'storm' ? 0.18 : (weatherMode === 'rain' ? 0.10 : 0)));
  bloomPass.radius = weatherMode === 'storm' ? 0.92 : (weatherMode === 'rain' ? 0.82 : 0.5);
  const gradePass = new ShaderPass(GradeShader);
  const actionCameraPass = new ShaderPass(ActionCameraShader);
  const lensWind = new THREE.Vector3(), lensOrientation = new THREE.Quaternion();
  actionCameraPass.uniforms.uInvVP.value = new THREE.Matrix4();
  actionCameraPass.uniforms.uPrevVP.value = new THREE.Matrix4();
  actionCameraPass.uniforms.uLensFlow.value = new THREE.Vector2(0,-1);
  actionCameraPass.enabled = false;
  const outPass = new OutputPass();
  // Validate the finished canvas after a render-target change. The HUD is DOM
  // and can remain visible even when a driver returns an empty effects buffer.
  const frameProbe=document.createElement('canvas');
  frameProbe.width=12; frameProbe.height=8;
  const probeContext=frameProbe.getContext('2d',{willReadFrequently:true});
  let remainingProbes=3, emptyFrames=0, directRendering=false;
  function visibleFrame() {
    if (!probeContext) return true;
    probeContext.drawImage(canvas,0,0,12,8);
    const data=probeContext.getImageData(0,0,12,8).data;
    for(let i=0;i<data.length;i+=4) if(Math.max(data[i],data[i+1],data[i+2])>4) return true;
    return false;
  }
  function checkTrackFrame(){
    if(remainingProbes<=0 || renderer.getContext().isContextLost()) return;
    if(visibleFrame()){emptyFrames=0;remainingProbes--;return;}
    if(++emptyFrames<2)return;
    renderer.setRenderTarget(null);
    renderer.render(scene,camP);
    if(visibleFrame()){
      directRendering=true;
      console.warn('[3d] Empty effects output. Recovered the track using direct scene rendering.');
    }
    remainingProbes=0;
  }
  function resetFrameCheck(){mirrorUpdatedAt=-Infinity; remainingProbes=3; emptyFrames=0; directRendering=false;}
  const flatCanvas = document.getElementById('gameCanvas');
  function onContextLost(e) {
    e.preventDefault();
    if (!canvas.hidden && flatCanvas) { canvas.hidden=true; flatCanvas.hidden=false; }
  }
  function onContextRestored() {
    rainSurface.invalidate();
    bakedTint=null;
    bakeEnv();
    resetFrameCheck();
    if (document.body.dataset.screen==='game' && flatCanvas) {
      flatCanvas.hidden=true;
      canvas.hidden=false;
      resize();
    }
  }
  canvas.addEventListener('webglcontextlost',onContextLost);
  canvas.addEventListener('webglcontextrestored',onContextRestored);
  const smaaPass = new SMAAPass();
  composer.addPass({
    enabled: true, needsSwap: false,
    setSize(w, h) { sceneFrame.setSize(w, h); },
    render(renderer, writeBuffer, readBuffer) {
      renderer.setRenderTarget(sceneFrame);
      renderer.clear();
      renderer.render(scene, camP);
      rainVolumePass.render(renderer, readBuffer, sceneFrame);
    },
  });
  // volumetric sun/moon shafts: same shadow frustum that follows the car,
  // marched before bloom so shafts bloom like real air. High tier only.
  const godTargets = makeGodraysTargets();
  const godPass = new ShaderPass(GodraysShader);
  godPass.enabled = false;
  composer.addPass(godPass);
  composer.addPass(bloomPass);
  composer.addPass(gradePass);
  composer.addPass(actionCameraPass);
  // SMAA BEFORE the OutputPass (tone map + sRGB): it detects edges in the
  // linear HDR buffer where sub-pixel geometry still has full contrast. After
  // the OutputPass it was hunting edges in already-compressed sRGB.
  composer.addPass(smaaPass);
  composer.addPass(outPass);
  composer.setPixelRatio(fitPixelRatioCap(Math.min(window.devicePixelRatio || 1, prCapFor(quality, currentMobile())), maxMPFor(quality, currentMobile())));
  composer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);

  // ---- graphics quality: Low/Med/High gates shadows, post, pixel ratio ----
  // Med/High were inoperable (full-res UnrealBloom + SMAA + 2x PR +
  // 4096 shadows + 10 forward lights). Perf budget now:
  //  Low:  direct render, no shadows, PR<=1, 2 stadium spots (phones fly).
  //  Med:  composer minus SMAA, no shadows, PR<=1.25, 4 spots.
  //  High: composer, 4x MSAA on the composer targets + SMAA desktop-only,
  //        2048 shadows, PR<=1.5, 6 spots.
  //        Grade radial-blur only on High.
  function setQuality(q) {
    resetFrameCheck();
    quality = (q === 'low' || q === 'med') ? q : 'high';
    applyRainQuality();
    const mobile = currentMobile();
    // absolute megapixel guard on top of the tier cap (see resize()).
    const pr = captureSize ? 1 : fitPixelRatioCap(Math.min(window.devicePixelRatio || 1, prCapFor(quality, mobile)), maxMPFor(quality, mobile));
    renderer.setPixelRatio(pr);
    if (captureSize) renderer.setSize(captureSize.w, captureSize.h, false);
    composer.setPixelRatio(pr);
    composer.setSize(captureSize?.w || canvas.clientWidth || window.innerWidth, captureSize?.h || canvas.clientHeight || window.innerHeight);
    // Shadows only on High: Med died on big meshes (shadow pass
    // doubles their draws) and on the 46MB race mesh. Med keeps bloom/
    // grade without the depth pass; Low is direct render.
    sun.castShadow = quality === 'high' && (!isNight || !!light.shadows);
    const sh = quality === 'high' && !mobile ? 4096 : quality === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== sh) {
      sun.shadow.mapSize.set(sh, sh);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    bloomPass.enabled = quality !== 'low';
    godPass.enabled = quality === 'high' && weatherMode !== 'storm';
    smaaPass.enabled = quality === 'high' && !mobile;
    gradePass.enabled = quality !== 'low';
    actionCameraPass.enabled = lensActive();
    // clouds cost one fullscreen FBM dome: Med/High only. Low keeps full
    // sun (the per-frame dimming reads cloudDome.visible, so no blind dim).
    try { cloudDome.visible = quality !== 'low' || weatherMode === 'rain' || weatherMode === 'storm'; } catch {}
    try { gradePass.uniforms.uBlur.value = 0; } catch {}
    applyFoliageDetail();
    try { applyStadiumDetail(); } catch {}
    try { applyNightLights(); } catch {}
  }

  // load the requested car before first frame (fallback box shows on
  // failure). Foliage is NOT preloaded here — plantFoliage fetches only the
  // models each track's mix actually picks, on demand. Preloading all 9
  // (~10MB) up front stalled every drive for trees the track may not use.
  try { await setCarModel(opts.car || 'cheby'); } catch {}

  return {
    get modelReady() { return !!model; },
    get carId() { return modelId; },
    setCarModel,
    setMods,
    debug: { mapState:()=>({owner:lightsGroup.children.length,stadium:stadiumGroup.children.length,rig:swRigOn,batches:localBatches.length}),scene, camera: camP, camP, carGroup, renderer, sky: () => ({ key: skyKey, hasMap: !!skyDomeMat.map, cache: [...skyTexCache.entries()].map(([k, v]) => k + '=' + (v && v.isTexture ? ('tex' + (v.image ? v.image.width : '?')) : 'promise')), fogDay: '#' + new THREE.Color(fogDayHex).getHexString(), skirtDay: '#' + new THREE.Color(skirtDayHex).getHexString() }), godrays: { get pass() { return godPass; }, godTargets, sun }, cloudCover: () => lastCoverSun, post: { get bloom() { return bloomPass; }, get grade() { return gradePass; }, get smaa() { return smaaPass; }, get out() { return outPass; } }, getModel: () => model, THREE,
      wheelRig: () => {
        // rig audit: per-wheel mesh, tri count, spin axle (steer space),
        // rolling radius, and whether the rear came from a split
        const wh = model && wheelRigs.get(model);
        if (!wh) return null;
        const info = (s) => {
          if (!s) return null;
          const sp = s.sp || (s.steer && s.steer.children[0]);
          const m = sp && sp.children.find(c => c.isMesh);
          const g = m && m.geometry;
          const p = g && g.attributes && g.attributes.position;
          let axle = null;
          try {
            const aq = s.axleQ || (s.axle && { x: s.axle.x, y: s.axle.y, z: s.axle.z });
            if (aq) {
              const q = new THREE.Quaternion(aq.x, aq.y, aq.z, aq.w !== undefined ? aq.w : 1);
              axle = new THREE.Vector3(1, 0, 0).applyQuaternion(q).toArray().map(v => +v.toFixed(3));
            } else if (s.st) {
              const axg = s.st.children[0];
              axle = new THREE.Vector3(1, 0, 0).applyQuaternion(axg.quaternion).toArray().map(v => +v.toFixed(3));
            }
          } catch {}
          return {
            mesh: m ? m.name : '?',
            tris: p ? Math.floor((g.index ? g.index.count : p.count) / 3) : -1,
            axle, r: +(s.r || 0).toFixed(2),
          };
        };
        const out = { fl: info(wh.fl), fr: info(wh.fr), rl: info(wh.rl), rr: info(wh.rr) };
        out.rearSplit = !!(wh.rl && wh.rr && wh.rl !== wh.rr);
        return out;
      },
      heightAt, sampleH, sampleGround, sampleMesh: (x, z) => meshGroundH(x, z),
      rideInfo: () => ({ meshes: rideMeshes.length, pending: ridePending.length, ready: rideReady }),
      runHeightAudit: (game, opts) => runHeightAudit(game, opts),
      showHeightAudit: (game, opts) => showHeightAudit(game, opts),
      startHeightLog: () => { heightLog.on = true; heightLog.n = 0; heightLog.sum = 0; heightLog.min = 1e9; heightLog.max = -1e9; heightLog.minAt = null; heightLog.maxAt = null; heightLog.samples = []; return true; },
      stopHeightLog: () => {
        heightLog.on = false;
        return {
          n: heightLog.n, mean: heightLog.n ? +(heightLog.sum / heightLog.n).toFixed(2) : null,
          min: heightLog.n ? +heightLog.min.toFixed(2) : null, minAt: heightLog.minAt,
          max: heightLog.n ? +heightLog.max.toFixed(2) : null, maxAt: heightLog.maxAt,
          samples: heightLog.samples.slice(),
        };
      },
      heightLog: () => ({
        on: heightLog.on, n: heightLog.n,
        mean: heightLog.n ? +(heightLog.sum / heightLog.n).toFixed(2) : null,
        min: heightLog.n ? +heightLog.min.toFixed(2) : null, minAt: heightLog.minAt,
        max: heightLog.n ? +heightLog.max.toFixed(2) : null, maxAt: heightLog.maxAt,
      }), gridAt(x, z, r) {
        // debug: raw field window (cells) around a world point
        const out = {};
        for (const [key, g] of [['road', hRoad], ['ground', hGround]]) {
          const vals = [];
          if (!g) { out[key] = null; continue; }
          const cx = Math.floor((x - g.x0) / g.cell), cz = Math.floor((z - g.z0) / g.cell);
          for (let j = cz - r; j <= cz + r; j++) {
            const row = [];
            for (let i = cx - r; i <= cx + r; i++) {
              if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) row.push('oob');
              else { const w = g.vals[j * g.nx + i]; row.push(Number.isNaN(w) ? 'NaN' : +w.toFixed(1)); }
            }
            vals.push(row);
          }
          out[key] = { ix: cx, iz: cz, vals };
        }
        return out;
      }, hStats: () => hRoad ? (() => {
        let mn = 1e9, mx = -1e9, nan = 0;
        for (let i = 0; i < hRoad.vals.length; i++) {
          const v = hRoad.vals[i];
          if (Number.isNaN(v)) nan++;
          else { if (v < mn) mn = v; if (v > mx) mx = v; }
        }
        return { nx: hRoad.nx, ny: hRoad.ny, min: +mn.toFixed(1), max: +mx.toFixed(1), nan };
      })() : null,
      meshInfo: () => trackGroup ? { pos: trackGroup.position.toArray().map(v=>+v.toFixed(1)),
        s: trackGroup.userData.s,
        tx: trackGroup.userData.tx !== undefined ? +trackGroup.userData.tx.toFixed(1) : null,
        tz: trackGroup.userData.tz !== undefined ? +trackGroup.userData.tz.toFixed(1) : null,
        scale: +trackGroup.scale.x.toFixed(3), rotX: +trackGroup.rotation.x.toFixed(3) } : null,
      trackAnims: () => trackMixers.map(m => +m.time.toFixed(2)),
      rayTop: (x, z, n) => {
        // diagnostic: top mesh hits above sim point (x,z), world ray down.
        const out = [];
        if (!trackGroup) return out;
        try {
          const rc = new THREE.Raycaster(
            new THREE.Vector3(x, 3000, z), new THREE.Vector3(0, -1, 0), 0, 6000);
          const hits = rc.intersectObjects(trackGroup.children, true)
            .filter(h => h.object && h.object.isMesh);
          for (const h of hits.slice(0, n || 3)) {
            const mt = h.object.material;
            out.push({ mesh: h.object.name || '?',
              mat: Array.isArray(mt) ? mt.map(m => m && m.name).join('+') : (mt && mt.name) || '?',
              y: +h.point.y.toFixed(1), vis: !!h.object.visible });
          }
        } catch (e) { out.push({ err: String(e && e.message || e) }); }
        return out;
      },
      findMesh: (pat) => {
        const out = [];
        if (trackGroup) {
          const re = new RegExp(pat, 'i'), v = new THREE.Vector3();
          trackGroup.traverse((o) => {
            if (o.isMesh && re.test(o.name || '')) {
              o.getWorldPosition(v);
              out.push({ name: o.name, pos: v.toArray().map(n => +n.toFixed(1)) });
            }
          });
        }
        return out.slice(0, 25);
      },
      findCarMesh: (pat) => {
        // inspect drive-model meshes by name/material pattern, in carGroup
        // space (nose +Z, y=0 at wheel bottoms). For fitting add-ons — e.g.
        // locating the rear lamp trim the GLB ships with.
        const out = [];
        if (!model) return out;
        const re = new RegExp(pat, 'i');
        const v = new THREE.Vector3(), bb = new THREE.Box3(), sz = new THREE.Vector3();
        carGroup.updateMatrixWorld(true);
        model.traverse((o) => {
          if (!o.isMesh) return;
          const mts = Array.isArray(o.material) ? o.material : [o.material];
          const mns = mts.map(m => (m && m.name) || '').join('+');
          if (!re.test((o.name || '') + ' ' + mns)) return;
          bb.setFromObject(o);
          // carGroup-space bounds: reproject all 8 world corners to local
          // so sizes stay correct under the car's yaw (a world bbox mixes
          // the x/z axes whenever the car isn't axis-aligned).
          const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
          const corner = new THREE.Vector3();
          for (let i = 0; i < 8; i++) {
            corner.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z);
            carGroup.worldToLocal(corner);
            for (let a = 0; a < 3; a++) {
              const c = corner.getComponent(a);
              if (c < mn[a]) mn[a] = c;
              if (c > mx[a]) mx[a] = c;
            }
          }
          out.push({ name: o.name, mat: mns,
            c: [0, 1, 2].map(a => +((mn[a] + mx[a]) / 2).toFixed(2)),
            s: [0, 1, 2].map(a => +(mx[a] - mn[a]).toFixed(2)) });
        });
        return out.slice(0, 40);
      } },
    setZoom(z) { if (Number.isFinite(z)) lastZoom = z; },
    setRide(v) { if (Number.isFinite(v)) RIDE = v; return RIDE; },
    lookState: () => ({ yaw: +freeLook.yaw.toFixed(3), pitch: +freeLook.pitch.toFixed(3), drag: !!freeLook.drag }),
    swLampStats: () => {      // debug: prove the SW rig lights the owner's lenses, adds zero poles
      let halos = 0, spots = 0, masts = 0, bulbs = 0;
      try {
        stadiumGroup.traverse((o) => {
          if (o.isSprite) halos++;
          else if (o.isSpotLight) spots++;
          else if (o.isMesh && o.geometry === rebuildStadium.mastGeo) masts++;
          else if (o.userData && o.userData.lampBulb) bulbs++;
        });
      } catch {}
      return { poles: swPoles.length, lenses: swPoles.reduce((n, p) => n + p.lenses.length, 0), halos, spots, masts, bulbs };
    },
    lampGlowURL: () => {
      // debug: the actual shipped starburst texture as a data URL (art check)
      try { const c = rebuildStadium.glowTex && rebuildStadium.glowTex.image; return c ? c.toDataURL() : null; } catch { return null; }
    },
    swAim: () => {
      // debug: full night-rig state — camera, per-lens NDC, sprite/spot flags
      try {
        const out = { cam: null, fwd: null, isNight, sprites: 0, spritesVis: 0, spotsOn: 0, mats: 0, minEI: 1e9, maxEI: -1e9, lenses: [], tg: null, lg: null, head0: null };
        out.cam = camP.position.toArray().map((n) => +n.toFixed(1));
        const d = new THREE.Vector3();
        camP.getWorldDirection(d);
        out.fwd = d.toArray().map((n) => +n.toFixed(2));
        try {
          out.tg = { p: trackGroup.position.toArray().map((n) => +n.toFixed(1)), s: trackGroup.scale.toArray().map((n) => +n.toFixed(2)) };
          out.lg = { p: lightsGroup.position.toArray().map((n) => +n.toFixed(1)), s: lightsGroup.scale.toArray().map((n) => +n.toFixed(2)) };
        } catch {}
        try {
          const hw = new THREE.Vector3();
          if (swPoles.length) { hw.set(swPoles[0].x, swPoles[0].y, swPoles[0].z); out.head0 = hw.toArray().map((n) => +n.toFixed(1)); }
        } catch {}
        const v = new THREE.Vector3();
        for (const p of swPoles) {
          for (const L of p.lenses) {
            v.set(L.x, L.y, L.z).project(camP);
            out.lenses.push({ xyz: [L.x, L.y, L.z].map((n) => +n.toFixed(1)), ndc: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)] });
          }
        }
        stadiumGroup.traverse((o) => {
          if (o.isSprite) { out.sprites++; if (o.visible) out.spritesVis++; }
          if (o.isSpotLight && o.visible) out.spotsOn++;
        });
        for (const m of stadiumMats) {
          out.mats++;
          if (m && Number.isFinite(m.emissiveIntensity)) {
            if (m.emissiveIntensity < out.minEI) out.minEI = m.emissiveIntensity;
            if (m.emissiveIntensity > out.maxEI) out.maxEI = m.emissiveIntensity;
          }
        }
        return out;
      } catch (e) { return { err: String(e) }; }
    },
    swHaloTest: (restore) => {
      // debug: park one halo right in front of the camera — if it doesn't
      // show, the sprite pipeline itself is broken, not the positions
      try {
        let sp = null;
        stadiumGroup.traverse((o) => { if (!sp && o.isSprite) sp = o; });
        if (!sp) return { err: 'no sprite' };
        if (restore) {
          if (sp.userData._sv) { sp.position.fromArray(sp.userData._sv.p); sp.scale.setScalar(sp.userData._sv.s); }
          return { restored: true };
        }
        const d = new THREE.Vector3();
        camP.getWorldDirection(d);
        sp.userData._sv = { p: sp.position.toArray(), s: sp.scale.x };
        sp.position.copy(camP.position).addScaledVector(d, 80);
        sp.position.y += 5;
        sp.scale.setScalar(60);
        return { moved: sp.position.toArray().map((n) => +n.toFixed(1)) };
      } catch (e) { return { err: String(e) }; }
    },
    setTrack,
    hasLoadedTrack: t => !!(trackGroup?.visible && activeMeshTrackId===t.id && trackMeshUrl===t.mesh?.url),
    refreshTrackArt: canvas => { groundTex.image=canvas;groundTex.needsUpdate=true; },
    preloadTrack,
    setSidewaysBoards,
    setSky: (id) => applySky(id), // debug/verify: swap panorama without reloading the track
    trackReady: () => meshPromise,
    getFencePoints: () => fencePoints,
    getFenceSrc: () => fenceSrc,
    matInfo: (pat) => {
      // debug: material props for meshes matching pattern (name+material)
      const out = [];
      if (!trackGroup) return out;
      try {
        const re = new RegExp(pat, 'i'), v = new THREE.Vector3();
        trackGroup.traverse((o) => {
          if (!o.isMesh || out.length >= 25) return;
          const mts = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
          const mns = mts.map((m) => (m && m.name) || '').join('+');
          if (!re.test((o.name || '') + ' ' + mns)) return;
          o.getWorldPosition(v);
          const mi = mts[0] || {};
          out.push({
            name: o.name, mat: mns, pos: v.toArray().map((n) => +n.toFixed(1)),
            color: mi.color ? mi.color.getHexString() : '?',
            emissive: mi.emissive ? mi.emissive.getHexString() : '?',
            ei: mi.emissiveIntensity, side: mi.side, map: !!mi.map,
            rough: mi.roughness, metal: mi.metalness,
          });
        });
      } catch (e) { out.push({ err: String(e) }); }
      return out;
    },
    meshBox: (pat) => {
      // debug: world bboxes for meshes matching pattern
      const out = [];
      if (!trackGroup) return out;
      try {
        const re = new RegExp(pat, 'i');
        const bb = new THREE.Box3();
        trackGroup.updateMatrixWorld(true);
        trackGroup.traverse((o) => {
          if (!o.isMesh || out.length >= 60) return;
          const mts = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
          const mns = mts.map((m) => (m && m.name) || '').join('+');
          if (!re.test((o.name || '') + ' ' + mns)) return;
          bb.setFromObject(o);
          if (!isFinite(bb.min.x + bb.max.x)) return;
          out.push({
            name: o.name, mat: mns.slice(0, 60),
            min: bb.min.toArray().map((n) => +n.toFixed(0)),
            max: bb.max.toArray().map((n) => +n.toFixed(0)),
          });
        });
      } catch (e) { out.push({ err: String(e) }); }
      return out;
    },
    setViewMode,
    setCustomCam, pinCustomCam, flyCam, flyMove, flyState, setFlyFov,
    selectTrailerSlot, deleteTrailerPin, setTrailerLens, setTrailerFlySpeed, setTrailerCaptureSize,
    getTrailerPins: trailerPins,
    getTrailerSceneState: () => ({weather:weatherMode,timeOfDay:timeOfDayPreset,quality,lightningPower,mixers:trackMixers.map(m=>m.time)}),
    restoreTrailerSceneState(state) {
      if(!state)return;
      if(timeOfDayPreset!==state.timeOfDay)setTimeOfDay(state.timeOfDay);
      if(weatherMode!==state.weather)setWeather(state.weather);
      lightningPower=state.lightningPower;
      trackMixers.forEach((m,i)=>{if(Number.isFinite(state.mixers?.[i]))m.setTime(state.mixers?.[i]);});
    },
    setTrailerFrameSink(fn) { trailerFrameSink=fn; },
    resetTrailerPass() {
      lastT=0; resetCameraHistory(); lastSparkContact=null; warmTrailerGrass=true;
      for(const sp of sparkPool) sp.visible=false;
      smokeCursor=0; sparkCursor=0;
    },
    trailerRenderState: () => ({lens: lensActive(), post: !directRendering, quality, width: canvas.width, height: canvas.height}),
    setQuality,
    setNight, setTimeOfDay, setWeather,
    getWeather: () => ({ mode: weatherMode, wetness: weatherProfile(weatherMode).wetness }),
    setLight, setLights, getLights, resetLights,
    get night() { return isNight; },
    get timeOfDay() { return timeOfDayPreset; },
    get viewMode() { return viewMode; },
    carLights() { const l = carLightMats.get(modelId); return { brake: l ? l.brake.length : -1, head: l ? l.head.length : -1 }; },
    lampMeshes() {
      const l = carLightMats.get(modelId);
      const set = new Set((l ? l.brake : []).concat(l ? l.head : []));
      let n = 0; const names = [];
      const boxes = [];
      try {
        model.updateMatrixWorld(true);
        const bb = new THREE.Box3();
        model.traverse((o) => {
          if (!o.isMesh) return;
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) if (set.has(m)) { n++; if (names.length < 20) names.push(o.name || (o.geometry && o.geometry.type === 'BoxGeometry' ? '(box)' : '(lens)')); break; }
        });
        // world boxes of just the box-built tail lamps + the whole model
        model.traverse((o) => {
          if (!o.isMesh || !o.userData.isTailLamp || !o.geometry || o.geometry.type !== 'BoxGeometry') return;
          bb.setFromObject(o);
          if (!bb.isEmpty()) boxes.push({ min: bb.min.toArray().map((v) => +v.toFixed(2)), max: bb.max.toArray().map((v) => +v.toFixed(2)) });
        });
        bb.setFromObject(model);
        const lb = new THREE.Box3(); const tv = new THREE.Vector3();
        try {
          model.updateMatrixWorld(true);
          model.traverse((o) => {
            if (!o.isMesh || (o.userData && o.userData.isTailLamp)) return;
            const g = o.geometry; if (!g || !g.attributes.position) return;
            if (!g.boundingBox) g.computeBoundingBox();
            const b2 = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
            // back out model(carGroup-side) transform: we want drive frame;
            // model.matrixWorld maps drive->world, so un-apply it.
            b2.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert());
            if (!b2.isEmpty()) lb.union(b2);
          });
        } catch {}
        return { lampMeshes: n, names, boxes, body: { min: bb.min.toArray().map((v) => +v.toFixed(2)), max: bb.max.toArray().map((v) => +v.toFixed(2)) },
          localBody: lb.isEmpty() ? null : { min: lb.min.toArray().map((v) => +v.toFixed(2)), max: lb.max.toArray().map((v) => +v.toFixed(2)) },
          frame: { scale: model.scale.toArray().map((v) => +v.toFixed(4)), pos: model.position.toArray().map((v) => +v.toFixed(2)), rotY: +model.rotation.y.toFixed(3) },
          kids: (() => { const k = []; model.children.forEach((c) => { k.push({ name: c.name || c.type, pos: c.position.toArray().map((v) => +v.toFixed(2)), scl: c.scale.toArray().map((v) => +v.toFixed(3)) }); }); return k; })() };
      } catch {}
      return { lampMeshes: n, names };
    },
    lampInfo() { const l = carLightMats.get(modelId); return { brake: l ? l.brake.length : -1, head: l ? l.head.length : -1 }; },
    rearMats() {
      // debug: list rear-half meshes with material evidence (find lamp lenses).
      const out = [];
      try {
        model.updateMatrixWorld(true);
        const bb = new THREE.Box3(), bc = new THREE.Vector3();
        model.traverse((o) => {
          if (!o.isMesh) return;
          if (o.userData && o.userData.isTailLamp) return;
          bb.setFromObject(o);
          if (bb.isEmpty()) return;
          bb.getCenter(bc);
          // drive frame: undo model matrix
          const local = bc.clone();
          try { local.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert()); } catch {}
          // NOTE: `local` here is RAW pre-normalize coords (the un-apply
          // strips drive scale too): raw rear sits around localBody min z,
          // so gate at z<0 (rear portion) instead of drive-frame values.
          if (local.z > 0 && out.length > 0) return; // rear only (first hit always kept)
          if (local.z > 0 && out.length > 4) return;
          const mt = o.material;
          const ms = Array.isArray(mt) ? mt : (mt ? [mt] : []);
          const sz = new THREE.Vector3(); bb.getSize(sz);
          for (const m of ms) {
            if (!m) continue;
            out.push({
              mesh: o.name || '?', mat: m.name || '?',
              c: m.color ? [m.color.r, m.color.g, m.color.b].map((v) => +v.toFixed(2)) : null,
              e: m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b].map((v) => +v.toFixed(2)) : null,
              ei: (m.emissiveIntensity !== undefined) ? +m.emissiveIntensity.toFixed(2) : null,
              t: !!m.transparent, mt: m.metalness !== undefined ? +m.metalness.toFixed(2) : null,
              z: +local.z.toFixed(1), w: +sz.x.toFixed(1),
            });
          }
          if (out.length > 60) return;
        });
      } catch {}
      return out.slice(0, 60);
    },
    allMats() {
      // debug: EVERY mesh material on the car (5-part cars are tiny).
      const out = [];
      try {
        model.updateMatrixWorld(true);
        const bb = new THREE.Box3(), bc = new THREE.Vector3();
        model.traverse((o) => {
          if (!o.isMesh) return;
          bb.setFromObject(o);
          bb.getCenter(bc);
          const local = bc.clone();
          try { local.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert()); } catch {}
          const mt = o.material;
          const ms = Array.isArray(mt) ? mt : (mt ? [mt] : []);
          const sz = new THREE.Vector3(); if (!bb.isEmpty()) bb.getSize(sz);
          for (const m of ms) {
            let rsz = null;
            try {
              const gb = o.geometry && o.geometry.boundingBox;
              if (gb) {
                const rb = gb.clone().applyMatrix4(o.matrix);
                const rs = new THREE.Vector3(); rb.getSize(rs);
                rsz = [+rs.x.toFixed(2), +rs.y.toFixed(2), +rs.z.toFixed(2)];
              }
            } catch {}
            out.push({
              mesh: (o.name || '?').slice(0, 44), mat: (m && m.name ? m.name : '?').slice(0, 44),
              c: m && m.color ? [m.color.r, m.color.g, m.color.b].map((v) => +v.toFixed(2)) : null,
              e: m && m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b].map((v) => +v.toFixed(2)) : null,
              map: !!(m && (m.map || m.emissiveMap)),
              at: [+local.x.toFixed(1), +local.y.toFixed(1), +local.z.toFixed(1)],
              sz: [+sz.x.toFixed(1), +sz.y.toFixed(1), +sz.z.toFixed(1)],
              rsz,
            });
          }
          if (out.length > 80) return;
        });
      } catch {}
      return out;
    },
    showLamps(v) {
      // debug: hide/show extracted tail-lamp meshes (placement check).
      let n = 0;
      try {
        model.traverse((o) => {
          if (o.isMesh && o.userData && o.userData.isTailLamp) {
            o.visible = !!v; n++;
          }
        });
      } catch {}
      return { toggled: n, visible: !!v };
    },
    resize,
    suspend(){if(suspended)return;suspended=true;if(!renderer.getContext().isContextLost()){composer.setSize(1,1);renderer.setSize(1,1,false);releaseMenuGPU(scene);}},
    resume(){if(!suspended)return;suspended=false;renderer.shadowMap.needsUpdate=true;resize();},
    dispose() {
      roadsideGrass?.dispose();roadsideGrass=null;
      window.removeEventListener('resize', resize);
      try {
        canvas.removeEventListener('pointerdown', onLookDown);
        canvas.removeEventListener('pointermove', onLookMove);
        canvas.removeEventListener('pointerup', onLookEnd);
        canvas.removeEventListener('pointercancel', onLookEnd);
      } catch {}
      try { rainVolumePass && rainVolumePass.dispose(); composer && composer.dispose(); } catch {}
      for (const {mesh} of rainDecks) { mesh.geometry.dispose(); mesh.material.dispose(); }
      releaseRaceLampFaces(); rainSurface.dispose(); dustTex.dispose();
      sceneFrame.dispose(); godTargets.depth.dispose(); godTargets.light.dispose();
      roadMirror.geometry.dispose(); roadMirror.dispose();
      canvas.removeEventListener('webglcontextlost',onContextLost);
      canvas.removeEventListener('webglcontextrestored',onContextRestored);
      environmentTarget?.dispose(); pmrem.dispose();
      renderer.dispose();
    },

    // Draw one frame from authoritative sim state. Returns true (handled).
    draw(game, replay = null) {
      if (suspended || renderer.getContext().isContextLost()) return false;
      try { updateSidewaysRig(frameDt, game); } catch {}
      const car = game.car;
      const now = replay?.now ?? performance.now();
      frameDt = replay?.dt ?? (lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60);
      lastT = now;
      lastZoom = game.params.zoom || 0.55;
      this.setZoom(lastZoom);
      // The car, wheels and camera all read the SAME interpolated physics
      // snapshot. A slow frame cannot stretch the last step or extrapolate
      // the suspension farther than the contacts actually moved.
      const rc = replay?.pose || sampleRenderPose(game.prevPose,game.renderPose||captureRenderPose(car),game.acc,CAM_S);
      const px=rc.xPos,py=rc.yPos,pa=rc.angle,pd=rc.driftAngle;

      // Ride height: EXACT mesh first (BVH), field fallback. The blended
      // heightfield smears curbs/decals over ~30wu of blur, so the car
      // floats on paint in some spots — raycast triangles never lie.
      // Temporally smoothed (snap on teleports/track changes) BEFORE the
      // cameras so chase/hood ride on the same stable height as the car.
      // Driving logger (height audit): records field-vs-mesh error on the
      // actual racing line — see debug.startHeightLog/stopHeightLog.
      const _fH = (x, z) => {
        try {
          const m = meshGroundH(x, z);
          if (Number.isFinite(m)) return m;
        } catch {}
        return sampleH(x, z, game);
      };
      const hT = _fH(rc.xPos, rc.yPos);
      try {
        if (heightLog.on && Number.isFinite(hT)) {
          const fH = sampleH(rc.xPos, rc.yPos, game);
          if (Number.isFinite(fH) && Number.isFinite(hT)) {
            heightLog.n++;
            const e = fH - hT;
            heightLog.sum += e;
            if (e < heightLog.min) { heightLog.min = e; heightLog.minAt = [rc.xPos, rc.yPos]; }
            if (e > heightLog.max) { heightLog.max = e; heightLog.maxAt = [rc.xPos, rc.yPos]; }
            if (heightLog.samples.length < 12000) {
              heightLog.samples.push({ x: +rc.xPos.toFixed(1), y: +rc.yPos.toFixed(1), e: +e.toFixed(2) });
            }
          }
        }
      } catch {}
      // Rapier and the model face opposite local Z directions. YXZ applies
      // pitch and bank in the heading frame, including the full road angle.
      const pose=rc.pose, phi=(pa+pd)*Math.PI/180;
      let pitch=pose?.pitch??rc.bodyPitch, roll=pose?.roll??rc.bodyRoll;
      if(!pose) {
        const d=CAM_S*.8,c=Math.cos(phi)*d,s=Math.sin(phi)*d;
        const rise=(a,b)=>Math.atan2(_fH(px+a,py+b)-_fH(px-a,py-b),2*d);
        pitch+=rise(s,-c)||0; roll+=rise(c,s)||0;
      }
      sm.h=pose?pose.height:hT;
      sm.hInit=true;
      carGroup.position.set(px,sm.h+RIDE,py);
      carGroup.rotation.set(-pitch,Math.PI-phi,-roll,'YXZ');
      if(replay) applyTrailerCamera(replay.camera);
      else {
        if(trailerFrameSink && (cameraControl.mode!=='chase'||viewMode!=='chase')) setViewMode('chase');
        frameRig(rc, game);
      }
      if(localBatches.length)cullLocal(camP.position);
      // Wheels: fronts steer with the sim's real wheel angle (+ = right, which
      // is -Y with the nose on +Z); all wheels roll about their own cambered
      // axle with ground speed. Rears light up with the traction circle
      // (wheelspin) and LOCK under the handbrake so a flick reads on the car.
      // Each wheel ALSO slides vertically on its strut so the tire stays
      // planted while the body stays level (independent travel, not tilt).
      try {
        const wh = model && wheelRigs.get(model);
        if (wh) {
          const dtw = Math.min(frameDt, 0.1);
          const vF = rc.speed * 60 * (metricTrack ? CAM_S / 8 : 1); // wu/s along the nose
          const ws = car.isHandbraking ? 0 : (car.wheelSpin || 0);
          let wR = (vF / wh.rl.r) * (1 + 1.5 * ws) + 24 * ws * (car._thr || 0);
          if (car.isHandbraking && Math.abs(vF) > 8) wR = 0;
          const TAU = Math.PI * 2;
          wh.spinF = (wh.spinF + (vF / wh.fl.r) * dtw) % TAU;
          wh.spinR = (wh.spinR + wR * dtw) % TAU;
          if(replay?.wheels){wh.spinF=replay.wheels[0];wh.spinR=replay.wheels[1];}
          // Angle-kit Ackermann: lead (inner) wheel flops to full lock,
          // trailing wheel runs ~14% less — like cut knuckles + extended
          // arms in the photos. Single shared angle used to point both
          // wheels identically, which reads as stock steering even at lock.
          const steerDeg = rc.steer;
          const stBase = -steerDeg * Math.PI / 180;
          let stL = stBase, stR = stBase;
          if (steerDeg > 1) { stR = stBase; stL = stBase * 0.86; }
          else if (steerDeg < -1) { stL = stBase; stR = stBase * 0.86; }
          wh.fl.st.rotation.y = stL; wh.fr.st.rotation.y = stR;
          wh.fl.sp.rotation.x = wh.spinF * modelFlip; wh.fr.sp.rotation.x = wh.spinF * modelFlip;
          wh.rl.sp.rotation.x = wh.spinR * modelFlip; wh.rr.sp.rotation.x = wh.spinR * modelFlip;
          // Spring travel is already relative to the tilted hardpoint.
          // Adding a second terrain delta here would lift the uphill tires twice.
          const kDrive=model.scale.x||1;
          for(const [i,key] of ['fl','fr','rl','rr'].entries()){
            const w=wh[key];
            if(!w?.base||!w.st)continue;
            let travel=pose?(pose.travel?.[i]||0)*pose.scale:0;
            if(!pose){
              const v=w.base.clone().multiplyScalar(kDrive).add(model.position);
              v.y=0; v.applyQuaternion(carGroup.quaternion);
              travel=_fH(px+v.x,py+v.z)-sm.h-v.y;
            }
            w.sus=Math.max(-.13*CAM_S,Math.min(.13*CAM_S,travel-RIDE));
            w.st.position.y=w.base.y+w.sus/kDrive;
          }
        }
      } catch {}
      if(!replay && trailerFrameSink) {
        const wh=model && wheelRigs.get(model);
        try { trailerFrameSink(now,rc,game,trailerCameraPose(),wh?[wh.spinF,wh.spinR]:null,{lightningPower,mixers:trackMixers.map(m=>m.time)}); }
        catch(error){ console.error('[Trailer capture]',error); }
      }
      // Blob hugs the ground (epsilon over the surface to avoid z-fight),
      // well below the seated tire bottoms — it is a contact darkening, not
      // a lifted shadow disc.
      blob.position.set(rc.xPos, hT + 0.12, rc.yPos);
      updateSunShadow(replay,hT);
      // Stream vegetation around the active lens (including free-fly and pins),
      // not around the vehicle when the camera is elsewhere.
      if(roadsideGrass){
        camP.getWorldPosition(cameraWorldPos);
        if(replay&&warmTrailerGrass)roadsideGrass.prepare(cameraWorldPos.x,cameraWorldPos.z,now*.001,quality,cameraWorldPos.y);
        else roadsideGrass.update(cameraWorldPos.x,cameraWorldPos.z,now*.001,quality,cameraWorldPos.y);
      }
      warmTrailerGrass=false;
      sun.target.updateMatrixWorld();
      // sky rides the eye: the dome is smaller than the mesh-track far
      // plane (see sky comment above), so it must stay camera-centered or
      // its far side clips on mesh tracks. The rig sun is the fixed SUN_DIR
      // (light pos minus target = the same constant offset); each panorama
      // is pre-rotated onto it (see SUN_ALIGN), so the photo sun, the
      // flare and the god rays all agree every frame.
    try {
      camP.getWorldPosition(cameraWorldPos);
      skyDome.position.copy(cameraWorldPos);
    } catch {}
    // clouds ride the eye with the dome; the cover phase over the sun dir
    // is what dims the rig and swells the rays below (same math as the dome)
    try {
      cloudDome.position.copy(cameraWorldPos);
      cloudUni.uTime.value = now / 1000;
      cloudUni.uFlash.value = lightningPower;
      cloudUni.uStorm.value += (weatherStormTarget - cloudUni.uStorm.value) * Math.min(1, frameDt * 0.7);
      weatherFogBase.setHex(isNight ? NIGHT.fog : timeFogColor(fogDayHex));
      weatherFogTarget.copy(weatherFogBase).lerp(weatherFogStorm, cloudUni.uStorm.value * (isNight ? 0.38 : 0.72));
      scene.fog.color.lerp(weatherFogTarget, Math.min(1, frameDt * 0.8));
      const stormCover = weatherMode === 'storm' ? 0.14 : (weatherMode === 'rain' ? 0.25 : (weatherMode === 'damp' ? 0.38 : (CLOUD_COVER[skyKey] || 0.44)));
      cloudUni.uCover.value += (stormCover - cloudUni.uCover.value) * Math.min(1, frameDt * 0.55);
      const nt = isNight ? 1 : 0;
      cloudUni.uNight.value += (nt - cloudUni.uNight.value) * Math.min(1, frameDt * 2);
      lastCoverSun = cloudCoverAtSun(cloudUni.uTime.value);
    } catch {}
    // sun/moon + glare ride the eye at fixed SUN_DIR (translation-stable
    // like the light + flare: only camera rotation sweeps them, as at infinity)
    try {
      sunSpr.position.copy(cameraWorldPos).addScaledVector(SUN_DIR, 3000);
      moonSpr.position.copy(cameraWorldPos).addScaledVector(SUN_DIR, 3000);
      flareSrc.elHalo.position.copy(cameraWorldPos).addScaledVector(SUN_DIR, 3000);
      flareSrc.elCore.position.copy(cameraWorldPos).addScaledVector(SUN_DIR, 3000);
      flareSrc.elStreak.position.copy(cameraWorldPos).addScaledVector(SUN_DIR, 3000);
    } catch {}
      // brake lights flare under braking, headlights stay constant
      // (presentation read of sim input — never written)
      try {
        // bmv lens extraction needs decoded textures: retry for the first
        // seconds of the drive when the name pass found no brake evidence.
        // (Before the retry lands, the positional pass's red clones cover
        // the rear — never authored boxes.)
        if (modelId && modelId.indexOf('bmv') === 0 && bmvRetry < 600) {
          const lm0 = carLightMats.get(modelId);
          if (lm0 && !lm0.brake.length && model) {
            bmvRetry++;
            if (bmvRetry % 30 === 0) {
              const nb = [];
              try { if (extractBmvLenses(model, nb) && nb.length) { for (const m of nb) lm0.brake.push(m); } } catch {}
            }
          } else bmvRetry = 999;
        }
        const lm = carLightMats.get(modelId);
        if (lm && (lm.brake.length || lm.head.length)) {
          const braking = !!(game.input && (game.input.down || game.input.eBrake));
          // brake red must stay RED, not blow out to white: 4 blooms hard
          // without clipping the hue (8+ went white through ACES+bloom).
          // Idle stays DIM (below the bloom threshold) so the car doesn't
          // sit in a red glow with no pedal input.
          for (const mm of lm.brake) mm.emissiveIntensity = (braking ? light.brake : light.brakeIdle) * (mm.userData.brakeMul || 1);
          for (const mm of lm.head) mm.emissiveIntensity = isNight ? 4.5 : 2.2;
        }
      } catch {}

      // clip active state (same id the 2D HUD/scoring uses)
      const hot = game.score.activeClipId;
      for (const m of zoneMeshes) m.material = (m.userData.zoneId === hot) ? zoneHotMat : zoneIdleMat;

      // tire marks: twin ribbon quads linking consecutive same-wheel points
      // (game.tire alternates left/right rear per frame). Oriented along
      // travel, faded by age — proper slide lines instead of dotted squares.
      const arr = game.tire;
      const fxScale = metricTrack ? CAM_S / 8 : 1;
      const markLift = metricTrack ? 0.012 * CAM_S : 0.8;
      let n = Math.min(arr.length, MARK_MAX);
      if (n % 2) n--;
      const start = arr.length - n;
      let q = 0;
      const P = n / 2;
      for (let wI = 0; wI < 2; wI++) {
        for (let k = 0; k < P - 1 && q < MARK_MAX; k++) {
          const p0 = arr[start + k * 2 + wI], p1 = arr[start + (k + 1) * 2 + wI];
          const o = q * 12, c4 = q * 16;
          const dx = p1.x - p0.x, dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy);
          // age fade (older = smaller k) folded with the pool's own decay
          const a = Math.max(0, Math.min(0.7, (p0.o + p1.o) / 2) * (0.25 + 0.75 * (k / Math.max(1, P - 1))));
          if (len < 0.5 * fxScale || len > 40 * fxScale || a <= 0.01 || !!p0.dust!==!!p1.dust) {
            for (let z = 0; z < 12; z++) markPos[o + z] = 0;
            for (let z = 0; z < 4; z++) markCol[c4 + z * 4 + 3] = 0;
          } else {
            const halfWidth = 1.8 * fxScale;
            const nx = (-dy / len) * halfWidth, ny = (dx / len) * halfWidth;
            const ax = p0.x - nx, ay = p0.y - ny, bx = p0.x + nx, by = p0.y + ny;
            const cx = p1.x - nx, cy = p1.y - ny, dx2 = p1.x + nx, dy2 = p1.y + ny;
            markPos[o] = ax; markPos[o + 1] = _fH(ax, ay) + markLift; markPos[o + 2] = ay;
            markPos[o + 3] = bx; markPos[o + 4] = _fH(bx, by) + markLift; markPos[o + 5] = by;
            markPos[o + 6] = cx; markPos[o + 7] = _fH(cx, cy) + markLift; markPos[o + 8] = cy;
            markPos[o + 9] = dx2; markPos[o + 10] = _fH(dx2, dy2) + markLift; markPos[o + 11] = dy2;
            for (let z = 0; z < 4; z++) {
              markCol[c4 + z * 4] = p0.dust?.045:0;
              markCol[c4 + z * 4 + 1] = p0.dust?.025:0;
              markCol[c4 + z * 4 + 2] = p0.dust?.013:0;
              markCol[c4 + z * 4 + 3] = p0.dust?a*.46:a;
            }
          }
          q++;
        }
      }
      // mirror the 2D view's fade (2D decay never runs while the 3D view owns
      // the frame): marks dissolve over ~4s instead of living forever.
      for (let i = start; i < arr.length; i++) arr[i].o -= 0.003;
      markGeo.attributes.position.needsUpdate = true;
      markGeo.attributes.color.needsUpdate = true;
      markGeo.setDrawRange(0, q * 6);

      // smoke sprites (recycle pool). NOTE: the 2D view ages smoke inside
      // its own draw path, which never runs while 3D owns the frame — so
      // the 3D view must decay game.smoke itself, or parked smoke hangs
      // frozen forever.
      for (const sp of smokePool) sp.visible = false;
      const clouds = game.smoke.slice(-SMOKE_MAX);
      for (const p of clouds) {
        if (p.o <= 0.02) continue; // dead: decayed below, skipped for display
        const sp = smokePool[smokeCursor++ % SMOKE_MAX];
        sp.visible = true;
        const grow = p.dust ? 1+(p.age||0)*1.45 : 1 + (1 - p.o / 0.5) * 1.6;
        const sz = Math.max(2 * fxScale, p.s * grow);
        // Billboard sprites face the camera, so their lower half used to
        // slice through the ground at shallow chase-camera angles. Lift the
        // center above the sampled road/terrain hit. The sprite's depth test
        // then lets the real surface occlude its underside instead of cutting
        // a flat camera-facing slice through the ground.
        const rise=p.dust?Math.max(1.5*fxScale,sz*.28)+(p.age||0)*2.4*fxScale:Math.max(5*fxScale,sz*.82);
        sp.position.set(p.x, sampleH(p.x,p.y,game)+rise,p.y);
        sp.scale.set(sz*(p.dust?1.4:1),sz*(p.dust?.76:1),1);
        sp.material.opacity=Math.min(.5,p.o);
        sp.material.map=p.dust?dustTex:smokeTex;
        // Store the source material on the emitted particle so dust does not
        // suddenly turn white when the car returns to pavement.
        const dusty=p.dust??(game.score?!!game.score.offRoad:!!(game.lastSnap&&game.lastSnap.offRoad));
        sp.material.color.setHex(dusty ? 0xbba17e : 0xd7d7d7);
      }
      // age + prune the sim pool (mirrors the 2D view's 0.02/frame fade, but
      // frame-rate independent): without this, smoke never dies in 3D.
      for (const p of game.smoke) {
        if(p.dust){p.age=(p.age||0)+frameDt;p.o-=frameDt*(p.decay||.33);p.x+=(p.vx||0)*frameDt;p.y+=(p.vz||0)*frameDt;}
        else p.o -= frameDt * 1.2;
      }
      game.smoke = game.smoke.length > 280 ? game.smoke.slice(-280).filter(s => s.o > 0.02) : game.smoke.filter(s => s.o > 0.02);
      // Wall-contact sparks fly away from the scrape, hit the same sampled
      // track surface as the tires, bounce with energy loss, then cool out.
      try {
        const contact = game.sparkContact;
        if (contact && contact !== lastSparkContact) {
          lastSparkContact = contact;
          const surface = meshGroundH(contact.x, contact.z);
          const floor = Number.isFinite(surface) ? surface : sm.h;
          for (let s = 0; s < Math.min(28, 12 + Math.ceil(contact.speed * 3)); s++) {
            const sp2 = sparkPool[sparkCursor++ % SPARK_MAX];
            const ud = sp2.userData;
            sp2.visible = true;
            ud.life = 0.62 + Math.random() * 0.5;
            ud.bounces = 0;
            ud.floor = floor;
            sp2.position.set(contact.x, floor + CAM_S * 0.54, contact.z);
            const kick = 7 + Math.random() * 18;
            const tangent = (Math.random() - 0.5) * 72;
            ud.velocity.set(contact.nx * kick - contact.nz * tangent,
              15 + Math.random() * 33, contact.nz * kick + contact.nx * tangent);
          }
        }
        camP.getWorldQuaternion(sparkViewRotation).invert();
        for (const sp2 of sparkPool) {
          if (!sp2.visible) continue;
          const ud = sp2.userData, vel = ud.velocity;
          ud.life -= frameDt * 1.25;
          vel.y -= 185 * frameDt;
          vel.x += windLevel.value * 8 * frameDt;
          vel.z += windLevel.value * 5 * frameDt;
          sp2.position.addScaledVector(vel, frameDt);
          const ground = ud.floor;
          if (Number.isFinite(ground) && sp2.position.y <= ground + 1.2 && vel.y < 0) {
            sp2.position.y = ground + 1.2;
            vel.y = -vel.y * 0.38;
            vel.x *= 0.62; vel.z *= 0.62;
            ud.bounces++;
            if (ud.bounces >= 3 || Math.abs(vel.y) < 15) ud.life = Math.min(ud.life, 0.12);
          }
          sparkViewVelocity.copy(vel).applyQuaternion(sparkViewRotation);
          const speed = Math.hypot(sparkViewVelocity.x, sparkViewVelocity.y);
          sp2.material.rotation = Math.atan2(sparkViewVelocity.y, sparkViewVelocity.x);
          const lifeFade = Math.max(0, Math.min(1, ud.life * 1.7));
          sp2.scale.set(0.85 + speed * 0.047, 0.45 + lifeFade * 0.75, 1);
          if (ud.life <= 0) { sp2.visible = false; continue; }
          sp2.material.opacity = lifeFade;
        }
        // Keep only two unshadowed ember lights active, attached to the most
        // energetic airborne sparks. Their inverse-square falloff illuminates
        // nearby track and barrier surfaces without a fake screen glow.
        let first = null, second = null;
        for (const sp of sparkPool) {
          if (!sp.visible || sp.userData.life <= 0.18) continue;
          if (!first || sp.userData.life > first.userData.life) { second = first; first = sp; }
          else if (!second || sp.userData.life > second.userData.life) second = sp;
        }
        for (let i = 0; i < sparkLights.length; i++) {
          const l = sparkLights[i], sp = i === 0 ? first : second;
          // Keep the light count stable while its intensity changes.
          if (sp) {
            l.position.copy(sp.position);
            l.intensity = 95 * Math.min(1, sp.userData.life * 1.7);
          } else l.intensity = 0;
        }
      } catch {}

       // online ghosts (other players on this track)
       try { drawGhosts(game); } catch {}

       // mission finish beacon follows the active mission's finish circle
       try {
         const mm = game && game.mission;
         if (mm && game.mode === 'mission' && !game.missionDone) {
           beacon.visible = true;
           beacon.position.set(mm.finish.x, sampleH(mm.finish.x, mm.finish.y, game), mm.finish.y);
           const bp = 1 + Math.sin(now / 280) * 0.07;
           beacon.scale.set(bp, 1, bp);
         } else beacon.visible = false;
       } catch {}

       // wind + frame clock for swaying foliage and storm precipitation
       windTime.value = now / 1000;
       if(replay) lightningPower=replay.env?.lightningPower??0; else advanceWeather(frameDt);
       updateFlagCloth(frameDt);
       const flash = lightningPower;
       const stormShade = isNight ? 0.94 : weatherMode === 'storm' ? 0.62 : (weatherMode === 'rain' ? 0.78 : (weatherMode === 'damp' ? 0.92 : 1));
       hemi.intensity = (isNight ? (light.amb * 1.35) : DAY.hemiI * (light.amb / 0.35)) * stormShade + flash * 3.2;
       sun.intensity = (isNight ? light.moon : DAY.sunI * (light.moon / 0.9)) * stormShade + flash * 2.2;
      const skyStormDim = 1 - cloudUni.uStorm.value * (isNight ? 0.94 : 0.74);
      skyDomeMat.color.setHex(timeSkyTint()).multiplyScalar(skyStormDim * (1 + flash * 0.45));
       updateRain(frameDt, Math.hypot(car.xSpeed || 0, car.ySpeed || 0));
       // track-embedded animation (dragon tail sway): render-dt, clamped
       for (const [i,m] of trackMixers.entries()) { try { if(replay&&Number.isFinite(replay.env?.mixers?.[i]))m.setTime(replay.env.mixers[i]);else m.update(Math.min(frameDt, 0.05)); } catch {} }

      // The lightweight action-camera lens pass also runs on Low when selected;
      // bloom, godrays, grade and AA remain gated by the device tier.
      if (!directRendering && (quality !== 'low' || lensActive() || weatherProfile(weatherMode).rainRate > 0)) {
        actionCameraPass.enabled = lensActive();
        const cam = camP;
        const spNow = Math.hypot(car.xSpeed || 0, car.ySpeed || 0);
        gradePass.uniforms.uBlur.value = quality === 'high'
          ? Math.min(1, spNow / 26) * Math.min(1, Math.abs(car.driftAngle || 0) / 26) * 0.25
          : 0;
        gradePass.uniforms.uAspect.value =
          cameraAspect();
        actionCameraPass.uniforms.uAspect.value = cameraAspect();
        actionCameraPass.uniforms.uStrength.value = quality === 'low' ? 0.82 : 1.0;
        actionCameraPass.uniforms.uTime.value = now / 1000;
        actionCameraPass.uniforms.uWetLens.value = weatherMode === 'storm' ? 1 : (weatherMode === 'rain' ? 0.82 : (weatherMode === 'damp' ? 0.28 : 0));
        // cloud cover over the sun/moon: dim the rig, punch the discs down,
        // mute the flare, and let half-cover light the air up — cloud edges
        // are what make shafts read, so density swells at the margins.
        // (Low hides the dome, so it keeps full sun instead of dimming blind.)
        const coverSun = cloudDome.visible ? lastCoverSun : 0;
        const edgeSun = coverSun * (1 - coverSun) * 4;
        try {
          const baseSunI = isNight ? light.moon : DAY.sunI * (light.moon / 0.9);
          const baseHemiI = isNight ? (light.amb * 1.35) : DAY.hemiI * (light.amb / 0.35);
          const stormShade = isNight ? 0.94 : weatherMode === 'storm' ? 0.62 : (weatherMode === 'rain' ? 0.78 : (weatherMode === 'damp' ? 0.92 : 1));
          sun.intensity = baseSunI * stormShade * (1 - 0.55 * coverSun) + flash * 2.2;
          hemi.intensity = baseHemiI * stormShade * (1 - 0.30 * coverSun) + flash * 3.2;
          sunSpr.material.opacity = (1 - 0.75 * coverSun) * (1 - cloudUni.uStorm.value);
          moonSpr.material.opacity = (1 - 0.75 * coverSun) * (1 - cloudUni.uStorm.value);
          if (flareSrc) {
            const dim = (1 - 0.8 * coverSun) * (1 - cloudUni.uStorm.value);
            flareSrc.elHalo.material.color.copy(flareBase.halo).multiplyScalar(dim);
            flareSrc.elCore.material.color.copy(flareBase.core).multiplyScalar(dim);
            flareSrc.elStreak.material.color.copy(flareBase.streak).multiplyScalar(dim);
          }
        } catch {}
        if (actionCameraPass.enabled) actionCameraPass.uniforms.tSceneDepth.value = sceneFrame.depthTexture;
        const savedOverride = scene.overrideMaterial, savedAutoClear = renderer.autoClear;
        try {
          if (godPass.enabled) {
            // Tiny blades need not be rendered again into the volumetric shadow maps.
            // Their real depth is still present in the main scene pass.
            if(roadsideGrass)roadsideGrass.withoutDetail(()=>renderGodraysDepth(renderer, scene, cam, sun.shadow.camera, godTargets, true, false));
            else renderGodraysDepth(renderer, scene, cam, sun.shadow.camera, godTargets, true, false);
            updateGodraysUniforms(godPass.uniforms, {
              camera: cam, light: sun, lightCam: sun.shadow.camera, targets: godTargets,
              density: 0.0006 * (1 + 2.2 * edgeSun), intensity: (isNight ? 0.45 : 0.55) * (1 + 1.3 * edgeSun) * (1 - 0.30 * coverSun) * (1 - 0.97 * cloudUni.uStorm.value), farFade: 320, steps: 26, heightFalloff: 0.05, rangeFalloff: 0.015,
            });
            godPass.uniforms.tDepth.value = sceneFrame.depthTexture;
            godPass.uniforms.nativeDepth.value = true;
          }
          waterAmount.value=weatherProfile(weatherMode).wetness;
          if (waterAmount.value > 0 && roadWeatherMats.size && now - mirrorUpdatedAt >= 1000 / (quality === "low" ? 15 : 30)) {
            mirrorUpdatedAt=now;
            roadMirror.position.set(rc.xPos,sm.h,rc.yPos);
            roadMirror.updateMatrixWorld();
            mirrorSample.value=null;
            const wet=waterAmount.value;
            waterAmount.value=0;
            const showRain = rainDecks[0].mesh.visible;
            for (const deck of rainDecks) deck.mesh.visible=false;
            try { if(roadsideGrass)roadsideGrass.withoutDetail(()=>roadMirror.onBeforeRender(renderer,scene,camP));
              else roadMirror.onBeforeRender(renderer,scene,camP); }
            finally {
              for (const deck of rainDecks) deck.mesh.visible=showRain;
              waterAmount.value=wet;
            }
            mirrorSample.value=roadMirror.getRenderTarget().texture;
            mirrorProjection.value.copy(roadMirror.material.uniforms.textureMatrix.value)
              .multiply(mirrorInverse.copy(roadMirror.matrixWorld).invert());
          }
          composer.render();
          checkTrackFrame();
        } catch (error) {
          directRendering = true;
          console.error('[3d] Track effects failed', error);
        } finally {
          scene.overrideMaterial = savedOverride;
          renderer.autoClear = savedAutoClear;
          renderer.setRenderTarget(null);
        }
        if (directRendering) renderer.render(scene, camP);
      } else {
        renderer.render(scene, camP);
      }
      return true;
    },
  };
}

