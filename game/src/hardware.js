// src/hardware.js — extensive hardware detection + adaptive quality for SIDEWAYS DRIFT.
//
// Replaces the old 2-line "coarse pointer?" check with real classification:
//   1. GPU tier via pmndrs/detect-gpu (benchmark tables VENDORED at
//      src/benchmarks/ — no unpkg dependency, works offline of third parties).
//      Returns tier 0-3 + measured fps + renderer string. Cached in
//      localStorage (GPUs don't change), 8s timeout, local renderer-string
//      fallback if the CDN import/fetch fails.
//   2. System signals: OS/browser/device class, CPU cores, RAM, render pixel
//      load (screen x dpr), network (saveData/effectiveType), reduced motion,
//      WebGL2 + max texture size.
//   3. resolveQuality() fuses GPU tier + system signals into low/med/high with
//      human-readable reasons (window.__hw reasons — see README).
//   4. qualityCaps() maps a tier to concrete renderer budgets (pixel ratio,
//      shadows, bloom, godrays, grade, SMAA, foliage, envmap).
//   5. fitPixelRatioCap() — absolute megapixel guard: a huge canvas (4K
//      desktop, dpr-3 emulation) melts even strong GPUs, so cssW*cssH*pr^2 is
//      held to ~3.2MP regardless of tier.
//   6. createGovernor() — rolling-FPS runtime governor: steps down fast on
//      sustained <42fps (fast-trip <25fps), steps up slowly on sustained
//      >55fps in auto mode only, never above the detected ceiling.
//   7. ensureViewportFit() — injects viewport-fit=cover so safe-area insets are
//      non-zero on notched phones (HUD/pedals otherwise slide under notch +
//      home bar).
//
// No dependencies at import time (detect-gpu is dynamically imported, lazily).

const DETECT_GPU_VERSION = '6.0.33';
const DETECT_GPU_URL = `https://esm.sh/@pmndrs/detect-gpu@${DETECT_GPU_VERSION}`;
const GPU_CACHE_KEY = 'sd_hwgpu_v1';
const GPU_CACHE_TTL = 90 * 24 * 3600 * 1000; // GPUs don't change; re-probe quarterly

export function ensureViewportFit() {
  try {
    let m = document.querySelector('meta[name="viewport"]');
    if (!m) {
      m = document.createElement('meta');
      m.name = 'viewport';
      m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
      document.head.appendChild(m);
      return 'added';
    }
    const c = m.getAttribute('content') || '';
    if (!/viewport-fit/i.test(c)) {
      m.setAttribute('content', c.replace(/\s*$/, '') + ', viewport-fit=cover');
      return 'patched';
    }
    return 'ok';
  } catch { return 'failed'; }
}

function parseUA() {
  const ua = navigator.userAgent || '';
  const isIPhone = /iPhone/i.test(ua);
  const isIPad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isIOS = isIPhone || isIPad || (/OS \d+.*like Mac OS X/i.test(ua) && navigator.maxTouchPoints > 0);
  const os = isIPhone ? 'ios-phone' : isIPad ? 'ios-tablet' : isAndroid ? 'android'
    : /Windows/i.test(ua) ? 'windows' : /Mac OS X|Macintosh/i.test(ua) ? 'macos'
    : /CrOS/i.test(ua) ? 'chromeos' : /Linux/i.test(ua) ? 'linux' : 'unknown';
  const browser = /SamsungBrowser/i.test(ua) ? 'samsung' : /Edg/i.test(ua) ? 'edge'
    : /OPR|Opera/i.test(ua) ? 'opera' : /Firefox|FxiOS/i.test(ua) ? 'firefox'
    : /CriOS|Chrome/i.test(ua) ? 'chrome' : /Safari/i.test(ua) ? 'safari' : 'unknown';
  return { ua, os, browser, isIPhone, isIPad, isAndroid, isIOS };
}

export function getSystemInfo() {
  const p = parseUA();
  const coarse = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch { return false; } })();
  const fine = (() => { try { return matchMedia('(any-pointer:fine)').matches; } catch { return true; } })();
  const hasTouch = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
  const minSide = Math.min(screen.width || 0, screen.height || 0);
  const mobileUA = p.isIPhone || p.isAndroid || /Mobi|Mobile/i.test(p.ua);
  // phone: touch-first + small screen; tablet: touch-first + big; else desktop.
  // Hybrids (touchscreen laptops: coarse+fine) stay desktop.
  const deviceClass = (mobileUA || (coarse && !fine && hasTouch))
    ? (minSide > 0 && minSide < 600 ? 'phone' : 'tablet')
    : 'desktop';
  const dpr = Math.min(window.devicePixelRatio || 1, 4);
  const cssW = window.innerWidth || screen.width || 0;
  const cssH = window.innerHeight || screen.height || 0;
  const renderMP = (cssW * dpr * cssH * dpr) / 1e6; // megapixels the GPU must shade
  const cores = navigator.hardwareConcurrency || null;
  const ramGB = navigator.deviceMemory || null; // Chrome-only; else null
  const conn = navigator.connection || {};
  const net = {
    saveData: !!conn.saveData,
    effectiveType: conn.effectiveType || null, // slow-2g|2g|3g|4g
    downlink: (typeof conn.downlink === 'number') ? conn.downlink : null,
    rtt: (typeof conn.rtt === 'number') ? conn.rtt : null,
  };
  let reducedMotion = false;
  try { reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
  // one temp context for capability probes, then explicitly released so it
  // never eats one of the browser's ~16 context slots.
  let webgl2 = false, maxTexture = 0, probeRenderer = '';
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (gl) {
      webgl2 = gl instanceof WebGL2RenderingContext;
      try { maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0; } catch {}
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        probeRenderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
      } catch {}
      try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    }
  } catch {}
  return {
    ...p, deviceClass, coarse, fine, hasTouch,
    cssW, cssH, dpr, renderMP, cores, ramGB, net, reducedMotion,
    webgl2, maxTexture, probeRenderer,
  };
}

// Local renderer-string fallback when detect-gpu can't run (CDN blocked,
// timeout, unknown GPU). Conservative on purpose: unknown mobile = low-ish.
function fallbackGpuTier(sys) {
  const r = (sys.probeRenderer || '').toLowerCase();
  if (!r) return { tier: sys.deviceClass === 'desktop' ? 2 : 1, type: 'FALLBACK', gpu: 'unknown', fps: undefined };
  if (/swiftshader|llvmpipe|software|basic render|angle \(google/i.test(r)) {
    return { tier: 0, type: 'BLOCKLISTED', gpu: r.slice(0, 80) };
  }
  const mobile = sys.deviceClass !== 'desktop';
  if (mobile) {
    if (/mali-t|mali-4|adreno ?[34]|powervr sgx|apple a[789]|apple a10/i.test(r)) return { tier: 1, type: 'FALLBACK', gpu: r.slice(0, 80) };
    if (/mali|adreno|powervr|apple|nvidia|-RVV|immortalis/i.test(r)) return { tier: 2, type: 'FALLBACK', gpu: r.slice(0, 80) };
    return { tier: 1, type: 'FALLBACK', gpu: r.slice(0, 80) };
  }
  if (/nvidia|geforce|radeon|rx |amd|arc |apple m|apple gpu/i.test(r)) return { tier: 3, type: 'FALLBACK', gpu: r.slice(0, 80) };
  if (/intel.*(uhd|hd) .*6|intel.*iris/i.test(r)) return { tier: 2, type: 'FALLBACK', gpu: r.slice(0, 80) };
  if (/intel/i.test(r)) return { tier: 1, type: 'FALLBACK', gpu: r.slice(0, 80) };
  return { tier: 2, type: 'FALLBACK', gpu: r.slice(0, 80) };
}

function readGpuCache() {
  try {
    const raw = localStorage.getItem(GPU_CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || !c.res || (Date.now() - (c.at || 0)) > GPU_CACHE_TTL) return null;
    return c.res;
  } catch { return null; }
}

function writeGpuCache(res) {
  try { localStorage.setItem(GPU_CACHE_KEY, JSON.stringify({ at: Date.now(), res })); } catch {}
}

async function loadBenchmarksVendored(file) {
  // Vendored detect-gpu tables (src/benchmarks/) — same format as unpkg dist.
  const res = await fetch('src/benchmarks/' + file);
  if (!res.ok) throw new Error('benchmarks fetch ' + res.status);
  const data = await res.json();
  if (!Array.isArray(data) || !data.length) throw new Error('benchmarks bad shape');
  const major = parseInt(String(data[0]).split('.')[0], 10);
  if (!(major >= 4)) throw new Error('benchmarks outdated');
  return data.slice(1);
}

function withTimeout(p, ms, label) {
  return Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error(label || 'timeout')), ms)),
  ]);
}

// Full GPU classification. Never throws: worst case returns the local fallback.
export async function classifyGpu(sys) {
  const cached = readGpuCache();
  if (cached && typeof cached.tier === 'number') return { ...cached, source: 'cache' };
  try {
    const mod = await withTimeout(import(DETECT_GPU_URL), 8000, 'detect-gpu import timeout');
    if (!mod || typeof mod.getGPUTier !== 'function') throw new Error('bad module');
    const res = await withTimeout(
      mod.getGPUTier({ override: { loadBenchmarks: loadBenchmarksVendored } }),
      8000,
      'detect-gpu classify timeout'
    );
    const out = {
      tier: Math.max(0, Math.min(3, res.tier | 0)),
      type: res.type, gpu: res.gpu || '', fps: res.fps,
      device: res.device || '', isMobile: !!res.isMobile, source: 'detect-gpu',
    };
    writeGpuCache(out);
    return out;
  } catch (e) {
    const fb = fallbackGpuTier(sys);
    return { ...fb, isMobile: sys.deviceClass !== 'desktop', source: 'fallback', error: String((e && e.message) || e) };
  }
}

// Fuse GPU tier + system signals into a renderer quality level.
export function resolveQuality(sys, gpu) {
  const reasons = [];
  const gt = (gpu && typeof gpu.tier === 'number') ? gpu.tier : (sys.deviceClass === 'desktop' ? 2 : 1);
  let q = gt >= 3 ? 'high' : gt === 2 ? 'med' : 'low';
  reasons.push(`gpu tier ${gt}/3 (${(gpu && gpu.gpu) || 'unknown'}${gpu && gpu.fps ? `, ~${gpu.fps}fps bench` : ''}) → ${q}`);
  // network saver: never burn data/pixels on metered connections
  if (sys.net.saveData || sys.net.effectiveType === 'slow-2g' || sys.net.effectiveType === '2g') {
    if (q !== 'low') { reasons.push('data saver / 2g network → low'); q = 'low'; }
  } else if (sys.net.effectiveType === '3g' && q === 'high') {
    reasons.push('3g network → med'); q = 'med';
  }
  // tiny CPU/RAM: the sim + three GC hitches regardless of GPU
  if ((sys.cores && sys.cores <= 2) && q === 'high') { reasons.push(`${sys.cores} cpu cores → med`); q = 'med'; }
  if ((sys.ramGB && sys.ramGB <= 2) && q !== 'low') { reasons.push(`${sys.ramGB}gb ram → low`); q = 'low'; }
  // huge render load (3-4x dpr tablets/phones) on a mid GPU: drop a notch
  if (sys.renderMP > 5 && gt <= 2 && q !== 'low') { reasons.push(`${sys.renderMP.toFixed(1)}mp render load → low`); q = 'low'; }
  else if (sys.renderMP > 3.5 && q === 'high' && sys.deviceClass !== 'desktop') {
    reasons.push(`${sys.renderMP.toFixed(1)}mp render load → med`); q = 'med';
  }
  // software GL / blocked GPU: always low, nothing else survives
  if (gpu && (gpu.type === 'BLOCKLISTED' || gpu.type === 'WEBGL_UNSUPPORTED')) {
    if (q !== 'low') reasons.push('software/blocked gpu → low');
    q = 'low';
  }
  return { quality: q, gpuTier: gt, reasons };
}

// Absolute megapixel guard: shading cost scales with pixels, so a huge
// canvas (4K desktop, dpr-3 phone emulation) can melt even a strong GPU at
// an otherwise sane tier cap. Clamps the cap so cssW*cssH*pr^2 <= maxMP.
// Floor 0.5: below that the image falls apart worse than low tier already is.
export function fitPixelRatioCap(cap, maxMP = 3.2) {
  try {
    const w = window.innerWidth || 0, h = window.innerHeight || 0;
    if (w > 0 && h > 0 && cap > 0) {
      const mpAt1 = (w * h) / 1e6;
      if (mpAt1 * cap * cap > maxMP) return Math.max(0.5, Math.sqrt(maxMP / mpAt1));
    }
  } catch {}
  return cap;
}

// Concrete per-tier renderer budgets. Pixel-ratio caps are the big lever
// (shading cost scales with pixels); the rest gates passes + lights.
export function qualityCaps(q, isMobilePhone) {
  const mobile = !!isMobilePhone;
  if (q === 'low') {
    return { pr: 0.8, shadows: false, shadowSize: 1024, bloom: false, godrays: false, grade: false, smaa: false, foliage: 0, env: false, stadiumLights: 2 };
  }
  if (q === 'med') {
    return { pr: mobile ? 1.0 : 1.2, shadows: false, shadowSize: 1024, bloom: true, godrays: false, grade: true, smaa: false, foliage: 0.8, env: true, stadiumLights: 4 };
  }
  return { pr: mobile ? 1.2 : 1.5, shadows: true, shadowSize: 2048, bloom: true, godrays: true, grade: true, smaa: !mobile, foliage: 1, env: true, stadiumLights: 6 };
}

const LEVELS = ['low', 'med', 'high'];

// Rolling-FPS governor. notify(fps) every frame (or every HUD tick); calls
// onStep(dir, next) when a change is earned. Time-based 1.6s windows so the
// reaction time is the same whether notify runs per-frame or per HUD tick,
// on 60Hz or 120Hz+ displays. Down is fast (1 bad window, fast-trip <25fps),
// up is slow (5 good windows + long cooldown, auto only).
export function createGovernor({ initial = 'high', ceiling = 'high', auto = true, onStep } = {}) {
  let cur = initial, ceil = ceiling, isAuto = !!auto;
  let acc = 0, n = 0, goodWindows = 0, lastChange = 0;
  let windowStart = 0;
  const WINDOW_MS = 1600;
  const idx = (q) => LEVELS.indexOf(q);
  return {
    get current() { return cur; },
    setCurrent(q) { if (LEVELS.includes(q)) { cur = q; acc = 0; n = 0; goodWindows = 0; windowStart = 0; } },
    setCeiling(q) { if (LEVELS.includes(q)) ceil = q; },
    setAuto(a) { isAuto = !!a; },
    notify(fps) {
      if (!Number.isFinite(fps) || fps <= 0) return;
      const now = performance.now();
      if (n === 0) windowStart = now;
      // Stale window (tab hidden / paused stops the HUD feed): drop it and
      // start fresh instead of averaging across the gap.
      if (now - windowStart > WINDOW_MS * 3 && fps>=25) {
        acc = 0; n = 0; windowStart = now;
      }
      acc += fps; n++;
      if (now - windowStart < WINDOW_MS) return; // 1.6s window at any feed rate
      const avg = acc / n;
      acc = 0; n = 0; windowStart = 0;
      // fast-trip: a single brutal window (<25fps avg) steps down
      // immediately so a melt never sits pegged waiting out the cooldown.
      if (avg < 25 && idx(cur) > 0 && now - lastChange > 1500) {
        lastChange = now;
        goodWindows = 0;
        cur = LEVELS[idx(cur) - 1];
        try { onStep && onStep('down', cur, Math.round(avg)); } catch {}
        return;
      }
      if (avg < 42) {
        goodWindows = 0;
        if (idx(cur) > 0 && now - lastChange > 4000) {
          lastChange = now;
          cur = LEVELS[idx(cur) - 1];
          try { onStep && onStep('down', cur, Math.round(avg)); } catch {}
        }
        return;
      }
      if (avg > 55 && isAuto) {
        goodWindows++;
        if (goodWindows >= 5 && idx(cur) < idx(ceil) && now - lastChange > 20000) {
          lastChange = now;
          goodWindows = 0;
          cur = LEVELS[idx(cur) + 1];
          try { onStep && onStep('up', cur, Math.round(avg)); } catch {}
        }
      } else if (avg <= 55) {
        goodWindows = 0;
      }
    },
  };
}

// One-shot: full detection pipeline. Returns {sys, gpu, quality, reasons, caps}.
export async function detectHardware() {
  const sys = getSystemInfo();
  const gpu = await classifyGpu(sys);
  const { quality, reasons, gpuTier } = resolveQuality(sys, gpu);
  return { sys, gpu, gpuTier, quality, reasons, caps: qualityCaps(quality, sys.deviceClass !== 'desktop') };
}
