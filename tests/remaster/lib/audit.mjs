// Character remaster audit. Works on real geometry: face features are found by testing the
// vertices of each head model in head-local space, near-camera coverage is projected from the
// same camera the player sees, and animation is proven by comparing transforms across time.
import * as T from 'three';

export const VIEWPORTS = [
  {name: '1366x768', width: 1366, height: 768},
  {name: '1920x1080', width: 1920, height: 1080},
];
export const NEAR_METRES = 1;
export const MAX_COVERAGE = 0.15;
export const MAX_DRAWS = {human: 14, crowd: 12};

// Feature regions in head-local metres, face pointing +z. Each one must hold real vertices.
const REGIONS = {
  eyeL: v => v.z > 0.095 && v.x <= -0.02 && v.x >= -0.075 && v.y > -0.012 && v.y < 0.036,
  eyeR: v => v.z > 0.095 && v.x >= 0.02 && v.x <= 0.075 && v.y > -0.012 && v.y < 0.036,
  browL: v => v.z > 0.09 && v.x <= -0.02 && v.x >= -0.08 && v.y > 0.04 && v.y < 0.065,
  browR: v => v.z > 0.09 && v.x >= 0.02 && v.x <= 0.08 && v.y > 0.04 && v.y < 0.065,
  nose: v => v.z > 0.112 && Math.abs(v.x) < 0.03 && v.y > -0.06 && v.y < 0.03,
  mouth: v => v.z > 0.1 && Math.abs(v.x) < 0.04 && v.y > -0.1 && v.y < -0.066,
  earL: v => v.x <= -0.11 && v.x >= -0.15 && Math.abs(v.y) < 0.05 && v.z > -0.03 && v.z < 0.02,
  earR: v => v.x >= 0.11 && v.x <= 0.15 && Math.abs(v.y) < 0.05 && v.z > -0.03 && v.z < 0.02,
};
const MIN_VERTICES = 4;

/** Counts the face features that exist in a head model. `head` is [{role, geometry}] in head-local space. */
export function faceFeatures(head) {
  const counts = Object.fromEntries(Object.keys(REGIONS).map(key => [key, 0]));
  let hairVertices = 0;
  const v = new T.Vector3();
  for (const {role, geometry} of head ?? []) {
    const pos = geometry.getAttribute('position');
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      for (const key in REGIONS) if (REGIONS[key](v)) counts[key]++;
      if (role === 'hair') hairVertices++;
    }
  }
  const has = key => counts[key] >= MIN_VERTICES;
  return {
    eyes: has('eyeL') && has('eyeR'),
    brows: has('browL') && has('browR'),
    nose: has('nose'),
    mouth: has('mouth'),
    ears: has('earL') && has('earR'),
    hair: hairVertices >= 60,
    detail: counts,
  };
}

/** Projects world-space points and returns the viewport fraction their bounding rectangle covers (clipped). */
function coverageOfPoints(points, camera) {
  if (!points.length) return 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const p = new T.Vector3();
  for (const world of points) {
    p.copy(world).applyMatrix4(camera.matrixWorldInverse);
    if (p.z > -camera.near) return 1; // a point behind the near plane fills the view edge to edge
    p.applyMatrix4(camera.projectionMatrix);
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const x0 = Math.max(-1, minX), x1 = Math.min(1, maxX), y0 = Math.max(-1, minY), y1 = Math.min(1, maxY);
  if (x1 <= x0 || y1 <= y0) return 0;
  return ((x1 - x0) / 2) * ((y1 - y0) / 2);
}

const tri = new T.Triangle();
/** The surface triangles of one mesh (in a given world matrix) that lie within NEAR_METRES of the camera. */
function nearTriangles(geometry, world, cam, out) {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const count = index ? index.count : position.count;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const vertex = i => new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(world);
  for (let i = 0; i < count; i += 3) {
    const ia = index ? index.getX(i) : i, ib = index ? index.getX(i + 1) : i + 1, ic = index ? index.getX(i + 2) : i + 2;
    a.fromBufferAttribute(position, ia).applyMatrix4(world);
    b.fromBufferAttribute(position, ib).applyMatrix4(world);
    c.fromBufferAttribute(position, ic).applyMatrix4(world);
    // Cheap reject: the whole triangle is more than NEAR_METRES from the camera.
    const minimum = Math.min(a.distanceTo(cam), b.distanceTo(cam), c.distanceTo(cam));
    if (minimum > NEAR_METRES + 0.6) continue;
    tri.set(a, b, c);
    const closest = tri.closestPointToPoint(cam, new T.Vector3());
    const distance = closest.distanceTo(cam);
    if (distance <= NEAR_METRES) out.push({distance, points: [a.clone(), b.clone(), c.clone()]});
  }
  void vertex;
  return out;
}

/**
 * Every opaque surface within NEAR_METRES of the camera. Distances are measured to triangles, not
 * to bounding boxes, so a large merged room shell is only "near" where its surface really is.
 * Coverage is the screen fraction of the near surfaces.
 */
export function nearOpaque(root, camera) {
  root.updateMatrixWorld(true);
  const cam = new T.Vector3();
  camera.getWorldPosition(cam);
  const found = [];
  const world = new T.Matrix4(), instance = new T.Matrix4();
  root.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    if (object.material.transparent || object.material.opacity < 1 || object.visible === false) return;
    if (!object.geometry.getAttribute('position')) return;
    const name = object.name || object.material.name || 'mesh';
    if (object instanceof T.InstancedMesh) {
      const sphere = object.geometry.boundingSphere ?? (object.geometry.computeBoundingSphere(), object.geometry.boundingSphere);
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, instance);
        world.multiplyMatrices(object.matrixWorld, instance);
        const centre = new T.Vector3().setFromMatrixPosition(world);
        const reach = (sphere?.radius ?? 1) * Math.max(1e-6, new T.Vector3().setFromMatrixScale(world).length() / Math.sqrt(3)) + NEAR_METRES;
        if (centre.distanceTo(cam) > reach) continue;
        const triangles = nearTriangles(object.geometry, world, cam, []);
        if (triangles.length) found.push({name, distance: Math.min(...triangles.map(t => t.distance)), coverage: coverageOfPoints(triangles.flatMap(t => t.points), camera)});
      }
      return;
    }
    const triangles = nearTriangles(object.geometry, object.matrixWorld, cam, []);
    if (triangles.length) found.push({name, distance: Math.min(...triangles.map(t => t.distance)), coverage: coverageOfPoints(triangles.flatMap(t => t.points), camera)});
  });
  return found;
}

/** Captures every local transform and instance matrix under a root, so animation can be proven. */
export function snapshotTransforms(root) {
  const out = [];
  root.traverse(object => {
    out.push(Float64Array.from(object.matrix.elements));
    if (object instanceof T.InstancedMesh) out.push(Float64Array.from(object.instanceMatrix.array));
  });
  return out;
}

export function animationChanged(before, after) {
  if (before.length !== after.length) return true;
  for (let i = 0; i < before.length; i++) {
    const a = before[i], b = after[i];
    for (let j = 0; j < a.length; j++) if (Math.abs(a[j] - b[j]) > 1e-6) return true;
  }
  return false;
}

/** Turns one character record into its defects. A record is one human or one instanced crowd family. */
export function recordDefects(record) {
  const defects = [];
  const f = faceFeatures(record.head);
  if (!record.head) defects.push('faceless: no sculpted head model');
  else {
    if (!f.eyes) defects.push('no eyes with pupils');
    if (!f.brows) defects.push('no brows');
    if (!f.nose) defects.push('no nose');
    if (!f.mouth) defects.push('no mouth');
    if (!f.ears) defects.push('no ears');
  }
  if (!f.hair) defects.push('no hair model');
  if (record.clothing.length < 2) defects.push('fewer than two clothing layers');
  if (record.plainBoxBody) defects.push('plain box body where a modelled body belongs');
  if (record.hands < 2) defects.push('no hands');
  if (record.shoes < 2) defects.push('no shoes');
  if (!record.animated) defects.push('no idle or activity animation');
  if (!record.contact) defects.push('no contact shadow');
  const limit = record.kind === 'human' ? MAX_DRAWS.human : MAX_DRAWS.crowd;
  if (record.drawCalls > limit) defects.push(`too many draw calls (${record.drawCalls} > ${limit})`);
  return defects;
}

/** The full evaluation of one view: per-record defects plus near-camera opaque meshes. */
export function evaluateView(view, records, camera, viewport) {
  const near = nearOpaque(view.root, camera);
  const nearDefects = near.filter(n => n.distance <= NEAR_METRES);
  const bigNear = near.filter(n => n.coverage > MAX_COVERAGE);
  // One row per family: records of the same family share a design, so their defects are counted once.
  const byFamily = new Map();
  for (const record of records) {
    const row = byFamily.get(record.family);
    if (row) {
      // Figures of one family share a design, but each figure is checked: defects are the union across them.
      row.count += record.count ?? 1;
      row.draws = Math.max(row.draws, record.drawCalls);
      for (const d of recordDefects(record)) if (!row.defects.includes(d)) row.defects.push(d);
    } else byFamily.set(record.family, {
      family: record.family,
      kind: record.kind,
      count: record.count ?? 1,
      features: faceFeatures(record.head),
      clothing: record.clothing.length,
      hands: record.hands,
      shoes: record.shoes,
      animated: record.animated,
      contact: record.contact,
      draws: record.drawCalls,
      defects: recordDefects(record),
    });
  }
  const rows = [...byFamily.values()];
  const viewDefects = [];
  if (nearDefects.length) viewDefects.push(`${nearDefects.length} opaque mesh(es) within 1 m of camera: ${nearDefects.slice(0, 3).map(n => n.name).join(', ')}`);
  if (bigNear.length) viewDefects.push(`${bigNear.length} opaque mesh(es) cover over 15% of the viewport`);
  return {
    view: view.id,
    label: view.label,
    viewport: viewport.name,
    nearCount: near.length,
    maxCoverage: near.reduce((m, n) => Math.max(m, n.coverage), 0),
    rows,
    viewDefects,
    defectCount: rows.reduce((n, r) => n + r.defects.length, 0) + viewDefects.length,
  };
}

export function cameraFor(view, viewport) {
  const camera = new T.PerspectiveCamera(55, viewport.width / viewport.height, 0.1, 400);
  camera.position.set(...view.camera.position);
  camera.lookAt(...view.camera.target);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}
