// Mod catalog: the 6 bolt-ons (all equipped on all 3 cars — no shop).
//
// Mounts are the file's OWN staged transforms: each mod node in the v2 file is
// already placed exactly where the author wants it on the car (the 9 owner
// ref renders ARE this staged layout). We capture position/quaternion/scale
// straight off the loaded GLB once, then replay them onto every clone — no
// panel-frame decomposition, so nothing can drift (that old path is what had
// put the spoiler in the wrong spot). Two hand fixes vs the file, to match
// the owner's refs: spoiler + tow hook were staged off-center, so their
// Car-space X is forced to 0 (Car rot is about X, so X stays lateral).
// Scales are the author's own — never touched.
//
// The showroom (src/models/showroom.glb) stages the owner's own parts
// displays as pure decoration (nothing for sale).
// NOTE: def.node is the display name under the file's `Car` node.
export const LEVIN_MODS = [
  { id: 'splitterF', node: 'Front-Splitter', label: 'SPLITTER·F', price: 1500, desc: 'Full-width carbon splitter' },
  { id: 'splitterR', node: 'Rear-Splitter', label: 'SPLITTER·R', price: 1500, desc: 'Rear diffuser fins' },
  { id: 'exhaust', node: 'Exhaust', label: 'EXHAUST', price: 2500, desc: 'Dual tips, pops on lift-off' },
  { id: 'spoiler', node: 'Spoiler', label: 'SPOILER', price: 3000, desc: 'White trunk wing' },
  { id: 'tow', node: 'Tow_hook', label: 'TOW HOOK', price: 500, desc: 'Red bumper hook' },
  { id: 'turbos', node: 'Twin-Turbos', label: 'TWIN-TURBOS', price: 4500, desc: 'Exposed red-filter twins' },
];

// New players and veterans alike run everything equipped (see main.js boot).
export const LEVIN_DEFAULTS = { splitterF: false, splitterR: false, exhaust: false, spoiler: false, tow: false, turbos: false };

// Staged transforms captured off the v2 file (Car-space). Keyed by mod node.
const staged = new Map();

// The v2 source file carries authoring aids inside the mod nodes (Mount_*
// locator groups + lbl_* 3D label meshes). They must never render in the
// game — stripped on mount.
function stripAuthoringAids(root) {
  const dead = [];
  root.traverse((o) => {
    if (o !== root && (/^Mount_/i.test(o.name) || /^lbl_/i.test(o.name))) dead.push(o);
  });
  for (const d of dead) {
    if (d.parent) d.parent.remove(d);
    d.traverse((o) => { if (o.isMesh) { try { o.geometry.dispose(); } catch {} } });
  }
}

// Call once with the loaded levin-car.glb scene. Records each mod's staged
// local transform (they are direct children of the file's Car node).
export function captureCarStaged(carScene) {
  if (!carScene || staged.size) return;
  for (const def of LEVIN_MODS) {
    const mod = carScene.getObjectByName(def.node);
    if (!mod) continue;
    staged.set(def.node, {
      pos: mod.position.clone(),
      quat: mod.quaternion.clone(),
      scl: mod.scale.clone(),
    });
  }
}

function applyStaged(node, def) {
  const s = staged.get(def.node);
  if (s) {
    node.position.copy(s.pos);
    node.quaternion.copy(s.quat);
    node.scale.copy(s.scl);
  }
  // centering fix: the tow hook's geometry is centered on its node origin but
  // staged 1.1 off-center, so its Car-space X is forced to 0 (Car rot is
  // about X, so X stays lateral). The spoiler is the opposite case: its node
  // origin sits 1.5 off-center while the wing geometry is already centered,
  // so it replays verbatim — forcing x=0 is what knocked it sideways.
  if (def.id === 'tow') node.position.x = 0;
}

// Mount every mod as a direct child of the target Car node (same parenting
// as the staged file, so placement is exact), visibility from state
// ({modId: bool} equipped, missing = off). Geometry is always CLONED out of
// modSource (the loaded car GLB) — the garage path and the drive path both
// clone, nothing is ever moved out of a loaded file.
export function mountLevinMods(carNode, state, modSource) {
  const refs = {};
  if (!carNode || !modSource) return refs;
  for (const def of LEVIN_MODS) {
    const mod = modSource.getObjectByName(def.node);
    if (!mod) continue;
    const node = mod.clone(true);
    stripAuthoringAids(node);
    carNode.add(node);
    applyStaged(node, def);
    node.visible = !!state && state[def.id] === true;
    refs[def.id] = node;
  }
  return refs;
}

export function setLevinModsVisible(refs, state) {
  if (!refs) return;
  for (const def of LEVIN_MODS) {
    const mod = refs[def.id];
    if (mod) mod.visible = !!state && state[def.id] === true;
  }
}
