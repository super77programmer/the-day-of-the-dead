// Shared material library for the R3 materials lane.
//
// One library per process. It builds each family's canvas textures once, then
// hands out `MeshStandardMaterial`s keyed by (family, tint, roughness, side).
// Rooms ask for materials through a `RoomScope`, which records what that room
// used. The scope is what the numeric audit and `window.__qaInfo` read, so the
// per-room counts come from the live builders, not a separate list.
//
// Flat colours are still allowed for metal, glow and emissive surfaces that a
// texture would not improve. They are counted separately so the audit can show
// how many flat materials remain.

import * as T from 'three';
import {
  FAMILY_NAMES,
  makeFamilyTextures,
  type CanvasFactory,
  type FamilyName,
  type MappedTexture,
} from './textures';

export const MAX_TEXTURE_BYTES = 64 * 1024 * 1024;
export const MAX_MATERIALS_PER_ROOM = 12;
export const ANISOTROPY = 8;

export interface MaterialRequest {
  family: FamilyName;
  tint?: string;
  roughness?: number;
  side?: T.Side;
}

export interface MaterialStats {
  /** Distinct materials handed out across all rooms (textured and flat). */
  materials: number;
  /** Distinct textures created (albedo plus roughness). */
  textures: number;
  /** Total texture bytes including mip chains. */
  textureBytes: number;
  /** Families that have been built. */
  families: FamilyName[];
}

export interface RoomStats {
  room: string;
  materials: number;
  flat: number;
  textured: number;
  /** Distinct textures this room binds (shared textures counted once). */
  uniqueTextures: number;
  /** Textures this room owns and that are not in the shared library (sign text, one per room). */
  ownTextures: number;
  budget: number;
  overBudget: boolean;
}

export interface MaterialLibraryOptions {
  anisotropy?: number;
  canvas?: CanvasFactory;
  /** Per-room material budget. Defaults to MAX_MATERIALS_PER_ROOM; the audit may raise it to measure. */
  roomBudget?: number;
}

export class MaterialLibrary {
  private readonly textures = new Map<FamilyName, MappedTexture[]>();
  private readonly materials = new Map<string, T.MeshStandardMaterial>();
  private readonly rooms = new Map<string, RoomScope>();
  private readonly anisotropy: number;
  private readonly canvas?: CanvasFactory;
  readonly roomBudget: number;

  constructor(options: MaterialLibraryOptions = {}) {
    this.anisotropy = options.anisotropy ?? ANISOTROPY;
    this.canvas = options.canvas;
    this.roomBudget = options.roomBudget ?? MAX_MATERIALS_PER_ROOM;
  }

  /** Builds every requested family's textures once. Later calls are no-ops. */
  prime(families: readonly FamilyName[] = FAMILY_NAMES): void {
    for (const family of families) {
      if (this.textures.has(family)) continue;
      this.textures.set(family, makeFamilyTextures(family, {anisotropy: this.anisotropy, canvas: this.canvas}));
    }
  }

  private texture(family: FamilyName, kind: 'albedo' | 'roughness'): T.CanvasTexture | undefined {
    this.prime([family]);
    return this.textures.get(family)?.find(t => t.kind === kind)?.texture;
  }

  /** Shared textured material. Identical requests return the same object. */
  material(request: MaterialRequest): T.MeshStandardMaterial {
    const tint = request.tint ?? '#ffffff';
    const roughness = request.roughness ?? 0.9;
    // Textured surfaces are double-sided: thin paper, cloth and board planes stay visible from
    // behind, and one side per slot keeps the material count from doubling.
    const side = T.DoubleSide;
    const key = `${request.family}|${tint}|${roughness}|${side}`;
    const cached = this.materials.get(key);
    if (cached) return cached;
    const rough = this.texture(request.family, 'roughness');
    const m = new T.MeshStandardMaterial({
      color: tint,
      map: this.texture(request.family, 'albedo'),
      roughness,
      side,
      ...(rough ? {roughnessMap: rough} : {}),
    });
    m.name = `R3 ${request.family} ${tint}`;
    this.materials.set(key, m);
    return m;
  }

  /** Shared flat-colour material for metal, glow and emissive surfaces. */
  flatMaterial(color: string, roughness = 0.9, side: T.Side = T.FrontSide): T.MeshStandardMaterial {
    const key = `flat|${color}|${roughness}|${side}`;
    const cached = this.materials.get(key);
    if (cached) return cached;
    const m = new T.MeshStandardMaterial({color, roughness, side});
    m.name = `R3 flat ${color}`;
    this.materials.set(key, m);
    return m;
  }

  /** Shared emissive material for lamp glow and candle light. Counted as flat. */
  emissiveMaterial(color: string, intensity: number): T.MeshStandardMaterial {
    const key = `glow|${color}|${intensity}`;
    const cached = this.materials.get(key);
    if (cached) return cached;
    const m = new T.MeshStandardMaterial({color, emissive: color, emissiveIntensity: intensity, roughness: 0.6});
    m.name = `R3 glow ${color}`;
    this.materials.set(key, m);
    return m;
  }

  /** Shared unlit material for flame and screen glow. Counted as flat. */
  basicMaterial(color: string): T.MeshBasicMaterial {
    const key = `basic|${color}`;
    const cached = this.materials.get(key) as unknown as T.MeshBasicMaterial | undefined;
    if (cached) return cached;
    const m = new T.MeshBasicMaterial({color, toneMapped: false});
    m.name = `R3 basic ${color}`;
    this.materials.set(key, m as unknown as T.MeshStandardMaterial);
    return m;
  }

  /** Opens a per-room scope. The same name returns the same scope. */
  room(name: string): RoomScope {
    let scope = this.rooms.get(name);
    if (!scope) {
      scope = new RoomScope(name, this);
      this.rooms.set(name, scope);
    }
    return scope;
  }

  stats(): MaterialStats {
    let bytes = 0;
    let textures = 0;
    const families: FamilyName[] = [];
    for (const [family, list] of this.textures) {
      families.push(family);
      for (const t of list) { bytes += t.bytes; textures++; }
    }
    return {materials: this.materials.size, textures, textureBytes: bytes, families};
  }

  roomStats(): RoomStats[] {
    return [...this.rooms.values()].map(scope => scope.stats());
  }

  /** The textures the library owns, as a set (identity, not name). */
  sharedTextureSet(): Set<T.Texture> {
    return new Set(this.allTextures());
  }

  /** Every texture the library owns. */
  allTextures(): T.CanvasTexture[] {
    return [...this.textures.values()].flat().map(t => t.texture);
  }
}

/** Records the materials one room has asked for and reports them against the per-room budget. */
export class RoomScope {
  private readonly used = new Set<T.Material>();
  private readonly flats = new Set<T.Material>();

  constructor(readonly name: string, private readonly library: MaterialLibrary) {}

  /**
   * Records a material for this room. Going over budget is recorded, not thrown: a live room must
   * still load. The audit and `window.__qaInfo` report `overBudget`, and the test suite lists it.
   */
  private note<M extends T.Material>(m: M, flat: boolean): M {
    this.used.add(m);
    if (flat) this.flats.add(m);
    return m;
  }

  /** A textured surface material. */
  get(request: MaterialRequest): T.MeshStandardMaterial {
    return this.note(this.library.material(request), false);
  }

  /** A flat-colour material, for metal, glow or emissive surfaces. */
  flat(color: string, roughness = 0.9, side: T.Side = T.FrontSide): T.MeshStandardMaterial {
    return this.note(this.library.flatMaterial(color, roughness, side), true);
  }

  /** Records every material under `root` (meshes and instanced meshes) into this room. */
  adopt(root: {traverse(fn: (o: unknown) => void): void}): void {
    root.traverse(o => {
      const mesh = o as {isMesh?: boolean; material?: T.Material | T.Material[]};
      if (!mesh.isMesh || !mesh.material) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (this.used.has(m)) continue;
        const isFlat = !(m as T.MeshStandardMaterial).map;
        this.note(m, isFlat);
      }
    });
  }

  /** Emissive lamp or candle glow. Counts against the room budget as flat. */
  glow(color: string, intensity = 1.2): T.MeshStandardMaterial {
    return this.note(this.library.emissiveMaterial(color, intensity), true);
  }

  /** Unlit flame or screen glow. Counts against the room budget as flat. */
  flame(color: string): T.MeshBasicMaterial {
    return this.note(this.library.basicMaterial(color) as unknown as T.MeshBasicMaterial, true) as unknown as T.MeshBasicMaterial;
  }

  stats(): RoomStats {
    const textures = new Set<T.Texture>();
    const shared = this.library.sharedTextureSet();
    let textured = 0;
    for (const m of this.used) {
      if (this.flats.has(m)) continue;
      textured++;
      const map = (m as T.MeshStandardMaterial).map;
      const rough = (m as T.MeshStandardMaterial).roughnessMap;
      for (const t of [map, rough]) {
        if (!t) continue;
        textures.add(t);
      }
    }
    return {
      room: this.name,
      materials: this.used.size,
      flat: this.flats.size,
      textured,
      uniqueTextures: textures.size,
      ownTextures: new Set([...textures].filter(t => !shared.has(t))).size,
      budget: this.library.roomBudget,
      overBudget: this.used.size > this.library.roomBudget,
    };
  }
}
