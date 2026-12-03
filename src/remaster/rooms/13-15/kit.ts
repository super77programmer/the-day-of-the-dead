// Shared procedural kit for remastered interiors 13-15 (lane 05).
// Everything here is original: deterministic canvas-free textures baked into DataTextures,
// shared materials and geometries, a shell builder, windows, contact shadows and figures
// with explicit facial components (high tier) or an authored face decal (low tier).
import * as T from 'three';

export type Quality = 'high' | 'low';
export type V3 = [number, number, number];
export type Kind = 'floor' | 'ceiling' | 'wall' | 'window' | 'furniture' | 'prop' | 'decor' | 'character';

export const PAL = {
  plaster: '#e8d3ac',
  plasterWarm: '#e2b98a',
  plasterDeep: '#c99a6a',
  terracotta: '#b65a36',
  terracottaDeep: '#8a3f26',
  indigo: '#2d3468',
  indigoDeep: '#1c2044',
  marigold: '#e7a52d',
  marigoldDeep: '#b97917',
  turquoise: '#5e9a93',
  turquoiseDeep: '#3b736d',
  cream: '#f3e6c6',
  woodDark: '#5a3923',
  woodMid: '#8b5b36',
  woodLight: '#b98352',
  wax: '#f5ead0',
  rose: '#b86170',
  green: '#557a4e',
  ink: '#2a2220',
  brass: '#b28b43',
  skyTop: '#2b2f63',
  skyBottom: '#e9a54a',
} as const;

export const SKIN = ['#c98d64', '#a86c47', '#8d5636'] as const;
export const HAIR = ['#1f1a18', '#4a3426', '#8f8a84'] as const;

type RGB = [number, number, number];
type Pix = number[];

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hex(c: string): RGB {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const clamp8 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const lerp3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul3 = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** Periodic value noise in [0,1]: inputs wrap every 1.0, so tiles seamlessly. */
function periodicNoise(rand: () => number, n: number) {
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  return (u: number, v: number): number => {
    const x = u * n, y = v * n;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const tx = x - x0, ty = y - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const i0 = ((y0 % n) + n) % n, i1 = (((y0 + 1) % n) + n) % n;
    const j0 = ((x0 % n) + n) % n, j1 = (((x0 + 1) % n) + n) % n;
    const a = g[i0 * n + j0], b = g[i0 * n + j1], c = g[i1 * n + j0], d = g[i1 * n + j1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

const texCache = new Map<string, T.DataTexture>();

/** Bakes a size x size RGBA texture once per key. Shared textures are counted once by the audit. */
function bake(key: string, size: number, fn: (u: number, v: number) => Pix): T.DataTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = fn(x / size, y / size);
      const i = (y * size + x) * 4;
      data[i] = clamp8(p[0]);
      data[i + 1] = clamp8(p[1]);
      data[i + 2] = clamp8(p[2]);
      data[i + 3] = clamp8(p[3] ?? 255);
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.name = key;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

export const textures = {
  plaster(tint: string, seed: number) {
    const base = hex(tint), n1 = periodicNoise(rng(seed), 4), n2 = periodicNoise(rng(seed + 1), 16), n3 = periodicNoise(rng(seed + 2), 64);
    return bake(`plaster:${tint}:${seed}`, 256, (u, v) => {
      const k = 0.93 + 0.06 * n1(u, v) + 0.03 * n2(u, v) + 0.015 * (n3(u, v) - 0.5);
      return mul3(base, k);
    });
  },
  planks(tone: string, seed: number) {
    const base = hex(tone), r = rng(seed), tones = [0, 1, 2, 3].map(() => 0.9 + 0.2 * r()), gr = periodicNoise(rng(seed + 5), 8);
    return bake(`planks:${tone}:${seed}`, 256, (u, v) => {
      const p = Math.floor(u * 4), fu = u * 4 - p;
      const seam = fu < 0.012 || fu > 0.988 ? 0.55 : 1;
      const grain = 0.9 + 0.12 * Math.sin(2 * Math.PI * (v * 6 + gr(u * 2, v) * 1.5));
      return mul3(base, tones[p] * grain * seam * (0.96 + 0.06 * gr(u * 8, v * 8)));
    });
  },
  wood(dark: string, light: string, seed: number) {
    const a = hex(dark), b = hex(light), n = periodicNoise(rng(seed), 8);
    return bake(`wood:${dark}:${light}:${seed}`, 256, (u, v) => {
      const s = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 9 + 0.5 * n(u, v)));
      return lerp3(a, b, s * 0.8 + 0.2 * n(u * 2, v * 2));
    });
  },
  wainscot(tint: string, seed: number) {
    const base = hex(tint), n = periodicNoise(rng(seed), 8);
    return bake(`wainscot:${tint}:${seed}`, 256, (u, v) => {
      const groove = Math.min(((u * 2) % 1), 1 - ((u * 2) % 1)) < 0.03 || v < 0.05 || v > 0.95 || (v > 0.46 && v < 0.5);
      return mul3(base, (groove ? 0.7 : 1) * (0.96 + 0.06 * n(u, v)));
    });
  },
  tile(a: string, b: string, grout: string, seed: number) {
    const ca = hex(a), cb = hex(b), cg = hex(grout), n = periodicNoise(rng(seed), 8);
    return bake(`tile:${a}:${b}:${seed}`, 256, (u, v) => {
      const fu = (u * 4) % 1, fv = (v * 4) % 1;
      if (fu < 0.04 || fv < 0.04) return cg;
      const d = Math.abs(fu - 0.5) + Math.abs(fv - 0.5);
      const base = d < 0.22 ? cb : ca;
      return mul3(base, 0.95 + 0.07 * n(u, v));
    });
  },
  rug(bg: string, c1: string, c2: string, c3: string) {
    const bgc = hex(bg), c1c = hex(c1), c2c = hex(c2), c3c = hex(c3), n = periodicNoise(rng(91), 16);
    return bake(`rug:${bg}:${c1}:${c2}:${c3}`, 256, (u, v) => {
      const edge = u < 0.07 || u > 0.93 || v < 0.07 || v > 0.93;
      if (edge) return mul3(c1c, 0.9 + 0.1 * n(u, v));
      const fu = (u * 6) % 1, fv = (v * 6) % 1;
      const d = Math.abs(fu - 0.5) + Math.abs(fv - 0.5);
      if (d < 0.18) return c2c;
      if (d < 0.26) return c3c;
      return mul3(bgc, 0.94 + 0.08 * n(u, v));
    });
  },
  fabric(tint: string, seed: number) {
    const base = hex(tint), n = periodicNoise(rng(seed), 16);
    return bake(`fabric:${tint}:${seed}`, 256, (u, v) => {
      const weave = 0.5 + 0.5 * Math.sin(2 * Math.PI * u * 32) * Math.sin(2 * Math.PI * v * 32);
      return mul3(base, 0.9 + 0.06 * weave + 0.05 * n(u, v));
    });
  },
  paper(tint: string, seed: number) {
    const base = hex(tint), n = periodicNoise(rng(seed), 8);
    return bake(`paper:${tint}:${seed}`, 128, (u, v) => {
      const line = (v * 16) % 1 < 0.04 ? 0.93 : 1;
      return mul3(base, line * (0.97 + 0.04 * n(u, v)));
    });
  },
  /** Dusk courtyard seen through a window: indigo to marigold sky, terracotta roofs, lantern glints. */
  skyView(seed: number) {
    const top = hex(PAL.skyTop), bottom = hex(PAL.skyBottom), roof = hex(PAL.terracottaDeep), n = periodicNoise(rng(seed), 8);
    return bake(`sky-view:${seed}`, 256, (u, v) => {
      const skyCol = lerp3(top, bottom, Math.pow(v, 1.6));
      const roofLine = 0.68 + 0.05 * Math.sin(2 * Math.PI * u * 3) + 0.03 * n(u, 0.5);
      if (v < roofLine) {
        const lamp = (Math.abs((u * 9) % 1 - 0.5) < 0.04 && (v * 5) % 1 > 0.2 && (v * 5) % 1 < 0.6) ? 1.0 : 0;
        return lamp ? [255, 200, 110] : skyCol;
      }
      return mul3(roof, 0.85 + 0.1 * n(u * 4, v * 4));
    });
  },
  /** Radial alpha falloff for contact shadows. */
  shadowDot() {
    return bake('shadow-dot', 64, (u, v) => {
      const r = Math.hypot(u - 0.5, v - 0.5) * 2;
      return [20, 12, 8, r < 1 ? 255 * (1 - r) * (1 - r) : 0];
    });
  },
  /** Papel picado: a row of scalloped colour bands with cut rosettes. Opaque, reads as a painted paper flag. */
  papel(c1: string, c2: string, seed: number) {
    const a = hex(c1), b = hex(c2), n = periodicNoise(rng(seed), 8);
    return bake(`papel:${c1}:${c2}:${seed}`, 128, (u, v) => {
      const wave = 0.5 + 0.5 * Math.cos(2 * Math.PI * (u * 3));
      const rose = Math.hypot(((u * 3) % 1) - 0.5, ((v * 2) % 1) - 0.5) < 0.12;
      const band = (u * 3) % 1 < 0.5 ? a : b;
      if (rose) return mul3(band, 0.45 + 0.1 * wave);
      return mul3(band, 0.95 + 0.05 * n(u, v));
    });
  },
  /** Painted-photo frame content: muted portrait with a warm background. Original art, no photographs. */
  portrait(seed: number) {
    const bg = hex(PAL.plasterDeep), n = periodicNoise(rng(seed), 8);
    return bake(`portrait:${seed}`, 128, (u, v) => {
      const dx = (u - 0.5) / 0.22, dy = (v - 0.48) / 0.3;
      const inFace = dx * dx + dy * dy < 1;
      const shoulders = v > 0.8 && Math.abs(u - 0.5) < 0.32;
      if (inFace) return [196 + 12 * n(u, v), 140 + 8 * n(u, v), 104];
      if (shoulders) return [96, 52, 50];
      return mul3(bg, 0.85 + 0.12 * n(u, v));
    });
  },
  /** Face decal for the low-tier character LOD: eyes, brows, nose and mouth on a transparent card. */
  faceDecal(skin: string) {
    const s = hex(skin);
    return bake(`face-decal:${skin}`, 64, (u, v) => {
      const x = u, y = 1 - v;
      const inFace = Math.hypot((x - 0.5) / 0.5, (y - 0.5) / 0.5) < 1;
      if (!inFace) return [0, 0, 0, 0];
      const eyeL = Math.hypot((x - 0.36) / 0.09, (y - 0.56) / 0.05) < 1;
      const eyeR = Math.hypot((x - 0.64) / 0.09, (y - 0.56) / 0.05) < 1;
      const pupil = Math.hypot((x - 0.36) / 0.035, (y - 0.56) / 0.035) < 1 || Math.hypot((x - 0.64) / 0.035, (y - 0.56) / 0.035) < 1;
      if (pupil) return [30, 22, 20, 255];
      if (eyeL || eyeR) return [245, 240, 232, 255];
      const brow = (Math.abs(y - 0.68) < 0.025 && (Math.abs(x - 0.36) < 0.1 || Math.abs(x - 0.64) < 0.1));
      if (brow) return [46, 30, 24, 255];
      const nose = Math.abs(x - 0.5) < 0.025 && y > 0.4 && y < 0.56;
      if (nose) return [mul3(s, 0.78)[0], mul3(s, 0.78)[1], mul3(s, 0.78)[2], 255];
      const mouth = Math.abs(x - 0.5) < 0.12 && Math.abs(y - 0.3 - 0.02 * Math.sin(Math.PI * (x - 0.5) / 0.12)) < 0.022;
      if (mouth) return [142, 52, 56, 255];
      return [s[0], s[1], s[2], 255];
    });
  },
};

const matCache = new Map<string, T.MeshStandardMaterial>();

export interface MatSpec {
  map?: T.Texture;
  color?: string;
  roughness: number;
  metalness?: number;
  family: string;
  emissive?: string;
  emissiveIntensity?: number;
  emissiveMap?: T.Texture;
  transparent?: boolean;
  opacity?: number;
  alphaTest?: number;
  depthWrite?: boolean;
  side?: T.Side;
}

/** One material per key, shared by every mesh that uses it. Metalness is 0 unless the family is metal. */
export function material(key: string, spec: MatSpec): T.MeshStandardMaterial {
  const hit = matCache.get(key);
  if (hit) return hit;
  const m = new T.MeshStandardMaterial({
    map: spec.map ?? null,
    color: spec.color ?? '#ffffff',
    roughness: spec.roughness,
    metalness: spec.family === 'metal' ? (spec.metalness ?? 0.6) : 0,
    emissive: new T.Color(spec.emissive ?? '#000000'),
    emissiveIntensity: spec.emissiveIntensity ?? 0,
    emissiveMap: spec.emissiveMap ?? null,
    transparent: spec.transparent ?? false,
    opacity: spec.opacity ?? 1,
    alphaTest: spec.alphaTest ?? 0,
    depthWrite: spec.depthWrite ?? true,
    side: spec.side ?? T.FrontSide,
  });
  m.name = key;
  m.userData = {family: spec.family, textured: !!spec.map};
  matCache.set(key, m);
  return m;
}

const geoCache = new Map<string, T.BufferGeometry>();
function scaleBoxUV(g: T.BufferGeometry, w: number, h: number, d: number, tile: number) {
  const uv = g.attributes.uv as T.BufferAttribute;
  const dims: Array<[number, number]> = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  dims.forEach(([du, dv], face) => {
    const su = du / tile, sv = dv / tile;
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
  });
  uv.needsUpdate = true;
}
export function boxGeo(w: number, h: number, d: number, tile = 0.6): T.BufferGeometry {
  const key = `box:${w.toFixed(4)}:${h.toFixed(4)}:${d.toFixed(4)}:${tile}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = new T.BoxGeometry(w, h, d);
  scaleBoxUV(g, w, h, d, tile);
  geoCache.set(key, g);
  return g;
}
export function cylGeo(rTop: number, rBot: number, h: number, seg: number): T.BufferGeometry {
  const key = `cyl:${rTop.toFixed(4)}:${rBot.toFixed(4)}:${h.toFixed(4)}:${seg}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = new T.CylinderGeometry(rTop, rBot, h, seg);
  geoCache.set(key, g);
  return g;
}
function unitGeo(name: string, make: () => T.BufferGeometry): T.BufferGeometry {
  const hit = geoCache.get(name);
  if (hit) return hit;
  const g = make();
  geoCache.set(name, g);
  return g;
}

export interface PartOpts {
  /** Dropped on the low tier. */
  high?: boolean;
  tile?: number;
  rot?: V3;
  cast?: boolean;
  receive?: boolean;
}

/** Builds one room's scene graph and keeps the owner list the audit reads. */
export class Kit {
  readonly rand: () => number;
  readonly root = new T.Group();
  readonly owners: T.Group[] = [];
  readonly tiers: Quality;

  constructor(quality: Quality, seed: number, name: string) {
    this.tiers = quality;
    this.rand = rng(seed);
    this.root.name = name;
  }

  get low(): boolean {
    return this.tiers === 'low';
  }

  /** A semantic object: everything inside it is one object for coverage, clearance and dimension checks. */
  owner(id: string, kind: Kind, extra: Record<string, unknown> = {}, at: V3 = [0, 0, 0], yaw = 0): T.Group {
    const g = new T.Group();
    g.name = id;
    g.position.set(at[0], at[1], at[2]);
    g.rotation.y = yaw;
    g.userData = {objectId: id, kind, ...extra};
    this.root.add(g);
    this.owners.push(g);
    return g;
  }

  box(parent: T.Object3D, name: string, mat: T.Material, c: V3, s: V3, o: PartOpts = {}): T.Mesh | undefined {
    if (o.high && this.low) return undefined;
    const m = new T.Mesh(boxGeo(s[0], s[1], s[2], o.tile ?? 0.6), mat);
    m.name = name;
    m.position.set(c[0], c[1], c[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = o.receive ?? true;
    parent.add(m);
    return m;
  }

  cyl(parent: T.Object3D, name: string, mat: T.Material, c: V3, rTop: number, rBot: number, h: number, seg: number, o: PartOpts = {}): T.Mesh | undefined {
    if (o.high && this.low) return undefined;
    const m = new T.Mesh(cylGeo(rTop, rBot, h, seg), mat);
    m.name = name;
    m.position.set(c[0], c[1], c[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = o.receive ?? true;
    parent.add(m);
    return m;
  }

  sphere(parent: T.Object3D, name: string, mat: T.Material, c: V3, r: [number, number, number], seg: number, o: PartOpts = {}): T.Mesh | undefined {
    if (o.high && this.low) return undefined;
    const g = unitGeo(`sphere:${seg}`, () => new T.SphereGeometry(1, seg, Math.max(6, seg - 4)));
    const m = new T.Mesh(g, mat);
    m.name = name;
    m.position.set(c[0], c[1], c[2]);
    m.scale.set(r[0], r[1], r[2]);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = o.receive ?? false;
    parent.add(m);
    return m;
  }

  /** A flat card (decal, label, picture, flag). Not a substitute for real geometry on large surfaces. */
  card(parent: T.Object3D, name: string, mat: T.Material, c: V3, w: number, h: number, rot: V3 = [0, 0, 0], o: PartOpts = {}): T.Mesh | undefined {
    if (o.high && this.low) return undefined;
    const g = unitGeo('card', () => new T.PlaneGeometry(1, 1));
    const m = new T.Mesh(g, mat);
    m.name = name;
    m.position.set(c[0], c[1], c[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.set(w, h, 1);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  /** Soft contact shadow under an object, in absolute room coordinates. Marks the owner as grounded. */
  contact(owner: T.Group, cx: number, cz: number, w: number, d: number): void {
    const mat = material('contact-shadow', {map: textures.shadowDot(), color: '#100a08', roughness: 1, family: 'shadow', transparent: true, opacity: 0.55, depthWrite: false});
    const g = unitGeo('card', () => new T.PlaneGeometry(1, 1));
    const m = new T.Mesh(g, mat);
    m.name = 'contact-shadow';
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx - owner.position.x, 0.006, cz - owner.position.z);
    m.scale.set(w * 1.3, d * 1.3, 1);
    m.renderOrder = 1;
    m.userData = {kind: 'contact'};
    owner.add(m);
    owner.userData.contact = true;
  }

  /** A warm candle: wax body, emissive flame, and a point light. */
  candle(owner: T.Group, x: number, y: number, z: number, light: boolean, h = 0.16): void {
    const wax = material('candle-wax', {map: textures.paper('#f1e4c4', 3), color: '#ffffff', roughness: 0.82, family: 'candle'});
    const flame = material('candle-flame', {color: '#ffd27a', roughness: 0.4, family: 'emissive', emissive: '#ffb347', emissiveIntensity: 2.2});
    this.cyl(owner, 'candle-body', wax, [x, y + h / 2, z], 0.022, 0.026, h, 8);
    this.sphere(owner, 'candle-flame', flame, [x, y + h + 0.018, z], [0.012, 0.022, 0.012], 8, {cast: false});
    if (light) {
      const p = new T.PointLight('#ffb35c', 1.1, 2.2, 2);
      p.name = 'candle-light';
      p.position.set(x, y + h + 0.04, z);
      p.castShadow = false;
      this.root.add(p);
    }
  }

  /** Warm key or fill light. The high tier casts one shadow; the low tier casts none. */
  keyLight(color: string, intensity: number, from: V3, to: V3, shadowSize = 1024): T.DirectionalLight {
    const l = new T.DirectionalLight(color, intensity);
    l.name = 'key-light';
    l.position.set(from[0], from[1], from[2]);
    l.target.position.set(to[0], to[1], to[2]);
    this.root.add(l, l.target);
    l.castShadow = !this.low;
    l.shadow.mapSize.set(this.low ? 512 : shadowSize, this.low ? 512 : shadowSize);
    const c = l.shadow.camera;
    c.left = -3.2;
    c.right = 3.2;
    c.top = 3.2;
    c.bottom = -3.2;
    c.near = 0.5;
    c.far = 9;
    l.shadow.bias = -0.0008;
    return l;
  }

  pointLight(color: string, intensity: number, at: V3, distance: number, name = 'point-light'): T.PointLight {
    const p = new T.PointLight(color, intensity, distance, 2);
    p.name = name;
    p.position.set(at[0], at[1], at[2]);
    p.castShadow = false;
    this.root.add(p);
    return p;
  }

  /**
   * Window in the wall whose inward normal is `inward` (unit, horizontal). `at` is the point on the wall
   * centre line, measured on the wall plane. The frame, sill, pane, glow and curtains are all named parts.
   */
  window(id: string, at: [number, number], inward: [number, number], width: number, sillY: number, topY: number, view: number): T.Group {
    const yaw = Math.atan2(inward[0], inward[1]);
    const g = this.owner(id, 'window', {parts: ['frame-top', 'frame-left', 'frame-right', 'frame-bottom', 'sill', 'pane', 'glow', 'curtain-left', 'curtain-right'], depth: 0.16}, [at[0], 0, at[1]], yaw);
    const frame = material('window-frame', {map: textures.wood('#6e4a2b', '#a8703f', 11), color: '#ffffff', roughness: 0.62, family: 'wood'});
    const sill = material('window-sill', {map: textures.plaster('#e8d3ac', 12), color: '#ffffff', roughness: 0.8, family: 'plaster'});
    const pane = material(`window-pane:${view}`, {map: textures.skyView(view), emissiveMap: textures.skyView(view), emissive: '#ffb86b', emissiveIntensity: 0.55, color: '#ffffff', roughness: 0.2, family: 'glass'});
    const glow = material('window-glow', {color: '#ffd9a0', roughness: 1, family: 'emissive', emissive: '#ffb86b', emissiveIntensity: 0.9, transparent: true, opacity: 0.16, depthWrite: false});
    const curtain = material('curtain', {map: textures.fabric(PAL.marigold, 21), color: '#ffffff', roughness: 0.92, family: 'fabric'});
    const hH = topY - sillY, half = width / 2, t = 0.07;
    this.box(g, 'frame-top', frame, [0, topY + t / 2, 0.06], [width + 2 * t, t, 0.12]);
    this.box(g, 'frame-bottom', frame, [0, sillY - t / 2, 0.06], [width + 2 * t, t, 0.12]);
    this.box(g, 'frame-left', frame, [-half - t / 2, sillY + hH / 2, 0.06], [t, hH, 0.12]);
    this.box(g, 'frame-right', frame, [half + t / 2, sillY + hH / 2, 0.06], [t, hH, 0.12]);
    this.box(g, 'sill', sill, [0, sillY - 0.03, 0.12], [width + 0.22, 0.05, 0.24], {tile: 0.4});
    this.card(g, 'pane', pane, [0, sillY + hH / 2, -0.03], width, hH, [0, 0, 0]);
    this.card(g, 'glow', glow, [0, sillY + hH / 2, 0.012], width, hH, [0, 0, 0], {cast: false});
    this.box(g, 'curtain-left', curtain, [-half - 0.16, sillY + hH * 0.45, 0.13], [0.2, hH * 0.95, 0.05], {tile: 0.5});
    this.box(g, 'curtain-right', curtain, [half + 0.16, sillY + hH * 0.45, 0.13], [0.2, hH * 0.95, 0.05], {tile: 0.5});
    this.box(g, 'valance', curtain, [0, topY + 0.1, 0.12], [width + 0.5, 0.16, 0.08], {tile: 0.5});
    return g;
  }
}

/** One wall run: a rectangle in wall coordinates (u along the wall, v up). */
export interface Hole {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

/** Rectangles covering `length x height` minus the holes (doorways and windows). */
export function wallRects(length: number, height: number, holes: Hole[]): Hole[] {
  let rects: Hole[] = [{u0: 0, u1: length, v0: 0, v1: height}];
  for (const h of holes) {
    const next: Hole[] = [];
    for (const r of rects) {
      if (h.u1 <= r.u0 || h.u0 >= r.u1 || h.v1 <= r.v0 || h.v0 >= r.v1) {
        next.push(r);
        continue;
      }
      if (h.v0 > r.v0) next.push({u0: r.u0, u1: r.u1, v0: r.v0, v1: Math.min(h.v0, r.v1)});
      if (h.v1 < r.v1) next.push({u0: r.u0, u1: r.u1, v0: Math.max(h.v1, r.v0), v1: r.v1});
      const v0 = Math.max(h.v0, r.v0), v1 = Math.min(h.v1, r.v1);
      if (h.u0 > r.u0) next.push({u0: r.u0, u1: Math.min(h.u0, r.u1), v0, v1});
      if (h.u1 < r.u1) next.push({u0: Math.max(h.u1, r.u0), u1: r.u1, v0, v1});
    }
    rects = next;
  }
  return rects.filter(r => r.u1 - r.u0 > 1e-6 && r.v1 - r.v0 > 1e-6);
}

export interface WallSpec {
  name: string;
  /** 'z' means the wall sits at z = at and runs along x; 'x' means x = at and runs along z. */
  axis: 'x' | 'z';
  at: number;
  /** Span along the wall, in room coordinates. */
  from: number;
  to: number;
  floorY: number;
  height: number;
  /** Openings in absolute span coordinates (u) and heights above the floor (v). */
  holes: Hole[];
  plaster: string;
  seed: number;
  /** Direction into the room (+1 or -1) along the wall normal, for the wainscot. */
  inward: 1 | -1;
  dadoHeight?: number;
  dadoTint?: string;
}

/** Builds a wall as rectangles with real holes, a textured plaster face and an optional wainscot. */
export function buildWall(kit: Kit, spec: WallSpec): T.Group {
  const owner = kit.owner(spec.name, 'wall', {}, [0, 0, 0]);
  const mat = material(`plaster:${spec.plaster}:${spec.seed}`, {map: textures.plaster(spec.plaster, spec.seed), color: '#ffffff', roughness: 0.9, family: 'plaster'});
  const len = spec.to - spec.from, th = 0.14;
  const rects = wallRects(len, spec.height, spec.holes.map(h => ({u0: h.u0 - spec.from, u1: h.u1 - spec.from, v0: h.v0, v1: h.v1})));
  for (const r of rects) {
    const uc = spec.from + (r.u0 + r.u1) / 2, w = r.u1 - r.u0, h = r.v1 - r.v0, cv = spec.floorY + r.v0 + h / 2;
    if (spec.axis === 'z') kit.box(owner, `${spec.name} rect`, mat, [uc, cv, spec.at], [w, h, th], {tile: 1.6});
    else kit.box(owner, `${spec.name} rect`, mat, [spec.at, cv, uc], [th, h, w], {tile: 1.6});
  }
  if (spec.dadoHeight) {
    const tint = spec.dadoTint ?? '#8b5b36';
    const wm = material(`wainscot:${tint}`, {map: textures.wainscot(tint, 31), color: '#ffffff', roughness: 0.7, family: 'wood'});
    const off = spec.at + spec.inward * (th / 2 + 0.011), mid = (spec.from + spec.to) / 2, cy = spec.floorY + spec.dadoHeight / 2;
    if (spec.axis === 'z') kit.box(owner, `${spec.name} wainscot`, wm, [mid, cy, off], [len, spec.dadoHeight, 0.02], {tile: 0.8});
    else kit.box(owner, `${spec.name} wainscot`, wm, [off, cy, mid], [0.02, spec.dadoHeight, len], {tile: 0.8});
  }
  return owner;
}

/** Floor (kind floor) and ceiling (kind ceiling) slabs with textures. */
export function buildFloorCeiling(kit: Kit, w: number, d: number, h: number, floorTex: T.Texture, ceilTint: string, seed: number): void {
  const floor = kit.owner('floor', 'floor', {}, [0, 0, 0]);
  const fm = material(`floor:${floorTex.name}`, {map: floorTex, color: '#ffffff', roughness: 0.72, family: 'wood'});
  kit.box(floor, 'floor slab', fm, [0, -0.05, 0], [w, 0.1, d], {tile: 1.2, cast: false});
  const ceil = kit.owner('ceiling', 'ceiling', {}, [0, 0, 0]);
  const cm = material(`plaster:${ceilTint}:${seed}`, {map: textures.plaster(ceilTint, seed), color: '#ffffff', roughness: 0.92, family: 'plaster'});
  kit.box(ceil, 'ceiling slab', cm, [0, h + 0.05, 0], [w, 0.1, d], {tile: 1.6, cast: false});
}

/** Faces, hair and clothing for one person. Standing figures face +z. Seated figures sit at `seatY`. */
export interface PersonSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  height: number;
  pose: 'standing' | 'seated' | 'kneeling';
  seatY?: number;
  age: 'adult' | 'teen' | 'child' | 'elder';
  skin: string;
  hair: string;
  hairStyle: 'short' | 'bun' | 'long' | 'cap';
  top: string;
  bottom: string;
  featured?: boolean;
}

export function buildPerson(kit: Kit, p: PersonSpec): T.Group {
  const s = p.height / 1.7;
  const seat = p.pose === 'seated' ? (p.seatY ?? 0.45) : 0;
  const g = kit.owner(p.id, 'character', {featured: !!p.featured, pose: p.pose, age: p.age, parts: [], faceFront: '+z'}, [p.x, 0, p.z], p.yaw);
  const skin = material(`skin:${p.skin}`, {color: p.skin, roughness: 0.72, family: 'skin'});
  const hairM = material(`hair:${p.hair}`, {map: textures.fabric(p.hair, 41), color: '#ffffff', roughness: 0.6, family: 'hair'});
  const top = material(`cloth:${p.top}`, {map: textures.fabric(p.top, 7), color: '#ffffff', roughness: 0.92, family: 'fabric'});
  const bottom = material(`cloth:${p.bottom}`, {map: textures.fabric(p.bottom, 8), color: '#ffffff', roughness: 0.94, family: 'fabric'});
  const shoe = material('shoe', {color: '#3a2a22', roughness: 0.6, family: 'leather'});
  const eyeWhite = material('eye-white', {color: '#f4efe6', roughness: 0.3, family: 'skin'});
  const pupil = material('pupil', {color: '#1d1714', roughness: 0.35, family: 'skin'});
  const brow = material(`brow:${p.hair}`, {color: p.hair, roughness: 0.8, family: 'hair'});
  const lip = material('lip', {color: '#8c3a3e', roughness: 0.55, family: 'skin'});
  const ear = skin;
  const parts: string[] = [];
  const track = (name: string) => parts.push(name);

  const hipY = seat + (p.pose === 'seated' ? 0.09 * s : 0.82 * s);
  const torsoH = 0.6 * s, torsoC = hipY + torsoH / 2;
  const headC: V3 = [0, torsoC + torsoH / 2 + 0.14 * s, 0];
  const headR = 0.112 * s;

  // Body
  kit.cyl(g, 'torso', top, [0, torsoC, 0], 0.15 * s, 0.18 * s, torsoH, 14); track('torso');
  kit.cyl(g, 'neck', skin, [0, torsoC + torsoH / 2 + 0.03 * s, 0], 0.05 * s, 0.055 * s, 0.07 * s, 10, {high: false}); track('neck');
  kit.sphere(g, 'head', skin, headC, [headR * 0.94, headR * 1.08, headR], 18); track('head');
  for (const side of [-1, 1]) {
    const x = side * 0.205 * s;
    if (p.pose === 'seated') {
      kit.box(g, `arm${side}`, top, [x, hipY + 0.16 * s, 0.1 * s], [0.1 * s, 0.42 * s, 0.1 * s], {tile: 0.3, rot: [-0.25, 0, 0]}); track(`arm${side}`);
      kit.sphere(g, `hand${side}`, skin, [x, hipY + 0.05 * s, 0.2 * s], [0.04 * s, 0.035 * s, 0.045 * s], 8); track(`hand${side}`);
    } else {
      kit.cyl(g, `arm${side}`, top, [x, torsoC - 0.08 * s, 0], 0.045 * s, 0.04 * s, 0.5 * s, 10, {rot: [0, 0, side * 0.08]}); track(`arm${side}`);
      kit.sphere(g, `hand${side}`, skin, [x + side * 0.01, torsoC - 0.4 * s, 0.01 * s], [0.042 * s, 0.05 * s, 0.035 * s], 8); track(`hand${side}`);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 0.085 * s;
    if (p.pose === 'seated') {
      kit.box(g, `leg${side}`, bottom, [x, hipY - 0.03 * s, 0.22 * s], [0.13 * s, 0.11 * s, 0.42 * s], {tile: 0.3}); track(`leg${side}`);
      kit.box(g, `shin${side}`, bottom, [x, seat / 2 + 0.02, 0.44 * s], [0.12 * s, seat - 0.04, 0.12 * s], {tile: 0.3}); track(`shin${side}`);
      kit.box(g, `foot${side}`, shoe, [x, 0.03, 0.5 * s], [0.12 * s, 0.05, 0.22 * s], {tile: 0.2}); track(`foot${side}`);
    } else {
      kit.box(g, `leg${side}`, bottom, [x, 0.45 * s, 0], [0.13 * s, 0.8 * s, 0.14 * s], {tile: 0.3}); track(`leg${side}`);
      kit.box(g, `foot${side}`, shoe, [x, 0.035, 0.035 * s], [0.12 * s, 0.07, 0.24 * s], {tile: 0.2}); track(`foot${side}`);
    }
  }

  // Hair
  const hr = headR * 1.04;
  if (p.hairStyle === 'cap' || p.hairStyle === 'short') {
    kit.sphere(g, 'hair', hairM, [0, headC[1] + headR * 0.22, -0.012 * s], [hr * 1.02, hr * 0.78, hr * 1.02], 18, {cast: true}); track('hair');
  } else {
    kit.sphere(g, 'hair', hairM, [0, headC[1] + headR * 0.24, -0.02 * s], [hr * 1.03, hr * 0.8, hr * 1.04], 18); track('hair');
  }
  if (p.hairStyle === 'bun') {
    kit.sphere(g, 'hair-bun', hairM, [0, headC[1] + headR * 0.5, -headR * 0.95], [0.05 * s, 0.05 * s, 0.05 * s], 10); track('hair-bun');
  }
  if (p.hairStyle === 'long') {
    kit.box(g, 'hair-back', hairM, [0, headC[1] - 0.12 * s, -0.08 * s], [0.18 * s, 0.26 * s, 0.07 * s], {tile: 0.3}); track('hair-back');
  }

  // Face: explicit features on the high tier, one authored decal on the low tier.
  const fz = headR * 0.98;
  if (!kit.low) {
    for (const side of [-1, 1]) {
      const ex = side * 0.04 * s;
      kit.sphere(g, `eye${side}`, eyeWhite, [ex, headC[1] + 0.012 * s, fz], [0.022 * s, 0.016 * s, 0.012 * s], 8); track(`eye${side}`);
      kit.sphere(g, `pupil${side}`, pupil, [ex, headC[1] + 0.012 * s, fz + 0.007 * s], [0.009 * s, 0.009 * s, 0.006 * s], 8); track(`pupil${side}`);
      kit.box(g, `brow${side}`, brow, [ex, headC[1] + 0.038 * s, fz - 0.004 * s], [0.052 * s, 0.011 * s, 0.012 * s], {tile: 0.1, rot: [0, 0, side * -0.12]}); track(`brow${side}`);
      kit.sphere(g, `ear${side}`, ear, [side * headR * 0.98, headC[1] - 0.005 * s, -0.005 * s], [0.024 * s, 0.035 * s, 0.02 * s], 8); track(`ear${side}`);
    }
    kit.box(g, 'nose', skin, [0, headC[1] - 0.022 * s, fz + 0.01 * s], [0.026 * s, 0.05 * s, 0.03 * s], {tile: 0.1}); track('nose');
    kit.box(g, 'mouth', lip, [0, headC[1] - 0.066 * s, fz - 0.002 * s], [0.05 * s, 0.012 * s, 0.012 * s], {tile: 0.1}); track('mouth');
  } else {
    const decal = material(`face-decal:${p.skin}`, {map: textures.faceDecal(p.skin), color: '#ffffff', roughness: 0.8, family: 'skin', alphaTest: 0.5});
    const card = kit.card(g, 'face-decal', decal, [0, headC[1], fz + 0.002], 0.2 * s, 0.21 * s, [0, 0, 0]);
    if (card) card.castShadow = false;
    track('face-decal');
  }
  g.userData.parts = parts;
  g.userData.faceParts = kit.low ? ['face-decal'] : ['eye-1', 'eye1', 'pupil-1', 'pupil1', 'brow-1', 'brow1', 'nose', 'mouth', 'ear-1', 'ear1'];
  g.userData.headCenterY = headC[1];
  g.userData.headRadius = headR;
  g.userData.height = p.height;
  kit.contact(g, p.x, p.z, 0.42 * s, 0.34 * s);
  return g;
}

/** What every remastered room returns. The audit and the integrator read only this shape. */
export interface RemasterRoom {
  number: 13 | 14 | 15;
  id: string;
  label: string;
  /** Room type drives the storytelling-object range the audit expects. */
  roomType: 'family' | 'bedroom' | 'living';
  quality: Quality;
  root: T.Group;
  kit: Kit;
  bounds: {minX: number; maxX: number; minZ: number; maxZ: number; floorY: number; ceilingY: number};
  /** Manually authored default camera (room-local metres). */
  camera: {position: V3; target: V3; fov: number; near: number};
  /** Owner id of the focal point the camera frames first. */
  focal: string;
  interactions: Array<{id: string; owner: string; position: V3}>;
  doorway: {id: string; centre: [number, number]; width: number; height: number; wall: 'x' | 'z'; inward: [number, number]};
  /** Walking route from the doorway to the interactions, in room-local x,z. */
  route: Array<[number, number]>;
  /** Owners that the integrator must treat as one object for physics and disposal. */
  dispose(): void;
}

/** Shared table, chair and bed helpers so furniture dimensions match the audit ranges. */
export function chair(kit: Kit, id: string, at: [number, number], yaw: number, wood: string, cloth: string): T.Group {
  const g = kit.owner(id, 'furniture', {dims: {type: 'chair', seatY: 0.47}}, [at[0], 0, at[1]], yaw);
  const w = material(`wood:${wood}`, {map: textures.wood(wood, PAL.woodLight, 61), color: '#ffffff', roughness: 0.58, family: 'wood'});
  const c = material(`cloth:${cloth}`, {map: textures.fabric(cloth, 62), color: '#ffffff', roughness: 0.92, family: 'fabric'});
  kit.box(g, 'seat', w, [0, 0.43, 0], [0.44, 0.05, 0.44], {tile: 0.4});
  kit.box(g, 'seat cushion', c, [0, 0.47, 0.01], [0.4, 0.03, 0.4], {tile: 0.4});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(g, 'leg', w, [sx * 0.19, 0.215, sz * 0.19], [0.035, 0.43, 0.035], {tile: 0.2});
  kit.box(g, 'backrest', w, [0, 0.69, -0.2], [0.44, 0.42, 0.04], {tile: 0.4});
  kit.box(g, 'backrest top rail', w, [0, 0.9, -0.2], [0.46, 0.05, 0.05], {tile: 0.3, high: true});
  kit.contact(g, at[0], at[1], 0.5, 0.5);
  return g;
}
