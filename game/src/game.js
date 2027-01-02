// Keep keyboard and touch state separate from analog controls so unplugging
// a controller releases every axis on the next frame.
export function driveInput(keys, pads){
  for(const pad of pads||[]){
    if(!pad || pad.mapping!=='standard'||!pad.connected)continue;
    const raw=pad.axes[0]||0;
    const axis=Math.sign(raw)*Math.max(0,(Math.abs(raw)-.07)/.93);
    const trigger=i=>Math.max(0,((pad.buttons[i]?.value||0)-.025)/.975);
    const gas=trigger(7),brake=trigger(6),hand=pad.buttons[0]?.pressed;
    const clutch=pad.buttons[4]?.pressed;
    if(!axis&&!gas&&!brake&&!hand&&!clutch)continue;
    return {...keys,steering:keys.left||keys.right?undefined:axis,
      up:keys.up||gas,down:keys.down||brake,eBrake:keys.eBrake||hand,clutch:keys.clutch||clutch};
  }
  return keys;
}

import {modes,countSkill,countBank} from './championship.js';
import { rewardBank, turboLevel } from './progression.js';
import { stepCar, makeCar, DRIFT_DEFAULTS, rearWheelEffectPoints } from './physics.js';
import { DriftScore, normalizeZone } from './scoring.js';
import { medalFor } from './missions.js';
import { captureRenderPose } from './motion95.js';
import { looseSurfaceAt } from './ground95.js';

export const WORLD = 4096;
const MAP_RES = 2048;
const ROAD_RES = 1024;

// ---- barrier (wall collision) tuning: separate data layer derived from the
// road mask, NOT from the visual meshes (see sim-doc). The wall stands
// WALL_OFF world units beyond the road edge; the car body is probed at nose
// and tail so it stops AT the fence instead of driving through it.
const COL_N = 256;            // collision grid (COL_N x COL_N over WORLD)
// Scaled to the smaller 34u visual car (was tuned for the 50u body): probes
// sit at the bumpers of the visible model so it stops AT the fence instead
// of floating short of it.
const WALL_OFF = 32;          // grass apron between road edge and wall
const PROBE_R = 8.3;          // body radius at each probe point (~8% smaller
// than the visual model: forgiving wall-tap hitbox, slides fit close)
const PROBE_F = 15, PROBE_B = 12; // nose / tail probe offsets from center
const WALL_WIPE = 3.25;          // head-on impact speed that wipes the combo (like a spin)
const WALL_SCRAPE = 1.5;      // impact speed that counts as a scrape
const WALL_TAP_BAND = 14;     // rear-bumper proximity trigger volume (wu) OUTSIDE
// solid contact: taps score, never crash. Separate from the solid collider.
const WALL_TAP_PTS = 150;     // combo points per clean wall tap
const WALL_TAP_CD = 120;      // tap cooldown (sim frames, ~2s)
// ---- solo ghost (personal-best replay) + fence colliders ----
const GHOST_RATE = 3;         // record every N physics steps (~20Hz); playback lerps per-step
const GHOST_MAX = 2400;       // cap: 120s of timed running
const FENCE_R = 13.3;           // fence body radius: probe body (8.3) + rail margin (5)
const FENCE_CELL = 100;       // spatial hash cell for fence points
const FENCE_DEFER_R = 40;     // near a modeled rail, the rail owns the wall (mask is backstop only)
// ---- owner red fence lines (all tracks' collision walls) ----
const RED_N = 256;            // allowed-region raster (RED_N x RED_N over WORLD)
const RED_LIM = 8.3;            // probe-center leeway past the traced line (= body radius: bumper touches the line)

export class Game {
  constructor(canvas, miniCanvas, sheetImg, sprites, carImg, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.mini = miniCanvas;
    this.miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
    this.sheet = sheetImg; this.sprites = sprites; this.carImg = carImg;
    this.audio = audio;
    this.input = { up: false, down: false, left: false, right: false, eBrake: false, clutch: false };
    this.edges=[];
    this.frameTimes=new Float32Array(300);
    this.frameTicks=new Uint8Array(300);
    this.frameCount=0;
    this.params = { ...DRIFT_DEFAULTS, zoom: 0.55 };
    this.car = makeCar(WORLD / 2, WORLD / 2);
    this.score = new DriftScore(this.params.maxSpeed);
    this.zones = [];
    this.startPose = null;
    this.mode = 'freeroam';
    this.mission = null; // active mission def (mission mode only)
    this.missionDone = false; // run already ended (fail/finish fired once)
    this.onMissionEnd = null; // ({ok, reason, score, medal}) — set by main.js
    this.running = false;
    this.paused = false;
    this.countdown = null;
    this.arcadeLeft = 60;
    this.mapCv = document.createElement('canvas');
    this.roadCv = document.createElement('canvas');
    this.roadCtx = null;
    this.art = {}; this.artPending = {}; // url -> Image / pending flag
    this.tire = []; this.smoke = [];
    this.feed = []; // HUD score-event feed (fixed position, like the original)
    // Per-track car scale (tracks.js carScale): the cartoon circuits run
    // much narrower roads than the 34u car was tuned for, so the visual
    // model AND these collision probes shrink together there. Speeds, tune
    // and the Rapier chassis are untouched. Installed in setTrack.
    this.carScale = 1;
    this.probeF = PROBE_F; this.probeB = PROBE_B; this.probeR = PROBE_R;
    this.fenceR = FENCE_R; this.redLim = RED_LIM;
    this.wallWipe = WALL_WIPE; this.wallScrape = WALL_SCRAPE;
    this.wallTapBand = WALL_TAP_BAND; this.wallContactMin = 0.5; this.ghostRadius = 24;
    this.collide = null; // barrier grid {n, cell, dist} built from road mask
    this.redWall = null; // owner-fence grid {n, cell, dist}: 0 inside corridor, grows outside
    this.wallCd = 0; // throttle for scrape feed events (sim frames)
    this.tapCd = 0; // throttle for wall-tap proximity bonus (sim frames)
    this.ghostCd = 0; // throttle for rival-bump feed events (sim frames)
    this.fences = null; // [[x,y]...] world XZ of visible fence/rail lines
    this.fenceGrid = null; // Map "cx,cz" -> int[] indices into fences
    this.soloReplay = null; // [[x,y,a]...] personal-best recording (20Hz new, 10Hz legacy)
    this.soloIdx = 0; // playback cursor
    this.soloGhost = null; // {x,y,a,name,car,color} current replay pose (visual only)
    this.recording = null; // [[x,y,a]...] run being recorded now (timed modes)
    this.stepCount = 0;
    this.onHud = null; this.onGameOver = null;
    this.acc = 0; this.last = 0; this.fps = 60;
    this.renderPose = captureRenderPose(this.car);
    this.prevPose = this.renderPose; // preceding completed physics tick
    this.sampleTick = 0; this.onRoadCache = true;
    this.hudTick = 0;
    this.raf = 0;
    this._loop = this._loop.bind(this);
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    document.addEventListener?.('visibilitychange', () => {
      // A background tab may receive no animation callbacks at all.
      this.last = performance.now();
      this.clearControls();
    });
    this.resize();
  }
  resize() {
    // 3D-only game: the 2D canvas is never shown while view3d owns the frame.
    // Keep it at 16px so a hidden fullscreen buffer doesn't eat phone memory.
    if (this.view3d && this.canvas.hidden) {
      this.canvas.width = 16; this.canvas.height = 16;
      this.dpr = 1;
      return;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.dpr = dpr;
  }
  spriteById(id) {
    const s = this.sprites;
    for (const c of s.circuits) if (c.id === id) return c;
    for (const c of s.pieces) if (c.id === id) return c;
    for (const c of s.plants) if (c.id === id) return c;
    return null;
  }
  addArt(url, img) {
    this.art[url] = img;
    delete this.artPending[url];
    if (this.track && ((this.track.items || []).some(i => i.kind === 'photo' && i.url === url) || (this.track.roadMask && this.track.roadMask.url === url))) this.renderMap();
  }
  ensureArt(url) {
    const have = this.art[url];
    if ((have && have.complete && have.naturalWidth) || this.artPending[url]) return;
    this.artPending[url] = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => this.addArt(url, img);
    img.onerror = () => { delete this.artPending[url]; };
    img.src = url;
  }
  artNeeded() {
    if ((this.track.items || []).some(i => i.kind === 'photo' && !(this.art[i.url] && this.art[i.url].complete && this.art[i.url].naturalWidth))) return true;
    const rm = this.track.roadMask;
    if (rm && rm.url && !(this.art[rm.url] && this.art[rm.url].complete && this.art[rm.url].naturalWidth)) return true;
    return false;
  }
  setTrack(t) {
    this.track = t;
    // Build the authored sand mask before the road collision fields (including
    // asynchronous art loads). The sand is an allowed surface, not a wall.
    this.buildSand();
    // Shrink the car (model + probes + 2D sprite) on narrow cartoon tracks.
    // Must run before resetCar below (spawn uses the probe radius).
    const cs = (t && t.carScale) || 1;
    this.carScale = cs;
    this.probeF = PROBE_F * cs; this.probeB = PROBE_B * cs; this.probeR = PROBE_R * cs;
    // Keep legacy rail margin on established tracks; Mt's GLB is uniformly
    // smaller in world space, so its complete contact radius scales together.
    this.fenceR = t && t.physicsScale ? FENCE_R * cs : PROBE_R * cs + (FENCE_R - PROBE_R);
    this.redLim = RED_LIM * cs;
    // Mt. Drift's GLB has a different world-units-per-meter ratio. Physics
    // velocities are in those world units, so collision impact thresholds
    // and proximity volumes follow that scale while all legacy tracks retain
    // their established tuning.
    const worldScale = t && t.physicsScale ? t.physicsScale / 8 : 1;
    this.wallWipe = WALL_WIPE * worldScale;
    this.wallScrape = WALL_SCRAPE * worldScale;
    this.wallContactMin = 0.5 * worldScale;
    this.wallTapBand = WALL_TAP_BAND * (t && t.physicsScale ? cs : 1);
    this.ghostRadius = 24 * (t && t.physicsScale ? cs : 1);
    this.zones = (t.zones || t.clips || []).map((z, i) => normalizeZone(z, i));
    this.startPose = t.start ? { ...t.start } : null;
    for (const it of (t.items || [])) if (it.kind === 'photo' && it.url) this.ensureArt(it.url);
    if (t.roadMask && t.roadMask.url) this.ensureArt(t.roadMask.url);
    this.renderMap();
    // New track: drop the previous track's fence colliders + solo replay.
    // drive() installs the fresh set right after the mesh loads.
    this.fences = null; this.fenceGrid = null;
    this.mission = null; this.missionDone = false;
    this.soloReplay = null; this.soloIdx = 0; this.soloGhost = null;
    this.recording = null;
    this.buildRedWalls();
    // Nudge a zone only if it doesn't overlap drivable road at all (custom
    // tracks). Baked stock zones already hug the outer edge — leave them alone.
    const roadNear = (x, y, rad) => {
      for (let a = 0; a < 12; a++) {
        const th = (a / 12) * Math.PI * 2;
        for (const rr of [0.3, 0.6, 0.9]) {
          const sx = x + Math.cos(th) * rad * rr, sy = y + Math.sin(th) * rad * rr;
          if (sx < 0 || sy < 0 || sx >= WORLD || sy >= WORLD) continue;
          if (this.sampleRoad(sx, sy)) return true;
        }
      }
      return false;
    };
    const ptsOf = (z) => (z.kind === 'poly' ? z.poly : z.pts);
    for (const z of this.zones) {
      const pts = ptsOf(z);
      let hits = 0;
      for (const p of pts) if (roadNear(p[0], p[1], z.kind === 'poly' ? 60 : (z.w || 44))) hits++;
      if (hits * 2 < pts.length) {
        // translate whole zone toward nearest road (search offsets)
        let moved = false;
        for (let r = 30; r <= 700 && !moved; r += 30) {
          for (let a = 0; a < 16 && !moved; a++) {
            const th = (a / 16) * Math.PI * 2, dx = Math.cos(th) * r, dy = Math.sin(th) * r;
            let ok = 0;
            for (const p of pts) if (roadNear(p[0] + dx, p[1] + dy, z.kind === 'poly' ? 60 : (z.w || 44))) ok++;
            if (ok * 2 >= pts.length) {
              for (const p of pts) { p[0] += Math.round(dx); p[1] += Math.round(dy); }
              if (z.cx !== undefined) { z.cx += Math.round(dx); z.cy += Math.round(dy); }
              moved = true;
            }
          }
        }
      }
    }
    this.resetCar();
    this.score = new DriftScore(this.params.maxSpeed);
    this.tire = []; this.smoke = [];
    this.feed = [];
  }
  renderMap() {
    const t = this.track;
    this.mapCv.width = MAP_RES; this.mapCv.height = MAP_RES;
    const mctx = this.mapCv.getContext('2d');
    const k = MAP_RES / WORLD;
    // grass base: dark green with subtle noise checker
    const g = mctx.createLinearGradient(0, 0, MAP_RES, MAP_RES);
    g.addColorStop(0, '#1d3018'); g.addColorStop(0.5, '#223a1d'); g.addColorStop(1, '#1a2b17');
    mctx.fillStyle = g; mctx.fillRect(0, 0, MAP_RES, MAP_RES);
    // mow stripes
    mctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 16; i += 2) mctx.fillRect(0, (i / 16) * MAP_RES, MAP_RES, MAP_RES / 16);

    this.roadCv.width = ROAD_RES; this.roadCv.height = ROAD_RES;
    this.roadCtx = this.roadCv.getContext('2d', { willReadFrequently: true });
    this.roadCtx.clearRect(0, 0, ROAD_RES, ROAD_RES);
    const rk = ROAD_RES / WORLD;

    const drawItem = (ctx, kk) => {
      for (const it of (t.items || [])) {
        if (it.kind === 'photo') {
          // Mask-driven track: the visual art is full-bleed
          // with no transparency, so it must NEVER touch the road layer —
          // the mask alone defines road.
          if (ctx === this.roadCtx && t.roadMask) continue;
          const img = this.art[it.url];
          if (img && img.complete && img.naturalWidth) {
            ctx.save();
            ctx.translate(it.x * kk, it.y * kk);
            ctx.rotate((it.rot || 0) * Math.PI / 180);
            const sc = (it.scale || 1) * kk;
            const pw = img.naturalWidth * sc, ph = img.naturalHeight * sc;
            try { ctx.drawImage(img, -pw / 2, -ph / 2, pw, ph); } catch {}
            ctx.restore();
          }
          continue;
        }
        const sp = this.spriteById(it.sprite || it.spriteId);
        if (!sp) continue;
        const isRoad = it.kind !== 'plant' && it.kind !== 'decor';
        if (ctx === this.roadCtx && !isRoad) continue;
        ctx.save();
        ctx.translate(it.x * kk, it.y * kk);
        ctx.rotate((it.rot || 0) * Math.PI / 180);
        const sc = (it.scale || 1) * kk;
        ctx.scale(sc, sc);
        if (it.flip) ctx.scale(-1, 1);
        try { ctx.drawImage(this.sheet, sp.x, sp.y, sp.w, sp.h, -sp.w / 2, -sp.h / 2, sp.w, sp.h); } catch {}
        ctx.restore();
      }
    };
    drawItem(this.roadCtx, rk);
    drawItem(mctx, k);
    // Optional separate road mask (mask-driven tracks): the visual art is a full-bleed
    // render with no transparency, so drive the road/scoring/collision layers
    // from the mask image instead (white = road). Same rect transform as a
    // photo item.
    const rm = t.roadMask;
    if (rm && rm.url) {
      const mimg = this.art[rm.url];
      if (mimg && mimg.complete && mimg.naturalWidth) {
        this.roadCtx.save();
        this.roadCtx.translate(rm.x * rk, rm.y * rk);
        this.roadCtx.rotate((rm.rot || 0) * Math.PI / 180);
        const msc = (rm.scale || 1) * rk;
        const mw = mimg.naturalWidth * msc, mh = mimg.naturalHeight * msc;
        try { this.roadCtx.drawImage(mimg, -mw / 2, -mh / 2, mw, mh); } catch {}
        this.roadCtx.restore();
        // knock out dark (non-road) pixels -> transparent
        try {
          const id = this.roadCtx.getImageData(0, 0, ROAD_RES, ROAD_RES);
          const dd = id.data;
          for (let i = 0; i < dd.length; i += 4) {
            if (dd[i] < 128) dd[i + 3] = 0; else dd[i + 3] = 255;
          }
          this.roadCtx.putImageData(id, 0, 0);
        } catch {}
      }
    }
    try {
      if(t.local){t.paint(mctx,k);t.paint(this.roadCtx,rk)}
      this.roadData = this.roadCtx.getImageData(0, 0, ROAD_RES, ROAD_RES);
    } catch { this.roadData = null; }
    this.buildCollision();
  }
  buildCollision() {
    // Barrier layer: distance-to-road field on a coarse grid, from the same
    // road mask that drives scoring. Two-pass chamfer distance; walls stand
    // WALL_OFF beyond the road edge. Null = no barriers (loading).
    this.collide = null;
    if (!this.roadData) return;
    const n = COL_N, cell = WORLD / n;
    const road = new Uint8Array(n * n);
    const dd = this.roadData.data, step = ROAD_RES / n;
    let count = 0;
    for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
      // OR over the block so thin road pixels always register
      let r = 0;
      const y0 = Math.floor(cy * step), y1 = Math.min(ROAD_RES - 1, Math.floor((cy + 1) * step));
      const x0 = Math.floor(cx * step), x1 = Math.min(ROAD_RES - 1, Math.floor((cx + 1) * step));
      for (let y = y0; y <= y1 && !r; y += 2) for (let x = x0; x <= x1; x += 2) {
        if (dd[(y * ROAD_RES + x) * 4 + 3] > 24) r = 1;
      }
      // Union the authored sand surface with the drivable mask. Physical
      // rail contacts remain independent and are not disabled on sand.
      if (!r && this.sandAt((cx + 0.5) * cell, (cy + 0.5) * cell)) r = 1;
      road[cy * n + cx] = r;
      count += r;
    }
    if (count < 100) return; // no meaningful road yet — stay open
    const INF = 1e9, dist = new Float32Array(n * n).fill(INF);
    for (let i = 0; i < n * n; i++) if (road[i]) dist[i] = 0;
    const D = Math.SQRT2;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (x > 0) dist[i] = Math.min(dist[i], dist[i - 1] + 1);
      if (y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x] + 1);
      if (x > 0 && y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x - 1] + D);
      if (x < n - 1 && y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x + 1] + D);
    }
    for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) {
      const i = y * n + x;
      if (x < n - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1);
      if (y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x] + 1);
      if (x < n - 1 && y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x + 1] + D);
      if (x > 0 && y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x - 1] + D);
    }
    for (let i = 0; i < n * n; i++) dist[i] *= cell;
    this.collide = { n, cell, dist };
  }
  distAt(x, y) {
    if(this.track?.local)return Math.max(0,this.track.edge(x,y));
    const C = this.collide;
    if (!C) return 0;
    const gx = Math.max(0, Math.min(C.n - 1.001, (x / WORLD) * C.n - 0.5));
    const gz = Math.max(0, Math.min(C.n - 1.001, (y / WORLD) * C.n - 0.5));
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const v = C.dist, n = C.n;
    const a = v[iz * n + ix], b = v[iz * n + ix + 1];
    const c = v[(iz + 1) * n + ix], d = v[(iz + 1) * n + ix + 1];
    return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
  }
  buildRedWalls() {
    // Owner-drawn fence lines (all tracks): rasterize the wall
    // loops with evenodd fill (outer loop minus infield holes = the
    // allowed corridor) and build a distance-outside field: 0 inside the
    // corridor, growing outside. Null = this track has no red walls.
    this.redWall = null;
    const loops = this.track && this.track.walls;
    if (!loops || !loops.length) return;
    try {
      const n = RED_N, k = n / WORLD;
      const cnv = document.createElement('canvas');
      cnv.width = n; cnv.height = n;
      const c = cnv.getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#000'; c.fillRect(0, 0, n, n);
      c.fillStyle = '#fff';
      c.beginPath();
      for (const loop of loops) {
        loop.forEach((p, i) => i ? c.lineTo(p[0] * k, p[1] * k) : c.moveTo(p[0] * k, p[1] * k));
        c.closePath();
      }
      c.fill('evenodd');
      const dd = c.getImageData(0, 0, n, n).data;
      const cell = WORLD / n;
      const ok = new Uint8Array(n * n);
      let count = 0;
      for (let i = 0; i < n * n; i++) {
        if (dd[i * 4] > 128 || this.sandAt((i % n + 0.5) * cell, (Math.floor(i / n) + 0.5) * cell)) {
          ok[i] = 1; count++;
        }
      }
      if (count < 100) return; // degenerate — stay open, mask wall still stands
      const INF = 1e9, dist = new Float32Array(n * n).fill(INF);
      for (let i = 0; i < n * n; i++) if (ok[i]) dist[i] = 0;
      const D = Math.SQRT2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = y * n + x;
        if (x > 0) dist[i] = Math.min(dist[i], dist[i - 1] + 1);
        if (y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x] + 1);
        if (x > 0 && y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x - 1] + D);
        if (x < n - 1 && y > 0) dist[i] = Math.min(dist[i], dist[(y - 1) * n + x + 1] + D);
      }
      for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) {
        const i = y * n + x;
        if (x < n - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1);
        if (y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x] + 1);
        if (x < n - 1 && y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x + 1] + D);
        if (x > 0 && y < n - 1) dist[i] = Math.min(dist[i], dist[(y + 1) * n + x - 1] + D);
      }
      for (let i = 0; i < n * n; i++) dist[i] *= cell;
      this.redWall = { n, cell, dist };
    } catch { this.redWall = null; }
  }
  redDistAt(x, y) {
    // 0 inside the allowed corridor, growing outside it. Null wall = 0.
    const C = this.redWall;
    if (!C) return 0;
    const gx = Math.max(0, Math.min(C.n - 1.001, (x / WORLD) * C.n - 0.5));
    const gz = Math.max(0, Math.min(C.n - 1.001, (y / WORLD) * C.n - 0.5));
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const v = C.dist, n = C.n;
    const a = v[iz * n + ix], b = v[iz * n + ix + 1];
    const c = v[(iz + 1) * n + ix], d = v[(iz + 1) * n + ix + 1];
    return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
  }
  buildSand() {
    // Mt.Drift sand bowl: slower-surface raster from track.sand polys.
    // Null = this track has no sand (every other track).
    this.sandGrid = null;
    const loops = this.track?.id === 'mtdrift' ? this.track.sand : null;
    if (!loops || !loops.length) return;
    try {
      const n = 256, k = n / WORLD;
      const cnv = document.createElement('canvas');
      cnv.width = n; cnv.height = n;
      const c = cnv.getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#000'; c.fillRect(0, 0, n, n);
      c.fillStyle = '#fff';
      c.beginPath();
      for (const loop of loops) {
        loop.forEach((p, i) => i ? c.lineTo(p[0] * k, p[1] * k) : c.moveTo(p[0] * k, p[1] * k));
        c.closePath();
      }
      c.fill('evenodd');
      const dd = c.getImageData(0, 0, n, n).data;
      const g = new Uint8Array(n * n);
      for (let i = 0; i < n * n; i++) g[i] = dd[i * 4] > 128 ? 1 : 0;
      this.sandGrid = { n, g };
    } catch { this.sandGrid = null; }
  }
  sandAt(x, y) {
    const S = this.sandGrid;
    if (!S || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= WORLD || y >= WORLD) return false;
    const ix = Math.max(0, Math.min(S.n - 1, Math.floor(x / WORLD * S.n)));
    const iy = Math.max(0, Math.min(S.n - 1, Math.floor(y / WORLD * S.n)));
    return !!S.g[iy * S.n + ix];
  }
  isTimed() { return !!modes[this.mode]?.seconds; }
  setFences(points) {
    // Visible-fence colliders from the 3D mesh (world XZ pairs).
    // Spatial-hashed so per-step queries stay cheap.
    if (!points || !points.length) { this.fences = null; this.fenceGrid = null; return; }
    const pts = [];
    for (let i = 0; i < points.length && pts.length < (this.track?.local?16000:4000); i++) {
      const p = points[i];
      const x = Array.isArray(p) ? +p[0] : +p.x, y = Array.isArray(p) ? +p[1] : +p.y;
      if (!isFinite(x) || !isFinite(y)) continue;
      if (!this.track?.local && (x < -500 || y < -500 || x > WORLD + 500 || y > WORLD + 500)) continue;
      // Optional per-point collision radius (small obstacle dots from the 3D
      // mesh pass carry theirs; rails use the uniform fenceR below).
      const pr = Array.isArray(p) && isFinite(+p[2]) ? Math.max(2, Math.min(30, +p[2])) : 0;
      pts.push(pr ? [Math.round(x), Math.round(y), pr] : [Math.round(x), Math.round(y)]);
    }
    this.fences = pts;
    const g = new Map();
    for (let i = 0; i < pts.length; i++) {
      const k = Math.floor(pts[i][0] / FENCE_CELL) + ',' + Math.floor(pts[i][1] / FENCE_CELL);
      let a = g.get(k);
      if (!a) { a = []; g.set(k, a); }
      a.push(i);
    }
    this.fenceGrid = g;
  }
  setMission(m) {
    // Point-to-point license: spawn at the mission's start, finish circle set.
    // resetCar snaps the spawn onto drivable road (grass-safe).
    this.mission = m || null;
    this.missionDone = false;
    if (m && m.spawn) this.startPose = { x: m.spawn.x, y: m.spawn.y, angle: m.spawn.angle || 0 };
  }
  restartMission() {
    // Back to the mission spawn with a fresh run (pause/fail Restart).
    this.missionDone = false;
    this.resetCar();
    this.countdown = 3.2;
    this.paused = false;
    this.last = performance.now(); this.acc = 0;
  }
  setSoloReplay(samples, meta) {    if (!samples || !samples.length) { this.soloReplay = null; this.soloGhost = null; this.soloIdx = 0; this.soloRate = GHOST_RATE; return; }
    this.soloReplay = samples;
    this.soloIdx = 0;
    // Legacy ghosts were recorded at 10Hz (every 6 steps); new ones carry
    // their rate in meta. Playback divides stepCount by this rate.
    this.soloRate = (meta && Number(meta.rate) > 0) ? Number(meta.rate) : 6;
    this.soloMeta = meta || null;
    this.soloGhost = null;
  }
  fenceDistAt(px, py, r) {
    // Min distance to any fence point within r (uses the spatial hash).
    // Null = no modeled rail nearby.
    const F = this.fences, G = this.fenceGrid;
    if (!F || !F.length || !G) return null;
    const cx = Math.floor(px / FENCE_CELL), cz = Math.floor(py / FENCE_CELL);
    const cr = Math.ceil(r / FENCE_CELL);
    let bd = r;
    for (let oz = -cr; oz <= cr; oz++) for (let ox = -cr; ox <= cr; ox++) {
      const a = G.get((cx + ox) + ',' + (cz + oz));
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const p = F[a[k]];
        const d = Math.hypot(px - p[0], py - p[1]);
        if (d < bd) bd = d;
      }
    }
    return bd >= r ? null : bd;
  }
  fenceHitAt(px, py) {
    // Nearest fence point within FENCE_R. Returns {d,nx,ny} or null.
    const F = this.fences, G = this.fenceGrid;
    if (!F || !F.length || !G) return null;
    const cx = Math.floor(px / FENCE_CELL), cz = Math.floor(py / FENCE_CELL);
    let best = null, bd = Infinity;
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
      const a = G.get((cx + ox) + ',' + (cz + oz));
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const p = F[a[k]];
        const Rq = p.length > 2 ? p[2] : this.fenceR;
        const dx = px - p[0], dy = py - p[1];
        const d = Math.hypot(dx, dy);
        if (d < Rq && d > 1e-4 && d < bd) { bd = d; best = p; }
      }
    }
    if (!best) return null;
    const dx = px - best[0], dy = py - best[1];
    const l = Math.hypot(dx, dy) || 1;
    return { d: bd, nx: dx / l, ny: dy / l };
  }
 fencePlaneAt(px, py) {
    // Seamless rail wall: fit a LOCAL LINE through the rail points on the
    // probe's side and collide with that plane (distance + normal), not
    // with individual points. Point-distance walls are scalloped (posts on
    // a 16u grid read as a row of circles), so a grind along the rail
    // pumps the car in/out every post — the kick. A plane fit is flat, so
    // the car scrapes instead of bouncing. Points past the line's extent
    // (rail ends) and round blobs (tyre stacks/cones) fall back to the
    // nearest-post circle, which is the correct shape there.
    // Returns {d,nx,ny} (wall->car) or null.
    const F = this.fences, G = this.fenceGrid;
    if (!F || !F.length || !G) return null;
    const R = this.fenceR, WIN = 56;
    const cx = Math.floor(px / FENCE_CELL), cz = Math.floor(py / FENCE_CELL);
    const cr = Math.max(1, Math.ceil(WIN / FENCE_CELL));
    let bx = 0, by = 0, bd = Infinity, br = 0;
    const near = [];
    for (let oz = -cr; oz <= cr; oz++) for (let ox = -cr; ox <= cr; ox++) {
      const a = G.get((cx + ox) + ',' + (cz + oz));
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const p = F[a[k]];
        const dx = px - p[0], dy = py - p[1];
        const d = Math.hypot(dx, dy);
        if (d > WIN || d < 1e-4) continue;
        const prq = p.length > 2 ? p[2] : R;
        near.push([p[0], p[1], d, dx, dy, prq]);
        if (d < bd) { bd = d; bx = p[0]; by = p[1]; br = prq; }
      }
    }
    if (!near.length || !isFinite(bd)) return null;
    // NOTE: no bd-vs-R gate here on purpose. Posts on diagonal rails sit
    // ~22u apart (16u grid), so the nearest POST can be out of reach while
    // the rail PLANE is well inside it — gating on bd tunnels through
    // diagonal walls. Each path below applies its own R check.
    // Same-side filter: points from the OPPOSITE rail cancel the blend and
    // the normalized residue whips the normal around — another kick.
    const nx0 = (px - bx) / (bd || 1), ny0 = (py - by) / (bd || 1);
    // Same-side, same-wall filter: the cosine drops the opposite rail
    // (it sits behind the probe, cos < 0), the distance gate drops rails
    // further out on converging walls. Both rails of a parallel pair fit
    // the same tangent anyway, so keeping the far one is harmless there.
    const kept = [];
    for (const q of near) {
      const cos = (q[3] * nx0 + q[4] * ny0) / (q[2] || 1);
      if (cos > 0.25 && q[2] < bd + 16) kept.push(q);
    }
    if (kept.length < 3) {
      // Sparse phase (diagonal rails: only the two straddling posts
      // survive): collide with the SEGMENT between the nearest post and its
      // most along-wall neighbor. Point-to-segment is exact for straight
      // rails and degenerates to the post circle past the rail's end.
      // The partner must lie mostly ALONGSIDE the wall (|perp| vs the
      // contact normal), never across the road — that rejects the
      // opposite rail on narrow tracks.
      // Partner hunt: the neighbor the probe sits BETWEEN (projection
      // interior to the segment), most centered wins. A behind-the-probe
      // neighbor would clamp back to the post circle (radial pop); a
      // cross-road neighbor fails the alongside test (opposite rail owns
      // its own probes). Past the rail's end nothing covers the probe, so
      // the post circle below stands as the end cap.
      let P = null, bestScore = Infinity;
      for (const q of near) {
        if (q[0] === bx && q[1] === by) continue;
        const cos = (q[3] * nx0 + q[4] * ny0) / (q[2] || 1);
        // Spacing gate (no cosine test): a deep probe sits almost ON the
        // rail, so the other straddling post reads cos ~ -1 and any cosine
        // gate drops it. Rail neighbors are identified by SPACING instead:
        // adjacent posts sit <= 22.6u apart (16u grid diagonal), while the
        // opposite rail is a road-width away. The alongside + coverage
        // tests below reject cross-road pairs.
        if (q[2] > bd + 30) continue;
        const vx = q[0] - bx, vy = q[1] - by, vl = Math.hypot(vx, vy);
        if (vl > 23.5 || vl < 4) continue;
        // Alongside test: the partner must run ALONG the wall, not across
        // the road. 0.35 keeps deep straddlers (perp ~0.40+) while the
        // spacing gate above already excludes the opposite rail.
        if (Math.abs(vx * ny0 - vy * nx0) / vl <= 0.35) continue;
        const tt0 = ((px - bx) * vx + (py - by) * vy) / (vl * vl);
        if (tt0 < 0 || tt0 > 1) continue;
        const score = Math.abs(tt0 - 0.5);
        if (score < bestScore) { bestScore = score; P = q; }
      }
      if (P) {
        const abx = P[0] - bx, aby = P[1] - by;
        const len2 = abx * abx + aby * aby;
        let tt = len2 > 1e-9 ? ((px - bx) * abx + (py - by) * aby) / len2 : 0;
        tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const qx = bx + abx * tt, qy = by + aby * tt;
        const dx = px - qx, dy = py - qy, dl = Math.hypot(dx, dy);
        // Small-dot pairs (cones/posts) collide small; rail segments keep R.
        const Rseg = Math.max(R, br || 0, P[5] || 0);
        if (dl > Rseg || dl < 1e-4) return bd > (br || R) ? null : { d: bd, nx: nx0, ny: ny0 };
        return { d: dl, nx: dx / dl, ny: dy / dl };
      }
      return bd > (br || R) ? null : { d: bd, nx: nx0, ny: ny0 };
    }
    // Weighted centroid + covariance (PCA): the rail's local tangent is the
    // principal axis of its posts.
    let wsum = 0, mx = 0, my = 0;
    for (const q of kept) { const w = (WIN - q[2]) / WIN; wsum += w; mx += q[0] * w; my += q[1] * w; }
    if (!(wsum > 1e-6)) return bd > R ? null : { d: bd, nx: nx0, ny: ny0 };
    mx /= wsum; my /= wsum;
    let sxx = 0, sxy = 0, syy = 0;
    for (const q of kept) {
      const w = (WIN - q[2]) / WIN, dx = q[0] - mx, dy = q[1] - my;
      sxx += w * dx * dx; sxy += w * dx * dy; syy += w * dy * dy;
    }
    const tr = sxx + syy;
    if (!(tr > 1e-6)) return bd > R ? null : { d: bd, nx: nx0, ny: ny0 };
    const det = sxx * syy - sxy * sxy;
    const disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
    const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
    if (!(l1 > 1e-9)) return bd > R ? null : { d: bd, nx: nx0, ny: ny0 };
    if (l2 / l1 > 0.35) return bd > R ? null : { d: bd, nx: nx0, ny: ny0 }; // blob: post circle is right
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const tx = Math.cos(ang), ty = Math.sin(ang);
    // Don't extend the line past the rail's ends: outside the posts'
    // tangent extent the wall doesn't exist (nearest-post circle instead).
    let tmin = Infinity, tmax = -Infinity;
    for (const q of kept) {
      const t = (q[0] - mx) * tx + (q[1] - my) * ty;
      if (t < tmin) tmin = t; if (t > tmax) tmax = t;
    }
    const tp = (px - mx) * tx + (py - my) * ty;
    if (tp < tmin - R || tp > tmax + R) return bd > R ? null : { d: bd, nx: nx0, ny: ny0 };
    let nx = -ty, ny = tx;
    if ((px - mx) * nx + (py - my) * ny < 0) { nx = -nx; ny = -ny; }
    const dist = Math.abs((px - mx) * nx + (py - my) * ny);
    return dist > R ? null : { d: dist, nx, ny };
  }
  wallTapGap(car) {
    // Clean-air distance from the rear bumper to SOLID wall contact (>0 =
    // no touch). Separate trigger volume from the solid colliders: the tail
    // probe swings widest in a drift, so it owns the tap. Rails ONLY: the
    // fence point cloud gives true interior distance, while the mask/red
    // distance fields read 0 everywhere inside (no proximity measurable)
    // and the mask apron isn't a visible wall anyway. Infinity = no rail
    // nearby.
    const th = ((car.angle || 0) + (car.driftAngle || 0)) * Math.PI / 180;
    const nx = Math.sin(th), ny = -Math.cos(th);
    const pts = [
      [car.xPos - nx * this.probeB, car.yPos - ny * this.probeB],
      [car.xPos, car.yPos],
    ];
    let gap = Infinity;
    const F = this.fences, G = this.fenceGrid;
    if (F && F.length && G) {
      for (const [px, py] of pts) {
        const d = this.fenceDistAt(px, py, this.fenceR + this.wallTapBand);
        if (d !== null) gap = Math.min(gap, d - this.fenceR);
      }
    }
    return gap;
  }
  camBlocked(x, z) {
    // Presentation-only read of the VISIBLE rails for the chase camera: true
    // when a camera eye at (x,z) would sit inside a fence rail. Gameplay-only
    // walls (mask apron, owner red corridor) are deliberately NOT checked —
    // they are invisible, and pulling the eye in for them parks the camera
    // 3 m behind the car (on the trunk) on every narrow track. The Rapier
    // castRay in frameRig covers real mesh walls/terrain; this covers rails.
    // Never mutates.
    try {
      if (this.fenceHitAt && this.fenceHitAt(x, z)) return true;
      return false;
    } catch { return false; }
  }
  resolveWalls(car) {
    // Post-step positional constraint (physics.js untouched): probe nose,
    // tail AND center against the barrier layer AND the visible-fence rail
    // line, push out, bleed speed. Returns impact speed (0 = no contact).
    // The center probe closes the mid-body gap (nose+tail alone let a
    // sideways slide poke its door through a rail between the two probes).
    // Walls are ZERO restitution / ZERO friction: the push is exact
    // depenetration (no +1 pop), velocity loses only its wall-normal
    // component, the tangential slide is kept whole — a shallow grind keeps
    // momentum and a head-on hit still stops the car without rebounding.
    // `hit` is the wall-normal (into) speed, so impact angle alone sets
    // scrape vs wipe. One pass, pushes accumulated and applied once: the old
    // 3-iteration loop re-pushed every probe with overshoot, teleporting the
    // car off the wall each step (the bounce).
    // Slide, don't kick: each probe resolves against ONE wall only — the
    // deepest of {rail plane, red corridor, mask apron}. The old code pushed
    // the same probe off the mask AND the red line (double depenetration =
    // pop off the wall) and blended rail normals from both sides of the
    // car (normal snap = sideways kick). Field gradients use a full-cell
    // stencil so the normal doesn't snap at cell borders mid-grind.
    const C = this.collide;
    const physical=this.track?.contact;
    const rideY=physical?this.view3d?.debug.sampleH(car.xPos,car.yPos,this):0;
    if (!physical && !C && (!this.fences || !this.fences.length) && !this.redWall) return 0;
    const th = ((car.angle || 0) + (car.driftAngle || 0)) * Math.PI / 180;
    const nx = Math.sin(th), ny = -Math.cos(th);
    const limit = WALL_OFF - this.probeR;
    // world-space velocity is (xSpeed, -ySpeed): stepCar integrates
    // xPos += xSpeed but yPos -= ySpeed. into > 0 = moving into the wall.
    const vxIn = car.xSpeed || 0, vyIn = -(car.ySpeed || 0);
    let hit = 0;
    const contacts = []; // into-wall unit normals, one per penetrating probe
    // Probes are applied SEQUENTIALLY to the live body position (nose, then
    // tail, then center): the first push already moves the whole car, so
    // later probes re-measure from the corrected pose and only add residue.
    // Summing all three pushes (or looping) triple-counts one wall and pops
    // the car off the rail — the bounce.
    const probeOffs = [[nx * this.probeF, ny * this.probeF], [-nx * this.probeB, -ny * this.probeB], [0, 0]];
    const fieldGrad = (fn, px, py) => {
      // Full-cell central differences: e=8 (half a 16u cell) aliases the
      // chamfer field into per-cell normal snaps; e=16 reads the smooth trend.
      const e = 16;
      let gx = (fn(px + e, py) - fn(px - e, py)) / (2 * e);
      let gy = (fn(px, py + e) - fn(px, py - e)) / (2 * e);
      const gl = Math.hypot(gx, gy);
      if (gl < 1e-4) return null;
      return [gx / gl, gy / gl];
    };
    for (const [ox0, oy0] of probeOffs) {
      const px = car.xPos + ox0, py = car.yPos + oy0;
      // One probe, one wall: the deepest contact wins. A touching rail owns
      // the probe (mask/red skipped — no double-push pop); otherwise the
      // deeper of the mask apron and the red corridor owns it.
      let best = physical?.(px,py,rideY,this.probeR)??null; // {depth, nx, ny} with nx,ny = wall->car push dir
      const f = physical?null:this.fencePlaneAt(px, py);
      if (f) {
        const depth = this.fenceR - f.d;
        if (depth > 0) best = { depth, nx: f.nx, ny: f.ny };
      }
      if (!best) {
        // Where a modeled rail is nearby, the rail IS the wall: skip the
        // mask-apron clamp so the car can slide out to the real fence line.
        // Elsewhere the mask wall stands as before (backstop for gaps).
        const nearRail = this.fenceDistAt(px, py, FENCE_DEFER_R);
        if (!physical && C && nearRail === null) {
          const d = this.distAt(px, py);
          if (d > limit) {
            const g = fieldGrad((ax, ay) => this.distAt(ax, ay), px, py);
            if (g) {
              const depth = d - limit;
              if (!best || depth > best.depth) best = { depth, nx: -g[0], ny: -g[1] };
            }
          }
        }
        // Owner red fence lines: hard no-go outside the drawn corridor.
        if (this.redWall) {
          const d = this.redDistAt(px, py);
          if (d > this.redLim) {
            const g = fieldGrad((ax, ay) => this.redDistAt(ax, ay), px, py);
            if (g) {
              const depth = d - this.redLim;
              if (!best || depth > best.depth) best = { depth, nx: -g[0], ny: -g[1] };
            }
          }
        }
      }
      if (best && best.depth > 0) {
        // Exact depenetration with hairline slop: the old +0.15 shoved a
        // resting bumper a full step off the wall every frame (buzz/pop).
        car.xPos += best.nx * (best.depth + 0.02);
        car.yPos += best.ny * (best.depth + 0.02);
        const ox = -best.nx, oy = -best.ny;
        const into = vxIn * ox + vyIn * oy;
        contacts.push([ox, oy, into]);
        if (into >= hit && Math.hypot(vxIn, vyIn) > 0.18 && this.stepCount >= this.nextSparkStep) {
          this.nextSparkStep = this.stepCount + 5;
          const offset = this.fenceR - best.depth - 0.4;
          this.sparkContact = { x: px - best.nx * offset, z: py - best.ny * offset,
            nx: best.nx, nz: best.ny, speed: Math.hypot(vxIn, vyIn) };
        }
        if (into > hit) hit = into;
      }
    }
    if (hit > this.wallContactMin && contacts.length) {
      // Scrape: strip the wall-normal component from EVERY contact plane
      // (deepest first), keep the tangent whole. Runs on every contact step
      // (the body re-syncs from these fields, so gating it would let the
      // hull grind into the wall between gates and jitter).
      contacts.sort((a, b) => b[2] - a[2]);
      let vx = vxIn, vy = vyIn;
      for (const [ox, oy] of contacts) {
        const vn = vx * ox + vy * oy;
        if (vn > 0) { vx -= ox * vn; vy -= oy * vn; }
      }
      // Per-step keep is HIGH: 0.999/step ≈ 6%/s rail friction.
      // Anything much lower compounds into a full stop over a 2 s
      // grind (0.97^120 = 0.03 — the snaggy stop this replaces).
      const keep = hit > this.wallWipe ? 0.99 : 0.999;
      car.xSpeed = vx * keep;
      car.ySpeed = -(vy * keep);
      car.speed *= keep;
      // Discrete event: only a hard head-on hit touches rotation, and even
      // then it damps instead of halving — an instant yaw cut mid-slide
      // reads as a kick. Scrapes keep their yaw.
      if (hit > this.wallWipe && this.wallCd <= 0) {
        car.angularVelocity *= 0.8;
        if (car.yawRate !== undefined) car.yawRate *= 0.8;
      }
    }
    return hit;
  }
  resolveGhosts(car) {
    // Live-rival collision: other players' ghosts are solid. Push OUR car
    // out along the contact normal and bleed a little speed — same style as
    // the wall constraint (physics.js untouched, positional + velocity cut).
    // Returns hardest impact speed (0 = no contact).
    const list = this.netGhosts;
    if (!list || !list.length) return 0;
    const R = this.ghostRadius; // combined body radius, scaled with the track's car
    let hit = 0;
    for (const g of list) {
      if (!g || !isFinite(g.x) || !isFinite(g.y)) continue;
      // skip far ghosts cheaply; world wraps so check wrapped delta
      let dx = car.xPos - g.x, dy = car.yPos - g.y;
      if (dx > WORLD / 2) dx -= WORLD; else if (dx < -WORLD / 2) dx += WORLD;
      if (dy > WORLD / 2) dy -= WORLD; else if (dy < -WORLD / 2) dy += WORLD;
      const d = Math.hypot(dx, dy);
      if (d >= R || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d;
      const push = (R - d) + 0.5;
      car.xPos += nx * push; car.yPos += ny * push;
      // into > 0 = driving into the rival (velocity along ghost-minus-car)
      const into = -((car.xSpeed || 0) * nx + (-(car.ySpeed || 0)) * ny);
      if (into > 0.18 && this.stepCount >= this.nextSparkStep) {
        this.nextSparkStep = this.stepCount + 5;
        this.sparkContact = { x: car.xPos - nx * R / 2, z: car.yPos - ny * R / 2, nx, nz: ny, speed: into };
      }
      if (into > hit) hit = into;
    }
    if (hit > this.wallContactMin) {
      const f = hit > this.wallWipe ? 0.6 : 0.85;
      car.speed *= f;
      car.xSpeed *= f; car.ySpeed *= f;
      car.angularVelocity *= 0.7;
      if (car.yawRate !== undefined) car.yawRate *= 0.7;
    }
    return hit;
  }
  clearControls(){
    this.edges.length=0;
    for(const key in this.input)this.input[key]=false;
  }
  setControl(key,value,time=performance.now()){
    if(this.input[key]===value)return;
    if(this.running && !this.paused && !this.finished && this.countdown===null){
      // A press and release can both land between two render callbacks.
      // Queue each edge on the same clock as requestAnimationFrame.
      if(!Number.isFinite(time)||time>1e12)time=performance.now();
      if(!this.edges.length)this.tickKeys={...this.input};
      this.edges.push({key,value,time});
    }
    this.input[key]=value;
  }
  keysAt(end){
    if(!this.edges.length)return this.input;
    const keys=this.tickKeys;
    let pressed;
    while(this.edges.length && this.edges[0].time<=end+1e-5){
      const {key,value}=this.edges.shift();
      keys[key]=value;
      if(value)(pressed??={})[key]=true;
    }
    // A tap shorter than one physics tick is still one deliberate press.
    return pressed?{...keys,...pressed}:keys;
  }
  frameStats(){
    const count=Math.min(this.frameTimes.length,this.frameCount);
    if(!count)return null;
    const times=this.frameTimes.slice(0,count).sort();
    const elapsed=times.reduce((a,b)=>a+b,0);
    const ticks=this.frameTicks.subarray(0,count).reduce((a,b)=>a+b,0);
    return {count,fps:1000*count/elapsed,p95:times[Math.ceil(count*.95)-1],
      simRate:1000*ticks/(60*elapsed)};
  }
  resetCar(recover = false) {
    this.recorder?.stop('reset');
    this.edges.length=0;
    this.sparkContact = null;
    this.nextSparkStep = 0;
    const s = this.startPose;
    if (s) {
      this.car = makeCar(s.x, s.y);
      this.car.angle = s.angle || 0;
    } else {
      this.car = makeCar(WORLD / 2, WORLD / 2);
    }
    // 2D sprite matches the 3D model scale (setTrack's carScale; survives
    // respawns since resetCar rebuilds the car object).
    this.car.width = 25 * (this.carScale || 1); this.car.height = 50 * (this.carScale || 1);
    // v2 model: yaw is canonical (stepCar derives angle from it) — the spawn
    // heading must seed yaw, or the car snaps to north on the first step.
    this.car.yaw = this.car.angle;
    this.car.yawRate = 0; this.car.driftAngle = 0; this.car.steer = 0;
    // never spawn inside a wall (custom start on grass): spiral out to road
    if (this.collide) {
      const limit = WALL_OFF - this.probeR;
      if (this.distAt(this.car.xPos, this.car.yPos) > limit) {
        outer: for (let r = 32; r <= 640; r += 32) {
          for (let a = 0; a < 12; a++) {
            const th = (a / 12) * Math.PI * 2;
            const sx = s ? s.x + Math.cos(th) * r : WORLD / 2 + Math.cos(th) * r;
            const sy = s ? s.y + Math.sin(th) * r : WORLD / 2 + Math.sin(th) * r;
            if (this.distAt(sx, sy) <= 8) { this.car.xPos = sx; this.car.yPos = sy; break outer; }
          }
        }
      }
    }
    // owner red walls: never spawn outside the allowed corridor either
    // (starts sit inside it, so this is normally a no-op).
    if (this.redWall && this.redDistAt(this.car.xPos, this.car.yPos) > this.redLim) {
      outer: for (let r = 32; r <= 640; r += 32) {
        for (let a = 0; a < 12; a++) {
          const th = (a / 12) * Math.PI * 2;
          const sx = (s ? s.x : WORLD / 2) + Math.cos(th) * r;
          const sy = (s ? s.y : WORLD / 2) + Math.sin(th) * r;
          if (this.redDistAt(sx, sy) <= 4) { this.car.xPos = sx; this.car.yPos = sy; break outer; }
        }
      }
    }
    // A manual timed respawn drops the chain and costs the drive back
    // up to speed. Never erase points and objectives already secured.
    const keep=recover && this.running && this.isTimed();
    const banked=keep?this.score.banked:0;
    this.score.resetRun();
    this.score.banked=banked;
    this.lastSnap=null;
    this.onRoadCache=this.sampleRoad(this.car.xPos,this.car.yPos);
    if(!keep){this.bestBank=0;this.eventBanks=0;this.angleTicks=0;}
    this.tire = []; this.smoke = [];
    this.feed = [];
    // Fresh spawn: clear both render snapshots, never interpolate from the old car.
    this.renderPose = captureRenderPose(this.car);
    this.prevPose = this.renderPose;
    // Release the old engine layers and turbo spool on respawn.
    try { if (this.audio && this.audio.car) this.audio.car.resetSim(); this.audio?.onboard?.interruptSpool(); } catch {}
    if (this.onHud) this.onHud(this.hudSnap(), this.car, 60);
  }
  start(mode = 'freeroam') {
    this.frameCount=0;
    this.clearControls();
    this.mode = mode;
    this.elapsed=0;this.runCredits=0;this.finished=false;this.wallCd=0;
    this.running = true; this.paused = false;
    this.resetCar();
    this.last = performance.now(); this.acc = 0;
    // Timed modes (arcade + ghost) share the 60s countdown/game-over flow.
    // Ghost adds a personal-best replay alongside (set via setSoloReplay).
    if (this.isTimed()) {
      this.arcadeLeft = modes[mode].seconds; this.countdown = 3.2;
      this._cdLast = performance.now();
    } else if (mode === 'mission') {
      // Licenses run the same countdown flow, but end at the finish line
      // (not on a timer) and record nothing.
      this.countdown = 3.2;
      this._cdLast = performance.now();
    } else { this.countdown = null; }
    this.stepCount = 0;
    this.soloIdx = 0;
    this.soloGhost = null;
    // Record timed runs for future ghosts (freeroam stays unrecorded: no
    // fixed duration means no fair comparison).
    this.recording = (mode === 'arcade' || mode === 'ghost') ? [] : null;
    if (this.recording) {
      // Sample 0 = the start pose, so replay step 0 sits on the start line.
      this.recording.push([
        Math.round(this.car.xPos), Math.round(this.car.yPos),
        Math.round((this.car.angle + this.car.driftAngle) * 10) / 10,
      ]);
    }
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this._loop);
    // resetCar seeded both completed render snapshots above.
  }
  stop() { this.recorder?.stop('exit'); this.running = false; cancelAnimationFrame(this.raf); this.audio?.stopEnvironment?.(); }
  setPaused(p) { this.clearControls();this.paused = p; if (p) this.audio?.stopEnvironment?.(); else this.last = performance.now(); }
  sampleRoad(x, y) {
    if(this.track?.local)return this.track.edge(x,y)<=0;
    if (this.sandAt(x, y)) return true;
    // While a photo base is still downloading there is no road mask yet —
    // treat everything as road so scoring/snap don't punish a loading track.
    if (this.artNeeded()) return true;
    if (!this.roadData) return true;
    const px = Math.max(0, Math.min(ROAD_RES - 1, Math.floor(x / WORLD * ROAD_RES)));
    const py = Math.max(0, Math.min(ROAD_RES - 1, Math.floor(y / WORLD * ROAD_RES)));
    const a = this.roadData.data[(py * ROAD_RES + px) * 4 + 3];
    return a > 24;
  }
  _loop(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this._loop);
    const frameMs=now-this.last;
    let dt = frameMs / 1000;
    this.last = now;
    // Average frame times so a short frame cannot mask a long stall.
    // Catch up to half a second without lengthening a physics tick.
    // Ignore time spent in a suspended or hidden tab.
    dt = document.hidden ? 0 : Math.max(0, Math.min(dt, .5));
    if(dt>0) this.fps = 1 / (.90 / this.fps + .10 * frameMs/1000);
    let controls=this.input,pads;
    try{
      if(!this.paused && this.view3d?.flyState?.()?.mode!=='fly')
        controls=driveInput(this.input,pads=globalThis.navigator?.getGamepads?.());
    }catch{} // Embedded contexts may deny gamepad access.
    // Camera/weather audio follows the actual renderer state, not the menu's
    // saved camera setting. Read the pedal every frame for immediate spool cut.
    if (this.audio?.updateEnvironment) {
      const v = this.view3d;
      const controlMode = v?.flyState?.()?.mode;
      const view = controlMode === 'fly' || controlMode === 'pinned' ? controlMode : (v?.viewMode || '2d');
      const weather = v?.getWeather?.()?.mode || 'clear';
      const throttle = !this.paused && this.countdown === null && controlMode !== 'fly' &&
        !!(controls.up || (controls.down && this.car?.isReversing));
      this.audio.updateEnvironment({ view, weather, throttle: throttle && turboLevel(this.audio.carId)>0, dt, active: !this.paused });
    }
    if (this.paused || this.finished) { this.render(0); return; }
    // countdown
    if (this.countdown !== null) {
      this.countdown -= dt;
      if (this.countdown < -0.8) this.countdown = null;
      this.render(dt);
      if (this.onHud) {
        this.hudTick++;
        if (this.hudTick % 6 === 0) this.onHud(this.hudSnap(), this.car, this.fps);
      }
      return;
    }
    const blocked = false;
    const step = 1 / 60;
    this.acc += dt;
    let n = 0;
    const inputLocked = (this.isTimed() || this.mode === 'mission') && this.countdown !== null;
    while (this.acc + 1e-10 >= step && n < 30) {
      // Advance history ONE fixed tick, including when slow frames run several.
      // Frames with no physics step keep both completed snapshots intact.
      this.prevPose = this.renderPose;
      // Road wetness eases in/out over several seconds when the weather
      // changes, so tire grip never switches abruptly mid-corner.
      const wetTarget = Math.max(0, Math.min(1, Number(this.params.weatherWetnessTarget) || 0));
      const wetNow = Number(this.params.weatherWetness) || 0;
      this.params.weatherWetness = wetNow + (wetTarget - wetNow) * (1 - Math.exp(-step / 4.0));
      const inp = inputLocked
        ? { up: false, down: false, left: false, right: false, eBrake: false }
        : this.edges.length ? driveInput(this.keysAt(now-1000*(this.acc-step)),pads) : controls;
      // Slightly slower on sand; apply only to this physics step so the
      // user's tune never gets overwritten and the next asphalt step restores it.
      const onSand = this.sandAt(this.car.xPos, this.car.yPos);
      const stepParams = onSand ? { ...this.params, maxSpeed: this.params.maxSpeed * 0.92, surfaceRolling: 1.6 } : this.params;
      stepCar(this.car, inp, stepParams);
      // wrap world
      if(!this.track?.local){
      if (this.car.xPos < 0) this.car.xPos += WORLD;
      if (this.car.xPos >= WORLD) this.car.xPos -= WORLD;
      if (this.car.yPos < 0) this.car.yPos += WORLD;
      if (this.car.yPos >= WORLD) this.car.yPos -= WORLD;
      }
      // barriers: positional wall constraint (physics.js untouched)
      const impact = this.resolveWalls(this.car);
      // live rivals are solid — bump, don't pass through
      const bump = this.resolveGhosts(this.car);
      // solo ghost record/playback. Visual-only: never collides.
      // Recording samples every GHOST_RATE steps; playback lerps between
      // samples EVERY step so the ghost glides instead of frame-stepping.
      this.stepCount++;
      if (this.isTimed() && this.countdown === null) {
        if (this.recording && this.recording.length < GHOST_MAX && this.stepCount % GHOST_RATE === 0) {
          this.recording.push([
            Math.round(this.car.xPos), Math.round(this.car.yPos),
            Math.round((this.car.angle + this.car.driftAngle) * 10) / 10,
          ]);
        }
        if (this.mode === 'ghost' && this.soloReplay && this.soloReplay.length) {
          const rate = this.soloRate > 0 ? this.soloRate : GHOST_RATE;
          const f = this.stepCount / rate;
          const i0 = Math.min(Math.floor(f), this.soloReplay.length - 1);
          const i1 = Math.min(i0 + 1, this.soloReplay.length - 1);
          const t = Math.max(0, Math.min(1, f - i0));
          const a = this.soloReplay[i0], b = this.soloReplay[i1];
          if (a && b) {
            // shortest-arc angle lerp (ghost may drift the other way)
            let da = (b[2] - a[2]) % 360;
            if (da > 180) da -= 360; else if (da < -180) da += 360;
            this.soloGhost = {
              x: a[0] + (b[0] - a[0]) * t,
              y: a[1] + (b[1] - a[1]) * t,
              a: a[2] + da * t,
              name: (this.soloMeta && this.soloMeta.name) || 'BEST',
              car: (this.soloMeta && this.soloMeta.car) || 'ae86',
              color: '#e879f9',
            };
          }
          this.soloIdx = i0;
        }
      }
      // Use actual ground travel for scoring and the speedometer. The
      // driveline still needs signed speed along the nose for gearing.
      this.car.groundSpeed=Math.hypot(this.car.xSpeed,this.car.ySpeed)*8/(this.track?.physicsScale||8);
      // scoring (once per physics step)
      this.sampleTick++;
      if (this.sampleTick % 2 === 0) this.onRoadCache = this.sampleRoad(this.car.xPos, this.car.yPos);
      // Use the same contact patches for clipping points and skid marks.
      const rear=this.zones?.length ? rearWheelEffectPoints(this.car) : null;
      const snap = this.score.update(this.car, this.zones, this.onRoadCache, !!inp.up, rear);
      if (this.recorder?.active) this.recorder.sample(inp,impact,bump,snap.events);
      countSkill(this,snap,impact);
      for (const e of snap.events) {
        this.pushFeed(e);
        if (e.type === 'bank' && impact <= this.wallWipe && this.onRoadCache) {
          countBank(this,e.points);
          const earned = rewardBank(e.points);
          this.runCredits+=earned;
          if (earned) this.pushFeed({type:'mult',text:'+'+earned.toLocaleString()+' CR',points:0});
        }
      }
      if (impact > this.wallWipe) {
        // hard wall hit counts like a spin: combo wiped, run survives
        if ((this.score.combo > 0 || this.score.multiplier > 1) && (this.mode!=='survival'||this.wallCd>0)) {
          this.pushFeed({ type: 'wall', text: 'WALL HIT!', points: 0 });
        }
        this.score.entry = null; this.score.rotation = 0;
        this.score.combo = 0; this.score.multiplier = 1;
        this.score.isDrifting = false; this.score.driftTimer = 0;
        this.score.comboTimer = 0; this.score.streak = [];
        this.score.activeClipId = null;
        this.wallCd = 90;
      } else if (impact > this.wallScrape && this.wallCd <= 0) {
        this.pushFeed({ type: 'scrape', text: 'SCRAPE', points: 0 });
        this.wallCd = 90;
      }
      if (bump > this.wallScrape && this.ghostCd <= 0) {
        this.pushFeed({ type: 'scrape', text: 'BUMP!', points: 0 });
        if (this.audio) this.audio.sting('scrape');
        this.ghostCd = 60;
      }
      if (this.wallCd > 0) this.wallCd--;
      if (this.ghostCd > 0) this.ghostCd--;
      // Wall-tap proximity bonus: the rear bumper kissing the wall mid-drift
      // scores WITHOUT crashing. Separate trigger volume (WALL_TAP_BAND of
      // clean air outside solid contact) from the solid colliders — clean
      // proximity drifts pay, only real contact bleeds speed. No sting, no
      // combo risk; the +150 pops like any other point event.
      if (impact <= this.wallScrape && this.tapCd <= 0) {
        const dr = Math.abs(this.car.driftAngle), sp = this.car.groundSpeed;
        if (dr > 22 && sp > 3) {
          const gap = this.wallTapGap(this.car);
          if (gap >= 0 && gap <= this.wallTapBand) {
            this.score.combo += WALL_TAP_PTS;
            this.pushFeed({ type: 'tap', text: `WALL TAP +${WALL_TAP_PTS}`, points: WALL_TAP_PTS });
            this.tapCd = WALL_TAP_CD;
          }
        }
      }
      if (this.tapCd > 0) this.tapCd--;
      if (this.mode === 'mission' && this.countdown === null && !this.missionDone && this.mission) {
        const m = this.mission;
        const mdx = this.car.xPos - m.finish.x, mdy = this.car.yPos - m.finish.y;
        if (impact > this.wallScrape) {
          // License rules: ANY wall contact fails the run (scrape counts,
          // not just combo-wiping hits). Apron, red line and fences all
          // feed `impact`, so one hook covers every wall type.
          this.missionDone = true;
          const mtotal = Math.floor(this.score.banked + this.score.combo * (this.score.multiplier || 1));
          this.score.banked = mtotal; this.score.combo = 0;
          this.pushFeed({ type: 'wall', text: 'WALL — MISSION FAILED', points: 0 });
          if (this.onMissionEnd) this.onMissionEnd({ ok: false, reason: 'wall', score: mtotal, medal: null });
        } else if (mdx * mdx + mdy * mdy < m.finish.r * m.finish.r) {
          this.missionDone = true;
          const mtotal = Math.floor(this.score.banked + this.score.combo * (this.score.multiplier || 1));
          this.score.banked = mtotal; this.score.combo = 0;
          const mmedal = medalFor(m, mtotal);
          this.pushFeed({ type: 'mult', text: mmedal ? mmedal.toUpperCase() + ' — MISSION COMPLETE' : 'FINISH — NO MEDAL', points: 0 });
          if (this.onMissionEnd) this.onMissionEnd({ ok: !!mmedal, reason: mmedal || 'nomedal', score: mtotal, medal: mmedal });
        }
      }
      this.lastSnap = snap;
      // Slip speed at the rear axle drives smoke and rubber density. Leave
      // no marks between disconnected slides, on wet asphalt or in midair.
      const sp=this.car.groundSpeed;
      if(sp>.65){
        const slip=Math.abs(this.car.slipR ?? this.car.driftAngle);
        const scrub=7.5*sp*Math.sin(Math.min(90,slip)*Math.PI/180);
        const lock=this.car.rearSlipSpeed??(this.car.isHandbraking ? 7.5*sp : 0);
        const heat=Math.min(1,Math.max(0,(Math.max(scrub,lock)-1.6)/7.5));
        const wet=this.params.weatherWetness||0;
        const sampledTerrain=!!this.track?.floor95;
        if(sampledTerrain || (heat>.03 && wet<.32)){
          const fxScale=(this.track?.physicsScale||8)/8;
          const points=rear||rearWheelEffectPoints(this.car);
          const rad=(this.car.angle+this.car.driftAngle)*Math.PI/180;
          for(let i=0;i<2;i++){
            const p=points[i];
            const dust=sampledTerrain&&looseSurfaceAt(this.track,p.x,p.y);
            const planted=this.car.pose?.grounded?.[i+2]!==false;
            const opacity=planted ? (dust ? .44 : (.08+.42*heat)*Math.max(0,1-wet/.32)) : 0;
            // Keep the ribbon buffer in left/right pairs.
            if(heat>.03||sampledTerrain&&sp>2.5)
              this.tire.push({...p,dust,tick:this.stepCount,o:!dust&&heat<=.03 ? 0 : opacity,s:2*fxScale});
            if(!planted)continue;
            if(dust){
              if(wet>=.32||sp<=2.2||Math.random()>=Math.min(.64,.10+sp*.065)*(1-wet*2))continue;
              const v=.12+Math.random()*.13,alpha=.36+Math.random()*.16;
              this.smoke.push({...p,dust,age:0,o:alpha,s:(5+Math.random()*6)*fxScale,decay:alpha/(.7+Math.random()*.5),vx:-Math.sin(rad)*fxScale*v*sp*6+(Math.random()-.5)*fxScale*4,vz:Math.cos(rad)*fxScale*v*sp*6+(Math.random()-.5)*fxScale*4});
            }else if(wet<.2 && Math.random()<.62*heat){
              const alpha=(.16+.32*heat)*(1-wet*5);
              this.smoke.push({...p,dust:false,age:0,o:alpha,s:(5+heat*3+Math.random()*4)*fxScale,
                rotation:Math.random()*6.28,decay:alpha/(.42+heat*.36)});
            }
          }
          if(this.tire.length>1400)this.tire.splice(0,this.tire.length-1400);
          if(this.smoke.length>280)this.smoke.splice(0,this.smoke.length-280);
        }
      }
      this.audio?.update(step, this.car, this.params.maxSpeed);
      this.renderPose = captureRenderPose(this.car);
      this.acc = Math.max(0,this.acc-step); n++;
    }
    if (this.isTimed() && this.countdown === null) {
      this.elapsed+=dt;
      this.arcadeLeft -= dt;
      if (this.arcadeLeft <= 0) {
        this.arcadeLeft = 0;
        const final = Math.floor(this.score.banked + this.score.combo * this.score.multiplier);
        this.finished=true;
        const cb = this.onGameOver;
        this.countdown = null;
        if (cb) { const f = cb(final); }
        // freeze scoring into banked so HUD shows final
        this.score.banked = final; this.score.combo = 0;
      }
    }
    if(dt>0){
      const idx=this.frameCount++%this.frameTimes.length;
      this.frameTimes[idx]=frameMs;this.frameTicks[idx]=n;
    }
    this.render(dt);
    // Keep the speed display and the quality governor responsive when
    // multiple physics steps share one rendered frame.
    this.hudTick+=n;
    if(this.hudTick>=4){
      this.hudTick%=4;
      if(this.onHud)this.onHud(this.hudSnap(),this.car,this.fps);
    }
  }
  pushFeed(e) {
    // Score text goes to the fixed HUD feed (never scattered in the world).
    const kind = e.type || 'info';
    this.feed.push({ text: e.text, kind, f: this.score.frame });
    while (this.feed.length > 4) this.feed.shift();
    if (this.audio && (kind === 'clip-sideways' || kind === 'clip' || kind === 'clip-re' || kind === 'mult' || kind === 'bank' || kind === 'transition')) {
      this.audio.sting(kind, kind === 'mult' ? this.score.multiplier : undefined);
    } else if (this.audio && kind === 'wall') {
      this.audio.sting('wall');
    } else if (this.audio && kind === 'scrape') {
      this.audio.sting('scrape');
    } else if (this.audio && kind === 'spin') {
      this.audio.sting('wall');
    }
  }
  hudSnap() {
    const s = this.lastSnap || this.score.snap(null);
    // drop feed items older than ~3s of sim steps (robust to pause)
    const cutoff = this.score.frame - 180;
    while (this.feed.length && this.feed[0].f < cutoff) this.feed.shift();
    return {
      ...s,
      feed: this.feed.map(e => ({ text: e.text, kind: e.kind, age: this.score.frame - e.f, f: e.f })),
      arcadeLeft: this.arcadeLeft,
      countdown: this.countdown,
      mode: this.mode,
      mission: (this.mode === 'mission' && this.mission)
        ? { id: this.mission.id, dist: Math.round(Math.hypot(this.car.xPos - this.mission.finish.x, this.car.yPos - this.mission.finish.y)) }
        : null,
      speed: this.car.groundSpeed ?? Math.abs(this.car.speed),
      angle: this.car.driftAngle,
      angVel: this.car.angularVelocity,
      fps: Math.round(this.fps),
    };
  }
  render(dt) {
    if(this.trailerExporting)return;
    // 3D presentation branch (sim already stepped; render3d only READS state).
    // The minimap stays live in every view mode (cheap 2D overlay).
    if (this.view3d && this.view3d.draw(this)) {
      // Sample the actual camera and vehicle transforms after the renderer updates them.
      const mode = this.view3d.flyState?.()?.mode;
      const view = mode === 'fly' || mode === 'pinned' ? mode : this.view3d.viewMode;
      this.audio?.updateSpatial?.(this.view3d.debug, this.track?.physicsScale || 8, view);
      if (this.usingMapFallback) { this.usingMapFallback=false; this.resize(); }
      return;
    }
    if (this.view3d && !this.usingMapFallback) { this.usingMapFallback=true; this.resize(); }
    this.audio?.updateSpatial?.(null, 8, '2d');
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    const dpr = this.dpr || 1;
    const zoom = (this.params.zoom || 0.55) * dpr * (Math.min(W, H) / 800 + 0.55);
    const car = this.car;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0c130c';
    ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    ctx.setTransform(zoom, 0, 0, zoom, cx, cy);
    ctx.translate(-car.xPos, -car.yPos);
    const k = MAP_RES / WORLD;
    // map image: draw centered
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.mapCv, 0, 0, WORLD, WORLD);
    // Optional map overlay for scoring zones. Off by default; the zones stay
    // in the simulation and continue scoring without drawing over the track.
    if (this.params.showDriftZones === true) {
      const t = performance.now() / 1000;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const z of this.zones) {
      const active = this.score.activeClipId === z.id;
      const pulse = 1 + Math.sin(t * (active ? 7 : 3) + (z.cx || 0)) * (active ? 0.05 : 0.02);
      const pts = z.kind === 'poly' ? z.poly : z.pts;
      if (!pts || pts.length < 2) continue;
      // visual half-width clamped thin so bands sit ON the edge like curbs
      const vw = Math.max(7, Math.min(15, (z.w || 44) * 0.32)) * 2 * pulse;
      ctx.save();
      if (z.kind === 'poly') {
        ctx.beginPath();
        pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
        if (active) { ctx.shadowColor = 'rgba(180,230,120,0.9)'; ctx.shadowBlur = 18; }
        ctx.fillStyle = active ? 'rgba(150,200,105,0.75)' : 'rgba(138,182,97,0.50)';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = active ? 'rgba(235,245,220,0.9)' : 'rgba(205,225,185,0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      if (active) { ctx.shadowColor = 'rgba(180,230,120,0.9)'; ctx.shadowBlur = 18; }
      ctx.strokeStyle = active ? 'rgba(170,220,110,0.95)' : 'rgba(126,196,66,0.62)';
      ctx.lineWidth = vw;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = active ? 'rgba(235,245,220,0.95)' : 'rgba(220,238,200,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      }
    }
    // owner red fence lines: thin red no-go boundary outlines
    if (this.track && this.track.walls) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,45,30,0.9)';
      ctx.lineWidth = 3;
      for (const loop of this.track.walls) {
        ctx.beginPath();
        loop.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
    // start marker
    if (this.startPose) {
      ctx.save();
      ctx.translate(this.startPose.x, this.startPose.y);
      ctx.rotate((this.startPose.angle || 0) * Math.PI / 180);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-34, -4, 68, 8);
      ctx.fillStyle = '#111';
      for (let i = -3; i < 3; i++) ctx.fillRect(i * 11, 0, 5.5, 8), ctx.fillRect(i * 11 + 5.5, -8, 5.5, 8);
      ctx.restore();
    }
    // mission finish: pulsing gold ring + flag (2D fallback only; 3D has a beacon)
    if (this.mission && this.mission.finish && this.mode === 'mission') {
      const f = this.mission.finish, ft = performance.now() / 1000;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.globalAlpha = 0.7 + Math.sin(ft * 5) * 0.25;
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, f.r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      // checkered finish flag (2x2 squares — no emoji on canvas)
      ctx.fillStyle = '#111'; ctx.fillRect(-27, -27, 54, 54);
      ctx.fillStyle = '#fff'; ctx.fillRect(-27, -27, 27, 27); ctx.fillRect(0, 0, 27, 27);
      ctx.restore();
    }
    // tire marks
    ctx.fillStyle = '#000';
    for (const m of this.tire) {
      if (m.o <= 0.02) continue;
      ctx.fillStyle=m.dust?'#332313':'#000';
      ctx.globalAlpha = Math.min(0.8, m.o)*(m.dust?.5:1);
      ctx.fillRect(m.x - m.s / 2, m.y - m.s / 2, m.s, m.s);
      m.o -= 0.003;
    }
    ctx.globalAlpha = 1;
    if (this.tire.length > 0 && Math.random() < 0.3) {
      // prune faded occasionally
      if (this.tire.length > 1800) this.tire = this.tire.filter(m => m.o > 0.05);
    }
    // smoke
    for (const s of this.smoke) {
      if (s.o <= 0.02) continue;
      ctx.fillStyle = s.dust ? `rgba(187,161,126,${s.o.toFixed(3)})` : `rgba(215,215,215,${s.o.toFixed(3)})`;
      ctx.beginPath();
      const grow = 1 + (1 - s.o / 0.5) * 1.6;
      ctx.arc(s.x, s.y, Math.max(this.track?.local ? this.track.physicsScale / 8 : 1, s.s * grow * 0.6), 0, Math.PI * 2);
      ctx.fill();
      s.o -= 0.02; s.y -= 0.4 * (this.track?.local ? this.track.physicsScale / 8 : 1);
    }
    this.smoke = this.smoke.filter(s => s.o > 0.02);
    // car (+ sideways glow when scoring big)
    const snap = this.lastSnap;
    const hot = snap && snap.clipMult > 2 && snap.live && snap.live.sideways;
    ctx.save();
    ctx.translate(car.xPos, car.yPos);
    if (hot) {
      ctx.shadowColor = '#ff9a00'; ctx.shadowBlur = 34;
    }
    ctx.rotate((car.angle + car.driftAngle) * Math.PI / 180);
    const cw = car.width, ch = car.height;
    if (this.carImg && this.carImg.complete && this.carImg.naturalWidth) {
      try { ctx.drawImage(this.carImg, -cw / 2, -ch / 2, cw, ch); } catch {
        ctx.fillStyle = '#e11d48'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      }
    } else {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 6); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(-cw / 2 + 4, -ch / 2 + 8, cw - 8, 10);
    }
     // live rivals: solid bodies (see resolveGhosts) drawn with the real
     // car sprite + color ring + name plate — never cubes.
      const gw = car.width, gh = car.height;
      // solo best-replay ghost first (visual only, never collides): magenta
      // ring + G plate so it reads apart from live cyan rivals.
      if (this.soloGhost && isFinite(this.soloGhost.x) && isFinite(this.soloGhost.y)) {
        const g = this.soloGhost;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate((g.a || 0) * Math.PI / 180);
        ctx.globalAlpha = 0.8;
        if (this.carImg && this.carImg.complete && this.carImg.naturalWidth) {
          try { ctx.drawImage(this.carImg, -gw / 2, -gh / 2, gw, gh); } catch {}
        } else {
          ctx.fillStyle = '#e879f9';
          ctx.fillRect(-13, -26, 26, 52);
        }
        ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(-gw / 2 - 2, -gh / 2 - 2, gw + 4, gh + 4);
        ctx.setLineDash([]);
        ctx.restore();
        const nm = ('G ' + String(g.name || 'BEST')).slice(0, 14);
        ctx.font = '900 26px sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(nm).width + 16;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(g.x - tw / 2, g.y - 72, tw, 30);
        ctx.fillStyle = '#e879f9';
        ctx.fillText(nm, g.x, g.y - 49);
      }
      for (const g of (this.netGhosts || [])) {
        if (!g || !isFinite(g.x) || !isFinite(g.y)) continue;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate((g.a || 0) * Math.PI / 180);
        ctx.globalAlpha = 0.95;
        if (this.carImg && this.carImg.complete && this.carImg.naturalWidth) {
          try { ctx.drawImage(this.carImg, -gw / 2, -gh / 2, gw, gh); } catch {}
        } else {
          ctx.fillStyle = g.color || '#22d3ee';
          ctx.fillRect(-13, -26, 26, 52);
        }
        ctx.strokeStyle = g.color || '#22d3ee'; ctx.lineWidth = 3;
        ctx.strokeRect(-gw / 2 - 2, -gh / 2 - 2, gw + 4, gh + 4);
        ctx.restore();
        const nm = String(g.name || '?').slice(0, 12);
        ctx.font = '900 26px sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(nm).width + 16;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(g.x - tw / 2, g.y - 72, tw, 30);
        ctx.fillStyle = g.color || '#fff';
        ctx.fillText(nm, g.x, g.y - 49);
      }
     ctx.globalAlpha = 1;
     ctx.restore();
     ctx.shadowBlur = 0;
     // reset transform for vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (this.artNeeded()) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffb020'; ctx.font = 'italic 900 42px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LOADING TRACK…', W / 2, H / 2);
    }
  }
}
