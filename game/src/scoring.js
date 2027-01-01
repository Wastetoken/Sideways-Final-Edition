// Real Formula-Drift-style judged scoring — REAR-TIRE clip model.
// A clip zone is a track-edge band (capsule polyline) or polygon. While the car
// is sliding, if EITHER rear tire touches a zone the score rate DOUBLES (x2).
// Nothing here touches car physics (see physics.js — frozen).

export function angleFactor(degMag) {
  const a = Math.abs(degMag);
  if (a < 15) return 0;
  if (a < 22) return 0.4 + ((a - 15) / 7) * 0.45;
  if (a < 30) return 0.85 + ((a - 22) / 8) * 0.15;
  if (a < 40) return 1.0;
  if (a < 55) return 1.0 - ((a - 40) / 15) * 0.3;
  if (a < 75) return 0.7 - ((a - 55) / 20) * 0.35;
  if (a < 100) return Math.max(0.08, 0.35 - ((a - 75) / 25) * 0.27);
  return 0;
}

export function angleGrade(a) {
  a = Math.abs(a);
  if (a < 15) return { label: 'STRAIGHT', cls: 'dim' };
  if (a < 22) return { label: 'INITIATE', cls: 'ok' };
  if (a < 40) return { label: 'SWEET SPOT', cls: 'great' };
  if (a < 55) return { label: 'LOOSE', cls: 'ok' };
  if (a < 75) return { label: 'HANGING OUT', cls: 'warn' };
  if (a < 100) return { label: 'BACKWARDS!', cls: 'bad' };
  return { label: 'SPIN', cls: 'bad' };
}

// ---- zone geometry ----
// band:  {kind:'band', name, pts:[[x,y]..], w}        (w = half-width, capsule)
// poly:  {kind:'poly', name, poly:[[x,y]..], cx, cy}  (filled polygon)
// legacy:{x,y,r,type?,name?} -> converted to an octagon band by normalizeZone.

export function normalizeZone(z, i) {
  if (z.kind === 'band') {
    const pts = z.pts;
    const mid = pts[Math.floor(pts.length / 2)];
    return { kind: 'band', id: z.id || ('z' + i), name: z.name || ('C' + (i + 1)), pts, w: z.w || 44, cx: z.cx || mid[0], cy: z.cy || mid[1] };
  }
  if (z.kind === 'poly') {
    let cx = z.cx, cy = z.cy;
    if (cx === undefined) {
      cx = 0; cy = 0;
      for (const p of z.poly) { cx += p[0]; cy += p[1]; }
      cx = Math.round(cx / z.poly.length); cy = Math.round(cy / z.poly.length);
    }
    // bbox for a cheap early-out in distToZone (hand-drawn polys are long)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of z.poly) {
      if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1];
      if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1];
    }
    return { kind: 'poly', id: z.id || ('z' + i), name: z.name || ('C' + (i + 1)), poly: z.poly, cx, cy, x0, y0, x1, y1 };
  }
  // legacy circle clip -> octagon band hugging the same area
  const r = z.r || 170;
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const th = (k / 8) * Math.PI * 2;
    pts.push([Math.round(z.x + Math.cos(th) * r * 0.55), Math.round(z.y + Math.sin(th) * r * 0.55)]);
  }
  return { kind: 'band', id: z.id || ('z' + i), name: z.name || ('C' + (i + 1)), pts, w: Math.max(38, Math.round(r * 0.45)), cx: Math.round(z.x), cy: Math.round(z.y) };
}

// Rear tire contact patches (world). Body nose = angle+driftAngle.
export function rearTires(car) {
  const w = car.width || 25, h = car.height || 50;
  const th = ((car.angle || 0) + (car.driftAngle || 0)) * Math.PI / 180;
  const nx = Math.sin(th), ny = -Math.cos(th);
  const rcx = car.xPos - nx * h * 0.30, rcy = car.yPos - ny * h * 0.30;
  const px = -ny, py = nx, off = w * 0.38;
  return [[rcx + px * off, rcy + py * off], [rcx - px * off, rcy - py * off]];
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / L2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function distToZone(zone, x, y) {
  if (zone.kind === 'poly') {
    // cheap bbox reject first (hand-drawn polys are long with many edges);
    // bbox distance doubles as the far-field display distance
    if (zone.x1 !== undefined) {
      const dx = x < zone.x0 ? zone.x0 - x : (x > zone.x1 ? x - zone.x1 : 0);
      const dy = y < zone.y0 ? zone.y0 - y : (y > zone.y1 ? y - zone.y1 : 0);
      if (dx > 60 || dy > 60 || dx * dx + dy * dy > 3600) return Math.hypot(dx, dy);
    }
    if (pointInPoly(zone.poly, x, y)) return 0;
    let best = 1e9;
    const p = zone.poly;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const d = distToSeg(x, y, a[0], a[1], b[0], b[1]);
      if (d < best) best = d;
    }
    return best;
  }
  let best = 1e9;
  const pts = zone.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return Math.max(0, best - (zone.w || 44));
}

function pointInPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const TIRE_PAD = 10;

export function zoneTouched(zone, x, y) {
  // Thin ribbons render ~15px wide but a rear tire is a patch, not a point:
  // polys get a generous pad so "on the line" feels like the owner's edit.
  const pad = zone.kind === 'poly' ? 24 : TIRE_PAD;
  return distToZone(zone, x, y) <= pad;
}

export class DriftScore {
  constructor(maxSpeed = 10) {
    this.maxSpeed = maxSpeed;
    this.resetRun();
  }
  resetRun() {
    this.banked = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.driftTimer = 0;
    this.comboTimer = 0;
    this.isDrifting = false;
    this.activeClipId = null;
    this.touching = false;
    this.streak = [];
    this.events = [];
    this.offRoad = false;
    this.prevAngVel = 0;
    this.rotation = 0;
    this.entry = null;
    this.frame = 0;
    this.lastBanked = 0;
    this.live = { angleF: 0, speedF: 0, clipMult: 1, pointsPerSec: 0, grade: 'STRAIGHT', sideways: false };
  }
  // zones: normalized [{kind:'band'|'poly',...}]. Touch test uses REAR tires.
  update(car, zones, onRoad, throttle, rear=null) {
    this.frame++;
    this.events.length = 0;
    const driftMag = Math.abs(car.driftAngle);
    const speedMag = car.groundSpeed ?? Math.abs(car.speed);
    this.offRoad = !onRoad;
    this.touching = false;

    let best = null;
    if (zones && zones.length) {
      const [rl, rr] = rear ? rear.map(p=>[p.x,p.y]) : rearTires(car);
      for (const z of zones) {
        if (zoneTouched(z, rl[0], rl[1]) || zoneTouched(z, rr[0], rr[1])) { best = z; break; }
      }
    }
    const inZone = !!best;
    const sideways = driftMag > 22;

    // A fast rotation may be a 360 entry. Suspend points through reverse
    // travel until the driver catches it. Scoring never drives the body.
    const slip=car.headingSlip??car.driftAngle;
    const yaw=car.angularVelocity||0;
    if(!this.entry && Math.abs(slip)<4)this.rotation=0;
    this.rotation+=yaw;
    const spin=this.combo>0 && Math.abs(slip)>100 && speedMag>2;
    if(!this.entry && spin && yaw*Math.sign(slip)>1 && this.rotation*slip>0)
      this.entry={sign:Math.sign(slip),ticks:0,backwards:false};
    let failed=false;
    if(this.entry){
      const e=this.entry;
      e.backwards ||= Math.abs(slip)>160;
      failed=!this.combo || !onRoad || speedMag<1 || ++e.ticks>210 || this.rotation*e.sign>460;
      if(!failed && e.backwards && this.rotation*e.sign>=360 && Math.abs(slip)<45 &&
         Math.abs(yaw)<1.5 && car.speed>0){
        this.events.push({type:'entry',text:'360° ENTRY',points:0});
        this.entry=null;
        this.rotation=0;
      }else if(!failed && (e.backwards || yaw*e.sign>0)){
        this.activeClipId=null;
        this.live.pointsPerSec=0;
        this.isDrifting=false;
        this.prevAngVel=yaw;
        return this.snap();
      }else failed=true;
    }
    if (failed || spin) {
      this.entry=null;
      this.rotation=0;
      if (this.combo > 0) this.events.push({ type: 'spin', text: 'SPIN OUT!', points: 0 });
      this.combo = 0; this.multiplier = 1; this.isDrifting = false;
      this.driftTimer = 0; this.comboTimer = 0; this.streak = [];
      this.activeClipId = null; this.touching = false;
      this.live = { angleF: 0, speedF: 0, clipMult: 1, pointsPerSec: 0, grade: 'SPIN', sideways: false };
      this.prevAngVel = car.angularVelocity;
      return this.snap();
    }

    // --- DRIFTING ---
    const grounded=car.pose?.grounded;
    const rearContact=!grounded || grounded[2] || grounded[3];
    if (onRoad && rearContact && driftMag > 15 && car.speed > 0 && speedMag > 1.65) {
      this.isDrifting = true;
      this.comboTimer = 120; // ~2s of slide-break before the combo banks
      const aF = angleFactor(driftMag);
      const sF = Math.min(1, speedMag / this.maxSpeed);
      const momentum = speedMag > this.maxSpeed * 0.6 ? 1.2 : 1.0;

      // REAR TIRES ON THE CLIPPING LINE = DOUBLE POINTS
      let clipMult = 1;
      if (inZone) {
        this.touching = true;
        clipMult = 2;
        if (best.id !== this.activeClipId) {
          if (!this.streak.includes(best.id)) {
            this.streak.push(best.id);
            this.combo += 200;
            this.events.push({
              type: sideways ? 'clip-sideways' : 'clip',
              text: sideways ? `CLIP ${this.streak.length} — REAR ON LINE ×2` : `REAR ON LINE ×2`,
              points: 200, clipId: best.id,
            });
          } else {
            this.events.push({ type: 'clip-re', text: 'BACK ON LINE ×2', points: 0, clipId: best.id });
          }
        }
      }
      this.activeClipId = inZone ? best.id : null;

      // transition (manji flick) detection
      const pv = this.prevAngVel, cv = car.angularVelocity;
      if (pv !== 0 && cv !== 0 && Math.sign(pv) !== Math.sign(cv) && Math.abs(cv) > 0.45 && Math.abs(pv) > 0.45) {
        this.combo += 200;
        this.events.push({ type: 'transition', text: 'TRANSITION +200', points: 200 });
      }
      this.prevAngVel = cv;

      const lineMult = onRoad ? 1 : 0.3;
      if (!onRoad && this.frame % 30 === 0) this.events.push({ type: 'offroad', text: 'OFF TRACK ×0.3', points: 0 });
      const throttleKiss = throttle ? 1.05 : 1.0;
      const pts = (driftMag * speedMag) * 0.1 * aF * (0.55 + 0.45 * sF) * momentum * clipMult * lineMult * throttleKiss;
      this.combo += pts;
      this.driftTimer++;
      const m = Math.min(5, Math.floor(this.driftTimer / 60) + 1);
      if (m > this.multiplier && this.driftTimer > 30) this.events.push({ type: 'mult', text: `×${m} MULTIPLIER`, points: 0 });
      this.multiplier = m;
      const g = angleGrade(driftMag);
      this.live = { angleF: aF, speedF: sF, clipMult, pointsPerSec: pts * 60, grade: g.label, gradeCls: g.cls, sideways: sideways };
      return this.snap();
    }

    // --- NOT DRIFTING: countdown to bank ---
    this.isDrifting = false;
    this.activeClipId = null; this.touching = false;
    this.prevAngVel = car.angularVelocity;
    this.live.pointsPerSec = 0;
    if (this.combo > 0) {
      this.comboTimer--;
      if (this.comboTimer <= 0) {
        const bank = Math.floor(this.combo * this.multiplier);
        this.banked += bank;
        this.lastBanked = bank;
        this.events.push({ type: 'bank', text: bank > 1500 ? `BANKED +${bank.toLocaleString()}!` : `+${bank.toLocaleString()}`, points: bank });
        this.combo = 0; this.multiplier = 1; this.driftTimer = 0; this.streak = [];
      }
    } else {
      this.comboTimer = 0; this.driftTimer = 0;
    }
    return this.snap();
  }
  snap() {
    return {
      banked: Math.floor(this.banked),
      combo: Math.floor(this.combo),
      multiplier: this.multiplier,
      isDrifting: this.comboTimer > 0,
      activeClipId: this.activeClipId,
      touching: this.touching,
      streak: this.streak.length,
      offRoad: this.offRoad,
      live: this.live,
      events: this.events,
    };
  }
  get total() { return Math.floor(this.banked + this.combo * this.multiplier); }
}
