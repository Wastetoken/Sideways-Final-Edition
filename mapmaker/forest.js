import { stones, finishMaterial } from "./materials.js?v=81";
import * as T from "./vendor/engine.js";
import { simplex2d } from "./noise.js";
const path = (i) => "assets/tree" + (i ? " (" + i + ")" : "") + ".json";
export async function recipe(i) {
  return (await fetch(path(i))).json();
}
export async function preflight(s) {
  if (s.source === 2 && !s.custom)
    throw Error("Choose a local tree GLB or select procedural trees.");
  if (s.source === 2) s.loadedTree = await customTree(s);
  let files = [];
  if (!s.source) {
    files.push(
      ...Array.from({ length: 18 }, (_, i) => path(i)),
      ...["ash", "aspen", "oak", "pine"].map((k) => "assets/" + k + ".png"),
    );
    for (let b of [1, 2, 3])
      for (let type of ["Color", "Roughness", "NormalGL"])
        files.push("assets/Bark00" + b + "_1K-JPG_" + type + ".jpg");
  }
  if (s.grass) files.push("assets/grass.glb");
  if (s.rocks)
    files.push(
      ...(s.compact
        ? [1, 2, 3].map((i) => "assets/rock" + i + ".glb")
        : stones.map((name) => "assets/pbr/" + name + ".glb")),
    );
  if (s.flowers)
    files.push(
      ...["blue", "white", "yellow"].map((i) => "assets/flower_" + i + ".glb"),
    );
  if (s.detail)
    files.push(
      ...["grass.jpg", "dirt_color.jpg", "dirt_normal.jpg"].map(
        (i) => "assets/" + i,
      ),
    );
  while (files.length) {
    s.check();
    await Promise.all(
      files.splice(0, 5).map(async (f) => {
        if (!(await fetch(f, { method: "HEAD" })).ok)
          throw Error(
            "Missing " + f + " — disable this layer or use original cards",
          );
      }),
    );
  }
}
async function texture(cache, url, color, transform = {}, tile = 1) {
  const id = url + JSON.stringify([transform.repeat, transform.offset, tile]);
  if (cache.has(id)) return cache.get(id);
  if (!cache.has(url))
    cache.set(url, await new T.ImageLoader().loadAsync("assets/" + url));
  let t = new T.Texture(cache.get(url));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.repeat.fromArray(transform.repeat || [1, 1]).multiplyScalar(tile);
  t.offset.fromArray(transform.offset || [0, 0]);
  t.rotation = transform.rotation || 0;
  cache.set(id, t);
  return t;
}
export async function makeTree(i, variant, lod, s, cache = new Map()) {
  const j = await recipe(i),
    b = j.bark,
    l = j.leaves;
  if (variant) j.seed = (j.seed + s.seed * 997 + variant * 1777) % 2147483647;
  if (lod) {
    for (let k in j.branch.segments)
      j.branch.segments[k] = Math.max(
        3,
        Math.round(j.branch.segments[k] * 0.55),
      );
    l.count = Math.max(2, Math.ceil(l.count * 0.45));
    l.size *= 1.2;
  }
  // Keep the species recipe, branch directions and texture set at distance.
  if (lod === 2) {
    for (const k in j.branch.sections) {
      j.branch.segments[k] = 3;
      j.branch.sections[k] = k === "0" ? 6 : 3;
      j.branch.children[k] = Math.min(j.branch.children[k], k === "0" ? 12 : 3);
    }
    l.count = Math.min(5, l.count);
    l.size *= 1.65;
  }
  // Keep the recipe's major branches, reduce radial and twig subdivisions.
  // Mesh simplification never changes the site list.
  if(lod<2){
    for(const k of Object.keys(j.branch.sections)){
      j.branch.sections[k]=Math.min(j.branch.sections[k],k==="0"?(lod?8:10):(lod?4:7));
      j.branch.segments[k]=Math.min(j.branch.segments[k],k==="0"?6:(lod?3:5));
    }
    for(const k of Object.keys(j.branch.children)){
      j.branch.children[k]=Math.min(j.branch.children[k],k==="0"?(lod?32:68):(lod?4:6));
    }
    if(lod===1)l.size*=1.12;
  }
  const tree = new T.Tree();
  tree.loadFromJson(j);
  const stem = tree.branchesMesh,
    leaf = tree.leavesMesh;
  const key = "materials" + i;
  if (!cache.has(key)) {
    const bark = (type) =>
      texture(
        cache,
        b.type + "_1K-JPG_" + type + ".jpg",
        type === "Color",
        b.maps.color,
        s.bark,
      );
    cache.set(key, [
      new T.MeshStandardMaterial({
        name: b.type + "_" + i,
        map: await bark("Color"),
        normalMap: await bark("NormalGL"),
        roughnessMap: await bark("Roughness"),
        color: b.tint,
        roughness: 1,
      }),
      new T.MeshStandardMaterial({
        name: l.type + "_" + i,
        map: await texture(cache, l.type + ".png", true, l.map),
        alphaTest: Math.max(0.3, l.alphaTest || 0.4),
        side: T.DoubleSide,
        color: l.tint,
        roughness: 0.9,
      }),
    ]);
  }
  [stem.material, leaf.material] = cache.get(key);
  for (let m of [stem, leaf]) {
    m.geometry.deleteAttribute("windFactor");
    m.geometry.normalizeNormals();
  }
  let box = new T.Box3().setFromObject(tree),
    size = box.getSize(new T.Vector3());
  tree.userData = {
    preset: i + 1,
    seed: j.seed,
    type: j.type,
    bark: b.type,
    leaf: l.type,
    height: size.y,
    width: Math.max(size.x, size.z),
    lod,
    kind: size.y < 5 ? "BUSH" : "TREE",
    triangles: (stem.geometry.index.count + leaf.geometry.index.count) / 3,
  };
  return tree;
}
export async function customTree(s) {
  if (!s.custom) throw Error("Choose a local GLB first.");
  const draco = new T.DRACOLoader().setDecoderPath("./draco/");
  try {
    return await model("custom", s, new T.GLTFLoader().setDRACOLoader(draco));
  } finally {
    draco.dispose();
  }
}
async function model(id, s, loader) {
  const rock =
    !s.compact && /^rock[123]$/.test(id)
      ? stones[Number(id.slice(-1)) - 1]
      : null;
  const bytes =
    id === "custom"
      ? await s.custom.arrayBuffer()
      : await (
          await fetch("assets/" + (rock ? "pbr/" + rock : id) + ".glb")
        ).arrayBuffer();
  const scene = (await loader.parseAsync(bytes, "")).scene;
  const rockMat = rock ? await finishMaterial(s, rock) : null;
  scene.updateMatrixWorld();
  const group = new T.Group();
  scene.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isSkinnedMesh || Array.isArray(m.material))
      throw Error("Use static GLB meshes with one material per primitive");
    const mat = rockMat || m.material;
    if (mat.transparent) {
      mat.transparent = false;
      mat.alphaTest = 0.4;
      mat.depthWrite = true;
      mat.side = T.DoubleSide;
    }
    for (let v of Object.values(mat))
      if (!rockMat && v?.isTexture) v.userData.mimeType = "image/png";
    group.add(new T.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld), mat));
  });
  let box = new T.Box3().setFromObject(group),
    center = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  if (!(size.y > 0)) throw Error("Invalid model " + id);
  for (let m of group.children)
    m.geometry.translate(-center.x, -box.min.y, -center.z);
  group.userData = {
    height: size.y,
    width: Math.max(size.x, size.z),
    kind:
      id === "custom"
        ? "TREE"
        : id === "grass"
          ? "GRASS"
          : id.startsWith("rock")
            ? "ROCK"
            : "FLOWER",
  };
  if (id === "custom") {
    group.userData.file = s.custom.name;
    group.userData.triangles = group.children.reduce(
      (n, m) =>
        n +
        (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3,
      0,
    );
  }
  return group;
}
export async function forest(p, r, s) {
  const surface = r.sites.length ? meshHeight(p.records) : null;
  const allowed = placementFilter(p.records, r.aerial || []);
  const pool = new Map(),
    cache = new Map(),
    batches = new Map(),
    placements = [],
    cards = [];
  const draco = new T.DRACOLoader().setDecoderPath("./draco/"),
    loader = new T.GLTFLoader().setDRACOLoader(draco);
  let state = s.seed >>> 0;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  function place(id, asset, x, y, h, height, edge) {
    const scale = height / asset.userData.height,
      yaw = random() * Math.PI * 2;
    const matrix = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, h, -y);
    const chunk = Math.floor(x / 120) + "_" + Math.floor(-y / 120),
      key = id + "@" + chunk;
    if (!batches.has(key))
      batches.set(key, { asset, id, chunk, transforms: [] });
    batches.get(key).transforms.push(matrix);
    placements.push({ id, chunk, position: [x, h, -y], scale, yaw, edge });
  }
  async function get(id, create) {
    if (!pool.has(id)) {
      s.check();
      const asset = await create();
      asset.name = id;
      pool.set(id, asset);
    }
    return pool.get(id);
  }
  const near = Math.min(s.near, s.far),
    far = s.far;
  const budget = [850, 250, 2000][s.profile];
  const bins = new Map(),
    ordered = [],
    counts = { custom: 0, full: 0, medium: 0, light: 0 };
  let n = 0;
  try {
    // Rank eligible trees by road proximity within each 100 m of route.
    // Interleave bins so no processing tile consumes the detail allocation.
    for (const site of r.sites) {
      if (!(n++ % 128)) {
        await new Promise((resolve) => setTimeout(resolve));
        s.check();
      }
      const { x, y } = site,
        g = r.ground(x, y);
      if (!g || !allowed(x, y, false)) continue;
      const key = Math.floor((g.station ?? x) / 100);
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push({ site, g });
    }
    for (const bin of bins.values()) bin.sort((a, b) => a.g.edge - b.g.edge);
    for (
      let rank = 0;
      rank < Math.max(0, ...Array.from(bins.values(), (a) => a.length));
      rank++
    )
      for (const bin of bins.values()) if (bin[rank]) ordered.push(bin[rank]);
    let detailed = 0;
    for (const { site, g } of ordered) {
      if (!(n++ % 128)) {
        await new Promise((resolve) => setTimeout(resolve));
        s.check();
      }
      const { x, y } = site,
        edge = g.edge;
      g.height = surface(x, -y, g.height);
      const high = edge <= far && detailed < budget;
      if (s.source === 1 || (s.fallback && !high)) cards.push(site);
      else {
        const index = s.preset
          ? s.preset - 1
          : [0, 3, 6, 9, 11, 14, 16][Math.floor(random() * 7)];
        const pick = Math.floor(random() * (s.profile === 1 ? 1 : s.variants)),
          lod = !high || edge > [30,18,42][s.profile] ? 2 :
            +(edge > Math.min(near,[9,0,14][s.profile]) || s.profile === 1);
        const v=lod===0?pick:0;
        const id =
          s.source === 2 ? "custom" : "tree-" + index + "-" + v + "-" + lod;
        const asset = await get(id, () =>
          s.source === 2
            ? (s.loadedTree ?? model(id, s, loader))
            : makeTree(index, v, lod, s, cache),
        );
        const h = Math.min(
          13 * site.scale * s.scale,
          s.source === 2 ? Infinity : asset.userData.height * s.scale,
          ((edge - 1) * 1.7 * asset.userData.height) / asset.userData.width,
        );
        if (h > 0.45) {
          place(id, asset, x, y, g.height - 0.06, h, edge);
          if (high) detailed++;
          counts[
            s.source === 2 ? "custom" : ["full", "medium", "light"][lod]
          ]++;
        }
      }
    }
  } finally {
    draco.dispose();
  }
  for (const m of p.records)
    if (
      m.userData.kind === "TREE" &&
      (m.name.startsWith("TREES") ||
        (s.source !== 1 && m.name.startsWith("ISLANDTREES")))
    )
      p.visual.remove(m);
  for (let e of cards.length ? r.legacy(cards) : []) {
    const geo = new T.BufferGeometry();
    for (let [k, v, w] of [
      ["position", e.positions, 3],
      ["normal", e.normals, 3],
      ["uv", e.uvs, 2],
    ])
      geo.setAttribute(k, new T.BufferAttribute(v, w));
    geo.setIndex(new T.BufferAttribute(e.indices, 1));
    let m = new T.Mesh(geo, p.materials.get("trees"));
    m.name = e.name;
    m.userData = { kind: "TREE", lod: "cards", wind: true, alphaMask: true };
    p.visual.add(m);
  }
  const layer = new T.Group();
  layer.name = "Vegetation";
  p.visual.add(layer);
  for (const { asset, id, chunk, transforms } of batches.values()) {
    asset.children.forEach((part, i) => {
      const m = new T.InstancedMesh(
        part.geometry,
        part.material,
        transforms.length,
      );
      transforms.forEach((matrix, k) => m.setMatrixAt(k, matrix));
      m.name = id + "_" + chunk + "_" + i;
      m.userData = {
        kind: asset.userData.kind,
        asset: id,
        chunk,
        lod: asset.userData.lod,
        shadow: s.shadow && s.profile !== 1,
        wind: !id.startsWith("rock"),
        alphaMask: part.material.alphaTest > 0,
      };
      layer.add(m);
    });
  }
  return { pool, placements, layer, counts, cards: cards.length };
}

// Sparse 1 m occupancy grid. Reserve projected infrastructure footprints and
// their immediate edges, including thin vertical faces such as race fencing.
function placementFilter(records, aerial) {
  const grid = new Set(),
    key = (x, y) => x * 1000000 + y;
  for (const m of records) {
    if (
      !/^(BUILDING|SIDE_ROAD|KERB|GUARDRAIL|BARRIER|FURNITURE|RACE_INFRASTRUCTURE|SIGN|STREETLIGHT|POWER_POLE|GUIDEPOSTS)$/.test(
        m.userData.kind,
      )
    )
      continue;
    const g = m.geometry,
      a = g.attributes.position,
      index = g.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const x = a.getX(index[i]),
        y = -a.getZ(index[i]),
        u = a.getX(index[i + 1]),
        v = -a.getZ(index[i + 1]),
        w = a.getX(index[i + 2]),
        z = -a.getZ(index[i + 2]);
      const left = Math.floor(Math.min(x, u, w) - 0.45),
        right = Math.floor(Math.max(x, u, w) + 0.45),
        bottom = Math.floor(Math.min(y, v, z) - 0.45),
        top = Math.floor(Math.max(y, v, z) + 0.45);
      if ((right - left) * (top - bottom) > 5000) continue;
      for (let xx = left; xx <= right; xx++)
        for (let yy = bottom; yy <= top; yy++) grid.add(key(xx, yy));
    }
  }
  const tiles = new Map(),
    size = aerial.length ? aerial[0].chunk.maxX - aerial[0].chunk.minX : 1;
  for (const t of aerial)
    tiles.set(
      key(Math.round(t.chunk.minX / size), Math.round(t.chunk.minY / size)),
      t,
    );
  return (x, y, small) => {
    if (grid.has(key(Math.floor(x), Math.floor(y)))) return false;
    const t = tiles.get(key(Math.floor(x / size), Math.floor(y / size)));
    if (!t) return !aerial.length;
    let k =
      4 *
      (Math.min(t.size - 1, Math.floor(((t.chunk.maxY - y) / size) * t.size)) *
        t.size +
        Math.floor(((x - t.chunk.minX) / size) * t.size));
    let red = t.rgba[k],
      green = t.rgba[k + 1],
      blue = t.rgba[k + 2];
    if (blue > red * 1.15 && blue >= green * 0.98) return false;
    return !small || 2 * green > red + blue + 4;
  };
}

// Sample the actual exported terrain triangles. Mercator north maps to -Z.
function meshHeight(records) {
  const cells = new Map(),
    cell = (x, z) => x * 1000000 + z;
  for (const { geometry: g, userData: d } of records) {
    if (d.kind !== "TERRAIN") continue;
    const a = g.attributes.position,
      index = g.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const p = index[i],
        q = index[i + 1],
        r = index[i + 2];
      const x = a.getX(p),
        z = a.getZ(p),
        u = a.getX(q),
        v = a.getZ(q),
        w = a.getX(r),
        t = a.getZ(r);
      const first = Math.floor(Math.min(x, u, w) / 12),
        last = Math.floor(Math.max(x, u, w) / 12);
      const low = Math.floor(Math.min(z, v, t) / 12),
        high = Math.floor(Math.max(z, v, t) / 12);
      for (let j = first; j <= last; j++)
        for (let k = low; k <= high; k++) {
          const key = cell(j, k);
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(a, p, q, r);
        }
    }
  }
  return (x, z, fallback) => {
    const list = cells.get(cell(Math.floor(x / 12), Math.floor(z / 12)));
    if (!list) return fallback;
    for (let i = 0; i < list.length; i += 4) {
      const a = list[i],
        p = list[i + 1],
        q = list[i + 2],
        r = list[i + 3];
      const dx = x - a.getX(p),
        dz = z - a.getZ(p),
        u = a.getX(q) - a.getX(p),
        v = a.getZ(q) - a.getZ(p),
        w = a.getX(r) - a.getX(p),
        t = a.getZ(r) - a.getZ(p),
        det = u * t - w * v;
      if (Math.abs(det) < 1e-8) continue;
      const b = (dx * t - dz * w) / det,
        c = (dz * u - dx * v) / det;
      if (b >= -1e-6 && c >= -1e-6 && b + c <= 1.000001)
        return (1 - b - c) * a.getY(p) + b * a.getY(q) + c * a.getY(r);
    }
    return fallback;
  };
}
