// Paddock net: multiplayer presence, chat, shared boards, ghost relay.
// Talks to the <script type="text/x-server-plugin"> block in index.html via
// root.createServerSocket(). Presentation-only: identity + messages + ghosts.
// Sim, scoring and local boards are untouched — the server board is additive.
const TRACK_IDS = ['sideways', 'backwoods', 'race', 'short', 'retired-mtdrift'];
const TRACK_NAMES = ['Sideways', 'Backwoods', 'Raceway', 'Short Circuit', 'Retired track'];
const TROPHY = ['', '\u{1F947}', '\u{1F948}', '\u{1F949}'];

function loadUuid() {
  try {
    let u = localStorage.getItem('sd_uuid');
    if (!u || !/^[A-Za-z0-9_\-]{8,24}$/.test(u)) {
      u = 'u' + Math.random().toString(36).slice(2, 14);
      localStorage.setItem('sd_uuid', u);
    }
    return u;
  } catch { return 'u' + Math.random().toString(36).slice(2, 14); }
}
export function trackName(id) {
  if (id === 'japanese') return 'Japanese Drift Circuit';
  if (id === 'mtdrift') return 'Retired track';
  const i = TRACK_IDS.indexOf(id);
  return i >= 0 ? TRACK_NAMES[i] : id;
}
export function trophyFor(champs, trackId, name) {
  const arr = (champs && champs[TRACK_IDS.indexOf(trackId)]) || [];
  const i = arr.indexOf(name);
  return i >= 0 && i < 3 ? TROPHY[i + 1] : '';
}
export function hashHue(s) {
  let h = 0;
  s = String(s || '?');
  for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function createNet(cb) {
  const net = {
    online: false, dead: 0, name: '', uuid: loadUuid(),
    track: 'sideways', car: 'cheby',
    roster: [], boards: {}, champs: {},
   ghosts: new Map(), sock: null, retry: 1000, posT: 0, boardT: 0, presT: 0,
  };
  try { net.name = localStorage.getItem('sd_name') || ''; } catch {}
  const idx = () => Math.max(0, TRACK_IDS.indexOf(net.track));
  function emitStatus() { try { cb.onStatus && cb.onStatus(net.online); } catch {} }

     async function rpc(method, data) {
       if (!net.sock || net.sock.readyState !== 1) throw new Error('offline');
       const raw = await net.sock.rpc[method](JSON.stringify(data));
       try { return JSON.parse(raw); } catch { return raw; }
     }
  async function rejoin() {
    const j = await rpc('join', { track: idx(), car: net.car });
    applyJoin(j);
    if (net.name) { try { await register(net.name); } catch {} }
    emitStatus();
  }
  function applyJoin(j) {
    net.online = true;
    if (j && Array.isArray(j.u)) { net.roster = j.u; try { cb.onRoster && cb.onRoster(net.roster); } catch {} }
    if (j && Array.isArray(j.chat)) { try { cb.onChatHistory && cb.onChatHistory(j.chat); } catch {} }
    if (j && j.champs) net.champs = j.champs;
    requestBoard();
  }
  function connect() {
    let s;
    try { s = root.createServerSocket(); } catch { schedule(); return; }
    net.sock = s;
    try { s.binaryType = 'arraybuffer'; } catch {}
    s.addEventListener('open', async () => {
      net.retry = 1000;
      try { await rejoin(); } catch { /* join failed; ticker/retry covers it */ }
    });
    s.addEventListener('message', (ev) => {
      if (s !== net.sock || typeof ev.data !== 'string') return;
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      onMsg(m);
    });
    s.addEventListener('close', (ev) => {
      if (s !== net.sock) return;
      net.sock = null;
      const was = net.online;
      net.online = false;
      net.ghosts.clear();
      if (was) emitStatus();
      if (ev && (ev.code === 4403 || ev.code === 4429)) { net.dead = ev.code; try { cb.onDead && cb.onDead(ev.code); } catch {} return; }
      const d = net.retry;
      net.retry = Math.min(net.retry * 2, 30000);
      setTimeout(() => { if (!net.sock && !net.dead) connect(); }, d * (0.75 + Math.random() / 2));
    });
  }
  function schedule() {
    const d = net.retry;
    net.retry = Math.min(net.retry * 2, 30000);
    setTimeout(() => { if (!net.sock && !net.dead) connect(); }, d);
  }
    function onMsg(m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') { rejoin().catch(() => {}); return; }
    if (m.t === 'r') {
      net.roster = Array.isArray(m.u) ? m.u : [];
      try { cb.onRoster && cb.onRoster(net.roster); } catch {}
      return;
    }
    if (m.t === 'c') {
      try { cb.onChat && cb.onChat(m); } catch {}
      return;
    }
    if (m.t === 'b') {
      const t = Date.now();
      if (t - net.boardT > 4000) { net.boardT = t; requestBoard(); }
      return;
    }
    if (m.t === 'p') {
      if (!m.n || m.n === net.name || typeof m.x !== 'number') return;
      const now = performance.now();
      const prev = net.ghosts.get(m.n);
      const gx = +m.x, gy = +m.y, ga = m.a | 0;
      if (!isFinite(gx) || !isFinite(gy)) return;
      const gc = /^[A-Za-z0-9_\-]{1,12}$/.test(String(m.c || '')) ? m.c : 'cheby';
      if (prev) {
        // smooth jumps: keep a rendered pos that eases toward the target
        // (5Hz wire updates would otherwise visibly teleport)
        prev.tx = gx; prev.ty = gy; prev.a = ga; prev.t = now; prev.car = gc;
        if (!isFinite(prev.sx)) { prev.sx = gx; prev.sy = gy; }
      } else {
        net.ghosts.set(m.n, { name: m.n, x: gx, y: gy, sx: gx, sy: gy, tx: gx, ty: gy, a: ga, car: gc, color: 'hsl(' + hashHue(m.n) + ',70%,55%)', t: now });
      }
      return;
    }
  }
  async function register(name) {
    name = String(name || '').trim();
    const r = await rpc('register', { name, uuid: net.uuid });
    net.name = r.name;
    try { localStorage.setItem('sd_name', r.name); } catch {}
    try { cb.onName && cb.onName(r.name); } catch {}
    return r.name;
  }
  async function requestBoard() {
    try {
      const b = await rpc('getBoard', {});
      net.boards = b.boards || {};
      net.champs = b.champs || {};
      try { cb.onBoard && cb.onBoard(); } catch {}
    } catch {}
  }
  function heartbeat() {
    if (!net.online) return;
    if (performance.now() - net.presT < 30000) return;
    net.presT = performance.now();
    rpc('presence', { uuid: net.uuid, track: idx(), car: net.car }).catch(() => {});
  }
  // menu/out-of-run heartbeat: roster dies after 5min quiet, so ping even
  // when nobody is driving (tick only runs via onHud while driving).
  setInterval(heartbeat, 15000);
  // called from game.onHud (~12Hz): sends our pose, exposes fresh ghosts.
   function tick(game) {
     if (!net.online || !game) return;
     heartbeat();
     const now = performance.now();
     // ease rendered pos toward latest wire pos; drop quiet ghosts after 8s
     // (a parked/idle rival stays visible briefly instead of blinking out)
     for (const [k, g] of net.ghosts) {
       if (now - g.t > 8000) { net.ghosts.delete(k); continue; }
       if (isFinite(g.tx) && isFinite(g.sx)) {
         g.sx += (g.tx - g.sx) * 0.35;
         g.sy += (g.ty - g.sy) * 0.35;
         if (Math.abs(g.tx - g.sx) < 0.5) g.sx = g.tx;
         if (Math.abs(g.ty - g.sy) < 0.5) g.sy = g.ty;
         g.x = g.sx; g.y = g.sy;
       }
     }
      if (game.running) {
        const list = [];
        for (const g of net.ghosts.values()) {
          if (!isFinite(g.x) || !isFinite(g.y)) continue;
          list.push({ name: g.name, x: g.x, y: g.y, a: g.a, car: g.car || 'cheby', color: g.color });
          if (list.length >= 8) break;
        }
        game.netGhosts = list;
      }
    if (!game.running) return;
    if (now - net.posT < 200 || !game.car) return;
    net.posT = now;
    try {
      if (net.sock && net.sock.readyState === 1) {
        const c = game.car;
        net.sock.send('p|' + idx() + '|' + Math.round(c.xPos) + '|' + Math.round(c.yPos) + '|' + Math.round(c.angle + c.driftAngle));
      }
    } catch {}
  }
  function setTrack(id) {
    if (!TRACK_IDS.includes(id) || id === 'retired-mtdrift') return;
    if (net.track !== id) net.ghosts.clear();
    net.track = id;
    if (!net.online) return;
    rpc('presence', { uuid: net.uuid, track: idx(), car: net.car }).catch(() => {});
  }
   function setCar(id) {
     net.car = String(id || 'cheby').slice(0, 12);
    if (!net.online) return;
    rpc('presence', { uuid: net.uuid, track: idx(), car: net.car }).catch(() => {});
  }
  connect();
  return {
    net,
     get online() { return net.online; },
     get name() { return net.name; },
     get track() { return net.track; },
     get car() { return net.car; },
    trackName, trophyFor, TRACK_IDS, TRACK_NAMES,
    setTrack, setCar, tick, register, requestBoard,
    async ensureName(raw) {
      // be liberal: "Drift King" -> "Drift_King" so spaces don't look broken
      let nm = String(raw || '').trim().replace(/\s+/g, '_');
      if (!nm) throw new Error('pick a name first');
      if (!/^[A-Za-z0-9_\-]{3,16}$/.test(nm)) throw new Error('3-16 letters, numbers, _ or - (spaces become _)');
      // re-registering the same name just refreshes the binding — cheap, keep it
      await register(nm);
      return net.name;
    },
    async submitScore(trackId, score, car) {
      if (!TRACK_IDS.slice(0, 4).includes(trackId)) throw new Error('No world board for this circuit');
      const r = await rpc('submitScore', { uuid: net.uuid, track: TRACK_IDS.indexOf(trackId), score: Math.floor(score), car });
      requestBoard();
      return r;
    },
    async sendChat(text) {
      text = String(text || '').trim();
      if (!text) return;
      if (!net.name) throw new Error('join first — pick a name above');
      await rpc('chat', { uuid: net.uuid, text: text.slice(0, 140) });
    },
  };
}
