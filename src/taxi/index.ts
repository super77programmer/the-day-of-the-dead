/**
 * TAXI MODE — single entry point for the integrator.
 *
 * THE ONE HOOK (do not edit src/main.ts in this module; the integrator wires
 * this call into the entry flow when the mode is added to the chooser):
 *
 *   import { mountTaxiMode } from the taxi module;
 *   const taxi = mountTaxiMode({ mount: stageEl, padMount: sideEl });
 *   // ... later:
 *   taxi.dispose();
 *
 * mountTaxiMode builds the PC road (game.ts) and connects the existing
 * phone pad to it (pad-taxi.ts): the phone drives the taxi with wheel, gas,
 * brake and horn and types maths answers on its keypad while the PC keeps
 * showing the road. Keyboard stays default on the PC. The stock pad page
 * (pad.html) can also drive the taxi as a spare controller.
 */

import { mountTaxiGame } from './game';
import type { TaxiGameHandle, TaxiGameOptions } from './game';
import { attachTaxiPad } from './pad-taxi';
import type { TaxiPadHandle } from './pad-taxi';

export interface TaxiModeOptions extends TaxiGameOptions {
  /** Where the 3D road and HUD mount. */
  mount: HTMLElement;
  /** Where the phone pad pairing panel mounts (defaults next to the road). */
  padMount?: HTMLElement;
  /** Optional fixed room code (tests, same-device demos). */
  padCode?: string;
  /** Skip the phone pad entirely (keyboard-only sessions). */
  noPad?: boolean;
}

export interface TaxiModeHandle {
  game: TaxiGameHandle;
  pad: TaxiPadHandle | null;
  dispose(): void;
}

/** Mount the taxi mode with its phone pad. Returns one handle to dispose. */
export function mountTaxiMode(options: TaxiModeOptions): TaxiModeHandle {
  const game = mountTaxiGame(options.mount, {
    seed: options.seed,
    onFeedback: (ok) => {
      options.onFeedback?.(ok);
      pad?.pushFeedback(ok);
    },
  });
  let pad: TaxiPadHandle | null = null;
  if (!options.noPad) {
    pad = attachTaxiPad(game, {
      mount: options.padMount ?? options.mount,
      code: options.padCode,
      getQuestion: () => game.prompt(),
    });
  }
  return {
    game,
    pad,
    dispose(): void {
      pad?.dispose();
      game.dispose();
    },
  };
}
