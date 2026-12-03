/**
 * tx3 lane · HUD / RADIO / AUDIO / MENUS — public exports.
 *
 * The integrator wires this lane to the taxi game loop:
 *   mountTaxiUI(root, state)   — start / pause / HUD / summary overlay
 *   createRadio(audioCtx)      — 3 original synthesised stations + chatter
 *   createEngineAudio(audioCtx)— engine drone + horn
 */

export { mountTaxiUI, formatMoney, formatTimer, formatDistance } from './taxi-ui.ts';
export type {
  TaxiUIState,
  TaxiUIHandle,
  TaxiUIAction,
  TaxiScreen,
  TaxiFare,
  TaxiNav,
  TaxiStats,
  TaxiRadioDisplay,
} from './taxi-ui.ts';
export { createRadio } from './radio.ts';
export type { TaxiRadio, TaxiRadioStation, TaxiRadioOptions, RadioChatter } from './radio.ts';
export { createEngineAudio } from './engine-audio.ts';
export type { TaxiEngineAudio } from './engine-audio.ts';
export { getTaxiLabels, TAXI_LANGUAGES, allTaxiLabelStrings } from './labels.ts';
export type { TaxiLabels, TaxiLanguage } from './labels.ts';
