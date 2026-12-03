// Headless audit metrics for remastered rooms (lane 05). No GL: visibility is measured by ray-casting a
// grid of pixels through the default camera, so an object only counts for the pixels where it is the
// first thing the eye would see. Used by scripts/remaster/audit-lane-05.ts and tests/remaster/lane-05.
import * as T from 'three';

export type V3 = [number, number, number];

export const VIEWPORTS = [
  {name: '1366x768', w: 1366, h: 768},
  {name: '1920x1080', w: 1920, h: 1080},
] as const;

/** Thresholds. A failing value is a defect; the report prints the measured number next to the limit. */
export const LIMITS = {
  /** No opaque mesh may be closer than this to the camera (metres). */
  nearMetres: 1,
  /** No prop, furniture or character may cover more of the viewport than this (visible pixels / total). */
  coverage: 0.15,
  /** Props and furniture per square metre of floor. */
  propsPerM2: 0.5,
  /** Furniture taller than this (metres) is oversized unless it is a wardrobe or bookcase on a wall. */
  furnitureMaxHeight: 2.1,
  /** Horizontal extent limit for furniture (metres). Beds are exempt. */
  furnitureMaxSpan: 2.4,
  /** Draw-call budget (meshes) per room on the high and low tiers. */
  drawCalls: {high: 420, low: 260},
  /** Grid used for visibility. 160x90 maps to 16:9 for both viewports. */
  grid: {w: 160, h: 90},
} as const;

export type Kind = 'wall' | 'floor' | 'ceiling' | 'window' | 'doorway' | 'furniture' | 'prop' | 'decor' | 'character' | 'light' | 'unknown';

/** Architecture is measured against the near-clearance and texture rules but not the 15% rule: a wall fills the view by definition. */
export const ARCHITECTURE: ReadonlySet<Kind> = new Set<Kind>(['wall', 'floor', 'ceiling', 'window', 'doorway']);
const PROP_KINDS: ReadonlySet<Kind> = new Set<Kind>(['furniture', 'prop', 'decor']);

export interface AuditView {
  id: string;
  /** Room or home label shown in the table. */
  room: string;
  position: V3;
  target: V3;
  fov: number;
  near?: number;
  /** Journey stop the view was taken from, when relevant. */
  stop?: string;
}

export interface AuditScene {
  id: string;
  label: string;
  tier: 'high' | 'low' | 'current';
  root: T.Object3D;
  /** Floor footprint in world x/z, for props-per-m² and empty-corner checks. */
  footprint: {minX: number; maxX: number; minZ: number; maxZ: number};
  views: AuditView[];
}

export interface Defect {
  room: string;
  view: string;
  viewport: string;
  rule: string;
  object: string;
  detail: string;
}

export interface ObjectRecord {
  id: string;
  kind: Kind;
  /** Tagged or named object (a real prop, person or fixture), as opposed to an unnamed mesh. */
  named: boolean;
  owner: T.Object3D;
  meshes: T.Mesh[];
  opaque: T.Mesh[];
}

/** Names that are containers (a room, wall, floor, door…) rather than objects. */
const CONTAINER = /(room|hall|wall|floor|ceiling|garden|patio|doorway|door|kitchen|lounge|stair|playroom|bedroom|dining|study|landing|porch|facade|exterior)$/i;

/** Part names (face, hand, a held item, a contact point…). A part is never an object on its own. */
const PART = /^(face|blink|contact|hand|shoe|pelvis|head|neck|torso|arm|leg|hair|eye|brow|mouth|nose|ear|skin|cloth|sleeve|cuff|forearm|thigh|shin|trouser|skirt|stem|petal|leaf|blink)\b|\bheld\b|\bcontact$/i;

/**
 * Owner of a mesh: the tagged owner (userData.objectId) if any; otherwise the innermost named ancestor that is
 * neither a container (room, wall, floor, door…) nor a part (face, held item…). Unnamed meshes with no such
 * ancestor are their own object.
 */
export function ownerOf(mesh: T.Object3D): T.Object3D {
  // Start at the parent: a mesh's own name describes the part, never the object.
  for (let o: T.Object3D | null = mesh.parent; o; o = o.parent) {
    if (o.userData && typeof o.userData.objectId === 'string') return o;
    if (o.name && o.name !== 'scene' && !CONTAINER.test(o.name) && !PART.test(o.name)) return o;
  }
  return mesh;
}

const NAME_KIND: Array<[RegExp, Kind]> = [
  [/\bwall\b|wainscot|dado/i, 'wall'],
  [/\bfloor\b|\brug\b|carpet|floorboard/i, 'floor'],
  [/ceiling|beam/i, 'ceiling'],
  [/window|\bpane\b/i, 'window'],
  [/\bdoor/i, 'doorway'],
  [/^(seated |standing )?(family member|child|woman|man|friend|relative|companion|person|character|resident|mother|father|figure)\b/i, 'character'],
];
const ANCESTOR_KIND: Array<[RegExp, Kind]> = [
  [/wall$/i, 'wall'],
  [/floor$/i, 'floor'],
  [/ceiling$/i, 'ceiling'],
  [/window$/i, 'window'],
  [/door$|doorway$/i, 'doorway'],
];

/** Kind of an object: tagged kind first, then name, then ancestor names, then a thin-slab geometry fallback. */
export function kindOf(owner: T.Object3D, mesh?: T.Object3D): Kind {
  const tagged = owner.userData?.kind as Kind | undefined;
  if (tagged) return tagged;
  if (owner !== mesh) {
    for (const [re, k] of NAME_KIND) if (re.test(owner.name)) return k;
  }
  if (mesh) {
    for (let a: T.Object3D | null = mesh; a; a = a.parent) {
      if (a.userData?.objectId) break;
      for (const [re, k] of ANCESTOR_KIND) if (a.name && re.test(a.name)) return k;
    }
    if (owner === mesh && mesh.name === '') {
      const b = new T.Box3().setFromObject(mesh);
      const sz = b.getSize(new T.Vector3());
      const dims = [sz.x, sz.y, sz.z].sort((x, y) => x - y);
      if (dims[0] < 0.2 && dims[2] > 1.2) return 'wall';
    }
  }
  return 'unknown';
}

/** Kind for a mesh's object (exported for the unit tests). */
export function kindForMesh(mesh: T.Object3D): Kind {
  return kindOf(ownerOf(mesh), mesh);
}

/** Opaque = visible, not transparent, not a contact shadow or glow decal. */
export function isOpaque(mesh: T.Mesh): boolean {
  const m = mesh.material as T.Material;
  if (Array.isArray(m)) return false;
  if (m.transparent || (m as T.MeshStandardMaterial).opacity < 1) return false;
  if (mesh.name === 'contact-shadow' || mesh.name === 'glow') return false;
  return mesh.visible !== false;
}

/** Collects every mesh and its owner, grouped into objects. */
export function collectObjects(root: T.Object3D): Map<T.Object3D, ObjectRecord> {
  root.updateMatrixWorld(true);
  const map = new Map<T.Object3D, ObjectRecord>();
  root.traverse(o => {
    if (!(o as T.Mesh).isMesh) return;
    const mesh = o as T.Mesh;
    const owner = ownerOf(mesh);
    let rec = map.get(owner);
    if (!rec) {
      const tagged = typeof owner.userData?.objectId === 'string';
      const id = (owner.userData?.objectId as string | undefined) ?? (owner !== mesh ? owner.name : '') ?? mesh.name;
      rec = {id: id || mesh.name || 'unnamed mesh', kind: kindOf(owner, mesh), owner, meshes: [], opaque: [], named: tagged || owner !== mesh};
      map.set(owner, rec);
    }
    rec.meshes.push(mesh);
    if (isOpaque(mesh)) rec.opaque.push(mesh);
  });
  return map;
}

/** Projected visibility per object: first-hit ray casting over a grid of pixels. */
export function visibleCoverage(root: T.Object3D, view: AuditView, vp: {w: number; h: number}, records: Map<T.Object3D, ObjectRecord>): {byOwner: Map<T.Object3D, number>; flat: number} {
  const cam = new T.PerspectiveCamera(view.fov, vp.w / vp.h, view.near ?? 0.05, 300);
  cam.position.set(...view.position);
  cam.lookAt(...view.target);
  cam.updateMatrixWorld(true);
  const meshes: T.Mesh[] = [];
  const meshToOwner = new Map<T.Mesh, T.Object3D>();
  for (const rec of records.values()) for (const m of rec.opaque) {
    meshes.push(m);
    meshToOwner.set(m, rec.owner);
  }
  const counts = new Map<T.Object3D, number>();
  let flatHits = 0;
  const {w: gw, h: gh} = LIMITS.grid;
  const ray = new T.Raycaster();
  ray.near = view.near ?? 0.05;
  ray.far = 300;
  const ndc = new T.Vector2();
  let total = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    total++;
    ndc.set(((i + 0.5) / gw) * 2 - 1, ((j + 0.5) / gh) * 2 - 1);
    ray.setFromCamera(ndc, cam);
    const hits = ray.intersectObjects(meshes, false);
    if (hits.length === 0) continue;
    const hit = hits[0].object as T.Mesh;
    const owner = meshToOwner.get(hit)!;
    counts.set(owner, (counts.get(owner) ?? 0) + 1);
    if (flatMaterial(hit)) flatHits++;
  }
  const out = new Map<T.Object3D, number>();
  for (const [o, n] of counts) out.set(o, n / total);
  return {byOwner: out, flat: flatHits / total};
}

/** Minimum distance from the camera to any opaque mesh of an object (world space). */
export function nearestDistance(rec: ObjectRecord, at: V3): number {
  const p = new T.Vector3(...at);
  let best = Infinity;
  for (const m of rec.opaque) {
    const box = new T.Box3().setFromObject(m);
    if (box.isEmpty()) continue;
    best = Math.min(best, box.distanceToPoint(p));
  }
  return best;
}

/** True when the object or any descendant has a name matching the pattern. */
export function hasNamed(root: T.Object3D, re: RegExp): boolean {
  let found = false;
  root.traverse(o => {
    if (re.test(o.name)) found = true;
  });
  return found;
}

export function hasPart(rec: ObjectRecord, re: RegExp): boolean {
  return rec.meshes.some(m => re.test(m.name));
}

/** Face, hair and clothing: a character needs eyes, brows, nose, mouth (or the low-tier face decal), hair and clothing. */
export function characterDefects(rec: ObjectRecord): string[] {
  const out: string[] = [];
  const low = hasPart(rec, /^face-decal$/);
  // Builders that name a single face group (no separate eye or mouth parts) are judged on that group having features.
  const faceGroup = rec.owner.getObjectByName('face');
  const faceFeatures = faceGroup ? faceGroup.children.filter(c => (c as T.Mesh).isMesh).length : 0;
  if (!low && faceGroup && faceFeatures >= 3) {
    // The face group holds the features; accept it in place of named eye, brow, nose and mouth parts.
  } else if (!low) {
    if (!hasPart(rec, /^eye/)) out.push('no eyes');
    if (!hasPart(rec, /^pupil/)) out.push('no pupils');
    if (!hasPart(rec, /^brow/)) out.push('no brows');
    if (!hasPart(rec, /^nose/)) out.push('no nose');
    if (!hasPart(rec, /^mouth|^lip/)) out.push('no mouth');
  } else if (!rec.meshes.some(m => m.name === 'face-decal' && (m.material as T.MeshStandardMaterial).map)) {
    out.push('face decal has no texture');
  }
  if (!hasPart(rec, /hair/) && !hasNamed(rec.owner, /hair/i)) out.push('no hair');
  if (!hasPart(rec, /torso|top|shirt|tunic|dress|jacket|coat/)) out.push('no upper clothing');
  if (!hasPart(rec, /leg|trouser|skirt|dress|bottom|shoe/)) out.push('no lower clothing');
  return out;
}

/** Windows need a pane with light (emissive or glow), a view texture, and curtains. */
export function windowDefects(rec: ObjectRecord): string[] {
  const out: string[] = [];
  const pane = rec.meshes.find(m => m.name === 'pane');
  if (!pane) out.push('no pane');
  else {
    const mat = pane.material as T.MeshStandardMaterial;
    if (!(mat.map && (mat.emissive?.getHex?.() ?? 0) !== 0 && mat.emissiveIntensity > 0)) out.push('pane has no view and no light');
  }
  if (!rec.meshes.some(m => m.name === 'glow')) out.push('no glow');
  const curtains = rec.meshes.filter(m => /^curtain/.test(m.name)).length;
  if (curtains < 2) out.push(`curtains ${curtains}/2`);
  return out;
}

/** Plain box: a single box mesh that stands in for a modelled prop. */
export function isPlainBox(rec: ObjectRecord): boolean {
  if (rec.meshes.length !== 1) return false;
  const g = rec.meshes[0].geometry;
  return g.type === 'BoxGeometry' || g.userData?.box === true;
}

export function flatMaterial(m: T.Mesh): boolean {
  const mat = m.material as T.MeshStandardMaterial;
  return !Array.isArray(mat) && !mat.map && !(mat.emissiveMap);
}

export function spanOf(rec: ObjectRecord): {height: number; span: number} {
  const box = new T.Box3();
  for (const m of rec.opaque.length ? rec.opaque : rec.meshes) box.expandByObject(m);
  if (box.isEmpty()) return {height: 0, span: 0};
  const s = box.getSize(new T.Vector3());
  return {height: s.y, span: Math.max(s.x, s.z)};
}

export interface ViewResult {
  view: string;
  viewport: string;
  flatCoverage: number;
  coverageMax: number;
  coverageObject: string;
  nearestMetres: number;
  nearestObject: string;
  visibleObjects: number;
  defects: Defect[];
}

export interface RoomResult {
  id: string;
  label: string;
  tier: string;
  meshes: number;
  objects: number;
  props: number;
  floorM2: number;
  propsPerM2: number;
  characters: number;
  windows: number;
  texturedArch: number;
  untexturedArch: number;
  untexturedProps: number;
  shadowLights: number;
  pointLights: number;
  contactObjects: number;
  contactRequired: number;
  views: ViewResult[];
  defects: Defect[];
}

function push(list: Defect[], d: Omit<Defect, 'room' | 'view' | 'viewport'> & {view?: string; viewport?: string}, room: string, view = '—', viewport = 'all') {
  list.push({room, view: d.view ?? view, viewport: d.viewport ?? viewport, rule: d.rule, object: d.object, detail: d.detail});
}

/** Runs every rule for one scene: room-level rules once, view rules for each default camera and viewport. */
export function auditScene(scene: AuditScene): RoomResult {
  scene.root.updateMatrixWorld(true);
  const records = collectObjects(scene.root);
  const recs = [...records.values()];
  const defects: Defect[] = [];
  const room = scene.label;
  const fp = scene.footprint;
  const floorM2 = (fp.maxX - fp.minX) * (fp.maxZ - fp.minZ);

  // Room-level: textures, plain boxes, oversize, props per m², empty corners, windows, characters, contact shadows, draw calls.
  let texturedArch = 0, untexturedArch = 0, untexturedProps = 0, props = 0, characters = 0, windows = 0, contactRequired = 0, contactObjects = 0;
  for (const rec of recs) {
    const k = rec.kind;
    if (k === 'wall' || k === 'floor' || k === 'ceiling') {
      for (const m of rec.meshes) {
        if (flatMaterial(m)) {
          untexturedArch++;
          const col = ((m.material as T.MeshStandardMaterial).color?.getHexString?.() ?? '?');
          push(defects, {rule: 'architecture has a procedural texture', object: rec.id, detail: `${m.name || 'panel'} is a flat #${col}`}, room);
        } else texturedArch++;
      }
    }
    if (isProp(rec)) {
      props++;
      for (const m of rec.meshes) if (flatMaterial(m)) untexturedProps++;
      if (isPlainBox(rec)) push(defects, {rule: 'no plain box where a modelled prop belongs', object: rec.id, detail: 'single box mesh'}, room);
      const {height, span} = spanOf(rec);
      const bed = /bed/.test(rec.id) || (rec.owner.userData?.dims?.type === 'bed');
      if (k === 'furniture' && height > LIMITS.furnitureMaxHeight && !/wardrobe|bookcase|cabinet|shelf|sideboard|dresser/.test(rec.id)) push(defects, {rule: 'furniture is not oversized', object: rec.id, detail: `height ${height.toFixed(2)} m > ${LIMITS.furnitureMaxHeight}`}, room);
      if (k === 'furniture' && span > LIMITS.furnitureMaxSpan && !bed) push(defects, {rule: 'furniture is not oversized', object: rec.id, detail: `span ${span.toFixed(2)} m > ${LIMITS.furnitureMaxSpan}`}, room);
      if (k === 'furniture') {
        contactRequired++;
        if (rec.owner.userData?.contact || rec.meshes.some(m => m.name === 'contact-shadow')) contactObjects++;
        else push(defects, {rule: 'contact shadow under furniture', object: rec.id, detail: 'no contact shadow'}, room);
      }
    }
    if (k === 'character') {
      characters++;
      contactRequired++;
      if (rec.owner.userData?.contact || rec.meshes.some(m => m.name === 'contact-shadow')) contactObjects++;
      else push(defects, {rule: 'contact shadow under character', object: rec.id, detail: 'no contact shadow'}, room);
      for (const d of characterDefects(rec)) push(defects, {rule: 'character has face, hair and clothing', object: rec.id, detail: d}, room);
    }
    if (k === 'window') {
      windows++;
      for (const d of windowDefects(rec)) push(defects, {rule: 'window has light, view and curtains', object: rec.id, detail: d}, room);
    }
  }
  // Props per m² and empty corners (3x3 grid over the footprint).
  const propsPerM2 = floorM2 > 0 ? props / floorM2 : 0;
  if (propsPerM2 < LIMITS.propsPerM2) push(defects, {rule: 'props per m²', object: '—', detail: `${propsPerM2.toFixed(2)} < ${LIMITS.propsPerM2}`}, room);
  const cw = (fp.maxX - fp.minX) / 3, cd = (fp.maxZ - fp.minZ) / 3;
  for (let cx = 0; cx < 3; cx++) for (let cz = 0; cz < 3; cz++) {
    const x0 = fp.minX + cx * cw, z0 = fp.minZ + cz * cd;
    const has = recs.some(r => (isProp(r) || r.kind === 'character') && within(r.owner, x0, x0 + cw, z0, z0 + cd));
    if (!has) push(defects, {rule: 'no empty corners', object: `cell ${cx},${cz}`, detail: 'no prop, furniture or character origin in this third of the room'}, room);
  }
  // Shadow and light flags.
  let shadowLights = 0, pointLights = 0;
  scene.root.traverse(o => {
    if ((o as T.DirectionalLight).isDirectionalLight && (o as T.DirectionalLight).castShadow) shadowLights++;
    if ((o as T.PointLight).isPointLight) pointLights++;
  });
  if (scene.tier === 'high' && shadowLights < 1) push(defects, {rule: 'key light casts a shadow', object: '—', detail: 'no shadow-casting directional light on the high tier'}, room);
  if (scene.tier === 'low' && shadowLights > 0) push(defects, {rule: 'low tier casts no shadows', object: '—', detail: `${shadowLights} shadow light(s) on low tier`}, room);
  // Draw calls: total meshes in the room.
  let meshes = 0;
  scene.root.traverse(o => {
    if ((o as T.Mesh).isMesh) meshes++;
  });
  const budget = scene.tier === 'low' ? LIMITS.drawCalls.low : LIMITS.drawCalls.high;
  if (meshes > budget) push(defects, {rule: 'draw calls within budget', object: '—', detail: `${meshes} meshes > ${budget} (${scene.tier})`}, room);

  // View rules for each viewport.
  const views: ViewResult[] = [];
  for (const view of scene.views) {
    for (const vp of VIEWPORTS) {
      const {byOwner: cov, flat} = visibleCoverage(scene.root, view, vp, records);
      let covMax = 0, covObj = '—', nearest = Infinity, nearObj = '—', visible = 0;
      const vDefects: Defect[] = [];
      if (flat > LIMITS.coverage) push(vDefects, {rule: 'untextured surfaces cover no more than 15% of the viewport', object: 'flat surfaces', detail: `${(flat * 100).toFixed(1)}% > 15%`}, room, view.id, vp.name);
      for (const rec of recs) {
        const c = cov.get(rec.owner) ?? 0;
        if (c > 0) visible++;
        if (c > covMax && !ARCHITECTURE.has(rec.kind)) {
          covMax = c;
          covObj = rec.id;
        }
        if (!ARCHITECTURE.has(rec.kind) && c > LIMITS.coverage) push(vDefects, {rule: 'no object covers more than 15% of the viewport', object: rec.id, detail: `${(c * 100).toFixed(1)}% > 15%`}, room, view.id, vp.name);
        if (rec.opaque.length) {
          const d = nearestDistance(rec, view.position);
          if (d < nearest) {
            nearest = d;
            nearObj = rec.id;
          }
          if (d < LIMITS.nearMetres) push(vDefects, {rule: 'no opaque mesh within 1 m of the camera', object: rec.id, detail: `${d.toFixed(2)} m`}, room, view.id, vp.name);
        }
      }
      defects.push(...vDefects);
      views.push({view: view.id, viewport: vp.name, flatCoverage: flat, coverageMax: covMax, coverageObject: covObj, nearestMetres: nearest, nearestObject: nearObj, visibleObjects: visible, defects: vDefects});
    }
  }

  return {
    id: scene.id,
    label: scene.label,
    tier: scene.tier,
    meshes,
    objects: recs.length,
    props,
    floorM2,
    propsPerM2,
    characters,
    windows,
    texturedArch,
    untexturedArch,
    untexturedProps,
    shadowLights,
    pointLights,
    contactObjects,
    contactRequired,
    views,
    defects,
  };
}

/** A named object that is a prop (furniture, prop or decor), including named BEFORE objects of unknown kind. */
export function isProp(rec: ObjectRecord): boolean {
  return rec.named && (PROP_KINDS.has(rec.kind) || rec.kind === 'unknown');
}

/** True when the object's world bounding-box centre lies in the rectangle. */
function within(o: T.Object3D, x0: number, x1: number, z0: number, z1: number): boolean {
  const b = new T.Box3().setFromObject(o);
  if (b.isEmpty()) return false;
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  return cx >= x0 && cx < x1 && cz >= z0 && cz < z1;
}

export function defectRows(results: RoomResult[]): string[][] {
  const rows: string[][] = [['Room', 'View', 'Viewport', 'Rule', 'Object', 'Detail']];
  for (const r of results) for (const d of r.defects) rows.push([d.room, d.view, d.viewport, d.rule, d.object, d.detail]);
  return rows;
}
