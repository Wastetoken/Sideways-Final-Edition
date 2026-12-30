/* Geographic parsing, WGS84/ENU conversion and native TOUGE route conversion.
 * Pure module: shared by the geographic worker and Node regression tests. */

export const GEO_VERSION = 1;
export const MAX_SOURCE_COORDINATES = 200000;
export const MAX_ROUTE_METERS = 200000;
export const EARTH_A = 6378137;
export const EARTH_F = 1 / 298.257223563;
export const EARTH_E2 = EARTH_F * (2 - EARTH_F);
export const DEG = Math.PI / 180;

export const PROVIDERS = {
  usgs: {
    id: 'usgs', label: 'USGS 3DEP / EPQS — United States', dataset: '3DEP Elevation Point Query Service',
    coverage: 'United States and territories', batch: 1, concurrency: 3, minInterval: 140,
    attribution: 'U.S. Geological Survey, 3D Elevation Program (3DEP), Elevation Point Query Service.',
    terms: 'No API key. USGS-authored data is public domain; retain credit. Ground DEM, not a surveyed road surface.',
    resolution: 'Reported by EPQS for each point'
  },
  gsi: {
    id: 'gsi', label: 'GSI Japan — 日本', dataset: '地理院地図 標高API', coverage: 'Japan',
    batch: 1, concurrency: 2, minInterval: 180,
    attribution: '国土地理院（GSI Japan）標高API / 基盤地図情報数値標高モデル。',
    terms: 'GSI content terms / PDL1.0: retain source credit and note modifications; third-party or source-specific conditions may apply. Ground DEM does not include elevated structures.',
    resolution: 'Returned hsrc: 1 m, 5 m or 10 m source'
  },
  'open-meteo': {
    id: 'open-meteo', label: 'Open-Meteo — global Copernicus GLO-90', dataset: 'Copernicus DEM 2021 GLO-90',
    coverage: 'Worldwide', batch: 100, concurrency: 2, minInterval: 180, resolution: '90 m source DEM',
    attribution: 'Open-Meteo.com elevation API; ESA Copernicus DEM 2021 GLO-90 (doi:10.5270/ESA-c5d3d65).',
    terms: 'Free endpoint for non-commercial use. Commercial use requires Open-Meteo customer access. Attribution required.'
  },
  opentopodata: {
    id: 'opentopodata', label: 'OpenTopoData — public API', dataset: 'srtm90m', coverage: 'Dataset dependent',
    batch: 100, concurrency: 1, minInterval: 1050, resolution: 'Dataset dependent',
    attribution: 'OpenTopoData.org and the returned source dataset; dataset-specific attribution applies.',
    terms: 'Hosted public API: 100 locations/request, 1 call/second and 1,000 calls/day. Browser CORS headers were absent during verification, so this hosted option is disabled; dataset licences differ.',
  }
};

export const TERRAIN_TILE_PROVIDER = {
  id: 'aws-terrarium', dataset: 'Mapzen / Tilezen Terrain Tiles (Terrarium)',
  url: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  attribution: 'Terrain Tiles by Mapzen/Tilezen, AWS Open Data; USGS 3DEP, NASA SRTM, GMTED2010, ETOPO1 and other listed national sources. See https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
  terms: 'Mixed-resolution bare-earth tiles. Tile pixel spacing is not necessarily source DEM resolution. Attribution required.'
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
const xmlDecode = value => String(value || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');

export function validateLonLat(lon, lat, index = 0) {
  if (!finite(lon) || !finite(lat) || +lon < -180 || +lon > 180 || +lat < -90 || +lat > 90) {
    throw Error(`Coordinate ${index + 1} is not valid WGS84 longitude/latitude: ${lon}, ${lat}`);
  }
  return [+lon, +lat];
}

function elevationOf(value) {
  return finite(value) && +value >= -500 && +value <= 9000 ? +value : null;
}

function coordinate(value, index = 0, order = 'lonlat') {
  let lon, lat, elevation;
  if (Array.isArray(value)) {
    if (value.length < 2) throw Error(`Coordinate ${index + 1} has fewer than two values.`);
    [lon, lat] = order === 'latlon' ? [value[1], value[0]] : [value[0], value[1]];
    elevation = value[2];
  } else if (value && typeof value === 'object') {
    lon = value.lon ?? value.lng ?? value.longitude ?? value.x;
    lat = value.lat ?? value.latitude ?? value.y;
    elevation = value.elevation ?? value.ele ?? value.altitude ?? value.z;
  } else throw Error(`Coordinate ${index + 1} is not an array or geographic object.`);
  [lon, lat] = validateLonLat(lon, lat, index);
  if (finite(elevation) && (+elevation < -500 || +elevation > 9000)) throw Error(`Coordinate ${index + 1} has an impossible elevation (${elevation} m).`);
  return { lon, lat, elevation: elevationOf(elevation), elevationSource: finite(elevation) ? 'source' : null, sourceIndex: index };
}

function lineGeometry(coordinates, properties = {}, format = 'GeoJSON') {
  if (!Array.isArray(coordinates)) throw Error('A line geometry does not contain a coordinate array.');
  if (coordinates.length > MAX_SOURCE_COORDINATES) throw Error(`Coordinate limit exceeded (${MAX_SOURCE_COORDINATES.toLocaleString()}).`);
  const text = JSON.stringify(properties).toLowerCase();
  const structure = /bridge|bridge=yes|viaduct/.test(text) ? 'bridge' : /tunnel|tunnel=yes|covered/.test(text) ? 'tunnel' : null;
  return {
    format, name: properties.name || properties.title || null, properties,
    coordinates: coordinates.map((p, i) => coordinate(p, i)), structure
  };
}

function fromGeoJSON(data) {
  if (data.crs) {
    const name = String(data.crs.properties?.name || data.crs.name || '').toLowerCase();
    const supported = !name || name.includes('4326') || name.includes('crs84') || name.includes('crs:84');
    if (!supported) throw Error(`Unsupported GeoJSON CRS: ${name}. Reproject the file to WGS84 / EPSG:4326 first.`);
  }
  const paths = [];
  const geometry = (g, properties = {}) => {
    if (!g) return;
    if (g.type === 'LineString') paths.push(lineGeometry(g.coordinates, properties));
    else if (g.type === 'MultiLineString') g.coordinates.forEach((line, i) => paths.push(lineGeometry(line, { ...properties, part: i + 1 })));
    else if (g.type === 'GeometryCollection') (g.geometries || []).forEach(part => geometry(part, properties));
  };
  if (data.type === 'FeatureCollection') {
    for (const feature of data.features || []) geometry(feature.geometry, feature.properties || {});
  } else if (data.type === 'Feature') geometry(data.geometry, data.properties || {});
  else geometry(data, {});
  if (!paths.length) throw Error('No GeoJSON LineString or MultiLineString was found. Point and polygon-only files are not routes.');
  return paths;
}

function parseGPX(text) {
  if (!/<gpx[\s>]/i.test(text)) throw Error('The GPX root element is missing.');
  const paths = [];
  const attr = (source, name) => source.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1];
  const blocks = [...text.matchAll(/<trkseg\b[^>]*>([\s\S]*?)<\/trkseg>/gi)].map(m => ({ body: m[1], tag: 'trkseg' }));
  if (!blocks.length) blocks.push(...[...text.matchAll(/<rte\b[^>]*>([\s\S]*?)<\/rte>/gi)].map(m => ({ body: m[1], tag: 'rte' })));
  for (const [pathIndex, block] of blocks.entries()) {
    const coordinates = [];
    const pointPattern = block.tag === 'trkseg' ? /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>|<trkpt\b([^>]*)\/>/gi : /<rtept\b([^>]*)>([\s\S]*?)<\/rtept>|<rtept\b([^>]*)\/>/gi;
    for (const match of block.body.matchAll(pointPattern)) {
      const attrs = match[1] || match[3] || '', body = match[2] || '';
      const ele = body.match(/<ele\b[^>]*>([\s\S]*?)<\/ele>/i)?.[1];
      coordinates.push(coordinate([attr(attrs, 'lon'), attr(attrs, 'lat'), ele], coordinates.length));
    }
    const description = `${block.body.slice(0, 5000)}`.toLowerCase();
    paths.push({ format: 'GPX', name: `Track ${pathIndex + 1}`, properties: {}, coordinates, structure: /bridge|viaduct/.test(description) ? 'bridge' : /tunnel|covered/.test(description) ? 'tunnel' : null });
  }
  if (!paths.length) throw Error('No GPX trkseg or rte elements were found. Standalone waypoints are not a route.');
  return paths;
}

function parseKML(text) {
  if (!/<kml[\s>]/i.test(text)) throw Error('The KML root element is missing.');
  const paths = [];
  const pattern = /<LineString\b[^>]*>([\s\S]*?)<\/LineString>/gi;
  for (const [index, match] of [...text.matchAll(pattern)].entries()) {
    const block = match[1], source = block.match(/<coordinates\b[^>]*>([\s\S]*?)<\/coordinates>/i)?.[1];
    if (!source) continue;
    const tuples = xmlDecode(source).trim().split(/\s+/).filter(Boolean);
    const coordinates = tuples.map((tuple, i) => {
      const values = tuple.split(',');
      return coordinate([values[0], values[1], values[2]], i);
    });
    const lower = block.toLowerCase();
    paths.push({ format: 'KML', name: `Line ${index + 1}`, properties: {}, coordinates, structure: /bridge|viaduct/.test(lower) ? 'bridge' : /tunnel|covered/.test(lower) ? 'tunnel' : null });
  }
  if (!paths.length) throw Error('No KML LineString coordinates were found.');
  return paths;
}

export function parseGeographic(text, fileName = 'route') {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'gpx' || /^\s*<\?xml[\s\S]*?<gpx[\s>]/i.test(text) || /^\s*<gpx[\s>]/i.test(text)) return { kind: 'geographic', paths: parseGPX(text), format: 'GPX' };
  if (extension === 'kml' || /^\s*<\?xml[\s\S]*?<kml[\s>]/i.test(text) || /^\s*<kml[\s>]/i.test(text)) return { kind: 'geographic', paths: parseKML(text), format: 'KML' };
  let data;
  try { data = JSON.parse(text); } catch (error) { throw Error(`Could not parse ${fileName}: ${error.message}`); }
  if (data && !Array.isArray(data) && (Array.isArray(data.route) || data.format === 'touge-works-project' || data.format === 'touge-route')) return { kind: 'native', data };
  if (data && !Array.isArray(data) && (data.type === 'FeatureCollection' || data.type === 'Feature' || data.type === 'LineString' || data.type === 'MultiLineString' || data.type === 'GeometryCollection')) return { kind: 'geographic', paths: fromGeoJSON(data), format: 'GeoJSON' };
  const coordinates = Array.isArray(data) ? data : data?.coordinates || data?.points || data?.path;
  if (!Array.isArray(coordinates)) throw Error('Unsupported JSON. Supply native TOUGE JSON, GeoJSON lines, or an array of [longitude, latitude, elevation].');
  const orderValue = String(data?.order || data?.coordinateOrder || 'lonlat').toLowerCase().replace(/[^a-z]/g, '');
  const order = orderValue === 'latlon' || orderValue === 'latlng' ? 'latlon' : 'lonlat';
  return { kind: 'geographic', paths: [parseCoordinateArray(coordinates, order, fileName)], format: 'Coordinate array' };
}

// Correct array order without discarding object-based coordinates.
export function parseCoordinateArray(coordinates, order = 'lonlat', name = 'Coordinate array') {
  if (!Array.isArray(coordinates)) throw Error('A coordinate path must be an array.');
  if (coordinates.length > MAX_SOURCE_COORDINATES) throw Error(`Coordinate limit exceeded (${MAX_SOURCE_COORDINATES.toLocaleString()}).`);
  const normalized = coordinates.map((p, i) => coordinate(p, i, order));
  return { format: 'Coordinate array', name, properties: {}, coordinates: normalized, structure: null };
}

export function geodeticToECEF(lon, lat, height = 0) {
  const lambda = lon * DEG, phi = lat * DEG, sin = Math.sin(phi), cos = Math.cos(phi);
  const n = EARTH_A / Math.sqrt(1 - EARTH_E2 * sin * sin);
  return { x: (n + height) * cos * Math.cos(lambda), y: (n + height) * cos * Math.sin(lambda), z: (n * (1 - EARTH_E2) + height) * sin };
}

export function ecefToGeodetic(x, y, z) {
  const lon = Math.atan2(y, x), p = Math.hypot(x, y);
  let lat = Math.atan2(z, p * (1 - EARTH_E2)), height = 0;
  for (let i = 0; i < 8; i++) {
    const sin = Math.sin(lat), n = EARTH_A / Math.sqrt(1 - EARTH_E2 * sin * sin);
    height = p / Math.cos(lat) - n;
    lat = Math.atan2(z, p * (1 - EARTH_E2 * n / (n + height)));
  }
  return { lon: lon / DEG, lat: lat / DEG, height };
}

export function createProjection(origin) {
  const o = validateLonLat(origin.lon ?? origin.longitude, origin.lat ?? origin.latitude);
  const lon = o[0], lat = o[1], ecef = geodeticToECEF(lon, lat, 0);
  const lambda = lon * DEG, phi = lat * DEG, sl = Math.sin(lambda), cl = Math.cos(lambda), sp = Math.sin(phi), cp = Math.cos(phi);
  return {
    origin: { lon, lat },
    project(lonValue, latValue) {
      const p = geodeticToECEF(lonValue, latValue, 0), dx = p.x - ecef.x, dy = p.y - ecef.y, dz = p.z - ecef.z;
      return { x: -sl * dx + cl * dy, z: -sp * cl * dx - sp * sl * dy + cp * dz };
    },
    unproject(x, z) {
      const dx = -sl * x - sp * cl * z, dy = cl * x - sp * sl * z, dz = cp * z;
      return ecefToGeodetic(ecef.x + dx, ecef.y + dy, ecef.z + dz);
    }
  };
}

export function haversine(a, b) {
  const lat1 = a.lat * DEG, lat2 = b.lat * DEG, dLat = lat2 - lat1, dLon = (b.lon - a.lon) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function projectPath(path) {
  if (!path?.coordinates || path.coordinates.length < 2) throw Error('A route needs at least two geographic coordinates.');
  const projection = createProjection(coordinate(path.coordinates[0], 0));
  const points = [], sourceCoordinates = [];
  let duplicates = 0, s = 0;
  for (const [index, raw] of path.coordinates.entries()) {
    const p = coordinate(raw, index);
    sourceCoordinates.push([p.lon, p.lat, ...(p.elevation === null ? [] : [p.elevation])]);
    const projected = projection.project(p.lon, p.lat);
    if (points.length) {
      const prev = points.at(-1), ds = Math.hypot(projected.x - prev.x, projected.z - prev.z);
      if (ds < 0.01 && p.lon === prev.lon && p.lat === prev.lat) { duplicates++; continue; }
      s += ds;
    }
    points.push({ ...p, ...projected, s, originalIndex: index });
  }
  if (points.length < 2 || s < 1) throw Error('The route collapses to fewer than two distinct positions.');
  if (s > MAX_ROUTE_METERS) throw Error(`Route is ${(s / 1000).toFixed(1)} km; the safety limit is ${MAX_ROUTE_METERS / 1000} km. Split it into shorter sections.`);
  return { ...path, points, sourceCoordinates, projection, length: s, duplicates };
}

export function recommendProvider(lon, lat) {
  const conus = lon >= -125 && lon <= -66 && lat >= 24 && lat <= 50;
  const alaska = lon >= -180 && lon <= -129 && lat >= 51 && lat <= 72;
  const hawaii = lon >= -161 && lon <= -154 && lat >= 18 && lat <= 23;
  const puertoRico = lon >= -68 && lon <= -65 && lat >= 17 && lat <= 19;
  if (conus || alaska || hawaii || puertoRico) return 'usgs';
  if (lon >= 122 && lon <= 154 && lat >= 20 && lat <= 46) return 'gsi';
  return 'open-meteo';
}

export function defaultDataset(provider, lon, lat) {
  if (provider === 'opentopodata') return lon >= -31 && lon <= 45 && lat >= 34 && lat <= 72 ? 'eudem25m' : 'srtm90m';
  return PROVIDERS[provider]?.dataset || '';
}

export function buildSamplingPlan(projected, interval = 90) {
  const points = projected.points, plan = new Map(), base = clamp(+interval || 90, 20, 1000);
  const add = (p, s, kind = 'adaptive') => {
    const key = Math.round(s * 10000);
    const prior = plan.get(key);
    if (prior && prior.kind === 'source') return;
    plan.set(key, { lon: p.lon, lat: p.lat, elevation: p.elevation ?? null, elevationSource: p.elevationSource || null, sourceIndex: p.sourceIndex ?? null, s, kind });
  };
  for (let i = 0; i < points.length; i++) {
    const p = points[i]; add(p, p.s, 'source');
    if (i === points.length - 1) continue;
    const q = points[i + 1], ds = q.s - p.s;
    let divisions = Math.max(1, Math.ceil(ds / base));
    const knownGradient = p.elevation !== null && q.elevation !== null ? Math.abs(q.elevation - p.elevation) / Math.max(1, ds) : 0;
    if (knownGradient > 0.08 || (p.elevation !== null && q.elevation !== null && Math.abs(q.elevation - p.elevation) > 15)) divisions *= 2;
    if (knownGradient > 0.16) divisions *= 2;
    for (let n = 1; n < divisions; n++) {
      const t = n / divisions;
      add({ lon: p.lon + (q.lon - p.lon) * t, lat: p.lat + (q.lat - p.lat) * t, elevation: null }, p.s + ds * t);
    }
    if (i > 0) {
      const a = points[i - 1], h1 = Math.atan2(p.x - a.x, p.z - a.z), h2 = Math.atan2(q.x - p.x, q.z - p.z);
      const turn = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))) / DEG;
      if (turn > 12) {
        const offsets = turn > 70 ? [-20, -10, 10, 20] : turn > 30 ? [-20, 20] : [-base / 3, base / 3];
        for (const offset of offsets) {
          if (Math.abs(offset) >= ds) continue;
          const usePrevious = offset < 0, start = usePrevious ? a : p, end = usePrevious ? p : q, length = end.s - start.s;
          const t = usePrevious ? 1 + offset / length : offset / length;
          if (t <= 0 || t >= 1) continue;
          add({ lon: start.lon + (end.lon - start.lon) * t, lat: start.lat + (end.lat - start.lat) * t, elevation: null }, start.s + length * t, 'corner');
        }
      }
    }
  }
  return [...plan.values()].sort((a, b) => a.s - b.s);
}

export function refinementPlan(samples, projected, minimumSpacing = 24) {
  const additions = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i], ds = b.s - a.s;
    if (ds < minimumSpacing * 2 || !finite(a.elevation) || !finite(b.elevation)) continue;
    const gradient = Math.abs(b.elevation - a.elevation) / ds;
    if (Math.abs(b.elevation - a.elevation) < Math.max(16, ds * 0.16) && gradient < 0.13) continue;
    const t = 0.5, point = locateProjected(projected.points, a.s + ds * t);
    additions.push({ lon: point.lon, lat: point.lat, elevation: null, elevationSource: null, sourceIndex: null, s: a.s + ds * t, kind: 'elevation-refinement' });
  }
  return additions;
}

function locateProjected(points, s) {
  let lo = 0, hi = points.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (points[mid].s <= s) lo = mid; else hi = mid; }
  const a = points[lo], b = points[hi], t = clamp((s - a.s) / Math.max(1e-9, b.s - a.s), 0, 1);
  return { lon: a.lon + (b.lon - a.lon) * t, lat: a.lat + (b.lat - a.lat) * t, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}

export function mergeSamples(samples, additions) {
  const map = new Map();
  for (const p of [...samples, ...additions]) {
    const key = Math.round(p.s * 10000), prior = map.get(key);
    if (!prior || (prior.elevation === null && p.elevation !== null) || p.kind === 'source') map.set(key, { ...prior, ...p });
  }
  return [...map.values()].sort((a, b) => a.s - b.s);
}

function profileStats(samples, key = 'elevation') {
  let ascent = 0, descent = 0, min = Infinity, max = -Infinity, maxGradient = 0, missing = 0;
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i][key];
    if (!finite(value)) { missing++; continue; }
    min = Math.min(min, +value); max = Math.max(max, +value);
    if (i && finite(samples[i - 1][key])) {
      const ds = samples[i].s - samples[i - 1].s, dy = +value - +samples[i - 1][key], grade = dy / Math.max(0.01, ds);
      if (dy > 0) ascent += dy; else descent -= dy;
      maxGradient = Math.max(maxGradient, Math.abs(grade));
    }
  }
  const first = samples.find(p => finite(p[key])), last = [...samples].reverse().find(p => finite(p[key]));
  return { ascent, descent, net: first && last ? +last[key] - +first[key] : null, min: finite(min) ? min : null, max: finite(max) ? max : null, maxGradient, averageGradient: samples.at(-1)?.s ? (ascent + descent) / samples.at(-1).s : 0, missing };
}

export function processElevations(samples, options = {}) {
  const mode = options.mode || 'raw', maxGap = clamp(+options.maxGap || 120, 10, 500), maxGrade = clamp((+options.maxGrade || 18) / 100, 0.04, 0.5);
  const out = samples.map(p => ({ ...p, rawElevation: finite(p.elevation) ? +p.elevation : null, processedElevation: finite(p.elevation) ? +p.elevation : null, approximate: p.elevationSource === 'short-gap-interpolation' }));
  let interpolated = 0, openGapCount = 0;
  for (let i = 0; i < out.length; i++) {
    if (finite(out[i].processedElevation)) continue;
    let a = i - 1; while (a >= 0 && !finite(out[a].processedElevation)) a--;
    let b = i + 1; while (b < out.length && !finite(out[b].processedElevation)) b++;
    if (a >= 0 && b < out.length && out[b].s - out[a].s <= maxGap) {
      const t = (out[i].s - out[a].s) / (out[b].s - out[a].s);
      out[i].processedElevation = out[a].processedElevation + (out[b].processedElevation - out[a].processedElevation) * t;
      out[i].approximate = true; out[i].elevationSource = 'short-gap-interpolation'; interpolated++;
    } else { openGapCount++; }
  }
  const warnings = [], spikes = [];
  for (let i = 1; i < out.length - 1; i++) {
    const a = out[i - 1], p = out[i], b = out[i + 1];
    if (![a, p, b].every(q => finite(q.processedElevation))) continue;
    const span = b.s - a.s, expected = a.processedElevation + (b.processedElevation - a.processedElevation) * ((p.s - a.s) / Math.max(0.01, span));
    const residual = p.processedElevation - expected, threshold = Math.max(25, span * 0.45);
    const localExtremum = (p.processedElevation - a.processedElevation) * (b.processedElevation - p.processedElevation) < 0;
    const isolatedMagnitude = Math.min(Math.abs(p.processedElevation - a.processedElevation), Math.abs(b.processedElevation - p.processedElevation));
    if (localExtremum && isolatedMagnitude > threshold && Math.abs(residual) > threshold) spikes.push({ index: i, s: p.s, residual });
  }
  if (spikes.length) warnings.push(`${spikes.length} isolated elevation spike${spikes.length === 1 ? '' : 's'} flagged; review bridges, tunnels and DEM artifacts.`);
  let corrected = 0;
  if (mode !== 'raw' && !options.structure) {
    const spikeSet = new Set(spikes.map(s => s.index));
    for (const i of spikeSet) {
      const a = out[i - 1], p = out[i], b = out[i + 1], t = (p.s - a.s) / (b.s - a.s);
      p.processedElevation = a.processedElevation + (b.processedElevation - a.processedElevation) * t;
      p.approximate = true; p.elevationSource = 'spike-correction'; corrected++;
    }
    const passes = mode === 'gameplay' ? 4 : 2, radius = mode === 'gameplay' ? 3 : 2;
    for (let pass = 0; pass < passes; pass++) {
      const copy = out.map(p => p.processedElevation);
      for (let i = 1; i < out.length - 1; i++) {
        if (!finite(copy[i])) continue;
        let sum = 0, weight = 0;
        for (let k = Math.max(0, i - radius); k <= Math.min(out.length - 1, i + radius); k++) {
          if (!finite(copy[k])) continue;
          const w = radius + 1 - Math.abs(i - k); sum += copy[k] * w; weight += w;
        }
        if (weight) out[i].processedElevation = sum / weight;
      }
    }
  }
  if (mode === 'gameplay') {
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < out.length; i++) {
        if (!finite(out[i].processedElevation) || !finite(out[i - 1].processedElevation)) continue;
        const ds = out[i].s - out[i - 1].s, limit = ds * maxGrade, dy = out[i].processedElevation - out[i - 1].processedElevation;
        if (Math.abs(dy) > limit) out[i].processedElevation = out[i - 1].processedElevation + Math.sign(dy) * limit;
      }
      for (let i = out.length - 2; i >= 0; i--) {
        if (!finite(out[i].processedElevation) || !finite(out[i + 1].processedElevation)) continue;
        const ds = out[i + 1].s - out[i].s, limit = ds * maxGrade, dy = out[i].processedElevation - out[i + 1].processedElevation;
        if (Math.abs(dy) > limit) out[i].processedElevation = out[i + 1].processedElevation + Math.sign(dy) * limit;
      }
    }
  }
  let differenceSum = 0, differenceCount = 0, maxDifference = 0;
  for (const p of out) {
    if (finite(p.rawElevation) && finite(p.processedElevation)) {
      const delta = Math.abs(p.processedElevation - p.rawElevation); differenceSum += delta; differenceCount++; maxDifference = Math.max(maxDifference, delta);
      if (delta > 0.005 && p.elevationSource === 'source') p.elevationSource = `${mode}-processing`;
    }
    p.elevation = finite(p.processedElevation) ? p.processedElevation : null;
  }
  const stats = profileStats(out, 'processedElevation'), rawStats = profileStats(out, 'rawElevation');
  if (interpolated) warnings.push(`${interpolated} sample${interpolated === 1 ? '' : 's'} linearly interpolated across short gaps ≤ ${maxGap} m and explicitly marked approximate.`);
  if (openGapCount) warnings.push(`${openGapCount} sample${openGapCount === 1 ? '' : 's'} still lack elevation. Enable retrieval or provide a complete elevation source; long gaps were not invented.`);
  if (mode !== 'raw') warnings.push(`${mode === 'gameplay' ? 'Gameplay Optimized' : 'Road-Surface Smoothing'} changed the source profile; original elevations remain in geographic.samples[].rawElevation.`);
  return { samples: out, stats, rawStats, warnings, spikes, interpolated, openGapCount, corrected, difference: { max: maxDifference, mean: differenceCount ? differenceSum / differenceCount : 0, adjusted: corrected } };
}

export function stationsFromSamples(samples, projected, options = {}) {
  if (samples.some(p => !finite(p.elevation))) throw Error('Elevation coverage is incomplete. Long gaps and missing endpoints are never silently invented.');
  const spacing = clamp(+options.spacing || 1.5, 0.75, 10), length = projected.length, originElevation = samples[0].elevation;
  const count = Math.ceil(length / spacing), route = [];
  let sampleIndex = 0, lastHeading = null;
  const first = projected.points[0], last = projected.points.at(-1), closed = Math.hypot(last.x - first.x, last.z - first.z) < Math.max(1, spacing * 2);
  for (let i = 0; i <= count; i++) {
    const s = i === count ? length : Math.min(length, i * spacing);
    while (sampleIndex < samples.length - 2 && samples[sampleIndex + 1].s < s) sampleIndex++;
    const a = samples[sampleIndex], b = samples[Math.min(samples.length - 1, sampleIndex + 1)];
    const t = clamp((s - a.s) / Math.max(1e-8, b.s - a.s), 0, 1), location = locateProjected(projected.points, s), xy = projected.projection.project(location.lon, location.lat);
    const pa = projected.projection.project(a.lon, a.lat), pb = projected.projection.project(b.lon, b.lat);
    let h = Math.atan2(pb.x - pa.x, pb.z - pa.z);
    if (lastHeading !== null) {
      while (h - lastHeading > Math.PI) h -= Math.PI * 2;
      while (h - lastHeading < -Math.PI) h += Math.PI * 2;
    }
    const elevation = a.elevation + (b.elevation - a.elevation) * t;
    route.push({ x: xy.x, y: elevation - originElevation, z: xy.z, h, s, bank: 0, wallL: 0, wallR: 0, geoLon: location.lon, geoLat: location.lat, elevation, elevationStatus: (t < .5 ? a : b).elevationSource || 'provider', approximate: Boolean((t < .5 ? a : b).approximate) });
    lastHeading = h;
  }
  if (closed) {
    const end = route.at(-1); end.x = route[0].x; end.z = route[0].z;
    if (Math.abs(end.elevation - route[0].elevation) < 0.5) { end.y = route[0].y; end.elevation = route[0].elevation; }
  }
  for (let i = 0; i < route.length; i++) {
    if (!options.banking) break;
    const a = route[Math.max(0, i - 2)], b = route[Math.min(route.length - 1, i + 2)];
    let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    route[i].bank = clamp(dh / Math.max(1, b.s - a.s) * 4, -0.1, 0.1);
  }
  return { route, closed, originElevation };
}

export function classifySections(route, closed = false) {
  if (route.length < 2) return [];
  const kinds = new Array(route.length - 1).fill('STRAIGHT'), total = route.at(-1).s;
  const at = s => {
    let lo = 0, hi = route.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (route[m].s <= s) lo = m; else hi = m; }
    return route[lo];
  };
  for (let i = 0; i < kinds.length; i++) {
    const p = route[i], before = at(Math.max(0, p.s - 22.5)), after = at(Math.min(total, p.s + 45));
    let turn = after.h - before.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const a = route[Math.max(0, i - 4)], b = route[Math.min(route.length - 1, i + 5)];
    let localTurn = b.h - a.h; localTurn = Math.atan2(Math.sin(localTurn), Math.cos(localTurn));
    const curvature = localTurn / Math.max(1, b.s - a.s);
    const signBefore = route[Math.max(0, i - 8)].h - route[Math.max(0, i - 12)].h;
    const signAfter = route[Math.min(route.length - 1, i + 12)].h - route[Math.min(route.length - 1, i + 8)].h;
    const changing = signBefore * signAfter < -0.002;
    let wideTurn = at(Math.min(total, p.s + 60)).h - at(Math.max(0, p.s - 60)).h;
    wideTurn = Math.atan2(Math.sin(wideTurn), Math.cos(wideTurn));
    const tightHairpin = Math.abs(turn) > 100 * DEG && after.s - before.s < 85;
    const connectedHairpin = Math.abs(wideTurn) > 140 * DEG;
    if (tightHairpin || connectedHairpin) kinds[i] = 'HAIRPIN';
    else if (changing && Math.abs(curvature) > 0.002) kinds[i] = 'COMPOUND';
    else if (Math.abs(curvature) >= 0.002) kinds[i] = 'SWEEPER';
  }
  const runs = [];
  for (let i = 0; i < kinds.length;) {
    const kind = kinds[i], start = route[i].s; let end = i + 1;
    while (end < kinds.length && kinds[end] === kind) end++;
    runs.push({ kind, start, end: route[end].s, turn: (route[end].h - route[i].h) / DEG }); i = end;
  }
  for (let i = 1; i < runs.length - 1; i++) if (runs[i].end - runs[i].start < 8 && runs[i - 1].kind === runs[i + 1].kind) { runs[i - 1].end = runs[i + 1].end; runs[i - 1].turn += runs[i].turn + runs[i + 1].turn; runs.splice(i, 2); i--; }
  return runs;
}

export function reversePath(path) {
  return { ...path, coordinates: [...path.coordinates].reverse().map((p, i) => Array.isArray(p) ? [...p] : { ...p, sourceIndex: i }) };
}

export function trimPath(path, start = 0, end = null) {
  const projected = projectPath(path), a = clamp(+start || 0, 0, projected.length), b = clamp(end === null ? projected.length : +end, 0, projected.length);
  if (b - a < 2) throw Error('The selected route section must be at least 2 m long.');
  const points = [];
  const locate = s => {
    const p = locateProjected(projected.points, s), elevation = interpolateSourceElevation(projected.points, s);
    return [p.lon, p.lat, ...(elevation === null ? [] : [elevation])];
  };
  points.push(locate(a));
  for (const p of projected.points) if (p.s > a + 0.01 && p.s < b - 0.01) points.push([p.lon, p.lat, ...(p.elevation === null ? [] : [p.elevation])]);
  points.push(locate(b));
  return { ...path, coordinates: points, name: path.name, trim: { start: a, end: b } };
}

function interpolateSourceElevation(points, s) {
  let i = 0; while (i < points.length - 2 && points[i + 1].s < s) i++;
  const a = points[i], b = points[i + 1], t = clamp((s - a.s) / Math.max(1e-9, b.s - a.s), 0, 1);
  return finite(a.elevation) && finite(b.elevation) ? a.elevation + (b.elevation - a.elevation) * t : null;
}

export function makeGeographicMetadata(projected, processed, options, providerInfo = {}) {
  const originElevation = processed.samples[0]?.elevation ?? 0;
  return {
    version: GEO_VERSION, crs: 'EPSG:4326 / WGS84', projection: 'WGS84 geodetic → ECEF → local East-North-Up',
    axes: { x: 'local east (m)', y: 'elevation relative to origin (m)', z: 'local north (m)', forward: '(sin(h),0,cos(h))' },
    origin: { longitude: projected.projection.origin.lon, latitude: projected.projection.origin.lat, elevation: originElevation },
    sourceName: options.sourceName, sourceFormat: projected.format, sourceCoordinateCount: projected.sourceCoordinates.length,
    sourceCoordinates: projected.sourceCoordinates, duplicateCoordinatesRemoved: projected.duplicates,
    pathIndex: options.pathIndex || 0, structure: projected.structure || null,
    samples: processed.samples.map(p => ({ lon: p.lon, lat: p.lat, s: p.s, elevation: p.elevation, rawElevation: p.rawElevation, source: p.elevationSource, approximate: Boolean(p.approximate), kind: p.kind, resolution: p.resolution ?? null, dataset: p.dataset || providerInfo.dataset || null })),
    stats: { ...processed.stats, length: projected.length, raw: processed.rawStats, sourceCoordinates: projected.sourceCoordinates.length },
    processing: { mode: options.mode || 'raw', samplingInterval: +options.interval || 90, stationSpacing: +options.spacing || 1.5, maxInterpolationGap: +options.maxGap || 120, maxGameplayGradePercent: +options.maxGrade || 18, banking: Boolean(options.banking), reversed: Boolean(options.reversed), trim: options.trim || null },
    provider: providerInfo, attribution: providerInfo.attribution ? [providerInfo.attribution] : [],
    retrieval: providerInfo.retrieval || null, warnings: processed.warnings, spikes: processed.spikes,
    difference: processed.difference, interpolatedSamples: processed.interpolated, missingSamples: processed.openGapCount,
    enriched: processed.openGapCount === 0, createdAt: new Date().toISOString()
  };
}

export function routeToGeoJSON(route, geographic, extra = {}) {
  if (!geographic || !route.every(p => finite(p.geoLon) && finite(p.geoLat) && finite(p.elevation))) throw Error('Geographic coordinates are unavailable for this route. Export native Route JSON instead.');
  return {
    type: 'FeatureCollection', name: extra.sourceName || geographic.sourceName || 'TOUGE Works route',
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    features: [{ type: 'Feature', properties: { format: 'touge-geographic-route', version: GEO_VERSION, units: 'meters', elevation: 'meters', coordinateOrder: 'longitude,latitude,elevation', source: geographic.sourceName, provider: geographic.provider, attribution: geographic.attribution, processing: geographic.processing, stats: geographic.stats, origin: geographic.origin, ...extra }, geometry: { type: 'LineString', coordinates: route.map(p => [p.geoLon, p.geoLat, p.elevation]) } }]
  };
}

export function routeToGPX(route, geographic, name = 'TOUGE Works route') {
  if (!geographic || !route.every(p => finite(p.geoLon) && finite(p.geoLat) && finite(p.elevation))) throw Error('Geographic coordinates are unavailable for this route. Export native Route JSON instead.');
  const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const points = route.map(p => `      <trkpt lat="${p.geoLat.toFixed(8)}" lon="${p.geoLon.toFixed(8)}"><ele>${p.elevation.toFixed(3)}</ele><extensions><touge:s>${p.s.toFixed(3)}</touge:s><touge:approximate>${p.approximate ? 'true' : 'false'}</touge:approximate></extensions></trkpt>`).join('\n');
  const attribution = escape((geographic.attribution || []).join(' | '));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="TOUGE Works" xmlns="http://www.topografix.com/GPX/1/1" xmlns:touge="https://touge.works/ns/1">\n  <metadata><name>${escape(name)}</name><desc>${attribution}</desc></metadata>\n  <trk><name>${escape(name)}</name><trkseg>\n${points}\n  </trkseg></trk>\n</gpx>\n`;
}
