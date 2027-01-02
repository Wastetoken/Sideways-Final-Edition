// localStorage persistence: custom tracks, settings, leaderboard.
const K = {
  tracks: 'sd_tracks_v1',
  settings: 'sd_settings_v1',
  board: 'sd_board_v1',
  last: 'sd_last_v1',
};

// Independent of BUILD so ordinary updates keep edits made in Car Tune.
const TUNE_REVISION = 1;

export const store = {
  loadTracks() {
    try { return JSON.parse(localStorage.getItem(K.tracks) || '{}'); } catch { return {}; }
  },
  saveTrack(id, data) {
    const all = this.loadTracks();
    all[id] = data;
    try { localStorage.setItem(K.tracks, JSON.stringify(all)); } catch {}
  },
  deleteTrack(id) {
    const all = this.loadTracks();
    delete all[id];
    try { localStorage.setItem(K.tracks, JSON.stringify(all)); } catch {}
  },
  loadSettings() {
    let s;
    try { s = JSON.parse(localStorage.getItem(K.settings)); } catch {}
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    if (!s.tune || typeof s.tune !== 'object' || Array.isArray(s.tune)) s.tune = {};
    if (!Number.isInteger(s.tuneRevision) || s.tuneRevision < TUNE_REVISION) {
      // Empty overrides use DRIFT_DEFAULTS, just like Reset adjustments.
      s.tuneRevision = TUNE_REVISION;
      if (Object.keys(s.tune).length) {
        s.previousTune = s.tune;
        s.tune = {};
        this.saveSettings(s);
      }
    }
    return s;
  },
  saveSettings(s) { try { localStorage.setItem(K.settings, JSON.stringify(s)); } catch {} },
  loadBoard() {
    try { return JSON.parse(localStorage.getItem(K.board) || '[]'); } catch { return []; }
  },
  addBoard(name, score, track) {
    const b = this.loadBoard();
    b.push({ name: (name || 'Drifter').slice(0, 12), score, track: track || '', date: Date.now() });
    b.sort((a, z) => z.score - a.score);
    const top = b.slice(0, 20);
    try { localStorage.setItem(K.board, JSON.stringify(top)); } catch {}
    return top;
  },
 getLast() { try { return localStorage.getItem(K.last) || 'sideways'; } catch { return 'sideways'; } },
 setLast(v) { try { localStorage.setItem(K.last, v); } catch {} },

  // Mission license bests: {1:{score, medal}, ...} — personal medals per
  // mission, earned in mission mode only (never submitted anywhere).
  loadMissions() {
    try { return JSON.parse(localStorage.getItem('sd_missions_v1') || '{}'); } catch { return {}; }
  },
  saveMission(id, score, medal) {
    const all = this.loadMissions();
    const prev = all[id];
    if (!prev || (Number(score) || 0) > (Number(prev.score) || 0)) {
      all[id] = { score: Math.floor(Number(score) || 0), medal: medal || null, date: Date.now() };
      try { localStorage.setItem('sd_missions_v1', JSON.stringify(all)); } catch {}
    }
    return all[id] || null;
  },

  // Solo ghost replays: personal-best timed run per track (any car).
  // {score, car, rate, samples:[[x,y,a]...]} — samples at rate steps
  // (20Hz new, 10Hz legacy when rate is missing), cap ~2400.
  loadGhost(track) {
    try {
      const raw = localStorage.getItem('sd_ghost_' + track);
      if (!raw) return null;
      const g = JSON.parse(raw);
      if (!g || !Array.isArray(g.samples) || !g.samples.length) return null;
      return g;
    } catch { return null; }
  },
  saveGhost(track, data) {
    try { localStorage.setItem('sd_ghost_' + track, JSON.stringify(data)); } catch {}
  },
  ghostBest(track) {
    const g = this.loadGhost(track);
    return g ? (Number(g.score) || 0) : 0;
  },
};

export function uid(prefix = 'id') {
  return prefix + '_' + Math.random().toString(36).slice(2, 9);
}
