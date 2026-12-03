import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cloneGeometry, ensureIndexed} from '../../world/objects';

/**
 * Small shared build helpers for the tx2 city-and-art lane.
 *
 * Everything in the taxi city is either merged static geometry or an
 * InstancedMesh; these helpers keep merges strict (indexed, uv-free, one
 * material each) and record which merged geometries the lane owns so
 * `createTaxiCity(...).dispose()` never frees a shared module cache.
 */

/** A tinted, transformed copy of a unit primitive, ready to merge. */
export function part(
  geometry: T.BufferGeometry,
  color: T.ColorRepresentation | null,
  x: number, y: number, z: number,
  sx = 1, sy = sx, sz = sx,
  rx = 0, ry = 0, rz = 0,
): T.BufferGeometry {
  const g = ensureIndexed(cloneGeometry(geometry));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  if (color !== null) {
    const tint = new T.Color(color);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tint.r;
      colors[i * 3 + 1] = tint.g;
      colors[i * 3 + 2] = tint.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
  }
  return g;
}

/** Merge vertex-coloured pieces into one geometry (uv-free, indexed). */
export function mergeParts(parts: T.BufferGeometry[], name: string): T.BufferGeometry {
  const list = parts.map(p => {
    ensureIndexed(p);
    p.deleteAttribute('uv');
    return p;
  });
  const merged = mergeGeometries(list, false);
  list.forEach(p => p.dispose());
  if (!merged) throw new Error(`tx2: ${name} did not merge`);
  merged.name = name;
  return merged;
}

/**
 * Merge every mesh under `group` by material (recursively), keeping the
 * original transforms baked in. Returns the merged meshes; any geometry they
 * carry was created here, so it goes into `owned` for disposal. Singleton
 * meshes keep their shared template geometry and are left untouched.
 */
export function mergeByMaterial(group: T.Group, owned: T.BufferGeometry[], name: string): T.Mesh[] {
  // Flatten nested groups first, baking their transforms into the meshes.
  group.updateMatrixWorld(true);
  const inverse = new T.Matrix4().copy(group.matrixWorld).invert();
  for (const child of [...group.children]) {
    if (child instanceof T.Mesh) continue;
    child.updateMatrixWorld(true);
    const movers: T.Mesh[] = [];
    child.traverse(o => {
      if (o instanceof T.Mesh) movers.push(o);
    });
    for (const m of movers) {
      const local = new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld);
      m.removeFromParent();
      local.decompose(m.position, m.quaternion, m.scale);
      group.add(m);
    }
    child.removeFromParent();
  }
  const merged: T.Mesh[] = [];
  const batches = new Map<T.Material, T.Mesh[]>();
  for (const child of group.children) {
    if (child instanceof T.Mesh && !Array.isArray(child.material)) {
      const list = batches.get(child.material) ?? [];
      list.push(child);
      batches.set(child.material, list);
    }
  }
  for (const [material, list] of batches) {
    if (list.length < 2) continue;
    const geos = list.map(m => {
      m.updateMatrix();
      return ensureIndexed(cloneGeometry(m.geometry).applyMatrix4(m.matrix));
    });
    const geo = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!geo) continue;
    list.forEach(m => group.remove(m));
    const result = new T.Mesh(geo, material);
    result.name = `${name} (${material.name || 'material'})`;
    result.castShadow = false;
    result.receiveShadow = true;
    geo.computeBoundingSphere();
    group.add(result);
    owned.push(geo);
    merged.push(result);
  }
  return merged;
}

/** Unit primitives reused across lane builders. */
export const unitBox = new T.BoxGeometry(1, 1, 1);
export const unitSphere = new T.SphereGeometry(1, 10, 8);
export const unitPetal = new T.SphereGeometry(1, 5, 3);
export const unitCylinder = new T.CylinderGeometry(1, 1, 1, 12);
export const unitCone = new T.ConeGeometry(1, 1, 8);
export const unitTorus = new T.TorusGeometry(1, 0.14, 6, 14);
/** Teardrop flame: small, unlit, reads as candlelight. */
export const unitFlame = (() => {
  const g = new T.SphereGeometry(1, 7, 6);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const taper = y > 0 ? Math.max(0.16, 1 - y * 0.62) : 1;
    pos.setXYZ(i, pos.getX(i) * taper, y > 0 ? y * 1.22 : y * 0.86, pos.getZ(i) * taper);
  }
  g.computeVertexNormals();
  return g;
})();
