import * as T from 'three';

/** Cohesive Día de Muertos interior palette: marigold, indigo, warm candle. */
export const PALETTE = {
  marigold: 0xf29821,   // cempasúchil orange / warm marigold
  indigo:   0x485b91,   // deep indigo blue
  candle:   0xffe29a,   // warm candle flame
  cream:    0xf8e4bd,
  terra:    0xa34e34,
  rose:     0xbf4f68,
  teal:     0x268e91,
  wood:     0x693e30,
  woodLight:0xaf7548,
  gold:     0xf0bd63,
  dark:     0x291d29,
  pink:     0xe83c78,
  purple:   0x813f8b,
  ochre:    0xd18a41,
  paperTeal:0x46b5a4,
} as const;

/** Build a procedural DataTexture headlessly (no DOM, no GL). Deterministic seed. */
export function makeProceduralTexture(kind: string, size = 256): T.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const rng = (() => { let s = kind.length * 123 + 7283; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; })();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let r = 240, g = 228, b = 190;
      const n = (Math.sin(x * 0.17) * 0.5 + Math.cos(y * 0.13) * 0.5 + 1) / 2;
      const u = rng();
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
      } else if (kind === 'cloth') {
        r = 169 + u * 10; g = 42 + u * 8; b = 96 + u * 6;
      }
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.needsUpdate = true;
  tex.name = `procedural-${kind}`;
  return tex;
}

const TEX_CACHE = new Map<string, T.DataTexture>();
export function tex(kind: string): T.Texture {
  if (!TEX_CACHE.has(kind)) TEX_CACHE.set(kind, makeProceduralTexture(kind));
  return TEX_CACHE.get(kind)!;
}

/** Standard material helper. */
export function mat(color: number | string, roughness = 0.85, map?: T.Texture): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({ color, roughness, ...(map ? { map } : {}) });
}

/** Whether a colour is within the cohesive palette (tolerance 0.18 in RGB distance). */
export function isPaletteColor(color: T.ColorRepresentation | null | undefined): boolean {
  if (!color) return false;
  const c = new T.Color(color);
  const dist = (a: T.Color, b: T.Color) => Math.sqrt(Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2));
  return Object.values(PALETTE).some(v => dist(c, new T.Color(v)) < 0.18);
}
