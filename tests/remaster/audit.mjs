import * as T from 'three';

/** Cohesive palette: marigold, indigo, warm candle. */
export const PALETTE = {
  marigold: 0xf29821,   // cempasúchil orange / warm marigold
  indigo:   0x485b91,   // deep indigo blue
  candle:   0xffe29a,   // warm candle flame
  cream:    0xf8e4bd,
  terra:    0xa34e34,
  rose:     0xbf4f68,
  teal:     0x268e91,
  wood:     0x693e30,
  gold:     0xf0bd63,
  dark:     0x291d29,
};

/** Build a small procedural DataTexture headlessly (no DOM, no GL). */
export function makeProceduralTexture(kind, size = 256) {
  const data = new Uint8Array(size * size * 4);
  const idx = (x, y) => (y * size + x) * 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = idx(x, y);
      let r = 240, g = 228, b = 190;
      const n = (Math.sin(x * 0.17) * 0.5 + Math.cos(y * 0.13) * 0.5 + 1) / 2;
      if (kind === 'plaster') { r = 239 + n * 16; g = 227 + n * 14; b = 207 + n * 12; }
      else if (kind === 'tile') {
        const tile = (Math.floor(x / 32) + Math.floor(y / 32)) % 2;
        r = tile ? 195 : 210; g = tile ? 136 : 148; b = tile ? 109 : 122;
      } else if (kind === 'wood') {
        const grain = Math.abs(Math.sin(x * 0.09 + y * 0.04)) > 0.6 ? 0.35 : 1;
        r = 150 * grain; g = 99 * grain; b = 48 * grain;
      } else if (kind === 'rug') {
        const band = Math.floor((y / size) * 6) % 2;
        r = band ? 190 : 210; g = band ? 79 : 95; b = band ? 104 : 145;
      } else if (kind === 'wainscot') {
        const panel = (Math.floor(x / 40) % 2) * 0.5 + (Math.floor(y / 40) % 2) * 0.5;
        r = 170 + panel * 30; g = 150 + panel * 20; b = 120 + panel * 10;
      }
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.needsUpdate = true;
  tex.name = `procedural-${kind}`;
  return tex;
}

/** Standard material helper. */
export function mat(color, roughness = 0.85, map) {
  const m = new T.MeshStandardMaterial({ color, roughness, ...(map ? { map } : {}) });
  m.name = `material-${color.toString(16)}`;
  return m;
}

/** Project one world point to screen pixels. Returns null if behind the camera. */
function projectPoint(worldPt, mvp, width, height) {
  const v = worldPt.clone().applyMatrix4(mvp);
  if (v.w <= 0) return null;
  const ndcX = v.x / v.w;
  const ndcY = v.y / v.w;
  if (ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1) return null;
  return {
    x: ((ndcX + 1) / 2) * width,
    y: (1 - (ndcY + 1) / 2) * height,
  };
}

/** Fraction of the viewport covered by a mesh's world bounding box (0..1). */
export function screenCoverage(mesh, camera, width, height) {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return 0;
  const mvp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let any = false;
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const p = projectPoint(new T.Vector3(x, y, z), mvp, width, height);
        if (!p) continue;
        any = true;
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
  if (!any) return 0;
  const coverW = Math.max(0, maxX - minX);
  const coverH = Math.max(0, maxY - minY);
  return (coverW * coverH) / (width * height);
}

/** Closest distance in metres from the camera to a mesh's world bounding box. */
export function distanceToCamera(mesh, camera) {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return Infinity;
  const clamp = new T.Vector3().copy(camera.position).clamp(box.min, box.max);
  return clamp.distanceTo(camera.position);
}

/** Triangle count for a mesh geometry. */
export function triangleCount(mesh) {
  const g = mesh.geometry;
  if (!g) return 0;
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

/** Whether a material carries a real (procedural/image) texture map. */
export function isTextured(material) {
  return Boolean(material && material.map && material.map instanceof T.Texture);
}

/** Whether a mesh casts or receives shadows. */
export function hasShadow(mesh) {
  return Boolean(mesh.castShadow || mesh.receiveShadow);
}

/** Whether a colour is within the cohesive marigold / indigo / warm-candle palette. */
export function isPaletteColor(color) {
  if (!color) return false;
  const c = new T.Color(color);
  const targets = Object.values(PALETTE).map(x => new T.Color(x));
  return targets.some(t => Math.sqrt(Math.pow(c.r - t.r, 2) + Math.pow(c.g - t.g, 2) + Math.pow(c.b - t.b, 2)) < 0.18);
}

/** Audit one room view. Returns {defects, metrics}. */
export function auditRoom(room, {aspect, width, height, fov = Math.PI / 3}) {
  const defects = [];
  const camera = new T.PerspectiveCamera(fov * 180 / Math.PI, aspect, 0.1, 1000);
  camera.position.fromArray(room.camera.position);
  camera.lookAt(new T.Vector3().fromArray(room.camera.look));
  camera.updateMatrixWorld();

  const scene = room.scene;
  const meshes = [];
  scene.traverse((o) => { if (o instanceof T.Mesh) meshes.push(o); });

  // Metrics
  let triangles = 0, textured = 0, untextured = 0, shadowed = 0, unshadowed = 0;
  let offPalette = 0, drawCalls = meshes.length;
  const instanced = meshes.filter(m => m instanceof T.InstancedMesh).length;
  const offPaletteMaterials = new Set();

  for (const m of meshes) {
    triangles += triangleCount(m);
    if (isTextured(m.material)) textured++; else untextured++;
    if (hasShadow(m)) shadowed++; else unshadowed++;
    const col = m.material.color ? m.material.color.getHex() : null;
    if (col !== null && !isPaletteColor(col)) { offPalette++; offPaletteMaterials.add(col); }
  }
  const propsPerSqm = (room.propsCount ?? 0) / Math.max(room.floorArea ?? 1, 0.01);

  // Rule 1: no opaque mesh within 1 m of the camera
  for (const m of meshes) {
    if (m.material.transparent) continue;
    const d = distanceToCamera(m, camera);
    if (d < 1.0) {
      defects.push({ rule: 'near-opaque-mesh', object: m.name || m.type, detail: `${d.toFixed(2)} m from camera`, severity: 'high' });
    }
  }

  // Rule 2: no mesh covering more than 15% of the viewport
  const maxCover = 0.15;
  for (const m of meshes) {
    if (m.material.transparent) continue;
    const cover = screenCoverage(m, camera, width, height);
    if (cover > maxCover) {
      defects.push({ rule: 'oversized-viewport-mesh', object: m.name || m.type, detail: `${(cover * 100).toFixed(1)}% of viewport`, severity: 'high' });
    }
  }

  // Rule 3: every wall and floor needs a procedural texture (never flat colour)
  for (const w of room.walls ?? []) {
    if (!isTextured(w.material)) {
      defects.push({ rule: 'flat-wall', object: w.name || 'wall', detail: 'wall has no procedural texture', severity: 'high' });
    }
  }
  for (const f of room.floors ?? []) {
    if (!isTextured(f.material)) {
      defects.push({ rule: 'flat-floor', object: f.name || 'floor', detail: 'floor has no procedural texture', severity: 'high' });
    }
  }

  // Rule 4: every window needs light, a view or glow and curtains
  for (const w of room.windows ?? []) {
    const hasLight = Boolean(w.hasLight || w.hasGlow);
    const hasCurtain = Boolean(w.hasCurtain);
    if (!hasLight || !hasCurtain) {
      defects.push({ rule: 'window-no-treatment', object: w.name || 'window', detail: `light=${hasLight} curtain=${hasCurtain}`, severity: 'high' });
    }
  }

  // Rule 5: every character needs face, hair, clothing detail
  for (const ch of room.characters ?? []) {
    const hasFace = Boolean(ch.hasFace);
    const hasHair = Boolean(ch.hasHair);
    const hasClothing = Boolean(ch.hasClothing);
    if (!hasFace || !hasHair || !hasClothing) {
      defects.push({ rule: 'character-incomplete', object: ch.name || 'character', detail: `face=${hasFace} hair=${hasHair} clothing=${hasClothing}`, severity: 'high' });
    }
  }

  // Rule 6: contact shadows under furniture and characters
  for (const f of room.furniture ?? []) {
    if (!hasShadow(f.mesh)) {
      defects.push({ rule: 'no-contact-shadow', object: f.name || 'furniture', detail: 'furniture casts/receives no shadow', severity: 'medium' });
    }
  }
  for (const ch of room.characters ?? []) {
    if (ch.rig && !hasShadow(ch.rig)) {
      defects.push({ rule: 'no-contact-shadow', object: ch.name || 'character', detail: 'character casts/receives no shadow', severity: 'medium' });
    }
  }

  // Rule 7: dense props, no empty corners
  if (propsPerSqm < 0.5) {
    defects.push({ rule: 'sparse-props', object: 'room', detail: `${propsPerSqm.toFixed(2)} props/m²`, severity: 'medium' });
  }

  // Rule 8: cohesive palette
  if (offPalette > 0) {
    defects.push({ rule: 'off-palette', object: 'room', detail: `${offPalette}` + ` off-palette material(s)`, severity: 'medium' });
  }

  // Rule 9: low draw calls (instancing / merged geometry)
  const total = meshes.length;
  if (instanced === 0 && total > 12) {
    defects.push({ rule: 'high-draw-calls', object: 'room', detail: `${total}` + ` individual meshes, 0 instanced`, severity: 'low' });
  }

  const lightsOn = (room.lights ?? []).filter(l => l.intensity > 0).length;
  return {
    defects,
    metrics: {
      meshes: total,
      instanced,
      triangles: Math.round(triangles),
      textured,
      untextured,
      shadowed,
      unshadowed,
      offPalette,
      propsPerSqm: Number(propsPerSqm.toFixed(2)),
      lightsOn,
      viewport: `${width}x${height}`,
    },
  };
}

/** Audit every room at both desktop resolutions. Returns a flat result table. */
export function auditSuite(rooms) {
  const viewports = [
    { width: 1366, height: 768, aspect: 1366 / 768, label: '1366x768' },
    { width: 1920, height: 1080, aspect: 1920 / 1080, label: '1920x1080' },
  ];
  const results = [];
  for (const room of rooms) {
    for (const vp of viewports) {
      const r = auditRoom(room, vp);
      results.push({ room: room.id, variant: room.variant, ...vp, ...r });
    }
  }
  return results;
}
