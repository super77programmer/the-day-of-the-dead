/**
 * Material families and their procedural pattern functions. Each family is an original, authored
 * recipe: a palette, a physical tile size, a roughness band and a pattern. Nothing here is copied
 * from external artwork.
 */
import {clamp01, fbm, fract, mix, vnoise, voronoi} from './noise.ts';

export type Rgb = readonly [number, number, number];

export interface Palette {
  readonly shadow: Rgb;
  readonly base: Rgb;
  readonly light: Rgb;
  /** Motif, vein, rust, petal or crack colour. */
  readonly accent: Rgb;
  /** Joint, grout, border or second motif colour. */
  readonly secondary: Rgb;
}

export interface Variant {
  readonly id: string;
  readonly palette: Palette;
  readonly seed: number;
}

export type FamilyId =
  | 'plaster' | 'terracotta' | 'tile' | 'wood-aged' | 'wood-finished' | 'fabric' | 'rug' | 'paper'
  | 'wallpaper' | 'metal' | 'glass' | 'stone' | 'skin' | 'foliage' | 'flower' | 'candle-wax' | 'lantern';

export type MaterialClass = 'standard' | 'metal' | 'glass' | 'emissive';

export interface FamilySpec {
  readonly id: FamilyId;
  readonly label: string;
  readonly materialClass: MaterialClass;
  /** Metres covered by one texture tile along each axis. Repeats are derived from this. */
  readonly tileMetres: number;
  /** Roughness band [min, max]. Non-metal families stay in this band; metals use it too. */
  readonly roughness: readonly [number, number];
  /** Metalness: 0 for non-metals, 1 for metals. */
  readonly metalness: 0 | 1;
  /** Normal-map strength, from the height field. */
  readonly normalStrength: number;
  /** Hero families get the 512 px texture on the high tier. */
  readonly hero: boolean;
  /** Emissive intensity for lantern surfaces. Zero for everything else. */
  readonly emissiveIntensity: number;
  readonly variants: readonly Variant[];
}

/** Output of one pattern evaluation at one texel. */
export interface PatternSample {
  /** Height, 0..1, drives the normal map. */
  readonly h: number;
  /** Tone, 0..1. Mixes shadow to base to light. */
  readonly t: number;
  /** Accent mix, 0..1. */
  readonly m: number;
  /** Secondary mix, 0..1. */
  readonly g: number;
  /** Roughness, 0..1, mapped into the family band. */
  readonly r: number;
  /** Emission mask, 0..1. Lantern only. */
  readonly e: number;
}

const variant = (id: string, seed: number, palette: Palette): Variant => ({id, seed, palette});

const PAL = {
  lime: {shadow: [201, 173, 128], base: [233, 214, 176], light: [246, 236, 210], accent: [156, 107, 60], secondary: [186, 150, 100]},
  ochre: {shadow: [158, 96, 52], base: [207, 150, 96], light: [231, 189, 130], accent: [120, 70, 38], secondary: [170, 118, 72]},
  fired: {shadow: [122, 58, 31], base: [184, 97, 47], light: [217, 138, 78], accent: [74, 36, 21], secondary: [150, 78, 40]},
  glaze: {shadow: [29, 58, 102], base: [47, 95, 143], light: [95, 163, 184], accent: [242, 181, 49], secondary: [241, 230, 207]},
  oakAged: {shadow: [74, 46, 28], base: [125, 82, 50], light: [167, 122, 76], accent: [46, 31, 21], secondary: [95, 74, 58]},
  oakHoney: {shadow: [90, 47, 26], base: [154, 90, 44], light: [201, 138, 75], accent: [58, 29, 16], secondary: [110, 59, 32]},
  indigoCloth: {shadow: [30, 36, 78], base: [61, 74, 134], light: [93, 111, 176], accent: [240, 180, 41], secondary: [40, 47, 92]},
  tealCloth: {shadow: [31, 91, 90], base: [47, 128, 119], light: [85, 167, 154], accent: [240, 180, 41], secondary: [25, 70, 69]},
  rugFire: {shadow: [107, 31, 26], base: [162, 58, 34], light: [208, 106, 44], accent: [232, 177, 58], secondary: [31, 58, 107]},
  paper: {shadow: [200, 180, 139], base: [230, 215, 180], light: [247, 239, 217], accent: [181, 138, 82], secondary: [212, 196, 160]},
  damask: {shadow: [28, 37, 80], base: [43, 58, 116], light: [75, 94, 163], accent: [217, 165, 58], secondary: [240, 226, 189]},
  brass: {shadow: [122, 85, 32], base: [200, 150, 47], light: [243, 210, 122], accent: [155, 106, 31], secondary: [180, 130, 40]},
  iron: {shadow: [36, 38, 43], base: [61, 64, 72], light: [106, 110, 120], accent: [122, 59, 34], secondary: [80, 84, 92]},
  glass: {shadow: [158, 201, 196], base: [198, 230, 224], light: [238, 249, 245], accent: [255, 255, 255], secondary: [176, 214, 208]},
  limestone: {shadow: [138, 124, 105], base: [179, 164, 140], light: [217, 205, 182], accent: [110, 98, 84], secondary: [125, 112, 96]},
  skinLight: {shadow: [196, 128, 96], base: [232, 180, 143], light: [246, 205, 170], accent: [199, 120, 90], secondary: [214, 150, 120]},
  skinMedium: {shadow: [122, 74, 48], base: [183, 118, 76], light: [206, 145, 102], accent: [150, 84, 60], secondary: [165, 100, 68]},
  skinDeep: {shadow: [72, 40, 26], base: [122, 74, 46], light: [150, 98, 64], accent: [88, 48, 30], secondary: [104, 62, 38]},
  foliage: {shadow: [31, 74, 46], base: [63, 122, 60], light: [120, 168, 90], accent: [183, 210, 122], secondary: [44, 90, 51]},
  marigold: {shadow: [181, 82, 15], base: [232, 150, 42], light: [255, 209, 102], accent: [196, 84, 26], secondary: [47, 107, 47]},
  wax: {shadow: [217, 189, 133], base: [239, 217, 166], light: [255, 244, 218], accent: [230, 201, 143], secondary: [230, 201, 143]},
  lantern: {shadow: [140, 47, 29], base: [232, 116, 42], light: [255, 193, 90], accent: [91, 31, 16], secondary: [255, 224, 138]},
} as const satisfies Record<string, Palette>;

export const FAMILIES: readonly FamilySpec[] = [
  {id: 'plaster', label: 'Painted plaster (lime wash)', materialClass: 'standard', tileMetres: 2.4, roughness: [0.8, 0.95], metalness: 0, normalStrength: 3, hero: true, emissiveIntensity: 0,
    variants: [variant('lime', 11, PAL.lime), variant('ochre', 12, PAL.ochre)]},
  {id: 'terracotta', label: 'Terracotta (fired clay)', materialClass: 'standard', tileMetres: 0.6, roughness: [0.7, 0.9], metalness: 0, normalStrength: 4, hero: false, emissiveIntensity: 0,
    variants: [variant('fired', 21, PAL.fired)]},
  {id: 'tile', label: 'Glazed ceramic tile (talavera-style)', materialClass: 'standard', tileMetres: 0.4, roughness: [0.2, 0.35], metalness: 0, normalStrength: 1.5, hero: true, emissiveIntensity: 0,
    variants: [variant('glaze', 31, PAL.glaze)]},
  {id: 'wood-aged', label: 'Aged wood (weathered planks)', materialClass: 'standard', tileMetres: 1.2, roughness: [0.75, 0.85], metalness: 0, normalStrength: 4, hero: false, emissiveIntensity: 0,
    variants: [variant('oak', 41, PAL.oakAged)]},
  {id: 'wood-finished', label: 'Finished wood (oiled, polished)', materialClass: 'standard', tileMetres: 1.2, roughness: [0.36, 0.5], metalness: 0, normalStrength: 2, hero: true, emissiveIntensity: 0,
    variants: [variant('honey', 51, PAL.oakHoney)]},
  {id: 'fabric', label: 'Woven fabric', materialClass: 'standard', tileMetres: 0.5, roughness: [0.85, 0.95], metalness: 0, normalStrength: 2, hero: false, emissiveIntensity: 0,
    variants: [variant('indigo', 61, PAL.indigoCloth), variant('teal', 62, PAL.tealCloth)]},
  {id: 'rug', label: 'Woven rug with border', materialClass: 'standard', tileMetres: 1.6, roughness: [0.85, 0.95], metalness: 0, normalStrength: 2, hero: false, emissiveIntensity: 0,
    variants: [variant('fire', 71, PAL.rugFire)]},
  {id: 'paper', label: 'Handmade paper', materialClass: 'standard', tileMetres: 1.0, roughness: [0.88, 0.98], metalness: 0, normalStrength: 0.8, hero: false, emissiveIntensity: 0,
    variants: [variant('sheet', 81, PAL.paper)]},
  {id: 'wallpaper', label: 'Damask-style wallpaper', materialClass: 'standard', tileMetres: 0.9, roughness: [0.8, 0.92], metalness: 0, normalStrength: 1, hero: false, emissiveIntensity: 0,
    variants: [variant('damask', 91, PAL.damask)]},
  {id: 'metal', label: 'Metal (brass and wrought iron)', materialClass: 'metal', tileMetres: 0.6, roughness: [0.3, 0.5], metalness: 1, normalStrength: 1, hero: false, emissiveIntensity: 0,
    variants: [variant('brass', 101, PAL.brass), variant('iron', 102, PAL.iron)]},
  {id: 'glass', label: 'Glass (window pane)', materialClass: 'glass', tileMetres: 1.0, roughness: [0.03, 0.08], metalness: 0, normalStrength: 0.3, hero: false, emissiveIntensity: 0,
    variants: [variant('pane', 111, PAL.glass)]},
  {id: 'stone', label: 'Limestone blocks', materialClass: 'standard', tileMetres: 1.6, roughness: [0.72, 0.9], metalness: 0, normalStrength: 5, hero: true, emissiveIntensity: 0,
    variants: [variant('limestone', 121, PAL.limestone)]},
  {id: 'skin', label: 'Skin (three tones)', materialClass: 'standard', tileMetres: 0.5, roughness: [0.5, 0.62], metalness: 0, normalStrength: 0.6, hero: true, emissiveIntensity: 0,
    variants: [variant('light', 131, PAL.skinLight), variant('medium', 132, PAL.skinMedium), variant('deep', 133, PAL.skinDeep)]},
  {id: 'foliage', label: 'Foliage (leaves with veins)', materialClass: 'standard', tileMetres: 0.6, roughness: [0.5, 0.66], metalness: 0, normalStrength: 2, hero: false, emissiveIntensity: 0,
    variants: [variant('leaf', 141, PAL.foliage)]},
  {id: 'flower', label: 'Marigold petals', materialClass: 'standard', tileMetres: 0.4, roughness: [0.45, 0.6], metalness: 0, normalStrength: 1, hero: true, emissiveIntensity: 0,
    variants: [variant('marigold', 151, PAL.marigold)]},
  {id: 'candle-wax', label: 'Candle wax', materialClass: 'standard', tileMetres: 0.5, roughness: [0.42, 0.6], metalness: 0, normalStrength: 1, hero: false, emissiveIntensity: 0,
    variants: [variant('cream', 161, PAL.wax)]},
  {id: 'lantern', label: 'Emissive paper lantern', materialClass: 'emissive', tileMetres: 0.5, roughness: [0.85, 0.95], metalness: 0, normalStrength: 1, hero: false, emissiveIntensity: 1.2,
    variants: [variant('paper', 171, PAL.lantern)]},
];

export function familyById(id: FamilyId): FamilySpec {
  const spec = FAMILIES.find(f => f.id === id);
  if (!spec) throw new Error(`unknown material family: ${id}`);
  return spec;
}

/** Pattern evaluation for one family at normalised coordinates (u, v) in [0, 1). */
export function samplePattern(id: FamilyId, u: number, v: number, seed: number): PatternSample {
  switch (id) {
    case 'plaster': {
      const body = fbm(u, v, 4, 4, seed);
      const trowel = fbm(u, v, 2, 2, seed + 5);
      const ridge = 1 - Math.abs(2 * fbm(u, v, 6, 3, seed + 9) - 1);
      const crack = ridge > 0.994 ? 1 : 0;
      const grain = vnoise(u, v, 96, 96, seed + 13);
      return {h: 0.7 * body + 0.3 * trowel, t: clamp01(0.15 + 0.7 * body + 0.15 * (grain - 0.5)), m: crack * 0.8, g: 0, r: 0.4 + 0.6 * fbm(u, v, 12, 2, seed + 17), e: 0};
    }
    case 'terracotta': {
      const body = fbm(u, v, 8, 4, seed);
      const pore = vnoise(u, v, 64, 64, seed + 3) > 0.955 ? 1 : 0;
      const course = fract(v * 4) < 0.04 ? 1 : 0;
      return {h: clamp01(body - 0.2 * course), t: clamp01(0.2 + 0.7 * body), m: pore * 0.9, g: course * 0.35, r: 0.5 + 0.4 * body, e: 0};
    }
    case 'tile': {
      // Two by two tiles per texture. Each tile has a grout border, a marigold rosette, and a glaze crackle.
      const cu = fract(u * 2), cv = fract(v * 2);
      const du = cu - 0.5, dv = cv - 0.5;
      const edge = Math.max(Math.abs(du), Math.abs(dv));
      const grout = edge > 0.47 ? 1 : 0;
      const rad = Math.sqrt(du * du + dv * dv);
      const rosette = rad < 0.14 ? 1 : 0;
      const ring = rad > 0.2 && rad < 0.23 ? 1 : 0;
      const crackle = vnoise(u, v, 48, 48, seed + 2);
      return {
        h: grout ? 0.1 : 0.7 + 0.2 * (crackle - 0.5),
        t: clamp01(0.45 + 0.35 * (fbm(u, v, 6, 3, seed) - 0.5) + 0.1 * ring),
        m: rosette ? 1 : 0,
        g: grout,
        r: 0.15 + 0.2 * crackle,
        e: 0,
      };
    }
    case 'wood-aged':
    case 'wood-finished': {
      const aged = id === 'wood-aged';
      const planks = 6;
      const pIndex = Math.floor(v * planks);
      const seam = fract(v * planks) < 0.025 ? 1 : 0;
      const plankTint = (vnoise(pIndex / planks, 0.5, planks, 1, seed + 7) - 0.5) * 0.25;
      // Grain: low frequency across the plank, high frequency across the grain direction (along u).
      const grain = vnoise(u, v, 2, aged ? 40 : 72, seed + 3);
      const fine = vnoise(u, v, 8, 160, seed + 4);
      const speck = aged && vnoise(u, v, 64, 64, seed + 5) > 0.9 ? 1 : 0;
      return {
        h: clamp01(0.55 + 0.35 * (grain - 0.5) - 0.3 * seam),
        t: clamp01(0.45 + 0.5 * (grain - 0.5) + plankTint + 0.08 * (fine - 0.5)),
        m: speck * 0.5,
        g: seam * 0.8,
        r: aged ? 0.6 + 0.4 * grain : 0.25 + 0.25 * grain,
        e: 0,
      };
    }
    case 'fabric': {
      const a = fract(u * 32), b = fract(v * 32);
      const over = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 === 0;
      const threadU = Math.abs(2 * a - 1), threadV = Math.abs(2 * b - 1);
      const slub = vnoise(u, v, 24, 24, seed + 1);
      return {
        h: clamp01(0.5 + 0.25 * (over ? threadU : threadV) - 0.2 * (1 - slub)),
        t: clamp01(0.4 + (over ? 0.2 : 0) + 0.2 * (slub - 0.5)),
        m: 0,
        g: 0,
        r: 0.85 + 0.1 * slub,
        e: 0,
      };
    }
    case 'rug': {
      const du = u - 0.5, dv = v - 0.5;
      const diamond = Math.abs(du) + Math.abs(dv);
      const edge = Math.max(Math.abs(du), Math.abs(dv));
      const border = edge > 0.42 ? 1 : 0;
      const bands = fract(diamond * 6) < 0.12 ? 1 : 0;
      const field = fbm(u, v, 3, 2, seed + 2);
      const weave = vnoise(u, v, 96, 96, seed + 3);
      return {
        h: clamp01(0.4 + 0.2 * (weave - 0.5) + (border ? 0.2 : 0)),
        t: clamp01(0.5 + 0.25 * (field - 0.5) + 0.05 * (weave - 0.5)),
        m: border ? 1 : bands * 0.7,
        g: !border && diamond < 0.2 ? 0.8 : 0,
        r: 0.85 + 0.1 * weave,
        e: 0,
      };
    }
    case 'paper': {
      const fibre = 0.5 * vnoise(u, v, 128, 16, seed) + 0.5 * vnoise(u, v, 16, 128, seed + 1);
      const deckle = Math.min(Math.min(u, v), Math.min(1 - u, 1 - v)) < 0.012 ? 1 : 0;
      return {h: clamp01(0.45 + 0.3 * (fibre - 0.5)), t: clamp01(0.5 + 0.3 * (fibre - 0.5)), m: deckle * 0.7, g: 0, r: 0.9 + 0.08 * fibre, e: 0};
    }
    case 'wallpaper': {
      const cu = fract(u * 4), cv = fract(v * 4);
      const d = Math.abs(cu - 0.5) + Math.abs(cv - 0.5);
      const outline = Math.abs(d - 0.36) < 0.03 ? 1 : 0;
      const dot = d < 0.08 ? 1 : 0;
      const ground = fbm(u, v, 16, 2, seed);
      return {h: clamp01(0.4 + 0.2 * (ground - 0.5) + 0.2 * outline), t: clamp01(0.4 + 0.2 * ground), m: dot ? 1 : outline * 0.8, g: outline ? 0 : d < 0.22 ? 0.4 : 0, r: 0.8 + 0.12 * ground, e: 0};
    }
    case 'metal': {
      // Brushed metal: streaks run along u. Rust (accent) appears on the iron variant through its own mask.
      const streak = vnoise(u, v, 1, 256, seed);
      const pit = vnoise(u, v, 40, 40, seed + 2) > 0.86 ? 1 : 0;
      return {h: clamp01(0.5 + 0.2 * (streak - 0.5)), t: clamp01(0.45 + 0.4 * (streak - 0.5)), m: pit * 0.6, g: 0, r: 0.3 + 0.2 * fbm(u, v, 6, 2, seed + 3), e: 0};
    }
    case 'glass': {
      const wave = fbm(u, v, 4, 2, seed);
      const sheen = vnoise(u, v, 1, 96, seed + 1) > 0.8 ? 1 : 0;
      return {h: clamp01(0.5 + 0.04 * (wave - 0.5)), t: clamp01(0.5 + 0.2 * (wave - 0.5)), m: sheen * 0.5, g: 0, r: 0.03 + 0.05 * wave, e: 0};
    }
    case 'stone': {
      // Four by four cells per texture: each cell is one irregular block with a dark joint at its edge.
      const cell = voronoi(u, v, 4, seed);
      const joint = cell.f2 - cell.f1 < 0.08 ? 1 : 0;
      const pitting = vnoise(u, v, 72, 72, seed + 4);
      return {
        h: clamp01(0.5 + 0.4 * (0.5 - cell.f1) - 0.4 * joint + 0.1 * (pitting - 0.5)),
        t: clamp01(0.35 + 0.4 * cell.cell + 0.1 * (pitting - 0.5)),
        m: pitting > 0.85 ? 0.6 : 0,
        g: joint * 0.9,
        r: 0.72 + 0.18 * pitting,
        e: 0,
      };
    }
    case 'skin': {
      const tone = fbm(u, v, 8, 3, seed);
      const pore = vnoise(u, v, 128, 128, seed + 3) > 0.9 ? 1 : 0;
      return {h: clamp01(0.5 + 0.1 * (tone - 0.5)), t: clamp01(0.42 + 0.5 * (tone - 0.5) + 0.12 * (pore - 0.5)), m: pore * 0.5, g: 0, r: 0.5 + 0.12 * tone, e: 0};
    }
    case 'foliage': {
      // Leaves in a 6x6 grid: a midrib along the cell's centre, lateral veins, and a mottled face.
      const cu = fract(u * 6), cv = fract(v * 6);
      const mid = Math.abs(cu - 0.5) < 0.025 ? 1 : 0;
      const lateral = Math.abs(fract(cv * 5 + cu * 0.8) - 0.5) < 0.02 ? 1 : 0;
      const mottle = fbm(u, v, 12, 3, seed);
      return {h: clamp01(0.4 + 0.3 * mottle + 0.2 * mid), t: clamp01(0.3 + 0.6 * mottle), m: mid || lateral ? 0.7 : 0, g: mottle > 0.7 ? 0.4 : 0, r: 0.5 + 0.15 * mottle, e: 0};
    }
    case 'flower': {
      // Two by two marigolds per texture: concentric petal rings, a dark centre and fine vein lines.
      const cu = fract(u * 2), cv = fract(v * 2);
      const rad = Math.sqrt((cu - 0.5) * (cu - 0.5) + (cv - 0.5) * (cv - 0.5));
      const petal = fract(rad * 7);
      const centre = rad < 0.08 ? 1 : 0;
      const vein = Math.abs(fract(rad * 20) - 0.5) < 0.03 ? 1 : 0;
      const bloom = fbm(u, v, 6, 2, seed);
      return {
        h: clamp01(0.3 + 0.6 * (1 - Math.abs(2 * petal - 1)) * (rad < 0.45 ? 1 : 0.2)),
        t: clamp01(0.4 + 0.5 * (1 - rad) + 0.1 * (bloom - 0.5)),
        m: centre ? 1 : vein * 0.5,
        g: rad > 0.46 ? 0.7 : 0,
        r: 0.45 + 0.15 * bloom,
        e: 0,
      };
    }
    case 'candle-wax': {
      const drip = vnoise(u, v, 32, 2, seed + 1) > 0.62 ? 1 : 0;
      const body = fbm(u, v, 6, 3, seed);
      return {h: clamp01(0.5 + 0.3 * (body - 0.5)), t: clamp01(0.5 + 0.8 * (body - 0.5)), m: drip * 0.3, g: 0, r: 0.42 + 0.18 * body, e: 0};
    }
    case 'lantern': {
      // Paper panels with vertical ribs. The lit paper glows brighter in its centre and fades near the ribs.
      const cu = fract(u * 8);
      const rib = Math.abs(cu - 0.5) > 0.46 ? 1 : 0;
      const fibre = vnoise(u, v, 64, 64, seed);
      const glow = 1 - Math.abs(cu - 0.5) * 1.2;
      const e = clamp01((0.6 + 0.4 * glow) * (rib ? 0.3 : 1) * (0.9 + 0.1 * fibre));
      return {h: clamp01(0.5 - 0.4 * rib + 0.05 * (fibre - 0.5)), t: clamp01(0.5 + 0.4 * glow), m: rib ? 1 : 0, g: e > 0.8 ? 0.5 : 0, r: 0.85 + 0.1 * fibre, e};
    }
  }
}

export function lerpRgb(a: Rgb, b: Rgb, t: number): [number, number, number] {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
