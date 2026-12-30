# Running SIDEWAYS DRIFT outside Perchance

This game is a plain static website (HTML + JS modules + images/audio/3D
models under `src/`). The only Perchance-only feature is the **paddock
multiplayer** (live rivals, chat, world boards), which needs
`perchance.org` + the `<script type="text/x-server-plugin">` block in
`index.html`. Everything else — all 5 tracks, missions, garage/shop,
local leaderboards, solo ghosts, music — runs anywhere.

Outside Perchance the game detects the missing socket and runs **offline**:
local legends/ghosts/missions all still work (they're `localStorage`);
the chat panel just shows "connecting…".

## Quick start (serve over HTTP, then play)

You need a static file server — browsers block JS modules + `fetch()` on
`file://`, so double-clicking the HTML will NOT work. Pick one:

**Python (Windows, macOS, or Linux):**
```sh
python -m http.server 8000 --bind 127.0.0.1 --directory "path/to/sideways-drift"
```
Then open **http://127.0.0.1:8000/index.html** in a modern
Chrome/Edge (WebGL2 required; Firefox works, Safari mostly works).

## What's in this zip

- `index.html` — the game page served by the local web server.
- `main.pjs` — the Perchance generator file (`$meta` + the
  `{import:server-plugin}` line; reference only, not used at runtime).
- `imports/server-plugin/main.pjs` — reference copy of the socket shim.
- `src/` — the entire game: code, art, music, 3D models.

## Requirements / notes

- **Internet still required** for CDN libraries: `three.js` via
  `esm.sh` and Draco decoders via `gstatic.com`. All game assets
  (tracks, cars, music) are local in `src/`.
- To run **fully offline** (no CDN), vendor three.js: download the
  pinned `three@0.170.0` package + its `examples/jsm/` files, put them
  next to `src/`, and rewrite the `https://esm.sh/...` imports in
  `src/showroom.js` and `src/render3d.js` to relative paths.
- **Multiplayer** (paddock chat/presence/world boards/live ghosts)
  cannot run outside `perchance.org` — there is no standalone server
  implementation in this repo (see the server API in the
  `text/x-server-plugin` block if you want to reimplement it; the
  client side is `src/net.js`).
- Desktop keyboard: arrows/WASD + Space (handbrake), R reset, P pause.
  Phones get touch clusters automatically.
- If you see a directory listing, open `/index.html` directly. If you see
  a black screen: check the browser console (F12) — it may be `file://`
  instead of `http://127.0.0.1`,
  or the CDN being blocked by the network.
