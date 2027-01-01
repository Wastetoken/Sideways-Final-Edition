import * as T from "./vendor/engine.js";
export const stones = [
  "RockBoulderLarge049",
  "RockBoulderLarge054",
  "RockBeachLarge010",
];
const metal = new Set(["7174", "7184", "MetalCorrodedHeavy001"]);
// Use separate texture objects per UV channel while sharing decoded images.
async function map(s, key, type, channel) {
  const path = "./assets/pbr/" + key + "-" + type + ".jpg";
  const cache = (s.pbr ??= new Map());
  if (!cache.has(path)) cache.set(path, new T.ImageLoader().loadAsync(path));
  const texture = new T.Texture(await cache.get(path));
  texture.name = key + "_" + type;
  texture.channel = channel;
  texture.flipY = false;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 8;
  if (type === "c") texture.colorSpace = T.SRGBColorSpace;
  texture.userData.mimeType = "image/jpeg";
  texture.needsUpdate = true;
  return texture;
}
export async function finishMaterial(s, key, channel = 0, detail = false) {
  const cache = (s.finishes ??= new Map()),
    id = key + "_" + channel + "_" + detail;
  if (cache.has(id)) return cache.get(id);
  const [color, normal, rough, metallic] = await Promise.all([
    detail ? null : map(s, key, "c", channel),
    map(s, key, "n", channel),
    map(s, key, "r", channel),
    metal.has(key) ? map(s, key, "m", channel) : null,
  ]);
  const mat = new T.MeshStandardMaterial({
    name: "Surface_" + key,
    map: color,
    normalMap: normal,
    normalScale: new T.Vector2(0.72, 0.72),
    roughness: 1,
    roughnessMap: rough,
    metalness: metallic ? 1 : 0,
    metalnessMap: metallic || rough,
  });
  cache.set(id, mat);
  s.check();
  return mat;
}
const groundFinishes = new Map([
  ["ground95_grass", "4585"],
  ["ground95_gravel", "gravel_ground_01"],
  ["ground95_dirt", "GroundDirtRocky020"],
  ["ground95_asphalt", "worn_asphalt"],
  ["ground95_concrete", "7656"],
]);

// Use the same phase across chunk edges. Bake the scale into UV0 so
// GLB consumers need no texture-transform extension to reproduce it.
export function tileSurface(g, metres) {
  const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let j = 0; j < pos.count; j++) {
    uv[2*j] = pos.getX(j) / metres;
    uv[2*j+1] = pos.getZ(j) / metres;
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.deleteAttribute("tangent");
}
function choose(name, kind) {
  if (groundFinishes.has(name)) return groundFinishes.get(name);
  if (name === "roof_membrane") return "7656";
  if (name === "roof_gravel") return "GroundDirtRocky020";
  if (name === "race_concrete") return "7656";
  if (/^facade_(render|fibro)/.test(name)) return "7664";
  if (/^facade_clad_stone/.test(name) || name === "barrier_brickwall")
    return "StoneBricksSplitface001";
  if (/^facade_.*(masonry|concrete)/.test(name) || name === "concrete")
    return "7656";
  if (/^roof_(tile|terracotta)/.test(name)) return "7834";
  if (
    name.startsWith("roof_") ||
    name === "barrier_colorbond" ||
    name === "rail"
  )
    return "7184";
  if (name === "garage") return "7184";
  if (name === "steel") return "7174";
  if (name === "barrier_paling") return null;
  if (name === "grass") return "4585";
  if (name === "verge") return "GroundDirtWeedsPatchy004";
  if (kind === "KERB") return "7656";
}
// Bake the supplied wall at its repeat scale into a storey, masking openings
// identically in color, normals and scalar maps. Works in standard glTF viewers.
export async function facade(s, spec) {
  const { wall, layout: L, name, trim, sign } = spec;
  const key =
    {
      brick: "8320",
      render: "7664",
      fibro: "7664",
      panel: "7656",
      corrugated: name === "shed_ocean" ? "MetalCorrodedHeavy001" : "7184",
    }[wall] || (name === "clad_black" ? "7184" : null);
  if (!key) return null;
  const cache = (s.facadeCache ??= new Map());
  if (cache.has(name)) return cache.get(name);
  const source = await finishMaterial(s, key);
  const mat = source.clone();
  mat.name = "Surface_" + key + "_" + name;
  const w = 1024,
    h = Math.round((w * L.storey) / L.period),
    scale = w / L.period;
  const repeat = key === "8320" ? 2.4 : 3;
  const nx = Math.max(1, Math.round(L.period / repeat)),
    ny = Math.max(1, Math.round(L.storey / repeat));
  for (const slot of [
    "map",
    "normalMap",
    "roughnessMap",
    ...(metal.has(key) ? ["metalnessMap"] : []),
  ]) {
    const tex = source[slot].clone(),
      c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++)
        ctx.drawImage(
          tex.image,
          Math.round((i * w) / nx),
          Math.round((j * h) / ny),
          Math.ceil(w / nx),
          Math.ceil(h / ny),
        );
    if(slot==="map"&&spec.colour){
      ctx.globalCompositeOperation="multiply";
      ctx.fillStyle="rgb("+spec.colour.map(v=>Math.round(125+v*.51)).join(",")+")";
      ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation="source-over";
    }
    ctx.scale(scale, h / L.storey);
    function rect(x, y, width, height, rgb, rough = 155, metallic = 0) {
      const color =
        slot === "map"
          ? rgb
          : slot === "normalMap"
            ? [128, 128, 255]
            : Array(3).fill(slot === "roughnessMap" ? rough : metallic);
      ctx.fillStyle = "rgb(" + color.join(",") + ")";
      ctx.fillRect(x, L.storey - y - height, width, height);
    }
    for (const { x0, x1, z0, z1, kind } of L.openings) {
      const width = x1 - x0,
        height = z1 - z0;
      rect(x0 - 0.055, z0 - 0.055, width + 0.11, height + 0.11, trim);
      rect(x0, z0, width, height, [40, 55, 65], 46);
      rect(
        x0 + 0.025,
        z0 + 0.025,
        width - 0.05,
        height - 0.05,
        [81, 100, 111],
        42,
      );
      if (slot === "map") {
        const grad = ctx.createLinearGradient(
          0,
          L.storey - z1,
          0,
          L.storey - z0,
        );
        grad.addColorStop(0, "#2b3942");
        grad.addColorStop(0.5, "#627988");
        grad.addColorStop(1, "#28353d");
        ctx.fillStyle = grad;
        ctx.fillRect(
          x0 + 0.025,
          L.storey - z1 + 0.025,
          width - 0.05,
          height - 0.05,
        );
      }
      if (width > 1.6) rect(x0 + width * 0.5 - 0.02, z0, 0.04, height, trim);
      if (kind === "door")
        rect(x1 - 0.14, z0 + 0.85, 0.04, 0.34, [175, 180, 180], 73, 190);
      if (kind === "shop" || height > 2) rect(x0, z1 - 0.42, width, 0.04, trim);
    }
    if (sign) rect(0, 3.15, L.period, 0.64, sign);
    // Texture.clone shares a Source. Isolate the canvas from every other wall.
    const baked = new T.CanvasTexture(c);
    baked.flipY = false;
    baked.colorSpace = tex.colorSpace;
    baked.wrapS = baked.wrapT = T.RepeatWrapping;
    baked.anisotropy = 8;
    baked.name = mat.name + "_" + slot;
    baked.userData.mimeType = "image/jpeg";
    mat[slot] = baked;
  }
  if (!metal.has(key)) mat.metalnessMap = mat.roughnessMap;
  cache.set(name, mat);
  return mat;
}
export async function dress(p, s) {
  const usage = {};
  if (!s.compact && p.visual.parent) lightMetals(p.visual.parent);
  for (const m of p.records) {
    const kind = m.userData.kind,
      name = m.material.name;
    if (
      /^(terrain_|backdrop_|road_photo_|side_photo_)/.test(name) &&
      m.material.map
    )
      m.material.map.userData.mimeType = "image/jpeg";
    if (s.compact) continue;
    if (kind === "BACKDROP") {
      // Distant tiles can share a source name with close-up terrain.
      // Give their lightweight variants separate identities in the GLB.
      if (groundFinishes.has(name) || name === "grass" || name === "verge") {
        const distant = s.distantMaterials ??= new Map();
        if (!distant.has(m.material)) {
          const mat = m.material.clone();
          mat.name = "backdrop_" + name;
          distant.set(m.material, mat);
        }
        m.material = distant.get(m.material);
        m.userData.surface = m.material.name;
      }
      continue;
    }
    if(m.userData.alley){
      const pos=m.geometry.attributes.position,uv=new Float32Array(pos.count*2);
      for(let j=0;j<pos.count;j++){uv[2*j]=pos.getX(j)/3.5;uv[2*j+1]=pos.getZ(j)/3.5;}
      m.geometry.setAttribute("uv",new T.BufferAttribute(uv,2));
      m.material=await finishMaterial(s,"7656");
      m.userData.finish="7656";m.userData.surface=m.material.name;continue;
    }
    if (name === "CityStreet_2K") {
      m.userData.finish = "CityStreetAsphaltGenericClean001";
      continue;
    }
    if (!m.geometry.attributes.uv) continue;
    const spec = p.facades?.[name];
    if (spec) {
      const wall = await facade(s, spec);
      if (wall) {
        m.material = wall;
        m.userData.finish = wall.name.split("_")[1];
      }
      continue;
    }
    // Preserve georeferenced color and UV0. Studio adds repeating relief on UV1.
    if (/^(terrain_|strip_photo_|returns_photo|sidestrips_photo)/.test(name) && m.material.map) {
      m.material.map.userData.mimeType = "image/jpeg";
      usage.aerialGround = (usage.aerialGround || 0) + 1;
      continue;
    }
    const ground = groundFinishes.has(name) || name === "verge" || name === "grass";
    if (ground && !s.detail) continue;
    const key = choose(name, kind);
    if (!key) continue;
    if (ground) {
      tileSurface(m.geometry, s.metres);
      m.geometry.deleteAttribute("uv1");
      const groundMats = s.groundMaterials ??= new Map();
      if (!groundMats.has(name)) {
        const mat = (await finishMaterial(s, key)).clone();
        mat.name = name;
        mat.normalScale.setScalar(.52);
        groundMats.set(name, mat);
      }
      m.material = groundMats.get(name);
      m.userData.surface = name;
      m.userData.finish = key;
      continue;
    }
    if (
      !ground &&
      ["7174", "7184", "7656", "StoneBricksSplitface001", "7834"].includes(key)
    )
      projectFaces(
        m.geometry,
        key === "7174"
          ? 0.42
          : key === "7184"
            ? 1.15
            : key === "7656"
              ? 1.6
              : 2.4,
      );
    m.material = await finishMaterial(s, key);
    if(name.startsWith("roof_") && p.roofTones?.[name]){
      const tones=s.roofMaterials??=new Map();
      if(!tones.has(name)){
        const mat=m.material.clone(), rgb=p.roofTones[name];
        mat.name+="_"+name;
        mat.color.setRGB(...rgb.map(v=>Math.min(1,.15+v/230)));
        tones.set(name,mat);
      }
      m.material=tones.get(name);
    }
    m.userData.finish = key;
  }
  for (const m of p.records)
    if (m.userData.finish)
      usage[m.userData.finish] = (usage[m.userData.finish] || 0) + 1;
  p.surfaceUsage = usage;
}
// Assign metre-scale coordinates to each physical face. Split UV seams so a post
// cap never borrows the coordinates of a vertical side. Shift by whole repeats
// to keep Draco texture quantization precise even on long routes.
function projectFaces(g, period) {
  const pos = g.attributes.position,
    idx = g.index?.array;
  if (!idx) return;
  const remap = new Map(),
    source = [],
    uv = [],
    indices = [];
  const A = new T.Vector3(),
    B = new T.Vector3(),
    C = new T.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    A.fromBufferAttribute(pos, idx[i]);
    B.fromBufferAttribute(pos, idx[i + 1]);
    C.fromBufferAttribute(pos, idx[i + 2]);
    const n = B.sub(A).cross(C.sub(A));
    const x = Math.abs(n.x),
      y = Math.abs(n.y),
      z = Math.abs(n.z);
    const axis = y >= x && y >= z ? 1 : x >= z ? 0 : 2;
    const u = axis === 0 ? 2 : 0,
      v = axis === 1 ? 2 : 1;
    const du = Math.floor(pos.getComponent(idx[i], u) / period / 8) * 8,
      dv = Math.floor(pos.getComponent(idx[i], v) / period / 8) * 8;
    for (let j = i; j < i + 3; j++) {
      const k = idx[j],
        id = k + ":" + axis + ":" + du + ":" + dv;
      if (!remap.has(id)) {
        remap.set(id, source.length);
        source.push(k);
        uv.push(
          pos.getComponent(k, u) / period - du,
          dv - pos.getComponent(k, v) / period,
        );
      }
      indices.push(remap.get(id));
    }
  }
  for (const [key, attr] of Object.entries(g.attributes)) {
    if (key === "uv" || key === "tangent") continue;
    const a = new attr.array.constructor(source.length * attr.itemSize);
    source.forEach((k, i) => {
      for (let j = 0; j < attr.itemSize; j++)
        a[i * attr.itemSize + j] = attr.array[k * attr.itemSize + j];
    });
    g.setAttribute(
      key,
      new T.BufferAttribute(a, attr.itemSize, attr.normalized),
    );
  }
  g.deleteAttribute("tangent");
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(indices);
}
function lightMetals(scene) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d"),
    grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [k, v] of [
    [0, "#82afdc"],
    [0.45, "#e2edf7"],
    [0.5, "#faf5df"],
    [0.53, "#68715a"],
    [1, "#48433e"],
  ])
    grad.addColorStop(k, v);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const env = new T.CanvasTexture(c);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  scene.environment = env;
  scene.environmentIntensity = 0.65;
}
