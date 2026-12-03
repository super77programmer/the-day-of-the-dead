// Shared interior types. Coordinates: x and z are the floor plane, y is height.
// Plain data only: no THREE or DOM imports, so tests and tools can load this directly.

export type Vec3 = readonly [number, number, number];

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Heading in radians, 0 = facing +z. */
  readonly yaw: number;
}

/** Walkable room footprint and height range. */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly floorY: number;
  readonly ceilingY: number;
}

/** Axis-aligned footprint rectangle on the floor plane. */
export interface Rect {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** The threshold outside a building. Entering starts from within `radius` of `position`. */
export interface Doorway {
  readonly id: string;
  readonly position: Vec3;
  /** Heading that faces out through the door (radians). */
  readonly yaw: number;
  readonly radius: number;
}

export type LightingPresetId = 'candle-warm' | 'dusk-cool' | 'night-practical' | 'bright-study' | 'warm-hearth-glow';

/** Per-interior budget overrides; anything omitted falls back to the school-PC budget. */
export interface InteriorBudgetOverride {
  readonly drawCalls?: number;
  readonly triangles?: number;
  readonly lights?: number;
  readonly particles?: number;
  readonly textureMiB?: number;
  readonly frameBudgetMs?: number;
}

export interface InteriorDef {
  /** Lowercase slug, unique across the registry. */
  readonly id: string;
  readonly label: string;
  readonly building: string;
  readonly doorway: Doorway;
  /** Where the visitor stands outside after leaving. */
  readonly exteriorSpawn: Vec3;
  /** Where the visitor appears inside. */
  readonly spawn: { readonly position: Vec3; readonly yaw: number };
  readonly bounds: Bounds;
  readonly obstacles: readonly Rect[];
  /** Exit trigger inside the room. */
  readonly exit: { readonly position: Vec3; readonly radius: number };
  readonly lighting: LightingPresetId;
  readonly budget?: InteriorBudgetOverride;
}

/** Player collision radius on the floor plane, in metres. */
export const PLAYER_RADIUS = 0.35;
/** Camera height above the player's feet. */
export const EYE_HEIGHT = 1.6;
