/**
 * Taxi UI · the public surface of the taxi dashboard.
 *
 * Import from here rather than from the individual files:
 *
 *   import {createTaxiHud} from './taxi/ui';
 *
 *   const hud = createTaxiHud({mount: document.querySelector('#taxi-hud')!});
 *   hud.update(game.state);   // fare, card, minimap and 2D view, all at once
 *
 * The module owns no entry flow: `src/main.ts` is not imported, changed or needed here.
 */

import './taxi-ui.css';

export { createTaxiHud } from './hud';
export type { TaxiHudHandle, TaxiHudOptions } from './hud';

export { createFareMeter } from './fare-meter';
export type { FareMeterHandle, FareMeterOptions, FareMeterState } from './fare-meter';

export { createPassengerCard } from './passenger-card';
export type { PassengerCardHandle, PassengerCardOptions } from './passenger-card';

export { createMinimap } from './minimap';
export type { MinimapHandle, MinimapOptions, MinimapTarget } from './minimap';

export { createTaxiRadio, sharedRadioAudio, TAXI_RADIO_STATIONS } from './radio';
export type { RadioAudioPort, RadioStationId, TaxiRadioHandle, TaxiRadioOptions, TaxiRadioStation } from './radio';

export { createLowEndView } from './lowend-view';
export type { LowEndViewHandle, LowEndViewOptions } from './lowend-view';

export { createTownLayout, routeBetween } from './town';
export type { TownLayout } from './town';

export { createDemoTaxiState, DEMO_PASSENGERS } from './demo';

export {
  bearingBetween,
  buildMathPrompt,
  checkAnswer,
  compassPoint,
  computeFare,
  createTaxiPassenger,
  distanceBetween,
  parseAnswer,
  TAXI_CURRENCY,
} from './state';
export type {
  FareBreakdown,
  PassengerMotif,
  TaxiBlock,
  TaxiFare,
  TaxiLandmark,
  TaxiObstacle,
  TaxiPassenger,
  TaxiPoint,
  TaxiPrompt,
  TaxiPromptKind,
  TaxiState,
  TaxiStreet,
} from './state';
