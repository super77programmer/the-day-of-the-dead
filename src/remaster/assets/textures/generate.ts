/**
 * Pixel generation for material families. Pure data: no canvas and no GPU, so it runs in Node and in
 * the browser alike. Output buffers are RGBA8 and sized as powers of two.
 */
import {clamp01, mix} from './noise.ts';
import {FAMILIES, familyById, lerpRgb, samplePattern, type FamilyId, type FamilySpec, type Palette, type Variant} from './families.ts';

export type QualityTier = 'low' | 'high';

export interface TextureData {
  readonly family: FamilyId;
  readonly variant: string;
  readonly tier: QualityTier;
  readonly seed: number;
  readonly size: number;
  /** sRGB colour. Alpha is 255. */
  readonly albedo: Uint8Array;
  /** Tangent-space normal, linear. Alpha is 255. */
  readonly normal: Uint8Array;
  /** Roughness in the green channel (linear). Red, blue and alpha are fixed. */
  readonly roughness: Uint8Array;
  /** Emissive colour, sRGB. Present only for emissive families. */
  readonly emissive: Uint8Array | null;
}

/** Texture size per tier. Hero families get the larger size on the high tier. Never above 512. */
export function textureSizeFor(spec: FamilySpec, tier: QualityTier): number {
  if (tier === 'low') return 256;
  return spec.hero ? 512 : 256;
}

/** Stable seed for a family variant. Changing a palette does not change its seed. */
export function seedFor(spec: FamilySpec, variant: Variant, tier: QualityTier): number {
  return (variant.seed * 7919 + (tier === 'high' ? 104729 : 0)) >>> 0;
}

function toByte(x: number): number {
  return x <= 0 ? 0 : x >= 255 ? 255 : Math.round(x);
}

function colourAt(pal: Palette, t: number, m: number, g: number): [number, number, number] {
  const tone = t < 0.5 ? lerpRgb(pal.shadow, pal.base, t * 2) : lerpRgb(pal.base, pal.light, (t - 0.5) * 2);
  const withAccent = lerpRgb(tone, pal.accent, clamp01(m));
  return lerpRgb(withAccent, pal.secondary, clamp01(g));
}

/** Generates one texture set. Deterministic: the same arguments always produce the same bytes. */
export function generateTexture(family: FamilyId, variantId: string | undefined, tier: QualityTier): TextureData {
  const spec = familyById(family);
  const variant = variantId ? spec.variants.find(v => v.id === variantId) : spec.variants[0];
  if (!variant) throw new Error(`unknown variant ${variantId} for ${family}`);
  const size = textureSizeFor(spec, tier);
  const seed = seedFor(spec, variant, tier);
  const n = size * size;
  const albedo = new Uint8Array(n * 4);
  const normal = new Uint8Array(n * 4);
  const roughness = new Uint8Array(n * 4);
  const emissive = spec.emissiveIntensity > 0 ? new Uint8Array(n * 4) : null;
  const height = new Float32Array(n);
  const samples: Array<{ t: number; m: number; g: number; r: number; e: number }> = new Array(n);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const s = samplePattern(family, u, v, seed);
      const i = y * size + x;
      height[i] = s.h;
      samples[i] = {t: s.t, m: s.m, g: s.g, r: s.r, e: s.e};
      const [r, g, b] = colourAt(variant.palette, s.t, s.m, s.g);
      const o = i * 4;
      albedo[o] = toByte(r); albedo[o + 1] = toByte(g); albedo[o + 2] = toByte(b); albedo[o + 3] = 255;
      const rough = mix(spec.roughness[0], spec.roughness[1], clamp01(s.r));
      roughness[o] = 0; roughness[o + 1] = toByte(rough * 255); roughness[o + 2] = 0; roughness[o + 3] = 255;
      if (emissive) {
        const [er, eg, eb] = lerpRgb([0, 0, 0], variant.palette.light, s.e);
        const [ar, ag, ab] = lerpRgb(variant.palette.secondary, variant.palette.light, s.e);
        emissive[o] = toByte(er * 0.5 + ar * 0.5); emissive[o + 1] = toByte(eg * 0.5 + ag * 0.5); emissive[o + 2] = toByte(eb * 0.5 + ab * 0.5); emissive[o + 3] = 255;
      }
    }
  }

  // Normal map from the height field with wrap-around central differences.
  const k = spec.normalStrength;
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1) + size) % size, yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = ((x - 1) + size) % size, xp = (x + 1) % size;
      const dx = (height[y * size + xp] - height[y * size + xm]) * 0.5 * k;
      const dy = (height[yp * size + x] - height[ym * size + x]) * 0.5 * k;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx / len, ny = -dy / len, nz = 1 / len;
      const o = (y * size + x) * 4;
      normal[o] = toByte((nx * 0.5 + 0.5) * 255);
      normal[o + 1] = toByte((ny * 0.5 + 0.5) * 255);
      normal[o + 2] = toByte((nz * 0.5 + 0.5) * 255);
      normal[o + 3] = 255;
    }
  }

  return {family, variant: variant.id, tier, seed, size, albedo, normal, roughness, emissive};
}

/** FNV-1a 32-bit over the byte buffers, as eight hex digits. Used for determinism checks. */
export function hashBuffers(buffers: ReadonlyArray<Uint8Array | null>): string {
  let h = 0x811c9dc5;
  for (const buf of buffers) {
    if (!buf) continue;
    for (let i = 0; i < buf.length; i++) {
      h ^= buf[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  }
  return h.toString(16).padStart(8, '0');
}

export function hashTexture(t: TextureData): string {
  return hashBuffers([t.albedo, t.normal, t.roughness, t.emissive]);
}

/** Estimated GPU bytes for one texture set: RGBA8 maps with a full mip chain (x4/3). */
export function estimateBytes(t: TextureData): number {
  const maps = 3 + (t.emissive ? 1 : 0);
  return Math.round(maps * t.size * t.size * 4 * (4 / 3));
}

export function allFamilyIds(): FamilyId[] {
  return FAMILIES.map(f => f.id);
}
