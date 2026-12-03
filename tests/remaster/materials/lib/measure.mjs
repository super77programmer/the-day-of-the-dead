// Headless measurement for the R3 materials lane. Builds every interior room through the same R1
// loader the character audit uses, then counts what the scene graph actually holds: draws, materials,
// flat-colour materials and textures. The scene scan is the ground truth. The registry in
// src/remaster/materials/library.ts is cross-checked against it.
import {VIEWS, buildView} from '../../lib/views.mjs';
import {load} from '../../lib/loader.mjs';

export const ROOM_VIEWS = VIEWS.filter(view => view.room || view.market || view.home);

/** Replaces the library singleton. `roomBudget` is raised only when the probe needs to measure above the cap. */
export async function configureLibrary(options = {}) {
  const shared = await load('src/remaster/materials/shared.ts');
  return shared.configureMaterialLibrary(options);
}

/** Counts one room's scene graph. Textures are identified by object identity. */
export function scanRoom(root) {
  const materials = new Set();
  const flat = new Set();
  const textured = new Set();
  const maps = new Set();
  let meshes = 0;
  root.traverse(object => {
    if (!object.isMesh) return;
    meshes++;
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) {
      materials.add(material);
      if (material.map) {
        textured.add(material);
        maps.add(material.map);
        if (material.roughnessMap) maps.add(material.roughnessMap);
      } else flat.add(material);
    }
  });
  return {
    meshes,
    draws: meshes,
    materials: materials.size,
    flat: flat.size,
    textured: textured.size,
    uniqueTextures: maps.size,
    mapIds: [...maps].map(map => map.uuid),
  };
}

/** Builds all rooms in order and returns one record per room. */
export async function measureRooms() {
  const records = [];
  for (const view of ROOM_VIEWS) {
    const {root} = await buildView(view);
    records.push({id: view.id, label: view.label, ...scanRoom(root)});
  }
  return records;
}

/** The shared library's own stats, after every family has been primed. */
export async function libraryReport() {
  const shared = await load('src/remaster/materials/shared.ts');
  const lib = shared.getMaterialLibrary();
  lib.prime();
  const stats = lib.stats();
  return {
    stats,
    textures: lib.allTextures().map(texture => ({
      uuid: texture.uuid,
      width: texture.image.width,
      height: texture.image.height,
      anisotropy: texture.anisotropy,
      mipmaps: texture.generateMipmaps,
      minFilter: texture.minFilter,
    })),
    library: lib,
  };
}
