import type {Vec3} from './types.ts';
import type {InteriorRegistry} from './registry.ts';
import {insideBounds, isFiniteVec} from './geometry.ts';

export const SAVE_KEY = 'interiors.position.v1';
const SAVE_VERSION = 1;

/** Minimal storage surface (localStorage satisfies it). Injected so tests and the Node tools can use a Map. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SavedPosition {
  /** Null when the visitor was outside. */
  readonly interiorId: string | null;
  readonly position: Vec3;
  readonly yaw: number;
}

/** Write the position. Returns false when storage is unavailable or full; never throws. */
export function savePosition(storage: KeyValueStorage | null | undefined, data: SavedPosition): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({v: SAVE_VERSION, ...data}));
    return true;
  } catch {
    return false;
  }
}

/**
 * Read and validate the saved position. Anything malformed, from an unknown version, or pointing
 * into a room that no longer exists is discarded (null). A saved interior position outside the
 * room's bounds falls back to that room's spawn, so a restore never drops the visitor into a wall.
 */
export function loadPosition(storage: KeyValueStorage | null | undefined, registry: InteriorRegistry): SavedPosition | null {
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || parsed.v !== SAVE_VERSION || !Array.isArray(parsed.position) || parsed.position.length !== 3) return null;
  if (!isFiniteVec(parsed.position) || !Number.isFinite(parsed.yaw)) return null;
  const position = [parsed.position[0], parsed.position[1], parsed.position[2]] as const;
  if (parsed.interiorId === null || parsed.interiorId === undefined) {
    return {interiorId: null, position, yaw: parsed.yaw};
  }
  const def = typeof parsed.interiorId === 'string' ? registry.get(parsed.interiorId) : undefined;
  if (!def) return null;
  if (!insideBounds(def.bounds, position[0], position[2])) {
    return {interiorId: def.id, position: def.spawn.position, yaw: def.spawn.yaw};
  }
  return {interiorId: def.id, position, yaw: parsed.yaw};
}
