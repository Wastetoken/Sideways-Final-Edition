// Godrays — screen-space volumetric sun/moon shafts, three-native ShaderPass.
//
// Why hand-rolled instead of three-good-godrays: that lib is built on the
// pmndrs `postprocessing` EffectComposer, and both of our chains (menu +
// drive) run three's own EffectComposer — the passes can't mix, and
// migrating the tuned drive chain (SSAO slot, speed-blur grade, SMAA,
// quality tiers) just for one effect risks the look and the frame budget.
// So this implements the same technique directly: a cheap depth prepass
// from the camera + a depth prepass from the sun/moon shadow camera, then a
// fullscreen raymarch. Each march sample is tested against the light's
// depth (2x2 PCF) and lit air accumulates density; the result adds light
// back over the frame BEFORE bloom, so shafts bloom softly like real air.
//
// Deliberately independent of three's shadow pipeline: occlusion comes from
// our own light-POV depth render, so the math can't break across three
// versions and works even where shadow maps are off. Cost is two extra
// depth-only scene renders (half-res camera + 1k light) and a short
// fullscreen march — High tier only on the maps, High/Med in the menu.
import * as THREE from 'https://esm.sh/three@0.187.0';

export const GODRAY_MAX_STEPS = 32;

const _bias = new THREE.Matrix4().set(
  0.5, 0.0, 0.0, 0.5,
  0.0, 0.5, 0.0, 0.5,
  0.0, 0.0, 0.5, 0.5,
  0.0, 0.0, 0.0, 1.0
);
const _tmpM = new THREE.Matrix4();
const _tmpV = new THREE.Vector3();

export const GodraysShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    nativeDepth: { value: false },
    tLightDepth: { value: null },
    cameraPos: { value: new THREE.Vector3() },
    projInv: { value: new THREE.Matrix4() },
    viewInv: { value: new THREE.Matrix4() },
    lightMatrix: { value: new THREE.Matrix4() },
    lightMapSize: { value: new THREE.Vector2(1024, 1024) },
    lightBias: { value: 0.0006 },
    lightColor: { value: new THREE.Color(1, 1, 1) },
    density: { value: 0.001 },
    heightFalloff: { value: 0.0 }, // 1/m above/below camera: keeps the dense slab low so sky sightlines fade
    rangeFalloff: { value: 0.0 }, // 1/m along the ray: near air counts, far air fades (caps total lift by construction)
    intensity: { value: 1.0 },
    farFade: { value: 200.0 },
    steps: { value: 24.0 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse;',
    'uniform sampler2D tDepth;',
    'uniform bool nativeDepth;',
    'uniform sampler2D tLightDepth;',
    'uniform vec3 cameraPos;',
    'uniform mat4 projInv;',
    'uniform mat4 viewInv;',
    'uniform mat4 lightMatrix;',
    'uniform vec2 lightMapSize;',
    'uniform float lightBias;',
    'uniform vec3 lightColor;',
    'uniform float density;',
    'uniform float intensity;',
    'uniform float farFade;',
    'uniform float steps;',
    'uniform float heightFalloff;',
    'uniform float rangeFalloff;',
    'varying vec2 vUv;',
    '#include <packing>',
    // interleaved gradient noise: stable per pixel, no shimmer, no texture
    'float ign(vec2 p) { vec3 m = vec3(0.06711056, 0.00583715, 52.9829189); return fract(m.z * fract(dot(p, m.xy))); }',
    'float lightLit(vec3 wp) {',
    '  vec4 lp4 = lightMatrix * vec4(wp, 1.0);',
    '  vec3 luv = lp4.xyz;',
    '  if (luv.x <= 0.002 || luv.x >= 0.998 || luv.y <= 0.002 || luv.y >= 0.998) return 1.0;',
    '  if (luv.z >= 0.9995) return 1.0;',
    '  vec2 tx = 1.0 / lightMapSize;',
    '  float d0 = unpackRGBAToDepth(texture2D(tLightDepth, luv.xy));',
    '  float d1 = unpackRGBAToDepth(texture2D(tLightDepth, luv.xy + vec2(tx.x, 0.0)));',
    '  float d2 = unpackRGBAToDepth(texture2D(tLightDepth, luv.xy + vec2(0.0, tx.y)));',
    '  float d3 = unpackRGBAToDepth(texture2D(tLightDepth, luv.xy + tx));',
    '  float mapD = (d0 + d1 + d2 + d3) * 0.25;',
    '  return (mapD + lightBias >= luv.z) ? 1.0 : 0.0;',
    '}',
    'void main() {',
    '  vec3 base = texture2D(tDiffuse, vUv).rgb;',
    '  vec4 depthSample = texture2D(tDepth, vUv); float dz = nativeDepth ? depthSample.r : unpackRGBAToDepth(depthSample);',
    '  vec4 clip = vec4(vUv * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0);',
    '  vec4 vw = projInv * clip;',
    '  vw /= max(vw.w, 1e-6);',
    '  vec3 hit = (viewInv * vw).xyz;',
    '  vec3 ro = cameraPos;',
    '  vec3 rd = hit - ro;',
    '  float tMax = length(rd);',
    '  rd /= max(tMax, 1e-5);',
    '  float marchEnd = min(tMax, farFade);',
    '  if (marchEnd < 0.5) { gl_FragColor = vec4(base, 1.0); return; }',
    '  float n = max(4.0, min(float(' + GODRAY_MAX_STEPS + '), steps));',
    '  float dt = marchEnd / n;',
    '  float t = ign(gl_FragCoord.xy) * dt;',
    '  float lit = 0.0;',
    '  for (int i = 0; i < ' + GODRAY_MAX_STEPS + '; i++) {',
    '    if (float(i) >= n) break;',
    '    float tt = t + dt * (float(i) + 0.5);',
    '    if (tt > marchEnd) break;',
    '    vec3 sp = ro + rd * tt;',
    // dense slab around the camera: sky rays climb out of it fast,
    // ground air keeps its glow and tree shadows carve through it
    '    float hd = abs(sp.y - cameraPos.y) * heightFalloff;',
    '    lit += lightLit(sp) * exp(-hd - tt * rangeFalloff);',
    '  }',
    '  lit /= n;',
    '  float absorb = 1.0 - exp(-density * marchEnd * lit);',
    '  gl_FragColor = vec4(base + lightColor * (absorb * intensity), 1.0);',
    '}',
  ].join('\n'),
};

// fixed-size targets: never reallocated per frame (resize() re-sizes rarely)
export function makeGodraysTargets() {
  const depth = new THREE.WebGLRenderTarget(512, 288, { depthBuffer: true, stencilBuffer: false });
  const light = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: true, stencilBuffer: false });
  try {
    depth.texture.colorSpace = THREE.NoColorSpace;
    light.texture.colorSpace = THREE.NoColorSpace;
  } catch {}
  return { depth, light };
}

const _depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
// Fog must never touch packed depth: the fog chunk blends the fog color into
// the packed RGBA bytes after packing, corrupting depth by distance (worst
// far away — exactly "enormous distant occluders"). The color pass applies
// fog on its own materials; depth stays raw.
_depthMat.fog = false;

const _hidden = []; // non-occluders stashed here during depth renders

// Two depth-only renders. Runs BEFORE the composer's render; restores state.
export function renderGodraysDepth(renderer, scene, camera, lightCam, targets, lightDepth = true, cameraDepth = true) {
  const oldOverride = scene.overrideMaterial;
  const oldTarget = renderer.getRenderTarget();
  const oldAutoClear = renderer.autoClear;
  // Fresh matrices: the sun/camera moved this frame and the shadow-map pass
  // (which normally refreshes the light camera) hasn't run yet — without
  // this the light-depth POV lags one frame behind the sampling matrices,
  // smearing occlusion across screen edges on fast pans.
  try {
    camera.updateMatrixWorld();
    if (lightCam) {
      lightCam.updateMatrixWorld();
      lightCam.matrixWorldInverse.copy(lightCam.matrixWorld).invert();
    }
  } catch {}
  // Occluder hygiene: the color pass writes no depth for these, so they
  // must not write it here either — or they become phantom occluders with
  // no color-pass source (drift smoke sprites, lamp glare sprites, source
  // glare sprites, light beams, zone ribbons, the sky dome all used to punch
  // depth holes the frame doesn't have, i.e. screen-space light leaking
  // around geometry). Source glare is plain additive sprites now (never
  // three's Lensflare — its 16x16 occlusion readback stamps a black block on
  // the sun when the composer targets carry MSAA samples), so the generic
  // sprite rule below covers it: hidden here, restored after.
  _hidden.length = 0;
  try {
    scene.traverse((o) => {
      if (!o.visible) return;
      if (o.isSprite || o.isPoints) { o.visible = false; _hidden.push(o); return; }
      const m = o.material;
      if (!m) return;
      const ms = Array.isArray(m) ? m : [m];
      for (const mm of ms) {
        if (mm && mm.depthWrite === false) { o.visible = false; _hidden.push(o); break; }
      }
    });
  } catch {}
  renderer.autoClear = true;
  scene.overrideMaterial = _depthMat;
  try {
    if (cameraDepth) {
      renderer.setRenderTarget(targets.depth);
      renderer.render(scene, camera);
    }
    if (lightDepth) {
      renderer.setRenderTarget(targets.light);
      renderer.render(scene, lightCam);
    }
  } finally {
    renderer.setRenderTarget(oldTarget);
    scene.overrideMaterial = oldOverride;
    renderer.autoClear = oldAutoClear;
    for (const o of _hidden) o.visible = true;
    _hidden.length = 0;
  }
}

// Push fresh matrices + light state into the pass. Call after the depth
// renders (matrices are current) and after the sun/moon was positioned.
export function updateGodraysUniforms(u, o) {
  const cam = o.camera, light = o.light, lightCam = o.lightCam;
  u.tDepth.value = o.targets.depth.texture;
  u.tLightDepth.value = o.targets.light.texture;
  _tmpV.setFromMatrixPosition(cam.matrixWorld);
  u.cameraPos.value.copy(_tmpV);
  u.projInv.value.copy(cam.projectionMatrixInverse);
  u.viewInv.value.copy(cam.matrixWorld);
  // world -> light NDC (bias to 0..1 UV + packed-depth space)
  u.lightMatrix.value.copy(_bias)
    .multiply(lightCam.projectionMatrix)
    .multiply(lightCam.matrixWorldInverse);
  const w = Math.max(1e-3, (lightCam.right - lightCam.left) || 340);
  const range = Math.max(1e-3, ((lightCam.far - lightCam.near) || 2550));
  u.lightMapSize.value.set(1024, 1024);
  u.lightBias.value = (2.0 * (w / 1024)) / range;
  try {
    u.lightColor.value.copy(light.color).multiplyScalar(Math.max(0, light.intensity));
  } catch {}
  if (o.density !== undefined) u.density.value = o.density;
  if (o.intensity !== undefined) u.intensity.value = o.intensity;
  if (o.farFade !== undefined) u.farFade.value = o.farFade;
  if (o.steps !== undefined) u.steps.value = o.steps;
  if (o.heightFalloff !== undefined) u.heightFalloff.value = o.heightFalloff;
  if (o.rangeFalloff !== undefined) u.rangeFalloff.value = o.rangeFalloff;
}
