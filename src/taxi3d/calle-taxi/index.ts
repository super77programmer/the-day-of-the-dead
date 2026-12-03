/**
 * CALLE TAXI 3D — single entry point for the integrator.
 *
 * THE ONE HOOK (do not edit src/main.ts in this module; the integrator wires
 * this call into the entry flow when the mode is added to the chooser):
 *
 *   import { mountTaxi3dMode } from the taxi3d calle-taxi module;
 *   const taxi = mountTaxi3dMode({ mount: stageEl });
 *   // ... later:
 *   taxi.dispose();
 *
 * mountTaxi3dMode builds a true 3D third-person taxi driving game (Three.js,
 * camera behind the car, Day of the Dead city, traffic, passengers, speed
 * cameras, drift, radio tones) and mounts it into `mount`. Keyboard stays the
 * default input on the PC. Returns one handle to dispose.
 */

import { Taxi3dGame, type Taxi3dGameHandle, type Taxi3dGameOptions } from './game';

export interface Taxi3dModeOptions extends Taxi3dGameOptions {
  /** Where the 3D road and HUD mount. */
  mount: HTMLElement;
}

export interface Taxi3dModeHandle {
  game: Taxi3dGame;
  dispose(): void;
}

/** Mount the 3D taxi mode. Returns one handle to dispose. */
export function mountTaxi3dMode(options: Taxi3dModeOptions): Taxi3dModeHandle {
  const game = new Taxi3dGame({ seed: options.seed });
  game.mount(options.mount);
  return {
    game,
    dispose(): void {
      game.dispose();
    },
  };
}

export type { Taxi3dGameHandle, Taxi3dGameOptions };
