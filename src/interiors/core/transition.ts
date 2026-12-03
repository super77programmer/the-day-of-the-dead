import type {InteriorDef, Pose, Vec3} from './types.ts';
import {EYE_HEIGHT} from './types.ts';
import {lerpPose, smoothstep} from './geometry.ts';

/** Fade-out and fade-in lengths in seconds. The whole crossing stays under ~1 s on the school PC. */
export const FADE_OUT_SECONDS = 0.28;
export const FADE_IN_SECONDS = 0.32;
/** Camera dolly through the doorway, in seconds, applied between the two fades. */
export const CAMERA_SECONDS = 0.4;

export type TransitionTarget =
  | {readonly kind: 'enter'; readonly def: InteriorDef}
  | {readonly kind: 'exit'; readonly def: InteriorDef};

export type TransitionPhase = 'idle' | 'fade-out' | 'camera' | 'fade-in';

export interface TransitionState {
  readonly phase: TransitionPhase;
  /** 0 = clear, 1 = fully black. Drive the overlay opacity with this. */
  readonly fade: number;
  /** Camera pose to render this frame; null when idle, so the caller uses its own camera. */
  readonly camera: Pose | null;
  /** True while player input must be ignored. */
  readonly locked: boolean;
  readonly target: TransitionTarget | null;
}

/**
 * Time-driven door transition. Call `start` with the target and the pose the camera begins from,
 * then `update(dt)` each frame. `swapped` fires exactly once, at full black, which is when the
 * caller moves the player and switches lighting. That keeps the cut out of sight.
 */
export interface TransitionController {
  start(target: TransitionTarget, from: Pose): boolean;
  update(dtSeconds: number): {readonly swapped: boolean; readonly state: TransitionState};
  state(): TransitionState;
  cancel(): void;
}

const IDLE: TransitionState = Object.freeze({phase: 'idle', fade: 0, camera: null, locked: false, target: null});

/** Doorway pose for a target: inside the room (enter) or outside the door (exit). */
export function transitionEndPose(target: TransitionTarget): Pose {
  if (target.kind === 'enter') {
    const p = target.def.spawn.position;
    return {x: p[0], y: EYE_HEIGHT, z: p[2], yaw: target.def.spawn.yaw};
  }
  const p = target.def.exteriorSpawn;
  return {x: p[0], y: EYE_HEIGHT, z: p[2], yaw: target.def.doorway.yaw};
}

export function createTransitionController(): TransitionController {
  let phase: TransitionPhase = 'idle';
  let elapsed = 0;
  let target: TransitionTarget | null = null;
  let from: Pose | null = null;
  let to: Pose | null = null;
  let swapped = false;

  const snapshot = (): TransitionState => {
    if (phase === 'idle' || !target || !from || !to) return IDLE;
    let fade = 0;
    let camera: Pose | null = null;
    if (phase === 'fade-out') fade = smoothstep(elapsed / FADE_OUT_SECONDS);
    else if (phase === 'camera') {
      fade = 1;
      camera = lerpPose(from, to, smoothstep(elapsed / CAMERA_SECONDS));
    } else fade = 1 - smoothstep(elapsed / FADE_IN_SECONDS);
    return Object.freeze({phase, fade, camera, locked: true, target});
  };

  return {
    start(t, start) {
      if (phase !== 'idle') return false;
      target = t;
      from = start;
      to = transitionEndPose(t);
      phase = 'fade-out';
      elapsed = 0;
      swapped = false;
      return true;
    },
    update(dt) {
      if (phase === 'idle') return {swapped: false, state: IDLE};
      let fire = false;
      let remaining = Math.max(0, Number.isFinite(dt) ? dt : 0);
      // Consume time across phase boundaries so a long frame cannot skip the swap.
      while (phase !== 'idle') {
        const limit = phase === 'fade-out' ? FADE_OUT_SECONDS : phase === 'camera' ? CAMERA_SECONDS : FADE_IN_SECONDS;
        const left = limit - elapsed;
        if (remaining < left) {
          elapsed += remaining;
          break;
        }
        remaining -= left;
        elapsed = 0;
        if (phase === 'fade-out') {
          phase = 'camera';
          if (!swapped) {
            swapped = true;
            fire = true;
          }
        } else if (phase === 'camera') {
          phase = 'fade-in';
        } else {
          phase = 'idle';
          target = null;
          from = null;
          to = null;
        }
      }
      return {swapped: fire, state: snapshot()};
    },
    state: snapshot,
    cancel() {
      phase = 'idle';
      target = null;
      from = null;
      to = null;
      elapsed = 0;
    },
  };
}
