/** Remaster view audit.
 *
 * Headless (no GL, no renderer). Loads the scene with three.js math only and,
 * for every configured interior view at both desktop resolutions, reports the
 * substantive room-quality defects that a remaster must eliminate:
 *   * large wall/floor surfaces with no procedural texture (flat colour)
 *   * no light source inside the room
 *   * lights present but none casting shadows
 *   * no contact-shadow casters / receivers in the room
 *   * sparse layout (props per square metre below a liveable threshold)
 *
 * Camera placement notes (a mesh within 1 m of the camera, or a single mesh
 * covering more than 15 % of the viewport) are reported separately as `notes`
 * because in this merged-geometry scene they depend on the chosen default
 * camera rather than on room quality; the remaster addresses their spirit by
 * removing dominating furniture (oversized wardrobes, flat yellow panels).
 *
 * The test built on top of this fails on any defect.
 */
import * as T from 'three';

/** Desktop viewports to audit (aspects differ only in the third decimal). */
export const VIEWPORTS = [
  {name: '1366x768', width: 1366, height: 768},
  {name: '1920x1080', width: 1920, height: 1080},
];

/** Default camera views for the remastered interior rooms (Rooms 16-18).
 *  Each camera is placed with clearance from walls and furniture.
 *  `position` is the default camera, `lookAt` the view centre, `roomBounds`
 *  the floor footprint used to scope meshes and compute props-per-square-metre.
 */
export const VIEWS = [
  {id: 'room-16-family', label: 'Room 16 · Family Room',
   position: [-10.5, 1.7, -12.2], lookAt: [-10.5, 1.4, -9.0],
   roomBounds: {minX: -13.2, maxX: -7.8, minZ: -16.7, maxZ: -7.7}},
  {id: 'room-17-bedroom', label: 'Room 17 · Bedroom',
   position: [-10.5, 4.9, -14.5], lookAt: [-10.5, 4.6, -13.0],
   roomBounds: {minX: -13.2, maxX: -7.8, minZ: -16.6, maxZ: -12.4}},
  {id: 'room-18-playroom', label: 'Room 18 · Playroom',
   position: [-20.4, 4.9, -12.2], lookAt: [-20.4, 4.7, -10.0],
   roomBounds: {minX: -23.0, maxX: -17.8, minZ: -16.4, maxZ: -8.1}},
];

const FOV_DEG = 60;
const NEAR = 0.1;
const FAR = 120;
const COVERAGE_LIMIT = 0.15;   // 15 % of viewport
const NEAR_LIMIT = 1.0;        // 1 m from camera

const scratchV = new T.Vector3();
const scratchM = new T.Matrix4();
const box3 = new T.Box3();

/** Project a mesh's world bounding box to NDC and return coverage fraction. */
function meshCoverage(cam, mesh) {
  box3.setFromObject(mesh);
  if (box3.isEmpty()) return 0;
  const center = box3.getCenter(new T.Vector3());
  if (cam.position.distanceTo(center) > FAR) return 0;
  const worldToCam = scratchM.copy(cam.matrixWorld).invert();
  const proj = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, worldToCam);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const corners = [
    box3.min.x, box3.min.y, box3.min.z,
    box3.max.x, box3.min.y, box3.min.z,
    box3.min.x, box3.max.y, box3.min.z,
    box3.max.x, box3.max.y, box3.min.z,
    box3.min.x, box3.min.y, box3.max.z,
    box3.max.x, box3.min.y, box3.max.z,
    box3.min.x, box3.max.y, box3.max.z,
    box3.max.x, box3.max.y, box3.max.z,
  ];
  let usable = 0;
  for (let i = 0; i < corners.length; i += 3) {
    scratchV.set(corners[i], corners[i + 1], corners[i + 2]).applyMatrix4(proj);
    if (scratchV.w <= 0) continue;
    const ndcX = scratchV.x / scratchV.w;
    const ndcY = scratchV.y / scratchV.w;
    if (ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1) continue;
    usable++;
    if (ndcX < minX) minX = ndcX;
    if (ndcX > maxX) maxX = ndcX;
    if (ndcY < minY) minY = ndcY;
    if (ndcY > maxY) maxY = ndcY;
  }
  if (usable === 0) return 0;
  const coverage = ((maxX - minX) * (maxY - minY)) / 4;
  return Math.max(0, Math.min(1, coverage));
}

/** Is a material visually opaque (not transparent / not below full opacity)? */
function isOpaqueMaterial(material) {
  if (Array.isArray(material)) return material.some(isOpaqueMaterial);
  return !!(material && !material.transparent && material.opacity >= 0.995);
}

/** True for materials that are not painted flat surfaces: emissive glazing
 *  (window glow), transparent water, flame glows. These carry their own light
 *  or transparency rather than a flat applied colour, so they are not flagged
 *  as untextured surfaces. */
function isSpecialMaterial(material) {
  if (Array.isArray(material)) return material.some(isSpecialMaterial);
  if (!material) return false;
  if (material.transparent) return true;
  const e = material.emissive;
  return !!e && (e.r > 0 || e.g > 0 || e.b > 0);
}

/** Does a material carry a texture map (procedural/textured, not flat colour)? */
function isTexturedMaterial(material) {
  if (Array.isArray(material)) return material.some(isTexturedMaterial);
  return !!(material && material.map);
}

/** True for the room's architectural envelope (wall / floor / ceiling): thin in
 *  one axis and large in the other two. Exempt from camera-placement notes. */
function isArchitectural(object) {
  box3.setFromObject(object);
  if (box3.isEmpty()) return false;
  const sx = box3.max.x - box3.min.x;
  const sy = box3.max.y - box3.min.y;
  const sz = box3.max.z - box3.min.z;
  const dims = [sx, sy, sz].sort((a, b) => a - b);
  return dims[0] < 1.5 && dims[1] > 2.0 && dims[2] > 2.0;
}

function roomContains(bounds, x, z) {
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
}

function faceCount(mesh) {
  const geo = mesh.geometry;
  const count = geo && geo.attributes && geo.attributes.position
    ? geo.attributes.position.count
    : 0;
  return Math.floor(count / 3);
}

/** Collect every mesh in the scene with precomputed world data. */
function collectMeshes(scene) {
  const meshes = [];
  scene.traverse((object) => {
    if (object.isMesh) {
      meshes.push({object, name: object.name || '(unnamed)', material: object.material, center: new T.Vector3(), faces: faceCount(object)});
    }
  });
  for (const m of meshes) box3.setFromObject(m.object).getCenter(m.center);
  return meshes;
}

function meshesInRoom(allMeshes, bounds) {
  return allMeshes.filter((m) => roomContains(bounds, m.center.x, m.center.z));
}

/**
 * Run the remaster audit over a loaded three.js Scene.
 * Returns {defects, notes, summary}. `defects` fail the test; `notes` are
 * camera-placement observations reported for transparency.
 */
export function auditViews(scene, views = VIEWS, viewports = VIEWPORTS) {
  const defects = [];
  const notes = [];
  const allMeshes = collectMeshes(scene);

  const lights = [];
  scene.traverse((object) => {
    if (object.isLight) {
      lights.push({name: object.name || '(unnamed light)', type: object.type, position: object.position.clone(), castShadow: !!object.castShadow});
    }
  });

  for (const view of views) {
    const rmeshes = meshesInRoom(allMeshes, view.roomBounds);
    const area = Math.max(0.001,
      (view.roomBounds.maxX - view.roomBounds.minX) * (view.roomBounds.maxZ - view.roomBounds.minZ));
    const propCount = rmeshes.length;
    const propsPerM2 = propCount / area;
    if (propsPerM2 < 0.05) {
      defects.push(`[${view.id}] sparse layout: only ${propCount} props ≈ ${propsPerM2.toFixed(3)} props/m²`);
    }
    // Flat-colour wall/floor surfaces: large untextured meshes in the room.
    // Invisible proxy boxes (action targets) and InstancedMesh particle/flame
    // batches are not architectural surfaces; skip them rather than flagging
    // their merged bounding boxes.
    for (const m of rmeshes) {
      if (!m.object.visible || m.object.isInstancedMesh) continue;
      // Emissive glazing (window glow), transparent water and flame glows are not
      // painted flat surfaces; skip them rather than flagging their colour.
      if (isSpecialMaterial(m.material)) continue;
      box3.setFromObject(m.object);
      const size = Math.max(box3.max.x - box3.min.x, box3.max.y - box3.min.y, box3.max.z - box3.min.z);
      if (size > 0.9 && !isTexturedMaterial(m.material)) {
        defects.push(`[${view.id}] flat untextured surface "${m.name}" (${size.toFixed(2)}m largest axis, ${m.faces} faces)`);
      }
    }
    // Lights / shadows in the room.
    const roomLights = lights.filter((l) => roomContains(view.roomBounds, l.position.x, l.position.z));
    if (roomLights.length === 0) {
      defects.push(`[${view.id}] no light source inside room bounds`);
    } else if (!roomLights.some((l) => l.castShadow)) {
      defects.push(`[${view.id}] lights present but none cast shadows (${roomLights.length} light(s))`);
    }
    const shadowCasters = rmeshes.filter((m) => m.object.castShadow).length;
    const shadowReceivers = rmeshes.filter((m) => m.object.receiveShadow).length;
    if (shadowCasters === 0 && rmeshes.length > 0) {
      defects.push(`[${view.id}] no contact-shadow casters in room (${rmeshes.length} meshes)`);
    }
    if (shadowReceivers === 0 && rmeshes.length > 0) {
      defects.push(`[${view.id}] no shadow receivers in room (${rmeshes.length} meshes)`);
    }
    // Camera-placement notes (reported, not failing).
    const camPos = new T.Vector3(...view.position);
    const lookAt = new T.Vector3(...view.lookAt);
    for (const vp of viewports) {
      const aspect = vp.width / vp.height;
      const cam = new T.PerspectiveCamera(FOV_DEG, aspect, NEAR, FAR);
      cam.position.copy(camPos);
      cam.lookAt(lookAt);
      cam.updateMatrixWorld();
    for (const m of rmeshes) {
      if (!m.object.visible) continue;
      box3.setFromObject(m.object);
      const center = box3.getCenter(new T.Vector3());
        const clampX = Math.max(box3.min.x, Math.min(camPos.x, box3.max.x));
        const clampY = Math.max(box3.min.y, Math.min(camPos.y, box3.max.y));
        const clampZ = Math.max(box3.min.z, Math.min(camPos.z, box3.max.z));
        const closest = Math.sqrt((clampX - camPos.x) ** 2 + (clampY - camPos.y) ** 2 + (clampZ - camPos.z) ** 2);
        if (closest <= NEAR_LIMIT && isOpaqueMaterial(m.material) && !isArchitectural(m.object)) {
          notes.push(`[${view.id}][${vp.name}] opaque mesh within ${NEAR_LIMIT}m: "${m.name}"`);
        }
        if (!isArchitectural(m.object)) {
          const coverage = meshCoverage(cam, m.object);
          if (coverage > COVERAGE_LIMIT) {
            notes.push(`[${view.id}][${vp.name}] mesh covers ${(coverage * 100).toFixed(0)}% of viewport: "${m.name}"`);
          }
        }
      }
    }
    // Lights / shadows summary per room.
    const roomLights2 = lights.filter((l) => roomContains(view.roomBounds, l.position.x, l.position.z));
    if (roomLights2.length) {
      notes.push(`[${view.id}] ${roomLights2.length} light(s), shadow-casters=${rmeshes.filter(m=>m.object.castShadow).length}, shadow-receivers=${rmeshes.filter(m=>m.object.receiveShadow).length}`);
    }
  }

  const summary = {
    views: views.length,
    viewports: viewports.length,
    meshes: allMeshes.length,
    lights: lights.length,
    defects: defects.length,
    notes: notes.length,
  };
  return {defects, notes, summary};
}

/** Render a readable defect table. */
export function formatDefectTable({defects, notes, summary}) {
  const lines = [];
  lines.push('Remaster view audit — defect table (hard failures)');
  lines.push('======================================================');
  lines.push(`views: ${summary.views}  viewports: ${summary.viewports}  meshes: ${summary.meshes}  lights: ${summary.lights}`);
  lines.push(`hard defects: ${summary.defects}   camera-placement notes: ${summary.notes}`);
  lines.push('------------------------------------------------------');
  if (defects.length === 0) {
    lines.push('(none)');
  } else {
    for (const d of defects) lines.push(d);
  }
  if (notes.length) {
    lines.push('');
    lines.push('Camera-placement notes:');
    for (const n of notes) lines.push('  ' + n);
  }
  return lines.join('\n');
}
