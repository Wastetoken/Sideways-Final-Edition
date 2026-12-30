import * as T from "./vendor/engine.js";
import { finishMaterial } from "./materials.js?v=81";

// Distinguish a route on a bridge from one passing beneath a transverse bridge.
export function locate(plan, local, data, index) {
  const q = plan.samples,
    over = [],
    marks = new Map();
  for (const line of [
    ...(data.osm?.structures || []),
    ...(data.streets?.lines || []),
  ]) {
    if (
      !["bridge", "tunnel"].includes(line.brunnel) ||
      /^(footway|path|steps|cycleway|pedestrian|busway|rail|railway|transit)$/.test(
        line.cls,
      )
    )
      continue;
    const path = line.pts.map((p) => local.toLocal(p));
    for (let j = 1; j < path.length; j++) {
      const [x, y] = path[j - 1],
        dx = path[j][0] - x,
        dy = path[j][1] - y,
        len = Math.hypot(dx, dy);
      if (!len) continue;
      const steps = Math.ceil(len / 1.6);
      for (let k = 0; k <= steps; k++) {
        const hit = index.nearest(
          x + (dx * k) / steps,
          y + (dy * k) / steps,
          6,
        );
        if (!hit) continue;
        if (
          !plan.closed &&
          ((hit.seg === 0 && hit.frac === 0) ||
            (hit.seg === q.length - 2 && hit.frac === 1))
        )
          continue;
        const i = hit.seg,
          t = q[i].tan,
          dot = Math.abs(dx * t[0] + dy * t[1]) / len;
        if (dot > 0.9 && hit.dist < 5) {
          if (!marks.has(i) || hit.dist < marks.get(i).dist)
            marks.set(i, { kind: line.brunnel, dist: hit.dist, cls: line.cls });
        } else if (dot < 0.84 && hit.dist < 1 && line.brunnel === "bridge") {
          const station =
            q[i].s + hit.frac * ((q[i + 1]?.s ?? plan.length) - q[i].s);
          const width =
            line.width ||
            {
              motorway: 14,
              trunk: 13,
              primary: 12,
              secondary: 10,
              tertiary: 9,
            }[line.cls] ||
            7;
          const half = (width * 0.5) / Math.sqrt(1 - dot * dot);
          if (!over.some((o) => Math.abs(o.station - station) < 3))
            over.push({
              station,
              half,
              skew:
                (dx * t[0] + dy * t[1]) /
                (dx * q[i].left[0] + dy * q[i].left[1]),
            });
        }
      }
    }
  }
  for (const { station, half, skew } of over)
    for (let i = 0; i < q.length; i++)
      if (Math.abs(q[i].s - station) <= half && !marks.has(i))
        marks.set(i, { kind: "underpass", skew });
  const spans = [];
  for (let i = 0; i < q.length; i++) {
    const m = marks.get(i);
    if (!m) continue;
    let end = i;
    while (end + 1 < q.length && marks.get(end + 1)?.kind === m.kind) end++;
    if (end - i >= 1) {
      const a = i,
        b = Math.min(q.length - 1, end + 1);
      const park =
        m.kind === "tunnel" &&
        (data.pois || []).find((p) => {
          if (p.cls !== "park" && p.subclass !== "park") return false;
          const hit = index.nearest(...local.toLocal(p.at), 45);
          return hit && hit.seg >= a && hit.seg <= b;
        });
      const span = {
        a,
        b,
        kind: m.kind,
        skew: m.skew || 0,
        park: park?.name || !!park,
        length: q[b].s - q[a].s,
      };
      spans.push(span);
      for (let k = a; k <= b; k++) q[k].structure = m.kind;
    }
    i = end;
  }
  plan.crossings = spans;
  return spans;
}
export function profile(plan, z) {
  const q = plan.samples;
  for (const span of plan.crossings) {
    const { a, b } = span;
    let left = a,
      right = b;
    // Move anchors beyond portal pixels and the shoulder of the DEM step.
    while (left > 0 && q[a].s - q[left].s < 14 && !q[left - 1].structure)
      left--;
    while (
      right < q.length - 1 &&
      q[right].s - q[b].s < 14 &&
      !q[right + 1].structure
    )
      right++;
    if (left === a || right === b) {
      const anchor = left < a ? left : right > b ? right : -1;
      if (anchor < 0) {
        span.unresolved = true;
        for (let k = a; k <= b; k++)
          q[k].elevationSource = "unresolved structure ground";
      } else {
        span.oneSided = true;
        const j = Math.max(
          0,
          Math.min(q.length - 1, anchor + (anchor === left ? -10 : 10)),
        );
        const grade =
          j === anchor
            ? 0
            : Math.max(
                -0.08,
                Math.min(0.08, (z[anchor] - z[j]) / (q[anchor].s - q[j].s)),
              );
        for (let k = left; k <= right; k++)
          if (k !== anchor) {
            z[k] = z[anchor] + grade * (q[k].s - q[anchor].s);
            q[k].elevationSource = "single approach estimate";
          }
      }
      continue;
    }
    for (let k = left + 1; k < right; k++) {
      z[k] =
        z[left] +
        ((z[right] - z[left]) * (q[k].s - q[left].s)) /
          (q[right].s - q[left].s);
      q[k].elevationSource = "approach interpolation";
    }
  }
}
function point(q, x, y) {
  return [q.pos[0] + q.left[0] * x, q.h + y, -q.pos[1] - q.left[1] * x];
}
// Closed swept sections, batched per material. No support is placed in a travel lane.
export async function buildCrossings(p, r, s) {
  const plan = r.plan,
    q = plan.samples;
  if (!plan.crossings?.length) return;
  const batches = new Map(),
    covered = plan.crossings.filter((x) => x.kind !== "bridge");
  const parts = s.compact
    ? null
    : await (
        await fetch(new URL("./assets/crossings/parts.json", import.meta.url))
      ).json();
  function insert(id, part, transform) {
    let batch = batches.get(id);
    if (!batch) {
      batch = { pos: [], uv: [], idx: [] };
      batches.set(id, batch);
    }
    const base = batch.pos.length / 3;
    for (const v of part.p) {
      const xyz = transform(...v);
      batch.pos.push(...xyz);
      batch.uv.push((xyz[0] + xyz[2]) / 0.54, xyz[1] / 0.54);
    }
    for (const i of part.i) batch.idx.push(base + i);
  }
  const move = (q, d) => ({ ...q, pos: q.pos.map((x, i) => x + q.tan[i] * d) });
  const shift = (q, d) => ({
    ...q,
    pos: q.pos.map((x, i) => x + q.left[i] * d),
  });
  function lamp(u, side, sign, height) {
    for (const [id, part] of [
      ["Fixture", parts.housing],
      ["Lens", parts.lens],
    ])
      insert(id, part, (x, y, z) =>
        point(move(u, z), sign * (side - 0.29 - x), height + y),
      );
  }
  function box(id, a, b, x0, x1, z0, z1) {
    let batch = batches.get(id);
    if (!batch) {
      batch = { pos: [], uv: [], idx: [] };
      batches.set(id, batch);
    }
    const corners = [a, b].flatMap((k) => [
      point(k, x0, z0),
      point(k, x1, z0),
      point(k, x1, z1),
      point(k, x0, z1),
    ]);
    const dist = (i, j) =>
      Math.hypot(...corners[i].map((v, k) => v - corners[j][k]));
    for (const [i, j, k, l] of [
      [0, 1, 2, 3],
      [7, 6, 5, 4],
      [0, 4, 5, 1],
      [1, 5, 6, 2],
      [2, 6, 7, 3],
      [3, 7, 4, 0],
    ]) {
      const base = batch.pos.length / 3,
        w = dist(i, j) / 2,
        h = dist(i, l) / 2;
      batch.pos.push(
        ...corners[i],
        ...corners[j],
        ...corners[k],
        ...corners[l],
      );
      batch.uv.push(0, 0, w, 0, w, h, 0, h);
      batch.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  }
  for (const span of plan.crossings) {
    const { a, b, kind } = span;
    let half = 0;
    for (let i = a; i <= b; i++) half = Math.max(half, q[i].width / 2);
    const side = half + 1.8,
      top = 5.7;
    span.model =
      kind === "bridge"
        ? "deck and parapets"
        : kind === "tunnel"
          ? "covered passage"
          : "overhead road";
    span.dimensions = "inferred";
    if (kind !== "bridge") span.nominalSoffit = top;
    let next = q[a].s + 3;
    // Construct the upper deck along the mapped crossing direction, independent of the lower road.
    if (kind === "underpass") {
      const mid = q[Math.floor((a + b) / 2)],
        skew = span.skew || 0;
      const extent = side + 4;
      const cross = (t, x) => move(shift(mid, x), t + skew * x);
      const lo = -span.length / 2,
        hi = span.length / 2;

      const along = (t) => ({
        ...cross(t, 0),
        left: mid.left.map((x, j) => x + skew * mid.tan[j]),
      });
      const deckTop = top + 1.35;
      box("Deck", along(lo), along(hi), -extent, extent, top + 0.68, deckTop);
      box(
        "UpperRoad",
        along(lo + 0.88),
        along(hi - 0.88),
        -extent,
        extent,
        deckTop,
        deckTop + 0.09,
      );
      for (let d = lo + 0.65; d < hi - 0.28; d += 1.8) {
        box(
          "Girder",
          along(d - 0.14),
          along(d + 0.14),
          -extent,
          extent,
          top,
          top + 0.69,
        );
        box(
          "Girder",
          along(d - 0.3),
          along(d + 0.3),
          -extent,
          extent,
          top,
          top + 0.13,
        );
      }
      for (const sign of [-1, 1]) {
        // Extend the skew road to a sampled ground anchor on each bank.
        const reach = Math.min(
          45,
          Math.max(8, (r.crossingCorridor ?? 55) - extent - 4),
        );
        const anchor = cross(0, sign * (extent + reach));
        const target = r.crossingGround(...anchor.pos) - 0.12;
        const slope = target - mid.h - deckTop;
        const station = (d) => ({
          ...cross(0, sign * (extent + d)),
          h: mid.h + slope * (d / reach),
          left: mid.tan,
        });
        const start = station(0),
          finish = station(reach);
        box(
          "UpperRoad",
          start,
          finish,
          lo + 0.88,
          hi - 0.88,
          deckTop,
          deckTop + 0.09,
        );
        box(
          "Abutment",
          start,
          finish,
          lo,
          hi,
          Math.min(-2, slope - 2),
          deckTop,
        );
        for (const edge of [lo + 0.44, hi - 0.44])
          box(
            "Sidewalk",
            start,
            finish,
            edge - 0.44,
            edge + 0.44,
            deckTop,
            deckTop + 0.22,
          );
        const x = sign * (extent - 0.48);
        box(
          "Abutment",
          along(lo),
          along(hi),
          x - 0.48,
          x + 0.48,
          -1.3,
          top + 0.68,
        );
        const d = sign * (hi - 0.44);
        box(
          "Sidewalk",
          along(d - 0.44),
          along(d + 0.44),
          -extent,
          extent,
          deckTop,
          deckTop + 0.22,
        );
        box(
          "Fascia",
          along(d - 0.46),
          along(d + 0.46),
          -extent,
          extent,
          top + 0.05,
          top + 0.68,
        );
        const edge = sign * (hi - 0.13);
        if (parts)
          insert("BridgeRail", parts.rail, (t, y, z) =>
            point(
              along(edge + z),
              extent * (2 * t - 1),
              deckTop + 0.22 + y * 1.16,
            ),
          );
        box(
          "Railing",
          along(edge - 0.12),
          along(edge + 0.12),
          -extent,
          extent,
          deckTop + 0.22,
          deckTop + (parts ? 0.58 : 1.26),
        );
      }
      span.model = "skew deck with girders and abutments";
      continue;
    }
    if (kind === "bridge" && parts) {
      // Short rigid runs keep the handrails close to the spline on curves.
      for (let j = a; j < b;) {
        const end = Math.min(
          j + Math.max(1, Math.round(24 / Math.max(0.1, q[j + 1].s - q[j].s))),
          b,
        );
        for (const sign of [-1, 1])
          insert("BridgeRail", parts.rail, (t, y, z) => {
            const f = t * (end - j),
              i = Math.min(end - 1, j + Math.floor(f)),
              ratio = f - (i - j);
            const p0 = point(q[i], sign * (side - 0.17) + z, 0.49 + y * 1.1),
              p1 = point(q[i + 1], sign * (side - 0.17) + z, 0.49 + y * 1.1);
            return p0.map((x, k) => x + ratio * (p1[k] - x));
          });
        j = end;
      }
    }
    for (let i = a; i < b; i++) {
      const u = q[i],
        v = q[i + 1];
      if (kind === "bridge") {
        box("Deck", u, v, -side, side, -0.96, -0.08);
        for (const sign of [-1, 1]) {
          const x = sign * (side - 0.17),
            walk = sign * (side - 0.9);
          box("Parapet", u, v, x - 0.17, x + 0.17, -0.09, parts ? 0.52 : 0.94);
          box("Sidewalk", u, v, walk - 0.56, walk + 0.56, -0.1, 0.14);
          box(
            "Girder",
            u,
            v,
            sign * (side - 1.4) - 0.22,
            sign * (side - 1.4) + 0.22,
            -1.52,
            -0.95,
          );
        }
        continue;
      }
      const extent = side + 3;
      box("Soffit", u, v, -extent, extent, top, top + 0.85);
      if (span.park)
        box("Park", u, v, -side - 3, side + 3, top + 0.85, top + 1.04);

      for (const sign of [-1, 1]) {
        const x = sign * side;
        box("Wall", u, v, x - 0.27, x + 0.27, -0.75, top);
        box("Curb", u, v, x - 0.51, x + 0.51, -0.41, 0.47);
        const walk = sign * (side - 1.03);
        box("Sidewalk", u, v, walk - 0.53, walk + 0.53, -0.26, 0.14);
        box("Haunch", u, v, x - 0.68, x + 0.68, top - 0.42, top);
        if (parts && v.s >= next) lamp(u, side, sign, 4.22);
        if (kind === "tunnel")
          box(
            "Conduit",
            u,
            v,
            x - 0.065 - sign * 0.45,
            x + 0.065 - sign * 0.45,
            4.65,
            4.78,
          );
      }
      if (i === a || i === b - 1) {
        box("Portal", u, v, -extent, extent, top - 0.24, top);
        for (const sign of [-1, 1]) {
          const x = sign * (side + 1.55);
          box("Abutment", u, v, x - 1.37, x + 1.37, -1.1, top);
        }
        box("Railing", u, v, -extent, extent, top + 0.85, top + 1.9);
        for (let x = -extent + 0.3; x < extent; x += 3.2) {
          const outer = i === a ? u : v,
            dir = i === a ? -1 : 1;
          const offset = {
            ...outer,
            pos: outer.pos.map((c, j) => c + dir * 0.17 * outer.tan[j]),
          };
          box(
            "Pilaster",
            outer,
            offset,
            x - 0.11,
            x + 0.11,
            top + 0.16,
            top + 2,
          );
        }
      }
      if (kind === "tunnel" && (i - a) % 4 === 0) {
        for (const sign of [-1, 1]) {
          const x = sign * (side - 0.54);
          const end = { ...u, pos: u.pos.map((c, j) => c + 0.45 * u.tan[j]) };
          box("Reflector", u, end, x - 0.04, x + 0.04, 0.22, 0.31);
        }
      }
      if ((i - a) % 5 === 0) {
        const end = move(u, 0.16);
        box("Beam", u, end, -side, side, top - 0.125, top);
      }
      if (kind === "tunnel" && v.s >= next) {
        const mid = { ...u, pos: u.pos.map((x, j) => x + u.tan[j] * 0.75) };
        for (const x of [-half * 0.56, half * 0.56]) {
          box("Housing", u, mid, x - 0.29, x + 0.29, top - 0.15, top);
          box("Light", u, mid, x - 0.21, x + 0.21, top - 0.18, top - 0.15);
        }
        next += 9;
      }
    }
  }
  for (const [name, { pos, uv, idx }] of batches) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const asset = !s.compact && finishes[name];
    const key =
      asset ||
      (name === "Park"
        ? "4585"
        : /Housing|Conduit|BridgeRail|Fixture|Beam/.test(name)
          ? "7174"
          : "7656");
    const mat = asset
      ? await kit(s, asset)
      : /Light|Reflector|Lens/.test(name)
        ? new T.MeshStandardMaterial({
            emissive: 0xffb365,
            emissiveIntensity: 1.6,
          })
        : (name === "UpperRoad" &&
            p.records
              .find((m) => m.userData.kind === "ROAD")
              ?.material.clone()) ||
          (s.compact
            ? new T.MeshStandardMaterial({
                color: name === "Park" ? 0x638153 : 0x959595,
              })
            : (await finishMaterial(s, key)).clone());
    mat.side = T.DoubleSide;
    mat.name = "Crossing_" + name + (asset ? "_" + asset : "");
    if (/Soffit|Wall|Housing/.test(name))
      mat.color.setScalar(name === "Soffit" ? 0.26 : 0.54);
    const mesh = new T.Mesh(g, mat);
    mesh.name = mat.name;
    mesh.userData = {
      kind: "STRUCTURE",
      surface: mat.name,
      collision: ![
        "Housing",
        "Conduit",
        "Light",
        "Reflector",
        "Fixture",
        "Lens",
        "BridgeRail",
      ].includes(name),
    };
    if (
      !s.compact &&
      !/Light|Reflector/.test(name) &&
      mat.normalMap &&
      mat.roughnessMap
    )
      mesh.userData.finish = key;
    p.records.push(mesh);
    p.visual.add(mesh);
  }
  if (plan.accuracy)
    plan.accuracy.referenceParts = parts
      ? [...batches.keys()].filter(
          (k) => finishes[k] || ["BridgeRail", "Fixture", "Lens"].includes(k),
        )
      : [];
  // Bake a portal fade into the road because glTF viewers may not cast shadows.
  if (covered.length)
    for (const m of p.records) {
      if (!["ROAD", "ROAD_MARKING", "VERGE", "KERB"].includes(m.userData.kind))
        continue;
      const pos = m.geometry.attributes.position,
        col = new Float32Array(pos.count * 3).fill(1);
      let changed = false;
      for (let i = 0; i < pos.count; i++) {
        const hit = r.crossingIndex.nearest(pos.getX(i), -pos.getZ(i), 30);
        if (!hit) continue;
        const station = q[hit.seg].s,
          span = covered.find((o) => hit.seg >= o.a && hit.seg <= o.b);
        if (!span) continue;
        const depth = Math.min(station - q[span.a].s, q[span.b].s - station),
          w = Math.min(1, depth / 7);
        col.fill(1 - 0.73 * w, i * 3, i * 3 + 3);
        changed = true;
      }
      if (changed) {
        m.geometry.setAttribute("color", new T.BufferAttribute(col, 3));
        m.material = m.material.clone();
        m.material.vertexColors = true;
      }
    }
}
const finishes = {
  Soffit: "Ceiling",
  Portal: "Precast",
  Curb: "Curb",
  Wall: "Concrete",
  Abutment: "Slab",
  Sidewalk: "Sidewalk",
  Deck: "Skirting",
  Fascia: "Skirting",
  Girder: "Precast",
  Haunch: "Precast",
  Pillar: "Slab",
  Railing: "Curb",
};
async function kit(s, key) {
  const cache = (s.crossingMaps ??= new Map());
  if (!cache.has(key)) {
    const maps = await Promise.all(
      ["c", "n", "mr"].map(async (suffix) => {
        const t = await new T.TextureLoader().loadAsync(
          new URL(
            "./assets/crossings/" + key + "-" + suffix + ".webp",
            import.meta.url,
          ).href,
        );
        t.name = key + "_" + suffix;
        t.userData.mimeType = "image/jpeg";
        t.flipY = false;
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = 8;
        if (suffix === "c") t.colorSpace = T.SRGBColorSpace;
        return t;
      }),
    );
    cache.set(
      key,
      new T.MeshStandardMaterial({
        map: maps[0],
        normalMap: maps[1],
        normalScale: new T.Vector2(0.72, 0.72),
        roughnessMap: maps[2],
        metalnessMap: maps[2],
        metalness: 0,
        roughness: 1,
      }),
    );
  }
  return cache.get(key).clone();
}
