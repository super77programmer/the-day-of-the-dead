import type {InteriorDef, Vec3} from './types.ts';

/** How far outside the exit trigger the prompt appears, in metres. */
export const EXIT_PROMPT_MARGIN = 0.75;

export interface ExitPrompt {
  readonly visible: boolean;
  /** Floor distance from the player to the exit trigger. */
  readonly distance: number;
  readonly text: string;
}

export function exitPrompt(def: InteriorDef, position: Vec3): ExitPrompt {
  const dx = position[0] - def.exit.position[0];
  const dz = position[2] - def.exit.position[2];
  const distance = Math.hypot(dx, dz);
  const visible = distance <= def.exit.radius + EXIT_PROMPT_MARGIN;
  return {visible, distance, text: visible ? `Press E to leave ${def.label}` : ''};
}
