// Shared material factories. Every textured surface in the world comes from here, so a texture kind
// and a UV repeat are created once and reused. `upgradeFlatMaterials` converts any remaining flat,
// untextured, non-emissive surface in a built scene, so builders that still use plain colours are
// covered without editing each one. The upgraded material shares the original colour object, so
// code that animates `material.color` keeps working.
import * as T from 'three';
import {TEXTURE_SPECS, tiledBump, tiledMap, type TextureKind} from './texture-library';

export interface SurfaceOptions {
  readonly kind: TextureKind;
  readonly color?: T.ColorRepresentation;
  readonly roughness?: number;
  readonly metalness?: number;
  readonly repeat?: readonly [number, number];
  readonly side?: T.Side;
}

const materialCache = new Map<string, T.MeshStandardMaterial>();

/** A shared textured material. Same arguments return the same object. */
export function surfaceMaterial(o: SurfaceOptions): T.MeshStandardMaterial {
  const rep = o.repeat ?? [1, 1];
  const colorKey = o.color === undefined ? '' : new T.Color(o.color).getHexString();
  const key = [o.kind, colorKey, o.roughness ?? '', o.metalness ?? '', rep[0], rep[1], o.side ?? ''].join('|');
  const hit = materialCache.get(key);
  if (hit) return hit;
  const spec = TEXTURE_SPECS[o.kind];
  const m = new T.MeshStandardMaterial({
    color: o.color ?? '#ffffff',
    roughness: o.roughness ?? 0.88,
    metalness: o.metalness ?? 0,
    side: o.side ?? T.FrontSide,
  });
  m.map = tiledMap(o.kind, rep[0], rep[1]);
  const bump = tiledBump(o.kind, rep[0], rep[1]);
  if (bump) {
    m.bumpMap = bump;
    m.bumpScale = spec.bump * 0.25;
  }
  materialCache.set(key, m);
  return m;
}

/**
 * Repeat steps. Snapping every surface to this short, log-spaced list keeps the number of distinct
 * textures (each one a GPU upload and a budget entry) small. A step is at most ~1.4x off the exact repeat.
 */
const REPEAT_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48];
function snapRepeat(raw: number): number {
  const v = Math.min(48, Math.max(0.25, raw));
  let best = REPEAT_STEPS[0];
  for (const step of REPEAT_STEPS) if (Math.abs(Math.log(step / v)) < Math.abs(Math.log(best / v))) best = step;
  return best;
}

/** Repeat count so one texture tile covers `worldSize` metres along each axis. */
export function uvRepeat(kind: TextureKind, widthM: number, heightM: number): [number, number] {
  const ws = TEXTURE_SPECS[kind].worldSize;
  return [snapRepeat(widthM / ws), snapRepeat(heightM / ws)];
}

export function surfaceMaterialCount(): number {
  return materialCache.size;
}

export interface FlatReading {
  readonly hue: number;
  readonly saturation: number;
  readonly lightness: number;
  readonly metalness: number;
}

/**
 * Chooses the texture kind for a flat colour. Uses colour family, lightness and metalness only, so
 * the palette keeps its hues. Warm mid-tones become wood, warm light tones adobe, saturated cool
 * tones fabric, dark cool tones asphalt, neutral greys stone, and metallic surfaces metal.
 */
export function classifyFlat(color: T.Color, metalness: number): TextureKind {
  const hsl = {h: 0, s: 0, l: 0};
  color.getHSL(hsl, T.SRGBColorSpace);
  const h = hsl.h * 360, s = hsl.s, l = hsl.l;
  if (metalness >= 0.3) return 'metal';
  if (s < 0.2 && l < 0.22) return 'asphalt';
  if (s < 0.2) return l >= 0.72 ? 'plaster' : 'stone';
  const warm = h >= 8 && h <= 48;
  if (warm) {
    if (l >= 0.8) return 'plaster';
    if (l >= 0.6) return 'adobe';
    if (s >= 0.5 && l >= 0.35) return 'terracotta';
    if (s >= 0.3) return 'wood';
    return 'adobe';
  }
  if (s >= 0.2 && l < 0.45) return 'fabric';
  if (s >= 0.35 && l < 0.72) return 'fabric';
  return 'plaster';
}

const exemptMaterialTypes = new Set(['MeshBasicMaterial', 'SpriteMaterial', 'PointsMaterial', 'LineBasicMaterial', 'ShaderMaterial', 'RawShaderMaterial']);

/** Materials that must keep their flat look: unlit, transparent, or self-lit glow surfaces. */
export function isExemptMaterial(m: T.Material): boolean {
  if (!m || exemptMaterialTypes.has(m.type)) return true;
  if (m.transparent) return true;
  const mm = m as T.MeshStandardMaterial;
  if (mm.emissive && mm.emissive.getHex() !== 0 && (mm.emissiveIntensity ?? 1) >= 0.2) return true;
  return false;
}

export interface UpgradeReport {
  readonly upgraded: number;
  readonly kept: number;
  readonly materials: number;
}

/** Same threshold the materials audit uses for a prop. */
export const PROP_MIN = 0.5;
/** Small body parts keep their authored skin, hair and eye colours. Characters can also set userData.flatMaterial. */
const SKIN_PART_NAME = /\b(skin|hands?|arms?|legs?|foot|feet|heads?|hair|eyes?|mouths?|brows?|nose|lips?|ears?)\b/i;
/** Clothing on figures is fabric even when the authored colour is white (white base, colour comes from the batch). */
const CLOTHING_NAME = /body|shirt|jacket|skirt|dress|coat|cloth|garment|shawl|trouser|vest|apron|sash|sleeve|tunic|faces and accessories/i;

const _size = new T.Vector3();
const _scale = new T.Vector3();
const _tmp = new T.Matrix4();

interface Extent { x: number; y: number; z: number }

/** Largest world-space extent of a mesh, or of its scaled instances for a batch. */
function extentOf(mesh: T.Mesh | T.InstancedMesh): Extent {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox!;
  _size.subVectors(bb.max, bb.min);
  const ext = {x: 0, y: 0, z: 0};
  if ((mesh as T.InstancedMesh).isInstancedMesh) {
    const inst = mesh as T.InstancedMesh;
    for (let i = 0; i < inst.count; i++) {
      inst.getMatrixAt(i, _tmp);
      _tmp.premultiply(mesh.matrixWorld);
      const e = _tmp.elements;
      ext.x = Math.max(ext.x, _size.x * Math.hypot(e[0], e[1], e[2]));
      ext.y = Math.max(ext.y, _size.y * Math.hypot(e[4], e[5], e[6]));
      ext.z = Math.max(ext.z, _size.z * Math.hypot(e[8], e[9], e[10]));
    }
    return ext;
  }
  mesh.getWorldScale(_scale);
  return {x: _size.x * _scale.x, y: _size.y * _scale.y, z: _size.z * _scale.z};
}

/** Surfaces that need a texture: flat, untextured, non-emissive standard materials. */
function needsTexture(m: T.Material | undefined): m is T.MeshStandardMaterial {
  if (!m || (m.type !== 'MeshStandardMaterial' && m.type !== 'MeshPhysicalMaterial')) return false;
  const std = m as T.MeshStandardMaterial;
  return !(std.map || std.bumpMap || std.normalMap || isExemptMaterial(m));
}

/**
 * Replaces flat, untextured, non-emissive standard materials under `root` with shared textured
 * variants. Small pieces and body parts keep their colour; meshes can opt out with
 * `userData.flatMaterial = true`. Returns counts for logs.
 */
export function upgradeFlatMaterials(root: T.Object3D): UpgradeReport {
  const variants = new Map<string, T.MeshStandardMaterial>();
  let upgraded = 0, kept = 0;
  root.updateMatrixWorld(true);
  root.traverse(object => {
    const mesh = object as T.Mesh;
    if (!mesh.isMesh || !mesh.geometry || mesh.userData.flatMaterial === true) return;
    if (SKIN_PART_NAME.test(mesh.name)) return;
    const slots = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (!slots.some(needsTexture)) { kept += slots.length; return; }
    const ext = extentOf(mesh);
    // Small pieces (cups, candles, faces, hands) keep their flat colour; texture is for surfaces and large props.
    if (Math.max(ext.x, ext.y, ext.z) < PROP_MIN) { kept += slots.length; return; }
    const horizontal = ext.y < Math.min(ext.x, ext.z) * 0.2 && ext.x > 0 && ext.z > 0;
    const widthM = horizontal ? ext.x : Math.max(ext.x, ext.z);
    const heightM = horizontal ? ext.z : ext.y;
    const inst = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh) : null;
    const clothing = CLOTHING_NAME.test(mesh.name);
    let changed = false;
    const next = slots.map(m => {
      if (!needsTexture(m)) { kept++; return m; }
      const std = m;
      const color = std.color.clone();
      if (inst?.instanceColor && color.getHex() === 0xffffff) {
        // A white base with per-instance colour: classify by the first instance's colour.
        color.setRGB(inst.instanceColor.getX(0), inst.instanceColor.getY(0), inst.instanceColor.getZ(0));
      }
      const kind: TextureKind = clothing && color.getHSL({h: 0, s: 0, l: 0}, T.SRGBColorSpace).l > 0.8 ? 'fabric' : classifyFlat(color, std.metalness ?? 0);
      const rep = uvRepeat(kind, widthM, heightM);
      const key = `${std.uuid}|${kind}|${rep[0]}|${rep[1]}`;
      let variant = variants.get(key);
      if (!variant) {
        variant = new T.MeshStandardMaterial({roughness: std.roughness, metalness: std.metalness, side: std.side, flatShading: std.flatShading});
        // Share the colour object so runtime colour animation still reaches the upgraded surface.
        variant.color = std.color;
        variant.map = tiledMap(kind, rep[0], rep[1]);
        const bump = tiledBump(kind, rep[0], rep[1]);
        if (bump) {
          variant.bumpMap = bump;
          variant.bumpScale = TEXTURE_SPECS[kind].bump * 0.25;
        }
        variant.name = `${std.name || 'surface'} · ${kind}`;
        variants.set(key, variant);
      }
      upgraded++;
      changed = true;
      return variant;
    });
    if (changed) mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
  return {upgraded, kept, materials: variants.size};
}
