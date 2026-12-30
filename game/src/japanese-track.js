import { JAPANESE_TRACK_DATA as D } from './japanese-track-data.js';

// Offline authored circuit: the signed distance field is sampled from the
// supplied GLB's actual main and side road triangles (not a guessed path).
// Coordinates follow the same geo registration as render3d.js.
export const JAPANESE_ID = 'japanese';
export const JAPANESE_NAME = 'Japanese Drift Circuit';
let distanceValues;
function distanceField() {
  if (!distanceValues) {
    const binary = atob(D.distance);
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    distanceValues = new Int16Array(bytes.length / 2);
    for (let i = 0; i < distanceValues.length; i++) distanceValues[i] = view.getInt16(i * 2, true);
  }
  return distanceValues;
}
function edge(x, y) {
  const g = D.grid, values = distanceField();
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 4096;
  const gx = x / g.cell - g.x - 0.5, gy = y / g.cell - g.y - 0.5;
  const u = Math.max(0, Math.min(g.w - 1, gx)), v = Math.max(0, Math.min(g.h - 1, gy));
  const ix = Math.min(g.w - 2, Math.floor(u)), iy = Math.min(g.h - 2, Math.floor(v));
  const fx = u - ix, fy = v - iy, o = iy * g.w + ix;
  const a = values[o] * (1 - fx) + values[o + 1] * fx;
  const b = values[o + g.w] * (1 - fx) + values[o + g.w + 1] * fx;
  return a * (1 - fy) + b * fy + Math.hypot(gx - u, gy - v) * g.cell;
}
function paint(ctx, scale) {
  const cell = D.grid.cell * scale, runs = D.runs;
  ctx.save(); ctx.fillStyle = '#656769';
  for (let i = 0; i < runs.length; i += 3)
    ctx.fillRect(runs[i + 1] * cell, runs[i] * cell, runs[i + 2] * cell, cell);
  ctx.restore();
}
export function japaneseTrack() {
  // 'local' selects the metric/author-geometry renderer and mask collision
  // path. 'builtIn' permits local scores/ghosts without reusing a server ID.
  return {
    id: JAPANESE_ID, name: JAPANESE_NAME, local: true, builtIn: true,
    mapId: 'japanese-drift-circuit-v1', world: 4096,
    physicsScale: 8, carScale: 1,
    edge, paint, items: [], zones: [], walls: [],
    start: { ...D.start },
    mesh: { url: 'src/models/japanese-track.glb', roadMatch: '^RoadBackup', fit: { ...D.fit } },
  };
}
