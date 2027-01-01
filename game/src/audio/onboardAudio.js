// Sideways recorded onboard ambience and throttle-gated turbo spool.
// Separate from CarAudio/TurboVoice: existing engines, BOV and music are untouched.
export const TURBO_CAMERA_GAIN = Object.freeze({
  gopro: 1.0, hood: 0.88, chase: 0.72, side: 0.58,
  drone: 0.42, highDrone: 0.28, overhead: 0.30, fly: 0.30, pinned: 0.30, '2d': 0.60,
});
const FILES = Object.freeze({
  ambient: 'inside-car-audio-go-pro.mp3',
  storm: 'inside-car-storm-audio-gopro.mp3',
  exteriorStorm: 'outside-car-storm-rain.mp3',
  spool: 'turbo-spool.mp3',
});
// Spool trim is ~11.5 dB lower than Consolidated Repair, before view attenuation.
export const SPOOL_DELAY = 1.0;
export const SPOOL_ATTACK = 0.8;
const LEVELS = Object.freeze({ ambient: 1.0, storm: 1.0, exteriorStorm: 1.0, spool: 0.75 });
const TARGET_DB = { ambient:-25,storm:-20,exteriorStorm:-18,spool:-23 };
// Peak-constrained per-clip normalization. Spool is especially quiet (-43 dB RMS).
export function normalizeClip(buffer,key){let sum=0,peak=0,n=0;for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++){sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));n++;}}const rms=Math.sqrt(sum/Math.max(1,n)),gain=Math.min(64,10**(TARGET_DB[key]/20)/Math.max(rms,1e-8));for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++){const x=a[i]*gain,ax=Math.abs(x);a[i]=ax<=.55?x:Math.sign(x)*(.55+.23*Math.tanh((ax-.55)/.23));}}return gain;}

export function onboardMix({ active = false, view = 'chase', weather = 'clear', throttle = false } = {}) {
  if (!active) return { ambient: 0, storm: 0, exteriorStorm: 0, spool: 0 };
  const mounted = view === 'gopro';
  // The renderer's two mounted first-person presets are GoPro and Hood.
  const firstPerson = mounted || view === 'hood';
  const wet = weather === 'rain' || weather === 'storm';
  return {
    ambient: mounted ? LEVELS.ambient : 0,
    storm: firstPerson && wet ? LEVELS.storm : 0,
    exteriorStorm: !firstPerson && wet ? LEVELS.exteriorStorm : 0,
    spool: throttle ? LEVELS.spool * (TURBO_CAMERA_GAIN[view] ?? TURBO_CAMERA_GAIN.chase) : 0,
  };
}

// At the loop seam the tail blends into the samples immediately preceding
// loopStart. This keeps the intro intact and the wrap continuous. For the
// spool recording, the audible rise is the intro; the sustained whistle
// (0.45–2.65 s) loops until the pedal is released. Its recorded tail is not used.
export function prepareLoop(ctx, source, key) {
  const sr = source.sampleRate;
  const spool = key === 'spool';
  const start = Math.round((spool ? 0.45 : 0.65) * sr);
  const end = spool ? Math.min(source.length, Math.round(2.65 * sr)) : source.length;
  const fade = Math.min(start, Math.round((spool ? 0.065 : 0.65) * sr), Math.floor((end - start) / 2));
  if (fade < 2 || end <= start) return { buffer: source, loopStart: 0, loopEnd: source.duration, offset: 0 };
  const buffer = ctx.createBuffer(source.numberOfChannels, end, sr);
  for (let c = 0; c < source.numberOfChannels; c++) {
    const input = source.getChannelData(c), output = buffer.getChannelData(c);
    output.set(input.subarray(0, end));
    for (let i = 0; i < fade; i++) {
      const a = 0.5 - 0.5 * Math.cos(Math.PI * i / (fade - 1));
      output[end - fade + i] = input[end - fade + i] * (1 - a) + input[start - fade + i] * a;
    }
  }
  return { buffer, loopStart: start / sr, loopEnd: end / sr, offset: spool ? .15 : start / sr };
}

export class OnboardAudio {
  constructor(bus, loadClip) {
    this.ctx = bus.ctx;
    this.dest = bus.sfx || bus.input;
    this.assets = {};
    this.voices = {};this.errors={};this.gains={};this.lastState={};
    this.held = 0;
    // Independent loads: a missing recording never prevents engine audio.
    this.loading = Promise.allSettled(Object.entries(FILES).map(async ([key, file]) => {
      try {
        this.assets[key] = prepareLoop(this.ctx, await loadClip(file), key);
        this.gains[key]=normalizeClip(this.assets[key].buffer,key);
        console.info('[Onboard audio ready]',file,'gain',this.gains[key].toFixed(2));
      } catch (err) {
        this.errors[key]=String(err);console.error('[Sideways onboard audio] Could not load ' + file, err);
      }
    }));
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.stopAll(); });
    }
  }
  update(state) {
    // Real pedal hold, not engine RPM or the temporary downshift rev-match blip.
    // A shift interrupts the current spool even if the driver stays on throttle.
    const active = !!state.active && this.ctx.state === 'running';
    const eligible = active && !!state.throttle && !state.shifting;
    if (eligible) this.held = Math.min(SPOOL_DELAY, this.held + Math.max(0, Math.min(0.1, Number(state.dt) || 0)));
    else this.interruptSpool();
    const spooling = eligible && this.held >= SPOOL_DELAY - 1e-6;
    this.lastState={...state,active,heldSeconds:this.held,spoolEligible:spooling};
    const gains = onboardMix({...state, active, throttle:spooling});
    // Spool pressure follows engine load and speed through the gear.
    // Vary the existing loop continuously, without retriggering its attack.
    const spool = Math.min(1, Math.max(0, ((state.rpm ?? 6000)-1400)/4600));
    gains.spool *= (.18+.82*spool) * (state.load ?? 1);
    for (const key of Object.keys(FILES)) this.setVoice(key, gains[key]);
    this.voices.spool?.source.playbackRate.setTargetAtTime(.78+.27*spool, this.ctx.currentTime, .09);
  }
  interruptSpool() {
    this.held = 0;
    this.stopVoice('spool');
  }
  setVoice(key, target) {
    const voice = this.voices[key];
    if (target <= 0) {
      if (voice) this.stopVoice(key);
      return;
    }
    if (!this.assets[key]) return;
    const t = this.ctx.currentTime;
    if (voice) {
      if (target !== voice.target) {
        // Camera gain is independent of the spool attack envelope.
        voice.mix.gain.setTargetAtTime(target, t, 0.06);
        voice.target = target;
      }
      return;
    }
    const asset = this.assets[key];
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const mix = this.ctx.createGain();
    mix.gain.value = target;
    source.buffer = asset.buffer;
    source.loop = true;
    source.loopStart = asset.loopStart;
    source.loopEnd = asset.loopEnd;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + (key === 'spool' ? SPOOL_ATTACK : 0.12));
    source.connect(gain);
    gain.connect(mix);
    mix.connect(this.dest);
    source.onended = () => { source.disconnect(); gain.disconnect(); mix.disconnect(); };
    source.start(t, asset.offset);
    this.voices[key] = { source, gain, mix, target };
  }
  stopVoice(key) {
    const voice = this.voices[key];
    if (!voice) return;
    delete this.voices[key];
    const t = this.ctx.currentTime;
    // Five milliseconds only to avoid a digital click, not a simulated spool-down.
    const end = t + (key === 'spool' ? 0.005 : 0.08);
    const param = voice.gain.gain;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
    else { const value = param.value; param.cancelScheduledValues(t); param.setValueAtTime(value, t); }
    param.linearRampToValueAtTime(0, end);
    voice.source.stop(end);
  }
  diagnostics(){return {state:this.lastState,loaded:Object.keys(this.assets),errors:{...this.errors},normalization:{...this.gains},playing:Object.fromEntries(Object.entries(this.voices).map(([k,v])=>[k,v.target]))};}
  stopAll() {
    this.held = 0;
    for (const key of Object.keys(this.voices)) this.stopVoice(key);
  }
}
