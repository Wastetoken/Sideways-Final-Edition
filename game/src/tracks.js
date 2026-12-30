// Five garage circuits, including the new authored Japanese drift circuit.
import { ZONES_BW } from './zones-bw.js';
import { ZONES_RACE } from './zones-race.js';
import { ZONES_SHORT } from './zones-short.js';
import { japaneseTrack, JAPANESE_ID } from './japanese-track.js';
import { ZONES_SW } from './zones-sideways.js';
import { WALLS_BW } from './walls-bw.js';
import { WALLS_RACE } from './walls-race.js';
import { WALLS_SHORT } from './walls-short.js';
import { WALLS_SW } from './walls-sideways.js';
import { FENCES_SW } from './walls-sideways.js';

export const WORLD = 4096;
// Per-track car scale: narrow circuits read best with the visual car built
// smaller. A track can also provide physicsScale when its GLB is authored at
// a different world-units-per-meter ratio. 1 = full visual size. Sideways sits at 0.8 for its
// 10-14u comp-oval lanes (tuned up from 0.42 — the car read too small there);
// Mt.Drift sits at 0.5 — the 796m mountain GLB is squashed into the 3200u
// world rect (fit 4.02wu per model unit vs the 8wu/m the car is built for),
// so parking bays/roads read at half size and the car must shrink to match
// (0.8 still straddled two bays — see the stall-vs-car screenshot).
// Backwoods/Raceway/Short stay at full parity.
export const SIDEWAYS_ART_URL = 'src/models/sideways-art.jpg';
export const SIDEWAYS_MASK_URL = 'src/models/sideways-mask.png';
export const SIDEWAYS_MESH_URL = 'src/models/sideways-track.glb';
export const BACKWOODS_ART_URL = 'src/models/backwoods-art.jpg';
export const BACKWOODS_MASK_URL = 'src/models/backwoods-mask.png';
export const BACKWOODS_MESH_URL = 'src/models/backwoods-drift-track.glb';
export const RACE_ART_URL = 'src/models/drift-race-art.jpg';
export const RACE_MASK_URL = 'src/models/drift-race-mask.png';
export const RACE_MESH_URL = 'src/models/drift-race-track.glb';
export const SHORT_ART_URL = 'src/models/drift-short-art.jpg';
export const SHORT_MASK_URL = 'src/models/drift-short-mask.png';
export const SHORT_MESH_URL = 'src/models/drift-short-track.glb';

const fresh = (zones) => JSON.parse(JSON.stringify(zones));

export function defaultTrack(kind) {
  if (kind === JAPANESE_ID) return japaneseTrack();
  if (kind === 'race') {
    // Drift Race Track (sketchfang): live GLB + baked art/mask. Framing:
    // model rect [-343.1,369.0]x[-300.1,307.1], mask 760x648, art 1140x972.
    const W = 3200, WPP = W / 760, H = 648 * WPP;
    const ox = (WORLD - W) / 2, oz = (WORLD - H) / 2;
    return {
      id: 'race', name: 'Raceway', world: WORLD, carScale: 1,
      items: [{ id: 'it_race', kind: 'photo', sprite: 'PHOTO::' + RACE_ART_URL, url: RACE_ART_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 1140 }],
      roadMask: { url: RACE_MASK_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 760 },
      mesh: {
        url: RACE_MESH_URL,
        roadMatch: '^Road_',
        fit: { kind: 'geo', minX: -343.1, minZ: -300.1, sizeX: 712.1, sizeZ: 607.2, w: 3200 },
      },
      zones: fresh(ZONES_RACE),
      walls: WALLS_RACE.map(loop => loop.map(p => [...p])),
      start: { x: 2344, y: 2039, angle: 90.7 },
    };
  }
  if (kind === 'short') {
    // Drift Short Track (sketchfang): segmented road parts. Framing: model
    // rect [-242.7,355.7]x[-234.38,135.68], mask 760x470, art 1140x705.
    const W = 3200, WPP = W / 760, H = 470 * WPP;
    const ox = (WORLD - W) / 2, oz = (WORLD - H) / 2;
    return {
      id: 'short', name: 'Short Circuit', world: WORLD, carScale: 1,
      items: [{ id: 'it_short', kind: 'photo', sprite: 'PHOTO::' + SHORT_ART_URL, url: SHORT_ART_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 1140 }],
      roadMask: { url: SHORT_MASK_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 760 },
      mesh: {
        url: SHORT_MESH_URL,
        roadMatch: '^Road_Part_',
        fit: { kind: 'geo', minX: -242.7, minZ: -234.38, sizeX: 598.4, sizeZ: 370.06, w: 3200 },
      },
      zones: fresh(ZONES_SHORT),
      walls: WALLS_SHORT.map(loop => loop.map(p => [...p])),
      // Start sits 20u south of the original (1891,2390), which landed
      // exactly ON the outer fence line (outside the corridor). Same leg,
      // same heading, now strictly inside on the asphalt.
      start: { x: 1891, y: 2370, angle: 83.6 },
    };
  }
  if (kind === 'backwoods') {
    // Backwoods: live GLB + baked top-down art/mask (framing: model rect
    // [-177.94,181.0]x[-152.149,278.579] maps to a centered 3200-wide world
    // rect; mask 760x912, art 1140x1368 at the same framing).
    const W = 3200, WPP = W / 760, H = 912 * WPP;
    const ox = (WORLD - W) / 2, oz = (WORLD - H) / 2;
    return {
      id: 'backwoods', name: 'Backwoods', world: WORLD, carScale: 1,
      items: [{ id: 'it_backwoods', kind: 'photo', sprite: 'PHOTO::' + BACKWOODS_ART_URL, url: BACKWOODS_ART_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 1140 }],
      roadMask: { url: BACKWOODS_MASK_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 760 },
      mesh: {
        url: BACKWOODS_MESH_URL,
        roadObject: 'Road_1',
        fit: { kind: 'geo', minX: -177.94, minZ: -152.149, sizeX: 358.94, sizeZ: 430.728, w: 3200 },
      },
      zones: fresh(ZONES_BW),
      walls: WALLS_BW.map(loop => loop.map(p => [...p])),
      start: { x: 1491, y: 2138, angle: 135 },
    };
  }
  // Sideways comp oval (owner GLB): live mesh + baked art/mask. Framing:
  // model rect [-240,140]x[-60,110] (380x170) maps to a centered 3200-wide
  // world rect; mask 760x340, art 1140x510. Zones: 3 outer-edge bands
  // world rect; mask 760x340, art 1140x510. Zones/walls/fences: owner
  // ZONE_* data from the Track-2 GLB extras (drivable polygon, collision
  // polylines, single clipping polyline) — see GROUND-PHYSICS-SPEC.md.
  // Ground: author single-layer heightfield (never the stacked visual
  // meshes). Start: bottom straight in front of the grandstand, east.
  const W = 3200, S = W / 380, H = 170 * S;
  const ox = (WORLD - W) / 2, oz = (WORLD - H) / 2;
  return {
    id: 'sideways', name: 'Sideways', world: WORLD, carScale: 0.8,
    items: [{ id: 'it_sideways', kind: 'photo', sprite: 'PHOTO::' + SIDEWAYS_ART_URL, url: SIDEWAYS_ART_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 1140 }],
    roadMask: { url: SIDEWAYS_MASK_URL, x: ox + W / 2, y: oz + H / 2, rot: 0, scale: W / 760 },
    mesh: {
      url: SIDEWAYS_MESH_URL,
      roadMatchMaterial: 'asphalt_center',
      fit: { kind: 'geo', minX: -240, minZ: -60, sizeX: 380, sizeZ: 170, w: 3200 },
      heightfield: { url: 'src/models/sideways-height.f32' },
    },
    zones: fresh(ZONES_SW),
    walls: WALLS_SW.map(loop => loop.map(p => [...p])),
    fences: FENCES_SW,
    start: { x: 1990, y: 2095, angle: 92.4 },
  };
}

export const DEFAULT_IDS = ['sideways', 'backwoods', 'race', 'short', JAPANESE_ID];
