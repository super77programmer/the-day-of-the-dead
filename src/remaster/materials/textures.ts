// Procedural material textures for the R3 materials lane.
//
// Every texture is drawn once on a canvas, then shared by every room through
// `library.ts`. Nothing here creates per-room textures. Each texture has
// mipmaps and anisotropy set, and each family can add a roughness map so the
// surface breaks up under light instead of reading as a flat colour.
//
// The canvas factory is injectable so the numeric audit can run under Node
// with a small stub. In the browser the default factory uses `document`.

import * as T from 'three';

export type FamilyName = 'wood' | 'plaster' | 'stone' | 'fabric' | 'petal' | 'wax' | 'papel' | 'tile';

export interface CanvasLike {
  width: number;
  height: number;
  getContext(kind: '2d'): Canvas2DLike | null;
}

export interface Canvas2DLike {
  fillStyle: string | unknown;
  strokeStyle: string | unknown;
  lineWidth: number;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void;
  fill(): void;
  stroke(): void;
  [key: string]: unknown;
}

export type CanvasFactory = (width: number, height: number) => CanvasLike;

/** Deterministic PRNG so every run paints identical pixels. */
export function seededRandom(seed = 7283): () => number {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

export interface FamilySpec {
  family: FamilyName;
  size: number;
  /** Texels per world metre before the mesh's own UV scale, for tiling. */
  repeat: [number, number];
  /** Whether the family ships a separate roughness map. */
  roughnessMap: boolean;
}

/** Fixed table: one row per family. Sizes are chosen so the total stays under budget. */
export const FAMILY_SPECS: Readonly<Record<FamilyName, FamilySpec>> = {
  wood: {family: 'wood', size: 512, repeat: [1, 3], roughnessMap: true},
  plaster: {family: 'plaster', size: 512, repeat: [2, 2], roughnessMap: true},
  stone: {family: 'stone', size: 512, repeat: [22, 30], roughnessMap: true},
  fabric: {family: 'fabric', size: 256, repeat: [2, 2], roughnessMap: false},
  petal: {family: 'petal', size: 256, repeat: [3, 3], roughnessMap: false},
  wax: {family: 'wax', size: 256, repeat: [1, 1], roughnessMap: true},
  papel: {family: 'papel', size: 256, repeat: [1, 1], roughnessMap: false},
  tile: {family: 'tile', size: 256, repeat: [3, 3], roughnessMap: true},
};

export const FAMILY_NAMES = Object.keys(FAMILY_SPECS) as FamilyName[];

/** Paints the albedo for one family onto a 2D context. Pure function of (family, rng). */
export function paintAlbedo(c: Canvas2DLike, family: FamilyName, size: number, rng: () => number): void {
  const fill = (style: string) => { c.fillStyle = style; };
  const rect = (x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h);
  const speck = (count: number, alpha: number, light: string, dark: string) => {
    for (let i = 0; i < count; i++) {
      fill(`rgba(${rng() > 0.5 ? light : dark},${rng() * alpha})`);
      const s = rng() * 3 + 0.3;
      rect(rng() * size, rng() * size, s, s);
    }
  };
  switch (family) {
    case 'wood': {
      fill('#8a5a3a'); rect(0, 0, size, size);
      for (let y = 0; y < size; y += 1) {
        const band = Math.sin(y * 0.09) * 0.5 + Math.sin(y * 0.031 + 1.7) * 0.5;
        const n = (rng() - 0.5) * 0.06;
        const a = Math.max(0, Math.min(0.5, 0.18 + band * 0.14 + n));
        fill(band > 0 ? `rgba(60,34,20,${a})` : `rgba(230,180,120,${a * 0.6})`);
        rect(0, y, size, 1);
      }
      // Plank seams every 128 px so repeated tiles do not read as one board.
      for (let x = 0; x < size; x += 128) { fill('rgba(34,20,12,0.55)'); rect(x, 0, 2, size); }
      speck(900, 0.08, '255,220,170', '40,24,14');
      break;
    }
    case 'plaster': {
      fill('#e8dece'); rect(0, 0, size, size);
      speck(size * 24, 0.06, '255,247,225', '90,70,55');
      for (let i = 0; i < 24; i++) {
        fill(`rgba(120,90,60,${0.02 + rng() * 0.03})`);
        const x = rng() * size, y = rng() * size, r = 6 + rng() * 22;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
      break;
    }
    case 'stone': {
      fill('#514d49'); rect(0, 0, size, size);
      for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
        const x = col * 150 + (row % 2) * 75, y = row * 64;
        const n = 105 + rng() * 50;
        fill(`rgb(${n + 14},${n + 8},${n})`);
        c.beginPath(); (c as unknown as {roundRect(...a: number[]): void}).roundRect(x + 2, y + 2, 146, 60, 10 + rng() * 6); c.fill();
        c.strokeStyle = 'rgba(246,227,193,0.17)'; c.stroke();
      }
      speck(size * 8, 0.12, '255,247,225', '40,36,33');
      break;
    }
    case 'fabric': {
      fill('#7d2e3a'); rect(0, 0, size, size);
      for (let y = 0; y < size; y += 3) { fill('rgba(72,24,31,0.10)'); rect(0, y, size, 1); }
      for (let x = 0; x < size; x += 3) { fill('rgba(255,210,190,0.05)'); rect(x, 0, 1, size); }
      speck(size * 4, 0.06, '255,230,220', '40,10,18');
      break;
    }
    case 'petal': {
      fill('#f2a524'); rect(0, 0, size, size);
      for (let i = 0; i < 120; i++) {
        const x = rng() * size, y = rng() * size;
        fill(`rgba(${rng() > 0.5 ? '255,200,60' : '214,120,20'},${0.25 + rng() * 0.35})`);
        c.beginPath(); c.ellipse(x, y, 6 + rng() * 6, 3 + rng() * 3, rng() * Math.PI, 0, Math.PI * 2); c.fill();
      }
      break;
    }
    case 'wax': {
      fill('#f2d89a'); rect(0, 0, size, size);
      for (let i = 0; i < 30; i++) {
        fill(`rgba(255,250,230,${0.04 + rng() * 0.06})`);
        c.beginPath(); c.arc(rng() * size, rng() * size, 8 + rng() * 30, 0, Math.PI * 2); c.fill();
      }
      break;
    }
    case 'papel': {
      fill('#f7f0dc'); rect(0, 0, size, size);
      // Cut-out motif: alternate indigo and marigold triangles along the sheet edge.
      for (let x = 0; x < size; x += 32) {
        fill(x % 64 === 0 ? '#2f4a7a' : '#f2a524');
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 16); c.lineTo(x + 32, 0); c.closePath(); c.fill();
      }
      speck(size * 2, 0.05, '255,255,255', '120,100,80');
      break;
    }
    case 'tile': {
      fill('#c9893b'); rect(0, 0, size, size);
      const cell = size / 4;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const tone = 0.92 + rng() * 0.12;
        fill(`rgb(${Math.round(201 * tone)},${Math.round(137 * tone)},${Math.round(59 * tone)})`);
        rect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
      }
      fill('rgba(40,30,25,0.5)');
      for (let i = 0; i <= 4; i++) { rect(i * cell - 1, 0, 2, size); rect(0, i * cell - 1, size, 2); }
      break;
    }
  }
}

/** Paints a roughness map: a grey-scale noise field, mid grey = 0.5 roughness. */
export function paintRoughness(c: Canvas2DLike, family: FamilyName, size: number, rng: () => number): void {
  const base = family === 'wax' ? 150 : family === 'wood' ? 170 : family === 'tile' ? 120 : 190;
  c.fillStyle = `rgb(${base},${base},${base})`;
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 3; i++) {
    const v = Math.max(0, Math.min(255, base + (rng() - 0.5) * 60));
    c.fillStyle = `rgba(${v},${v},${v},0.5)`;
    c.fillRect(rng() * size, rng() * size, 2, 2);
  }
}

export interface MappedTexture {
  family: FamilyName;
  kind: 'albedo' | 'roughness';
  texture: T.CanvasTexture;
  width: number;
  height: number;
  /** Bytes incl. mip chain (RGBA8, ~4/3 of base). */
  bytes: number;
}

export interface TextureOptions {
  anisotropy: number;
  canvas?: CanvasFactory;
}

// Inert 2D context for headless runs (Node audits, no DOM). Its pixels are never uploaded anywhere,
// so the textures are structurally identical to browser ones but draw nothing.
const headlessContext = new Proxy({} as Record<PropertyKey, unknown>, {
  get: (target, key) => (key in target ? target[key] : (target[key] = () => {})),
  set: (target, key, value) => ((target[key] = value), true),
}) as unknown as Canvas2DLike;

const defaultCanvas: CanvasFactory = (width, height) => {
  if (typeof document === 'undefined') {
    return {width, height, getContext: () => headlessContext} as unknown as CanvasLike;
  }
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  return el as unknown as CanvasLike;
};

/**
 * Makes the textures for one family. Albedo is always produced. Roughness is produced
 * only for families that declare `roughnessMap`.
 */
export function makeFamilyTextures(family: FamilyName, options: TextureOptions): MappedTexture[] {
  const spec = FAMILY_SPECS[family];
  const factory = options.canvas ?? defaultCanvas;
  const out: MappedTexture[] = [];
  const build = (kind: 'albedo' | 'roughness', paint: (c: Canvas2DLike, rng: () => number) => void) => {
    const canvas = factory(spec.size, spec.size);
    const c = canvas.getContext('2d');
    if (!c) throw new Error(`2D context unavailable for ${family} ${kind}`);
    paint(c, seededRandom(family.length * 131 + kind.length));
    const tex = new T.CanvasTexture(canvas as unknown as HTMLCanvasElement);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(spec.repeat[0], spec.repeat[1]);
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.anisotropy = options.anisotropy;
    tex.colorSpace = kind === 'albedo' ? T.SRGBColorSpace : T.NoColorSpace;
    tex.needsUpdate = true;
    out.push({
      family,
      kind,
      texture: tex,
      width: spec.size,
      height: spec.size,
      bytes: Math.ceil(spec.size * spec.size * 4 * (4 / 3)),
    });
  };
  build('albedo', (c, rng) => paintAlbedo(c, family, spec.size, rng));
  if (spec.roughnessMap) build('roughness', (c, rng) => paintRoughness(c, family, spec.size, rng));
  return out;
}
