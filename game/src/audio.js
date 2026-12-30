import { turboLevel } from './progression.js';
// Sampled-only audio. Engine = per-car granular synth (markeasting model:
// looped on/off-throttle x low/high-rpm recordings, pitched by the sim's
// real rpm with equal-power rpm/load crossfades + limiter rattle),
// a different engine per car. Skid loop + alternating turbo BOV complete the
// mix.
// Short UI stingers (score events) are the only synthesized sounds, and
// they're rate-capped. Garage mixes (Song1-7-Garage, FX baked in the owner's
// DAW) play in the menu; the dry clips (11 songs) rotate on track — all flat through
// the shared bus, no DSP on our side. Mute-safe.
import { getBus, resumeBus, setBusMuted, setBusSfxVolume } from './audio/audioBus.js';
import { CarAudio } from './audio/carAudio.js';
import { MusicPlayer } from './audio/musicPlayer.js';
import { OnboardAudio } from './audio/onboardAudio.js';

function recordedEngineSet(folder, prefix, rpms, limiterRpm, sim) {
  const base = `engines/${folder}/${prefix}`;
  return {
    clips: [
      ...rpms.map(rpm => `${base}_on_${rpm}.mp3`),
      ...rpms.map(rpm => `${base}_off_${rpm}.mp3`),
    ],
    limiter: `${base}_limiter.mp3`,
    limiterRpm,
    vol: 1.0,
    limiterVol: 0.55,
    sim,
  };
}

// blow-off: every car carries BOTH clips and the TurboVoice toggles between
// them on each lift (bov-1, bov-2, bov-1, …), so back-to-back shifts alternate.
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false; this.ready = false;
    this.audible = false; // true only while actually driving — the CAR stack
    // stays silent in menus (music keeps playing through the shared bus)
    this._stingAt = {}; // per-kind last-fire times (anti machine-gun)
    this.clips = {}; this._clipP = {};
    this.car = null; this.carId = null; this.carGen = 0;
    this.lastT = 0;
    this.onboard = null;
    // Owner's mixes: Garage mp3s in the menu, dry clips on track.
    // Routed through the shared bus so the mute button covers music too.
    try { this.music = new MusicPlayer(); } catch { this.music = null; }
  }
  playMenu() { try { this.ensure(); if (this.music) this.music.playMenu(); } catch {} }
  playRace(trackId) { try { this.ensure(); if (this.music) this.music.playRace(trackId); } catch {} }
  musicNext() { try { this.ensure(); if (this.music) this.music.next(); } catch {} }
  musicPrev() { try { this.ensure(); if (this.music) this.music.prev(); } catch {} }
  musicToggle() { try { this.ensure(); return this.music ? this.music.toggle() : false; } catch { return false; } }
  musicLabel() { try { return (this.music && this.music.label()) || ''; } catch { return ''; } }
  ensure() {
    if (this.ctx) { resumeBus(); this.ensureOnboard(); if (this.music && this.music.mode === 'none') this.music.playMenu(); return; }
    try {
      this.ctx = getBus().ctx;
      resumeBus();
      this.ready = true;
      this.ensureOnboard();
      if (this.music && this.music.mode === 'none') this.music.playMenu();
    } catch (err) { console.error('[Sideways audio initialization]',err); }
  }
  ensureOnboard(){
    if(!this.onboard && this.ctx){try{this.onboard=new OnboardAudio(getBus(),name=>this.clip(name));}catch(err){console.error('[Onboard audio initialization]',err);}}
  }
  diagnostics(){return {context:this.ctx?.state||'not initialized',audible:this.audible,muted:this.muted,...(this.onboard?.diagnostics()||{}),spatial:this.car?.spatial?.state||null};}
  async clip(name) {
    // fetch + decode once, then cache. Concurrent callers share the promise.
    // Engine and effect clips can be MP3 or WAV; the name carries the format.
    if (this.clips[name]) return this.clips[name];
    if (!this._clipP[name]) this._clipP[name] = (async () => {
      const res = await fetch(new URL('./audio/clips/' + name, import.meta.url));
      if (!res.ok) throw new Error('clip ' + name+' HTTP '+res.status);
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
      this.clips[name] = buf;
      return buf;
    })();
    try{return await this._clipP[name];}catch(err){delete this._clipP[name];throw err;}
  }
  // Each car uses the owner's own recorded on/off throttle RPM sweep.
  engineSetFor(id) {
    switch (id) {
      case 'cheby': return recordedEngineSet('chevelle', 'engchev',
        [1000, 2028, 3035, 4016, 5028, 6025, 6804], 7000, {
          engine: { idle: 1000, limiter: 7000, soft_limiter: 6950, limiter_ms: 0, inertia: 0.8, engine_braking: 340 },
          drive: { shiftTime: 10, upTime: 120, downTime: 180, damping: 6 },
        });
      case 'subie':
      case 'e46':
      case 'bmv': return recordedEngineSet('bmw-e30', 'enge30',
        [1000, 2008, 3006, 4014, 5012, 6008, 7028], 8200, {
          engine: { idle: 1400, limiter: 8200, soft_limiter: 8200, limiter_ms: 0, inertia: 1.0, engine_braking: 340 },
          drive: { shiftTime: 100, upTime: 120, downTime: 180, damping: 12 },
        });
      default: return recordedEngineSet('mustang', 'engmust',
        [1000, 2002, 3005, 4018, 5011, 6008, 6920], 9000, {
          engine: { idle: 1400, limiter: 9000, soft_limiter: 8950, limiter_ms: 0, inertia: 1.0, engine_braking: 340 },
          drive: { shiftTime: 50, upTime: 120, downTime: 180, damping: 16 },
        });
    }
  }
  async setCar(id) {
    // (Re)build the per-car voice stack. Generation-guarded so rapid
    // car cycling only keeps the latest. Applies the current audible flag.
    const my = ++this.carGen;
    this.carId = id;
    if (!turboLevel(id)) this.onboard?.interruptSpool?.();
    this.onboard?.interruptSpool();
    if (!this.ctx) return;
    try {
      const set = this.engineSetFor(id);
      // Per-car recorded RPM sweeps: every clip preloaded + decoded before the engine
      // starts; a clip that fails to load is skipped, the limiter too.
      const skidP = this.clip('skid.mp3');
      const bovPs = [this.clip('bov-1.mp3'), this.clip('bov-2.mp3')];
      if (set.clips) {
        const bufs = await Promise.all(
          set.clips.map((n) => this.clip(n).catch(() => null)));
        let lim = null;
        try { lim = set.limiter ? await this.clip(set.limiter) : null; }
        catch { lim = null; }
        const [s, b1, b2] = await Promise.all([skidP, ...bovPs]);
        if (my !== this.carGen || !this.ready) return;
        const prev = this.car;
        const bovs = [b1, b2].filter(Boolean);
        const points = [];
        set.clips.forEach((n, i) => { if (bufs[i]) points.push({ name: n, buf: bufs[i] }); });
        this.car = new CarAudio({
          engine: {
            points,
            limiter: lim ? { buf: lim, vol: set.limiterVol } : null,
            limiterRpm: set.limiterRpm,
            vol: set.vol,
          },
          squeal: s, bov: bovs.length > 1 ? bovs : bovs[0],
          sim: set.sim,
        });
        this.car.setAudible(this.audible);
        if (prev) prev.dispose();
        return;
      }
      // Legacy 4-voice sets (458 / BAC): unchanged path.
      const [onH, onL, offH, offL, lim, s, b1, b2] = await Promise.all([
        this.clip(set.on_high[0]),
        this.clip(set.on_low[0]),
        this.clip(set.off_high[0]),
        this.clip(set.off_low[0]),
        this.clip(set.limiter[0]),
        this.clip('skid.mp3'),
        this.clip('bov-1.mp3'),
        this.clip('bov-2.mp3'),
      ]);
      if (my !== this.carGen || !this.ready) return;
      const prev = this.car;
      const bovs = [b1, b2].filter(Boolean);
      const V = (key) => ({ buf: { on_high: onH, on_low: onL, off_high: offH, off_low: offL }[key], rpm: set[key][1], vol: set[key][2] });
      this.car = new CarAudio({
        engine: {
          voices: { on_low: V('on_low'), off_low: V('off_low'), on_high: V('on_high'), off_high: V('off_high') },
          limiter: { buf: lim, vol: set.limiter[1] },
          limiterRange: set.range,
        },
        squeal: s, bov: bovs.length > 1 ? bovs : bovs[0],
        sim: set.sim,
      });
      this.car.setAudible(this.audible);
      if (prev) prev.dispose();
    } catch { /* voices stay silent; stingers still work */ }
  }
  setRunning(r) {
    // driving <-> menu/pause/gameover: gate the car stack so it can never
    // idle behind the menus. Stingers (tone()) are unaffected.
    this.audible = !!r;
    if (this.car) this.car.setAudible(this.audible);
    if (!this.audible) this.stopEnvironment();
  }
  updateEnvironment({ view, weather, throttle, active, dt }) {
    this.ensureOnboard();
    if (!this.onboard) return;
    const visible = typeof document === 'undefined' || !document.hidden;
    const drive = this.car?.simD;
    const shifting = !!drive && (drive.gear === 0 || drive.downShift);
    this.onboard.update({ view, weather, throttle, dt, shifting, gear: drive?.gear,
      active: !!active && this.audible && visible });
  }
  updateSpatial(rendererDebug, unitsPerMeter, view) {
    this.car?.spatial?.update(rendererDebug, unitsPerMeter, view);
  }
  stopEnvironment() { if (this.onboard) this.onboard.stopAll(); }
  setMuted(m) {
    this.muted = !!m;
    if (!this.ctx) return;
    setBusMuted(this.muted);
  }
  setMusicVolume(f) {
    // Track-song slider: 0..1 fraction of the designed mix level.
    try { this.ensure(); if (this.music) this.music.setRaceLevel(f); } catch {}
  }
  setMenuVolume(f) {
    // Garage-song slider: 0..1 fraction of the designed mix level.
    try { this.ensure(); if (this.music) this.music.setMenuLevel(f); } catch {}
  }
  setSfxVolume(f) {
    // Game-volume slider: 0..1 fraction (engine/skid/BOV/stingers).
    try { this.ensure(); setBusSfxVolume(f); } catch {}
  }
  update(dt, speed, driftAngle, up, down, reversing, topSpeed, accel) {
    // Called once per 1/60 physics substep with the step dt. Folds raw sim
    // numbers into the carState the CarAudio stack understands; the stack
    // runs the reference drivetrain + voices. Returns the drivetrain's rpm
    // so the game can show it (tach) — physics readback is untouched.
    // Reverse loads the engine; the foot brake drags the geartrain
    // while moving forward instead of revving it.
    if (!this.ready || !this.ctx || !this.car) return NaN;
    if (!(dt > 0) || dt > 0.1) dt = 1 / 60;
    const sp = Math.abs(speed);
    const top = topSpeed > 1 ? topSpeed : 10;
    const dr = reversing ? Math.abs(((driftAngle % 180 + 270) % 180) - 90) : Math.abs(driftAngle);
    const s01 = Math.min(1, sp / top);
    const slip = (dr <= 6 || sp <= 3) ? 0 : Math.min(1.2, (dr - 6) / 24);
    const rev = !!reversing;
    // Engine pull follows the tune's power: same 0.2-stock normalization
    // the physics engine force uses, so a weak setup revs lazy and a hot
    // one snaps. Clamped so a stray tune value can't neuter or nuke it.
    const pull = Math.min(1.6, Math.max(0.4, (accel || 0.2) / 0.2));
    const previousShift = this.car._lastShift;
    const previousGear = this.car.simD.gear;
    this.car.turboEnabled = turboLevel(this.carId) > 0;
    this.car.update(dt, {
      speed01: s01,
      throttle01: (up || (down && rev)) ? 1 : 0,
      brake: !!down && !rev,
      reversing: rev,
      slip01: slip,
      airborne: false,
      stalled: !this.audible,
      pull,
    });
    // Gear changes happen in the actual audio drivetrain, even with the pedal down.
    // Cut on the exact sim substep, rather than waiting for another render frame.
    if (this.car._lastShift !== previousShift || this.car.simD.gear !== previousGear ||
        this.car.simD.gear === 0 || this.car.simD.downShift) this.onboard?.interruptSpool();
    return this.car.rpm;
  }
  tone({ f0 = 660, f1 = null, dur = 0.12, type = 'triangle', gain = 0.1, delay = 0 }) {
    if (!this.ready || this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0);
      if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      // stingers ride the game (sfx) bus so the game-volume slider scales
      // them with the engine/skid/BOV — mute is still gated above.
      try { g.connect(getBus().sfx || this.ctx.destination); }
      catch { g.connect(this.ctx.destination); }
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch {}
  }
  weatherThunder() {
    if (!this.ready || this.muted || !this.ctx) return;
    try {
      const ctx = this.ctx, bus = getBus(), now = ctx.currentTime + 0.72;
      const duration = 2.8, length = Math.ceil(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        low += (white - low) * 0.035;
        const t = i / ctx.sampleRate;
        const envelope = t < 0.08 ? t / 0.08 : Math.exp(-(t - 0.08) * 1.35);
        data[i] = low * envelope;
      }
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = buffer;
      filter.type = 'lowpass'; filter.frequency.value = 170; filter.Q.value = 0.65;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.21, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter); filter.connect(gain); gain.connect(bus.sfx || ctx.destination);
      src.start(now); src.stop(now + duration + 0.02);
    } catch {}
  }
  sting(kind, arg) {
    // short musical stingers for score events (one-shots, never loops).
    // Rapid-fire kinds (transitions mid-manji, scrape bursts) are rate-capped
    // so they can't stack into a wall of noise; rare kinds always play.
    const GAP = { transition: 0.35, scrape: 0.5, wall: 0.30, clip: 0.15, 'clip-re': 0.15, 'clip-sideways': 0.12 };
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (GAP[kind] && now - (this._stingAt[kind] || -9) < GAP[kind]) return;
    this._stingAt[kind] = now;
    switch (kind) {
      case 'clip-sideways': // rear on the line: bright two-note chirp
        this.tone({ f0: 740, dur: 0.07, gain: 0.10 });
        this.tone({ f0: 1180, dur: 0.10, gain: 0.10, delay: 0.07 });
        break;
      case 'clip':
        this.tone({ f0: 660, dur: 0.09, gain: 0.07 });
        break;
      case 'clip-re':
        this.tone({ f0: 520, dur: 0.08, gain: 0.06 });
        break;
      case 'mult': { // multiplier up: rising arp, higher for bigger ×
        const m = Math.max(2, arg || 2), base = 440 * Math.pow(2, (m - 2) / 6);
        [0, 4, 7].forEach((st, i) => this.tone({ f0: base * Math.pow(2, st / 12), dur: 0.09, gain: 0.09, delay: i * 0.06 }));
        break;
      }
      case 'milestone': // combo threshold smashed: fifth leap
        this.tone({ f0: 523, dur: 0.09, gain: 0.11 });
        this.tone({ f0: 784, dur: 0.09, gain: 0.11, delay: 0.08 });
        this.tone({ f0: 1046, dur: 0.16, gain: 0.12, delay: 0.16 });
        break;
      case 'bank': // coin-register arp
        [523, 659, 784, 1046].forEach((f, i) => this.tone({ f0: f, dur: 0.12, gain: 0.10, delay: i * 0.07 }));
        break;
      case 'transition': // fixed soft fifth — never a pitch slide (no winding)
        this.tone({ f0: 440, dur: 0.09, type: 'sine', gain: 0.07 });
        this.tone({ f0: 587, dur: 0.11, type: 'sine', gain: 0.07, delay: 0.07 });
        break;
      case 'wall':
        this.tone({ f0: 110, f1: 45, dur: 0.22, type: 'square', gain: 0.12 });
        break;
      case 'scrape': // short low click, not a tire-like hiss
        this.tone({ f0: 130, dur: 0.06, type: 'triangle', gain: 0.05 });
        break;
      default:
        this.tone({ f0: 660, dur: 0.12, type: 'square', gain: 0.06 });
    }
  }
  blip(freq = 660) {
    this.tone({ f0: freq, dur: 0.15, type: 'square', gain: 0.06 });
  }
}
