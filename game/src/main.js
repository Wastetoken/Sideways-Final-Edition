import { bindRecorder } from './recorderUI.js';
import {launch as CARS} from './roster.js';
import { applyBuild, finishRun } from './progression.js';
import { createRaceMenu } from './raceMenu.js';
import { rounds, modes, amount, runValue } from './championship.js';
let raceMenu;
/* warehouse-v5 */
import { Game } from './game.js';
import { bindDynoMenu } from './audio/dynoMenu.js';
import { GameAudio } from './audio.js';
import { BUILD, DRIFT_DEFAULTS, REDLINE_RPM, setupValues, ensureRapier, setGroundSampler, setGroundSamplerEx, setGroundScale, setWorldScale, getBodyState, getPhysicsBackend } from './physics.js';
import { defaultTrack, DEFAULT_IDS } from './tracks.js';
 import { store } from './store.js';
 import { createNet, trackName, trophyFor } from './net.js';
import { LEVIN_DEFAULTS } from './levin.js';
import { missionsFor } from './missions.js';
import { ensureViewportFit, detectHardware, createGovernor } from './hardware.js';
import { weatherProfile } from './weather.js';
import { matchesGameShortcut } from './shortcuts.js';

const $ = id => document.getElementById(id);
const body = document.body;

let sprites = null, sheetImg = null, carImg = null;
const ART = {}; // url -> Image (drift park art + mask)
 let game = null, audio = null;
 let net = null, chatOpen = false, chatUnread = 0;
let view3d = null, view3dLoading = false;
// Two 3D tracks — no custom tracks, no builder.
let driveTrackId = 'sideways';
let driveMode = 'freeroam';
let carIdx = 0; // index into CARS (persisted via settings.car)
let settings = { zoom: 0.55, muted: false, view: 'chase', tune: {}, car: 'ae86', mods: { ...LEVIN_DEFAULTS }, owned: {}, wallet: 0, timeOfDay: 'day', weather: 'clear' };

let menuScreenId = 'garage', trackIdx = 0, garage = null;

// ---------- CAR TUNE (owner's params, user numbers; applied live) ----------
// Keep saved slider keys and display the same coefficients the sim uses.
const pct=n=>Math.round(n*100)+'%';
const TUNE_DEFS = [
  {key:'turnFactor',label:'Steering rate',min:.08,max:.6,step:.01,
   lo:'Slower',hi:'Faster',value:t=>pct(t.rackRate),
   tip:'Changes how fast the wheels turn in and unwind.'},
  {key:'steeringTravel',label:'Maximum steering angle',min:18,max:58,step:1,
   lo:'Short travel',hi:'Full lock',value:(_,v)=>v+'°',
   tip:'Full input reaches this inner wheel angle at every speed.'},
  {key:'diffLock',label:'Differential lock',min:0,max:100,step:5,
   lo:'Open',hi:'Tight',value:(_,v)=>v+'%',
   tip:'Higher lock transfers more torque between the rear wheels under power.'},
  {key:'driftFactor',label:'Rear tire grip',min:.6,max:3.5,step:.05,
   lo:'More grip',hi:'Easier breakaway',value:t=>pct(t.rearGrip),
   tip:'Adjusts cornering grip. Lower settings also reduce straight-line traction more gradually.'},
  {key:'oversteer',label:'Rear cornering stiffness',min:.5,max:2.9,step:.05,
   lo:'Firm',hi:'Soft',value:t=>pct(t.rearStiffness),
   tip:'Softer rear tires build lateral force more slowly and allow more rotation.'},
  {key:'accelerationFactor',label:'Drive torque',min:.1,max:.3,step:.01,group:'Perf',
   lo:'Gentle',hi:'Aggressive',value:t=>pct(t.axleTorque)+' torque · '+pct(t.drive)+' power limit',
   tip:'Sets midrange torque and peak power relative to the fitted engine. Launch clutch engagement builds progressively.'},
  {key:'maxSpeed',label:'Gearing',min:3,max:7,step:.5,group:'Perf',
   lo:'Short',hi:'Tall',value:t=>Math.round(225*t.gearing)+' km/h',
   tip:'Shows fifth gear at redline. Shorter gearing increases wheel torque and shifts earlier.'},
  {key:'abs',label:'Anti-lock brakes',min:0,max:1,step:1,group:'Perf',
   lo:'Off',hi:'On',value:(_,v)=>v?'On':'Off',
   tip:'Pulses the foot brake at each slipping wheel. The handbrake always bypasses ABS.'},
  {key:'brakeBias',label:'Front brake bias',min:50,max:80,step:1,group:'Perf',
   lo:'More rear',hi:'More front',value:(_,v)=>v+'%',
   tip:'More front bias keeps the rear settled. Shift rearward to rotate on entry.'},
  {key:'decelerationFactor',label:'Brake pressure',min:.04,max:.34,step:.01,group:'Perf',
   lo:'Light',hi:'Heavy',value:t=>pct(t.brake),
   tip:'Higher pressure slows the car harder until the tires lock.'},
  {key:'eBrakeDecay',label:'Handbrake pressure',min:.95,max:.999,step:.001,group:'Perf',
   lo:'Lock quickly',hi:'Light drag',value:t=>pct(t.hand),
   tip:'Sets how sharply a tap of the handbrake slows the rear wheels.'},
  {key:'maxReverseSpeed',label:'Reverse gearing',min:-8,max:-2,step:.5,group:'Perf',
   lo:'Fast',hi:'Slow',value:t=>(3.6*t.reverse).toFixed(1)+' km/h',
   tip:'Sets the reverse gear limit. Stop and press the brake again to back up.'}
];
document.body.dataset.physics=BUILD;
function tuneVal(d) {
  const raw=settings.tune?.[d.key];
  return Number.isFinite(raw) ? Math.max(d.min, Math.min(d.max,raw)) : DRIFT_DEFAULTS[d.key];
}
function tuneReadout(d,v) {
  return d.value(setupValues({...DRIFT_DEFAULTS,[d.key]:v}),v);
}
function applyTune() {
  if (!game) return;
  Object.assign(game.params, DRIFT_DEFAULTS);
  for (const d of TUNE_DEFS) game.params[d.key] = tuneVal(d);
  if (game.recorder?.active) game.recorder.checkSetup();
  applyBuild(game.params,settings.car);
  Object.assign(game.params, { zoom: settings.zoom });
  game.params.weatherWetness = weatherProfile(currentWeather()).wetness;
  game.params.weatherWetnessTarget = game.params.weatherWetness;
  if (game.score) game.score.maxSpeed = game.params.maxSpeed;
}
function buildTuneUI() {
  for (const d of TUNE_DEFS) {
    const host = $(d.group === 'Perf' ? 'tunePerf' : 'tuneHand');
    const row = document.createElement('div');
    row.className = 'tuneRow';
    const lab = document.createElement('label');
    lab.textContent = d.label;
    const out = document.createElement('output');
    out.id = 'tuneOut_' + d.key;
    out.textContent = tuneReadout(d,tuneVal(d));
    const inp = document.createElement('input');
    inp.id='tune_'+d.key; lab.htmlFor=inp.id;
    inp.type = 'range'; inp.min = d.min; inp.max = d.max; inp.step = d.step;
    inp.value = tuneVal(d);
    // Direction ends: what each side of the slider means (always visible).
    const dirs = document.createElement('div');
    dirs.className = 'tuneDirs';
    const loEl = document.createElement('span');
    loEl.textContent = d.lo || '';
    const hiEl = document.createElement('span');
    hiEl.textContent = d.hi || '';
    dirs.append(loEl, hiEl);
    const hint = document.createElement('div');
    hint.className = 'tuneHint';
    hint.id = 'tuneHint_' + d.key;
    hint.textContent = d.tip;
    inp.oninput = () => {
      const v = Number(inp.value);
      settings.tune[d.key] = v;
      store.saveSettings(settings);
      out.textContent = tuneReadout(d,v);
      applyTune();
    };
    row.append(lab, out, inp, dirs, hint);
    host.appendChild(row);
  }
  $('tuneReset').onclick = () => {
    settings.tune = {};
    store.saveSettings(settings);
    syncTuneUI();
    applyTune();
  };
  $('tuneModal').querySelector('h2').textContent='Car tune · '+BUILD;
  $('tuneClose').onclick = () => { $('tuneModal').hidden = true; };
  $('tuneBtn').onclick = () => { $('tuneModal').hidden = false; };
  const tuneMenuBtn = $('tuneMenuBtn');
  if (tuneMenuBtn) tuneMenuBtn.onclick = () => { $('tuneModal').hidden = false; };
}
function syncTuneUI() {
  for (const d of TUNE_DEFS) {
    const out = document.querySelector('#tuneOut_' + d.key);
    const inp = out ? out.parentElement.querySelector('input') : null;
    if (out) out.textContent = tuneReadout(d,tuneVal(d));
    if (inp) inp.value = tuneVal(d);

  }
}

// ---------- LIGHTING (owner-tunable rig; render3d owns the values) ----------
// Same slider UI + persistence pattern as the car tune. Applies live onto the
// 3D view in day and night: sun/moon, ambient, exposure and fog scale around
// the day rig by daylight and drive the night rig directly; headlights,
// stadium floods and moon shadows are real lights that only exist at night
// (marked in their labels). The ambient-fill slider is the washed-shadow
// dial: shadowed surfaces can only ever be as dark as the ambient light
// hitting them.
const LIGHT_DEFS = [
  { key: 'moon', label: 'Sun / moon light', min: 0, max: 3, step: 0.05 },
  { key: 'amb', label: 'Ambient fill (washes shadows)', min: 0, max: 2, step: 0.05 },
  { key: 'expo', label: 'Exposure', min: 0.4, max: 1.6, step: 0.05 },
  { key: 'shadows', label: 'Moon shadows (night)', type: 'check' },
  { key: 'fog', label: 'Fog', min: 0, max: 0.001, step: 0.00002 },
  { key: 'motionBlur', label: 'Motion blur', min: 0, max: 2, step: 0.1 },
  { key: 'head', label: 'Headlights', min: 0, max: 4000, step: 50 },
  { key: 'cone', label: 'Headlight cone', min: 0.2, max: 1.0, step: 0.02 },
  { key: 'stad', label: 'Stadium floods (night)', min: 0, max: 4000, step: 50 },
  { key: 'floods', label: 'Stadium floodlights on/off', type: 'check' },
  { key: 'beam', label: 'Floodlight beams', min: 0, max: 1, step: 0.05 },
  { key: 'glow', label: 'Lamp glow halos', min: 0, max: 1, step: 0.05 },
  { key: 'lamp', label: 'Lamp lens brightness (night)', min: 0, max: 10, step: 0.5 },
  { key: 'bloom', label: 'Bloom strength', min: 0, max: 1.5, step: 0.05 },
  { key: 'bloomT', label: 'Bloom threshold', min: 0, max: 2, step: 0.05 },
  { key: 'brake', label: 'Brake flare', min: 0, max: 8, step: 0.1 },
  { key: 'brakeIdle', label: 'Taillight idle glow', min: 0, max: 2, step: 0.05 },
];
const LIGHT_FALLBACK = { motionBlur: 1, moon: 1.0, amb: 0.45, expo: 1.0, shadows: 1, fog: 0.00026, head: 2000, cone: 0.6, stad: 1200, floods: 1, beam: 0.16, glow: 0.3, lamp: 3, bloom: 0.35, bloomT: 1.6, brake: 4, brakeIdle: 0.7 };
const lightVal = (key) => {
  if (settings.light && settings.light[key] !== undefined) return settings.light[key];
  if (view3d && view3d.getLights) { try { return view3d.getLights()[key]; } catch {} }
  return LIGHT_FALLBACK[key];
};
function pushLight(key, v) {
  if (!settings.light || typeof settings.light !== 'object') settings.light = {};
  settings.light[key] = v;
  store.saveSettings(settings);
  if (view3d) { try { view3d.setLight(key, v); } catch {} }
}
function buildLightUI() {
  const host = $('lightPane');
  if (!host) return;
  for (const d of LIGHT_DEFS) {
    const row = document.createElement('div');
    row.className = 'tuneRow';
    const lab = document.createElement('label');
    lab.textContent = d.label;
    row.appendChild(lab);
    if (d.type === 'check') {
      const inp = document.createElement('input');
      inp.type = 'checkbox'; inp.id = 'lightIn_' + d.key;
      inp.checked = !!lightVal(d.key);
      inp.style.cssText = 'width:22px;height:22px;justify-self:end;align-self:center';
      inp.onchange = () => pushLight(d.key, inp.checked ? 1 : 0);
      row.appendChild(inp);
    } else {
      const out = document.createElement('output');
      out.id = 'lightOut_' + d.key;
      out.textContent = lightVal(d.key);
      const inp = document.createElement('input');
      inp.type = 'range'; inp.id = 'lightIn_' + d.key;
      inp.min = d.min; inp.max = d.max; inp.step = d.step;
      inp.value = lightVal(d.key);
      inp.oninput = () => {
        const v = Number(inp.value);
        out.textContent = v;
        pushLight(d.key, v);
      };
      row.append(out, inp);
    }
    host.appendChild(row);
  }
  $('lightReset').onclick = () => {
    settings.light = {};
    store.saveSettings(settings);
    if (view3d) { try { view3d.resetLights(); } catch {} }
    syncLightUI();
  };
  // The LIGHTS button was never wired, so the panel could not even be
  // opened. Sync on open so the sliders show the live rig values.
  const lightBtn = $('lightBtn'), lightModal = $('lightModal'), lightClose = $('lightClose');
  if (lightBtn && lightModal) lightBtn.onclick = () => { syncLightUI(); lightModal.hidden = false; };
  if (lightClose && lightModal) lightClose.onclick = () => { lightModal.hidden = true; };
}
function syncLightUI() {
  for (const d of LIGHT_DEFS) {
    if (d.type === 'check') {
      const inp = document.querySelector('#lightIn_' + d.key);
      if (inp) inp.checked = !!lightVal(d.key);
      continue;
    }
    const out = document.querySelector('#lightOut_' + d.key);
    const inp = document.querySelector('#lightIn_' + d.key);
    if (out) out.textContent = lightVal(d.key);
    if (inp) inp.value = lightVal(d.key);
  }
}

// ---------- 3D presentation (reads sim state only; never touches physics) ----------
const isMobileDevice = () => (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) &&
  (window.matchMedia ? matchMedia('(pointer:coarse)').matches : Math.min(screen.width, screen.height) < 500);
let view3dPromise = null; // shared in-flight creation (drive must await it, not bail to 2D)
async function ensureView3D() {
  if (view3d) return view3d;
  // Creation in flight (menu warm-up): join it instead of returning null —
  // the old early-return sent drive() down the 2D fallback path with
  // fences cleared, then the warm view arrived ownerless mid-run.
  if (!view3dPromise) {
    view3dLoading = true;
    view3dPromise = (async () => {
      try {
        const { createView3D } = await import('./render3d.js');
        view3d = await createView3D({ canvas: $('gameCanvas3d'), quality:settings.quality, car: settings.car, night: !!settings.night, timeOfDay: currentTimeOfDay(), weather: currentWeather(), light: settings.light, onLightning: () => { try { audio && audio.weatherThunder(); } catch {} } });
        window.__view3d = view3d; // console debug handle
        try { view3d.setQuality(settings.quality); } catch {}
        try { view3d.setTimeOfDay(currentTimeOfDay()); } catch {}
        try { view3d.setWeather(currentWeather() || 'clear'); } catch {}
        try { view3d.setLights(settings.light || {}); } catch {}
        // keep ground texture fresh when async photo art arrives (presentation only)
        const origAddArt = game.addArt.bind(game);
        game.addArt = (url, img) => {
          origAddArt(url, img);
          try { if (!driveBusy && body.dataset.screen === 'game' && game.track && !game.track.local) view3d.refreshTrackArt(game.mapCv); } catch {}
        };
      } catch (e) {
        console.warn('[3d] unavailable, staying 2D', e);
        settings.view = '2d';
        view3d = null;
      }
      if (view3d) { try { view3d.setQuality(settings.quality); } catch {} }
      else view3dPromise = null; // failed: let the next call retry instead of caching null
      view3dLoading = false;
      return view3d;
    })();
    // A failed creation must not poison later attempts (e.g. transient CDN
    // hiccup): drop the promise so the next ensureView3D retries.
    view3dPromise.catch(() => { view3dPromise = null; });
  }
  return view3dPromise;
}
function applyViewMode() {
  // The chase preset is the default; camera presets share the same smoothed
  // follow rig. '2d' is only ever set at runtime when WebGL fails.
  const on = settings.view !== '2d' && view3d;
  if (on) {
    try { view3d.setTimeOfDay(currentTimeOfDay()); } catch {}
  }
  game.view3d = on ? view3d : null;
  $('gameCanvas3d').hidden = !on;
  $('gameCanvas').hidden = !!on;
  syncCameraTools();
}
function cycleCameraView() {

  if (!view3d || typeof view3d.setViewMode !== 'function') return;
  const label = view3d.setViewMode();
  const b = $('camBtn');
  if (b && label) {
    b.textContent = 'CAM ' + label;
    b.title = 'Camera view: ' + label.toLowerCase() + ' (C to change)';
  }
  syncCameraTools();
}
function syncCameraTools() {
  if (!view3d || typeof view3d.flyState !== 'function') return;
  const s = view3d.flyState();
  const fly = $('flyBtn'), pin = $('pinBtn');
  if (fly) { fly.textContent = s.active ? 'EXIT FLY' : 'FREE FLY'; fly.title = s.active ? 'Return to chase camera (F)' : 'Free camera (F): WASD move, Space/Ctrl up/down, drag to look, Shift faster'; }
  if (pin) pin.textContent = 'PIN ' + s.selectedSlot;
  const flyDown = $('flyDownBtn');
  if (flyDown) flyDown.hidden = !(s.active && document.body.classList.contains('touch-drive'));
  document.querySelectorAll('.camSlot').forEach((b) => {
    const n = Number(b.dataset.slot);
    b.dataset.filled = String(!!s.slots[n - 1]);
    b.dataset.selected = String(n === s.selectedSlot);
    b.title = s.slots[n - 1] ? 'Load saved camera ' + n : 'Empty camera slot ' + n + ' (select, then PIN)';
  });
}
function toggleFreeFly() {

  if (!view3d || typeof view3d.flyCam !== 'function') return;
  const s = view3d.flyCam();
  // Avoid carrying a held driving input into camera mode or back out.
  game?.clearControls();
  if ($('camBtn')) $('camBtn').textContent = 'CAM ' + (s.mode === 'fly' ? 'FREE' : (view3d.viewMode || 'CHASE').toUpperCase());
  syncCameraTools();
}
function pinCamera() {

  if (!view3d || typeof view3d.pinCustomCam !== 'function') return;
  view3d.pinCustomCam();
  const s = view3d.flyState();
  if ($('camBtn')) $('camBtn').textContent = 'CAM PIN ' + s.selectedSlot;
  syncCameraTools();
}
function selectCameraPin(slot) {

  if (!view3d || typeof view3d.setCustomCam !== 'function') return;
  view3d.setCustomCam(slot); // an empty slot is selected so PIN writes to it
  const s = view3d.flyState();
  if ($('camBtn')) $('camBtn').textContent = 'CAM ' + (s.mode === 'pinned' ? 'PIN ' + slot : (view3d.viewMode || 'CHASE').toUpperCase());
  syncCameraTools();
}
// graphics quality: Auto (detect-gpu tier + runtime governor) or a manual
// Low/Med/High pin, persisted like the other settings. Only touches rendering
// (shadow res, post passes, pixel ratio).
function syncGfxBtns() {
  const auto = (settings.qualityMode || 'auto') === 'auto';
  for (const q of ['low', 'med', 'high']) {
    // pause panel buttons (gfxLow/…) + main-menu popup buttons (gfxLowM/…)
    for (const suffix of ['', 'M']) {
      const b = $('gfx' + q[0].toUpperCase() + q.slice(1) + suffix);
      if (!b) continue;
      b.classList.toggle('on', !auto && settings.quality === q);
    }
  }
  for (const suffix of ['', 'M']) {
    const b = $('gfxAuto' + suffix);
    if (b) b.classList.toggle('on', auto);
  }
  const g = $('gfxBtn');
  if (g) g.textContent = 'GFX·' + (auto ? 'AUTO ' + (settings.quality || '?').toUpperCase() : (settings.quality || 'high').toUpperCase());
}
function syncNightBtn() {
  const b = $('nightBtn');
  if (!b) return;
  const labels = { day: '☀️ Day', dawn: '🌄 Dawn', sunset: '🌇 Sunset', night: '🌙 Night' };
  b.textContent = 'TIME · ' + (labels[currentTimeOfDay()] || labels.day);
  b.classList.toggle('on', !!settings.night);
}
function setTimeOfDay(mode) {

  demoTime=null;
  settings.timeOfDay = ['day', 'dawn', 'sunset', 'night'].includes(mode) ? mode : 'day';
  settings.night = settings.timeOfDay === 'night';
  store.saveSettings(settings);
  if (view3d) { try { view3d.setTimeOfDay(settings.timeOfDay); } catch {} }
  syncNightBtn();
}
function cycleTimeOfDay() {
  const modes = ['day', 'dawn', 'sunset', 'night'];
  const i = Math.max(0, modes.indexOf(currentTimeOfDay()));
  setTimeOfDay(modes[(i + 1) % modes.length]);
}
// A shared drive link can audition weather without rewriting the
// driver's saved preference. A manual change takes precedence.
const linkedTime = new URLSearchParams(location.search).get('time');
let demoTime = ['day','dawn','sunset','night'].includes(linkedTime) ? linkedTime : null;
const currentTimeOfDay = () => demoTime ?? settings.timeOfDay;
const linkedWeather = new URLSearchParams(location.search).get('weather');
let demoWeather = ['clear','damp','rain','storm'].includes(linkedWeather) ? linkedWeather : null;
const currentWeather = () => demoWeather ?? settings.weather;
function syncWeatherBtn() {
  const b = $('weatherBtn');
  if (!b) return;
  const labels = { clear: '☀️ Clear', damp: '🌫 Damp', rain: '🌧 Rain', storm: '⛈ Storm' };
  b.textContent = 'WEATHER · ' + (labels[currentWeather()] || labels.clear);
  b.classList.toggle('on', currentWeather() === 'rain' || currentWeather() === 'storm');
}
function setWeather(mode) {
  game?.recorder?.stop('weather changed');

  demoWeather = null;
  settings.weather = ['clear', 'damp', 'rain', 'storm'].includes(mode) ? mode : 'clear';
  store.saveSettings(settings);
  if (game && game.params) game.params.weatherWetnessTarget = weatherProfile(currentWeather()).wetness;
  if (view3d) { try { view3d.setWeather(currentWeather()); } catch {} }
  syncWeatherBtn();
}
function cycleWeather() {
  const modes = ['clear', 'damp', 'rain', 'storm'];
  const i = Math.max(0, modes.indexOf(currentWeather() || 'clear'));
  setWeather(modes[(i + 1) % modes.length]);
}
function setNight(n) {
  setTimeOfDay(n ? 'night' : 'day');
}
function setQuality(q) {

  // 'auto' hands the level to the detect-gpu tier + governor from here on.
  if (q === 'auto') {
    settings.qualityMode = 'auto';
    store.saveSettings(settings);
    try { governor && governor.setAuto(true); } catch {}
    const target = (hwInfo && hwInfo.quality) || settings.quality || 'med';
    applyQuality(target);
    if (!hwInfo) kickHwDetect();
    return;
  }
  settings.qualityMode = 'manual';
  store.saveSettings(settings);
  try { governor && governor.setAuto(false); } catch {}
  try { governor && governor.setCeiling(q === 'low' || q === 'med' ? q : 'high'); } catch {}
  applyQuality(q);
}
function applyQuality(q) {
  settings.quality = (q === 'low' || q === 'med') ? q : 'high';
  store.saveSettings(settings);
  if (view3d && body.dataset.screen === 'game') { try { view3d.setQuality(settings.quality); } catch {} }
  if (garage && body.dataset.screen === 'menu') { try { garage.setQuality(settings.quality); menuQualityApplied=settings.quality; } catch {} }
  try { governor && governor.setCurrent(settings.quality); } catch {}
  syncGfxBtns();
}
// ---------- HARDWARE-ADAPTIVE QUALITY (auto mode owns the level) ----------
// detect-gpu tier (benchmark tables vendored at src/benchmarks/) fused with
// cores/RAM/screen/network in hardware.js. Detection runs idle after boot so
// it never blocks the menu; the governor (rolling FPS) owns runtime steps.
let hwInfo = null;
function govStep(dir, next, avg) {
  applyQuality(next);
  try { game && game.pushFeed && game.pushFeed({ type: 'mult', text: `AUTO QUALITY → ${next.toUpperCase()} (${avg}fps)`, points: 0 }); } catch {}
}
let governor = createGovernor({ initial: 'high', ceiling: 'high', auto: true, onStep: govStep });
let hwDetectStarted = false;
function kickHwDetect() {
  if (hwDetectStarted) return; hwDetectStarted = true;
  const run = async () => {
    try {
      hwInfo = await detectHardware();
      window.__hw = hwInfo; // console debug handle (tier, reasons, caps)
      let target = hwInfo.quality;
      try { governor.setCeiling(target); } catch {}
      if ((settings.qualityMode || 'auto') === 'auto') {
        try { governor.setAuto(true); } catch {}
        applyQuality(target);
      }
    } catch (e) { try { console.warn('[hw] detection failed', e); } catch {} }
  };
  try {
    if ('requestIdleCallback' in window) requestIdleCallback(() => run(), { timeout: 3000 });
    else setTimeout(run, 1000);
  } catch { setTimeout(run, 1000); }
}

// Direct links and builder transfers load the driving view first. Loading
// the garage concurrently also creates a second WebGL context and car copy.
const launchQuery=new URLSearchParams(location.search);
const japaneseDrive=launchQuery.get('demo')==='japanese' && !launchQuery.has('map');
let directEntry=japaneseDrive || ['ridge','slipstream'].includes(new URLSearchParams(location.search).get('demo')) ||
  (new URLSearchParams(location.search).has('map') && !!window.opener);
function openGarage() {
  ensureGarage().then(() => { if(!driveBusy&&body.dataset.screen==='menu'){menuScreen('garage'); renderPrompt();} })
    .catch(e=>{console.warn('[garage] boot failed',e);menuScreen('garage');renderPrompt();});
}
function show(screen) {
  if(screen==='menu' && directEntry && window.__game?.track?.local) {
    directEntry=false;
    openGarage();
  }
  body.dataset.screen = screen;
  if(screen==='menu')view3d?.suspend?.();
  $('screen-menu').hidden = screen !== 'menu';
  $('screen-game').hidden = screen !== 'game';
  if (screen === 'game' && game) game.resize();
  try { window.__syncGarageTouch && window.__syncGarageTouch(); } catch {}
  try { window.__syncDriveTouch && window.__syncDriveTouch(); } catch {}
}

async function loadAssets() {
  // 3D-only game: the 13MB 2D sprite sheet + car sprite are dead weight —
  // all four tracks are photo/mask items, never sprite pieces, and the 2D
  // canvas is never shown (WebGL-fallback only). Stub them so boot doesn't
  // download ~15MB it never draws; the fallback lazy-loads car.png if it
  // ever engages.
  $('loadMsg').textContent = 'warming up…';
  sprites = { circuits: [], pieces: [], plants: [] };
  sheetImg = null; carImg = null;
  // Track art + road mask for the SELECTED track only — the rest fetch when
  // chosen (selectTrack) or at drive time (game.ensureArt, deduped).
  if(!directEntry)for (const url of trackArtUrls(driveTrackId)) loadArt(url);
  $('loadMsg').textContent = '';
}

import {installMapMaker} from './mapmaker.js';
let localTrack;
function getTrackById(id) {
  if(localTrack && id===localTrack.id)return localTrack;
  if (DEFAULT_IDS.includes(id)) return defaultTrack(id);
  throw Error('Unknown track: '+id+' — no fallback track loaded.');
}

// ---------- TRACK ASSETS (lazy per selected track) ----------
// Map art + road masks are big decoded images: only the selected track's
// pair loads at boot / on selection — never all five tracks up front.
// game.setTrack re-requests the same URLs through ensureArt (deduped), and
// drive() awaits the mesh, so a cold RACE! still resolves: the baked ground
// pops in when ready, physics treats missing art as road meanwhile.
function trackArtUrls(id) {
  try {
    const t = getTrackById(id);
    const out = [];
    for (const it of (t.items || [])) if (it.kind === 'photo' && it.url) out.push(it.url);
    if (t.roadMask && t.roadMask.url) out.push(t.roadMask.url);
    return out;
  } catch { return []; }
}
function loadArt(url) {
  if (!url || ART[url]) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ART[url] = img;
    if (game) game.addArt(url, img);
  };
  img.onerror = () => {};
  img.src = url;
  ART[url] = img;
}

// ---------- SHOWROOM MENU: the 3D car-select IS the main menu ----------
// menuScreen('garage') = the showroom (owner's staged 3-cars+parts scene).
// The track room is part of the same 3D scene now, not a separate menu.
let menuQualityApplied;
function menuScreen(id) {
  menuScreenId = id;
  const inMenu = id !== 'game';
  $('mGarage').hidden = !inMenu;
  if (garage) {
    if (inMenu && menuQualityApplied !== settings.quality) { garage.setQuality(settings.quality); menuQualityApplied=settings.quality; }
    garage.setVisible(inMenu);
  }
  if (inMenu) {
    raceMenu?.refresh();
    renderWorldBoard();
    renderBoard();
    const b = store.loadBoard();
    const gBestEl = $('gBest');
    if (gBestEl) gBestEl.textContent = (b && b.length) ? `BEST ${Number(b[0].score).toLocaleString()} PTS` : 'NO LEGENDS YET';
  }
}
// track HUD helpers: the 3D track room owns selection now (no overlay menu)
function hideTrackHud() { const h = $('tHud'); if (h) h.hidden = true; }
function menuToCars(instant) { hideTrackHud(); if (garage) garage.flyToCars(!!instant); raceMenu?.refresh(); }
function syncDots(el, n, i) {
  el.innerHTML = '';
  for (let k = 0; k < n; k++) {
    const d = document.createElement('i');
    if (k === i) d.className = 'on';
    el.appendChild(d);
  }
}
let garageBootError = '';
async function ensureGarage() {
  if (garage) return garage;
  try {
    const { createWarehouseGarage } = await import('./warehouseMenu.js');
    garage = await createWarehouseGarage($('garageCv'), {
    mods: settings.mods,
    selectedCar: settings.car,
    onAim: () => renderPrompt(),
    onSelect: (id) => selectCarById(id),
    onAction: () => raceMenu.launch(),
    onFirstTouch: () => { try { audio && audio.ensure(); } catch {} },
    track: driveTrackId,
    onMode: (m) => {
      const h = $('tHud'); if (h) h.hidden = m !== 'tracks';
      const t = m !== 'cars';
      if(!t)raceMenu?.refresh();
      try { $('mGarage').classList.toggle('tracks', m === 'tracks'); } catch {}
      for (const id of ['gTop', 'gTools', 'gRow', 'gActRow', 'gHint']) { const e = $(id); if (e) e.style.display = t ? 'none' : ''; }
      renderPrompt();
    },
    onTrack: (id) => selectTrackId(id),
    onRace: () => drive(driveTrackId, driveMode),
    });
    garage.setMods(settings.mods);
    try { garage.setQuality(settings.quality); } catch {}
    return garage;
  } catch (e) {
    // WebGL unavailable (blocked GPU, too many tabs, headless): stay on the
    // menu with a plain message instead of an unhandled rejection. Driving
    // still works via the 2D fallback in drive().
    console.warn('[garage] 3D menu unavailable, staying text-only', e);
    garage = null;
    garageBootError = e?.message || String(e);
    try {
      const el = $('garageLoadState');
      el.hidden=false;
      el.textContent='Garage unavailable. '+garageBootError;
    } catch {}
    return null;
  }
}
// The warehouse owns previews and purchases. Only the track room needs a prompt.
function renderPrompt() {
  if (garage?.isWarehouse && garage.mode() === 'cars') return;
  const el = $('gPrompt');
  if (!el) return;
  if (garageBootError) { el.textContent = 'WAREHOUSE LOAD FAILED — '+garageBootError; return; }
  const setAct = (t) => { try { if ($('gActBtn')) $('gActBtn').textContent = t; if ($('actBtn')) $('actBtn').textContent = t; } catch {} };
  const def = CARS.find(c => c.id === settings.car);
  const nm = def ? def.name.toUpperCase() : 'RACE CAR';
  const coarse = isMobileDevice();
  const gmode = garage ? garage.mode() : 'cars';
  const aim = garage ? garage.getAim() : null;
  const xh = $('xhair');
  if (xh) {
    xh.classList.toggle('hot', !!aim);
    xh.style.display = gmode === 'cars' ? '' : 'none';
  }
  if (gmode !== 'cars') {
    el.innerHTML = `A/D CHOOSE TRACK · <b>W/E RACE</b> · S/ESC BACK`;
    setAct('🏁 RACE');
    return;
  }
  if (!aim) {
    el.textContent = (coarse ? 'LEFT THUMB WALKS · RIGHT THUMB LOOKS (BOTH AT ONCE)' : 'WASD TO WALK · MOVE MOUSE TO LOOK · WHEEL GLIDES') + ` · ${nm} ★`;
    setAct('E · TRACKS');
    return;
  }
  const adef = CARS.find(c => c.id === aim.id);
  const anm = adef ? adef.name.toUpperCase() : 'RACE CAR';
  const sel = settings.car === aim.id ? ' ★ SELECTED' : '';
  el.innerHTML = `${anm}${sel} — <b>CLICK / E · TAKE IT TO THE TRACKS</b>`;
  setAct('🚗 TO THE TRACKS');
}
// E / click / ACT button: the aimed car, else the selected one.
function doGarageAction() {
  if (body.dataset.screen !== 'menu') return;
  if (garage && garage.mode() !== 'cars') return;
  audio && audio.ensure();
  const aim = garage ? garage.getAim() : null;
  const id = aim ? aim.id : settings.car;
  driveMode=raceMenu.trackMode();
  selectCarById(id); if (garage) garage.flyToTracks();
}
function selectTrack(i) {
  trackIdx = (i + DEFAULT_IDS.length) % DEFAULT_IDS.length;
  driveTrackId = DEFAULT_IDS[trackIdx];
  store.setLast(driveTrackId);
  const t = getTrackById(driveTrackId);
  const nm = $('tTrackName');
  if (nm) nm.textContent = t.name;
  audio && audio.ensure();
  if (driveMode === 'mission') renderMissions();
  // Prefetch the newly selected track's map art + mask (deduped, background
  // pop-in like boot). Mesh warming below stays idle-gated (GLB parse hitch).
  try { if(!directEntry)for (const url of trackArtUrls(driveTrackId)) loadArt(url); } catch {}
  // Warm the newly selected track mesh in the background (free if cached).
  // Skipped while a drive is starting: menu preloads share the mesh loader
  // and must not supersede the drive's own track install. IDLE-GATED: a
  // 26–46MB GLB parse + texture upload hitches the menu for hundreds of ms,
  // so it only runs when the user has been hands-off for 8s+ — stepping
  // stations or turning the camera never hitches. drive() awaits the real
  // load behind its LOADING label anyway, so nothing breaks when cold.
  // Track meshes are loaded only on explicit drive, never by menu warmup.
}
function selectTrackId(id) {
  const i = DEFAULT_IDS.indexOf(id);
  if (i >= 0) selectTrack(i);
}
function selectCar(i) {
  carIdx = (i + CARS.length) % CARS.length;
  const def = CARS[carIdx];
  settings.car = def.id;
  store.saveSettings(settings);
  try { $('carName').textContent = def.name; } catch {}
  try { $('carSub').textContent = def.sub; } catch {}
  try { $('carBlurb').textContent = def.blurb; } catch {}
  try { if ($('carImg')) $('carImg').src = def.img; } catch {}
  try { if ($('carDots')) syncDots($('carDots'), CARS.length, carIdx); } catch {}
  try { if (garage && garage.setSelectedCar) garage.setSelectedCar(def.id); } catch {}
  try { audio && audio.ensure(); } catch {}
  try { audio && audio.setCar(def.id); } catch {}
  if (net) net.setCar(def.id);
  // The warehouse and the driving scene share the prepared asset. Only
  // build the full driving rig when the player actually starts a run.
}
function selectCarById(id) {
  const i = CARS.findIndex(c => c.id === id);
  if (i >= 0) selectCar(i);
}
function syncModeBtns() { raceMenu?.refresh(); }

// ---------- MISSIONS (point-to-point licenses) ----------
// Selected license per track (session-only, default first). Store keys are
// track-scoped (`track:id`) so per-track medals never collide.
let missionSel = {};
function selectedMission(trackId) {
  const list = missionsFor(trackId);
  if (!list.length) return null;
  const i = missionSel[trackId] || 0;
  return list[Math.max(0, Math.min(i, list.length - 1))];
}
function missionKey(trackId, m) { return trackId + ':' + m.id; }
function renderMissions() {
  const host = $('missionPicker');
  if (!host) return;
  host.innerHTML = '';
  const list = missionsFor(driveTrackId);
  if (!list.length) {
    const d = document.createElement('div');
    d.className = 'dim';
    d.style.fontSize = '12px';
    d.textContent = 'No licenses on this track yet.';
    host.appendChild(d);
    return;
  }
  const saved = store.loadMissions();
  list.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'mscard' + (((missionSel[driveTrackId] || 0) === i) ? ' on' : '');
    const key = missionKey(driveTrackId, m);
    const prev = saved[key];
    b.innerHTML = `<b>M${m.id} · ${escapeHtml(m.name)}</b>` +
      `<small>${escapeHtml(m.desc)}</small>` +
      `<span class="med">🥉 ${fmt(m.bronze)} · 🥈 ${fmt(m.silver)} · 🥇 ${fmt(m.gold)}</span>` +
      (prev && prev.medal
        ? `<span class="best">BEST ${fmt(prev.score)} · ${prev.medal.toUpperCase()}</span>`
        : `<span class="best" style="opacity:.55">unbeaten</span>`);
    b.onclick = () => { missionSel[driveTrackId] = i; audio && audio.ensure(); renderMissions(); };
    host.appendChild(b);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- GAME ----------
function fmt(n) { return Math.floor(n).toLocaleString(); }

function bindGame() {
  audio = new GameAudio();
  window.__sidewaysAudio = () => audio.diagnostics();
  // I toggles a compact live audit, including actual source voices (not just
  // configured mixer targets), current track and the streamed blade count.
  let auditPanel=null,auditTimer=null;
  const showAudit=()=>{
    if(auditPanel){auditPanel.remove();auditPanel=null;clearInterval(auditTimer);return;}
    auditPanel=document.createElement('pre');auditPanel.setAttribute('role','status');
    auditPanel.style.cssText='position:fixed;top:70px;right:12px;z-index:2147483001;max-width:min(440px,90vw);padding:12px;background:#101719eb;color:#dbe9d9;border:1px solid #62746c;border-radius:5px;font:12px/1.45 monospace;white-space:pre-wrap;pointer-events:none';
    document.body.append(auditPanel);
    const update=()=>{if(!auditPanel)return;const a=audio.diagnostics(),g=globalThis.__sidewaysGrass?.();
      const keys=['ambient','storm','exteriorStorm','spool'];
      auditPanel.textContent=['SIDEWAYS 9.5 / LIVE AUDIT (I closes)',
        'Selected: '+(document.body.dataset.requestedTrack||'—'),
        'Loaded: '+(document.body.dataset.loadedTrack||'—'),
        'Quality: '+settings.quality+' ('+settings.qualityMode+')',
        'Grass: '+(g?g.blades.toLocaleString()+' blades / '+g.grassTriangles.toLocaleString()+' eligible triangles':'not available'),
        'Audio: '+a.context+' | '+(a.muted?'MUTED':a.audible?'driving':'inactive'),
        'Camera: '+(a.state?.view||'—')+' | Weather: '+(a.state?.weather||'—')+' | Throttle: '+(a.state?.throttle?'ON':'OFF'),
        'Gear: '+(a.state?.gear??'—')+' | Shift: '+(a.state?.shifting?'YES':'NO')+' | Spool hold: '+(a.state?.heldSeconds??0).toFixed(2)+'s',
        'Car audio: '+(a.spatial? a.spatial.distance.toFixed(1)+'m | '+a.spatial.filterHz.toFixed(0)+'Hz':'not initialized'),
        ...keys.map(k=>k+': '+(a.errors?.[k]?'ERROR '+a.errors[k]:a.playing?.[k]>0?'PLAYING':a.loaded?.includes(k)?'ready / off':'loading'))
      ].join('\n');};update();auditTimer=setInterval(update,250);
  };
  window.addEventListener('keydown', e => {
    if (!matchesGameShortcut(e, 'KeyI')) return;
    e.preventDefault();
    showAudit();
  });

  game = new Game($('gameCanvas'), null, sheetImg, sprites, carImg, audio);
  window.__game = game;
  bindRecorder(game,()=>settings.car,currentWeather);
  window.__audio = audio; // console debug handle (voices, gains)
    window.__phys = { backend: getPhysicsBackend, ground: setGroundSampler, groundEx: setGroundSamplerEx, body: getBodyState };
  for (const [url, img] of Object.entries(ART)) if (img.naturalWidth) game.addArt(url, img);
   game.params.zoom = settings.zoom || 0.55;
   game.netGhosts = null;
  // score-excitement state (presentation only — scoring math untouched)
  let prevMilestone = 0, prevBanked = 0, prevTotal = 0, prevPopK = 0, lastFeedKey = '';
  const MILESTONES = [1000, 2500, 5000, 10000, 20000, 40000];
  const splashEl = $('splash');
  splashEl.addEventListener('animationend', () => { splashEl.hidden = true; splashEl.classList.remove('show'); });
  function splash(text, cls) {
    splashEl.textContent = text;
    splashEl.className = cls || '';
    splashEl.hidden = false;
    splashEl.classList.remove('show');
    void splashEl.offsetWidth; // restart the pop animation
    splashEl.classList.add('show');
  }
  // tiny floating score pops (mockup size): small green numbers under SCORE
  // and above the car. No big panel, no telemetry.
  function spawnPop(text) {
    for (const id of ['hudPops', 'carPops']) {
      const host = $(id);
      if (!host) continue;
      const d = document.createElement('div');
      d.className = 'score-pop';
      d.textContent = text;
      host.appendChild(d);
      while (host.children.length > 4) host.removeChild(host.firstChild);
      setTimeout(() => { try { d.remove(); } catch {} }, 1300);
    }
  }
   game.onHud = (s, car) => {
     if (net && !game.track?.local) net.tick(game);
     const total = Math.floor(s.banked + s.combo * s.multiplier);
     if (total < prevTotal) { prevTotal = total; prevPopK = Math.floor(total / 1000); prevMilestone = 0; prevBanked = s.banked; lastFeedKey = ''; }
     $('scoreEl').textContent = fmt(total);
    const live=Math.floor(s.combo*s.multiplier);
    const speed=Math.round(s.speed*27),angle=Math.round(Math.abs(car.driftAngle));
    $('driftReadout').textContent=speed+' km/h  ·  '+angle+'°';
    const steer=car.steer||0;
    const degrees=Math.round(Math.abs(steer));
    $('steerAngle').textContent=(degrees ? (steer<0?'L ':'R ') : '')+degrees+'°';
    $('steerScale').style.setProperty('--rack', (50+50*steer/game.params.steeringTravel)+'%');
    const rpm=car.rpm || 0;
    $('gearReadout').textContent=car.isReversing?'R':String(car.gear||1);
    $('rpmReadout').textContent=Math.round(rpm/10)*10+' RPM';
    $('pedalReadout').textContent=car._clutchOpen?'CL':car.isHandbraking?'HB':car.absActive?'ABS':'';
    $('revScale').style.setProperty('--rev',Math.min(100,rpm*100/REDLINE_RPM)+'%');
    const banking=live&&!game.score.isDrifting;
    const delay=(game.score.comboTimer/60).toFixed(1);
    $('bankReadout').textContent=!live?'+'+fmt(game.runCredits)+' CR':
      s.offRoad?'OFF TRACK':banking?'BANK IN '+delay+'s':'×'+s.multiplier+'  /  '+fmt(live);
    const timed = game.isTimed();
    $('runTarget').hidden=!timed;
    if(timed){
     const r=rounds[game.round],v=runValue(game,total);
     const target=r?.goals.find(goal=>goal>v)||(game.mode==='ghost'&&game.ghostTarget);
     $('runTarget').textContent=modes[game.mode].name+'   /   '+amount(game.mode,v)+
       (target?'   →   '+amount(game.mode,target):r?'   /   GOLD':'');
     $('runBar').hidden=!r&&!target;
     $('runBar').firstElementChild.style.width=Math.min(100,100*v/(target||1))+'%';
     const prompt=s.offRoad?'Get back on the road':banking?'Hold straight for '+delay+'s':
       live?'Straighten for 2s to bank '+fmt(live):'';
     $('skillHint').textContent=game.mode==='combo'?(prompt||'Biggest bank wins'):
       game.mode==='angle'?(s.offRoad?'Get back on the road':speed<45?'Reach 45 km/h':'Hold 30° on track'):
       game.mode==='survival'?(prompt||'Bank 500+ for +6s  /  Impact −5s'):'';
    }
    $('arcadeBox').hidden = !timed;
    if (timed) {
      $('arcadeEl').textContent = Math.ceil(s.arcadeLeft) + 's';
      $('arcadeEl').classList.toggle('low', s.arcadeLeft < 10);
    }
    const isM = s.mode === 'mission';
    try {
      const mb = $('missionBox');
      if (mb) mb.hidden = !isM;
      if (isM) {
        const me = $('missionEl'), ms = $('missionSub');
        if (s.mission) {
          if (me) me.textContent = 'M' + s.mission.id;
          if (ms) ms.textContent = fmt(s.mission.dist) + 'm to finish';
        } else {
          if (me) me.textContent = 'MISSION';
          if (ms) ms.textContent = '';
        }
      }
    } catch {}
    if (!s.isDrifting && s.combo === 0) { prevMilestone = 0; }
    // milestone smash: big splash + siren sting when the live combo crosses up
    if (s.isDrifting) {
      for (const m of MILESTONES) {
        if (s.combo >= m && prevMilestone < m) {
          prevMilestone = m;
          splash(fmt(m) + '! KEEP IT SIDEWAYS', 'gold');
          if (audio) audio.sting('milestone');
        }
      }
    }
    // bank splash: the combo paid out — celebrate the deposit
    if (s.banked > prevBanked) {
      splash('BANKED +' + fmt(s.banked - prevBanked), 'bank');
      spawnPop(fmt(s.banked - prevBanked));
    }
    prevBanked = s.banked;
    // live ticks: every 1,000 pts of total score pops a small green "1,000"
    // (matches the mockup — capped so a big bank doesn't flood the screen)
    const newK = Math.floor(total / 1000);
    if (newK > prevPopK) {
      const n = Math.min(newK - prevPopK, 4);
      for (let i = 0; i < n; i++) spawnPop('1,000');
      prevPopK = newK;
    } else if (newK < prevPopK) prevPopK = newK;
    prevTotal = total;
    // fresh disaster/triumph feed items still earn a center-screen splash,
    // and point events (+200 clips/transitions) pop their value. No panel.
    const items = (s.feed || []).slice(-3).reverse();
    {
      const newest = items[0];
      if (newest) {
        const key = newest.text + '#' + (newest.f !== undefined ? newest.f : newest.text);
        if (key !== lastFeedKey) {
          lastFeedKey = key;
          const now = performance.now();
          if (newest.age < 10 && (newest.text !== splashEl._last || now - (splashEl._at || 0) > 2500)) {
            splashEl._last = newest.text; splashEl._at = now;
            if (newest.kind === 'spin') splash('SPIN!', 'bad');
            else if (newest.kind === 'wall') splash(newest.text, 'bad');
            else if (newest.kind === 'mult') splash(newest.text, 'gold');
          }
          if (newest.points > 0 && newest.kind !== 'bank') spawnPop(fmt(newest.points));
        }
      }
    }
    // arcade
    // (timer HUD handled above for arcade + ghost)
    // countdown
    const cd = $('countEl');
    if (s.countdown !== null && s.countdown !== undefined) {
      cd.hidden = false;
      const c = Math.ceil(s.countdown);
      cd.textContent = s.countdown <= 0 ? 'DRIFT!' : String(Math.max(1, c));
    } else cd.hidden = true;
    $('fpsEl').textContent = (s.fps || 60) + 'fps';
    try { window.__maybeAutoQuality && window.__maybeAutoQuality(s.fps || 60); } catch {}
  };
  // freeroam pause-save reuses the arcade modal (flag lives on window so
  // both bindGame and boot wiring can see it)
  window.__roamSave = false;
   game.onGameOver = (final) => {
     window.__roamSave = false;
     if(rounds[game.round]||['angle','combo','survival'].includes(game.mode)){
       game.setPaused(true);audio?.setRunning(false);
       raceMenu.results(game,final);
       return;
     }
     finishRun(game.track.id,game.mode,final);
     const timed = game.mode === 'ghost';
     const ghost=timed&&store.ghostBest(driveTrackId);
     $('overTitle').firstChild.textContent = ghost ? (final>ghost?'GHOST BEATEN — ':'GHOST WINS — ') : 'SCORE ATTACK — ';
     $('finalScore').textContent = fmt(final);
     $('overSub').textContent = '+'+game.runCredits.toLocaleString()+' CR banked  ·  '+
       (ghost?'Target '+fmt(ghost)+' pts. ':'')+'Save this run to Local Legends?';
     if (net && net.name) $('nameInput').value = net.name;
     // Stash this run's recording: the caller saves it as the new ghost
     // only if it beats the stored best (see saveScoreBtn).
     try { window.__lastRun = { score: final, track: driveTrackId, car: settings.car, samples: (game.recording || []).slice() }; }
     catch { window.__lastRun = null; }
     // New best? celebrate (personal-best replay updates on save).
     try {
       const best = store.ghostBest(driveTrackId);
       if (final > best && (game.recording || []).length > 30) {
         $('saveMsg').textContent = `🏆 new ghost best! (prev ${fmt(best)})`;
       } else $('saveMsg').textContent = '';
     } catch { $('saveMsg').textContent = ''; }
    $('overModal').hidden = false;
    if (audio) audio.setRunning(false);
    game.setPaused(true);
  };
}

let driveBusy = false;
// Last user interaction stamp: background mesh warming (selectTrack) must
// never hitch an active user. Initialized at boot so the load sequence
// itself never triggers a warm.
let lastInteractAt = Date.now();
window.addEventListener('keydown', () => { lastInteractAt = Date.now(); }, true);
window.addEventListener('pointerdown', () => { lastInteractAt = Date.now(); }, true);
async function drive(id, mode, explicitTrack = null, round = null) {
  if (driveBusy) throw Error('Track load already in progress.'); driveBusy = true;
  game.round=round;
  $('heatResult').hidden=true;
  $('raceLoading').hidden=false;
  $('raceLoading').textContent='Loading  /  '+(explicitTrack?.name||trackName(id));
  $('eventPanel').hidden=true;$('gTools').hidden=true;
  const btn = $('tRace');
  const oldLabel = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'LOADING…'; }
  try {
  const t = explicitTrack || getTrackById(id);
  if (!t || t.id !== id) throw Error('Track selection mismatch: '+id);
  if (t.local && !t.mesh?.url) throw Error('Imported track has no visual mesh');
  game.stop();
  driveTrackId = t.id;
  document.body.dataset.requestedTrack = t.id;
  setWorldScale(t.physicsScale || 8,!!t.local);
   driveMode = mode;
   if(!t.local || t.builtIn) store.setLast(t.id);
   if (net && !t.local) net.setTrack(t.id);
   hideTrackHud();
   if (garage) garage.setVisible(false);
  if (audio) { audio.ensure(); audio.setCar(settings.car); audio.setRunning(true); }
  applyTune();
  // Rapier chassis must exist before the first stepCar (game.start).
  if(!await ensureRapier())throw Error('Vehicle physics could not start. Reload the game with WebAssembly enabled.');
  game.setTrack(t);
  // In-game music: the 11 dry track clips rotate on track (garage songs are
  // the menu mix). playRace was never called, so races kept playing garage
  // songs — fixed Nov 24.
  try { if (audio) audio.playRace(t.id); } catch {}
  // Missions: point-to-point licenses per track (none shipped right now).
  // setTrack clears the mission, so install it right after. Tracks without
  // licenses fall back to freeroam (picker already says so).
  let mission = null;
  if (mode === 'mission') {
    mission = selectedMission(t.id);
    if (!mission) {
      mode = 'freeroam';
      driveMode = 'freeroam';
      try { syncModeBtns(); } catch {}
    } else {
      game.setMission(mission);
    }
  } else {
    game.setMission(null);
  }
  // Mission end -> medal modal (fixed CR payout, best saved per track:id).
  game.onMissionEnd = (mode === 'mission' && mission) ? (res) => {
    try {
      const m = mission;
      const score = Math.floor(Number(res && res.score) || 0);
      const medal = (res && res.medal) || null;
      const key = missionKey(t.id, m);
      try { store.saveMission(key, score, medal); } catch {}
      const done = !!game.missionDone;
      if (audio) audio.setRunning(false);
      try { game.setPaused(true); } catch {}
      const title = $('missionTitle'), md = $('missionMedal'), sc = $('missionScore'),
        earn = $('missionEarn'), tg = $('missionTargets'), nx = $('missionNext');
      const MEDAL_TXT = { bronze: '🥉 BRONZE', silver: '🥈 SILVER', gold: '🥇 GOLD' };
      if (title) title.textContent = medal ? 'MISSION COMPLETE' : (res && res.reason === 'wall' ? 'MISSION FAILED — WALL' : 'FINISH — NO MEDAL');
      if (md) {
        md.textContent = medal ? MEDAL_TXT[medal] || medal.toUpperCase() : (res && res.reason === 'wall' ? 'TOUCH NOTHING' : 'BEAT BRONZE ' + fmt(m.bronze));
        md.style.color = medal ? '#e4c18a' : '#8e9996';
      }
      if (sc) sc.textContent = 'Score ' + fmt(score) + ' — M' + m.id + ' ' + m.name;
      if (earn) earn.textContent = '';
      if (tg) tg.textContent = `Targets 🥉 ${fmt(m.bronze)} · 🥈 ${fmt(m.silver)} · 🥇 ${fmt(m.gold)}`;
      if (nx) {
        const list = missionsFor(t.id);
        const idx = list.findIndex((x) => x.id === m.id);
        nx.hidden = !(idx >= 0 && idx + 1 < list.length);
      }
      try { renderMissions(); } catch {}
      const mm = $('missionModal');
      if (mm) mm.hidden = false;
      try { $('pausePanel').hidden = true; } catch {}
      try { $('pauseBtn').textContent = '⏸ Pause'; } catch {}
    } catch (e) { console.warn('[mission] end handler failed', e); }
  } : null;
  try {
    const mm0 = $('missionModal');
    if (mm0) mm0.hidden = true;
  } catch {}
  try {
    const mb0 = $('missionBox');
    if (mb0) mb0.hidden = mode !== 'mission';
  } catch {}
  // Solo ghost: load personal best BEFORE start so playback is live from
  // frame one. Works offline; no best yet = record this run instead.
  try {
    const gb = store.loadGhost(t.id);
    game.ghostTarget=gb?.score||0;
    if (mode === 'ghost' && gb && gb.samples && gb.samples.length) {
      game.setSoloReplay(gb.samples, { name: 'BEST ' + fmt(gb.score), car: gb.car, rate: gb.rate });
    } else {
      game.setSoloReplay(null);
    }
  } catch { try { game.setSoloReplay(null); } catch {} }
    // 3D-only: never start the loop on the 2D top-down canvas. Await real
    // readiness (module + car + track mesh + night already applied) BEFORE
    // showing the game screen, so frame one is the finished lit track.
    // Warmed-up menu idle makes this instant; cold cache waits here instead
    // of flashing top-down in front of the player.
    const v = await ensureView3D();
    if (!v) {
      if (t.local) throw Error('WebGL could not initialize for '+t.name+'; no substitute track loaded.');
      // WebGL failed: honest 2D fallback (never hit on real devices).
      if (!carImg) { carImg = new Image(); carImg.src = 'src/car.png'; game.carImg = carImg; }
      game.view3d = null;
      try { setGroundSampler(null); setGroundSamplerEx(null); } catch {}
      $('gameCanvas3d').hidden = true;
      $('gameCanvas').hidden = false;
      game.params.zoom = settings.zoom;
      show('game');
      game.start(mode);
      try { game.setFences(null); } catch {}
      try {
        if (mode === 'mission' && mission) game.pushFeed({ type: 'clip', text: `M${mission.id} ${mission.name} — TO THE GOLD RING`, points: 0 });
      } catch {}
      try {
        const sr = $('saveRoamBtn');
        if (sr) sr.hidden = (t.local && !t.builtIn) || mode !== 'freeroam';
        const rm = $('restartMissionBtn');
        if (rm) rm.hidden = mode !== 'mission';
      } catch {}
      return;
    }
    v.resume?.();
    v.setQuality(settings.quality);
    v.setTimeOfDay(currentTimeOfDay()); // before setTrack: first frame already lit
    try { v.setLights(settings.light || {}); } catch {} // owner lighting prefs
    await v.setTrack(t, game.mapCv); // before setCarModel: stores carScale for the build
    if (t.local && !v.hasLoadedTrack(t)) throw Error('Selected map was not installed: '+t.name);
    document.body.dataset.loadedTrack = t.id;
    console.info('[Sideways track ready]', t.id, t.name, t.mapId || '', t.mesh?.url);
    try { v.setWeather(currentWeather() || 'clear'); } catch {}
    try { v.setSidewaysBoards && v.setSidewaysBoards(store.loadBoard()); } catch {} // owner leaderboard room: live local legends
    await v.setCarModel(settings.car);
    try { v.setRide(settings.ride || 0); } catch {}
    try { v.setMods(settings.mods); } catch {}
    v.setTimeOfDay(currentTimeOfDay()); // re-assert after rebuildStadium
    // Suspension terrain: feed the mesh heightfield into the Rapier chassis
    // so hills/crests load the springs (flat-plane fallback when unavailable).
    try {
      if (v && v.debug && typeof v.debug.sampleH === 'function') {
        const gm = game;
        setGroundSampler((x, y) => {
          try { return v.debug.sampleH(x, y, gm); } catch { return 0; }
        });
        // Author ground (Sideways heightfield): per-wheel height + smooth
        // surface normal for the spec tire model. Null = legacy flat path.
        if (typeof v.debug.sampleGround === 'function') {
          setGroundSamplerEx((x, y) => {
            try { return v.debug.sampleGround(x, y, gm); } catch { return null; }
          });
        } else setGroundSamplerEx(null);
        // Use the authored map scale where supplied so ground heights and
        // slopes convert to meters consistently.
        try {
          const fit = t.mesh && t.mesh.fit;
          setGroundScale(t.physicsScale || (fit && fit.kind === 'geo' && t.id === 'sideways'
            ? fit.w / fit.sizeX : 8));
        } catch { try { setGroundScale(8); } catch {} }
      } else { setGroundSampler(null); setGroundSamplerEx(null); }
    } catch { try { setGroundSampler(null); setGroundSamplerEx(null); } catch {} }
    // Visible-fence colliders: mesh XZ -> sim wall layer. Missing/failed =
    // stay on the road-mask apron wall (never open).
    try {
      let fp = (typeof v.getFencePoints === 'function') ? v.getFencePoints() : null;
      if ((!fp || !fp.length) && v.trackReady) {
        // Mesh still settling (a menu preload raced us): wait for the
        // installed mesh, then re-read — never drive open.
        try { await v.trackReady(); } catch {}
        fp = (typeof v.getFencePoints === 'function') ? v.getFencePoints() : null;
      }
      // Owner collision polylines (Track-2 GLB extras) ride first: they are
      // the authoritative wall lines; mesh rails union behind them.
      try {
        if (t.fences && t.fences.length) fp = [...t.fences, ...(fp || [])];
      } catch {}
      game.setFences(fp && fp.length ? fp : null);
    } catch { try { game.setFences(null); } catch {} }
    applyViewMode();
    game.view3d = v;
    game.params.zoom = settings.zoom;
    $('gameCanvas').hidden = true;
    $('gameCanvas3d').hidden = false;
    show('game');
    game.start(mode);
    if(t.local)game.pushFeed({type:'clip',text:t.builtIn?'AUTHORED ROAD BOUNDARIES':t.contact?'COLLISION MESH ACTIVE':'ESTIMATED BOUNDARIES',points:0});
    // Ghost splash: tell the player what they are chasing (or that this run
    // BECOMES the ghost).
    try {
      if (mode === 'ghost') {
        const gb = store.loadGhost(t.id);
    game.ghostTarget=gb?.score||0;
        if (!gb || !gb.samples || !gb.samples.length) {
          game.pushFeed({ type: 'mult', text: 'NO GHOST YET — SET IT 👻', points: 0 });
        } else {
          game.pushFeed({ type: 'clip', text: `CHASING ${fmt(gb.score)} 👻`, points: 0 });
        }
      } else if (mode === 'mission' && mission) {
        game.pushFeed({ type: 'clip', text: `M${mission.id} ${mission.name} — TO THE GOLD RING`, points: 0 });
      }
    } catch {}
    try {
      const sr = $('saveRoamBtn');
      if (sr) sr.hidden = (t.local && !t.builtIn) || mode !== 'freeroam';
      const rm = $('restartMissionBtn');
      if (rm) rm.hidden = mode !== 'mission';
    } catch {}
  } catch (err) {
    game.stop(); audio?.setRunning(false);
    delete document.body.dataset.loadedTrack;
    show('menu'); garage?.setVisible(true);
    console.error('[Sideways drive failed]',err);
    if (explicitTrack) throw err;
    alert(err.message || String(err));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = oldLabel; }
    $('raceLoading').hidden=true;
    driveBusy = false;
  }
}

// ---------- BOOT ----------
async function boot() {
  if (window.__sdBooted) return;
  window.__sdBooted = true;

  body.dataset.screen = 'menu';
  let savedRaw = {};
  try { savedRaw = store.loadSettings(); } catch { savedRaw = {}; }
  settings = { ...settings, ...savedRaw };
  // notched phones: safe-area insets are 0 without viewport-fit=cover, which
  // slides HUD/pedals under the notch + home bar.
  try { ensureViewportFit(); } catch {}
  // chase-only: every camera except chase was cut (owner spec). Old saves
  // migrate to chase; '2d' is only ever set at runtime when WebGL fails.
  if (typeof settings.view3d === 'boolean') delete settings.view3d;
  settings.view = 'chase';
  if (typeof settings.night !== 'boolean') settings.night = false;
  if (!['day', 'dawn', 'sunset', 'night'].includes(settings.timeOfDay)) settings.timeOfDay = settings.night ? 'night' : 'day';
  settings.night = settings.timeOfDay === 'night';
  if (!['clear', 'damp', 'rain', 'storm'].includes(settings.weather)) settings.weather = 'clear';
  // mobile-first default: phones start Low (capped PR, no SSAO), desktop High.
  // Auto mode (fresh installs) re-resolves this via detect-gpu once idle.
  if (!['low', 'med', 'high'].includes(settings.quality)) settings.quality = isMobileDevice() ? 'low' : 'high';
  if (settings.qualityMode !== 'manual' && settings.qualityMode !== 'auto') {
    // Fresh installs start in Auto (hardware decides); existing installs keep
    // their saved manual pin so an update never moves their graphics.
    settings.qualityMode = (savedRaw && savedRaw.quality !== undefined) ? 'manual' : 'auto';
  }
  try {
    governor.setCurrent(settings.quality);
    governor.setCeiling(settings.quality);
    governor.setAuto(settings.qualityMode === 'auto');
  } catch {}
  if (!settings.tune || typeof settings.tune !== 'object') settings.tune = {};
  delete settings.tune.speedSteering;
  if (!settings.light || typeof settings.light !== 'object') settings.light = {};
  if (!CARS.some(c => c.id === settings.car)) settings.car = 'ae86';
  carIdx = Math.max(0, CARS.findIndex(c => c.id === settings.car));
  // Legacy Levin toggles are separate from purchased modular parts.
  if (!settings.mods || typeof settings.mods !== 'object') settings.mods = {};
  if (!settings.owned || typeof settings.owned !== 'object') settings.owned = {};
  for (const id of Object.keys(LEVIN_DEFAULTS)) {
    settings.mods[id] = true;
    settings.owned[id] = true;
  }
  driveTrackId = japaneseDrive ? 'japanese' : store.getLast();
  if (driveTrackId === 'mtdrift') driveTrackId = 'japanese';
  if (!DEFAULT_IDS.includes(driveTrackId)) driveTrackId = 'sideways';
  try { await loadAssets(); } catch (e) {
    $('loadMsg').textContent = 'sprite sheet failed to load — check connection, then reload.';
    return;
  }
   bindGame();
   bindDynoMenu(audio,()=>settings.car);
   buildTuneUI();
   buildLightUI();
   applyTune();
   net = createNet({
     onStatus: () => { syncChatStatus(); renderWorldBoard(); },
     onDead: (code) => {
       $('chatOff').hidden = false;
       $('chatOff').textContent = code === 4403 ? 'chat only works on perchance.org' : 'server unavailable';
     },
     onRoster: () => { renderRoster(); },
     onChat: (m) => { addChatMsg(m); if (!chatOpen) bumpBadge(); },
     onChatHistory: (list) => { $('chatMsgs').innerHTML = ''; for (const m of list) addChatMsg(m); },
     onBoard: () => { renderWorldBoard(); renderRoster(); },
     onName: (n) => { $('chatName').value = n; },
   });
   window.__net = net;
   net.setCar(settings.car);
   wireChat();

  // The warehouse is the main menu. The original lever room loads on demand.
  trackIdx = Math.max(0, DEFAULT_IDS.indexOf(driveTrackId));
  selectTrack(trackIdx);
  selectCar(carIdx);

  raceMenu=createRaceMenu({
    tracks:DEFAULT_IDS,trackName,currentTrack:()=>DEFAULT_IDS[trackIdx],
    chooseTrack:i=>{selectTrack(i);garage?.setTrack(driveTrackId);},
    ghostBest:id=>store.ghostBest(id),
    start:(id,mode,round)=>{
      if(driveBusy)return;
      selectTrackId(id);garage?.setTrack(id);
      drive(id,mode,null,round);
    }
  });
  $('heatRetry').onclick=()=>{ $('heatResult').hidden=true; audio?.setRunning(true);game.start(game.mode); };
  $('heatMenu').onclick=()=>{ $('heatResult').hidden=true;$('quitBtn').click(); };
  syncModeBtns();
  renderPrompt();
  menuScreen('garage');
  if(!directEntry)openGarage();
  if (audio) audio.setCar(settings.car);
  // Warm the physics solver only; create the drive renderer when the player races.
  try {
    if ('requestIdleCallback' in window) requestIdleCallback(() => ensureRapier().catch(() => {}), { timeout: 2000 });
    else setTimeout(() => ensureRapier().catch(() => {}), 800);
  } catch {}
  // hardware detection runs in the same idle window (detect-gpu tier +
  // system signals → auto quality). Never blocks the menu.
  try { kickHwDetect(); } catch {}
  // Mobile under-construction notice: this game was built for computer.
  // Phones/tablets get a one-tap boot recommendation (all settings lowest),
  // with a "don't show again" escape hatch. Never blocks boot.
  try {
    const notice = $('mobileNotice');
    if (notice && isMobileDevice()) {
      let hide = false;
      try { hide = localStorage.getItem('sd_mobile_notice_hide') === '1'; } catch {}
      const closeNotice = (save) => {
        try {
          if (save && $('mobileNoticeHide') && $('mobileNoticeHide').checked) {
            localStorage.setItem('sd_mobile_notice_hide', '1');
          }
        } catch {}
        notice.hidden = true;
      };
      if ($('mobileNoticeClose')) $('mobileNoticeClose').onclick = () => closeNotice(true);
      if ($('mobileNoticeLow')) $('mobileNoticeLow').onclick = () => {
        try { setQuality('low'); } catch {}
        try { setNight(false); } catch {}
        closeNotice(true);
      };
      if (!hide) notice.hidden = false;
    }
  } catch {}

  // garage menu wiring (3D rooms: the track room owns prev/next/back)
  $('quickDriveBtn').onclick = () => doGarageAction();
  $('actBtn').onclick = () => doGarageAction();
  const tp = $('tPrev'), tn = $('tNext'), tb = $('tBack'), tr = $('tRace');
  if (tp) tp.onclick = () => { audio.ensure(); if (garage) garage.stepTrack(-1); };
  if (tn) tn.onclick = () => { audio.ensure(); if (garage) garage.stepTrack(1); };
  if (tb) tb.onclick = () => { if (garage) garage.flyToCars(false); };
  if (tr) tr.onclick = () => { audio.ensure(); drive(driveTrackId, driveMode); };
  $('howBtn').onclick = () => { $('howModal').hidden = false; };
  $('howClose').onclick = () => { $('howModal').hidden = true; };
  const syncMute = () => {
    $('muteBtn').textContent = settings.muted ? '🔇 Muted' : '🔊 Sound';
    $('muteBtnM').textContent = settings.muted ? 'UNMUTE' : 'MUTE';
  };

  // game wiring
  $('quitBtn').onclick = () => { game.stop(); if (audio) audio.setRunning(false); try { if (audio) audio.playMenu(); } catch {} game.setPaused(false); $('pauseBtn').textContent = '⏸ Pause'; $('pausePanel').hidden = true; try { $('missionModal').hidden = true; } catch {} try { $('overModal').hidden = true; } catch {} show('menu'); menuToCars(true); menuScreen('garage'); };
  $('pauseBtn').onclick = () => {
    if(game.finished)return;
    const p = !game.paused;
    game.setPaused(p);
    if (audio) audio.setRunning(!p);
    $('pauseBtn').textContent = p ? '▶ Resume' : '⏸ Pause';
    $('pausePanel').hidden = !p;
    $('recOpen').hidden = !game.recorder.available();
    if(p){
      const stats=game.frameStats();
      const panel=$('driveStats');
      panel.hidden=!stats;
      if(stats){
        panel.textContent=stats.fps.toFixed(1)+' FPS  ·  '+Math.round(stats.p95)+' ms P95'+
          '\nSimulation '+Math.min(100,Math.round(stats.simRate*100))+'%  ·  '+stats.count+' frames';
      }
    }
    try { syncMusicLabel(); } catch {}
    // Freeroam has no timer/game-over, so the pause menu owns its Save.
    try { $('saveRoamBtn').hidden = !(p && game && (!game.track?.local || game.track?.builtIn) && game.mode === 'freeroam'); } catch {}
    try { $('restartMissionBtn').hidden = !(p && game && !game.track?.local && game.mode === 'mission'); } catch {}
  };
  $('cameraToolsToggle').onclick=()=>{
    const panel=document.querySelector('.camTools');
    panel.hidden=!panel.hidden;
    $('cameraToolsToggle').textContent=panel.hidden?'CAM +':'CAM −';
  };
  if ($('camBtn')) $('camBtn').onclick = cycleCameraView;
  if ($('flyBtn')) $('flyBtn').onclick = toggleFreeFly;
  if ($('pinBtn')) $('pinBtn').onclick = pinCamera;
  document.querySelectorAll('.camSlot').forEach((b) => { b.onclick = () => selectCameraPin(b.dataset.slot); });
  $('resetBtn').onclick = () => game.resetCar(true);
  if ($('restartMissionBtn')) $('restartMissionBtn').onclick = () => {
    if (!game || game.mode !== 'mission') return;
    try { $('missionModal').hidden = true; } catch {}
    try { $('pausePanel').hidden = true; } catch {}
    try { $('pauseBtn').textContent = '⏸ Pause'; } catch {}
    if (audio) { audio.ensure(); audio.setRunning(true); }
    game.restartMission();
  };
  if ($('saveRoamBtn')) $('saveRoamBtn').onclick = () => {
    if(game.track?.local && !game.track?.builtIn)return;
    if (!game || game.mode !== 'freeroam') return;
    const total = Math.floor(game.score.banked + game.score.combo * game.score.multiplier);
    if (!(total > 0)) { game.pushFeed({ type: 'offroad', text: 'NOTHING TO SAVE YET', points: 0 }); return; }
    window.__roamSave = true;
    try { window.__lastRun = { score: total, track: driveTrackId, car: settings.car, samples: [] }; }
    catch { window.__lastRun = null; }
    $('overTitle').firstChild.textContent = 'FREEROAM — ';
    $('finalScore').textContent = fmt(total);
    $('overSub').textContent = 'Freeroam run. Save it to Local Legends?';
    $('overModal').hidden = false;
    game.setPaused(true);
    if (audio) audio.setRunning(false);
  };
  // mission license modal: replay the same license, advance, or bail out
  if ($('missionRestart')) $('missionRestart').onclick = () => {
    if (!game) return;
    try { $('missionModal').hidden = true; } catch {}
    if (audio) { audio.ensure(); audio.setRunning(true); }
    try { game.restartMission(); } catch {}
  };
  if ($('missionNext')) $('missionNext').onclick = () => {
    if (!game || !game.mission) return;
    try {
      const list = missionsFor(driveTrackId);
      const idx = list.findIndex((x) => x.id === game.mission.id);
      if (idx >= 0 && idx + 1 < list.length) missionSel[driveTrackId] = idx + 1;
    } catch {}
    try { $('missionModal').hidden = true; } catch {}
    drive(driveTrackId, 'mission');
  };
  if ($('missionMenu')) $('missionMenu').onclick = () => {
    try { $('missionModal').hidden = true; } catch {}
    try { game.stop(); } catch {}
    if (audio) audio.setRunning(false);
    try { if (audio) audio.playMenu(); } catch {}
    try { game.setPaused(false); } catch {}
    try { $('pauseBtn').textContent = '⏸ Pause'; } catch {}
    show('menu'); menuToCars(true); menuScreen('garage');
  };
  const toggleMute = () => {
    settings.muted = !settings.muted;
    store.saveSettings(settings);
    audio.setMuted(settings.muted);
    syncMute();
  };
  $('muteBtn').onclick = toggleMute;
  $('muteBtnM').onclick = toggleMute;
  syncMute();
  // Music + volume controls. The buttons/sliders existed in the HTML but had
  // no handlers (PREV/PAUSE/NEXT/VOL and the track/game sliders were dead) —
  // wired Nov 24. Slider positions restore from saved settings; the sfx bus
  // is left untouched at boot (a stale saved 6 would otherwise mute the game
  // on load) and applies from the moment the slider is first moved.
  const syncMusicLabel = () => {
    try {
      const l = audio ? audio.musicLabel() : '';
      const el = $('musicLabel');
      if (el) el.textContent = l ? '♪ ' + l : '';
    } catch {}
  };
  if ($('musicPrevBtn')) $('musicPrevBtn').onclick = () => { if (audio) audio.musicPrev(); syncMusicLabel(); };
  if ($('musicBtnM')) $('musicBtnM').onclick = () => { if (audio) audio.musicNext(); syncMusicLabel(); };
  if ($('musicToggleBtn')) $('musicToggleBtn').onclick = () => {
    const playing = audio ? audio.musicToggle() : false;
    $('musicToggleBtn').textContent = playing ? 'PAUSE' : 'PLAY';
    syncMusicLabel();
  };
  if ($('volBtn')) $('volBtn').onclick = () => { const p = $('volPop'); if (p) p.hidden = !p.hidden; };
  if ($('garageVolRange')) $('garageVolRange').oninput = e => {
    const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    settings.menuVol = v;
    try { store.saveSettings(settings); } catch {}
    if (audio) audio.setMenuVolume(v / 100);
    const o = $('garageVolVal'); if (o) o.textContent = v + '%';
  };
  if ($('musicBtn')) $('musicBtn').onclick = () => { if (audio) audio.musicNext(); syncMusicLabel(); };
  if ($('musicVolRange')) $('musicVolRange').oninput = e => {
    const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    settings.musicVol = v;
    try { store.saveSettings(settings); } catch {}
    if (audio) audio.setMusicVolume(v / 100);
    const o = $('musicVolVal'); if (o) o.textContent = v + '%';
  };
  if ($('sfxVolRange')) $('sfxVolRange').oninput = e => {
    const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    settings.sfxVol = v;
    try { store.saveSettings(settings); } catch {}
    if (audio) audio.setSfxVolume(v / 100);
    const o = $('sfxVolVal'); if (o) o.textContent = v + '%';
  };
  try {
    if (settings.menuVol !== undefined && $('garageVolRange')) {
      $('garageVolRange').value = settings.menuVol;
      $('garageVolVal').textContent = settings.menuVol + '%';
      if (audio) audio.setMenuVolume(settings.menuVol / 100);
    }
    if (settings.musicVol !== undefined && $('musicVolRange')) {
      $('musicVolRange').value = settings.musicVol;
      $('musicVolVal').textContent = settings.musicVol + '%';
      if (audio) audio.setMusicVolume(settings.musicVol / 100);
    }
    if (settings.sfxVol !== undefined && $('sfxVolRange')) {
      $('sfxVolRange').value = settings.sfxVol;
      $('sfxVolVal').textContent = settings.sfxVol + '%';
      // NOTE: intentionally not pushed to the bus here (see above).
    }
    syncMusicLabel();
  } catch {}
  audio.setMuted(settings.muted);
  syncGfxBtns();
  syncNightBtn();
  if ($('nightBtn')) $('nightBtn').onclick = cycleTimeOfDay;
  syncWeatherBtn();
  if ($('weatherBtn')) $('weatherBtn').onclick = cycleWeather;
  for (const q of ['low', 'med', 'high']) {
    const b = $('gfx' + q[0].toUpperCase() + q.slice(1));
    if (b) b.onclick = () => setQuality(q);
    const m = $('gfx' + q[0].toUpperCase() + q.slice(1) + 'M');
    if (m) m.onclick = () => { setQuality(q); const p = $('gfxPop'); if (p) p.hidden = true; };
  }
  if ($('gfxAuto')) $('gfxAuto').onclick = () => setQuality('auto');
  if ($('gfxAutoM')) $('gfxAutoM').onclick = () => { setQuality('auto'); const p = $('gfxPop'); if (p) p.hidden = true; };
  if ($('gfxBtn')) $('gfxBtn').onclick = () => { const p = $('gfxPop'); if (p) p.hidden = !p.hidden; };
  // Fullscreen: hides mobile browser chrome for a real fullscreen drive.
  // Perchance's own header is already minimized via $meta header.mode=minimal;
  // this handles the browser URL bar. iPhone Safari has no generic
  // fullscreen, so fall back to an immersive CSS mode that hides our chrome.
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFsBtns = () => {
    const on = isFs() || document.body.classList.contains('immersive');
    for (const id of ['fsBtn', 'fsBtnGame', 'fsBtnPause']) {
      const b = $(id);
      if (!b) continue;
      b.textContent = on ? (id === 'fsBtnGame' ? 'EXIT' : 'EXIT FULL') : (id === 'fsBtnGame' ? 'FULL' : 'FULLSCREEN');
      b.classList.toggle('on', !!on);
    }
  };
  const toggleFs = async () => {
    try { audio && audio.ensure && audio.ensure(); } catch {}
    try {
      if (isFs()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        document.body.classList.remove('immersive');
      } else {
        const el = document.documentElement;
        let ok = false;
        try {
          if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
          else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
          ok = isFs();
        } catch { ok = false; }
        if (!ok) {
          // No native fullscreen (iPhone / iframe denied): hide our own
          // chrome instead so the canvas gets every available pixel.
          document.body.classList.toggle('immersive');
          try { window.scrollTo(0, 1); } catch {}
        }
      }
    } catch {
      document.body.classList.toggle('immersive');
    }
    syncFsBtns();
    try { window.dispatchEvent(new Event('resize')); } catch {}
    setTimeout(() => { try { window.dispatchEvent(new Event('resize')); } catch {} }, 300);
  };
  window.__toggleFs = toggleFs;
  for (const id of ['fsBtn', 'fsBtnGame', 'fsBtnPause']) {
    const b = $(id);
    if (b) b.onclick = toggleFs;
  }
  try {
    document.addEventListener('fullscreenchange', () => {
      if (isFs()) document.body.classList.remove('immersive');
      syncFsBtns();
      try { window.dispatchEvent(new Event('resize')); } catch {}
    });
    document.addEventListener('webkitfullscreenchange', syncFsBtns);
  } catch {}
  syncFsBtns();
  $('zoomRange').oninput = e => {
    settings.zoom = Number(e.target.value);
    $('zoomVal').textContent = Math.round(settings.zoom * 100) + '%';
    store.saveSettings(settings);
    if (game) game.params.zoom = settings.zoom;
  };
  const syncRideUI = () => {
    try {
      $('rideRange').value = settings.ride || 0;
      $('rideVal').textContent = Number(settings.ride || 0).toFixed(1);
    } catch {}
  };
  $('rideRange').oninput = e => {
    settings.ride = Number(e.target.value);
    $('rideVal').textContent = Number(settings.ride || 0).toFixed(1);
    store.saveSettings(settings);
    try { if (view3d) view3d.setRide(settings.ride || 0); } catch {}
  };
  syncRideUI();
  const setZoom = (z) => {
    settings.zoom = Math.max(0.3, Math.min(1, Math.round(z * 100) / 100));
    try {
      $('zoomRange').value = settings.zoom;
      $('zoomVal').textContent = Math.round(settings.zoom * 100) + '%';
    } catch {}
    store.saveSettings(settings);
    if (game) game.params.zoom = settings.zoom;
  };
  window.__setZoom = setZoom;
  window.__drive = drive; // console debug handle (drive('japanese','freeroam'))
  // Runtime governor (hardware.js): fed every HUD tick. Auto mode steps down
  // fast on sustained <42fps and back up slowly on sustained >55fps (never
  // above the detected ceiling); manual pins only ever step down.
  let slowFrames=0,fastFrames=0,scaleIndex=0,adaptedView;
  const scales=[1,.84,.70];
  window.__maybeAutoQuality = (fps) => {
    if (!game || !game.running || game.paused || !view3d) return;
    const auto=settings.qualityMode!=='manual';
    if (auto) governor.notify(fps);
    const adaptive=auto && settings.quality==='low';
    if (!adaptive || adaptedView!==view3d) {
      slowFrames=fastFrames=scaleIndex=0;
      adaptedView=view3d;
      view3d.setRenderScale(1);
      return;
    }
    slowFrames=fps<33 ? slowFrames+1 : 0;
    fastFrames=fps>54 ? fastFrames+1 : 0;
    const next=slowFrames>=12 ? Math.min(2,scaleIndex+1) :
      fastFrames>=75 ? Math.max(0,scaleIndex-1) : scaleIndex;
    if (next!==scaleIndex) {
      slowFrames=fastFrames=0;
      scaleIndex=next;
      view3d.setRenderScale(scales[next]);
    }
  };
  // Showroom touch UI: big ACT button + bottom prompt on coarse pointers
  // (no walk pads — the showroom is click/drag, not WASD).
  const syncGarageTouch = () => {
    const coarse = isMobileDevice();
    document.body.classList.toggle('touch-garage', !!(coarse && document.body.dataset.screen === 'menu'));
  };
  window.__syncGarageTouch = syncGarageTouch;
  try { window.addEventListener('resize', syncGarageTouch); } catch {}
  // Drive touch controls: on-screen dials ONLY for real touch devices.
  // PCs (even touchscreen laptops with a fine pointer) use keyboard — the
  // dials just eat screen space there. Same detect as the garage pads.
  const syncDriveTouch = () => {
    const coarse = isMobileDevice();
    document.body.classList.toggle('touch-drive', !!coarse);
  };
  window.__syncDriveTouch = syncDriveTouch;
  try { window.addEventListener('resize', syncDriveTouch); } catch {}
  try { syncDriveTouch(); } catch {}
  if ($('gActBtn')) $('gActBtn').onclick = () => doGarageAction();
  $('overClose').onclick = () => {
    // Freeroam save: "Run it back" just resumes (no restart).
    if (window.__roamSave) {
      window.__roamSave = false;
      $('overModal').hidden = true; game.setPaused(false); if (audio) audio.setRunning(true);
      return;
    }
    $('overModal').hidden = true; game.setPaused(false); if (audio) audio.setRunning(true); game.start(driveMode);
  };
  $('overMenu').onclick = () => { window.__roamSave = false; $('overModal').hidden = true; game.stop(); if (audio) audio.setRunning(false); try { if (audio) audio.playMenu(); } catch {} show('menu'); menuToCars(true); menuScreen('garage'); };
   $('saveScoreBtn').onclick = async () => {
     if(game.track?.local && !game.track?.builtIn)return;
     const btn = $('saveScoreBtn');
     const raw = ($('nameInput').value || 'Drifter').trim() || 'Drifter';
     const final = Number($('finalScore').textContent.replace(/,/g, '')) || 0;
     $('saveMsg').textContent = '';
     btn.disabled = true;
     let blocked = false;
     if (net && net.online && !game.track?.local) {
       try {
         const nm = await net.ensureName(raw);
         $('nameInput').value = nm;
         const r = await net.submitScore(driveTrackId, final, settings.car);
         $('saveMsg').textContent = `saved worldwide — #${r.rank} on ${trackName(driveTrackId)}!`;
       } catch (e) {
         const msg = cleanErr(e);
         $('saveMsg').textContent = msg;
         if (/taken/.test(msg)) blocked = true;
       }
     }
     if (game.track?.builtIn && game.track?.local) $('saveMsg').textContent = 'Saved locally';
     btn.disabled = false;
     if (blocked) return; // name taken: pick another, nothing saved
     store.addBoard(raw.slice(0, 12), final, driveTrackId);
     renderBoard();
     try { view3d && view3d.setSidewaysBoards && view3d.setSidewaysBoards(store.loadBoard()); } catch {} // owner leaderboard room stays live
     // Timed runs also feed the solo ghost: keep the best recording per track.
     try {
      const run = window.__lastRun;
      if (run && run.track === driveTrackId && run.score === final && run.samples && run.samples.length > 30) {
        const prev = store.loadGhost(driveTrackId);
        if (!prev || final > (Number(prev.score) || 0)) {
            store.saveGhost(driveTrackId, { score: final, car: settings.car, rate: 3, samples: run.samples.slice(0, 2400), date: Date.now() });
        }
      }
     } catch {}
     window.__lastRun = null;
     // Freeroam save stays in the run; timed saves exit to menu.
     if (window.__roamSave) {
       window.__roamSave = false;
       $('overModal').hidden = true; game.setPaused(false); if (audio) audio.setRunning(true);
       return;
     }
     $('overModal').hidden = true; game.stop(); if (audio) audio.setRunning(false); show('menu'); menuToCars(true); menuScreen('garage');
   };
   $('tabLocal').onclick = () => { $('tabLocal').classList.add('on'); $('tabWorld').classList.remove('on'); $('boardList').hidden = false; $('worldBoardList').hidden = true; };
   $('tabWorld').onclick = () => { $('tabWorld').classList.add('on'); $('tabLocal').classList.remove('on'); $('boardList').hidden = true; $('worldBoardList').hidden = false; renderWorldBoard(); };

  // No right-click menu anywhere in the game (canvas "save image as" etc).
  // Chat inputs keep theirs so mouse paste still works.
  window.addEventListener('contextmenu', e => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
  });
  // Space must NEVER re-trigger a focused button (e.g. DRIVE just clicked
  // with the mouse, or PAUSE): capture-phase guard eats the default button
  // activation on the game screen no matter what has focus or whether the
  // sim is running/paused/flying. The drive handler below still gets the
  // event and maps it to the handbrake.
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && body.dataset.screen === 'game') e.preventDefault();
  }, true);
  window.addEventListener('keyup', e => {
    if (e.code === 'Space' && body.dataset.screen === 'game') e.preventDefault();
  }, true);
  // Drop focus from any clicked button so Space/Enter never "press" it later.
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b) b.blur();
  });
  window.addEventListener('blur',()=>{game?.clearControls();});
  // keyboard driving
  const keymap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyX:'clutch' };
  window.addEventListener('keydown', e => {
    if ($('recDialog').open) return;
    if (body.dataset.screen !== 'game' || !game || !game.running || game.finished || driveBusy) return;
    // Typing in chat / save-name must never drive the car (same menu rule as
    // the showroom: fields win, Escape drops focus). Keyup below still clears
    // so a key released inside a field can't stick on.
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      if (e.code === 'Escape') { try { t.blur(); } catch {} }
      return;
    }
    if (e.code === 'KeyV') { game.input.lookBack=true; return; }
    if (e.code === 'KeyF') { toggleFreeFly(); e.preventDefault(); return; }
    if (e.code === 'KeyB') { pinCamera(); e.preventDefault(); return; }
    if (/^Digit[1-9]$/.test(e.code)) {
      const slot = Number(e.code.slice(-1));
      if (slot <= 4 || view3d?.flyState()?.slots[slot-1]) { selectCameraPin(slot); e.preventDefault(); }
      return;
    }
    const cam = view3d && view3d.flyState ? view3d.flyState() : null;
    if (cam && cam.active) {
      if (view3d.flyMove(e.code, true)) e.preventDefault();
      return;
    }
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') { game.setControl('eBrake',true,e.timeStamp); e.preventDefault(); audio.ensure(); }
    const k = keymap[e.code];
    if (k) { game.setControl(k,true,e.timeStamp); e.preventDefault(); audio.ensure(); }
    if (e.code === 'KeyR') game.resetCar(true);
    if (e.code === 'KeyC') { cycleCameraView(); e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      $('pauseBtn').click();
    }
  });
  window.addEventListener('keyup', e => {
    if (!game) return;
    if (e.code === 'KeyV') game.input.lookBack=false;
    if (view3d && view3d.flyMove) view3d.flyMove(e.code, false);
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') game.setControl('eBrake',false,e.timeStamp);
    const k = keymap[e.code];
    if (k) game.setControl(k,false,e.timeStamp);
  });
  // touch controls — owner's layout: L/R bottom-left, brake + stacked E/gas
  // bottom-right, with slide-between-buttons multitouch (one stream per cluster)
  const setCmd = (cmd, on, time) => {
    if (!game || !cmd) return;
    const fly = view3d && view3d.flyState && view3d.flyState().active;
    if (fly) {
      const code = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', eBrake: 'Space' }[cmd];
      if (code) view3d.flyMove(code, on);
      return;
    }
    game.setControl(cmd,on,time);
  };
  document.querySelectorAll('#touch .tcluster').forEach(cluster => {
    let active = new Set();
    const readTouches = e => {
      const cmds = new Set();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const el = document.elementFromPoint(t.clientX, t.clientY);
        const btn = el ? el.closest('[data-cmd]') : null;
        if (btn && cluster.contains(btn)) cmds.add(btn.dataset.cmd);
      }
      active.forEach(c => { if (!cmds.has(c)) { setCmd(c, false,e.timeStamp); document.querySelector(`[data-cmd="${c}"]`)?.classList.remove('held'); } });
      cmds.forEach(c => { if (!active.has(c)) { setCmd(c, true,e.timeStamp); document.querySelector(`[data-cmd="${c}"]`)?.classList.add('held'); } });
      active = cmds;
    };
    cluster.addEventListener('touchstart', e => { e.preventDefault(); audio.ensure(); readTouches(e); }, { passive: false });
    cluster.addEventListener('touchmove', e => { e.preventDefault(); readTouches(e); }, { passive: false });
    const end = e => { e.preventDefault(); readTouches(e); };
    cluster.addEventListener('touchend', end);
    cluster.addEventListener('touchcancel', end);
  });
  if ($('flyDownBtn')) {
    const down = e => { e.preventDefault(); view3d?.flyMove?.('ControlLeft', true); };
    const up = e => { e.preventDefault(); view3d?.flyMove?.('ControlLeft', false); };
    $('flyDownBtn').addEventListener('pointerdown', down);
    $('flyDownBtn').addEventListener('pointerup', up);
    $('flyDownBtn').addEventListener('pointercancel', up);
    $('flyDownBtn').addEventListener('lostpointercapture', up);
  }
  // mouse fallback for desktop testing
  document.querySelectorAll('#touch [data-cmd]').forEach(btn => {
    const cmd = btn.dataset.cmd;
    btn.addEventListener('mousedown', () => { audio.ensure(); setCmd(cmd, true); btn.classList.add('held'); });
    btn.addEventListener('mouseup', () => { setCmd(cmd, false); btn.classList.remove('held'); });
    btn.addEventListener('mouseleave', () => { setCmd(cmd, false); btn.classList.remove('held'); });
  });

  show('menu');
  installMapMaker(async track=>{
    if(driveBusy)throw Error('Please wait until loading finishes.');
    const previous=localTrack;
    localTrack=track;
    try { await drive(track.id,'freeroam',track); }
    catch(err){localTrack=previous;URL.revokeObjectURL(track.mesh.url);driveTrackId=previous?.id||DEFAULT_IDS[trackIdx]||'sideways';throw err;}
    if(previous && previous!==track)URL.revokeObjectURL(previous.mesh.url);
  },()=>{if(directEntry){directEntry=false;openGarage();}});
  if(japaneseDrive)await drive('japanese','freeroam');
}

if (document.readyState !== 'loading') boot();
else window.addEventListener('DOMContentLoaded', boot);

   // ---------- PADDOCK (multiplayer chat + presence + world boards) ----------
   // server rejections arrive wrapped ("server handler failed: Error: <msg>
   // (line N)") — unwrap to the human-readable part for the UI.
   function cleanErr(e) {
     let m = String((e && e.message) || e);
     const i = m.indexOf('Error: ');
     if (i >= 0) m = m.slice(i + 7);
     const j = m.lastIndexOf(' (line ');
     if (j >= 0) m = m.slice(0, j);
     return m;
   }
 function trackIdOf(idx) { return ['sideways', 'backwoods', 'race', 'short', 'retired-mtdrift'][idx] || 'sideways'; }
   function travelTo(id) {
     if (!['sideways', 'backwoods', 'race', 'short'].includes(id)) return;
     if (id === driveTrackId && body.dataset.screen === 'game') return; // already here
   $('chatPanel').hidden = true;
   chatOpen = false;
   $('overModal').hidden = true;
   drive(id, driveMode);
 }
 function syncChatStatus() {
   const on = !!(net && net.online);
   $('chatDot').classList.toggle('on', on);
   const off = $('chatOff');
   if (!net || net.dead) { /* onDead text already set */ }
   else if (!on) { off.hidden = false; off.textContent = 'connecting…'; }
   else off.hidden = true;
   if (on && net.name && !$('chatName').value) $('chatName').value = net.name;
 }
 function bumpBadge() {
   chatUnread++;
   const b = $('chatBadge');
   b.hidden = false;
   b.textContent = chatUnread > 99 ? '99+' : String(chatUnread);
 }
 function setChatOpen(open) {
   chatOpen = open;
   $('chatPanel').hidden = !open;
   if (open) {
     chatUnread = 0;
     $('chatBadge').hidden = true;
     syncChatStatus();
     if (net && net.online && net.name && !$('chatName').value) $('chatName').value = net.name;
     $('chatMsgs').scrollTop = $('chatMsgs').scrollHeight;
     setTimeout(() => { try { $('chatInput').focus({ preventScroll: true }); } catch {} }, 50);
   }
 }
 function chatRowHead(m, me) {
   const head = document.createElement('div');
   head.className = 'chead';
   if (m.r > 0 && m.r <= 3) head.append(document.createTextNode(['', '🥇', '🥈', '🥉'][m.r] + ' '));
   const b = document.createElement('b');
   b.textContent = m.n + (me ? ' (you)' : '');
   head.append(b, document.createTextNode(' · '));
   const tb = document.createElement('button');
   tb.className = 'ctrack';
   tb.textContent = trackName(trackIdOf(m.tr));
   tb.title = 'travel to ' + trackName(trackIdOf(m.tr));
   tb.onclick = () => travelTo(trackIdOf(m.tr));
   head.append(tb);
   return head;
 }
 function addChatMsg(m, hist) {
   if (!m || !m.n) return;
   const box = $('chatMsgs');
   const d = document.createElement('div');
   d.className = 'cmsg' + (net && m.n === net.name ? ' me' : '');
   d.append(chatRowHead(m, net && m.n === net.name));
   const t = document.createElement('div');
   t.textContent = String(m.x || '');
   d.append(t);
   box.append(d);
   while (box.children.length > 80) box.firstChild.remove();
   if (!hist || chatOpen) box.scrollTop = box.scrollHeight;
 }
 function renderRoster() {
   const box = $('chatRoster');
   box.innerHTML = '';
   const list = (net && net.net.roster) || [];
   $('chatCount').textContent = list.length ? list.length + ' online' : '';
   const champs = (net && net.net.champs) || {};
   for (const u of list.slice(0, 80)) {
     const row = document.createElement('div');
     row.className = 'prow';
     const tr = document.createElement('span');
     tr.className = 'trophy';
     tr.textContent = trophyFor(champs, trackIdOf(u.t), u.n);
     const nm = document.createElement('span');
     nm.className = 'pname' + (net && u.n === net.name ? ' you' : '');
     nm.textContent = u.n;
     const pill = document.createElement('span');
     pill.className = 'ptrack';
     pill.textContent = trackName(trackIdOf(u.t));
     row.append(tr, nm, pill);
     if (!net || trackIdOf(u.t) !== net.track) {
       const tv = document.createElement('button');
       tv.className = 'ptravel';
       tv.textContent = 'travel ▸';
       tv.title = 'travel to ' + trackName(trackIdOf(u.t));
       tv.onclick = () => travelTo(trackIdOf(u.t));
       row.append(tv);
     }
     box.append(row);
   }
 }
 function renderWorldBoard() {
   const el = $('worldBoardList');
   if (!el) return;
   const tid = DEFAULT_IDS[trackIdx] || 'sideways';
   if (tid === 'japanese') { el.innerHTML = '<li class="dim">Japanese Drift Circuit · local scores only</li>'; return; }
   const ti = DEFAULT_IDS.indexOf(tid);
   const on = !!(net && net.online);
   const rows = (net && net.net.boards && net.net.boards[ti]) || [];
   const medals = ['🥇', '🥈', '🥉'];
   let html = `<li style="justify-content:center"><span class="dim" style="font-size:12px">${escapeHtml(trackName(tid))} · ${on ? 'LIVE' : 'OFFLINE'}</span></li>`;
   if (!rows.length) html += '<li class="dim">no world scores yet — set one</li>';
   el.innerHTML = html + rows.slice(0, 8).map((e, i) =>
     `<li><b>${i < 3 ? medals[i] + ' ' : '#' + (i + 1) + ' '}${escapeHtml(e.n)}${net && e.n === net.name ? ' (you)' : ''}</b><span>${Number(e.s).toLocaleString()}</span></li>`).join('');
 }
  function wireChat() {
    $('chatFab').onclick = () => setChatOpen($('chatPanel').hidden);
    $('chatClose').onclick = () => setChatOpen(false);
    let joining = false, okT = 0;
    const sayOff = (msg, hideMs) => {
      const off = $('chatOff');
      off.hidden = false;
      off.textContent = msg;
      clearTimeout(okT);
      if (hideMs) okT = setTimeout(() => { if (net && net.online) off.hidden = true; }, hideMs);
    };
    const join = async () => {
      if (joining) return;
      if (!net || !net.online) { sayOff('connecting… try again in a second'); return; }
      // mirror net.ensureName's space handling so "Drift King" just works
      const raw = $('chatName').value;
      const v = String(raw || '').trim().replace(/\s+/g, '_');
      if (!v) { sayOff('pick a name first'); return; }
      const btn = $('chatJoin');
      joining = true;
      btn.disabled = true;
      const prev = btn.textContent;
      btn.textContent = '…';
      try {
        const nm = await net.ensureName(v);
        $('chatName').value = nm;
        btn.textContent = '✓';
        sayOff('joined as ' + nm + ' ✓ — say hi!', 2500);
        renderRoster();
      } catch (e) {
        let msg = cleanErr(e);
        if (/taken/.test(msg)) msg += ' — try ' + v.slice(0, 12) + Math.floor(Math.random() * 99);
        sayOff(msg);
        btn.textContent = prev;
      } finally {
        // keep the ✓ visible briefly so the click feels answered
        setTimeout(() => { btn.textContent = 'join'; btn.disabled = false; joining = false; }, 900);
      }
    };
    $('chatJoin').onclick = join;
   const send = async () => {
     const inp = $('chatInput'), v = inp.value.trim();
     if (!v) return;
     inp.value = '';
     try { await net.sendChat(v); }
     catch (e) {
       inp.value = v;
       $('chatOff').hidden = false;
       $('chatOff').textContent = cleanErr(e);
     }
   };
   $('chatSend').onclick = send;
   $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); e.stopPropagation(); });
   $('chatName').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); e.stopPropagation(); });
 }

 function renderBoard() {
  const b = store.loadBoard();
  const el = $('boardList');
  if (!b.length) { el.innerHTML = '<li class="dim">no scores yet — go set one</li>'; return; }
  el.innerHTML = b.slice(0, 8).map((e, i) =>
    `<li><b>#${i + 1} ${escapeHtml(e.name)}</b><span>${Number(e.score).toLocaleString()}</span></li>`).join('');
}
