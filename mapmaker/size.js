const el = (id) => document.getElementById(id);
let current;
const mb = (n) =>
  n >= 1000
    ? (n / 1000).toFixed(2) + " GB"
    : Math.max(0.1, n).toFixed(1) + " MB";
const range = (n, k = 0.38) => mb(n * (1 - k)) + " – " + mb(n * (1 + k));
// Estimate tile counts using the same scaled Mercator grid as the terrain builder.
// Shared cells count once even when a route doubles back.
function coverage(coords, step, radius) {
  if (!coords?.length || !radius) return 0;
  const rad = Math.PI / 180,
    R = 6378137,
    lat = coords.map((p) => p[1]),
    lon = coords.map((p) => p[0]);
  let y0 = (Math.min(...lat) + Math.max(...lat)) / 2,
    x0 = (Math.min(...lon) + Math.max(...lon)) / 2;
  const merc = (y) => Math.asinh(Math.tan(y * rad)),
    scale = R * Math.cos(y0 * rad);
  const hits = new Set(),
    r = radius + step * 0.73;
  let prev;
  for (const [lng, la] of coords) {
    const x = (lng - x0) * rad * scale,
      y = (merc(la) - merc(y0)) * scale;
    if (!prev) prev = [x, y];
    const d = Math.hypot(x - prev[0], y - prev[1]),
      n = Math.max(1, Math.ceil(d / (step * 0.4)));
    for (let a = 1; a <= n; a++) {
      const u = x + (prev[0] - x) * (1 - a / n),
        v = y + (prev[1] - y) * (1 - a / n);
      for (
        let i = Math.floor((u - r) / step);
        i <= Math.floor((u + r) / step);
        i++
      )
        for (
          let j = Math.floor((v - r) / step);
          j <= Math.floor((v + r) / step);
          j++
        )
          if (Math.hypot((i + 0.5) * step - u, (j + 0.5) * step - v) <= r)
            hits.add(i + "," + j);
    }
    prev = [x, y];
  }
  return hits.size;
}
export function estimate(route) {
  current = route;
  const panel = el("sizePreview");
  if (!route || route.distance < 1 || route.distance > 100000) {
    panel.hidden = true;
    return;
  }
  const km = route.distance / 1000,
    compact = +el("mm-pack").value === 1,
    format = +el("mm-format").value;
  const aerial = el("imagery").value,
    photo = aerial !== "off",
    trees = photo;
  const cells = coverage(route.coords, 200, +el("corridor").value),
    back = coverage(route.coords, 1000, +el("horizon").value);
  const px = { standard: 512, high: 1024, ultra: 2048, off: 0 }[aerial] || 0;
  const cap = compact ? 1024 : +el("mm-limit").selectedOptions[0].textContent;
  const custom = el("mm-custom").files[0],
    hasCustom = +el("mm-source").value === 2;
  const imagery = photo
    ? 0.135 * (cells * (Math.min(cap, px) / 512) ** 2 + back)
    : 0;
  const paving = +el("mm-paving").value;
  const road =
    compact || paving === 1
      ? 1
      : paving >= 3
        ? Math.min(1, (cap / 1024) ** 2) * 2.6
        : Math.min(1, (cap / 2048) ** 2) * 9;
  const environment = compact
    ? 4
    : 6 + (el("buildings").value === "off" ? 0 : Math.min(9, km * 3));
  const vegetation = trees
    ? hasCustom
      ? (custom?.size || 0) / 1e6
      : +el("mm-source").value === 1
        ? 1
        : compact
          ? 5
          : 16
    : 0;
  const textures =
    road +
    environment +
    vegetation +
    imagery +
    (el("raceDress").checked ? 5 : 0);
  const mesh =
    2 + km * 1.3 + cells * 0.16 + back * 0.08 + (trees ? km * 1.3 + 9 : 0);
  const ac =
    9 + km * 1.6 + (photo ? (cells * (px / 512) ** 2 + back) * 0.14 : 0);
  const raw = textures + mesh,
    packed = textures + mesh * 0.26;
  panel.hidden = false;
  el("unpackedLabel").textContent = format === 1 ? "Format" : "Before Draco";
  el("packedLabel").textContent = format === 1 ? "Download" : "After Draco";
  el("sizeTitle").textContent =
    format === 1 ? "Estimated AC package" : "Estimated track GLB";
  el("beforeSize").textContent = format === 1 ? "KN5 · no Draco" : range(raw);
  el("afterSize").textContent = format === 1 ? range(ac) : range(packed);
  el("sizeNote").textContent =
    format === 1
      ? "ZIP size depends on terrain and imagery."
      : (format === 0 && !el("mm-collision").checked
          ? ""
          : "Track only, excluding companion files. ") +
        "Textures, scenery and tile coverage can change both estimates.";
}
document.addEventListener("change", () => estimate(current));
export function measured(raw, packed, images) {
  const box = el("actualSize");
  box.hidden = !raw;
  if (!raw) {
    box.textContent = "";
    return;
  }
  if (raw)
    box.textContent =
      mb(raw / 1e6) +
      " → " +
      mb(packed / 1e6) +
      " · " +
      (100 * (1 - packed / raw)).toFixed(1) +
      "% saved · " +
      mb(images / 1e6) +
      " textures";
}
