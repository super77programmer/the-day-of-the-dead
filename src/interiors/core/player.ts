import type {InteriorDef, Vec3} from './types.ts';
import {PLAYER_RADIUS} from './types.ts';
import {moveFootprint} from './collision.ts';
import {exitPrompt} from './exit-prompt.ts';
import {insideBounds, isFiniteVec} from './geometry.ts';

export interface InteriorPlayerState {
  readonly interiorId: string;
  readonly position: Vec3;
  readonly yaw: number;
}

/** Enter the room at its spawn point. */
export function beginInterior(def: InteriorDef): InteriorPlayerState {
  return {interiorId: def.id, position: def.spawn.position, yaw: def.spawn.yaw};
}

/**
 * Advance the player by a desired move. Invalid input (NaN, or a point outside the room) leaves
 * the player where they were, so a bad frame cannot teleport them. Movement stays clamped to walls and obstacles.
 */
export function stepInterior(def: InteriorDef, state: InteriorPlayerState, to: Vec3, yaw: number): InteriorPlayerState {
  if (!isFiniteVec(to) || !Number.isFinite(yaw)) return state;
  if (!insideBounds(def.bounds, to[0], to[2])) {
    // Project the target onto the room so a push against a wall slides along it.
    const clamped: Vec3 = [
      Math.min(def.bounds.maxX, Math.max(def.bounds.minX, to[0])),
      state.position[1],
      Math.min(def.bounds.maxZ, Math.max(def.bounds.minZ, to[2])),
    ];
    to = clamped;
  }
  const r = moveFootprint({bounds: def.bounds, obstacles: def.obstacles}, state.position, to, PLAYER_RADIUS);
  return {interiorId: def.id, position: r.position, yaw};
}

export function interiorExitPrompt(def: InteriorDef, state: InteriorPlayerState) {
  return exitPrompt(def, state.position);
}

/** True when the player is standing on the exit trigger and should leave. */
export function atExit(def: InteriorDef, state: InteriorPlayerState): boolean {
  return exitPrompt(def, state.position).visible && Math.hypot(state.position[0] - def.exit.position[0], state.position[2] - def.exit.position[2]) <= def.exit.radius;
}
