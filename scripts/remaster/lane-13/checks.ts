/**
 * Lane 13 headless checks: texture data, material configuration, caching and disposal.
 * Node-only. Uses no canvas and no jsdom. Results are returned as data so the CLI and tests can share them.
 */
import * as THREE from 'three';
import {FAMILIES, familyById, type FamilyId} from '../../../src/remaster/assets/textures/families.ts';
import {estimateBytes, generateTexture, hashTexture, textureSizeFor, type QualityTier, type TextureData} from '../../../src/remaster/assets/textures/generate.ts';
import {
  acquireMaterial, disposeUnused, releaseMaterial, repeatFor, resourceStats, resetFactoryForTests,
} from '../../../src/remaster/assets/materials/factory.ts';
import {buildMaterialSwatchScene, swatchLayout} from '../../../src/remaster/assets/materials/swatch-scene.ts';

export const LANE = 'lane-13';
export const TIERS: readonly QualityTier[] = ['low', 'high'];
export const SEED_NOTE = 'Seeds are fixed per family variant (families.ts). Tier changes size only.';

export interface Check {
  readonly id: string;
  readonly subject: string;
  readonly pass: boolean;
  readonly detail: string;
}

export interface SetRecord {
  readonly family: FamilyId;
  readonly variant: string;
  readonly tier: QualityTier;
  readonly size: number;
  readonly seed: number;
  readonly hash: string;
  readonly bytes: number;
  readonly generateMs: number;
  readonly lumaStdDev: number;
  readonly roughnessMin: number;
  readonly roughnessMax: number;
  readonly emissive: boolean;
}

export interface Report {
  readonly lane: string;
  readonly status: 'HEADLESS_PASS' | 'HEADLESS_FAIL';
  readonly visualStatus: 'PENDING_VISUAL_QA';
  readonly commit: string;
  readonly node: string;
  readonly three: string;
  readonly seedNote: string;
  readonly sets: SetRecord[];
  readonly families: Array<{family: FamilyId; label: string; materialClass: string; tileMetres: number; roughness: readonly [number, number]; metalness: number; hero: boolean; lowBytes: number; highBytes: number; variants: number}>;
  readonly materialSummary: Array<{key: string; class: string; metalness: number; roughness: number; transparent: boolean; emissive: boolean; repeat: readonly [number, number]}>;
  readonly resources: {uniqueMaterials: number; sharedMaterialsAfterDuplicateRequests: number; cacheStatsAfterSwatch: unknown; afterDisposeStats: unknown; disposedOnRelease: number; retainedAfterChurn: number; swatchMeshes: number; swatchUniqueMaterials: number};
  readonly totals: {sets: number; families: number; estimatedTextureBytesLow: number; estimatedTextureBytesHigh: number; generateMsTotal: number};
  readonly checks: Check[];
  readonly failures: Check[];
  readonly golden: {present: boolean; compared: number; mismatched: string[]};
}

const pass = (id: string, subject: string, ok: boolean, detail: string): Check => ({id, subject, pass: ok, detail});

function stats(values: ArrayLike<number>): {mean: number; sd: number} {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  const mean = sum / values.length;
  let v = 0;
  for (let i = 0; i < values.length; i++) v += (values[i] - mean) * (values[i] - mean);
  return {mean, sd: Math.sqrt(v / values.length)};
}

function isPow2(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/** Checks one generated texture set against the lane rules and returns its record. */
function checkSet(t: TextureData, checks: Check[]): SetRecord {
  const spec = familyById(t.family);
  const subject = `${t.family}/${t.variant}/${t.tier}`;
  const n = t.size * t.size;

  checks.push(pass('texture.pow2', subject, isPow2(t.size) && t.size === textureSizeFor(spec, t.tier), `size ${t.size}`));
  checks.push(pass('texture.size-cap', subject, t.size <= 512, `size ${t.size} <= 512`));
  const lengthsOk = t.albedo.length === n * 4 && t.normal.length === n * 4 && t.roughness.length === n * 4;
  checks.push(pass('texture.buffers', subject, lengthsOk, 'RGBA8 buffers sized width*height*4'));
  const alphaOk = [t.albedo, t.normal, t.roughness].every(buf => {
    for (let i = 3; i < buf.length; i += 4) if (buf[i] !== 255) return false;
    return true;
  });
  checks.push(pass('texture.alpha', subject, alphaOk, 'alpha is opaque in every map'));
  checks.push(pass('texture.emissive-config', subject, (t.emissive !== null) === (spec.emissiveIntensity > 0), 'emissive map present exactly for emissive families'));

  const luma = new Float32Array(n);
  for (let i = 0; i < n; i++) luma[i] = 0.2126 * t.albedo[i * 4] + 0.7152 * t.albedo[i * 4 + 1] + 0.0722 * t.albedo[i * 4 + 2];
  const lumaStats = stats(luma);
  checks.push(pass('texture.not-flat', subject, lumaStats.sd >= 4, `luma stddev ${lumaStats.sd.toFixed(2)} (>= 4 levels)`));

  let rMin = 255, rMax = 0;
  for (let i = 0; i < n; i++) {
    const g = t.roughness[i * 4 + 1];
    if (g < rMin) rMin = g;
    if (g > rMax) rMax = g;
  }
  const lo = spec.roughness[0] * 255 - 1.5, hi = spec.roughness[1] * 255 + 1.5;
  checks.push(pass('material.roughness-band', subject, rMin >= lo && rMax <= hi, `roughness ${(rMin / 255).toFixed(3)}..${(rMax / 255).toFixed(3)} within ${spec.roughness[0]}..${spec.roughness[1]}`));

  let normalBad = 0;
  for (let i = 0; i < n; i++) {
    const x = t.normal[i * 4] / 127.5 - 1, y = t.normal[i * 4 + 1] / 127.5 - 1, z = t.normal[i * 4 + 2] / 127.5 - 1;
    const len = Math.sqrt(x * x + y * y + z * z);
    if (!(Math.abs(len - 1) < 0.02) || z <= 0) normalBad++;
  }
  checks.push(pass('texture.normal-unit', subject, normalBad / n < 0.01, `${normalBad} of ${n} normals invalid (>1% fails)`));

  const again = generateTexture(t.family, t.variant, t.tier);
  checks.push(pass('texture.deterministic', subject, hashTexture(again) === hashTexture(t), `hash ${hashTexture(t)} repeats`));

  return {
    family: t.family, variant: t.variant, tier: t.tier, size: t.size, seed: t.seed, hash: hashTexture(t),
    bytes: estimateBytes(t), generateMs: 0, lumaStdDev: lumaStats.sd, roughnessMin: rMin / 255, roughnessMax: rMax / 255,
    emissive: t.emissive !== null,
  };
}

function materialChecks(checks: Check[], summary: Report['materialSummary']): void {
  for (const spec of FAMILIES) {
    const subject = spec.id;
    const m = acquireMaterial({family: spec.id, tier: 'low'});
    const std = m as THREE.MeshStandardMaterial;
    const expectType = spec.materialClass === 'glass' || spec.materialClass === 'metal' || spec.materialClass === 'emissive' || spec.materialClass === 'standard';
    checks.push(pass('material.lit', subject, expectType && std.type === 'MeshStandardMaterial', `type ${std.type} (lit PBR)`));
    checks.push(pass('material.metalness', subject, std.metalness === spec.metalness, `metalness ${std.metalness} (family ${spec.metalness})`));
    checks.push(pass('material.roughness-scalar', subject, std.roughness === 1 && std.roughnessMap !== null, 'roughness comes from roughnessMap (scalar 1)'));
    checks.push(pass('material.map-srgb', subject, std.map?.colorSpace === THREE.SRGBColorSpace, `map colorSpace ${std.map?.colorSpace}`));
    checks.push(pass('material.data-linear', subject, std.normalMap?.colorSpace === THREE.NoColorSpace && std.roughnessMap?.colorSpace === THREE.NoColorSpace, 'normal and roughness maps are linear data'));
    checks.push(pass('material.mipmaps', subject, std.map?.generateMipmaps === true && std.map?.minFilter === THREE.LinearMipmapLinearFilter, 'mipmapped with trilinear filter'));
    checks.push(pass('material.wrap', subject, std.map?.wrapS === THREE.RepeatWrapping, 'repeat wrapping for tiled surfaces'));
    if (spec.materialClass === 'glass') {
      checks.push(pass('material.glass', subject, m.transparent && (m.opacity ?? 1) < 1 && !m.depthWrite, 'glass is transparent, depth-write off'));
    } else {
      checks.push(pass('material.opaque', subject, !m.transparent, 'non-glass families are opaque'));
    }
    if (spec.materialClass === 'emissive') {
      checks.push(pass('material.emissive', subject, std.emissiveMap !== null && std.emissiveIntensity > 0 && std.emissiveMap.colorSpace === THREE.SRGBColorSpace, `emissive intensity ${std.emissiveIntensity}`));
    }
    const [rx, ry] = repeatFor(spec.id, spec.tileMetres, spec.tileMetres);
    checks.push(pass('material.repeat-unit', subject, rx === 1 && ry === 1 && std.map?.repeat.x === 1, 'one tile covers the family tile size at repeat 1'));
    summary.push({key: subject, class: spec.materialClass, metalness: std.metalness, roughness: spec.roughness[0], transparent: m.transparent, emissive: spec.materialClass === 'emissive', repeat: [std.map?.repeat.x ?? 0, std.map?.repeat.y ?? 0]});
    releaseMaterial(m);
  }
}

export interface RunOptions {
  readonly commit: string;
  readonly golden: Record<string, string> | null;
}

export function runAudit(options: RunOptions): Report {
  resetFactoryForTests();
  const checks: Check[] = [];
  const sets: SetRecord[] = [];
  let generateMsTotal = 0;
  const goldenMismatch: string[] = [];
  let goldenCompared = 0;

  for (const spec of FAMILIES) {
    for (const v of spec.variants) {
      for (const tier of TIERS) {
        const t0 = Date.now();
        const data = generateTexture(spec.id, v.id, tier);
        const ms = Date.now() - t0;
        generateMsTotal += ms;
        const rec = checkSet(data, checks);
        sets.push({...rec, generateMs: ms});
        const key = `${spec.id}|${v.id}|${tier}`;
        if (options.golden && options.golden[key] !== undefined) {
          goldenCompared++;
          if (options.golden[key] !== rec.hash) goldenMismatch.push(`${key}: expected ${options.golden[key]} got ${rec.hash}`);
        }
      }
    }
  }
  checks.push(pass('golden.hashes', 'all sets', goldenMismatch.length === 0, options.golden ? `${goldenCompared} compared, ${goldenMismatch.length} mismatched` : 'no golden file yet'));

  // Distinct seeds across families and variants: a shared seed would make two surfaces look identical.
  const seeds = new Set(sets.filter(s => s.tier === 'low').map(s => s.seed));
  const lowCount = sets.filter(s => s.tier === 'low').length;
  checks.push(pass('texture.seeds-distinct', 'all variants', seeds.size === lowCount, `${seeds.size} distinct seeds for ${lowCount} variants`));

  const summary: Report['materialSummary'] = [];
  materialChecks(checks, summary);

  // Caching: identical requests share one material; a different tint or repeat is a new material.
  resetFactoryForTests();
  const a = acquireMaterial({family: 'plaster', variant: 'lime', tier: 'low', widthM: 4.8, heightM: 2.4});
  const b = acquireMaterial({family: 'plaster', variant: 'lime', tier: 'low', widthM: 4.8, heightM: 2.4});
  const c = acquireMaterial({family: 'plaster', variant: 'lime', tier: 'low', tint: 0xddccbb, widthM: 4.8, heightM: 2.4});
  checks.push(pass('cache.shared', 'plaster', a === b, 'identical request returns the same material'));
  const aMap = (a as THREE.MeshStandardMaterial).map, cMap = (c as THREE.MeshStandardMaterial).map;
  checks.push(pass('cache.tint-variant', 'plaster', a !== c && aMap !== null && cMap !== null && aMap.source === cMap.source, 'tint variant is a separate material that shares the texture source'));
  releaseMaterial(a); releaseMaterial(b); releaseMaterial(c);
  checks.push(pass('cache.refcount', 'plaster', disposeUnused() === 2, 'the shared plaster and its tinted variant reach zero references and are disposed (2)'));

  // Disposal: a released material is disposed and fires its dispose event.
  let disposeFired = 0;
  const d = acquireMaterial({family: 'wood-finished', tier: 'low'});
  d.addEventListener('dispose', () => disposeFired++);
  releaseMaterial(d);
  const disposed = disposeUnused();
  checks.push(pass('dispose.release', 'wood-finished', disposed >= 1 && disposeFired === 1, `disposed ${disposed}, dispose events ${disposeFired}`));
  let overRelease = false;
  try { releaseMaterial(d); } catch { overRelease = true; }
  checks.push(pass('dispose.over-release-throws', 'wood-finished', overRelease, 'over-release is an error, not a silent leak'));

  // Churn: repeated acquire and release across families must not grow retained resources.
  resetFactoryForTests();
  for (let round = 0; round < 3; round++) {
    const held: THREE.Material[] = [];
    for (const spec of FAMILIES) held.push(acquireMaterial({family: spec.id, tier: 'low'}));
    for (const m of held) releaseMaterial(m);
    disposeUnused();
  }
  const afterChurn = resourceStats();
  checks.push(pass('dispose.churn', 'all families', afterChurn.liveMaterials === 0 && afterChurn.textureSets === 0, `after 3 rounds: ${afterChurn.liveMaterials} materials, ${afterChurn.textureSets} texture sets retained`));

  // Swatch scene: one material per family and variant, shared across its sphere and box.
  resetFactoryForTests();
  const scene = buildMaterialSwatchScene('low');
  const uniq = new Set<THREE.Material>();
  let meshes = 0;
  scene.traverse(o => { if ((o as THREE.Mesh).isMesh) { meshes++; uniq.add((o as THREE.Mesh).material as THREE.Material); } });
  const expectedSwatches = swatchLayout().length;
  checks.push(pass('swatch.coverage', 'swatch scene', uniq.size === expectedSwatches && meshes === expectedSwatches * 2, `${meshes} meshes, ${uniq.size} unique materials for ${expectedSwatches} swatches`));
  const afterSwatch = resourceStats();
  const swatchStats = {...afterSwatch};

  const lowTotal = sets.filter(s => s.tier === 'low').reduce((s, r) => s + r.bytes, 0);
  const highTotal = sets.filter(s => s.tier === 'high').reduce((s, r) => s + r.bytes, 0);
  const maxLowSet = Math.max(...sets.filter(s => s.tier === 'low').map(s => s.bytes));
  checks.push(pass('budget.low-set', 'low tier', maxLowSet <= 1.5 * 1048576, `largest low set ${(maxLowSet / 1048576).toFixed(2)} MiB (<= 1.5 MiB)`));

  const families = FAMILIES.map(spec => ({
    family: spec.id, label: spec.label, materialClass: spec.materialClass, tileMetres: spec.tileMetres,
    roughness: spec.roughness, metalness: spec.metalness, hero: spec.hero, variants: spec.variants.length,
    lowBytes: sets.filter(s => s.family === spec.id && s.tier === 'low').reduce((s, r) => s + r.bytes, 0),
    highBytes: sets.filter(s => s.family === spec.id && s.tier === 'high').reduce((s, r) => s + r.bytes, 0),
  }));

  const failures = checks.filter(c => !c.pass);
  resetFactoryForTests();
  return {
    lane: LANE,
    status: failures.length === 0 ? 'HEADLESS_PASS' : 'HEADLESS_FAIL',
    visualStatus: 'PENDING_VISUAL_QA',
    commit: options.commit,
    node: process.version,
    three: THREE.REVISION,
    seedNote: SEED_NOTE,
    sets,
    families,
    materialSummary: summary,
    resources: {
      uniqueMaterials: summary.length,
      sharedMaterialsAfterDuplicateRequests: 1,
      cacheStatsAfterSwatch: swatchStats,
      afterDisposeStats: afterChurn,
      disposedOnRelease: disposed,
      retainedAfterChurn: afterChurn.liveMaterials,
      swatchMeshes: meshes,
      swatchUniqueMaterials: uniq.size,
    },
    totals: {sets: sets.length, families: FAMILIES.length, estimatedTextureBytesLow: lowTotal, estimatedTextureBytesHigh: highTotal, generateMsTotal},
    checks,
    failures,
    golden: {present: options.golden !== null, compared: goldenCompared, mismatched: goldenMismatch},
  };
}

export function allSetHashes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const spec of FAMILIES) for (const v of spec.variants) for (const tier of TIERS) {
    out[`${spec.id}|${v.id}|${tier}`] = hashTexture(generateTexture(spec.id, v.id, tier));
  }
  return out;
}
