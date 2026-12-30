// Wind field, shutter projection, forward scattering and coverage from
// typhoon-container-terminal.html. Positions are simulated in metres and
// projected through the track camera. Hardware depth occludes each streak.
export const rainVertex = `    uniform sampler2D rainSurfaceDepth; uniform mat4 rainSurfaceProjection;
    uniform vec3 uCam, uBox, uWindV, uWindTravel, uAmbient;
    uniform vec3 lamps[8], dirs[8], colors[8];
    uniform float powers[8], cones[8], units, uTime, uShutter, uFlash, uFar, uRain;
    uniform int uLCount;
    uniform vec2 uOut;
    uniform mat4 uPrevVP;
    attribute vec4 aRnd;
    varying float vA, vU, vL;
    varying vec3 vC;
float tt_hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float tt_noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(tt_hash13(i), tt_hash13(i + vec3(1,0,0)), u.x),
                mix(tt_hash13(i + vec3(0,1,0)), tt_hash13(i + vec3(1,1,0)), u.x), u.y);
  float b = mix(mix(tt_hash13(i + vec3(0,0,1)), tt_hash13(i + vec3(1,0,1)), u.x),
                mix(tt_hash13(i + vec3(0,1,1)), tt_hash13(i + vec3(1,1,1)), u.x), u.y);
  return mix(a, b, u.z);
}
float tt_hg(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (12.566 * pow(max(1.0 + g2 - 2.0 * g * cosT, 1e-4), 1.5));
}
void main(){
  // drop size sets fall speed and how much it shines
  float size = 0.35 + aRnd.w * 0.65;
  vec3 vel = vec3(0.0, -(6.0 + 3.5 * size), 0.0) + uWindV * (0.85 + aRnd.w * 0.3);
  // gusts: the wind field swirls in space and time, so neighbouring streaks
  // are not parallel
  vec3 cell = floor((aRnd.xyz * uBox) / 6.0);
  float sw = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  vel.xz += vec2(sin(uTime * 0.7 + sw * 6.28), cos(uTime * 0.5 + sw * 4.0)) * 2.6;
  vel.y += (sw - 0.5) * 2.0;
  // and each drop wobbles in the turbulence on its own
  vel.xz += (fract(aRnd.yz * vec2(57.3, 91.1)) - 0.5) * 0.8;
  vec2 wobble = (fract(aRnd.yz * vec2(57.3, 91.1)) - 0.5) * 0.8;
  // Integrate gust velocity. Multiplying changing velocity by total race time
  // made small gusts teleport the entire field late in a session.
  vec2 gustOffset = 2.6 * vec2((cos(sw * 6.28) - cos(uTime * 0.7 + sw * 6.28)) / 0.7,
                               (sin(uTime * 0.5 + sw * 4.0) - sin(sw * 4.0)) / 0.5);
  vec3 p = aRnd.xyz * uBox + vec3(wobble.x, vel.y, wobble.y) * uTime
         + uWindTravel * (0.85 + aRnd.w * 0.3);
  p.xz += gustOffset;
  p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  // Track elevations vary. Both decks wrap around the active camera. // the far deck runs from the ground up
  vec3 tail = p - vel * uShutter;
  vec4 a = projectionMatrix * viewMatrix * vec4(p * units, 1.0);
  vec4 b = projectionMatrix * viewMatrix * vec4(tail * units, 1.0);
  // light: every flood that reaches the drop, strongest when the drop sits
  // between the camera and the light
  vec3 view = normalize(p - uCam + vec3(1e-6));
  vec3 lit = uAmbient * 0.15 + vec3(0.6, 0.7, 0.9) * uFlash * 0.4;
  for (int i = 0; i < 8; i++) {
    if (i >= uLCount) break;
    vec3 delta = lamps[i] - p;
    float d2 = max(dot(delta, delta), 1.);
    vec3 toL = delta * inversesqrt(d2);
    float cone = smoothstep(cones[i], min(.999, cones[i]+.08), dot(-toL, dirs[i]));
    vec3 e = colors[i] * powers[i] * (0.025 + 0.975 * cone) / d2;
    float cosT = dot(view, toL);
    // a drop is a tiny lens: almost all it sends to the camera is light from
    // a lamp right behind it, so rain glows in a cone around each lamp and
    // a drop lit from the side barely registers
    lit += e * (tt_hg(cosT, 0.95) * 2.0 + tt_hg(cosT, 0.75) * 0.3 + tt_hg(cosT, 0.3) * 0.012);
  }
  float dist = length(p - uCam);
  // head and tail on the picture, through the lens (ta.z: how many times
  // larger the picture is there than the scene behind it)
  vec2 sa = a.xy / max(a.w, 1e-3), sb = b.xy / max(b.w, 1e-3);
  // the camera moved during the exposure as well: the tail is where the
  // drop was seen from where the camera was then, so a turning camera tilts
  // and lengthens the streaks (limited like the scene's own motion blur)
  vec4 was = uPrevVP * vec4(tail * units, 1.0);
  if (was.w > 0.05) sb += clamp(was.xy / was.w - sb, -0.08, 0.08);
  vec3 ta = vec3(sa * 0.5 + 0.5, 1.), tb = vec3(sb * 0.5 + 0.5, 1.);
  // a streak too thin to cover a pixel gets wider but fainter, so far rain
  // turns to haze instead of flickering
  float px = max(a.w / units, 0.1);
  float widthPx = (0.0035 * size) / px * uOut.y * projectionMatrix[1][1] * 0.5 * ta.z;
  // drops right in front of the lens are out of focus: wide and faint
  // (1.0: how much of this a headset's eye shows, which is no dome)
  float drawW = max(widthPx, 1.5) + max(0.0, 1.2 - dist) * 34.0 * ta.z * uOut.y / 1080.0 * 1.0;
  // a drop passing a hand's breadth from the dome is a big soft smear
  float nearLens = 1.0 - smoothstep(0.45, 1.2, dist);
  vA = max(clamp(widthPx / drawW, 0.0, 1.0), nearLens * 0.1) * smoothstep(0.25, 0.5, dist) * (1.0 - smoothstep(uFar * 0.8, uFar, dist)) * uRain;
  
  // gusts drive the rain in sheets
  float sheet = tt_noise3(p * 0.16 - uWindTravel * 0.1);
  vA *= 0.06 + 2.6 * smoothstep(0.45, 0.8, sheet);
  // a drop catches the light at a glint, or hardly at all
  vC = lit * size * size * 1.6 * 2.0 * (0.25 + 1.5 * fract(aRnd.w * 91.7 + aRnd.x * 13.3));
  // build the quad on the picture between head and tail
  vec2 pa = ta.xy * 2.0 - 1.0, pb = tb.xy * 2.0 - 1.0;
  vec2 d = (pa - pb) * uOut;
  vec2 dir = dot(d, d) > 1e-6 ? normalize(d) : vec2(0.0, 1.0);
  vec2 nrm = vec2(dir.y, -dir.x); // keeps the quad front-facing
  float side = position.x; // -0.5..0.5
  float along = position.y + 0.5; // 0 tail .. 1 head
  vec2 pos = mix(pb, pa, along) + nrm * side * drawW / uOut * 2.0;
  vU = side * 2.0;
  vL = along;
  float vZ = mix(b.z / max(b.w, 1e-3), a.z / max(a.w, 1e-3), along);
  // streak energy spreads over its length on the sensor
  float len = length((sa - sb) * vec2(1080.0 * (uOut.x/uOut.y), 1080.0));
  vA *= clamp(4.0 / max(len, 1.0), 0.04, 1.0) * 2.0;
  vec4 hit = rainSurfaceProjection * vec4(p*units,1.);
  vec3 rainUv = hit.xyz/hit.w*.5+.5;
  float solid = texture2D(rainSurfaceDepth,rainUv.xy).r;
  if (rainUv.z > solid + .0005) vA=0.;
  if (a.w < 0.05 || b.w < 0.05) vA = 0.0;
 gl_Position = vec4(pos, vZ, 1.);
}`;
export const rainFragment = `
varying float vA, vU, vL;
varying vec3 vC;
void main() {
  float edge = (1.0 - vU*vU) * smoothstep(0.0, 0.3, vL) * (1.0-smoothstep(0.7, 1.0, vL));
  vec3 exposure = max(vC * vA * edge * .07, vec3(0.));
  float peak = max(exposure.r, max(exposure.g, exposure.b));
  gl_FragColor = vec4(exposure / (1. + peak / 1.6), 1.);
}`;
export const waterRipples = `vec2 tt_hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
vec2 tt_ripples(vec2 p, float t) {
  vec2 acc = vec2(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float sc = layer == 0 ? 1.0 : 1.7;
    vec2 q = p * sc + float(layer) * 7.3;
    vec2 cell = floor(q);
    for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      vec2 h = tt_hash22(c);
      float phase = fract(t * 1.3 + h.x * 7.0);
      vec2 d = q - (c + h);
      float r = length(d);
      float ring = phase * 1.1;
      float radialOffset = (r - ring) * 9.0;
      float w = exp(-radialOffset * radialOffset) * (1.0 - phase) * (1.0 - phase);
      acc += (r > 1e-4 ? d / r : vec2(0.0)) * w * sin((r - ring) * 40.0);
    }
  }
  return acc * 0.5;
}`;
