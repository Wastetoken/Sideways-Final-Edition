// Lightweight action-camera lens pass. Kept isolated so it can be disabled
// outside the mounted GoPro view and scaled down with the graphics tier.
export const ActionCameraShader = {
  uniforms: {
    tDiffuse: { value: null },
    tSceneDepth: { value: null }, uInvVP: { value: null }, uPrevVP: { value: null },
    uLensFlow: { value: null }, uShutterWeight: { value: 1 },
    uStrength: { value: 1 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uWetLens: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    #include <packing>
    uniform sampler2D tDiffuse, tSceneDepth;
    uniform mat4 uInvVP, uPrevVP;
    uniform float uShutterWeight;
    uniform vec2 uLensFlow;
    uniform float uStrength;
    uniform float uAspect;
    uniform float uTime;
    uniform float uWetLens;
    varying vec2 vUv;
    float tt_hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    vec2 tt_hash22(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.xx + p3.yz) * p3.zy);
    }
    float tt_noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(tt_hash12(i), tt_hash12(i + vec2(1.0, 0.0)), f.x),
        mix(tt_hash12(i + vec2(0.0, 1.0)), tt_hash12(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    // Typhoon dome droplets: broad out-of-focus beads, beads that trail
    // downward, and a few thin wet runs. This is enabled only for GoPro view.
    vec4 tt_lensWater(vec2 uv, float t) {
      vec2 aspect = vec2(uAspect, 1.0); vec4 acc = vec4(0.0);
      for (int layer = 0; layer < 2; layer++) {
        float sc = layer == 0 ? 6.8 : 12.5;
        vec2 p = uv * aspect * sc, cell = floor(p);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 c = cell + vec2(float(i), float(j));
          vec2 h = tt_hash22(c + float(layer) * 31.0);
          float rate = 0.08 + h.y * 0.12;
          float gen = floor(t * rate + h.x), life = fract(t * rate + h.x);
          vec2 h2 = tt_hash22(c * 1.37 + gen * 7.1);
          float present = step(mix(0.70, 0.42, uv.y), h2.x);
          float r = (0.06 + h2.y*h2.y*h2.y*h2.y*0.16) * (layer == 0 ? 1.0 : 0.6) * smoothstep(0.0, 0.2, life);
          vec2 center = c + 0.15 + h2 * 0.7;
          float runs = step(0.6, h2.y);
          center += uLensFlow * runs * life * life * 2.4;
          vec2 d = p - center;
          d.y *= mix(1.0, 0.6, runs * smoothstep(0.2, 0.6, life));
          float rr = length(d) / max(r, 1e-3);
          float m = (1.0 - smoothstep(0.05, 1.0, rr)) * present * (1.0 - smoothstep(0.8, 1.0, life));
          if (m > acc.z) acc.xyz = vec3(-d / sc / aspect * 1.4, m);
        }
      }
      float lane = floor(uv.x * 9.0);
      float lh = tt_hash12(vec2(lane, floor(t * 0.07 + tt_hash12(vec2(lane, 3.0)))));
      float xr = (lane + 0.5 + (lh - 0.5) * 0.6) / 9.0 + sin(uv.y * 14.0 + lh * 20.0) * 0.004;
      acc.w = (1.0 - smoothstep(0.0, 0.006, abs(uv.x - xr))) * step(0.72, lh) * (1.0 - smoothstep(0.3, 1.0, uv.y + lh * 0.5));
      acc.xyz *= uWetLens; acc.w *= uWetLens;
      return acc;
    }
    void main() {
      vec2 centered = vUv - 0.5;
      vec2 lens = centered;
      lens.x *= uAspect;
      float r2 = dot(lens, lens);
      vec2 barrelUv = 0.5 + centered * (1.0 + r2 * 0.07 * uStrength) / (1.0 + 0.0175 * (uAspect*uAspect+1.0) * uStrength);
      vec2 edge = barrelUv - 0.5;
      float ca = 0.0015 * uStrength * smoothstep(0.12, 0.72, length(edge));
      vec2 caDir = normalize(edge + vec2(0.00001));
      vec4 water = uWetLens > 0. ? tt_lensWater(vUv, uTime) : vec4(0.);
      float film = uWetLens * smoothstep(0.45, 0.8, tt_noise(vUv * vec2(3.0, 2.0) + vec2(0.0, uTime * 0.05)));
      vec2 bend = water.xy * sqrt(water.z) * 2.2 + (vec2(tt_noise(vUv * 5.0 + uTime * 0.3), tt_noise(vUv * 5.0 + 5.0 - uTime * 0.3)) - 0.5) * 0.0018 * film;
      bend.x += sin(vUv.y * 80.0 + uTime) * 0.0015 * water.w;
      barrelUv += bend;
      edge = barrelUv - 0.5;
      caDir = normalize(edge + vec2(0.00001));
      vec3 col;
      col.r = texture2D(tDiffuse, barrelUv + caDir * ca).r;
      col.g = texture2D(tDiffuse, barrelUv).g;
      col.b = texture2D(tDiffuse, barrelUv - caDir * ca).b;

      float depth = min(texture2D(tSceneDepth, barrelUv).r,0.9995);
      vec4 world = uInvVP * vec4(barrelUv*2.0-1.0,depth*2.0-1.0,1.0);
      vec4 prev = uPrevVP * world;
      if (prev.w > 0.00001) {
        vec2 velocity = clamp((barrelUv - prev.xy/prev.w*.5-.5)*uShutterWeight,vec2(-.04),vec2(.04));
        if (dot(velocity,velocity) > 1e-7) {
          vec3 sum = col;
          for(int i=0;i<4;i++) sum += texture2D(tDiffuse,barrelUv+velocity*((float(i)+.5)/4.0-.5)).rgb;
          col = sum/5.0;
        }
      }
      // Out-of-focus beads gather a disc of scene radiance behind the glass.
      vec2 radius = vec2(1.0/uAspect,1.0)*(.001 + .019*sqrt(water.z) + .006*water.w);
      vec3 soft = col;
      if (water.z + water.w > .001) {
      for(int tap=0;tap<8;tap++) {
        float f=float(tap)+.5, angle=f*2.399963;
        vec2 offset=vec2(cos(angle),sin(angle))*sqrt(f/8.0)*radius;
        soft+=texture2D(tDiffuse,barrelUv+offset).rgb;
      }
      soft/=9.0;
      }
      col = mix(col, soft * 1.05, sqrt(water.z) * 0.9);
      col = mix(col, soft, water.w * 0.6 + film * 0.12);
      // Port the standalone's three-direction streak gather from the bloom
      // image. Here the pre-bloom scene buffer is used as its bright source;
      // it runs only on the mounted GoPro camera and only when the lens is wet.
      vec3 streak = vec3(0.0);
      if (uWetLens > 0.) for (int k = 0; k < 3; k++) {
        float a = float(k) * 1.0472 + 0.26;
        vec2 dir = vec2(cos(a) / uAspect, sin(a));
        for (int j = 1; j <= 2; j++) {
          float o = float(j*j) * 0.012;
          streak += (max(texture2D(tDiffuse, barrelUv + dir * o).rgb - 1.75, 0.0)
            + max(texture2D(tDiffuse, barrelUv - dir * o).rgb - 1.75, 0.0)) / float(j);
        }
      }
      col += streak * 0.023 * uWetLens * (0.45 + film);

      float vignette = 1.0 - smoothstep(0.28, 0.96, length(lens));
      col *= mix(0.82, 1.0, vignette);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
