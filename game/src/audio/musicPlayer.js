// Menu vs on-track music, owner's mixes, played flat — no DSP on our side.
// The 7 Garage mp3s (FX baked in the owner's DAW) play in the garage/menu;
// the 11 dry clips rotate on track.
// One HTMLAudio element (streaming, low memory) routed through the shared
// bus so the existing mute button covers music too. Auto-advances; Next
// cycles. Play calls are made from click handlers (user gestures) so
// autoplay policy is satisfied; a blocked play retries on the next gesture.
import { getBus, resumeBus } from './audioBus.js';

export const MENU_TRACKS = [
  { file: 'src/Song1-Garage.mp3', title: 'Garage — Song 1' },
  { file: 'src/Song2-Garage.mp3', title: 'Garage — Song 2' },
  { file: 'src/Song3-Garage.mp3', title: 'Garage — Song 3' },
  { file: 'src/Song4-Garage.mp3', title: 'Garage — Song 4' },
  { file: 'src/Song5-Garage.mp3', title: 'Garage — Song 5' },
  { file: 'src/Song6-Garage.mp3', title: 'Garage — Song 6' },
  { file: 'src/Song7-Garage.mp3', title: 'Garage — Song 7' },
];
export const RACE_TRACKS = [
  { file: 'src/audio/music/menu-song1.mp3', title: 'Track — Song 1' },
  { file: 'src/audio/music/track-song2.mp3', title: 'Track — Song 2' },
  { file: 'src/audio/music/track-song3.mp3', title: 'Track — Song 3' },
  { file: 'src/audio/music/track-song4.mp3', title: 'Track — Song 4' },
  { file: 'src/audio/music/track-song5.mp3', title: 'Track — Song 5' },
  { file: 'src/audio/music/track-song6.mp3', title: 'Track — Song 6' },
  { file: 'src/audio/music/track-song7.mp3', title: 'Track — Song 7' },
  { file: 'src/audio/music/track-song8.mp3', title: 'Track — Song 8' },
  { file: 'src/audio/music/track-song9.mp3', title: 'Track — Song 9' },
  { file: 'src/audio/music/track-song10.mp3', title: 'Track — Song 10' },
  { file: 'src/audio/music/track-song11.mp3', title: 'Track — Song 11' },
];
// Each track starts on its own song so repeats feel per-event.
export const RACE_START = { sideways: 0, backwoods: 1, race: 2, short: 3 };
// Designed mix level for music gain (1.0 = full). Each song slider scales
// 0..100% of this so 100 always means "as mixed". Garage (menu) and track
// (race) have independent levels — owner-tested defaults: garage 60, track 27.
// The 7 Garage mixes are mastered ~20 dB quiet (peaks 0.07..0.16, measured
// Nov 24) while the dry track clips peak ~0.94 — so each garage file carries
// a trim back to a common loudness (min(0.16/rms, 0.95/peak): loudness match
// with a peak guard, no clipping). Anything not listed defaults to 1.0.
const BASE_LEVEL = 1.0;
const TRIM = {
  'src/Song1-Garage.mp3': 8.9,
  'src/Song2-Garage.mp3': 9.5,
  'src/Song3-Garage.mp3': 8.5,
  'src/Song4-Garage.mp3': 6.1,
  'src/Song5-Garage.mp3': 14.0,
  'src/Song6-Garage.mp3': 7.1,
  'src/Song7-Garage.mp3': 12.7,
};
const MENU_DEFAULT = 0.60;
const RACE_DEFAULT = 0.27;

export class MusicPlayer {
  constructor() {
    this.el = null;
    this.gain = null; // plain level only — the mixes carry their own FX
    this.srcNode = null;
    this.mode = 'none'; // 'menu' | 'race' | 'none'
    this.idx = 0;
    this.menuF = MENU_DEFAULT;
    this.raceF = RACE_DEFAULT;
    this.volume = MENU_DEFAULT * BASE_LEVEL;
    this._pending = null;
    this.onTrack = null; // (label) => UI sync
    try {
      this.el = new Audio();
      this.el.preload = 'auto';
      this.el.crossOrigin = 'anonymous';
      this.el.addEventListener('ended', () => this._autoNext());
      const retry = () => {
        if (this._pending) {
          const p = this._pending;
          this._pending = null;
          this._playEntry(p.list, p.idx, p.mode);
        }
      };
      window.addEventListener('pointerdown', retry);
      window.addEventListener('keydown', retry);
    } catch {}
  }
  _ensureGraph() {
    if (!this.el) return false;
    try {
      resumeBus();
      const b = getBus();
      if (!this.gain) {
        this.gain = b.ctx.createGain();
        this.gain.gain.value = this.volume;
        this.gain.connect(b.input);
      }
      if (!this.srcNode) {
        this.srcNode = b.ctx.createMediaElementSource(this.el);
        this.srcNode.connect(this.gain);
      }
      return true;
    } catch {
      // createMediaElementSource throws if already connected (hot reload):
      // graph is still usable.
      return !!this.gain;
    }
  }
  _listFor(mode) {
    return mode === 'race' ? RACE_TRACKS : MENU_TRACKS;
  }
  _trim() {
    // Per-track loudness trim for the CURRENT entry (see TRIM table).
    try {
      const list = this._listFor(this.mode);
      const e = list && list[this.idx];
      if (e && TRIM[e.file]) return TRIM[e.file];
    } catch {}
    return 1.0;
  }
  _applyLevel() {
    // Apply the current mode's level (garage vs track have their own), times
    // the current track's trim so quiet masters still hit full volume.
    const f = this.mode === 'race' ? this.raceF : this.menuF;
    this.volume = Math.max(0, Math.min(1, Number(f) || 0)) * BASE_LEVEL * this._trim();
    try {
      if (this.gain) this.gain.gain.setTargetAtTime(this.volume, getBus().ctx.currentTime, 0.05);
    } catch {}
  }
  _playEntry(list, idx, mode) {
    if (!this.el || !list.length) return;
    this._ensureGraph();
    try { resumeBus(); } catch {}
    const i = ((idx % list.length) + list.length) % list.length;
    const entry = list[i];
    this.mode = mode;
    this.idx = i;
    const same = this.el.src && this.el.src.endsWith(entry.file);
    try {
      if (!same) {
        this.el.src = entry.file;
        this.el.loop = list.length === 1;
      }
      this.el.volume = 1; // level lives in this.gain so mute stays unified
      const pr = this.el.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(() => {
          // autoplay blocked: retry on the next gesture
          this._pending = { list, idx: i, mode };
        });
      }
    } catch {
      this._pending = { list, idx: i, mode };
    }
    this._applyLevel(); // new track -> its trim (covers next/prev/auto too)
    try { if (this.onTrack) this.onTrack(this.label()); } catch {}
  }
  _autoNext() {
    const list = this._listFor(this.mode);
    if (!list.length || list.length < 2) return;
    this._playEntry(list, this.idx + 1, this.mode);
  }
  playMenu() {
    if (this.mode === 'menu' && this.el && !this.el.paused) { this._applyLevel(); return; }
    this._playEntry(MENU_TRACKS, 0, 'menu');
    this._applyLevel();
  }
  playRace(trackId) {
    const start = RACE_START[trackId] || 0;
    // Same song restarts feel stale when re-driving one track: if we are
    // already racing on that start song, keep it playing.
    if (this.mode === 'race' && this.el && !this.el.paused && this.idx === (start % RACE_TRACKS.length)) { this._applyLevel(); return; }
    this._playEntry(RACE_TRACKS, start, 'race');
    this._applyLevel();
  }
  next() {
    const list = this._listFor(this.mode === 'none' ? 'menu' : this.mode);
    this._playEntry(list, this.idx + 1, this.mode === 'none' ? 'menu' : this.mode);
  }
  prev() {
    const mode = this.mode === 'none' ? 'menu' : this.mode;
    this._playEntry(this._listFor(mode), this.idx - 1, mode);
  }
  toggle() {
    // pause/play the current mix; returns true when now playing
    if (!this.el) return false;
    try {
      if (this.el.paused) { resumeBus(); this.el.play().catch(() => {}); return true; }
      this.el.pause(); return false;
    } catch { return false; }
  }
  stop() {
    this._pending = null;
    try { if (this.el) this.el.pause(); } catch {}
    this.mode = 'none';
    try { if (this.onTrack) this.onTrack(this.label()); } catch {}
  }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    try {
      if (this.gain) this.gain.gain.setTargetAtTime(this.volume, getBus().ctx.currentTime, 0.05);
    } catch {}
  }
  setLevel(f) {
    // Track-song slider: 0..1 fraction of the designed mix level.
    // (Kept for callers — garage has its own setMenuLevel.)
    this.setRaceLevel(f);
  }
  setRaceLevel(f) {
    const v = Math.max(0, Math.min(1, Number(f) || 0));
    this.raceF = v;
    if (this.mode === 'race') this._applyLevel();
    else this.volume = v * BASE_LEVEL;
  }
  setMenuLevel(f) {
    // Garage-song slider: 0..1 fraction of the designed mix level.
    const v = Math.max(0, Math.min(1, Number(f) || 0));
    this.menuF = v;
    if (this.mode !== 'race') this._applyLevel();
  }
  label() {
    if (this.mode === 'none') return '';
    const list = this._listFor(this.mode);
    const e = list[this.idx];
    return e ? e.title : '';
  }
}
