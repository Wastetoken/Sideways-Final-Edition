import {cacheGetMany,cachePutMany} from './geo-cache.js';
import { profile as correctProfile } from "./crossings.js?v=94";
// USGS 3DEP bare earth, variable native resolution. One extra pixel per edge.
export function metres(value) {
  const match = String(value ?? "")
    .trim()
    .match(/^([\d.]+)\s*(?:(m|ft|feet|')\s*(?:([\d.]+)")?)?$/i);
  if (!match) return NaN;
  return !match[2] || match[2].toLowerCase() === "m"
    ? +match[1]
    : (+match[1] + Number(match[3] || 0) / 12) * 0.3048;
}
const size = 1024,
  stride = 1026,
  count = stride * stride;
async function tile(x, y, io) {
  const url =
    "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=" +
    [x - 1, y - 1, x + 1025, y + 1025].join(",") +
    "&bboxSR=3857&imageSR=3857&size=1026,1026&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&renderingRule=%7B%22rasterFunction%22%3A%22None%22%7D&f=image";
  const hit=await cacheGetMany("tiles",[url]).then(m=>m.get(url)).catch(()=>null);
  let buffer=Date.now()-hit?.time<2592000000?hit.buffer:null;
  if(!buffer){
  const response = await io.request(url, {
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw Error("Elevation service unavailable");
  buffer = await response.arrayBuffer();
  }
  if (
    ![4 * count, 4 * count + Math.ceil(count / 8)].includes(buffer.byteLength)
  )
    throw Error("Unexpected elevation grid");
  if(buffer!==hit?.buffer)cachePutMany("tiles",[{key:url,time:Date.now(),buffer}]).catch(()=>{});
  const z = new Float32Array(buffer, 0, count),
    mask = new Uint8Array(buffer, 4 * count);
  return (mx, my) => {
    const u = mx - x + 0.5,
      v = y + 1024 - my + 0.5,
      a = Math.floor(u),
      b = Math.floor(v),
      j = b * stride + a;
    const pixel = (k) =>
      (!mask.length || mask[k >> 3] === 255) && z[k] > -500 && z[k] < 6500
        ? z[k]
        : NaN;
    return (
      ((1 - u + a) * pixel(j) + (u - a) * pixel(j + 1)) * (1 - v + b) +
      ((1 - u + a) * pixel(j + stride) + (u - a) * pixel(j + stride + 1)) *
        (v - b)
    );
  };
}
export async function refine(
  plan,
  local,
  base,
  options,
  data,
  index,
  io,
  progress,
) {
  const samples = plan.samples,
    [lon, lat] = local.origin;
  const report = (plan.accuracy = {
    samples: samples.length,
    usgsSamples: 0,
    blended: 0,
    structureSamples: 0,
    estimatedCrossfall: 0,
    osmDetails: data.osm?.mapped ? "received" : "unavailable",
    usgs: "outside contiguous US request bounds",
    requested: 0,
    received: 0,
    note: "Ground elevation, variable resolution. Crossfall is estimated only when enabled. Unresolved banking is zero.",
  });
  const grids = new Map(),
    needed = new Set(),
    key = (x, y) => x + "," + y,
    origin = (x) => Math.floor(x / size) * size;
  if (lon >= -125 && lon <= -66 && lat >= 24 && lat <= 50) {
    for (const margin of [0, 65])
      for (const q of samples) {
        const x = local.mx0 + q.pos[0] / local.k,
          y = local.my0 + q.pos[1] / local.k;
        for (const dx of [-margin, margin])
          for (const dy of [-margin, margin])
            needed.add(key(origin(x + dx), origin(y + dy)));
      }
    const queue = [...needed].slice(0, 40);
    report.tilesNeeded = needed.size;
    let failures = 0;
    await progress("Sampling USGS 3DEP terrain along the route");
    async function worker() {
      while (queue.length && failures < 5) {
        io.check();
        const id = queue.shift();
        report.requested++;
        try {
          grids.set(id, await tile(...id.split(",").map(Number), io));
          report.received++;
        } catch {
          io.check();
          failures++;
        }
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    report.usgs = grids.size
      ? "3DEP bare earth, variable resolution"
      : "unavailable, using base terrain";
  }
  // Feather only outer or unavailable edges to avoid steps at tile boundaries.
  function read(e, n) {
    const x = local.mx0 + e / local.k,
      y = local.my0 + n / local.k,
      X = origin(x),
      Y = origin(y);
    const z = grids.get(key(X, Y))?.(x, y);
    if (!Number.isFinite(z)) return null;
    let w = 1;
    const dx = x - X < 512 ? -size : size,
      dy = y - Y < 512 ? -size : size;
    const a = Math.min(x - X, X + size - x),
      b = Math.min(y - Y, Y + size - y);
    if (a < 60 && !grids.has(key(X + dx, Y))) w = a / 60;
    if (b < 60 && !grids.has(key(X, Y + dy))) w = Math.min(w, b / 60);
    if (a < 60 && b < 60 && !grids.has(key(X + dx, Y + dy)))
      w = Math.min(w, Math.max(a, b) / 60);
    return { z, w: w * w * (3 - 2 * w) };
  }
  const ground = (x, y) => {
    const p = read(x, y);
    return p
      ? p.w === 1
        ? p.z
        : p.z * p.w + base(x, y) * (1 - p.w)
      : base(x, y);
  };
  const spans = new Set(samples.flatMap((q, i) => (q.structure ? [i] : [])));
  report.crossings = plan.crossings;
  const slopes = samples.map((q, i) => {
    const p = read(...q.pos);
    q.elevationSource = p ? (p.w === 1 ? "3DEP" : "blend") : "base terrain";
    q.bank = 0;
    q.crossfallSource = "unknown";
    if (spans.has(i)) {
      report.structureSamples++;
      return null;
    }
    if (p) report[p.w === 1 ? "usgsSamples" : "blended"]++;
    if (!options.terrainBank || !p || p.w !== 1 || q.width < 5) return null;
    const d = q.width * 0.17;
    const z = [-2, -1, 0, 1, 2].map((k) => {
      const v = read(
        q.pos[0] + q.left[0] * d * k,
        q.pos[1] + q.left[1] * d * k,
      );
      return v?.w === 1 ? v.z : NaN;
    });
    const slope = (2 * (z[4] - z[0]) + z[3] - z[1]) / (10 * d);
    const mean = z.reduce((a, b) => a + b) / 5;
    return Math.abs(slope) <= 0.1 &&
      z.every((v, j) => Math.abs(v - mean - slope * d * (j - 2)) < 0.045)
      ? slope
      : null;
  });
  slopes.forEach((s, i) => {
    if (s === null || i < 3 || i >= samples.length - 3) return;
    const group = slopes.slice(i - 3, i + 4);
    if (group.some((v) => v === null || Math.abs(v - s) > 0.025)) return;
    samples[i].bank = group.sort((a, b) => a - b)[3];
    samples[i].crossfallSource = "terrain estimate";
    report.estimatedCrossfall++;
  });
  if (report.usgsSamples + report.blended) data.acceptUSGS?.();
  const profile = samples.map((q) => ground(...q.pos));
  report.lidar={status:"outside survey region",heights:0,banks:0};
  if(lon>=-125&&lon<=-66&&lat>=24&&lat<=50){
    await progress("Checking public LiDAR and fitting road surfaces…");
    try{
      const rows=samples.map((q,i)=>[...q.pos.slice(0,2),...q.left.slice(0,2),q.width,profile[i],!!q.structure]);
      const response=await fetch("/lidar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({origin:[lon,lat],rows}),signal:AbortSignal.timeout(110000)});
      if(!response.ok)throw Error();
      const {fits,report:detail}=await response.json();
      Object.assign(report.lidar,detail,{status:detail.survey?"processed":"no accessible survey"});
      fits.forEach((v,i)=>{
        if(!v||i<2||i+2>=fits.length||samples[i].structure)return;
        const group=fits.slice(i-2,i+3);
        if(group.some(a=>!a))return;
        const diff=group.map((a,j)=>a[0]-rows[i+j-2][5]);
        if(Math.max(...diff)-Math.min(...diff)>.32)return;
        const weight=[1,2,3,4].filter(d=>fits[i-2-d]&&fits[i+2+d]).length;
        profile[i]+=diff.sort((a,b)=>a-b)[2]*(1+weight)/5;
        samples[i].elevationSource="LiDAR blend";report.lidar.heights++;
        const banks=group.map(a=>a[1]);
        if(banks.every(Number.isFinite)&&Math.max(...banks)-Math.min(...banks)<.018){
          samples[i].bank=banks.sort((a,b)=>a-b)[2];
          samples[i].crossfallSource="LiDAR plane fit";report.lidar.banks++;
        }
      });
    }catch{report.lidar.status="unavailable or timed out"}
    io.check();
  }
  report.note="LiDAR fits use classified ground or road returns. Structures use crossing profiles. Terrain crossfall fallback is optional.";
  correctProfile(plan, profile);
  return { ground, profile };
}

export function placeholder(image) {
  const ctx = new OffscreenCanvas(64, 64).getContext("2d", {
    willReadFrequently: true,
  });
  ctx.drawImage(image, 0, 0, 64, 64);
  const p = ctx.getImageData(0, 0, 64, 64).data;
  let grey = 0,
    visible = 0;
  const bins = new Uint16Array(256);
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 240) continue;
    visible++;
    if (
      Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) <
      6
    )
      grey++;
    bins[p[i]]++;
  }
  return (
    visible < 32 || (grey > visible * 0.9 && Math.max(...bins) > visible * 0.55)
  );
}
export function mergeBuildings(direct, tiles, inside) {
  const cells = new Map(),
    cell = (v) => Math.floor(v * 1000);
  for (const b of direct) {
    const xs = b.ring.map((p) => cell(p[0])),
      ys = b.ring.map((p) => cell(p[1]));
    const x1 = Math.max(...xs),
      y1 = Math.max(...ys);
    if ((1 + x1 - Math.min(...xs)) * (1 + y1 - Math.min(...ys)) > 10000)
      continue;
    for (let x = Math.min(...xs); x <= x1; x++)
      for (let y = Math.min(...ys); y <= y1; y++) {
        const k = x + "," + y;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(b);
      }
  }
  return direct.concat(
    tiles.filter(({ ring }) => {
      const [x, y] = ring.reduce(
        ([x, y], [a, b]) => [x + a / ring.length, y + b / ring.length],
        [0, 0],
      );
      return !cells
        .get(cell(x) + "," + cell(y))
        ?.some((b) => inside(x, y, b.ring));
    }),
  );
}
export function trees(sites, mapped, local, allowed, limit, report) {
  const list = [],
    cells = new Map();
  const near = ({ x, y }) => {
    for (let i = Math.floor(x / 4) - 1; i <= Math.floor(x / 4) + 1; i++)
      for (let j = Math.floor(y / 4) - 1; j <= Math.floor(y / 4) + 1; j++)
        if (
          cells.get(i + "," + j)?.some((p) => Math.hypot(p.x - x, p.y - y) < 3)
        )
          return true;
    return false;
  };
  for (const tree of mapped) {
    const [x, y] = local.toLocal(tree.at),
      height = metres(tree.height);
    const site = {
      x,
      y,
      scale: height > 1 && height < 65 ? height / 13 : 1,
      variant: 0, mapped:true,
    };
    if (!allowed(x, y) || cells.get(Math.floor(x/4)+","+Math.floor(y/4))?.some(p=>Math.hypot(p.x-x,p.y-y)<.1)) continue;
    const key = Math.floor(x / 4) + "," + Math.floor(y / 4);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(site);
    list.push(site);
    if (list.length >= limit) break;
  }
  if (report) report.mappedTreeSites = list.length;
  return list.concat(sites.filter((p) => !near(p))).slice(0, limit);
}
