import type {InteriorDef, Vec3} from './types.ts';
import {PLAYER_RADIUS} from './types.ts';
import {insideBounds, insideRect, isFiniteVec} from './geometry.ts';
import {footprintFree} from './collision.ts';
import {LIGHTING_PRESETS} from './lighting.ts';

export interface InteriorRegistry {
  get(id: string): InteriorDef | undefined;
  list(): readonly InteriorDef[];
  /** Closest doorway to a floor position, within `maxDistance`; null when none is in range. */
  nearestDoorway(position: Vec3, maxDistance: number): InteriorDef | null;
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/** Every problem with one definition, as readable strings. Empty means valid. */
export function validateInterior(def: InteriorDef): string[] {
  const problems: string[] = [];
  const b = def.bounds;
  if (!ID_PATTERN.test(def.id)) problems.push(`id "${def.id}" must be lowercase letters, digits and dashes`);
  if (!def.label.trim()) problems.push(`${def.id}: label is required`);
  if (!def.building.trim()) problems.push(`${def.id}: building is required`);
  if (![b.minX, b.maxX, b.minZ, b.maxZ, b.floorY, b.ceilingY].every(Number.isFinite)) problems.push(`${def.id}: bounds must be finite`);
  else {
    if (!(b.minX < b.maxX && b.minZ < b.maxZ)) problems.push(`${def.id}: bounds need min < max`);
    if (!(b.ceilingY > b.floorY)) problems.push(`${def.id}: ceilingY must be above floorY`);
  }
  if (!isFiniteVec(def.doorway.position) || !Number.isFinite(def.doorway.yaw)) problems.push(`${def.id}: doorway must be finite`);
  if (!(def.doorway.radius > 0)) problems.push(`${def.id}: doorway radius must be positive`);
  if (!isFiniteVec(def.exteriorSpawn)) problems.push(`${def.id}: exteriorSpawn must be finite`);
  if (!isFiniteVec(def.spawn.position) || !Number.isFinite(def.spawn.yaw)) problems.push(`${def.id}: spawn must be finite`);
  else if (!insideBounds(b, def.spawn.position[0], def.spawn.position[2])) problems.push(`${def.id}: spawn is outside the room`);
  else if (!footprintFree({bounds: b, obstacles: def.obstacles}, def.spawn.position[0], def.spawn.position[2], PLAYER_RADIUS)) problems.push(`${def.id}: spawn is blocked by a wall or obstacle`);
  if (!isFiniteVec(def.exit.position) || !(def.exit.radius > 0)) problems.push(`${def.id}: exit needs a finite position and positive radius`);
  else if (!insideBounds(b, def.exit.position[0], def.exit.position[2])) problems.push(`${def.id}: exit is outside the room`);
  if (!(def.lighting in LIGHTING_PRESETS)) problems.push(`${def.id}: unknown lighting preset "${def.lighting}"`);
  def.obstacles.forEach((o, i) => {
    if (!(o.minX < o.maxX && o.minZ < o.maxZ)) problems.push(`${def.id}: obstacle ${i} needs min < max`);
    else if (!(insideRect({minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ}, o.minX, o.minZ) && insideRect({minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ}, o.maxX, o.maxZ))) problems.push(`${def.id}: obstacle ${i} extends outside the room`);
  });
  return problems;
}

/** Build a frozen registry. Throws with every problem listed, so a bad building cannot ship silently. */
export function createInteriorRegistry(defs: readonly InteriorDef[]): InteriorRegistry {
  const problems: string[] = [];
  const byId = new Map<string, InteriorDef>();
  const doorIds = new Set<string>();
  for (const def of defs) {
    problems.push(...validateInterior(def));
    if (byId.has(def.id)) problems.push(`duplicate interior id "${def.id}"`);
    if (doorIds.has(def.doorway.id)) problems.push(`duplicate doorway id "${def.doorway.id}"`);
    byId.set(def.id, def);
    doorIds.add(def.doorway.id);
  }
  if (problems.length) throw new Error(`Invalid interior registry:\n- ${problems.join('\n- ')}`);
  const list = Object.freeze([...defs]);
  return Object.freeze({
    get: (id: string) => byId.get(id),
    list: () => list,
    nearestDoorway(position: Vec3, maxDistance: number) {
      let best: InteriorDef | null = null;
      let bestD = Infinity;
      for (const def of list) {
        const d = Math.hypot(position[0] - def.doorway.position[0], position[2] - def.doorway.position[2]);
        if (d <= maxDistance && d < bestD) {
          best = def;
          bestD = d;
        }
      }
      return best;
    },
  });
}
