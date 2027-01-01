import {dressLandscape} from '../game/src/landscape.js';
import {blendTerrain} from '../game/src/terrainBlend.js';
import {chevrons} from "./props.js";
import {handoff} from './touring.js';
import { buildCrossings } from "./crossings.js?v=95";
import { dress, finishMaterial, tileSurface } from "./materials.js?v=96";
import { measured } from "./size.js?v=95";
export { estimate } from "./size.js?v=95";
import * as T from "./vendor/engine.js";
import { forest, customTree, makeTree, preflight } from "./forest.js?v=95";
const $ = (id) => document.getElementById(id);
const range = (id, title, value, min, max, step = 1) =>
  `<label class="field">${title}<input id="mm-${id}" type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
const select = (id, title, options) =>
  `<label class="field">${title}<select id="mm-${id}">${options.map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select></label>`;
const toggle = (id, title, on = false) =>
  `<label><input id="mm-${id}" type="checkbox" ${on ? "checked" : ""}> ${title}</label>`;
const file = (id, title, accept = "image/png,image/jpeg") =>
  `<label>${title}<input type="file" accept="${accept}" id="mm-${id}"></label>`;
$("build").insertAdjacentHTML(
  "beforebegin",
  `<div id="studio">
${select("format", "Output", ["Standalone GLB", "Assetto Corsa ZIP", "SIDEWAYS ZIP", "AC + GLB ZIP"])}
${select("pack", "Quality", ["High · PBR", "Compact · smaller"])}
<p class="hint" id="dracoHint">High uses the included PBR materials. Draco is automatic.</p>
<details class="fold"><summary>Advanced settings</summary>
<details><summary>Environment</summary>
${select("source", "Trees", ["Local procedural", "Original cards", "Custom GLB"])}
${select("profile", "Tree mesh detail", ["Balanced", "Performance", "Ultra"])}
${select("preset", "Recipe", ["Mixed presets", ...Array.from({ length: 18 }, (_, i) => "Tree " + (i + 1))])}
<button type="button" id="inspect">Inspect selected tree</button><div id="portrait"></div>
${file("custom", "Custom tree", ".glb")}
${range("seed", "Seed", 37, 0, 999999)}
${range("variants", "Variants", 2, 1, 4)}
${range("scale", "Tree scale", 1, 0.3, 2, 0.1)}
${range("near", "Near edge (m)", 40, 5, 200)}
${range("far", "Detail range (m)", 100, 10, 1500)}
${toggle("fallback", "Allow original cards beyond detail budget", false)}
<p class="hint">Off keeps your selected source at every eligible site. Detailed custom GLBs can be expensive on long routes.</p>
${toggle("shadow", "Shadow eligible", true)}
<p class="hint">Uses aerial tree detections within the terrain corridor. AC retains original scenery.</p></details>
${select("paving", "GLB asphalt", ["City Street · 2K PBR", "Procedural · smaller", "Custom maps", "Track asphalt · 1K PBR", "Worn asphalt · 1K PBR"])}
<details><summary>Materials</summary>
<p class="hint">High embeds all three layers of the selected road finish. Compact uses procedural asphalt up to 512 px. KN5 uses the original road surface settings.</p>
${range("rough", "Roughness factor", 1, 0, 1, 0.01)}
<label>Import road set · Megascans or PBR<input type="file" multiple accept="image/png,image/jpeg,image/webp" id="roadSet"></label>
<p class="hint" id="roadSetHint">Choose one set of base color, normal and roughness files together. Use the fields below to override individual maps.</p>
${file("color", "Asphalt color")}${file("normal", "Asphalt normal")}${file("roughness", "Asphalt roughness")}
${select("normalFormat", "Normal format", ["OpenGL", "DirectX · flip green"])}
${range("tile", "Road UV multiplier", 1, 0.1, 16, 0.1)}
${range("bark", "Bark repeat multiplier", 1, 0.1, 8, 0.1)}
${toggle("detail", "Terrain detail", true)}
${range("metres", "Ground tile (m)", 4, 1, 30)}
</details><details><summary>Export settings</summary>
${select("mode", "Vegetation", ["Shared mesh nodes", "GPU instancing"])}
${select("limit", "Texture limit", ["2048", "1024", "512", "4096"])}
${range("interval", "Checkpoints (m)", 200, 10, 5000)}
${toggle("collision", "Include collision GLB in ZIP", true)}
${toggle("walls", "Include generated invisible walls")}
${toggle("shared", "SIDEWAYS shared vegetation inside ZIP")}
<p class="hint">Collision adds a companion file in a ZIP. GPU mode requires EXT_mesh_gpu_instancing. Shared mode needs a custom loader.</p></details></details></div>`,
);
$("progress").insertAdjacentHTML(
  "beforeend",
  '<button type="button" id="abortGeneration">Cancel</button>',
);
$("result").insertAdjacentHTML(
  "afterbegin",
  '<p id="sourceSummary"></p><details><summary>Build report</summary><button type="button" id="compat" hidden>Save compatibility GLB</button><p class="hint" id="compatNote"></p><pre id="report"></pre></details><a id="libraryLink" hidden download="vegetation-library.glb">Save vegetation library</a>',
);
$("preview-drive").insertAdjacentHTML(
  "beforebegin",
  '<button id="wire">Wire</button><button id="veg">Forest</button><small id="calls"></small>',
);
document.head.insertAdjacentHTML(
  "beforeend",
  `<style>#studio{display:grid;gap:10px;margin:12px 0}#studio details[open]{display:grid;gap:9px}#studio label{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:13px;flex-wrap:wrap}#studio input[type=number]{width:86px;padding:5px;background:#1a2028;color:#eee;border:1px solid #49505c;border-radius:5px}#studio input[type=file]{max-width:100%}#studio select{max-width:185px}summary,#libraryLink{color:#f5c442;cursor:pointer}#portrait canvas{width:100%}#report{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.preview-bar{flex-wrap:wrap}#calls{color:white}</style>`,
);
$("mm-custom").onchange = () => {
  if ($("mm-custom").files.length) {
    $("mm-source").value = "2";
    $("mm-source").dispatchEvent(new Event("change", { bubbles: true }));
    $("inspect").click();
  }
};
$("mm-source").addEventListener("change", () => {
  $("portrait").replaceChildren();
});
$("mm-preset").onchange = () => {
  $("mm-source").value = "0";
  $("portrait").replaceChildren();
};
function normalFormat(file) {
  $("mm-normalFormat").value = /directx|normal[_ -]?dx|[_ -]dx[_.-]/i.test(file.name) ? "1" : "0";
}
$("roadSet").onchange = (event) => {
  const files = [...event.target.files], slots = {
    color: /albedo|base[ _-]?colou?r|diffuse|[_ -]diff[_.-]/i,
    normal: /normal|[_ -](?:nrm|nor)(?:[_ -]?(?:gl|dx))?[_.-]/i,
    roughness: /roughness|[_ -](?:rough|orm|ordp)[_.-]/i,
  };
  const picked = {};
  for (const [key, pattern] of Object.entries(slots)) {
    const matches = files.filter(f => pattern.test(f.name));
    if (matches.length !== 1) {
      $("roadSetHint").textContent = "Select exactly one " + key + " map along with the rest of the set. Previous settings retained.";
      return;
    }
    picked[key] = matches[0];
  }
  for (const [key, file] of Object.entries(picked)) {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    $("mm-" + key).files = transfer.files;
  }
  normalFormat(picked.normal);
  $("mm-paving").value = "2";
  $("roadSetHint").textContent = "Three maps loaded. Check the normal format below. Use High quality for custom maps.";
};
for (const key of ["color", "normal", "roughness"]) {
  $("mm-" + key).addEventListener("change", (e) => {
    if (e.target.files.length) {
      $("mm-paving").value = "2";
      if (key === "normal") normalFormat(e.target.files[0]);
    }
  });
}
$("mm-mode").value = "1";
$("mm-format").addEventListener("change", () => {
  $("dracoHint").hidden = $("mm-format").value === "1";
  $("mm-pack").disabled = $("mm-format").value === "1";
});
$("race-box").before($("zoneTools"));
$("mm-pack").addEventListener("change", () => {
  const compact = $("mm-pack").value === "1";
  $("dracoHint").textContent = compact
    ? "Compact uses procedural asphalt, lighter scenery and a 1K texture limit. Draco is automatic."
    : "High uses the included PBR materials. Draco is automatic.";
});
function settings() {
  let out = {};
  for (let el of document.querySelectorAll('#studio [id^="mm-"]')) {
    out[el.id.slice(3)] =
      el.type === "file"
        ? el.files[0]
        : el.type === "checkbox"
          ? el.checked
          : el.type === "number"
            ? Math.min(+el.max, Math.max(+el.min, +el.value))
            : +el.value;
  }
  out.limit = [2048, 1024, 512, 4096][out.limit];
  out.compact = out.pack === 1;
  if (out.compact) {
    out.paving = 1;
    out.profile = 1;
    out.limit = Math.min(out.limit, 1024);
  }
  return out;
}
let controller;
$("abortGeneration").onclick = () =>
  controller?.abort(new Error("Generation cancelled"));
export function check() {
  controller?.signal.throwIfAborted();
}
export function request(url, opts = {}) {
  const signals = [controller?.signal, opts.signal].filter(Boolean);
  return fetch(url, {
    ...opts,
    signal: signals.length ? AbortSignal.any(signals) : undefined,
  });
}
export function finish() {
  controller = null;
}
export async function begin() {
  controller = new AbortController();
  let s = settings();
  s.start = performance.now();
  s.check = check;
  $("libraryLink").hidden = true;
  $("split9").onclick=null; $("drive9").onclick=null;
  $("compat").onclick = null;
  $("compat").hidden = true;
  $("compatNote").textContent = "";
  if (s.format !== 1 && s.paving === 2 && !s.color && !s.normal && !s.roughness)
    throw Error("Select a custom road map in Materials or choose City Street.");
  if (s.format !== 1) await preflight(s);
  return s;
}
export function tags(e, group) {
  let kind = group;
  for (let [re, value] of [
    [/^MARKINGS|^RRPM/, "ROAD_MARKING"],
    [/^1KERB/, "KERB"],
    [/^1ROAD_GUTTER/, "KERB"],
    [/^1ROAD/, "ROAD"],
    [/^1STREET/, "SIDE_ROAD"],
    [/^TREES|^ISLANDTREES/, "TREE"],
    [/RAIL/, "GUARDRAIL"],
    [/SIGN/, "SIGN"],
    [/LIGHT/, "STREETLIGHT"],
    [/POLE/, "POWER_POLE"],
    [/FENCE|BARRIER/, "BARRIER"],
    [/BLD|ROOF/, "BUILDING"],
  ])
    if (re.test(e.name)) {
      kind = value;
      break;
    }
  kind =
    {
      BUILDINGS: "BUILDING",
      RACE: "RACE_INFRASTRUCTURE",
      HORIZON: "BACKDROP",
      SIDESTREETS: "SIDE_ROAD",
      KERBS: "KERB",
      TREES: "TREE",
    }[kind] || kind;
  return {
    kind,
    surface: e.material,
    alley: /^1STREET_ALLEY_/.test(e.name),
    shadow: e.castShadows !== false,
    wind: kind === "TREE",
    wetness: kind !== "TREE",
    collision:
      /^(ROAD|SIDE_ROAD|KERB|TERRAIN|GUARDRAIL|BUILDING|BARRIER)$/.test(kind),
  };
}
export function release(root) {
  const unique = new Set();
  root.traverse((m) => {
    if (!m.isMesh) return;
    unique.add(m.geometry);
    unique.add(m.material);
    if (m.isInstancedMesh) unique.add(m);
    for (let v of Object.values(m.material)) if (v?.isTexture) unique.add(v);
  });
  unique.forEach((x) => x.dispose());
}
function imageCanvas(img) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  if (img.data)
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(img.data), img.width, img.height),
      0,
      0,
    );
  else ctx.drawImage(img, 0, 0);
  return c;
}
async function surface(source, color, tile, flipGreen = false) {
  const pic = await createImageBitmap(
    source instanceof File
      ? source
      : await (await fetch("assets/" + source)).blob(),
  );
  const map = new T.CanvasTexture(imageCanvas(pic));
  pic.close();
  if (flipGreen) {
    // glTF stores a scalar normal strength, so a negative Y scale is lost
    // on export. Convert DirectX normals in the actual embedded pixels.
    const ctx = map.image.getContext("2d");
    const pixels = ctx.getImageData(0, 0, map.image.width, map.image.height);
    for (let i = 1; i < pixels.data.length; i += 4) pixels.data[i] = 255 - pixels.data[i];
    ctx.putImageData(pixels, 0, 0);
  }
  map.flipY = false;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.setScalar(tile);
  map.anisotropy = 8;
  if (color) map.colorSpace = T.SRGBColorSpace;
  return map;
}
export async function prepare(p, r, s, info, progress) {
  p.info = info;
  $("wire").hidden = $("veg").hidden = s.format === 1;
  if (s.format === 1) return;
  await progress("Preparing materials", 0.91);
  const maps = {};
  const source =
    s.paving === 0
      ? {
          color: "asphalt/Color.jpg",
          normal: "asphalt/Normal-GL.jpg",
          roughness: "asphalt/Roughness.png",
        }
      : s.paving === 2
        ? s
        : {};
  for (const key of ["color", "normal", "roughness"]) {
    if (!source[key]) continue;
    const tex = await surface(source[key], key === "color", 1, key === "normal" && s.paving === 2 && s.normalFormat === 1);
    tex.name = "Asphalt_" + key;
    if (s.paving === 0) tex.userData.mimeType = "image/jpeg";
    maps[key === "color" ? "map" : key + "Map"] = tex;
  }
  // Share one PBR material across road chunks so the packed texture is encoded once.
  let road = maps.map
    ? new T.MeshStandardMaterial({
        ...maps,
        name: s.paving === 0 ? "CityStreet_2K" : "Custom_asphalt",
        roughness: s.rough,
      })
    : null;
  const asphalt = {3: "asphalt_track", 4: "worn_asphalt"}[s.paving];
  if (asphalt) {
    road = (await finishMaterial(s, asphalt)).clone();
    road.roughness = s.rough;
  }
  if (road && s.paving !== 2) road.normalScale.setScalar(.48);
  if (road?.roughnessMap) road.metalnessMap = road.roughnessMap;
  const compact = new Map();
  // Only aerial and legacy compact surfaces need the fallback maps.
  const fallback = new Map();
  async function detailMap(file, color) {
    if (!fallback.has(file)) {
      const map = await surface(file, color, 1);
      map.channel = 1;
      fallback.set(file, map);
    }
    return fallback.get(file);
  }
  for (const m of p.records) {
    const kind = m.userData.kind;
    if (
      s.detail &&
      ["TERRAIN", "VERGE"].includes(kind) &&
      ["grass", "verge"].includes(m.material.name)
    ) {
      const key = "ground_" + m.material.name;
      if (!p.materials.has(key)) p.materials.set(key, m.material.clone());
      m.material = p.materials.get(key);
    }
    const paved =
      (kind === "ROAD" ||
        (kind === "SIDE_ROAD" &&
          /^(side_photo_|road_)/.test(m.material.name))) &&
      (!s.compact || !m.material.name.startsWith("road_photo_"));
    if (paved && !m.userData.alley && s.paving !== 1) {
      tileSurface(m.geometry, (asphalt ? 2 : 3.5) / s.tile);
    }
    if (paved && road && !m.userData.alley) {
      if (asphalt) m.userData.finish = asphalt;
      if (s.paving === 2 && maps.normalMap && maps.roughnessMap) m.userData.finish = "Custom_asphalt";
      m.material = road;
      m.userData.surface = road.name;
    }
    const mat = m.material;
    if (mat.map?.isDataTexture) {
      const old = mat.map;
      const tex = new T.CanvasTexture(imageCanvas(old.image));
      tex.flipY = false;
      tex.colorSpace = T.SRGBColorSpace;
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = 8;
      mat.map = tex;
      old.dispose();
    }
    if (paved && !road) {
      if (s.paving === 1 && mat.map && !compact.has(mat)) {
        const image = mat.map.image,
          c = document.createElement("canvas");
        const ratio = Math.min(1, 512 / Math.max(image.width, image.height));
        c.width = Math.max(1, Math.round(image.width * ratio));
        c.height = Math.max(1, Math.round(image.height * ratio));
        c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
        mat.map.image = c;
        mat.map.needsUpdate = true;
        mat.map.userData.mimeType = "image/jpeg";
        compact.set(mat, true);
      }
      if (mat.map && s.paving === 1) mat.map.repeat.setScalar(s.tile);
      Object.assign(mat, maps, { roughness: s.rough });
    }
    if (s.detail && ["TERRAIN", "VERGE"].includes(kind) &&
        !mat.name.startsWith("ground95_") &&
        (s.compact || !["grass", "verge"].includes(mat.name))) {
      let a = m.geometry.attributes.position,
        u = new Float32Array(a.count * 2);
      for (let i = 0; i < a.count; i++) {
        u[i * 2] = a.getX(i) / s.metres;
        u[i * 2 + 1] = a.getZ(i) / s.metres;
      }
      m.geometry.setAttribute("uv1", new T.BufferAttribute(u, 2));
      mat.normalMap = await detailMap("dirt_normal.jpg", false);
      mat.normalScale.setScalar(0.35);
      if (["grass", "verge"].includes(mat.name)) {
        mat.map = await detailMap(mat.name === "grass" ? "grass.jpg" : "dirt_color.jpg", true);
      }
    }
    m.userData.alphaMask = mat.alphaTest > 0;
  }
  await progress("Growing vegetation", 0.93);
  p.facades = r.facades; p.roofTones=r.roofTones;
  await dress(p, s);
  await buildCrossings(p, r, s);
  if(r.plan.crossings?.length&&!p.records.some(m=>m.userData.kind==="STRUCTURE"))throw Error("Crossing geometry missing. Install the full Map Maker 9.4 package.");
  await chevrons(p,r,s);
  p.forest = await forest(p, r, s);
  p.blendedGround = blendTerrain(T,p.records,s.metres,false,p.forest.layer.children);
  if (p.blendedGround) {
    for(const m of p.records) if(m.userData.terrainBlend){
      delete m.userData.finish;
      if(m.material.normalMap && m.material.roughnessMap) m.userData.finish="TerrainBlend95";
    }
    p.surfaceUsage={};
    for(const m of p.records) if(m.userData.finish){
      const key=m.userData.finish;
      p.surfaceUsage[key]=(p.surfaceUsage[key]||0)+1;
    }
  }
  if (s.detail && p.blendedGround) {
    const route=r.plan.samples.map(q=>({position:[q.pos[0],q.h,-q.pos[1]],width:q.width}));
    try { p.landscape=await dressLandscape(T,p.visual,route,new T.GLTFLoader(),true); }
    catch(err){console.warn('Landscape detail unavailable',err);}
  }
  // Generate the tangent basis from the normal map's UV set.
  p.visual.traverse((m) => {
    if (!m.isMesh || !m.material.normalMap) return;
    const g = m.geometry,
      uv = g.attributes.uv;
    if (!uv || !g.index || g.attributes.tangent) return;
    if (m.material.normalMap.channel === 1 && g.attributes.uv1)
      g.setAttribute("uv", g.attributes.uv1);
    g.computeTangents();
    g.setAttribute("uv", uv);
    const tang = g.attributes.tangent,
      v = new T.Vector3(),
      normal = new T.Vector3();
    for (let i = 0; i < tang.count; i++) {
      v.fromBufferAttribute(tang, i);
      if (!(v.lengthSq() > 0.001)) {
        normal.fromBufferAttribute(g.attributes.normal, i);
        v.set(+(Math.abs(normal.x) < 0.9), +(Math.abs(normal.x) >= 0.9), 0)
          .cross(normal)
          .normalize();
        if (!v.lengthSq()) v.set(1, 0, 0);
        tang.setXYZW(i, v.x, v.y, v.z, 1);
      }
    }
  });
  r.aerial = [];

  $("wire").onclick = () => {
    p.wire = !p.wire;
    p.visual.traverse((m) => {
      if (m.isMesh) m.material.wireframe = p.wire;
    });
  };
  $("veg").onclick = () => {
    p.off = !p.off;
    p.visual.traverse((m) => {
      if (["TREE", "BUSH", "GRASS", "FLOWER", "ROCK"].includes(m.userData.kind))
        m.visible = !p.off;
    });
  };
}
function metadata(r, p, s) {
  const h = r.plan,
    points = h.samples.map((q) => ({
      s: q.s,
      position: [q.pos[0], q.h, -q.pos[1]],
      forward: [q.tan[0], 0, -q.tan[1]],
      width: q.width,
      bank: q.bank,
      structure: q.structure,
      elevationSource: q.elevationSource,
      crossfallSource: q.crossfallSource,
    }));
  const start = points[h.timed?.start || 0],
    finish = h.closed ? start : points[h.timed?.finish ?? points.length - 1];
  let checkpoints = [],
    next = start.s + s.interval;
  for (const q of points)
    if (q.s >= next && q.s < (h.closed ? h.length : finish.s)) {
      checkpoints.push(q);
      next += s.interval;
    }
  const anchors = r.model.root.children
    .filter((n) => n.name.startsWith("AC_"))
    .map((n) => ({ name: n.name, matrix: Array.from(n.transform) }));
  const chunks = [];
  p.visual.traverse((m) => {
    if (!m.isMesh || m.userData.landscape) return;
    if (m.isInstancedMesh) m.computeBoundingBox();
    else m.geometry.computeBoundingBox();
    let box = m.isInstancedMesh ? m.boundingBox : m.geometry.boundingBox;
    chunks.push({
      id: m.name,
      kind: m.userData.kind,
      min: box.min.toArray(),
      max: box.max.toArray(),
      material: m.material.name,
    });
  });
  return {
    version: 1,landscape:!!s.detail,mapId:crypto.randomUUID(),builder:"9.5",
    name: p.info.options.name,
    origin: r.proj.origin,
    crs: "WGS84 lon/lat, local Web Mercator offsets scaled by cos(origin latitude)",
    units: "m",
    axes: "east up south",
    direction: "increasing s",
    type: h.closed ? "circuit" : "point-to-point",
    length: h.length,
    timedLength: r.stats.timedLength,
    climb: r.stats.climb,
    descent: r.stats.climb + points[0].position[1] - points.at(-1).position[1],
    surface: p.info.options.roadSurface,
    asphalt: ["City Street 2K", "Procedural 512", "Custom", "Track asphalt", "Worn asphalt"][s.paving],
    start,
    finish,
    anchors,
    generatedCheckpoints: checkpoints,
    centerline: points,corners:h.corners,
    accuracy: h.accuracy,
    chunks,
    imagery: p.info.imagery,
    elevation: p.info.dem,
    credits: new TextDecoder().decode(r.files[r.slug + "/README.txt"]),
    assets: Object.fromEntries(
      [...p.forest.pool].map(([k, a]) => [k, a.userData]),
    ),
  };
}
function portable(p, meta, s) {
  const scene = new T.Scene();
  scene.name = meta.name;
  scene.userData = { track: meta };
  for (const m of p.visual.children)
    if (m !== p.forest.layer && !m.userData.runtimeLandscape) {
      const copy=m.clone();
      if(copy.geometry?.attributes.roadSection){
        copy.geometry=copy.geometry.clone();
        copy.geometry.deleteAttribute('roadSection');
      }
      scene.add(copy);
    }
  if (!(s.shared && s.format === 2))
    for (const m of p.forest.layer.children) {
      if (s.mode) {
        scene.add(m.clone());
        continue;
      }
      for (let i = 0; i < m.count; i++) {
        const mesh = new T.Mesh(m.geometry, m.material);
        m.getMatrixAt(i, mesh.matrix);
        mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
        mesh.name = m.name + "_" + i;
        mesh.userData = m.userData;
        scene.add(mesh);
      }
    }
  for (const a of meta.anchors) {
    const marker = new T.Object3D();
    marker.name = a.name;
    marker.matrix
      .fromArray(a.matrix)
      .decompose(marker.position, marker.quaternion, marker.scale);
    marker.userData = {
      kind: /PIT|START/.test(a.name) ? "SPAWN" : "CHECKPOINT",
    };
    scene.add(marker);
  }
  return scene;
}
function collision(p, s) {
  const scene = new T.Scene(),
    mat = new T.MeshBasicMaterial();
  function add(name, geo) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", geo.attributes.position);
    g.setIndex(geo.index);
    const m = new T.Mesh(g, mat);
    m.name = "COLLISION_" + name;
    m.userData.kind = "COLLISION";
    scene.add(m);
  }
  // Keep adjoining road strips on one quantization grid in the collision file.
  const roadPositions = [],
    roadIndices = [],
    vertices = new Map();
  for (const m of p.records) {
    if (!m.userData.collision) continue;
    if (!/^1ROAD_\d+$/.test(m.name)) {
      add(m.name, m.geometry);
      continue;
    }
    const { position } = m.geometry.attributes;
    const ids = [];
    for (let j = 0; j < position.count; j++) {
      const xyz = [position.getX(j), position.getY(j), position.getZ(j)],
        key = xyz.join(",");
      if (!vertices.has(key)) {
        vertices.set(key, roadPositions.length / 3);
        roadPositions.push(...xyz);
      }
      ids.push(vertices.get(key));
    }
    for (const j of m.geometry.index.array) roadIndices.push(ids[j]);
  }
  if (roadIndices.length) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(roadPositions, 3));
    g.setIndex(roadIndices);
    add("1ROAD_CONTINUOUS", g);
  }
  for (let e of p.hidden)
    if (/^1WALL_TREE/.test(e.name) ? false : s.walls) {
      let g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(e.positions, 3));
      g.setIndex(new T.BufferAttribute(e.indices, 1));
      add(e.name, g);
    }
  for (const v of p.forest.placements) {
    const a = p.forest.pool.get(v.id);
    if (a.userData.kind !== "TREE" || v.edge > s.near) continue;
    let h = Math.min(3, a.userData.height * v.scale * 0.45),
      radius = Math.min(0.35, h * 0.085);
    const g = new T.CylinderGeometry(radius * 0.8, radius, h, 6).translate(
      v.position[0],
      v.position[1] + h / 2,
      v.position[2],
    );
    add("TRUNK_" + scene.children.length, g);
  }
  return scene;
}
const encode = (obj) => new TextEncoder().encode(JSON.stringify(obj));
async function glb(root, s) {
  check();
  const bytes = await new T.GLTFExporter().parseAsync(root, {
    binary: true,
    maxTextureSize: s.limit,
    trs: true,
  });
  check();
  const raw = bytes.byteLength;
  const result = await new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./compress.js", import.meta.url));
    const signal = controller?.signal;
    const cleanup = () => {
      worker.terminate();
      signal?.removeEventListener("abort", abort);
    };
    const abort = () => {
      cleanup();
      reject(new Error("Generation cancelled"));
    };
    signal?.addEventListener("abort", abort, { once: true });
    worker.onerror = (e) => {
      cleanup();
      reject(Error(e.message || "Draco worker failed"));
    };
    worker.onmessage = ({ data }) => {
      cleanup();
      if (data.error) reject(Error("Draco: " + data.error));
      else resolve(data);
    };
    worker.postMessage(bytes, [bytes]);
  });
  check();
  if (!s.sizes)
    s.sizes = {
      beforeDracoBytes: raw,
      afterDracoBytes: result.out.length,
      imageBytes: result.images,
      dracoPrimitives: result.compressed,
    };
  return result.out;
}
function link(id, name, bytes) {
  const el = $(id);
  if (el.href.startsWith("blob:")) URL.revokeObjectURL(el.href);
  el.href = URL.createObjectURL(
    new Blob([bytes], {
      type: name.endsWith("zip") ? "application/zip" : "model/gltf-binary",
    }),
  );
  el.download = name;
  el.hidden = false;
  el.textContent =
    "Save " + name + " · " + (bytes.length / 1e6).toFixed(1) + " MB";
}
export async function save(p, r, s, zip, progress) {
  $("drive9").hidden=true;
  $("parts9").hidden=s.format===1;
  $("save9").hidden=true;
  s.sizes = null;
  $("compat").hidden = s.format === 1;
  await progress(
    s.format === 1
      ? "Packaging track"
      : "Embedding textures and compressing geometry with Draco",
    0.97,
  );
  let bytes,
    name = r.slug + ".zip";
  const stat = {builder:"9.5",structureMeshes:p.records.filter(m=>m.userData.kind==="STRUCTURE").length,
    ...r.stats,
    surfaceMeshes: p.surfaceUsage,
    blendedTerrainMeshes: p.blendedGround,
    accuracy: r.plan.accuracy,
    imagery: p.info.imagery,
    dem: p.info.dem,
    previewCalls: p.renderer.info.render.calls,
  };
  $("calls").textContent = stat.previewCalls + " draws";
  if (s.format === 1) bytes = zip(r.files);
  else {
    const meta = metadata(r, p, s),
      scene = portable(p, meta, s),
      track = await glb(scene, s);

    $("split9").onclick=async function split(){
      const btn=$("split9");btn.disabled=true;
      try{
        const files={},groups=new Map(),manifest={units:"m",cellSize:500,origin:meta.origin,axes:meta.axes,files:[]};
        const source=s.shared&&s.format===2?portable(p,meta,{...s,shared:false}):scene;
        source.updateMatrixWorld(true);
        for(const child of source.children){
          if(!child.isMesh&&!child.children.length)continue;
          const box=new T.Box3().setFromObject(child);
          if(box.isEmpty())continue;
          const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
          const key=Math.max(size.x,size.z)>500?'world':Math.floor(center.x/500)+'_'+Math.floor(center.z/500);
          if(!groups.has(key))groups.set(key,new T.Scene());
          const clone=child.clone();clone.traverse(o=>o.visible=true);
          groups.get(key).add(clone);
        }
        for(const [key,group] of groups){
          if(btn.onclick!==split)return;
          btn.textContent='Compressing '+(manifest.files.length+1)+' / '+groups.size;
          const box=new T.Box3().setFromObject(group),file=key+'.glb';
          files[file]=await glb(group,{...s});
          manifest.files.push({file,min:box.min.toArray(),max:box.max.toArray()});
        }
        files['manifest.json']=encode(manifest);files['track.json']=encode(meta);
        if(btn.onclick===split)link('save9',r.slug+'-cells.zip',zip(files));
      }catch(e){alert(e.message)}
      finally{btn.disabled=false;btn.textContent='Build scenery ZIP'}
    };
    if (!s.compact) stat.verifiedMaterials = verifyFinishes(track, p);
    const btn = $("compat"),
      note = $("compatNote");
    btn.disabled = false;
    note.textContent =
      "For older importers. Rebuilds the visual map without Draco or GPU instancing.";
    btn.onclick = async function exportCompatible() {
      btn.disabled = true;
      note.textContent = "Preparing compatibility file…";
      try {
        const copy = portable(p, meta, { ...s, mode: 0, shared: false });
        copy.traverse((m) => {
          m.visible = true;
        });
        const buffer = await new T.GLTFExporter().parseAsync(copy, {
          binary: true,
          maxTextureSize: s.limit,
          trs: true,
        });
        if (btn.onclick !== exportCompatible) return;
        const a = document.createElement("a");
        a.download = r.slug + "-compat.glb";
        a.href = URL.createObjectURL(
          new Blob([buffer], { type: "model/gltf-binary" }),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        note.textContent =
          "Compatibility GLB · " + (buffer.byteLength / 1e6).toFixed(1) + " MB";
      } catch (e) {
        note.textContent = e.message;
      } finally {
        btn.disabled = false;
      }
    };
    const files = { "track.glb": track };
    const physicsScene=collision(p,s);
    physicsScene.userData.mapId=meta.mapId;
    const physicsFile=await glb(physicsScene,s);
    if (s.collision||s.format===2) files["collision.glb"]=physicsFile;
    if (s.format === 2) {
      files["track.json"] = encode(meta);
      files["vegetation.json"] = encode({
        inferred: true,
        embedded: !s.shared,
        instances: p.forest.placements,
      });
      files["asset-manifest.json"] = encode({
        version: 1,
        library:
          s.shared && p.forest.pool.size ? "vegetation-library.glb" : null,
        assets: meta.assets,
      });
      if (s.shared && p.forest.pool.size) {
        const lib = new T.Scene();
        for (const asset of p.forest.pool.values()) {
          const g = new T.Group();
          g.name = asset.name;
          for (const m of asset.children) g.add(m.clone());
          lib.add(g);
        }
        files["vegetation-library.glb"]=await glb(lib,s);
      }
    }
    handoff({...files,"collision.glb":physicsFile});
    if (s.format === 3) Object.assign(files, r.files);
    if (s.format === 0 && !s.collision) {
      bytes = track;
      name = r.slug + ".glb";
    } else bytes = zip(files);
    const geometries = new Set(),
      materials = new Set(),
      images = new Set();
    let total = 0,
      unique = 0,
      tex = 0;
    p.visual.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry,
        n = (g.index?.count ?? g.attributes.position.count) / 3;
      total += n * (m.count || 1);
      if (!geometries.has(g)) unique += n;
      geometries.add(g);
      materials.add(m.material);
      for (const t of Object.values(m.material))
        if (t?.isTexture && t.image && !images.has(t.image)) {
          images.add(t.image);
          tex += (t.image.width * t.image.height * 4 * 4) / 3;
        }
    });
    Object.assign(stat, {
      ...s.sizes,
      quality: s.compact ? "Compact" : "High",
      asphalt: meta.asphalt,
      detections: r.originalCount,
      treeSource:
        s.source === 2
          ? s.custom.name
          : s.source === 1
            ? "Original cards"
            : "Procedural",
      treeDetail: p.forest.counts,
      sidewaysLandscape: p.landscape,
      legacyCards: p.forest.cards,
      instances: p.forest.placements.reduce((a, v) => {
        let k = meta.assets[v.id].kind;
        a[k] = (a[k] || 0) + 1;
        return a;
      }, {}),
      uniqueGeometries: geometries.size,
      uniqueTriangles: unique,
      placedTriangles: total,
      materials: materials.size,
      textures: images.size,
      estimatedTextureMiB: Math.round(tex / 1048576),
      glbBytes: track.length,
      warning: p.info.imagery.length
        ? "Imagery may contain cloud or shadows."
        : "No aerial imagery. No aerial vegetation inferred.",
    });
  }
  check();
  const count = stat.instances?.TREE || 0;
  $("sourceSummary").textContent =
    s.format === 1
      ? "KN5 uses original AC cards. Choose Standalone GLB for custom or procedural trees."
      : stat.treeSource +
        " · " +
        count.toLocaleString() +
        " 3D trees · " +
        stat.legacyCards.toLocaleString() +
        " original cards" +
        (s.source !== 1 && !count
          ? " — Check aerial imagery, mapped trees and available sites."
          : "") +
        (s.format === 2 && s.shared ? " · Shared library included" : "");
  if (stat.accuracy) {
    const g = stat.accuracy;
    $("sourceSummary").textContent +=
      " · USGS " +
      g.usgsSamples +
      "/" +
      g.samples +
      " samples · " +
      g.blended +
      " blended · " +
      g.structureSamples +
      " on structures · " +
      g.estimatedCrossfall +
      " crossfall estimates · " +
      (g.imagery?.lowerZoomChunks || 0) +
      " chunks using lower zoom · OSM details " +
      g.osmDetails;
  }
  if (stat.blendedTerrainMeshes)
    $("sourceSummary").textContent += " · " + stat.blendedTerrainMeshes + " terrain meshes blended";
  if (stat.verifiedMaterials?.length)
    $("sourceSummary").textContent +=
      " · " +
      stat.verifiedMaterials.length +
      " embedded PBR finishes verified" +
      " · " + stat.asphalt;
  if (s.format !== 1 && r.plan.crossings?.length)
    $("sourceSummary").textContent +=
      " · " +
      r.plan.crossings.length +
      " mapped spans · estimated dimensions" +
      (r.plan.accuracy?.raceDressingSkipped ? " · race dressing skipped" : "");
  measured(stat.beforeDracoBytes, stat.afterDracoBytes, stat.imageBytes);
  link("download", name, bytes);
  $("report").textContent = JSON.stringify(
    {
      ...stat,
      bytes: bytes.length,
      elapsedMs: Math.round(performance.now() - s.start),
    },
    null,
    2,
  );
  $("result").querySelector(".hint").hidden = s.format === 0 || s.format === 2;
}
$("inspect").onclick = async () => {
  const out = $("portrait");
  if (settings().source === 1) {
    out.textContent = "Original AC tree cards selected.";
    return;
  }
  out.textContent = "Generating…";
  try {
    const s = settings(),
      tree =
        s.source === 2
          ? await customTree(s)
          : await makeTree(Math.max(0, s.preset - 1), 0, 0, s);
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(400, 400, false);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 1, 0.05, 1000);
    scene.background = new T.Color(0x323e46);
    const sun = new T.DirectionalLight(0xffffff, 2);
    sun.position.set(1, 2, 3);
    scene.add(tree, sun, new T.HemisphereLight(0xffffff, 0xbabdba, 2));
    const bounds = new T.Box3().setFromObject(tree),
      c = bounds.getCenter(new T.Vector3());
    camera.position.copy(c);
    camera.position.z +=
      Math.max(tree.userData.height, tree.userData.width) * 1.95;
    camera.lookAt(c);
    renderer.render(scene, camera);
    out.replaceChildren(
      renderer.domElement,
      document.createTextNode(
        (tree.userData.file || "Preset " + tree.userData.preset) +
          " · " +
          tree.userData.height.toFixed(1) +
          " m native · " +
          tree.userData.triangles +
          " triangles",
      ),
    );
    release(scene);
    renderer.dispose();
  } catch (e) {
    out.textContent = e.message;
  }
};

// Inspect serialized primitives, including the Draco output, before enabling download.
function verifyFinishes(bytes, p) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const json = JSON.parse(
    new TextDecoder().decode(bytes.subarray(20, 20 + view.getUint32(12, true))),
  );
  if (p.blendedGround) {
    const terrain = json.meshes.flatMap(m => m.primitives)
      .filter(x => json.materials[x.material]?.name === "TerrainBlend95");
    if (!terrain.length || terrain.some(x => x.attributes.COLOR_0 == null || x.attributes.TEXCOORD_0 == null))
      throw Error("Missing terrain colors or UVs after compression. Export stopped.");
  }
  const used = new Set(
    json.meshes.flatMap((m) => m.primitives.map((x) => x.material)),
  );
  const materials = new Map(
    [...used].map((i) => [json.materials[i]?.name, json.materials[i]]),
  );
  const expected = new Set(
    p.records
      .filter((m) => m.userData.finish && m.geometry.index?.count && m.visible)
      .map((m) => m.material.name),
  );
  const verified = [];
  for (const name of expected) {
    const mat = materials.get(name),
      pbr = mat?.pbrMetallicRoughness;
    for (const entry of [
      pbr?.baseColorTexture,
      mat?.normalTexture,
      pbr?.metallicRoughnessTexture,
    ]) {
      if (entry && (entry.texCoord ?? 0) !== (pbr?.baseColorTexture?.texCoord ?? 0))
        throw Error("Mismatched PBR texture coordinates for " + name + ". Export stopped.");
      const image = json.images?.[json.textures?.[entry?.index]?.source];
      if (!json.bufferViews?.[image?.bufferView]?.byteLength)
        throw Error(
          "Missing embedded PBR texture for " + name + ". Export stopped.",
        );
    }
    verified.push(name);
  }
  return verified;
}
