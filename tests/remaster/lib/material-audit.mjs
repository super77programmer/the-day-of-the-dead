import * as T from 'three';

// Materials audit for the remaster. Walks every visible mesh in the built scenes and reports:
//  - untextured surfaces: thin, wide meshes (walls, floors, ceilings, panels) with no map or bump map
//  - untextured props: meshes with a large footprint (>= 0.5 m) and a flat colour only
//  - texture hygiene: power-of-two sizes, mipmapped filters, bounded unique texture count
// Exempt by design: unlit (MeshBasicMaterial), transparent, emissive-dominant (lamps, flames,
// glass glow), sprites, points, and authored ShaderMaterial surfaces (they generate their own pattern). Those are not surfaces that can carry a brick or grain texture.

const SURFACE_THIN = 0.35;   // metres: a wall or floor slab is at most this thick
const SURFACE_WIDE = 1.0;    // metres: and at least this wide in its other two dimensions
const PROP_MIN = 0.5;        // metres: a prop's largest dimension must reach this to count
/** School-PC authored texture memory upper bound (specialist-notes/school-pc.md). */
export const TEXTURE_MEMORY_BUDGET_MIB = 24;

function isPowerOfTwo(n) { return Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0; }

function exempt(material) {
  if (!material) return true;
  if (material.type === 'MeshBasicMaterial' || material.type === 'SpriteMaterial' || material.type === 'PointsMaterial') return true;
  // Authored shaders (facades with window patterns, skies, glows) are judged by their own procedural code.
  if (material.type === 'ShaderMaterial' || material.type === 'RawShaderMaterial') return true;
  if (material.transparent) return true;
  const e = material.emissive;
  if (e && e.getHex && e.getHex() !== 0 && (material.emissiveIntensity ?? 1) >= 0.2) return true;
  return false;
}

function hasTexture(material) {
  return Boolean(material && (material.map || material.bumpMap || material.normalMap));
}

/** Returns the sorted world-space dimensions [thin, mid, big] of a mesh or instance matrix. */
function dimensions(geometry, matrix) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const size = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z];
  const e = matrix.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
  return [size[0] * sx, size[1] * sy, size[2] * sz].sort((a, b) => a - b);
}

function materialsOf(object) { return Array.isArray(object.material) ? object.material : [object.material]; }

/** Unique image sources, mapped to one representative texture. Clones share a source (one GPU upload). */
function uniqueTextures(root) {
  const out = new Map();
  root.traverse(object => {
    for (const m of materialsOf(object)) {
      if (!m) continue;
      for (const key of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) {
        const t = m[key];
        if (t && !out.has(t.source)) out.set(t.source, t);
      }
    }
  });
  return out;
}

/**
 * Audits one realm. Returns defects (one row per mesh and rule), plus texture hygiene findings.
 * `realm` is a label such as 'street' or 'afterlife' that is copied into each defect row.
 */
export function auditRealm(realm, root) {
  root.updateMatrixWorld(true);
  const defects = [];
  let meshes = 0, textured = 0, flat = 0, exemptCount = 0;
  const tmp = new T.Matrix4();
  root.traverse(object => {
    if (!object.isMesh || !object.visible) return;
    const geometry = object.geometry;
    const mats = materialsOf(object);
    if (!geometry) return;
    if (object.isInstancedMesh) {
      // One row per batch (one draw call), counting how many instances fail the rule.
      const count = object.count;
      const batch = [];
      for (let i = 0; i < count; i++) {
        object.getMatrixAt(i, tmp);
        tmp.premultiply(object.matrixWorld);
        const dims = dimensions(geometry, tmp);
        batch.push(dims);
        meshes++;
      }
      // Judge the batch by its largest instance footprint.
      batch.sort((a, b) => b[2] - a[2]);
      if (batch.length) classify(realm, object, mats, batch[0], defects, ` ×${batch.length} instances`, true);
      return;
    }
    meshes++;
    const dims = dimensions(geometry, object.matrixWorld);
    classify(realm, object, mats, dims, defects, '');
  });
  const textures = uniqueTextures(root);
  let unmeasured = 0;
  for (const t of textures.values()) {
    const img = t.image;
    const w = img?.width ?? 0, h = img?.height ?? 0;
    if (!w || !h) { unmeasured++; continue; }
    if (!isPowerOfTwo(w) || !isPowerOfTwo(h)) defects.push({realm, rule: 'texture not power of two', object: t.name || t.uuid, detail: `${w}x${h}`});
    if (t.generateMipmaps === false || t.minFilter === T.NearestFilter || t.minFilter === T.LinearFilter) {
      defects.push({realm, rule: 'texture without mipmaps', object: t.name || t.uuid, detail: `minFilter ${t.minFilter}`});
    }
  }
  let bytes = 0;
  for (const t of textures.values()) {
    const w = t.image?.width ?? 0, h = t.image?.height ?? 0;
    // Mipmapped textures add one third on top of the base level.
    if (w && h) bytes += w * h * 4 * (t.generateMipmaps === false ? 1 : 4 / 3);
  }
  const mib = bytes / 1048576;
  if (mib > TEXTURE_MEMORY_BUDGET_MIB) defects.push({realm, rule: 'texture memory over budget', object: 'scene', detail: `${mib.toFixed(1)} MiB > ${TEXTURE_MEMORY_BUDGET_MIB} MiB`});
  return {realm, defects, meshes, textured, flat, exempt: exemptCount, textures: textures.size, unmeasured, mib};

  function classify(realmName, object, mats, dims, out, suffix, batched = false) {
    const [thin, mid, big] = dims;
    const isSurface = thin <= SURFACE_THIN && mid >= SURFACE_WIDE && big >= SURFACE_WIDE;
    const isProp = !isSurface && big >= PROP_MIN;
    for (const m of mats) {
      if (exempt(m)) { exemptCount++; continue; }
      if (hasTexture(m)) { textured++; continue; }
      flat++;
      const label = (object.name || object.type) + (batched ? ' [batch]' : '');
      if (isSurface) out.push({realm: realmName, rule: 'untextured surface', object: label + suffix, detail: `${m.type} ${m.color?.getHexString?.() ?? ''} ${dims.map(d => d.toFixed(2)).join('x')} m`});
      else if (isProp) out.push({realm: realmName, rule: 'untextured prop', object: label + suffix, detail: `${m.type} ${m.color?.getHexString?.() ?? ''} ${dims.map(d => d.toFixed(2)).join('x')} m`});
    }
  }
}

/** Audits every realm in the world and returns a combined report. */
export function auditWorld(parts) {
  const reports = [auditRealm('street', parts.scene), auditRealm('afterlife', parts.afterlife), auditRealm('home-interiors', parts.interiors)];
  const defects = reports.flatMap(r => r.defects);
  const byRule = {};
  for (const d of defects) byRule[d.rule] = (byRule[d.rule] ?? 0) + 1;
  return {reports, defects, byRule, total: defects.length};
}

export function formatTable(report) {
  const lines = ['realm            | meshes | textured | flat | sources | tex MiB | defects'];
  for (const r of report.reports) {
    lines.push(`${r.realm.padEnd(16)} | ${String(r.meshes).padStart(6)} | ${String(r.textured).padStart(8)} | ${String(r.flat).padStart(4)} | ${String(r.textures).padStart(7)} | ${r.mib.toFixed(1).padStart(7)} | ${String(r.defects.length).padStart(7)}`);
  }
  lines.push('', 'defect rule                    | count');
  for (const [rule, n] of Object.entries(report.byRule)) lines.push(`${rule.padEnd(29)} | ${n}`);
  lines.push(`TOTAL DEFECTS: ${report.total}`);
  return lines.join('\n');
}
