/**
 * src/taxi/tx1/index.ts
 *
 * Lane `tx1` — Driving and Fares.
 *
 * Public entry point for integrators:
 *   createTaxiGame(scene, camera, hooks)
 *
 * The pure game model is in ./taxi-model.ts; the Three.js integration is in
 * ./taxi-game.ts.
 */

export {createTaxiGame, type TaxiGame, type TaxiHooks, type FareEvent} from './taxi-game';
export {
  Car,
  DEFAULT_SPEC,
  CarInputs,
  FareMeter,
  DEFAULT_FARE_OPTIONS,
  FareState,
  TaxiHud,
  buildHud,
  Radio,
  RADIO_STATIONS,
  RADIO_TRACKS,
  Obstacle,
  wrapAngle,
} from './taxi-model';
