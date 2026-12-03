import * as T from 'three';

/** Canonical preview sizes the remaster must hold at. */
export const VIEW_SIZES = {
  '1366x768': { width: 1366, height: 768 },
  '1920x1080': { width: 1920, height: 1080 },
};

/** A defect found while auditing one view. */
export class RemasterDefect {
  constructor({ kind, mesh, severity, detail } = {}) {
    this.kind = kind;
    this.mesh = mesh && mesh.name ? mesh.name : '(unnamed)';
    this.severity = severity ?? 'error';
    this.detail = detail ?? '';
  }
}

/** Distance from camera to a mesh's world bounding box (0 if camera inside). */
export function meshDistance(mesh, camera) {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return 0;
  return box.distanceToPoint(camera.position);
}

/** Projected screen coverage of a mesh's world bounding box (0..1 of viewport). */
export function screenCoverage(mesh, camera, width, height) {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return 0;
  const camInv = new T.Matrix4().copy(camera.matrixWorld).invert();
  const min = box.min, max = box.max;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let anyFront = false;
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        const cs = new T.Vector3(x, y, z).applyMatrix4(camInv);
        if (cs.z >= 0) continue; // camera looks down -Z; skip corners behind the camera
        anyFront = true;
        const p = new T.Vector3(cs.x, cs.y, cs.z).project(camera);
        const sx = (p.x * 0.5 + 0.5) * width;
        const sy = (0.5 - p.y * 0.5) * height;
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
      }
    }
  }
  if (!anyFront) return 0;
  const w = maxX - minX, h = maxY - minY;
  return Math.max(0, w * h) / (width * height);
}

/** True when the material reads as fully opaque. */
export function isOpaque(mat) {
  return !mat.transparent || mat.opacity >= 0.999;
}

/** True when the material (or any material in an array) carries a texture map. */
export function hasTexture(mat) {
  const mats = Array.isArray(mat) ? mat : [mat];
  return mats.some((m) => !!m.map);
}

/** Face count of a geometry. */
export function faceCount(geo) {
  if (geo.index) return geo.index.count / 3;
  const pos = geo.attributes.position;
  return pos ? pos.count / 3 : 0;
}

/** Is a mesh a wall/floor/ceiling slab or a long thin architectural element
 *  (joist, beam, pier, lintel)? Thin in at least one axis, long in another. */
export function isSlab(mesh) {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return false;
  const size = new T.Vector3();
  box.getSize(size);
  const s = [size.x, size.y, size.z].sort((a, b) => a - b);
  return s[0] < 0.45 && s[2] > 1.0;
}

/** Is a mesh a plain unmodelled box used as a prop (BoxGeometry prop)?
 *
 * Only furniture/decor scale boxes count: tiny trim (candle wicks, frame
 * moulding, plate rims, candle flames) is decorative detail, not a modelled
 * prop. Walls/floors/ceilings are slabs and are checked separately. */
export function isPlainBoxProp(mesh) {
  if (isSlab(mesh)) return false;
  if (mesh.geometry.type !== 'BoxGeometry') return false;
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return false;
  const size = new T.Vector3();
  box.getSize(size);
  const volume = size.x * size.y * size.z;
  const maxDim = Math.max(size.x, size.y, size.z);
  return volume > 0.001 || maxDim > 0.3;
}

/** Audit one built scene at one aspect. Returns stats + defects. */
export function auditScene(scene, camera, width, height, { name = 'view' } = {}) {
  scene.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const stats = {
    meshes: 0, faces: 0, textured: 0, untextured: 0,
    slabs: 0, flatSlabs: 0, props: 0, plainBoxProps: 0,
    lights: 0, shadowLights: 0,
    castShadowMeshes: 0, receiveShadowMeshes: 0,
    nearOpaque: 0, overCoverage: 0,
    floorArea: 0, propsPerSqm: 0,
  };
  const defects = [];
  const meshes = [], lights = [];

  scene.traverse((o) => {
    if (o instanceof T.Mesh) meshes.push(o);
    else if (o instanceof T.Light) lights.push(o);
  });

  let floorArea = 0;
  for (const mesh of meshes) {
    stats.meshes++;
    stats.faces += faceCount(mesh.geometry);

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const textured = mats.some(hasTexture);
    if (textured) stats.textured++; else stats.untextured++;

    if (mesh.castShadow) stats.castShadowMeshes++;
    if (mesh.receiveShadow) stats.receiveShadowMeshes++;

    const box = new T.Box3().setFromObject(mesh);
    const slab = isSlab(mesh);
    if (slab) {
      stats.slabs++;
      const size = new T.Vector3();
      box.getSize(size);
      // Floor-like slabs are thin in Y; accumulate their footprint.
      if (size.y < 0.45 && size.x > 1.5 && size.z > 1.5) floorArea += size.x * size.z;
      if (!textured) {
        stats.flatSlabs++;
        defects.push(new RemasterDefect({
          kind: 'flat-slab', mesh, severity: 'error',
          detail: 'wall/floor/ceiling slab has no texture map (flat colour)',
        }));
      }
    } else {
      stats.props++;
      if (isPlainBoxProp(mesh)) {
        stats.plainBoxProps++;
        defects.push(new RemasterDefect({
          kind: 'plain-box-prop', mesh, severity: 'error',
          detail: 'plain box used where a modelled prop belongs',
        }));
      }
    }

    const dist = box.distanceToPoint(camera.position);
    const opaque = mats.every(isOpaque);
    if (dist < 1.0 && opaque) {
      stats.nearOpaque++;
      defects.push(new RemasterDefect({
        kind: 'near-opaque', mesh, severity: 'error',
        detail: `opaque mesh within 1 m of camera (${dist.toFixed(2)} m)`,
      }));
    }
    const cov = screenCoverage(mesh, camera, width, height);
    if (cov > 0.15) {
      stats.overCoverage++;
      defects.push(new RemasterDefect({
        kind: 'over-coverage', mesh, severity: 'error',
        detail: `mesh covers ${(cov * 100).toFixed(1)}% of viewport`,
      }));
    }
  }

  for (const light of lights) {
    stats.lights++;
    if (light.castShadow) stats.shadowLights++;
  }

  stats.floorArea = floorArea;
  stats.propsPerSqm = floorArea > 0 ? stats.props / floorArea : 0;

  return { name, width, height, aspect: width / height, stats, defects };
}

/** Print a human-readable defect table for one audit result. */
export function printAudit(result) {
  const { name, width, height, stats, defects } = result;
  console.log(`\n=== Remaster audit: ${name} (${width}x${height}) ===`);
  console.log(`meshes=${stats.meshes} faces=${Math.round(stats.faces)} textured=${stats.textured} untextured=${stats.untextured}`);
  console.log(`slabs=${stats.slabs} flatSlabs=${stats.flatSlabs} props=${stats.props} plainBoxProps=${stats.plainBoxProps}`);
  console.log(`floorArea=${stats.floorArea.toFixed(2)}m^2 propsPerSqm=${stats.propsPerSqm.toFixed(2)}`);
  console.log(`lights=${stats.lights} shadowLights=${stats.shadowLights} castShadowMeshes=${stats.castShadowMeshes} receiveShadowMeshes=${stats.receiveShadowMeshes}`);
  console.log(`nearOpaque=${stats.nearOpaque} overCoverage=${stats.overCoverage}`);
  if (defects.length === 0) {
    console.log('DEFECTS: none');
  } else {
    console.log(`DEFECTS (${defects.length}):`);
    for (const d of defects) {
      console.log(`  - [${d.severity}] ${d.kind}: ${d.mesh} — ${d.detail}`);
    }
  }
  return defects;
}
