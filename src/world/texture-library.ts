// Procedural texture library for the whole world. Every texture is generated on a canvas, once per
// kind, and shared by every material that needs it. Sizes are powers of two (256 px) with mipmaps.
// Neutral kinds are near-white albedo, so the material colour supplies the palette hue. Authored
// kinds (rugs, wallpaper, talavera, hydraulic tile) carry their own colour and are not tinted.
// The bump map is derived from albedo luminance: grout, seams and grain read as recessed.
import * as T from 'three';

export type TextureKind =
  | 'plaster' | 'adobe' | 'terracotta' | 'talavera' | 'hydraulic'
  | 'wood' | 'wainscot' | 'rug' | 'wallpaper' | 'stone' | 'cobble' | 'asphalt' | 'fabric' | 'metal';

export const TEXTURE_SIZE = 256;

interface KindSpec {
  /** Metres covered by one repeat of the texture. Used to size UV tiling from mesh dimensions. */
  readonly worldSize: number;
  /** Neutral albedo that the material colour tints. Authored kinds are false. */
  readonly tintable: boolean;
  readonly bump: number;
}

export const TEXTURE_SPECS: Readonly<Record<TextureKind, KindSpec>> = Object.freeze({
  plaster: {worldSize: 2.4, tintable: true, bump: 0.6},
  adobe: {worldSize: 1.6, tintable: true, bump: 1.2},
  terracotta: {worldSize: 0.64, tintable: true, bump: 1.6},
  talavera: {worldSize: 0.64, tintable: false, bump: 0.8},
  hydraulic: {worldSize: 0.8, tintable: false, bump: 0.8},
  wood: {worldSize: 1.2, tintable: true, bump: 1.0},
  wainscot: {worldSize: 1.5, tintable: false, bump: 1.4},
  rug: {worldSize: 1.6, tintable: false, bump: 1.6},
  wallpaper: {worldSize: 0.9, tintable: false, bump: 0.4},
  stone: {worldSize: 1.0, tintable: true, bump: 1.8},
  cobble: {worldSize: 0.9, tintable: true, bump: 2.2},
  asphalt: {worldSize: 2.0, tintable: true, bump: 1.4},
  fabric: {worldSize: 0.8, tintable: true, bump: 0.5},
  metal: {worldSize: 0.5, tintable: true, bump: 0.7},
});

export const TEXTURE_KINDS = Object.freeze(Object.keys(TEXTURE_SPECS) as TextureKind[]);

export interface TextureSet {
  readonly kind: TextureKind;
  readonly map: T.CanvasTexture;
  /** Null when the canvas could not be read (headless audits, or a browser that blocks getImageData). */
  readonly bumpMap: T.CanvasTexture | null;
  readonly worldSize: number;
  readonly tintable: boolean;
}

type Ctx = CanvasRenderingContext2D;
type Painter = (c: Ctx, s: number, r: () => number) => void;

export function seededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  };
}

/** Draw a primitive at its position and at the wrapped positions near the edges, so the tile is seamless. */
function wrapped(s: number, x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
    const px = x + dx, py = y + dy;
    if (px < -reach || px > s + reach || py < -reach || py > s + reach) continue;
    draw(px, py);
  }
}

const paint: Record<TextureKind, Painter> = {
  plaster(c, s, r) {
    c.fillStyle = '#f4ecdc'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const rad = 10 + r() * 34;
      c.fillStyle = `rgba(150,118,80,${0.025 + r() * 0.03})`;
      wrapped(s, r() * s, r() * s, rad, (x, y) => { c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); });
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? '255,250,238' : '70,50,36'},${0.03 + r() * 0.05})`;
      c.fillRect(r() * s, r() * s, 0.6 + r() * 1.6, 0.6 + r() * 1.6);
    }
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = 'rgba(90,64,44,0.09)'; c.lineWidth = 0.8;
      let x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 6; j++) { x += r() * 14 - 7; y += r() * 10; c.lineTo(x, y); }
      c.stroke();
    }
  },
  adobe(c, s, r) {
    c.fillStyle = '#f1e4cc'; c.fillRect(0, 0, s, s);
    const course = s / 4;
    for (let row = 0; row < 4; row++) {
      const y = row * course, offset = row % 2 ? course / 2 : 0;
      for (let x = -offset; x < s; x += course) {
        c.fillStyle = `rgba(${r() > 0.5 ? '255,246,226' : '150,112,72'},${0.04 + r() * 0.07})`;
        c.fillRect(x + 1.5, y + 1.5, course - 3, course - 3);
      }
      c.fillStyle = 'rgba(112,80,50,0.32)'; c.fillRect(0, y, s, 2.2);
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(92,60,36,${0.06 + r() * 0.1})`; c.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${r() > 0.5 ? '255,250,235' : '120,88,50'},0.22)`; c.lineWidth = 0.7; const x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 9 - 4.5, y + r() * 9 - 4.5); c.stroke(); }
  },
  terracotta(c, s, r) {
    c.fillStyle = '#c99a72'; c.fillRect(0, 0, s, s);
    const t = s / 4;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * t, y = row * t, v = 0.86 + r() * 0.16;
      c.fillStyle = `rgb(${Math.round(232 * v)},${Math.round(206 * v)},${Math.round(176 * v)})`;
      c.fillRect(x + 2, y + 2, t - 4, t - 4);
      c.strokeStyle = 'rgba(255,240,215,0.42)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 3, y + t - 3); c.lineTo(x + 3, y + 3); c.lineTo(x + t - 3, y + 3); c.stroke();
      c.strokeStyle = 'rgba(78,52,34,0.35)'; c.lineWidth = 1.4; c.strokeRect(x + 2, y + 2, t - 4, t - 4);
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(90,56,36,${0.05 + r() * 0.08})`; c.fillRect(x + 4 + r() * (t - 8), y + 4 + r() * (t - 8), 1.5, 1.5); }
    }
  },
  talavera(c, s, r) {
    c.fillStyle = '#f7f1e3'; c.fillRect(0, 0, s, s);
    const t = s / 4;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * t, y = row * t, cx = x + t / 2, cy = y + t / 2;
      c.strokeStyle = '#1f4f8c'; c.lineWidth = 2; c.strokeRect(x + 3, y + 3, t - 6, t - 6);
      c.fillStyle = '#1f4f8c';
      for (let i = 0; i < 8; i++) { c.save(); c.translate(cx, cy); c.rotate(i * Math.PI / 4); c.beginPath(); c.ellipse(0, -t * 0.27, t * 0.07, t * 0.15, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      c.fillStyle = '#e39a2a'; c.beginPath(); c.arc(cx, cy, t * 0.09, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2e7d6f'; for (const [dx, dy] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { c.beginPath(); c.arc(x + dx * t, y + dy * t, t * 0.05, 0, Math.PI * 2); c.fill(); }
    }
  },
  hydraulic(c, s, r) {
    c.fillStyle = '#e4d5b4'; c.fillRect(0, 0, s, s);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const x = col * 128, y = row * 128;
      c.strokeStyle = '#aa9c81'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, 126, 126);
      c.strokeStyle = '#245c7a'; c.lineWidth = 3; c.strokeRect(x + 10, y + 10, 108, 108);
      c.fillStyle = '#3c7e79';
      for (let i = 0; i < 4; i++) { c.save(); c.translate(x + 64, y + 64); c.rotate(i * Math.PI / 2); c.beginPath(); c.ellipse(0, -23, 11, 24, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      c.fillStyle = '#d17746'; for (const xx of [20, 108]) for (const yy of [20, 108]) { c.beginPath(); c.arc(x + xx, y + yy, 5, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#eab143'; c.beginPath(); c.arc(x + 64, y + 64, 9, 0, Math.PI * 2); c.fill();
    }
  },
  wood(c, s, r) {
    c.fillStyle = '#f2e8d8'; c.fillRect(0, 0, s, s);
    const plank = s / 4;
    for (let row = 0; row < 4; row++) {
      const y0 = row * plank;
      c.fillStyle = `rgba(255,250,240,${r() * 0.08})`; c.fillRect(0, y0, s, plank);
      for (let i = 0; i < 14; i++) {
        const y = y0 + r() * plank;
        c.strokeStyle = `rgba(${r() > 0.3 ? '96,58,30' : '255,250,240'},${0.07 + r() * 0.13})`; c.lineWidth = 0.6 + r() * 1.6;
        c.beginPath(); c.moveTo(0, y);
        c.bezierCurveTo(s * 0.3, y + r() * 6 - 3, s * 0.65, y + r() * 6 - 3, s, y + r() * 4 - 2); c.stroke();
      }
      c.fillStyle = 'rgba(72,42,22,0.28)'; c.fillRect(0, y0, s, 1.6);
      const kx = r() * s, ky = y0 + plank * (0.3 + r() * 0.4);
      for (let k = 4; k >= 1; k--) { c.strokeStyle = `rgba(90,52,26,${0.1 + (4 - k) * 0.03})`; c.lineWidth = 1; c.beginPath(); c.ellipse(kx, ky, k * 3.2, k * 1.8, 0, 0, Math.PI * 2); c.stroke(); }
    }
  },
  wainscot(c, s, r) {
    c.fillStyle = '#efe6d6'; c.fillRect(0, 0, s, s);
    for (let col = 0; col < 2; col++) {
      const x = col * 128;
      c.fillStyle = 'rgba(120,90,60,0.08)'; c.fillRect(x, 0, 128, s);
      c.strokeStyle = 'rgba(92,60,36,0.45)'; c.lineWidth = 3; c.strokeRect(x + 16, 22, 96, s - 44);
      c.strokeStyle = 'rgba(255,248,232,0.7)'; c.lineWidth = 2; c.strokeRect(x + 22, 28, 84, s - 56);
      c.fillStyle = 'rgba(255,250,240,0.24)'; c.fillRect(x + 16, 22, 96, 4);
      for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(96,62,34,${0.04 + r() * 0.05})`; c.beginPath(); c.moveTo(x + r() * 128, 0); c.lineTo(x + r() * 128, s); c.stroke(); }
    }
  },
  rug(c, s, r) {
    c.fillStyle = '#8f3323'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#e0a02f'; c.fillRect(0, 0, s, 18); c.fillRect(0, s - 18, s, 18);
    c.fillStyle = '#1f4f8c'; c.fillRect(0, 22, s, 8); c.fillRect(0, s - 30, s, 8);
    c.fillStyle = '#e8c58a'; c.fillRect(0, 36, s, 3); c.fillRect(0, s - 39, s, 3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = 32 + i * 64, cy = 32 + j * 64;
      c.fillStyle = (i + j) % 2 ? '#d86b3a' : '#1f4f8c';
      c.beginPath(); c.moveTo(cx, cy - 22); c.lineTo(cx + 22, cy); c.lineTo(cx, cy + 22); c.lineTo(cx - 22, cy); c.closePath(); c.fill();
      c.fillStyle = '#f2d58a'; c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
    }
    for (let y = 0; y < s; y += 2) { c.fillStyle = `rgba(255,220,180,${0.02 + r() * 0.03})`; c.fillRect(0, y, s, 1); }
    for (let x = 0; x < s; x += 3) { c.fillStyle = 'rgba(40,10,6,0.05)'; c.fillRect(x, 0, 1, s); }
  },
  wallpaper(c, s, r) {
    c.fillStyle = '#2c3f73'; c.fillRect(0, 0, s, s);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 64;
      c.fillStyle = '#e3a33a';
      for (let k = 0; k < 4; k++) { c.save(); c.translate(x + 16, y + 16); c.rotate(k * Math.PI / 2); c.beginPath(); c.ellipse(0, -7, 4, 7, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      c.fillStyle = '#f0cf7a'; c.beginPath(); c.arc(x + 16, y + 16, 2.5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(226,170,70,0.35)'; c.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 4, x + 18, y); c.stroke(); }
  },
  stone(c, s, r) {
    c.fillStyle = '#8f8a84'; c.fillRect(0, 0, s, s);
    for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 64;
      const v = 0.82 + r() * 0.2;
      c.fillStyle = `rgb(${Math.round(240 * v)},${Math.round(236 * v)},${Math.round(230 * v)})`;
      c.beginPath(); c.roundRect(x + 2, y + 2, 60, 60, 7 + r() * 4); c.fill();
      c.strokeStyle = 'rgba(60,54,48,0.28)'; c.lineWidth = 1.2; c.stroke();
    }
    for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,36,32'},${0.03 + r() * 0.07})`; c.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); }
  },
  cobble(c, s, r) {
    c.fillStyle = '#5f5a55'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 110; i++) {
      const x = r() * s, y = r() * s, rx = 8 + r() * 7, ry = rx * (0.6 + r() * 0.3), v = 0.7 + r() * 0.3;
      c.fillStyle = `rgba(${Math.round(230 * v)},${Math.round(224 * v)},${Math.round(214 * v)},1)`;
      c.strokeStyle = 'rgba(40,36,32,0.55)'; c.lineWidth = 1.4;
      wrapped(s, x, y, rx, (px, py) => { c.beginPath(); c.ellipse(px, py, rx, ry, r() * Math.PI, 0, Math.PI * 2); c.fill(); c.stroke(); });
    }
  },
  asphalt(c, s, r) {
    c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '30,30,34'},${0.04 + r() * 0.12})`; c.fillRect(r() * s, r() * s, 0.8 + r() * 1.8, 0.8 + r() * 1.8); }
    for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(40,40,46,0.16)'; c.lineWidth = 1; let x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += r() * 22 - 11; y += r() * 18; c.lineTo(x, y); } c.stroke(); }
  },
  fabric(c, s, r) {
    c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { c.fillStyle = `rgba(60,50,40,${0.035 + r() * 0.03})`; c.fillRect(0, y, s, 1); }
    for (let x = 0; x < s; x += 3) { c.fillStyle = `rgba(255,255,250,${0.03 + r() * 0.03})`; c.fillRect(x, 0, 1, s); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(70,60,50,${0.05 + r() * 0.06})`; c.fillRect(r() * s, r() * s, 2 + r() * 4, 1); }
  },
  metal(c, s, r) {
    c.fillStyle = '#e4e2dc'; c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '50,46,40'},${r() * 0.1})`; c.fillRect(0, y, s, 1); }
    for (let i = 0; i < 30; i++) { c.strokeStyle = `rgba(40,36,30,${0.06 + r() * 0.08})`; c.lineWidth = 0.7; c.beginPath(); c.moveTo(r() * s, r() * s); c.lineTo(r() * s, r() * s); c.stroke(); }
  },
};

/** Greyscale height from albedo luminance. Returns false when pixels cannot be read. */
function heightFromAlbedo(src: HTMLCanvasElement, out: HTMLCanvasElement, s: number): boolean {
  const sc = src.getContext('2d') as Ctx | null;
  const oc = out.getContext('2d') as Ctx | null;
  if (!sc || !oc || typeof sc.getImageData !== 'function') return false;
  const img = sc.getImageData(0, 0, s, s);
  if (!img || !img.data || img.data.length !== s * s * 4) return false;
  const dst = oc.createImageData(s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const lum = 0.3 * img.data[i] + 0.59 * img.data[i + 1] + 0.11 * img.data[i + 2];
    dst.data[i] = dst.data[i + 1] = dst.data[i + 2] = lum;
    dst.data[i + 3] = 255;
  }
  oc.putImageData(dst, 0, 0);
  return true;
}

function canvas(s: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = s;
  return el;
}

function configure(tex: T.CanvasTexture, color: boolean): T.CanvasTexture {
  tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

const cache = new Map<TextureKind, TextureSet>();

/** One shared set per kind, built on first use. Headless audits get the same objects, without pixels. */
export function textureSet(kind: TextureKind): TextureSet {
  const hit = cache.get(kind);
  if (hit) return hit;
  const spec = TEXTURE_SPECS[kind];
  const s = TEXTURE_SIZE;
  const albedo = canvas(s);
  const ctx = albedo.getContext('2d') as Ctx;
  paint[kind](ctx, s, seededRandom(kind.length * 977 + s));
  const map = configure(new T.CanvasTexture(albedo), true);
  let bumpMap: T.CanvasTexture | null = null;
  if (spec.bump > 0) {
    const height = canvas(s);
    if (heightFromAlbedo(albedo, height, s)) bumpMap = configure(new T.CanvasTexture(height), false);
  }
  const set: TextureSet = {kind, map, bumpMap, worldSize: spec.worldSize, tintable: spec.tintable};
  cache.set(kind, set);
  return set;
}

/**
 * A texture for one kind with its own UV repeat. The clone shares the image source, so the GPU keeps
 * one upload per kind no matter how many repeats are used.
 */
const tiledCache = new Map<string, T.CanvasTexture>();
const tiledKey = (channel: string, kind: TextureKind, x: number, y: number) => `${channel}|${kind}|${x}|${y}`;

/** Clones of one kind at one repeat are shared, so equal surfaces reuse one texture object (and one budget entry). */
export function tiledMap(kind: TextureKind, repeatX = 1, repeatY = 1): T.CanvasTexture {
  const key = tiledKey('map', kind, repeatX, repeatY);
  let tex = tiledCache.get(key);
  if (!tex) {
    tex = textureSet(kind).map.clone();
    tex.repeat.set(repeatX, repeatY);
    tiledCache.set(key, tex);
  }
  return tex;
}

/** Bump clone with the same repeat as `tiledMap`. Null when the kind has no bump map. */
export function tiledBump(kind: TextureKind, repeatX = 1, repeatY = 1): T.CanvasTexture | null {
  const base = textureSet(kind).bumpMap;
  if (!base) return null;
  const key = tiledKey('bump', kind, repeatX, repeatY);
  let tex = tiledCache.get(key);
  if (!tex) {
    tex = base.clone();
    tex.repeat.set(repeatX, repeatY);
    tiledCache.set(key, tex);
  }
  return tex;
}

/** Forget cached sets. Used by tests and by a context-loss rebuild. */
export function clearTextureLibrary(): void {
  for (const tex of tiledCache.values()) tex.dispose();
  tiledCache.clear();
  for (const set of cache.values()) {
    set.map.dispose();
    set.bumpMap?.dispose();
  }
  cache.clear();
}

export function textureSourceCount(): number {
  return cache.size * 2;
}

/** Smallest power of two that holds `n`. */
export function ceilPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/**
 * A canvas with power-of-two sides that can hold a logical `w` x `h` drawing at its top-left corner.
 * Pair it with `cropToLogical`, which shows only the logical area, so the layout is unchanged.
 */
export function logicalCanvas(w: number, h: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = ceilPowerOfTwo(Math.max(1, Math.round(w)));
  el.height = ceilPowerOfTwo(Math.max(1, Math.round(h)));
  return el;
}

/** Map a canvas texture so the plane shows only the top-left `w` x `h` region of its canvas. */
export function cropToLogical(tex: T.Texture, w: number, h: number): T.Texture {
  const img = tex.image as {width?: number; height?: number} | undefined;
  const cw = img?.width || ceilPowerOfTwo(w), ch = img?.height || ceilPowerOfTwo(h);
  tex.repeat.set(w / cw, h / ch);
  tex.offset.set(0, 1 - h / ch);
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  return tex;
}
