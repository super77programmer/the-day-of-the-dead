/**
 * Shared material factory for the remaster. Materials are cached by request, texture sets are cached by
 * family, variant and tier, and both are reference-counted.
 *
 * Ownership contract:
 *  - acquireMaterial() returns a shared material and increments its reference count.
 *  - releaseMaterial() decrements it. A material with zero references is kept until disposeUnused().
 *  - disposeUnused() disposes unreferenced materials, their repeat clones, and any texture set that no
 *    live material still uses. Callers that never release keep their materials for the session.
 *  - Shared base textures are never disposed while a live material references them.
 */
import * as THREE from 'three';
import {estimateBytes, generateTexture, hashTexture, type QualityTier, type TextureData} from '../textures/generate.ts';
import {familyById, type FamilyId} from '../textures/families.ts';

export interface MaterialRequest {
  readonly family: FamilyId;
  readonly variant?: string;
  readonly tier?: QualityTier;
  /** Multiplies the albedo. Use this for low-cost variants instead of new textures. */
  readonly tint?: number;
  /** Physical size of the surface in metres. Repeats are derived from this and the family tile size. */
  readonly widthM?: number;
  readonly heightM?: number;
}

interface TextureSet {
  readonly key: string;
  readonly data: TextureData;
  readonly map: THREE.DataTexture;
  readonly normal: THREE.DataTexture;
  readonly roughness: THREE.DataTexture;
  readonly emissive: THREE.DataTexture | null;
  refs: number;
  readonly hash: string;
}

interface MaterialEntry {
  readonly key: string;
  readonly material: THREE.Material;
  readonly set: TextureSet;
  readonly clones: THREE.Texture[];
  readonly repeat: readonly [number, number];
  refs: number;
}

const sets = new Map<string, TextureSet>();
const entries = new Map<string, MaterialEntry>();
const entryByMaterial = new WeakMap<THREE.Material, MaterialEntry>();

function makeTexture(data: Uint8Array, size: number, colourSpace: THREE.ColorSpace): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = colourSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function setKey(family: FamilyId, variant: string, tier: QualityTier): string {
  return `${family}|${variant}|${tier}`;
}

function textureSet(family: FamilyId, variant: string, tier: QualityTier): TextureSet {
  const key = setKey(family, variant, tier);
  const hit = sets.get(key);
  if (hit) return hit;
  const data = generateTexture(family, variant, tier);
  const size = data.size;
  const set: TextureSet = {
    key,
    data,
    map: makeTexture(data.albedo, size, THREE.SRGBColorSpace),
    normal: makeTexture(data.normal, size, THREE.NoColorSpace),
    roughness: makeTexture(data.roughness, size, THREE.NoColorSpace),
    emissive: data.emissive ? makeTexture(data.emissive, size, THREE.SRGBColorSpace) : null,
    refs: 0,
    hash: hashTexture(data),
  };
  sets.set(key, set);
  return set;
}

/** Repeat counts from physical size. Rounded to quarter steps and clamped to [0.25, 48]. */
export function repeatFor(family: FamilyId, widthM: number, heightM: number): [number, number] {
  const tile = familyById(family).tileMetres;
  const snap = (metres: number) => Math.min(48, Math.max(0.25, Math.round((metres / tile) * 4) / 4));
  return [snap(widthM), snap(heightM)];
}

function requestKey(req: MaterialRequest, tier: QualityTier, repeat: readonly [number, number]): string {
  const variant = req.variant ?? familyById(req.family).variants[0].id;
  return `${req.family}|${variant}|${tier}|${req.tint ?? 'none'}|${repeat[0]}x${repeat[1]}`;
}

function cloneWithRepeat(base: THREE.DataTexture, repeat: readonly [number, number]): THREE.Texture {
  const tex = base.clone();
  tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

/** Returns a shared material for the request, and counts one reference to it. */
export function acquireMaterial(req: MaterialRequest, tier: QualityTier = req.tier ?? 'low'): THREE.Material {
  const spec = familyById(req.family);
  const widthM = req.widthM ?? spec.tileMetres;
  const heightM = req.heightM ?? spec.tileMetres;
  const repeat = repeatFor(req.family, widthM, heightM);
  const key = requestKey(req, tier, repeat);
  const existing = entries.get(key);
  if (existing) {
    existing.refs++;
    return existing.material;
  }

  const variant = req.variant ?? spec.variants[0].id;
  const set = textureSet(req.family, variant, tier);
  set.refs++;
  const map = cloneWithRepeat(set.map, repeat) as THREE.DataTexture;
  const normalMap = cloneWithRepeat(set.normal, repeat);
  const roughnessMap = cloneWithRepeat(set.roughness, repeat);
  const clones: THREE.Texture[] = [map, normalMap, roughnessMap];
  const tint = req.tint ?? 0xffffff;

  let material: THREE.Material;
  if (spec.materialClass === 'glass') {
    material = new THREE.MeshStandardMaterial({color: tint, map, normalMap, roughnessMap, roughness: 1, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false});
  } else if (spec.materialClass === 'metal') {
    material = new THREE.MeshStandardMaterial({color: tint, map, normalMap, roughnessMap, roughness: 1, metalness: 1});
  } else if (spec.materialClass === 'emissive') {
    const emissiveMap = set.emissive ? cloneWithRepeat(set.emissive, repeat) : undefined;
    if (emissiveMap) clones.push(emissiveMap);
    material = new THREE.MeshStandardMaterial({color: tint, map, normalMap, roughnessMap, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap, emissiveIntensity: spec.emissiveIntensity});
  } else {
    material = new THREE.MeshStandardMaterial({color: tint, map, normalMap, roughnessMap, roughness: 1, metalness: 0});
  }
  material.name = `remaster:${key}`;
  const entry: MaterialEntry = {key, material, set, clones, repeat, refs: 1};
  entries.set(key, entry);
  entryByMaterial.set(material, entry);
  return material;
}

/** Releases one reference. Throws on an unknown material or an over-release, so ownership bugs surface. */
export function releaseMaterial(material: THREE.Material): void {
  const entry = entryByMaterial.get(material);
  if (!entry) throw new Error('releaseMaterial: material was not acquired from this factory');
  if (entry.refs <= 0) throw new Error(`releaseMaterial: over-release of ${entry.key}`);
  entry.refs--;
  if (entry.refs === 0) entry.set.refs--;
}

/**
 * Disposes every material with zero references, its repeat clones, and every texture set no live
 * material uses. Returns the number of materials disposed.
 */
export function disposeUnused(): number {
  let disposed = 0;
  for (const [key, entry] of entries) {
    if (entry.refs > 0) continue;
    entry.material.dispose();
    for (const tex of entry.clones) tex.dispose();
    entries.delete(key);
    disposed++;
  }
  for (const [key, set] of sets) {
    if (set.refs > 0) continue;
    set.map.dispose(); set.normal.dispose(); set.roughness.dispose(); set.emissive?.dispose();
    sets.delete(key);
  }
  return disposed;
}

export interface ResourceStats {
  readonly liveMaterials: number;
  readonly totalReferences: number;
  readonly textureSets: number;
  readonly estimatedTextureBytes: number;
}

export function resourceStats(): ResourceStats {
  let refs = 0;
  for (const entry of entries.values()) refs += entry.refs;
  let bytes = 0;
  for (const set of sets.values()) bytes += estimateBytes(set.data);
  return {liveMaterials: entries.size, totalReferences: refs, textureSets: sets.size, estimatedTextureBytes: bytes};
}

/** Texture-set hashes currently cached. Used by the audit and by tests. */
export function cachedSetHashes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const set of sets.values()) out[set.key] = set.hash;
  return out;
}

/** Test support: drops every cache without disposing resources the caller still holds. */
export function resetFactoryForTests(): void {
  for (const entry of entries.values()) {
    entry.material.dispose();
    for (const tex of entry.clones) tex.dispose();
  }
  for (const set of sets.values()) {
    set.map.dispose(); set.normal.dispose(); set.roughness.dispose(); set.emissive?.dispose();
  }
  entries.clear();
  sets.clear();
}

