/**
 * tx3 lane — standalone preview harness (dev-only, not part of the site build).
 *
 * Mounts the HUD + menus against a simulated night shift so the lane can be
 * reviewed and manually QA'd (`taxi-demo.html`) without the game lanes. The
 * integrator replaces this with the real game loop; all behaviour flows
 * through the same mountTaxiUI state contract.
 */

import { mountTaxiUI, type TaxiUIState, type TaxiUIHandle } from './taxi-ui.ts';
import { createRadio, type TaxiRadio } from './radio.ts';
import { createEngineAudio, type TaxiEngineAudio } from './engine-audio.ts';

interface DemoFare {
  passenger: string;
  creature: string;
  pickup: string;
  dropoff: string;
}

/** Our characters as alebrije fares, collected at the town's real landmarks. */
const DEMO_FARES: readonly DemoFare[] = [
  { passenger: 'Lucía', creature: 'jaguar-moth alebrije', pickup: 'Florería del Cempasúchil', dropoff: 'Teatro de los Recuerdos' },
  { passenger: 'Diego', creature: 'fox-serpent alebrije', pickup: 'Panadería de los Recuerdos', dropoff: 'Patio de los Faroles' },
  { passenger: 'Abuela Elena', creature: 'owl-deer alebrije', pickup: 'Café del Reencuentro', dropoff: 'Calle de las Flores' },
  { passenger: 'Mateo', creature: 'armadillo-bat alebrije', pickup: 'Galería de Alebrijes', dropoff: 'Cempasúchil Bridge' },
  { passenger: 'Marisol', creature: 'hummingbird-lizard alebrije', pickup: 'Plaza de los Ancestros', dropoff: 'Pabellón de los Recuerdos' },
  { passenger: 'Emiliano', creature: 'wolf-coyote alebrije', pickup: 'Portal al Mictlán', dropoff: 'Calle de los Espíritus' },
  { passenger: 'Valentina', creature: 'quetzal-otter alebrije', pickup: 'El Mirador', dropoff: 'Panadería de los Recuerdos' },
  { passenger: 'Tía Carmen', creature: 'cat-moth alebrije', pickup: 'Calle de los Espíritus', dropoff: 'Café del Reencuentro' },
];

export interface TaxiDemoHandle {
  readonly ui: TaxiUIHandle;
  readonly state: TaxiUIState;
  dispose(): void;
}

export function mountTaxiDemo(root: HTMLElement): TaxiDemoHandle {
  const state: TaxiUIState = {
    screen: 'start',
    language: 'en',
    speedKph: 0,
    money: 0,
    fare: null,
    nav: null,
    radio: {
      stationIndex: 0,
      stationName: 'Cempasúchil FM',
      genre: 'Marigold cumbia',
      playing: false,
      volume: 0.8,
      chatterSpeaker: 'DJ Marisol',
      chatter: 'Buenas noches from the marigold lanes.',
      chatterKind: 'host',
    },
    stats: { fares: 0, lost: 0, tips: 0, earned: 0, distanceM: 0, shiftS: 0, bestTip: 0 },
    outcome: 'shift-complete',
    notice: '',
    onAction: () => {},
  };

  let audioCtx: AudioContext | null = null;
  let radio: TaxiRadio | null = null;
  let engine: TaxiEngineAudio | null = null;
  let disposed = false;
  let fareIndex = 0;
  let phase: 'pickup' | 'dropoff' = 'pickup';
  let timerS = 0;
  let driving = false;
  let elapsedS = 0;
  let lastTime = 0;

  const ensureAudio = (): void => {
    if (audioCtx || disposed) return;
    const AC =
      (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ??
      (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      audioCtx = new AC();
      radio = createRadio(audioCtx);
      engine = createEngineAudio(audioCtx);
    } catch {
      audioCtx = null;
    }
  };

  const refreshRadio = (): void => {
    if (!radio) return;
    const line = radio.chatter();
    const station = radio.stations[radio.stationIndex];
    state.radio = {
      stationIndex: radio.stationIndex,
      stationName: station.name,
      genre: station.genre,
      playing: radio.playing,
      volume: radio.volume,
      chatterSpeaker: line.speaker,
      chatter: line.text,
      chatterKind: line.kind,
    };
  };

  const nextFare = (): void => {
    fareIndex = (fareIndex + 1) % DEMO_FARES.length;
    const fare = DEMO_FARES[fareIndex];
    phase = 'pickup';
    timerS = 65;
    state.fare = { ...fare, reward: 60 + fareIndex * 12, tipPossible: 25, timerS, totalS: 65, phase };
    state.nav = { angleDeg: 0, distanceM: 420 };
    ui.toast(`New fare: ${fare.passenger} · ${fare.creature}`);
  };

  const ui = mountTaxiUI(root, state);

  state.onAction = (action) => {
    switch (action.type) {
      case 'start':
        ensureAudio();
        engine?.start();
        engine?.setRpm(0.25);
        radio?.play();
        driving = true;
        elapsedS = 0;
        if (!state.fare) nextFare();
        break;
      case 'pause':
        driving = false;
        engine?.setThrottle(0);
        engine?.setRpm(0.12);
        break;
      case 'resume':
        driving = true;
        break;
      case 'restart':
        state.money = 0;
        state.stats = { fares: 0, lost: 0, tips: 0, earned: 0, distanceM: 0, shiftS: 0, bestTip: 0 };
        state.outcome = 'shift-complete';
        elapsedS = 0;
        driving = true;
        nextFare();
        break;
      case 'quit':
        driving = false;
        engine?.stop();
        radio?.stop();
        state.fare = null;
        state.nav = null;
        break;
      case 'radio-next':
        radio?.next();
        refreshRadio();
        break;
      case 'radio-prev':
        radio?.prev();
        refreshRadio();
        break;
      case 'radio-toggle':
        if (!radio) break;
        if (radio.playing) radio.stop();
        else {
          ensureAudio();
          radio.play();
        }
        refreshRadio();
        break;
      case 'radio-volume':
        radio?.setVolume(action.volume);
        refreshRadio();
        break;
      case 'language':
        break;
      default:
        break;
    }
    ui.render();
  };

  const frame = (time: number): void => {
    if (disposed) return;
    const dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0;
    lastTime = time;
    if (driving) {
      elapsedS += dt;
      const wave = 0.5 + 0.5 * Math.sin(elapsedS * 0.35);
      state.speedKph = 18 + wave * 74;
      engine?.setThrottle(0.3 + wave * 0.6);
      engine?.setRpm(0.2 + wave * 0.65);
      engine?.setSpeed(state.speedKph);
      state.stats = {
        ...state.stats,
        shiftS: elapsedS,
        distanceM: state.stats.distanceM + (state.speedKph / 3.6) * dt,
      };
      if (state.fare) {
        timerS = Math.max(0, timerS - dt);
        const done = timerS <= 0;
        state.fare = { ...state.fare, timerS, phase };
        if (state.nav) {
          const drift = Math.sin(elapsedS * 0.8) * 60;
          state.nav = {
            angleDeg: drift,
            distanceM: Math.max(0, state.nav.distanceM - state.speedKph * 0.6 * dt),
          };
        }
        if (done) {
          if (phase === 'pickup') {
            phase = 'dropoff';
            timerS = 80;
            state.fare = { ...state.fare, phase, timerS, totalS: 80 };
            state.nav = { angleDeg: 15, distanceM: 760 };
            ui.toast(`On board: ${state.fare.passenger}`, 'info');
          } else {
            const tip = Math.round(8 + timerS * 0.2);
            const reward = state.fare.reward;
            state.money += reward + tip;
            state.stats = {
              ...state.stats,
              fares: state.stats.fares + 1,
              tips: state.stats.tips + tip,
              earned: state.stats.earned + reward + tip,
              bestTip: Math.max(state.stats.bestTip, tip),
            };
            ui.toast(`Fare ${reward} + tip ${tip}`, 'tip');
            if (state.stats.fares >= 6) {
              state.outcome = 'shift-complete';
              state.screen = 'gameover';
              driving = false;
              engine?.stop();
            } else {
              nextFare();
            }
          }
        }
      }
    }
    refreshRadio();
    ui.render();
    requestAnimationFrame(frame);
  };

  const handle = {
    ui,
    state,
    dispose() {
      if (disposed) return;
      disposed = true;
      ui.dispose();
      radio?.dispose();
      engine?.dispose();
      void audioCtx?.close();
    },
  } satisfies TaxiDemoHandle;

  void requestAnimationFrame(frame);
  return handle;
}

// Dev harness entry: `taxi-demo.html` loads this module directly. No-op when
// the page has no #taxi-root (tests import this module safely).
if (typeof document !== 'undefined') {
  const boot = (): void => {
    const root = document.getElementById('taxi-root');
    if (root) mountTaxiDemo(root);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
}
