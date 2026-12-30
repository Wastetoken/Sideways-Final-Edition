// Depth-aware volumetric rain ported from the owner's Typhoon standalone.
// It ray-marches from the camera to scene depth, so rain stops at track,
// barriers, cars, and other visible geometry instead of painting the screen.
export function createWeatherVolume(THREE) {
  const N = 64;
  const data = new Uint8Array(N * N * N);
  let seed = 2135587861;
  for (let i = 0; i < data.length; i++) {
    seed = (seed + 1831565813) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    data[i] = ((r ^ (r >>> 14)) >>> 24) & 255;
  }
  const noise = new THREE.Data3DTexture(data, N, N, N);
  noise.format = THREE.RedFormat;
  noise.type = THREE.UnsignedByteType;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  const uniforms = {
    tDiffuse: { value: null }, tDepth: { value: null }, tNoise3: { value: noise },
    uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() }, uTime: { value: 0 }, uFrame: { value: 0 },
    uWindTravel: { value: new THREE.Vector3() }, uViewProj: { value: new THREE.Matrix4() },
    uWindV: { value: new THREE.Vector3() }, uRainV: { value: new THREE.Vector3(0, -9, 0) },
    uEnginePos: { value: new THREE.Vector3() }, uHeat: { value: 0 },
    uRainDir: { value: new THREE.Vector3(0, -1, 0) }, uDensity: { value: 0 },
    uSteps: { value: 12 }, uFlash: { value: 0 }, uScale: { value: 8 },
    uAmbient: { value: new THREE.Color(0.035, 0.045, 0.065) }, uLampCount: { value: 0 },
    uLampPos: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
    uLampDir: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, -1, 0)) },
    uLampColor: { value: Array.from({ length: 8 }, () => new THREE.Color(0xc5d8ff)) },
    uLampPower: { value: new Float32Array(8) }, uLampCos: { value: new Float32Array(8) },
    uPassThrough: { value: 0 },
  };

  const vertexShader = `
    precision highp float;
    in vec3 position; in vec2 uv; out vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;
  const fragmentShader = `
    precision highp float; precision highp int;
    // RawShaderMaterial does not get renderer-added sampler precision. Keep
    // these explicit for WebGL2 GLSL ES 3.00, including the 3D noise field.
    precision highp sampler2D; precision highp sampler3D;
    uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler3D tNoise3;
    uniform mat4 uViewProj; uniform vec3 uWindTravel; uniform mat4 uProjInv; uniform mat4 uCamWorld; uniform vec3 uCamPos;
    uniform float uTime; uniform float uFrame; uniform vec3 uWindV; uniform vec3 uRainV;
    uniform vec3 uEnginePos; uniform float uHeat; uniform vec3 uRainDir; uniform float uDensity; uniform float uSteps; uniform float uFlash;
    uniform float uScale; uniform vec3 uAmbient; uniform int uLampCount;
    uniform vec3 uLampPos[8]; uniform vec3 uLampDir[8]; uniform vec3 uLampColor[8];
    uniform float uLampPower[8]; uniform float uLampCos[8]; uniform float uPassThrough;
    in vec2 vUv; layout(location = 0) out vec4 outColor;
    float tt_vnoise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return textureLod(tNoise3, (i + f + 0.5) / 64.0, 0.0).r;
    }
    float tt_hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    vec2 tt_hash22(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.xx + p3.yz) * p3.zy);
    }
    // Trace the short section between a floodlight and the sampled air against
    // the camera depth, including at the emitter. Offscreen samples contribute
    // no occlusion evidence. Compare camera-space distances in metres.
    float airVisibility(vec3 source, vec3 point) {
      float vis=1.;
      for(int j=0;j<5;j++){
        vec3 probe=mix(source,point,.12+.19*float(j));
        vec4 clip=uViewProj*vec4(probe*uScale,1.);
        if(clip.w<=0.) continue;
        vec2 uv=clip.xy/clip.w*.5+.5;
        if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) continue;
        float z=texture(tDepth,uv).r;
        vec4 hit=uProjInv*vec4(uv*2.-1.,z*2.-1.,1.);
        float gap=(clip.w+hit.z/max(hit.w,.000001))/uScale;
        vis=min(vis,1.-smoothstep(.25,1.25,gap));
      }
      return vis;
    }
    void main() {
      vec3 base = texture(tDiffuse, vUv).rgb;
      if (uPassThrough > 0.5) { outColor = vec4(base, 1.0); return; }
      float depth = texture(tDepth, vUv).x;
      if (isnan(depth) || isinf(depth)) { outColor = vec4(base, 1.0); return; }
      if (uDensity <= 0.0) { outColor = vec4(base, 1.0); return; }
      vec4 ndc = vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
      vec4 vp = uProjInv * ndc;
      if (isnan(vp.w) || isinf(vp.w) || abs(vp.w) < 1e-6) { outColor = vec4(base, 1.0); return; }
      vp /= vp.w;
      vec3 wp = (uCamWorld * vec4(vp.xyz, 1.0)).xyz / uScale;
      vec3 ro = uCamPos / uScale;
      if (any(isnan(wp)) || any(isinf(wp)) || any(isnan(ro)) || any(isinf(ro))) { outColor = vec4(base, 1.0); return; }
      vec3 rd = wp - ro;
      float tMax = min(length(rd), 160.0); rd = normalize(rd);
      // Integrate each fixture around its own beam. Sampling the entire view ray
      // at six or eight distances let a moving bright sheet jump between slices.
      float trans = exp(-uDensity * min(tMax, 120.) * .52);
      vec3 sum = (1.-trans)*(uAmbient*.5 + vec3(.35,.45,.6)*uFlash);
      for(int i=0;i<8;i++){
        if(i>=uLampCount) break;
        vec3 axis=uLampDir[i], source=uLampPos[i];
        // A stretched Gaussian follows the flood's aim. Its line integral
        // varies continuously across the horizon and terminates at scene depth.
        float headlamp=1.-step(1000.,uLampPower[i]);
        float beamLength=mix(5.,3.,headlamp), beamWidth=mix(1.35,.65,headlamp);
        vec3 center=source+axis*beamLength*.67;
        vec3 rel=ro-center;
        float da=dot(rd,axis), oa=dot(rel,axis);
        vec3 dp=(rd-axis*da)/beamWidth, op=(rel-axis*oa)/beamWidth;
        float A=dot(dp,dp)+da*da/(beamLength*beamLength);
        float B=dot(dp,op)+da*oa/(beamLength*beamLength);
        float tClosest=clamp(-B/max(A,.0001),0.,tMax);
        vec3 delta=rel+rd*tClosest;
        float axial=dot(delta,axis);
        vec3 radial=delta-axis*axial;
        float shape=exp(-.5*(dot(radial,radial)/(beamWidth*beamWidth)+axial*axial/(beamLength*beamLength)));
        float sigma=inversesqrt(max(A,.0001));
        float fraction=.5*(tanh((tMax+B/A)/sigma)-tanh(B/A/sigma));
        vec3 point=ro+rd*tClosest;
        float flecks=tt_vnoise(point*.48-uWindTravel*.045);
        float brightness=uLampPower[i]/62000.;
        float beam=shape*fraction;
        if(beam>.0005) beam*=airVisibility(source,point);
        sum+=uLampColor[i]*(uDensity/.00675)*brightness*beam*(.12+.10*flecks);
        vec3 L=source-ro;
        float t=clamp(dot(L,rd),0.,tMax);
        vec3 separation=L-rd*t;
        float halo=exp(-dot(separation,separation)/1.8)*smoothstep(0.,2.,t);
        if(halo>.0005) sum+=uLampColor[i]*(uDensity/.00675)*brightness*halo*.20*airVisibility(source,source);
      }
      // Condensation stays over the engine bay and advects downwind.
      vec3 steamCenter=uEnginePos+vec3(uWindV.x*.07,1.,uWindV.z*.07);
      float ht=clamp(dot(steamCenter-ro,rd),0.,tMax);
      vec3 hot=ro+rd*ht-steamCenter;
      float steam=exp(-dot(hot,hot)*1.5)*tt_vnoise(hot*2.-vec3(uTime*.6,uTime*.85,0.));
      sum+=vec3(.075,.080,.085)*steam*uHeat*(uDensity/.00675);
      // Screen depth is the same world-space hit used above. On upward-facing
      // surfaces near the camera, add world-locked impact rings from the
      // standalone's ripple model; they cannot float through the road or
      // slide with camera motion.
      if (depth < 0.9999) {
        vec3 n = normalize(cross(dFdx(wp), dFdy(wp)));
        float surface = smoothstep(0.42, 0.86, abs(n.y)) * (1.0 - smoothstep(8.0, 38.0, tMax));
        vec2 grid = wp.xz * 6.0, cell = floor(grid);
        float ripples = 0.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 c = cell + vec2(float(x), float(y));
          vec2 h = tt_hash22(c);
          float phase = fract(uTime * 1.3 + h.x * 7.0);
          vec2 d = grid - (c + h);
          float r = length(d), ring = phase * 0.62;
          float dr = (r-ring)*9.0;
          ripples += exp(-dr*dr) * (1.0 - phase) * (1.0 - phase);
        }
        float splash = clamp(ripples * surface * (uDensity / 0.0045), 0.0, 1.0);
        sum += vec3(0.42, 0.45, 0.48) * splash * 0.012;
      }
      if (isnan(trans) || isinf(trans) || any(isnan(sum)) || any(isinf(sum))) { outColor = vec4(base, 1.0); return; }
      outColor = vec4(clamp(base * trans + sum, 0.0, 60000.0), 1.0);
    }
  `;
  const material = new THREE.RawShaderMaterial({ uniforms, vertexShader, fragmentShader, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);

  const pass = {
    enabled: false, needsSwap: true, clear: false, renderToScreen: false,
    uniforms,
    render(renderer, writeBuffer, readBuffer) {
      uniforms.tDiffuse.value = readBuffer.texture;
      const hasDepth = !!readBuffer.depthTexture;
      uniforms.uPassThrough.value = this.enabled && hasDepth ? 0 : 1;
      if (hasDepth) uniforms.tDepth.value = readBuffer.depthTexture;
      renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      if (this.clear) renderer.clear();
      renderer.render(scene, camera);
    },
    setSize() {},
    dispose() { geometry.dispose(); material.dispose(); noise.dispose(); },
  };
  return { pass, noise };
}
